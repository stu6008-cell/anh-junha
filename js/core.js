// 반짝골 일기 — core.js : 전역 네임스페이스 NG, 유틸, 이벤트 버스, 게임 상태, 플래그, 지갑,
//                        아이템·가방·경제·도감 레지스트리, 타일/오브젝트 종류 레지스트리, 피처 레지스트리
(function () {
  'use strict';
  const NG = (window.NG = window.NG || {});
  NG.VERSION = 1;
  NG.T = 16; // 타일 한 변(px)
  NG.SEED = 77031; // 지도/일일 값의 고정 시드

  // ------------------------------------------------------------------ 유틸
  const U = (NG.util = {});
  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.hash = function (a, b, c) {
    // 결정적 0..1 (날짜 시드용)
    let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b);
    h = Math.imul(h ^ ((b | 0) + 0x7f4a7c15), 0xc2b2ae35);
    h = Math.imul(h ^ ((c | 0) + 0x165667b1), 0x27d4eb2f);
    h ^= h >>> 15;
    h = Math.imul(h, 0x2c1b3c6d);
    h ^= h >>> 12;
    return (h >>> 0) / 4294967296;
  };
  U.hashStr = function (s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h | 0;
  };
  U.rng = function (seed) {
    // mulberry32 → () => 0..1
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  U.ri = (a, b, rnd) => a + Math.floor((rnd || Math.random)() * (b - a + 1)); // 정수 a..b
  U.rf = (a, b, rnd) => a + (rnd || Math.random)() * (b - a);
  U.pick = (arr, rnd) => arr[Math.floor((rnd || Math.random)() * arr.length)];
  U.wpick = function (list, wfn, rnd) {
    // 가중치 추첨. wfn(item) → weight
    let sum = 0;
    const ws = list.map(x => {
      const w = Math.max(0, wfn(x));
      sum += w;
      return w;
    });
    if (sum <= 0) return null;
    let r = (rnd || Math.random)() * sum;
    for (let i = 0; i < list.length; i++) {
      r -= ws[i];
      if (r < 0) return list[i];
    }
    return list[list.length - 1];
  };
  U.shuffle = function (arr, rnd) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor((rnd || Math.random)() * (i + 1));
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  };
  U.fmt = n => Math.round(n).toLocaleString('ko-KR');
  U.lum = n => U.fmt(n) + 'ℓ';
  U.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  U.hasJong = function (word) {
    // 마지막 글자에 받침이 있는가
    if (!word) return false;
    const ch = word.charCodeAt(word.length - 1);
    if (ch >= 0xac00 && ch <= 0xd7a3) return (ch - 0xac00) % 28 !== 0;
    return /[013678lmnrLMNR]$/.test(word);
  };
  U.josa = (word, withJong, without) => word + (U.hasJong(word) ? withJong : without); // U.josa('네온귤','을','를')
  U.fill = function (str, vars) {
    // "{name}" 치환 + "{item}을(를)" 같은 조사 자동 처리: {item|을|를}
    return String(str).replace(/\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g, function (m, k, a, b) {
      const v = vars && vars[k] != null ? String(vars[k]) : '';
      return a != null ? U.josa(v, a, b) : v;
    });
  };
  U.el = function (tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  U.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // ------------------------------------------------------------------ 이벤트 버스
  const handlers = {};
  NG.events = {
    on(name, fn) {
      (handlers[name] = handlers[name] || []).push(fn);
      return fn;
    },
    off(name, fn) {
      const l = handlers[name];
      if (!l) return;
      const i = l.indexOf(fn);
      if (i >= 0) l.splice(i, 1);
    },
    emit(name, payload) {
      const l = handlers[name];
      if (!l) return;
      const copy = l.slice();
      for (let i = 0; i < copy.length; i++) {
        try {
          copy[i](payload);
        } catch (e) {
          console.error('[NG.events] ' + name, e);
        }
      }
    }
  };

  // ------------------------------------------------------------------ 상태
  NG.state = null;
  NG.newState = function (name, hood) {
    return {
      name: (name || '').trim() || '새내기',
      hood: hood | 0,
      day: 1,
      time: 8 * 60, // time = 자정부터의 게임 분(0..1439)
      rain: false,
      rainPrev: false,
      lumen: 300,
      spark: 0,
      inv: [],
      bagSize: 20, // inv = [{id, n}]
      dex: {}, // id → 누적 획득 수
      flags: {}, // 저장되는 스위치 (NG.flags)
      keys: {}, // 열쇠 아이템/특전 (칸을 차지하지 않음)
      res: {}, // 주민별 { pts, talk, gift, got:{}, met }
      reqs: { day: 0, offers: {}, active: [] },
      stats: {
        earned: 0,
        spent: 0,
        sold: 0,
        fish: 0,
        bugs: 0,
        harvest: 0,
        shaken: 0,
        parts: 0,
        cables: 0,
        scrapHits: 0,
        gifts: 0,
        requests: 0,
        placed: 0,
        talks: 0
      },
      buffs: {}, // id → 끝나는 시각 (state.clock 기준 게임 분)
      daily: {}, // 그날만 쓰는 값 (새 날에 초기화)
      zone: 'district',
      x: 0,
      y: 0,
      dir: 0,
      settings: { mute: false, music: true },
      clock: 0,
      playSec: 0,
      intro: false
    };
  };

  // ------------------------------------------------------------------ 플래그 (피처가 켜고 코어가 읽는 저장 스위치)
  NG.flags = {
    get(k, d) {
      const f = NG.state && NG.state.flags;
      return f && k in f ? f[k] : d === undefined ? false : d;
    },
    has(k) {
      return !!NG.flags.get(k, false);
    },
    set(k, v) {
      const s = NG.state;
      if (!s) return;
      if (v === undefined) v = true;
      const prev = s.flags[k];
      if (prev === v) return;
      s.flags[k] = v;
      NG.events.emit('flag', { key: k, value: v, prev: prev });
    }
  };

  // ------------------------------------------------------------------ 지갑 (루멘 ℓ / 스파크 ⚡)
  NG.wallet = {
    get(cur) {
      const s = NG.state;
      return s ? s[cur || 'lumen'] | 0 : 0;
    },
    can(cur, n) {
      return NG.wallet.get(cur) >= n;
    },
    add(cur, n, reason) {
      const s = NG.state;
      n = Math.round(n);
      if (!s || !n) return 0;
      s[cur] = Math.max(0, (s[cur] | 0) + n);
      if (cur === 'lumen' && n > 0) s.stats.earned += n;
      NG.events.emit('wallet', { cur: cur, value: s[cur], delta: n, reason: reason || '' });
      return n;
    },
    spend(cur, n, reason) {
      const s = NG.state;
      n = Math.round(n);
      if (!s || n < 0 || (s[cur] | 0) < n) return false;
      s[cur] -= n;
      if (cur === 'lumen') s.stats.spent += n;
      NG.events.emit('wallet', { cur: cur, value: s[cur], delta: -n, reason: reason || '' });
      return true;
    },
    get lumen() {
      return NG.wallet.get('lumen');
    },
    get spark() {
      return NG.wallet.get('spark');
    }
  };

  // ------------------------------------------------------------------ 아이템 레지스트리
  // item = { id, name, icon(이모지), cat, sell, buy?, desc?, dex?(도감 분류 id), rar?, place?, seed?, food?, key?, onBuy? }
  NG.items = {};
  NG.addItems = function (list) {
    list.forEach(function (it) {
      if (it.sell == null) it.sell = 0;
      NG.items[it.id] = it;
    });
  };
  NG.item = id => NG.items[id] || { id: id, name: id, icon: '❔', cat: 'misc', sell: 0 };

  // ------------------------------------------------------------------ 가방
  const STACK = 99;
  NG.inv = {
    STACK: STACK,
    count(id) {
      let n = 0;
      const inv = NG.state.inv;
      for (let i = 0; i < inv.length; i++) if (inv[i].id === id) n += inv[i].n;
      return n;
    },
    has(id, n) {
      return NG.inv.count(id) >= (n || 1);
    },
    free() {
      return NG.state.bagSize - NG.state.inv.length;
    },
    room(id) {
      // id를 앞으로 몇 개 더 넣을 수 있나
      const it = NG.item(id);
      if (it.key) return 1;
      let r = NG.inv.free() * STACK;
      const inv = NG.state.inv;
      for (let i = 0; i < inv.length; i++) if (inv[i].id === id) r += STACK - inv[i].n;
      return r;
    },
    canAdd(id, n) {
      return NG.inv.room(id) >= (n || 1);
    },
    add(id, n, source) {
      // 실제로 들어간 개수를 돌려줌. 'gain' 이벤트 발행
      const s = NG.state,
        it = NG.item(id);
      n = n == null ? 1 : n;
      if (n <= 0) return 0;
      let added = 0;
      if (it.key) {
        if (!s.keys[id]) {
          s.keys[id] = true;
          added = 1;
        }
      } else {
        let left = n;
        const inv = s.inv;
        for (let i = 0; i < inv.length && left > 0; i++)
          if (inv[i].id === id && inv[i].n < STACK) {
            const k = Math.min(left, STACK - inv[i].n);
            inv[i].n += k;
            left -= k;
          }
        while (left > 0 && inv.length < s.bagSize) {
          const k = Math.min(left, STACK);
          inv.push({ id: id, n: k });
          left -= k;
        }
        added = n - left;
      }
      if (added > 0) {
        if (it.dex) {
          const first = !s.dex[id];
          s.dex[id] = (s.dex[id] || 0) + added;
          if (first) NG.events.emit('dex:new', { id: id, cat: it.dex });
        }
        NG.events.emit('gain', { id: id, n: added, source: source || '' });
      }
      return added;
    },
    remove(id, n) {
      n = n == null ? 1 : n;
      if (NG.inv.count(id) < n) return false;
      const inv = NG.state.inv;
      for (let i = inv.length - 1; i >= 0 && n > 0; i--)
        if (inv[i].id === id) {
          const k = Math.min(n, inv[i].n);
          inv[i].n -= k;
          n -= k;
          if (inv[i].n <= 0) inv.splice(i, 1);
        }
      NG.events.emit('inv', { id: id });
      return true;
    },
    list(filter) {
      return NG.state.inv.filter(s => !filter || filter(NG.item(s.id), s));
    }
  };
  NG.perk = id => !!(NG.state && NG.state.keys[id]);

  // ------------------------------------------------------------------ 경제
  const mods = [];
  NG.economy = {
    addModifier(fn) {
      mods.push(fn);
      return fn;
    }, // fn(price, id, mode, item) → price
    removeModifier(fn) {
      const i = mods.indexOf(fn);
      if (i >= 0) mods.splice(i, 1);
    },
    basePrice(id, mode) {
      const it = NG.item(id);
      return mode === 'buy' ? (it.buy != null ? it.buy : it.sell * 2) : it.sell;
    },
    priceOf(id, mode) {
      mode = mode || 'sell';
      const it = NG.item(id);
      let p = NG.economy.basePrice(id, mode);
      for (let i = 0; i < mods.length; i++) {
        try {
          const r = mods[i](p, id, mode, it);
          if (typeof r === 'number' && isFinite(r)) p = r;
        } catch (e) {
          console.error('[NG.economy] modifier', e);
        }
      }
      p = Math.round(p);
      return p < 0 ? 0 : p;
    },
    sell(id, n) {
      // 가방에서 n개 팔기 → 받은 루멘
      n = Math.min(n == null ? 1 : n, NG.inv.count(id));
      if (n <= 0) return 0;
      const unit = NG.economy.priceOf(id, 'sell');
      if (unit <= 0) return 0;
      NG.inv.remove(id, n);
      const total = unit * n;
      NG.wallet.add('lumen', total, 'sell');
      NG.state.stats.sold += total;
      NG.events.emit('sell', { id: id, n: n, total: total, unit: unit });
      return total;
    },
    buy(id, n, opts) {
      // opts: { price, cur, shop } → 성공 여부
      opts = opts || {};
      n = n || 1;
      const it = NG.item(id),
        cur = opts.cur || 'lumen';
      const unit = opts.price != null ? opts.price : NG.economy.priceOf(id, 'buy');
      const total = unit * n;
      if (!NG.wallet.can(cur, total)) return false;
      if (!it.onBuy && !NG.inv.canAdd(id, n)) return false;
      NG.wallet.spend(cur, total, 'buy');
      if (it.onBuy) it.onBuy(it, n);
      else NG.inv.add(id, n, 'buy');
      NG.events.emit('buy', { id: id, n: n, total: total, cur: cur, shop: opts.shop || '' });
      return true;
    }
  };

  // ------------------------------------------------------------------ 도감
  NG.dex = {
    cats: [], // [{id, name, icon}]
    addCategory(def) {
      if (!NG.dex.cats.some(c => c.id === def.id)) NG.dex.cats.push(def);
      return def;
    },
    entries(cat) {
      return Object.keys(NG.items)
        .map(k => NG.items[k])
        .filter(it => it.dex && (!cat || it.dex === cat));
    },
    has(id) {
      return !!(NG.state && NG.state.dex[id]);
    },
    found(cat) {
      return NG.dex.entries(cat).filter(it => NG.dex.has(it.id)).length;
    },
    total(cat) {
      return NG.dex.entries(cat).length;
    }
  };

  // 분류를 다 채우면 축하 + 보너스 500ℓ (한 분류에 한 번). 'dex:complete' 이벤트 발행
  NG.events.on('dex:new', function (e) {
    const s = NG.state,
      cat = NG.dex.cats.filter(c => c.id === e.cat)[0];
    if (!s || !cat || NG.dex.found(e.cat) < NG.dex.total(e.cat)) return;
    const key = 'dexdone_' + e.cat;
    if (s.flags[key]) return;
    s.flags[key] = true;
    NG.wallet.add('lumen', 500, 'dex');
    if (NG.ui) NG.ui.card({ icon: cat.icon, title: cat.name + ' 도감 완성!', sub: '축하 보너스 +500ℓ', badge: '완성', ms: 4200 });
    if (NG.audio) NG.audio.sfx('fanfare');
    NG.events.emit('dex:complete', { cat: e.cat });
  });

  // ------------------------------------------------------------------ 타일 종류 / 오브젝트 종류
  // 타일: NG.tiles.add('NAME', { walk, water?, loc?, soil?, anim?, draw(g, variant, frame, rnd) }) → 숫자 id
  NG.tiles = {
    defs: [],
    ids: {},
    add(name, def) {
      def.id = NG.tiles.defs.length;
      def.name = name;
      NG.tiles.defs.push(def);
      NG.tiles.ids[name] = def.id;
      return def.id;
    },
    get(id) {
      return NG.tiles.defs[id];
    }
  };
  // 오브젝트: NG.objects.register('kind', { solid, flat, h, draw(ctx,o,x,y,t,zone), light(o,zone), interact(o,ctx), label(o,zone) })
  NG.objects = {
    kinds: {},
    register(kind, def) {
      NG.objects.kinds[kind] = Object.assign(NG.objects.kinds[kind] || { kind: kind }, def);
      return NG.objects.kinds[kind];
    },
    get(kind) {
      return NG.objects.kinds[kind];
    }
  };

  // ------------------------------------------------------------------ 피처 (2단계 기능이 꽂히는 자리)
  NG.features = {
    list: [],
    byId: {},
    register(def) {
      if (!def || !def.id) {
        console.warn('[NG.features] id가 없는 피처');
        return;
      }
      if (NG.features.byId[def.id]) NG.features.list.splice(NG.features.list.indexOf(NG.features.byId[def.id]), 1);
      NG.features.byId[def.id] = def;
      NG.features.list.push(def);
      return def;
    },
    get(id) {
      return NG.features.byId[id];
    },
    call(hook, a, b, c) {
      const l = NG.features.list;
      for (let i = 0; i < l.length; i++)
        if (typeof l[i][hook] === 'function') {
          try {
            l[i][hook](a, b, c);
          } catch (e) {
            console.error('[NG.features] ' + l[i].id + '.' + hook, e);
          }
        }
    },
    onAction(target) {
      const l = NG.features.list;
      for (let i = 0; i < l.length; i++)
        if (typeof l[i].onAction === 'function') {
          try {
            if (l[i].onAction(target) === true) return true;
          } catch (e) {
            console.error('[NG.features] ' + l[i].id + '.onAction', e);
          }
        }
      return false;
    }
  };

  // ------------------------------------------------------------------ 시계 도우미
  NG.time = {
    DAY_SEC: 720,
    MIN_PER_SEC: 2,
    h() {
      return Math.floor(NG.state.time / 60) % 24;
    },
    m() {
      return Math.floor(NG.state.time % 60);
    },
    hf() {
      return NG.state.time / 60;
    }, // 소수 시각 (14.5 = 14:30)
    str() {
      const h = NG.time.h(),
        m = NG.time.m();
      return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
    },
    isNight() {
      const h = NG.time.h();
      return h >= 18 || h < 6;
    },
    isDay() {
      return !NG.time.isNight();
    },
    within(a, b) {
      const h = NG.time.hf();
      return a <= b ? h >= a && h < b : h >= a || h < b;
    }, // 16~04시처럼 자정을 넘는 구간 지원
    abs() {
      return NG.state.clock;
    } // 게임 시작부터 흐른 총 게임 분 (버프 만료 비교용)
  };
  NG.buff = {
    add(id, gameHours) {
      NG.state.buffs[id] = NG.time.abs() + gameHours * 60;
      NG.events.emit('buff', { id: id });
    },
    on(id) {
      const s = NG.state;
      return !!(s && s.buffs[id] && s.buffs[id] > NG.time.abs());
    }
  };
})();
