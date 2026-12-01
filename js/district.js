// 반짝골 일기 — district.js : 본 구역 '반짝골' — 지도 생성(48x36), 건물·랜드마크·가로등 배치, 매일 재생, 꾸미기 규칙, 상점 진열
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    T = NG.T,
    W = NG.world,
    Z = NG.zones,
    D = NG.data,
    G = NG.gfx,
    px = G.px,
    P = NG.PAL;

  // 랜드마크 위치 (타일). 피처는 onAction(target) 에서 target.type==='landmark' && target.id 로 구분
  const LM = (NG.landmarks = {
    mine: { tx: 44, ty: 2, w: 2, front: [44, 3] },
    shuttle: { tx: 8, ty: 4, w: 1, front: [8, 5] },
    market: { tx: 43, ty: 16, w: 2, front: [43, 17] },
    questboard: { tx: 20, ty: 19, w: 2, front: [20, 20] },
    rankboard: { tx: 26, ty: 19, w: 2, front: [26, 20] },
    terminal: { tx: 26, ty: 14, w: 1, front: [26, 15] },
    billboard: { tx: 20, ty: 14, w: 2, front: [20, 15] }
  });
  const BUILDINGS = [
    { id: 'home', door: [16, 6], body: '#3d6a8a', color: 'cyan' },
    { id: 'bori', door: [22, 6], body: '#3b4f8a', color: 'amber' },
    { id: 'miyu', door: [28, 6], body: '#4a3a6a', color: 'pink' },
    { id: 'nut', door: [40, 6], body: '#5e4a3c', color: 'yellow' },
    { id: 'halmae', door: [6, 15], body: '#2f5a4a', color: 'green' },
    { id: 'jijik', door: [12, 19], body: '#2a5a6a', color: 'cyan' },
    { id: 'shop', door: [34, 16], body: '#6a3a4a', color: 'yellow' }
  ];
  const TREES = [
    [2, 14, 'fr_tangerine'],
    [9, 14, 'fr_peach'],
    [15, 14, 'fr_tangerine'],
    [3, 18, 'fr_peach'],
    [8, 18, 'fr_starapple'],
    [16, 17, 'fr_peach'],
    [5, 20, 'fr_tangerine'],
    [15, 20, 'fr_starapple']
  ];
  const LAMPS = [
    [7, 9],
    [13, 9],
    [19, 9, 1],
    [25, 9],
    [31, 9],
    [37, 9],
    [43, 9],
    [3, 21],
    [9, 21],
    [16, 21],
    [22, 21],
    [28, 21, 1],
    [32, 21],
    [38, 21],
    [44, 21]
  ];
  const SIGNS = [
    // 위쪽 외벽의 네온 간판 [x타일, 색, 폭px, 켜지는 플래그(null=처음부터)]
    [3, 'pink', 22, 'fountain'],
    [10, 'cyan', 18, null],
    [14, 'yellow', 14, 'fountain'],
    [19, 'violet', 20, 'fountain'],
    [25, 'pink', 16, null],
    [30, 'green', 20, 'fountain'],
    [33, 'amber', 16, 'stall'],
    [37, 'cyan', 22, 'stall'],
    [42, 'pink', 14, 'fountain']
  ];
  const BUILD_OK = { STREET: 1, PLAZA: 1, MOSS: 1, YARD: 1 };

  function partRoll(rnd) {
    return U.wpick(D.parts, k => NG.items[k].w, rnd);
  }
  function countObjs(z, pred) {
    let n = 0;
    z.objs.forEach(function (o) {
      if (pred(o)) n++;
    });
    return n;
  }
  function addParts(z, n) {
    for (let k = 0; k < n; k++)
      for (let tries = 0; tries < 30; tries++) {
        const tx = U.ri(2, 30),
          ty = U.ri(28, 33);
        const nm = W.tdef(z, tx, ty).name;
        if ((nm !== 'GRAVEL' && nm !== 'SHORE') || !W.free(z, tx, ty)) continue;
        W.add(z, tx, ty, { k: 'item', id: partRoll(), src: 'shore', dyn: 1 });
        break;
      }
  }
  function addCables(z, n) {
    for (let k = 0; k < n; k++)
      for (let tries = 0; tries < 40; tries++) {
        const tx = U.ri(1, 46),
          ty = U.ri(2, 21),
          nm = W.tdef(z, tx, ty).name;
        if ((nm !== 'STREET' && nm !== 'ROAD' && nm !== 'LANE' && nm !== 'PLAZA') || !W.free(z, tx, ty)) continue;
        if (z.keyTiles.some(q => q[0] === tx && q[1] === ty)) continue;
        W.add(z, tx, ty, { k: 'cable', dyn: 1 });
        break;
      }
  }

  Z.register('district', {
    name: '반짝골',
    w: 48,
    h: 36,
    ambient: { rain: true },
    bugs: true,
    spawns: {
      default: { tx: 16, ty: 8, dir: 0 },
      start: { tx: 16, ty: 8, dir: 0 },
      home: { tx: 16, ty: 7, dir: 0 },
      mine: { tx: 44, ty: 3, dir: 0 },
      shuttle: { tx: 8, ty: 5, dir: 0 },
      market: { tx: 43, ty: 17, dir: 0 },
      plaza: { tx: 24, ty: 19, dir: 0 },
      keeper: { tx: 36, ty: 17, dir: 0 },
      stage: { tx: 22, ty: 18, dir: 0 }
    },
    generate(z, rnd) {
      const F = (a, b, c, d, n) => W.fill(z, a, b, c, d, n);
      F(0, 0, 47, 35, 'STREET');
      F(1, 2, 12, 9, 'PLAZA');
      F(34, 2, 46, 9, 'YARD');
      F(1, 10, 46, 12, 'ROAD');
      F(1, 11, 46, 11, 'LANE');
      F(1, 13, 17, 21, 'MOSS');
      F(19, 13, 28, 20, 'PLAZA');
      F(31, 17, 45, 18, 'PLAZA');
      F(1, 22, 46, 22, 'BANK');
      F(1, 23, 46, 27, 'WATER');
      [12, 35].forEach(function (bx) {
        F(bx, 23, bx, 27, 'BRIDGE_L');
        F(bx + 1, 23, bx + 1, 27, 'BRIDGE_R');
      });
      F(1, 28, 31, 33, 'GRAVEL');
      F(1, 28, 31, 28, 'SHORE');
      F(32, 28, 37, 33, 'PLANK');
      F(38, 28, 46, 28, 'PLANK');
      F(38, 29, 42, 34, 'HARBOR');
      F(43, 29, 46, 34, 'DEEP');
      F(39, 29, 40, 32, 'PLANK');
      F(44, 29, 45, 33, 'PLANK');
      F(1, 34, 37, 34, 'FENCE');
      F(0, 0, 47, 1, 'WALL');
      F(0, 0, 0, 35, 'WALL');
      F(47, 0, 47, 35, 'WALL');
      F(0, 35, 47, 35, 'WALL');
      z.areas = {
        road: [1, 10, 46, 12],
        park: [1, 13, 17, 21],
        plaza: [19, 13, 28, 20],
        alley: [13, 2, 33, 9],
        yard: [34, 2, 46, 9],
        market: [30, 13, 46, 21],
        bank: [1, 21, 46, 22],
        station: [1, 2, 12, 9],
        shore: [2, 28, 30, 33]
      };

      // 건물 (3x3, 문은 아래 가운데)
      BUILDINGS.forEach(function (b0) {
        const b = {
          id: b0.id,
          x: b0.door[0] - 1,
          y: b0.door[1] - 2,
          w: 3,
          h: 3,
          door: b0.door,
          body: b0.body,
          color: b0.color,
          lit: false,
          zz: false
        };
        for (let y = b.y; y < b.y + 3; y++) for (let x = b.x; x < b.x + 3; x++) z.solid[y * z.w + x] = 1;
        z.buildings.push(b);
        const door =
          b.id === 'home' ? { k: 'door', to: 'lot', spawn: 'door' } : b.id === 'shop' ? { k: 'door', shop: 'ddalkkak' } : { k: 'door', home: b.id };
        W.add(z, b.door[0], b.door[1], door);
        z.keyTiles.push([b.door[0], b.door[1] + 1]);
        const sx = b.door[0] * T + 8,
          by = b.y * T;
        z.lights.push({ x: sx, y: by + (b.id === 'shop' ? 10 : 21), c: b.color, r: 28, a: 0.8, refl: true, buzz: b.id === 'miyu' });
        z.lights.push({ x: sx, y: by + 40, c: b.color, r: 14, a: 0.4 });
        [b.x * T + 9, b.x * T + 38].forEach(wx =>
          z.lights.push({ x: wx, y: by + (b.id === 'shop' ? 31 : 16), c: 'warm', r: 16, a: 0.75, on: () => b.lit })
        );
      });

      // 나무·가로등
      TREES.forEach(t => W.add(z, t[0], t[1], { k: 'tree', fruit: t[2], st: { f: 1 } }));
      z.lampSpots = [];
      LAMPS.forEach(function (l) {
        if (W.add(z, l[0], l[1], l[2] ? { k: 'lamp', weak: 1 } : { k: 'lamp' })) z.lampSpots.push([l[0], l[1]]);
      });

      // 광장
      W.add(z, 23, 16, { k: 'fountain', w: 2, h: 2 });
      W.add(z, 20, 16, { k: 'prop', art: 'bench' });
      W.add(z, 27, 16, { k: 'prop', art: 'bench' });
      W.add(z, 19, 20, { k: 'prop', art: 'planter' });
      W.add(z, 28, 20, { k: 'prop', art: 'planter' });
      // 랜드마크
      Object.keys(LM).forEach(function (id) {
        const m = LM[id];
        W.add(z, m.tx, m.ty, { k: 'landmark', lm: id, w: m.w, h: 1 });
        for (let i = 0; i < m.w; i++) z.keyTiles.push([m.front[0] + i, m.front[1]]);
      });
      // 정류장
      W.add(z, 3, 3, { k: 'shuttlecar', w: 4, h: 2 });
      W.add(z, 10, 4, { k: 'prop', art: 'bench' });
      W.add(z, 1, 8, { k: 'prop', art: 'planter' });
      W.add(z, 11, 8, { k: 'prop', art: 'bollard' });
      // 주택 골목 소품
      W.add(z, 19, 5, { k: 'prop', art: 'planter' });
      W.add(z, 25, 5, { k: 'prop', art: 'crates' });
      W.add(z, 31, 5, {
        k: 'prop',
        art: 'vending',
        glow: { x: 8, y: -2, c: 'cyan', r: 26, a: 0.8, refl: true },
        msg: '오래된 자판기다. 음료는 다 떨어졌지만 불빛은 아직 환하다.'
      });
      W.add(z, 13, 4, { k: 'prop', art: 'crate' });
      // 야적장
      [
        [35, 4],
        [36, 8],
        [44, 7]
      ].forEach(s => W.add(z, s[0], s[1], { k: 'scrap', st: { d: 0, hits: 0, start: null } }));
      W.add(z, 38, 3, { k: 'prop', art: 'crates' });
      W.add(z, 46, 5, { k: 'prop', art: 'crate' });
      W.add(z, 42, 8, { k: 'prop', art: 'crate' });
      // 공원
      W.add(z, 10, 16, { k: 'prop', art: 'bench' });
      W.add(z, 2, 16, { k: 'prop', art: 'bench' });
      // 시장 골목
      W.add(z, 39, 15, { k: 'stall', w: 3, h: 2 });
      W.add(z, 31, 14, { k: 'prop', art: 'crates' });
      W.add(z, 37, 14, { k: 'prop', art: 'crate' });
      W.add(z, 46, 14, { k: 'prop', art: 'planter' });
      W.add(z, 31, 20, { k: 'prop', art: 'bench' });
      W.add(z, 41, 20, { k: 'prop', art: 'planter' });
      z.keyTiles.push([36, 17], [22, 18], [39, 17], [40, 17], [41, 17], [16, 8]);
      // 부두
      W.add(z, 33, 30, { k: 'prop', art: 'crates' });
      W.add(z, 37, 33, { k: 'prop', art: 'bollard' });
      W.add(z, 32, 33, { k: 'prop', art: 'crate' });
      W.add(z, 42, 28, { k: 'barrier' });
      // 고철 물가
      W.add(z, 6, 31, { k: 'prop', art: 'tire', msg: '물에 떠밀려 온 낡은 타이어다. 안에 작은 게가 산다.' });
      W.add(z, 21, 33, { k: 'prop', art: 'buoy', msg: '녹슨 부표다. 아직도 불이 깜빡인다.', glow: { x: 8, y: 0, c: 'red', r: 10, a: 0.5 } });
      W.add(z, 28, 30, { k: 'prop', art: 'crate' });

      // 외벽 간판 + 다리 난간등
      z.signs = SIGNS.map(function (s, i) {
        const sg = { x: s[0] * T + 2, y: 9 + (i % 3) * 3, w: s[2], h: 9, c: s[1], flag: s[3], g: i };
        z.lights.push({ x: sg.x + sg.w / 2, y: sg.y + 5, c: s[1], r: 30, a: 0.85, flag: s[3], refl: true, buzz: i % 4 === 1 });
        return sg;
      });
      [12, 35].forEach(function (bx) {
        [23, 25, 27].forEach(function (by) {
          z.lights.push({ x: bx * T + 1, y: by * T + 8, c: 'cyan', r: 10, a: 0.7, flag: 'lamps' });
          z.lights.push({ x: (bx + 2) * T - 2, y: by * T + 8, c: 'cyan', r: 10, a: 0.7, flag: 'lamps' });
        });
      });

      // 첫날 물건
      addParts(z, 5);
      addCables(z, 8);
    },
    sync(z) {
      // 플래그에 맞춰 고정 시설 상태 맞추기
      const b = W.raw(z, 42, 28),
        open = NG.flags.has('pier');
      if (open) {
        if (b && b.k === 'barrier') {
          z.objs.delete(28 * z.w + 42);
          z._cast = null;
        }
      } else if (!b) {
        W.add(z, 42, 28, { k: 'barrier' });
        z._cast = null;
      }
    },
    onEnter(z) {
      NG.ents.sync();
    },
    newDay(z, day, info) {
      z.objs.forEach(function (o) {
        if (o.k === 'tree') o.st.f = 1;
      });
      let parts = countObjs(z, o => o.k === 'item' && o.src === 'shore');
      if (parts < 5) {
        addParts(z, 5 - parts);
        parts = 5;
      }
      let bonus = 0;
      if (info && info.rainPrev) bonus += 2;
      if (NG.perk('k_glove')) bonus += 2;
      const cap = 7 + (NG.perk('k_glove') ? 2 : 0);
      if (bonus > 0 && parts < cap) addParts(z, Math.min(bonus, cap - parts));
      const cables = countObjs(z, o => o.k === 'cable');
      if (cables < 20) addCables(z, Math.min(4, 20 - cables));
      if (Z.cur === z) {
        NG.fishing.spots = [];
        NG.fishing.pending = [];
        NG.fishing.fillSpots(z);
      }
    },
    cableCount(z) {
      return countObjs(z, o => o.k === 'cable');
    },
    canBuild(z, tx, ty, it) {
      // 골목에는 장식(가구·네온)만
      if (it.place.lot) return '건축 자재는 내 옥상에서만 쓸 수 있어요.';
      if (!BUILD_OK[W.tdef(z, tx, ty).name]) return '여기는 놓기 어려운 바닥이에요.';
      for (let i = 0; i < z.keyTiles.length; i++) {
        const k = z.keyTiles[i];
        if (Math.abs(k[0] - tx) <= 1 && Math.abs(k[1] - ty) <= 2 && !(Math.abs(k[0] - tx) === 1 && Math.abs(k[1] - ty) === 2))
          return '여긴 길목이라 안 되겠어.';
      }
      return true;
    },
    update(z, dt) {
      const night = NG.render.ambient(z).nf > 0.25;
      z.buildings.forEach(function (b) {
        if (b.id === 'home') {
          b.lit = night;
          b.zz = false;
        } else if (b.id === 'shop') {
          b.lit = NG.time.within(9, 21);
          b.zz = false;
        } else {
          const n = NG.ents.get(b.id),
            aw = n ? n.awake() : true;
          b.lit = night && aw;
          b.zz = !aw;
        }
      });
      z._mk = (z._mk || 0) - dt;
      if (z._mk <= 0) {
        z._mk = 0.5;
        NG.npcs.forEach(function (n) {
          if (n.kind === 'resident') n.emote = NG.social.marker(n.id);
        });
      }
      // 모노레일
      const tr = z._train || (z._train = { x: -200, wait: 20 });
      if (tr.x < -150) {
        tr.wait -= dt;
        if (tr.wait <= 0) {
          tr.x = z.w * T + 20;
          tr.wait = U.rf(45, 75);
        }
      } else tr.x -= 64 * dt;
    },
    drawUnder(c, z, view) {
      // 타일 위·오브젝트 아래: 외벽 간판, 물결 포인트
      const t = NG.env.t;
      (z.signs || []).forEach(function (s) {
        if (s.x + s.w < view.x || s.x > view.x + view.w || s.y > view.y + view.h) return;
        const on = !s.flag || NG.flags.has(s.flag),
          k = on ? G.col(s.c) : G.mix(G.col(s.c), '#1c1a33', 0.78);
        px(c, '#0e0d1e', s.x, s.y, s.w, s.h);
        px(c, k, s.x, s.y, s.w, 1);
        px(c, k, s.x, s.y + s.h - 1, s.w, 1);
        px(c, k, s.x, s.y, 1, s.h);
        px(c, k, s.x + s.w - 1, s.y, 1, s.h);
        const r = U.rng(s.g * 31 + 5);
        for (let i = 3; i < s.w - 3; i += 3) {
          const hgt = 2 + Math.floor(r() * 4);
          if (r() < 0.8) px(c, k, s.x + i, s.y + 2 + Math.floor(r() * (6 - hgt)), 2, hgt > 4 ? 4 : hgt);
        }
      });
      const tr = z._train;
      if (tr && tr.x > view.x - 110 && tr.x < view.x + view.w + 10 && view.y < 30) {
        const x = Math.round(tr.x),
          y = 1;
        px(c, '#d8d4e6', x, y, 100, 7);
        px(c, '#f4f0ff', x + 2, y, 96, 1);
        px(c, '#8a88ac', x, y + 6, 100, 1);
        px(c, '#1c2440', x + 4, y + 2, 92, 3);
        for (let i = 0; i < 9; i++) px(c, P.cyan, x + 6 + i * 10, y + 2, 7, 3);
        px(c, P.pink, x + 99, y + 2, 1, 3);
        px(c, P.yellow, x, y + 3, 1, 2);
      }
      NG.fishing.spots.forEach(function (s) {
        if (s.zone !== z.id) return;
        const x = s.tx * T + 8,
          y = s.ty * T + 8,
          ph = (t * 0.9 + s.i * 0.37) % 1,
          r = 2 + ph * 5;
        c.globalAlpha = (1 - ph) * 0.9;
        px(c, '#c8f4ff', x - r, y, 2, 1);
        px(c, '#c8f4ff', x + r - 1, y, 2, 1);
        px(c, '#c8f4ff', x - r / 2, y - r / 2, 2, 1);
        px(c, '#c8f4ff', x + r / 2 - 1, y + r / 2, 2, 1);
        c.globalAlpha = 1;
        if (Math.floor(t * 4 + s.i) % 3 === 0) px(c, '#ffffff', x + Math.sin(t * 3 + s.i) * 3, y - 1 + Math.cos(t * 2.3 + s.i) * 2, 1, 1);
      });
    },
    dynLights(z, add) {
      const tr = z._train;
      if (tr && tr.x > -120) {
        for (let i = 0; i < 5; i++) add(tr.x + 10 + i * 20, 5, 'cyan', 16, 0.5);
      }
      NG.fishing.spots.forEach(function (s) {
        if (s.zone === z.id) add(s.tx * T + 8, s.ty * T + 8, 'cyan', 12, 0.45);
      });
    }
  });

  // ------------------------------------------------------------------ 상점 진열
  NG.shop.register('ddalkkak', {
    name: '딸깍 상점',
    icon: '🛒',
    stock(day) {
      const out = D.shopFixed.map(id => ({ id: id, section: '씨앗과 기본 물건' }));
      if ((NG.flags.get('lotLevel', 0) | 0) >= 1 || NG.flags.has('pumpkin')) out.splice(3, 0, { id: 's_pumpkin', section: '씨앗과 기본 물건' });
      const rnd = U.rng((U.hash(NG.SEED, day, 77) * 4294967296) >>> 0);
      U.shuffle(D.shopDecor, rnd)
        .slice(0, 4)
        .forEach(id => out.push({ id: id, section: '오늘의 장식 (매일 바뀌어요)' }));
      D.shopBuild.forEach(id => out.push({ id: id, section: '건축 자재 (내 옥상용)' }));
      out.push({ id: 'u_bigbag', section: '특별 상품' });
      return out;
    }
  });
  NG.shop.register('noodle', {
    name: '먹물 포차',
    icon: '🍜',
    sells: false,
    stock: () => D.noodleMenu.map(id => ({ id: id, section: '오늘의 메뉴' }))
  });
})();
