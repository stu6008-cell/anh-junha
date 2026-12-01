// 반짝골 일기 — save.js : localStorage 저장/불러오기 (키 하나에 { v, t, core, zones, features })
(function () {
  'use strict';
  const NG = window.NG,
    Z = NG.zones;
  const S = (NG.save = { KEY: 'banjjakgol.save.v1', last: 0 });
  let cache; // 마지막으로 읽은 저장 (없으면 null)
  let keep = {}; // 지금 등록되지 않은 피처의 저장 데이터는 그대로 보존

  function store() {
    try {
      return window.localStorage;
    } catch (e) {
      return null;
    }
  }
  S.peek = function () {
    if (cache !== undefined) return cache;
    cache = null;
    try {
      const ls = store(),
        raw = ls && ls.getItem(S.KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && d.core && typeof d.core.day === 'number') cache = d;
      }
    } catch (e) {
      cache = null;
    }
    return cache;
  };
  S.exists = () => !!S.peek();
  S.clear = function () {
    cache = null;
    keep = {};
    try {
      const ls = store();
      if (ls) ls.removeItem(S.KEY);
    } catch (e) {
      /* 무시 */
    }
  };

  S.collect = function () {
    const s = NG.state,
      p = NG.player;
    if (Z.cur) {
      s.zone = Z.cur.id;
      s.x = p.x;
      s.y = p.y;
      s.dir = p.dir;
    }
    s.settings.mute = NG.audio.muted;
    const feats = Object.assign({}, keep);
    NG.features.list.forEach(function (f) {
      if (typeof f.save !== 'function') return;
      try {
        const d = f.save();
        if (d !== undefined) feats[f.id] = d;
      } catch (e) {
        console.error('[NG.save] ' + f.id + '.save', e);
      }
    });
    return { v: NG.VERSION, t: Date.now(), core: s, zones: Z.saveAll(), features: feats };
  };
  S.write = function () {
    if (!NG.state || NG.ui.titleOpen) return false;
    try {
      const data = S.collect(),
        raw = JSON.stringify(data, function (k, v) {
          return k.charAt(0) === '_' ? undefined : v;
        });
      const ls = store();
      if (!ls) return false;
      ls.setItem(S.KEY, raw);
      cache = JSON.parse(raw);
      S.last = Date.now();
      NG.events.emit('save', {});
      return true;
    } catch (e) {
      console.warn('[NG.save] 저장하지 못했어요:', e && e.message);
      return false;
    }
  };
  S.read = function () {
    cache = undefined;
    const d = S.peek();
    keep = d && d.features ? Object.assign({}, d.features) : {};
    return d;
  };
  // 저장된 core 를 새 상태 틀 위에 얹어 빠진 필드를 채움
  S.mergeCore = function (core) {
    const def = NG.newState(core.name, core.hood);
    const s = Object.assign(NG.newState(core.name, core.hood), core);
    s.stats = Object.assign(def.stats, core.stats || {});
    s.settings = Object.assign({ mute: false, music: true }, core.settings || {});
    if (!s.reqs || !s.reqs.active) s.reqs = { day: 0, offers: {}, active: [] };
    // 저장 과정에서 끊어진 부탁 참조를 다시 이어 줌 (active 의 항목 = offers 의 같은 key)
    s.reqs.active = s.reqs.active.map(function (q) {
      const o = s.reqs.offers[q.from];
      if (o && o.key === q.key) {
        Object.assign(o, q);
        return o;
      }
      return q;
    });
    ['inv', 'dex', 'flags', 'keys', 'res', 'buffs', 'daily'].forEach(function (k) {
      if (!s[k] || typeof s[k] !== 'object') s[k] = def[k];
    });
    if (typeof s.clock !== 'number') s.clock = 0;
    return s;
  };
})();
