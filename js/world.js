// 반짝골 일기 — world.js : 구역(zone) 레지스트리와 이동(페이드), 타일/오브젝트 층 조회, 충돌, 길찾기, 구역 저장/복원
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    T = NG.T;
  const Z = (NG.zones = { defs: {}, inst: {}, cur: null, fade: null, keep: {} });
  const W = (NG.world = {});
  NG.DIRS = [
    [0, 1],
    [-1, 0],
    [1, 0],
    [0, -1]
  ]; // 방향: 0 아래, 1 왼쪽, 2 오른쪽, 3 위

  // ------------------------------------------------------------------ 구역 등록/생성
  // def = { name, w, h, generate(zone, rnd), spawns:{이름:{tx,ty,dir}}, ambient:{rain, light:{color,alpha,nf}, music},
  //         update(zone,dt), drawUnder(ctx,zone,view), drawOver(ctx,zone,view), onEnter(zone,from), onLeave(zone,to),
  //         newDay(zone,day,info), sync(zone), canBuild(zone,tx,ty,item), save(zone), load(zone,data) }
  Z.register = function (id, def) {
    def.id = id;
    def.ambient = def.ambient || {};
    def.spawns = def.spawns || {};
    Z.defs[id] = def;
    return def;
  };
  Z.create = function (id) {
    const def = Z.defs[id];
    if (!def) {
      console.warn('[NG.zones] 등록되지 않은 구역: ' + id);
      return null;
    }
    const n = def.w * def.h;
    const zone = {
      id: id,
      def: def,
      w: def.w,
      h: def.h,
      tiles: new Uint8Array(n),
      vars: new Uint8Array(n),
      solid: new Uint8Array(n),
      objs: new Map(), // 타일 인덱스 → 오브젝트 {k:'종류', ...}
      floors: new Map(), // 타일 인덱스 → 바닥 조각 아이템 id (내 옥상 등)
      buildings: [],
      lights: [],
      strings: [],
      keyTiles: [],
      areas: {},
      spawns: {},
      data: {}
    };
    Object.keys(def.spawns).forEach(k => {
      zone.spawns[k] = def.spawns[k];
    });
    const hs = U.hashStr(id);
    for (let i = 0; i < n; i++) {
      const h = U.hash(NG.SEED, i, hs);
      zone.vars[i] = h < 0.08 ? 3 : Math.floor(U.hash(NG.SEED + 1, i, hs) * 3);
    }
    if (def.generate) def.generate(zone, U.rng((NG.SEED ^ hs) >>> 0));
    Z.inst[id] = zone;
    if (def.sync && NG.state) def.sync(zone);
    NG.events.emit('zone:create', { id: id, zone: zone }); // 피처가 다른 구역에 고정 오브젝트를 덧붙일 기회
    return zone;
  };
  Z.regen = function (id) {
    if (Z.cur && Z.cur.id === id) return null;
    delete Z.inst[id];
    return Z.create(id);
  }; // 구역을 처음 상태로 다시 생성 (지금 있는 구역은 불가)
  Z.get = id => Z.inst[id] || Z.create(id);
  Z.reset = function () {
    Z.inst = {};
    Z.cur = null;
    Z.fade = null;
    Z.keep = {};
  };

  // ------------------------------------------------------------------ 타일/오브젝트 조회
  W.idx = (z, tx, ty) => ty * z.w + tx;
  W.inb = (z, tx, ty) => tx >= 0 && ty >= 0 && tx < z.w && ty < z.h;
  W.tile = (z, tx, ty) => (W.inb(z, tx, ty) ? z.tiles[ty * z.w + tx] : 0);
  W.tdef = (z, tx, ty) => NG.tiles.defs[W.tile(z, tx, ty)];
  W.set = function (z, tx, ty, name) {
    if (W.inb(z, tx, ty)) z.tiles[ty * z.w + tx] = typeof name === 'number' ? name : NG.tiles.ids[name];
  };
  W.fill = function (z, x0, y0, x1, y1, name) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) W.set(z, x, y, name);
  };
  W.raw = (z, tx, ty) => (W.inb(z, tx, ty) ? z.objs.get(ty * z.w + tx) : undefined);
  W.anchor = function (z, tx, ty) {
    if (!W.inb(z, tx, ty)) return -1;
    const i = ty * z.w + tx,
      o = z.objs.get(i);
    return o ? (o.k === '_ref' ? o.ref : i) : -1;
  };
  W.obj = function (z, tx, ty) {
    const a = W.anchor(z, tx, ty);
    return a < 0 ? null : z.objs.get(a) || null;
  };
  W.kind = o => (o ? NG.objects.kinds[o.k] : null);
  // 오브젝트 놓기. obj.w/obj.h(타일)가 있으면 나머지 칸에 참조를 깔아 둠. 이미 뭔가 있으면 null
  W.add = function (z, tx, ty, obj) {
    const w = obj.w || 1,
      h = obj.h || 1;
    for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) if (!W.inb(z, x, y) || z.objs.has(y * z.w + x)) return null;
    const a = ty * z.w + tx;
    for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) z.objs.set(y * z.w + x, x === tx && y === ty ? obj : { k: '_ref', ref: a });
    return obj;
  };
  W.remove = function (z, tx, ty) {
    const a = W.anchor(z, tx, ty);
    if (a < 0) return null;
    const o = z.objs.get(a),
      w = o.w || 1,
      h = o.h || 1,
      ax = a % z.w,
      ay = Math.floor(a / z.w);
    for (let y = ay; y < ay + h; y++) for (let x = ax; x < ax + w; x++) z.objs.delete(y * z.w + x);
    return o;
  };
  W.objSolid = function (o, z) {
    const k = NG.objects.kinds[o.k];
    if (!k) return false;
    return typeof k.solid === 'function' ? !!k.solid(o, z) : !!k.solid;
  };
  W.solid = function (z, tx, ty) {
    if (!W.inb(z, tx, ty)) return true;
    const i = ty * z.w + tx;
    if (!NG.tiles.defs[z.tiles[i]].walk || z.solid[i]) return true;
    let o = z.objs.get(i);
    if (!o) return false;
    if (o.k === '_ref') o = z.objs.get(o.ref);
    return o ? W.objSolid(o, z) : false;
  };
  W.walkable = (z, tx, ty) => !W.solid(z, tx, ty);
  W.tileOf = (x, y) => [Math.floor(x / T), Math.floor((y - 3) / T)]; // 발 중심이 있는 타일
  W.frontOf = function (e) {
    const d = NG.DIRS[e.dir];
    return [Math.floor((e.x + d[0] * T) / T), Math.floor((e.y - 3 + d[1] * T) / T)];
  };
  W.entityOn = function (z, tx, ty) {
    // 플레이어나 주민이 그 타일에 서 있는가
    if (z !== Z.cur) return false;
    const p = NG.player;
    if (p) {
      const t = W.tileOf(p.x, p.y);
      if (t[0] === tx && t[1] === ty) return true;
    }
    const l = NG.npcs || [];
    for (let i = 0; i < l.length; i++) {
      const n = l[i];
      if (n.zone !== z.id || n.hidden) continue;
      const t = W.tileOf(n.x, n.y);
      if (t[0] === tx && t[1] === ty) return true;
    }
    return false;
  };
  W.free = (z, tx, ty) => W.inb(z, tx, ty) && !W.solid(z, tx, ty) && !z.objs.has(ty * z.w + tx) && !W.entityOn(z, tx, ty);
  // 발 상자(가로 2*hw, 세로 6)가 막힌 타일과 겹치는가
  W.boxHits = function (z, x, y, hw) {
    hw = hw || 4;
    const x0 = Math.floor((x - hw) / T),
      x1 = Math.floor((x + hw - 0.01) / T),
      y0 = Math.floor((y - 6) / T),
      y1 = Math.floor((y - 0.01) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (W.solid(z, tx, ty)) return true;
    return false;
  };
  // (tx,ty) 둘레에서 빈 타일 찾기 — 가까운 것부터, 같은 거리는 무작위
  W.findFree = function (z, tx, ty, r, rnd, pred) {
    for (let d = 1; d <= r; d++) {
      const c = [];
      for (let y = ty - d; y <= ty + d; y++)
        for (let x = tx - d; x <= tx + d; x++) {
          if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) !== d) continue;
          if (W.free(z, x, y) && (!pred || pred(x, y))) c.push([x, y]);
        }
      if (c.length) return U.pick(c, rnd);
    }
    return null;
  };
  // 바닥에 물건 떨어뜨리기 → 성공 여부
  W.drop = function (z, tx, ty, itemId, r) {
    const spot = W.findFree(z, tx, ty, r || 2);
    if (!spot) return false;
    W.add(z, spot[0], spot[1], { k: 'item', id: itemId, dyn: 1 });
    return true;
  };

  // ------------------------------------------------------------------ 길찾기 (4방향 BFS)
  W.reach = function (z, sx, sy, blockIdx) {
    // 도달 가능한 타일 표시(Uint8Array)
    const seen = new Uint8Array(z.w * z.h);
    if (!W.inb(z, sx, sy)) return seen;
    const q = [sy * z.w + sx];
    seen[q[0]] = 1;
    for (let h = 0; h < q.length; h++) {
      const i = q[h],
        x = i % z.w,
        y = (i - x) / z.w;
      for (let d = 0; d < 4; d++) {
        const nx = x + NG.DIRS[d][0],
          ny = y + NG.DIRS[d][1];
        if (!W.inb(z, nx, ny)) continue;
        const ni = ny * z.w + nx;
        if (seen[ni] || ni === blockIdx || W.solid(z, nx, ny)) continue;
        seen[ni] = 1;
        q.push(ni);
      }
    }
    return seen;
  };
  W.path = function (z, sx, sy, tx, ty, maxLen) {
    // [[x,y],…] (출발 타일 제외) 또는 null
    if (!W.inb(z, sx, sy) || !W.inb(z, tx, ty)) return null;
    if (sx === tx && sy === ty) return [];
    const n = z.w * z.h,
      prev = new Int32Array(n).fill(-1),
      start = sy * z.w + sx,
      goal = ty * z.w + tx;
    const q = [start];
    prev[start] = start;
    for (let h = 0; h < q.length; h++) {
      const i = q[h];
      if (i === goal) break;
      const x = i % z.w,
        y = (i - x) / z.w;
      for (let d = 0; d < 4; d++) {
        const nx = x + NG.DIRS[d][0],
          ny = y + NG.DIRS[d][1];
        if (!W.inb(z, nx, ny)) continue;
        const ni = ny * z.w + nx;
        if (prev[ni] >= 0 || W.solid(z, nx, ny)) continue;
        prev[ni] = i;
        q.push(ni);
      }
    }
    if (prev[goal] < 0) return null;
    const out = [];
    let c = goal;
    while (c !== start) {
      out.push([c % z.w, Math.floor(c / z.w)]);
      c = prev[c];
      if (out.length > (maxLen || 400)) return null;
    }
    return out.reverse();
  };
  // (tx,ty)를 막으면 플레이어가 중요한 곳(출구·침대·문 앞·주민)에 못 가게 되는가
  W.wouldTrap = function (z, tx, ty) {
    const p = NG.player,
      s = W.tileOf(p.x, p.y),
      bi = ty * z.w + tx;
    if (s[0] === tx && s[1] === ty) return true;
    const before = W.reach(z, s[0], s[1], -1),
      after = W.reach(z, s[0], s[1], bi);
    for (let i = 0; i < z.keyTiles.length; i++) {
      const k = z.keyTiles[i],
        ki = k[1] * z.w + k[0];
      if (ki === bi || (before[ki] && !after[ki])) return true;
    }
    const l = NG.npcs || [];
    for (let i = 0; i < l.length; i++) {
      const n = l[i];
      if (n.zone !== z.id || n.hidden) continue;
      const t = W.tileOf(n.x, n.y),
        ni = t[1] * z.w + t[0];
      if (before[ni] && !after[ni]) return true;
    }
    return false;
  };

  // ------------------------------------------------------------------ 구역 이동 (페이드)
  Z.fadeDo = function (mid, done, dur) {
    // 화면을 어둡게 → mid() → 다시 밝게 → done()
    if (Z.fade) return false;
    Z.fade = { t: 0, dur: dur || 0.28, phase: 0, mid: mid, done: done };
    return true;
  };
  Z.travel = function (id, spawn, opts) {
    if (!Z.defs[id]) {
      console.warn('[NG.zones] 등록되지 않은 구역: ' + id);
      return false;
    }
    opts = opts || {};
    if (opts.instant) {
      Z.enter(id, spawn);
      return true;
    }
    if (!opts.silent && NG.audio) NG.audio.sfx('door');
    return Z.fadeDo(function () {
      Z.enter(id, spawn);
    }, opts.done);
  };
  Z.enter = function (id, spawn) {
    // 즉시 이동 (페이드 없음)
    const prev = Z.cur,
      zone = Z.get(id);
    if (!zone) return;
    if (prev && prev !== zone && prev.def.onLeave) prev.def.onLeave(prev, id);
    Z.cur = zone;
    NG.state.zone = id;
    const sp = spawn && typeof spawn === 'object' ? spawn : zone.spawns[spawn] || zone.spawns.default || { tx: 1, ty: 1, dir: 0 };
    const p = NG.player;
    if (p) {
      p.x = sp.tx * T + 8;
      p.y = sp.ty * T + 12;
      p.dir = sp.dir || 0;
      p.moving = false;
    }
    if (zone.def.sync) zone.def.sync(zone);
    if (zone.def.onEnter) zone.def.onEnter(zone, prev ? prev.id : null);
    NG.events.emit('zone:enter', { id: id, from: prev ? prev.id : null, spawn: typeof spawn === 'string' ? spawn : '' });
    if (NG.render) NG.render.snap();
  };
  Z.update = function (dt) {
    const f = Z.fade;
    if (!f) return;
    f.t += dt;
    if (f.phase === 0 && f.t >= f.dur) {
      f.phase = 1;
      f.t = 0;
      if (f.mid) f.mid();
    } else if (f.phase === 1 && f.t >= f.dur) {
      Z.fade = null;
      if (f.done) f.done();
    }
  };
  Z.fadeAlpha = function () {
    const f = Z.fade;
    if (!f) return 0;
    return f.phase === 0 ? Math.min(1, f.t / f.dur) : Math.max(0, 1 - f.t / f.dur);
  };

  // ------------------------------------------------------------------ 구역 저장/복원
  // 저장되는 것: dyn(실행 중 생긴 오브젝트 o.dyn=1), st(고정 오브젝트의 o.st), floors, data, def.save()의 반환값
  Z.saveZone = function (z) {
    const dyn = [],
      st = {};
    z.objs.forEach(function (o, i) {
      if (o.k === '_ref') return;
      if (o.dyn) dyn.push([i, o]);
      else if (o.st) st[i] = o.st;
    });
    const d = { dyn: dyn, st: st, floors: Array.from(z.floors), data: z.data };
    if (z.def.save) d.x = z.def.save(z);
    return d;
  };
  Z.loadZone = function (z, d) {
    if (!d) return;
    const del = [];
    z.objs.forEach(function (o, i) {
      if (o.dyn) del.push(i);
    });
    del.forEach(i => z.objs.delete(i));
    (d.dyn || []).forEach(function (e) {
      const i = e[0],
        o = e[1];
      if (!o || i < 0 || i >= z.w * z.h || !NG.objects.kinds[o.k] || z.objs.has(i)) return;
      o.dyn = 1;
      z.objs.set(i, o);
    });
    if (d.st)
      Object.keys(d.st).forEach(function (k) {
        const o = z.objs.get(+k);
        if (o && o.st && !o.dyn) Object.assign(o.st, d.st[k]);
      });
    z.floors = new Map(d.floors || []);
    if (d.data) Object.assign(z.data, d.data);
    if (z.def.load) z.def.load(z, d.x);
    if (z.def.sync) z.def.sync(z);
  };
  Z.saveAll = function () {
    const out = Object.assign({}, Z.keep);
    Object.keys(Z.inst).forEach(id => {
      out[id] = Z.saveZone(Z.inst[id]);
    });
    return out;
  };
  // 등록되지 않은 구역(빠진 피처)의 저장분은 Z.keep 에 그대로 두었다가 다시 저장함
  Z.loadAll = function (data) {
    if (!data) return;
    Object.keys(data).forEach(function (id) {
      if (!Z.defs[id]) {
        Z.keep[id] = data[id];
        return;
      }
      Z.loadZone(Z.get(id), data[id]);
    });
  };
  Z.newDay = function (day, info) {
    Object.keys(Z.inst).forEach(function (id) {
      const z = Z.inst[id];
      if (z.def.newDay) {
        try {
          z.def.newDay(z, day, info);
        } catch (e) {
          console.error('[NG.zones] newDay ' + id, e);
        }
      }
    });
  };
})();
