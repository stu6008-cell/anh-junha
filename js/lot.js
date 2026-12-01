// 반짝골 일기 — lot.js : 내 구역 '내 옥상' (22x16) — 계단실 문·캡슐 침대·확장 안내판, 확장 단계, 화분칸 작물 성장, 짓기 규칙
(function () {
  'use strict';
  const NG = window.NG,
    T = NG.T,
    W = NG.world,
    Z = NG.zones,
    G = NG.gfx,
    px = G.px,
    P = NG.PAL;

  // 확장 단계별로 열리는 영역 [x0, y0, x1, y1]
  const AREAS = [
    [1, 3, 9, 9],
    [1, 10, 9, 14],
    [10, 3, 15, 14],
    [16, 3, 20, 14]
  ];
  const levelOf = (tx, ty) => {
    for (let i = 0; i < AREAS.length; i++) {
      const a = AREAS[i];
      if (tx >= a[0] && tx <= a[2] && ty >= a[1] && ty <= a[3]) return i;
    }
    return -1;
  };
  NG.lot = { AREAS: AREAS, levelOf: levelOf };

  Z.register('lot', {
    name: '내 옥상',
    w: 22,
    h: 16,
    ambient: { rain: true },
    lotRules: true,
    spawns: { default: { tx: 2, ty: 3, dir: 0 }, door: { tx: 2, ty: 3, dir: 0 }, bed: { tx: 5, ty: 4, dir: 3 } },
    generate(z, rnd) {
      W.fill(z, 0, 0, 21, 0, 'SKY');
      W.fill(z, 0, 1, 21, 1, 'SKYB');
      W.fill(z, 0, 2, 21, 15, 'PARAPET');
      for (let y = 3; y <= 14; y++) for (let x = 1; x <= 20; x++) W.set(z, x, y, levelOf(x, y) === 0 ? 'ROOF' : 'LOCK');
      W.add(z, 1, 1, { k: 'lotdoor', w: 3, h: 2 });
      W.add(z, 5, 3, { k: 'bed', w: 2, h: 1 });
      W.add(z, 8, 3, { k: 'lotsign' });
      z.keyTiles.push([2, 3], [5, 4], [6, 4], [8, 4], [2, 4]);
      // 시작 선물: 화분칸 6개와 초롱 하나
      for (let y = 6; y <= 7; y++) for (let x = 2; x <= 4; x++) z.floors.set(y * z.w + x, 'bf_soil');
      W.add(z, 7, 3, { k: 'piece', id: 'd_lantern', dyn: 1 });
      // 난간 꼬마전구, 먼 도시의 창문 불빛
      z.bulbs = [];
      for (let x = 4; x <= 20; x += 2) {
        const c = ['pink', 'yellow', 'cyan'][((x / 2) % 3) | 0];
        z.bulbs.push([x * T + 8, 2 * T + 9 + ((x / 2) % 2 ? 1 : 0), c]);
        z.lights.push({ x: x * T + 8, y: 2 * T + 10, c: c, r: 13, a: 0.55 });
      }
      for (let i = 0; i < 14; i++)
        z.lights.push({
          x: 8 + rnd() * 336,
          y: 6 + rnd() * 22,
          c: ['warm', 'cyan', 'pink', 'warm'][i % 4],
          r: 8 + rnd() * 6,
          a: 0.45,
          buzz: i % 5 === 0
        });
    },
    sync(z) {
      // lotLevel 플래그에 맞춰 잠긴 자리를 열어 줌
      const lv = NG.flags.get('lotLevel', 0) | 0,
        lock = NG.tiles.ids.LOCK,
        roof = NG.tiles.ids.ROOF;
      for (let y = 3; y <= 14; y++)
        for (let x = 1; x <= 20; x++) {
          const i = y * z.w + x,
            l = levelOf(x, y);
          if (l >= 0 && l <= lv && z.tiles[i] === lock) z.tiles[i] = roof;
        }
    },
    canBuild(z, tx, ty, it) {
      const nm = W.tdef(z, tx, ty).name;
      if (nm === 'LOCK') return '아직 넓히지 않은 자리예요. 안내판에서 옥상을 확장할 수 있어요.';
      if (nm !== 'ROOF') return '여긴 놓을 수 없어요.';
      return true;
    },
    newDay(z, day, info) {
      // 작물: 하루에 1단계, 비가 온 날은 +1
      const bonus = info && info.rainPrev ? 1 : 0;
      z.objs.forEach(function (o) {
        if (o.k === 'crop') o.g = Math.min(o.need || 1, (o.g || 0) + 1 + bonus);
      });
    },
    drawUnder(c, z, view) {
      const t = NG.env.t;
      px(c, '#23233a', 3 * T, 2 * T + 8, 18 * T, 1);
      (z.bulbs || []).forEach(function (b, i) {
        px(c, '#23233a', b[0], b[1] - 2, 1, 2);
        px(c, G.col(b[2]), b[0] - 1, b[1], 3, 3);
        px(c, '#ffffff', b[0] - 1, b[1], 1, 1);
      });
      // 잠긴 구역 경계 표시
      const lv = NG.flags.get('lotLevel', 0) | 0;
      if (lv < 3) {
        const a = AREAS[lv + 1];
        if (a) {
          c.globalAlpha = 0.5 + 0.2 * Math.sin(t * 2);
          px(c, P.yellow, a[0] * T, a[1] * T, (a[2] - a[0] + 1) * T, 1);
          px(c, P.yellow, a[0] * T, a[1] * T, 1, (a[3] - a[1] + 1) * T);
          c.globalAlpha = 1;
        }
      }
    }
  });
  NG.events.on('flag', function (e) {
    if (e.key === 'lotLevel' && Z.inst.lot) Z.inst.lot.def.sync(Z.inst.lot);
    if (e.key === 'pier' && Z.inst.district) {
      Z.inst.district.def.sync(Z.inst.district);
      if (NG.fishing) NG.fishing.fillSpots(Z.cur);
    }
  });
})();
