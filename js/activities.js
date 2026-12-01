// 반짝골 일기 — activities.js : 행동 버튼의 문맥 판정(NG.act)과 활동들 — 나무 흔들기, 줍기, 낚시, 버그 잡기, 케이블, 고철 더미, 텃밭, 문/침대/랜드마크
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    T = NG.T,
    W = NG.world,
    Z = NG.zones,
    UI = NG.ui,
    D = NG.data,
    P = NG.player;
  const A = (NG.act = {});
  const sfx = n => NG.audio.sfx(n);
  const reg = NG.objects.register;

  // ================================================================== 문맥 판정
  A.SWING_R = 15; // 뜰채 범위: 발 중심에서 앞으로 14px 지점을 중심으로 반경 15px
  A.swingCenter = function () {
    const d = NG.DIRS[P.dir];
    return [P.x + d[0] * 14, P.y - 3 + d[1] * 14];
  };
  A.npcInFront = function () {
    const d = NG.DIRS[P.dir],
      cx = P.x + d[0] * 10,
      cy = P.y - 3 + d[1] * 10,
      zid = Z.cur.id;
    let best = null,
      bd = 19;
    NG.npcs.forEach(function (n) {
      if (n.zone !== zid || n.hidden) return;
      const dd = U.dist(n.x, n.y - 3, cx, cy);
      if (dd < bd) {
        bd = dd;
        best = n;
      }
    });
    return best;
  };
  A.isSoil = function (z, tx, ty) {
    if (!W.inb(z, tx, ty)) return false;
    const td = W.tdef(z, tx, ty);
    if (td && td.soil) return true;
    const f = z.floors.get(ty * z.w + tx);
    return !!(f && NG.item(f).place && NG.item(f).place.type === 'soil');
  };
  function objTarget(z, tx, ty, under) {
    const o = W.obj(z, tx, ty);
    if (!o) return null;
    const k = W.kind(o);
    if (!k || !k.interact || (under && !k.underfoot)) return null;
    const lab = k.label ? k.label(o, z) : '살펴보기';
    if (lab === false) return null;
    const a = W.anchor(z, tx, ty);
    return {
      type: o.k === 'landmark' ? 'landmark' : 'obj',
      id: o.lm || o.id || null,
      kind: o.k,
      obj: o,
      tx: a % z.w,
      ty: Math.floor(a / z.w),
      zone: z,
      label: lab,
      icon: typeof k.icon === 'function' ? k.icon(o) : k.icon || '✋'
    };
  }
  // 지금 행동 키를 누르면 무엇을 하게 되는가 (부작용 없음). 피처의 onAction(target) 이 받는 값도 이것
  A.target = function () {
    const z = Z.cur;
    if (NG.fishing.active) return { type: 'fishing', label: NG.fishing.phase === 'bite' ? '당겨!' : '기다리기…', icon: '🎣' };
    if (NG.build.active) return NG.build.target();
    if (z.def.bugs) {
      const c = A.swingCenter(),
        bs = NG.bugs.inSwing(c[0], c[1], A.SWING_R);
      if (bs.length) return { type: 'bug', bug: bs[0], id: bs[0].id, zone: z, label: '잡기', icon: '🥅' };
    }
    const n = A.npcInFront();
    if (n) return { type: 'npc', npc: n, id: n.id, zone: z, label: n.kind === 'keeper' ? '상점' : '대화', icon: '💬' };
    const f = W.frontOf(P),
      me = W.tileOf(P.x, P.y);
    let t = objTarget(z, f[0], f[1], false) || objTarget(z, me[0], me[1], true);
    if (t) return t;
    const td = W.tdef(z, f[0], f[1]);
    if (td && td.water && W.inb(z, f[0], f[1])) return { type: 'water', loc: td.loc, tx: f[0], ty: f[1], zone: z, label: '낚시', icon: '🎣' };
    if (A.isSoil(z, f[0], f[1]) && !W.raw(z, f[0], f[1])) return { type: 'soil', tx: f[0], ty: f[1], zone: z, label: '심기', icon: '🌱' };
    if (A.isSoil(z, me[0], me[1]) && !W.raw(z, me[0], me[1])) return { type: 'soil', tx: me[0], ty: me[1], zone: z, label: '심기', icon: '🌱' };
    return { type: 'none', tx: f[0], ty: f[1], zone: z, label: z.def.bugs ? '뜰채' : '', icon: z.def.bugs ? '🥅' : '✋' };
  };
  A.do = function () {
    if (!NG.state || UI.isBlocking() || Z.fade) return;
    if (NG.fishing.active) {
      NG.fishing.press();
      return;
    }
    if (P.lock > 0) return;
    const t = A.target();
    if (t.type === 'build') {
      NG.build.act(t);
      return;
    }
    if (NG.features.onAction(t)) return;
    switch (t.type) {
      case 'bug':
      case 'none':
        if (t.zone.def.bugs) swingNet();
        break;
      case 'npc':
        P.face(t.npc.x, t.npc.y - 3);
        if (t.npc.onTalk) t.npc.onTalk();
        else NG.social.talk(t.npc);
        break;
      case 'obj':
      case 'landmark': {
        const k = W.kind(t.obj);
        if (k && k.interact) k.interact(t.obj, t);
        break;
      }
      case 'water':
        NG.fishing.start(t);
        break;
      case 'soil':
        plantFlow(t);
        break;
    }
  };
  let hintT = 0;
  A.update = function (dt) {
    NG.fishing.update(dt);
    hintT -= dt;
    if (hintT <= 0) {
      hintT = 0.12;
      const t = (A.last = A.target());
      NG.hud.setHint(t.label || '', t.icon, t.type === 'none');
    }
  };

  // ================================================================== 버그 잡기 (뜰채)
  function swingNet() {
    const c = A.swingCenter(),
      hits = NG.bugs.inSwing(c[0], c[1], A.SWING_R);
    sfx('swing');
    P.play('net', 0.35);
    const got = hits[0];
    if (got) {
      if (!NG.inv.canAdd(got.id, 1)) {
        UI.toast('가방이 가득 차서 잡을 수 없어요.', { icon: '🎒' });
        NG.bugs.scare(got);
        return;
      }
      NG.bugs.remove(got);
      NG.inv.add(got.id, 1, 'catch');
      NG.state.stats.bugs++;
      const it = got.it,
        isNew = NG.state.dex[got.id] === 1;
      sfx(it.sell >= 200 ? 'rare' : 'catch');
      UI.card({ icon: it.icon, title: it.name, sub: '잡았다! · ' + U.lum(it.sell), badge: isNew ? 'NEW' : '' });
      NG.events.emit('catch', { id: got.id, item: it });
    }
    NG.bugs.list.forEach(function (b) {
      if (b !== got && b.st !== 'flee' && U.dist(b.x, b.y, c[0], c[1]) < 44) NG.bugs.scare(b);
    });
    if (!got) NG.events.emit('swing', {});
  }
  A.swingNet = swingNet;

  // ================================================================== 데이터 낚시
  const F = (NG.fishing = { active: false, phase: '', t: 0, bx: 0, by: 0, dip: 0, spots: [], pending: [], fish: null });
  F.castable = function (z) {
    // 걸어서 갈 수 있는 둑·부두에서 찌가 닿는 물 타일 목록 (구역별 캐시, 길이 열리면 z._cast = null 로 초기화)
    if (z._cast) return z._cast;
    const set = new Set(),
      deep = new Set(),
      sp = z.spawns.default || { tx: 1, ty: 1 },
      reach = W.reach(z, sp.tx, sp.ty, -1);
    for (let y = 0; y < z.h; y++)
      for (let x = 0; x < z.w; x++) {
        if (!reach[y * z.w + x]) continue;
        for (let d = 0; d < 4; d++) {
          const dx = NG.DIRS[d][0],
            dy = NG.DIRS[d][1],
            t1 = W.tdef(z, x + dx, y + dy);
          if (!t1 || !t1.water || !W.inb(z, x + dx, y + dy)) continue;
          const t2 = W.tdef(z, x + dx * 2, y + dy * 2),
            far = t2 && t2.water && W.inb(z, x + dx * 2, y + dy * 2);
          const bx = far ? x + dx * 2 : x + dx,
            by = far ? y + dy * 2 : y + dy,
            td = W.tdef(z, bx, by);
          (td.loc === 'deep' ? deep : set).add(by * z.w + bx);
        }
      }
    return (z._cast = { normal: Array.from(set), deep: Array.from(deep) });
  };
  F.fillSpots = function (z) {
    // 지금 구역의 물결 포인트를 정원까지 채움 (기본: 보통 물 3 + 깊은 물 2, def.fishSpots = [n, n] 으로 변경 가능)
    if (!z || z !== Z.cur) return;
    const c = F.castable(z),
      fs = z.def.fishSpots || [3, 2];
    const want = [
      [false, fs[0]],
      [true, fs[1]]
    ];
    F.spots = F.spots.filter(s => s.zone === z.id);
    want.forEach(function (w) {
      const pool = w[0] ? c.deep : c.normal;
      let have = F.spots.filter(s => s.deep === w[0]).length + F.pending.filter(p => p.deep === w[0]).length,
        guard = 0;
      while (have < w[1] && pool.length && guard++ < 40) {
        const i = U.pick(pool);
        if (F.spots.some(s => s.i === i)) continue;
        F.spots.push({ zone: z.id, i: i, tx: i % z.w, ty: Math.floor(i / z.w), deep: w[0] });
        have++;
      }
    });
  };
  F.spotAt = function (z, tx, ty) {
    const i = ty * z.w + tx;
    return F.spots.filter(s => s.zone === z.id && s.i === i)[0] || null;
  };
  F.candidates = function (loc) {
    const night = NG.time.isNight(),
      rain = NG.state.rain;
    return Object.keys(NG.items)
      .map(k => NG.items[k])
      .filter(it => it.cat === 'fish' && it.loc === loc && (it.when === 'any' || !it.when || (it.when === 'night') === night) && (!it.rain || rain));
  };
  F.roll = function (loc, spot) {
    let c = F.candidates(loc);
    if (!c.length) return null;
    if (spot && c.some(it => it.rar !== 'c')) c = c.filter(it => it.rar !== 'c');
    const cnt = {};
    c.forEach(it => {
      cnt[it.rar] = (cnt[it.rar] || 0) + 1;
    });
    return U.wpick(c, it => (it.fishW != null ? it.fishW : (D.rarW[it.rar] || 30) / cnt[it.rar]));
  };
  F.start = function (t) {
    const z = t.zone,
      d = NG.DIRS[P.dir];
    if (NG.inv.free() <= 0) {
      UI.toast('가방이 가득 차서 낚시를 할 수 없어요.', { icon: '🎒' });
      sfx('error');
      return;
    }
    let bx = t.tx,
      by = t.ty;
    const t2 = W.tdef(z, bx + d[0], by + d[1]);
    if (t2 && t2.water && W.inb(z, bx + d[0], by + d[1])) {
      bx += d[0];
      by += d[1];
    }
    const loc = W.tdef(z, bx, by).loc || 'canal',
      spot = F.spotAt(z, bx, by) || F.spotAt(z, t.tx, t.ty);
    const fish = F.roll(loc, !!spot);
    if (!fish) {
      UI.toast('여기선 아무것도 안 잡힐 것 같다.', { icon: '🎣' });
      return;
    }
    F.active = true;
    F.phase = 'cast';
    F.t = 0;
    F.bx = bx * T + 8;
    F.by = by * T + 8;
    F.fish = fish;
    F.spot = spot;
    F.loc = loc;
    F.dip = 0;
    F.wait = U.rf(1.5, 5.0);
    F.fakes = [];
    const nf = U.ri(0, 2);
    for (let i = 0; i < nf; i++) {
      const ft = U.rf(0.7, F.wait - 0.6);
      if (ft > 0.7) F.fakes.push(ft);
    }
    F.fakes.sort((a, b) => a - b);
    F.fakeI = 0;
    P.play('cast', 0.3);
    sfx('cast');
    NG.events.emit('fish:cast', { loc: loc, spot: !!spot });
  };
  F.end = function () {
    F.active = false;
    F.phase = '';
  };
  F.cancel = function () {
    if (!F.active) return;
    F.end();
  };
  F.update = function (dt) {
    // 물결 포인트 재생성
    for (let i = F.pending.length - 1; i >= 0; i--) {
      F.pending[i].t -= dt;
      if (F.pending[i].t <= 0) {
        F.pending.splice(i, 1);
        F.fillSpots(Z.cur);
      }
    }
    if (!F.active) return;
    F.t += dt;
    if (F.dip > 0) F.dip -= dt;
    if (F.phase === 'cast') {
      if (F.t >= 0.3) {
        F.phase = 'wait';
        F.t = 0;
        sfx('plop');
      }
    } else if (F.phase === 'wait') {
      if (F.fakeI < F.fakes.length && F.t >= F.fakes[F.fakeI]) {
        F.fakeI++;
        F.dip = 0.28;
        sfx('fake');
      }
      if (F.t >= F.wait) {
        F.phase = 'bite';
        F.t = 0;
        sfx('bite');
        F.window = (D.fishWindow[F.fish.rar] || 0.7) + (UI.isTouch ? 0.15 : 0) + (NG.buff.on('focus') ? 0.1 : 0);
      }
    } else if (F.phase === 'bite') {
      if (F.t > F.window) {
        F.end();
        sfx('fail');
        UI.toast('놓쳤다… 다음엔 꼭!', { icon: '💦' });
        NG.events.emit('fish:miss', { id: F.fish.id });
      }
    }
  };
  F.press = function () {
    if (F.phase === 'cast') return;
    if (F.phase === 'wait') {
      if (F.t < 0.3) return;
      F.end();
      sfx('fail');
      UI.toast('앗, 너무 빨랐다!', { icon: '💦' });
      NG.events.emit('fish:miss', { id: F.fish.id, early: true });
      return;
    }
    if (F.phase !== 'bite') return;
    const it = F.fish,
      spot = F.spot;
    F.end();
    NG.inv.add(it.id, 1, 'fish');
    NG.state.stats.fish++;
    const isNew = NG.state.dex[it.id] === 1;
    sfx(it.rar === 'c' ? 'catch' : 'rare');
    P.play('pick', 0.3);
    UI.card({
      icon: it.icon,
      title: it.name,
      sub: [D.rarName[it.rar], D.locName[it.loc], U.lum(it.sell)].filter(Boolean).join(' · '),
      badge: isNew ? 'NEW' : ''
    });
    if (spot) {
      const i = F.spots.indexOf(spot);
      if (i >= 0) F.spots.splice(i, 1);
      F.pending.push({ t: U.rf(60, 120), deep: spot.deep });
    }
    NG.events.emit('fish', { id: it.id, item: it, loc: F.loc, spot: !!spot });
  };

  // ================================================================== 줍기 / 떨어뜨리기
  function give(id, n, source, quiet) {
    // 가방에 넣고 작은 알림. 꽉 찼으면 false
    if (!NG.inv.canAdd(id, n)) {
      UI.toast('가방이 가득 찼어요.', { icon: '🎒' });
      sfx('error');
      return false;
    }
    NG.inv.add(id, n, source);
    const it = NG.item(id);
    if (!quiet)
      UI.toast(it.name + (n > 1 ? ' ×' + n : '') + (NG.state.dex[id] === n && it.dex ? ' — 도감에 새로 기록!' : ''), { icon: it.icon, ms: 1500 });
    return true;
  }
  A.give = give;
  reg('item', {
    underfoot: true,
    icon: '🫳',
    label: () => '줍기',
    interact(o, t) {
      if (!give(o.id, 1, o.src || 'pickup')) return;
      W.remove(t.zone, t.tx, t.ty);
      sfx('pickup');
      P.play('pick', 0.14);
      if (o.src === 'shore') NG.state.stats.parts++;
      NG.events.emit('pickup', { id: o.id, source: o.src || 'pickup' });
    }
  });

  // ---- 홀로나무 흔들기
  reg('tree', {
    icon: '🌳',
    label: o => (o.st && o.st.f ? '흔들기' : '살펴보기'),
    interact(o, t) {
      if (!o.st || !o.st.f) {
        UI.toast('열매는 내일 다시 열릴 것 같다.', { icon: '🌳' });
        return;
      }
      o._sh = NG.env.t + 0.4;
      sfx('shake');
      P.play('shake', 0.4, function () {
        o.st.f = 0;
        NG.state.stats.shaken++;
        for (let i = 0; i < 2; i++) {
          const spot = W.findFree(t.zone, t.tx, t.ty, 2);
          if (spot) W.add(t.zone, spot[0], spot[1], { k: 'item', id: o.fruit, src: 'tree', dyn: 1 });
          else give(o.fruit, 1, 'tree');
        }
        sfx('drop');
        const lb = NG.items.b_ladybug;
        if (Math.random() < 0.1 && NG.bugs.zone() === t.zone && NG.bugs.okNow(lb)) {
          const b = NG.bugs.spawn('b_ladybug', t.tx, t.ty + 1);
          if (b) UI.toast('앗, 네온 무당벌레가 같이 떨어졌다!', { icon: '🐞' });
        }
        NG.events.emit('shake', { fruit: o.fruit, tx: t.tx, ty: t.ty });
      });
    }
  });

  // ---- 엉킨 케이블
  reg('cable', {
    underfoot: true,
    icon: '🪢',
    label: () => '뽑기',
    interact(o, t) {
      if (!NG.inv.canAdd('m_cable', 1)) {
        UI.toast('가방이 가득 찼어요.', { icon: '🎒' });
        sfx('error');
        return;
      }
      sfx('pull');
      P.play('pull', 0.3, function () {
        if (W.raw(t.zone, t.tx, t.ty) !== o) return;
        W.remove(t.zone, t.tx, t.ty);
        NG.state.stats.cables++;
        give('m_cable', 1, 'pull', true);
        UI.toast('케이블 뭉치', { icon: '🪢', ms: 1100 });
        NG.events.emit('pull', { tx: t.tx, ty: t.ty });
      });
    }
  });

  // ---- 고철 더미 (하루 한 번, 8초 안에 최대 6타)
  reg('scrap', {
    icon: '🔧',
    label: o => (NG.props.scrapSpent(o) ? '살펴보기' : '두드리기'),
    interact(o, t) {
      const s = NG.state;
      if (NG.props.scrapSpent(o)) {
        UI.toast('오늘은 더 나올 게 없어 보인다. 내일 다시 오자.', { icon: '🔧' });
        return;
      }
      if (o.st.d !== s.day) {
        o.st.d = s.day;
        o.st.hits = 0;
        o.st.start = s.clock;
      }
      o.st.hits++;
      o._hit = NG.env.t + 0.2;
      sfx('hit');
      P.play('hit', 0.2);
      s.stats.scrapHits++;
      const last = o.st.hits >= 6;
      let id = null;
      if (last) id = U.wpick(D.scrapRare, k => NG.items[k].w);
      else if (Math.random() < 0.05) {
        NG.wallet.add('lumen', 40, 'scrap');
        sfx('coin');
        UI.toast('루멘 동전 주머니! +40ℓ', { icon: '💰' });
      } else id = U.wpick(D.scrapCommon, k => NG.items[k].w);
      if (id) {
        const spot = W.findFree(t.zone, t.tx, t.ty, 2);
        if (spot) W.add(t.zone, spot[0], spot[1], { k: 'item', id: id, src: 'scrap', dyn: 1 });
        else give(id, 1, 'scrap');
      }
      if (last) {
        sfx('rare');
        UI.toast('여섯 번째! 값진 게 튀어나왔다!', { icon: '✨' });
      }
      NG.events.emit('scrap', { hits: o.st.hits, id: id, last: last });
    }
  });

  // ================================================================== 텃밭
  function plant(z, tx, ty, seedId) {
    const it = NG.item(seedId);
    if (!it.seed || !NG.inv.remove(seedId, 1)) return false;
    const need = Math.max(1, it.seed.days - (NG.perk('k_can') ? 1 : 0));
    W.add(z, tx, ty, { k: 'crop', id: it.seed.crop, g: 0, need: need, dyn: 1 });
    sfx('plant');
    P.play('pick', 0.2);
    UI.toast(U.josa(it.name, '을', '를') + ' 심었다. ' + need + '일 뒤에 수확!', { icon: '🌱', ms: 1800 });
    NG.events.emit('plant', { seed: seedId, crop: it.seed.crop, tx: tx, ty: ty });
    return true;
  }
  A.plant = plant;
  function plantFlow(t) {
    const seeds = NG.inv.list(it => !!it.seed);
    if (!seeds.length) {
      UI.toast('심을 씨앗이 없어요. 딸깍 상점에서 살 수 있어요.', { icon: '🌱' });
      return;
    }
    if (seeds.length === 1) {
      plant(t.zone, t.tx, t.ty, seeds[0].id);
      return;
    }
    const opts = seeds.map(s => ({
      label: NG.item(s.id).icon + ' ' + NG.item(s.id).name + ' ×' + s.n,
      sub: NG.item(s.id).seed.days + '일',
      value: s.id
    }));
    opts.push({ label: '그만두기', value: null });
    UI.choice(null, '어떤 씨앗을 심을까요?', opts, { cancel: opts.length - 1 }).then(function (id) {
      if (id && !W.raw(t.zone, t.tx, t.ty)) plant(t.zone, t.tx, t.ty, id);
    });
  }
  reg('crop', {
    underfoot: true,
    icon: o => ((o.g || 0) >= (o.need || 1) ? '🧺' : '🌱'),
    label: o => ((o.g || 0) >= (o.need || 1) ? '수확' : '살펴보기'),
    interact(o, t) {
      const it = NG.item(o.id),
        left = (o.need || 1) - (o.g || 0);
      if (left > 0) {
        UI.toast(it.name + ' — 앞으로 ' + left + '일. 비가 오면 더 빨리 자라요.', { icon: '🌱' });
        return;
      }
      if (!give(o.id, 1, 'harvest', true)) return;
      W.remove(t.zone, t.tx, t.ty);
      NG.state.stats.harvest++;
      sfx('pickup');
      P.play('pick', 0.2);
      UI.card({ icon: it.icon, title: it.name, sub: '수확했다! · ' + U.lum(it.sell), badge: NG.state.dex[o.id] === 1 ? 'NEW' : '' });
      NG.events.emit('harvest', { id: o.id, tx: t.tx, ty: t.ty });
    }
  });

  // ================================================================== 음식
  A.eat = function (id) {
    const it = NG.item(id);
    if (!it.food || !NG.inv.remove(id, 1)) return false;
    if (it.food.buff) NG.buff.add(it.food.buff, it.food.hours || 6);
    sfx('eat');
    UI.toast(it.food.msg || '맛있다!', { icon: it.icon, ms: 2600 });
    NG.events.emit('eat', { id: id });
    return true;
  };

  // ================================================================== 문 / 상점 / 시설
  A.openShop = async function (id) {
    if (id === 'ddalkkak') {
      const k = D.keepers.ddalkkak,
        st = NG.social.rs('ddalkkak');
      if (!NG.time.within(k.hours[0], k.hours[1])) {
        await UI.say(null, U.pick(k.lines.closed));
        return;
      }
      await UI.say('ddalkkak', U.pick(st.met ? k.lines.open : k.lines.first));
      st.met = true;
      NG.shop.open('ddalkkak');
    } else if (id === 'noodle') {
      const k = D.keepers.meokmul,
        st = NG.social.rs('meokmul');
      if (!NG.flags.has('stall')) {
        await UI.say(null, U.pick(k.lines.shut));
        return;
      }
      if (!NG.time.within(k.hours[0], k.hours[1])) {
        await UI.say(null, U.pick(k.lines.closed));
        return;
      }
      await UI.say('meokmul', U.pick(st.met ? k.lines.open : k.lines.first));
      st.met = true;
      NG.shop.open('noodle');
    } else NG.shop.open(id);
  };
  reg('door', {
    icon: '🚪',
    label: o => (o.to ? '들어가기' : o.shop ? '상점' : '노크'),
    interact(o) {
      if (o.to) {
        Z.travel(o.to, o.spawn || 'default');
        return;
      }
      if (o.shop) {
        A.openShop(o.shop);
        return;
      }
      if (o.home) {
        const n = NG.ents.get(o.home),
          r = D.residents[o.home];
        sfx('ui');
        if (n && n.hidden && !n.awake())
          UI.say(
            null,
            '(똑똑…) …쿨쿨. ' +
              U.josa(r.name, '은', '는') +
              ' 자고 있는 것 같다. 활동 시간: ' +
              r.hours[0] +
              '시~' +
              (r.hours[1] === 24 ? '자정' : r.hours[1] + '시')
          );
        else UI.say(null, '(똑똑…) 대답이 없다. ' + r.name + '의 집이다. 근처를 산책하고 있을지도 모른다.');
      }
    }
  });
  reg('landmark', {
    icon: '🔎',
    label: () => '살펴보기',
    interact(o) {
      UI.say(null, D.landmarkLines[o.lm] || ['아직 준비 중인 것 같다.']);
    }
  });
  reg('prop', {
    icon: '🔎',
    label: o => (o.msg ? '살펴보기' : false),
    interact(o) {
      if (o.msg) UI.say(null, o.msg);
    }
  });
  reg('lamp', {
    icon: '🔎',
    label: () => '살펴보기',
    interact(o) {
      UI.say(
        null,
        NG.flags.has('lamps')
          ? '가로등이 골목을 환하게 비추고 있다.'
          : o.weak
            ? '고장 난 가로등이 힘없이 깜빡거린다.'
            : '가로등이 꺼져 있다. 전기가 끊긴 지 오래된 것 같다.'
      );
    }
  });
  reg('fountain', {
    icon: '🔎',
    label: () => '살펴보기',
    interact() {
      UI.say(
        null,
        NG.flags.has('fountain')
          ? '홀로그램 물줄기가 분홍빛, 청록빛으로 솟아오른다. 예쁘다…'
          : '홀로 분수다. 물도 빛도 말라 있다. 언젠가 다시 켜지면 좋겠다.'
      );
    }
  });
  reg('barrier', {
    icon: '🔎',
    label: () => '살펴보기',
    interact() {
      UI.say(null, '차단봉이 내려가 있다. "부두 공사 중 — 이 너머는 통행 금지" 라고 적혀 있다.');
    }
  });
  reg('shuttlecar', {
    icon: '🔎',
    label: () => '살펴보기',
    interact() {
      UI.say(null, '바깥 구역으로 가는 호버 셔틀이 조용히 떠 있다. 문은 잠겨 있다.');
    }
  });
  reg('stall', {
    icon: '🍜',
    label: () => (NG.flags.has('stall') ? '포차' : '살펴보기'),
    interact() {
      A.openShop('noodle');
    }
  });
  reg('bed', {
    icon: '🛏️',
    label: () => (NG.time.isNight() ? '자기' : '침대'),
    interact() {
      // 낮잠으로 하루를 건너뛸 수는 없음: 저녁 6시~새벽 6시에만 잘 수 있고, 낮에는 일기 쓰기(저장)만
      if (!NG.time.isNight()) {
        UI.choice(null, '아직 해가 떠 있어서 잠이 오지 않는다. (저녁 6시부터 잘 수 있어요)', [
          { label: '📔 일기를 쓴다', sub: '저장', value: true },
          { label: '그만둔다', value: false }
        ], { cancel: 1 }).then(function (ok) {
          if (!ok) return;
          const saved = NG.save.write();
          sfx(saved ? 'pickup' : 'error');
          UI.toast(saved ? '오늘 일을 일기에 적었다. (저장 완료)' : '저장하지 못했어요.', { icon: '📔' });
        });
        return;
      }
      UI.choice(
        null,
        '캡슐에 누워 잘까요? 내일 아침 6시에 일어나요. (자면 저장돼요)',
        [
          { label: '😴 잔다', value: true },
          { label: '조금 더 논다', value: false }
        ],
        { cancel: 1 }
      ).then(function (ok) {
        if (ok) NG.game.sleep();
      });
    }
  });
  reg('lotdoor', {
    icon: '🚪',
    label: () => '골목으로',
    interact() {
      Z.travel('district', 'home');
    }
  });
  reg('lotsign', {
    icon: '📐',
    label: () => '살펴보기',
    interact() {
      const lv = NG.flags.get('lotLevel', 0) | 0;
      if (lv >= 3) {
        UI.say(null, '옥상 확장 안내판이다. "축하합니다! 옥상을 끝까지 넓혔습니다."');
        return;
      }
      const cost = D.lotCost[lv + 1];
      UI.choice(
        null,
        '옥상 확장 ' + (lv + 1) + '단계 공사 — ' + U.lum(cost) + '. 지을 수 있는 자리가 넓어져요. 공사를 맡길까요?',
        [
          { label: '맡긴다', sub: '가진 돈 ' + U.lum(NG.state.lumen), value: true },
          { label: '다음에', value: false }
        ],
        { cancel: 1 }
      ).then(function (ok) {
        if (!ok) return;
        if (!NG.wallet.spend('lumen', cost, 'lot')) {
          sfx('error');
          UI.toast('루멘이 모자라요.', { icon: '💸' });
          return;
        }
        NG.flags.set('lotLevel', lv + 1);
        sfx('fanfare');
        UI.toast('옥상이 넓어졌어요! (' + (lv + 1) + '단계)', { icon: '🏗️', ms: 3200 });
      });
    }
  });
  reg('piece', {
    icon: '🫳',
    label(o) {
      const pl = NG.item(o.id).place;
      return pl && pl.type === 'wall' ? false : '줍기';
    },
    interact(o, t) {
      if (!give(o.id, 1, 'pickup', true)) return;
      W.remove(t.zone, t.tx, t.ty);
      sfx('remove');
      P.play('pick', 0.15);
      UI.toast(U.josa(NG.item(o.id).name, '을', '를') + ' 다시 챙겼다.', { icon: NG.item(o.id).icon, ms: 1300 });
      NG.events.emit('remove', { id: o.id, zone: t.zone.id, tx: t.tx, ty: t.ty });
    }
  });
  // 물결 포인트는 지금 있는 구역 것만 유지
  NG.events.on('zone:enter', function () {
    F.end();
    F.spots = [];
    F.pending = [];
    F.fillSpots(Z.cur);
  });
})();
