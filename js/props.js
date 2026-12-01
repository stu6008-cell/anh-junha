// 반짝골 일기 — props.js : 건물·나무·가로등·랜드마크·장식·건축 조각의 절차적 픽셀 아트와 오브젝트 종류(그리기/충돌/빛) 등록
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    P = NG.PAL,
    G = NG.gfx,
    px = G.px;
  const PR = (NG.props = { art: {}, floorArt: {} });
  NG.env = { t: 0, nf: 0, rain: false }; // render.js 가 매 프레임 갱신 (nf = 밤 정도 0..1)
  const A = PR.art;
  const lmOn = id => NG.flags.has('lm_' + id); // 피처가 NG.flags.set('lm_terminal', true) 하면 랜드마크에 불이 들어옴

  // ------------------------------------------------------------------ 자연물·거리 소품  (x, y = 기준 타일의 왼쪽 위)
  A.tree = function (c, x, y, t, o) {
    if (o._sh > t) x += Math.sin(t * 60) > 0 ? 1 : -1;
    px(c, '#2a2e48', x + 5, y + 12, 7, 3);
    px(c, '#3a3f5c', x + 7, y + 1, 3, 12);
    px(c, '#565c80', x + 7, y + 1, 1, 12);
    px(c, '#3a3f5c', x + 4, y + 2, 3, 1);
    px(c, '#3a3f5c', x + 10, y, 3, 1);
    const fl = 0.8 + 0.2 * Math.sin(t * 2.3 + x),
      sc = Math.floor(t * 5);
    for (let dy = -11; dy <= 10; dy++) {
      const w = Math.round(10 * Math.sqrt(1 - (dy * dy) / 132)),
        yy = y - 7 + dy,
        k = (dy + sc + 200) % 4;
      c.globalAlpha = (k === 0 ? 0.95 : k === 2 ? 0.55 : 0.78) * fl;
      px(c, k === 0 ? '#7df0c0' : dy < -3 ? '#4fd8a8' : '#35b890', x + 8 - w, yy, w * 2, 1);
    }
    c.globalAlpha = 0.5 * fl;
    px(c, '#c8fff0', x + 3, y - 14, 4, 1);
    px(c, '#c8fff0', x + 1, y - 9, 2, 1);
    c.globalAlpha = 1;
    if (o.st && o.st.f) {
      const col = NG.item(o.fruit).color || '#ffa53a';
      [
        [1, -9],
        [10, -12],
        [6, -3]
      ].forEach(function (q) {
        px(c, col, x + q[0], y + q[1] + 1, 4, 3);
        px(c, col, x + q[0] + 1, y + q[1], 2, 5);
        px(c, '#fff7d0', x + q[0] + 1, y + q[1] + 1, 1, 1);
      });
    }
  };
  A.lamp = function (c, x, y, t, o) {
    const on = lampOn(o),
      fl = on && (!o.weak || Math.sin(t * 9 + x) > -0.6);
    px(c, '#2a2e48', x + 5, y + 12, 6, 3);
    px(c, '#4a4f6c', x + 7, y - 13, 2, 26);
    px(c, '#6a7090', x + 7, y - 13, 1, 26);
    px(c, '#4a4f6c', x + 3, y - 15, 10, 2);
    px(c, '#3a3f5c', x + 2, y - 13, 4, 1);
    px(c, '#3a3f5c', x + 10, y - 13, 4, 1);
    px(c, fl ? '#fff2c0' : '#4d4a66', x + 2, y - 12, 4, 3);
    px(c, fl ? '#fff2c0' : '#4d4a66', x + 10, y - 12, 4, 3);
    if (fl) {
      px(c, '#ffd27a', x + 3, y - 9, 2, 1);
      px(c, '#ffd27a', x + 11, y - 9, 2, 1);
    }
  };
  function lampOn(o) {
    return NG.flags.has('lamps') || !!o.weak;
  }
  A.bench = function (c, x, y) {
    px(c, '#3a3050', x + 2, y + 9, 2, 5);
    px(c, '#3a3050', x + 12, y + 9, 2, 5);
    px(c, '#6a5878', x + 1, y + 6, 14, 3);
    px(c, '#8a78a0', x + 1, y + 6, 14, 1);
    px(c, '#54455f', x + 1, y + 1, 14, 3);
    px(c, P.cyan, x + 1, y + 3, 14, 1);
  };
  A.crate = function (c, x, y) {
    px(c, '#7a6650', x + 2, y + 3, 12, 12);
    px(c, '#8f7a62', x + 2, y + 3, 12, 2);
    px(c, '#5f4f3e', x + 2, y + 8, 12, 1);
    px(c, '#5f4f3e', x + 7, y + 3, 2, 12);
    px(c, '#3f3428', x + 2, y + 14, 12, 1);
  };
  A.crates = function (c, x, y) {
    A.crate(c, x, y);
    px(c, '#6a5878', x + 4, y - 6, 9, 9);
    px(c, '#8a78a0', x + 4, y - 6, 9, 2);
    px(c, '#54455f', x + 8, y - 6, 1, 9);
  };
  A.planter = function (c, x, y, t) {
    px(c, '#5a5f78', x + 1, y + 8, 14, 7);
    px(c, '#8a8fa8', x + 1, y + 8, 14, 1);
    px(c, '#3d8a70', x + 2, y + 3, 5, 6);
    px(c, '#4fbf8f', x + 3, y + 1, 3, 4);
    px(c, '#3d8a70', x + 9, y + 4, 5, 5);
    px(c, '#4fbf8f', x + 10, y + 2, 3, 4);
    px(c, P.pink, x + 4, y + 2, 1, 1);
    px(c, P.yellow, x + 11, y + 3, 1, 1);
  };
  A.bollard = function (c, x, y) {
    px(c, '#5a5f78', x + 6, y + 5, 4, 10);
    px(c, '#8a8fa8', x + 6, y + 5, 1, 10);
    px(c, P.yellow, x + 6, y + 7, 4, 2);
  };
  A.tire = function (c, x, y) {
    px(c, '#23233a', x + 2, y + 6, 12, 8);
    px(c, '#23233a', x + 4, y + 4, 8, 12);
    px(c, '#3a3a55', x + 4, y + 5, 8, 1);
    px(c, P.gravel, x + 5, y + 8, 6, 4);
    px(c, '#45415c', x + 5, y + 8, 6, 1);
    px(c, '#3a3a55', x + 2, y + 9, 1, 3);
    px(c, '#3a3a55', x + 13, y + 9, 1, 3);
  };
  A.buoy = function (c, x, y, t) {
    px(c, '#3a3050', x + 4, y + 12, 8, 3);
    px(c, '#d6453b', x + 4, y + 3, 8, 10);
    px(c, '#f4f0ff', x + 4, y + 7, 8, 2);
    px(c, '#a8322a', x + 11, y + 3, 1, 10);
    px(c, '#8a8fa8', x + 7, y - 2, 2, 5);
    px(c, Math.floor(t * 1.5) % 2 ? '#ff5a5a' : '#7a2a2a', x + 7, y - 4, 2, 2);
  };
  A.barrier = function (c, x, y, t) {
    px(c, '#5a5f78', x + 1, y + 2, 2, 13);
    px(c, '#5a5f78', x + 13, y + 2, 2, 13);
    for (let i = 0; i < 16; i += 4) {
      px(c, P.yellow, x + i, y + 4, 2, 4);
      px(c, '#23233a', x + i + 2, y + 4, 2, 4);
    }
    px(c, '#23233a', x, y + 3, 16, 1);
    px(c, '#23233a', x, y + 8, 16, 1);
    px(c, Math.floor(t * 2) % 2 ? '#ff5a5a' : '#7a2a2a', x + 7, y, 2, 2);
  };
  A.scrap = function (c, x, y, t, o) {
    const spent = scrapSpent(o);
    if (o._hit > t) x += Math.sin(t * 70) > 0 ? 1 : -1;
    if (spent) {
      px(c, '#5a5466', x + 3, y + 9, 10, 6);
      px(c, '#6e687c', x + 5, y + 7, 6, 3);
      px(c, '#7a4a34', x + 9, y + 10, 3, 3);
      px(c, '#3f3a4a', x + 3, y + 14, 10, 1);
      return;
    }
    px(c, '#5a5466', x + 1, y + 6, 14, 9);
    px(c, '#6e687c', x + 3, y + 1, 10, 6);
    px(c, '#8a8498', x + 5, y - 3, 6, 5);
    px(c, '#9a94a8', x + 5, y - 3, 6, 1);
    px(c, '#7a4a34', x + 2, y + 8, 4, 4);
    px(c, '#b5653a', x + 2, y + 8, 4, 1);
    px(c, '#4a4f6c', x + 9, y + 4, 5, 2);
    px(c, '#8a8fa8', x + 12, y - 1, 2, 6);
    px(c, '#c8d0e0', x + 6, y + 9, 4, 4);
    px(c, '#5a5466', x + 7, y + 10, 2, 2);
    px(c, '#3f3a4a', x + 1, y + 14, 14, 1);
    if (Math.floor(t * 2 + x) % 5 === 0) px(c, '#ffffff', x + 6, y - 2, 1, 1);
  };
  function scrapSpent(o) {
    return !!(o.st && NG.state && o.st.d === NG.state.day && (o.st.hits >= 6 || (o.st.start != null && NG.state.clock - o.st.start > 16)));
  }
  PR.scrapSpent = scrapSpent;
  A.cable = function (c, x, y, t) {
    px(c, '#b5653a', x + 3, y + 11, 9, 1);
    px(c, '#b5653a', x + 4, y + 8, 1, 4);
    px(c, '#b5653a', x + 5, y + 7, 3, 1);
    px(c, P.cyan, x + 8, y + 6, 1, 6);
    px(c, P.cyan, x + 9, y + 9, 3, 1);
    px(c, '#8a4a2a', x + 11, y + 7, 1, 5);
    px(c, '#8a4a2a', x + 6, y + 12, 5, 1);
    if (Math.floor(t * 3 + x * 0.3) % 4 === 0) px(c, '#fff7c0', x + 8, y + 5, 1, 1);
  };
  A.fountain = function (c, x, y, t) {
    const on = NG.flags.has('fountain');
    px(c, '#4a486e', x + 1, y + 14, 30, 16);
    px(c, '#4a486e', x + 3, y + 12, 26, 20);
    px(c, '#8f8db4', x + 3, y + 12, 26, 2);
    px(c, '#6f6d96', x + 1, y + 14, 2, 13);
    px(c, '#6f6d96', x + 29, y + 14, 2, 13);
    px(c, on ? '#2a86bd' : '#232345', x + 4, y + 15, 24, 11);
    if (on) {
      px(c, '#6fd0f0', x + 6 + (Math.floor(t * 3) % 6), y + 17, 5, 1);
      px(c, '#6fd0f0', x + 17 - (Math.floor(t * 2) % 5), y + 23, 6, 1);
      px(c, '#a8ecff', x + 20, y + 19, 3, 1);
    } else {
      px(c, '#2c2c52', x + 7, y + 21, 6, 1);
      px(c, '#2c2c52', x + 19, y + 18, 5, 1);
      px(c, '#6a5a3a', x + 23, y + 22, 2, 1);
    }
    px(c, '#6f6d96', x + 3, y + 26, 26, 4);
    px(c, '#8f8db4', x + 3, y + 26, 26, 1);
    px(c, '#35335a', x + 3, y + 30, 26, 2);
    px(c, '#7d7ba4', x + 13, y + 6, 6, 17);
    px(c, '#a5a3c8', x + 13, y + 6, 2, 17);
    px(c, '#5a5880', x + 18, y + 6, 1, 17);
    px(c, '#7d7ba4', x + 8, y + 2, 16, 5);
    px(c, '#a5a3c8', x + 8, y + 2, 16, 1);
    px(c, '#5a5880', x + 9, y + 6, 14, 1);
    px(c, on ? '#6fd0f0' : '#35335a', x + 10, y + 3, 12, 2);
    if (on) {
      c.globalAlpha = 0.78;
      for (let i = 0; i < 5; i++) {
        const ph = (t * 1.4 + i * 0.2) % 1,
          hx = x + 16 + (i - 2) * 4,
          top = y + 2 - Math.sin(ph * Math.PI) * (15 - Math.abs(i - 2) * 3);
        px(c, i % 2 ? P.pink : P.cyan, hx, top, 1, y + 4 - top);
      }
      c.globalAlpha = 1;
      for (let i = 0; i < 4; i++) {
        const a = t * 2 + i * 1.6;
        px(c, '#ffffff', x + 16 + Math.cos(a) * 11, y - 5 + Math.sin(a * 1.3) * 6, 1, 1);
      }
    }
  };
  A.shuttlecar = function (c, x, y, t) {
    const hov = Math.round(Math.sin(t * 1.5) * 1);
    c.fillStyle = 'rgba(8,8,20,0.35)';
    c.fillRect(x + 6, y + 24, 52, 5);
    y += hov - 4;
    px(c, '#d8d4e6', x + 4, y + 2, 56, 20);
    px(c, '#d8d4e6', x + 2, y + 6, 60, 13);
    px(c, '#f4f0ff', x + 4, y + 2, 56, 3);
    px(c, '#a8a4c0', x + 4, y + 19, 56, 3);
    px(c, '#1c2440', x + 8, y + 6, 34, 8);
    px(c, P.cyan, x + 8, y + 6, 34, 1);
    px(c, '#2f4a80', x + 9, y + 8, 9, 5);
    px(c, '#2f4a80', x + 20, y + 8, 9, 5);
    px(c, '#2f4a80', x + 31, y + 8, 9, 5);
    px(c, '#b8b4d0', x + 45, y + 6, 10, 15);
    px(c, '#1c2440', x + 47, y + 8, 6, 6);
    px(c, P.pink, x + 2, y + 9, 2, 5);
    px(c, P.yellow, x + 60, y + 10, 2, 3);
    px(c, '#3a3f5c', x + 10, y + 22, 12, 3);
    px(c, '#3a3f5c', x + 42, y + 22, 12, 3);
    px(c, P.cyan, x + 12, y + 24, 8, 1);
    px(c, P.cyan, x + 44, y + 24, 8, 1);
    px(c, P.pink, x + 24, y + 16, 14, 1);
  };

  // ------------------------------------------------------------------ 랜드마크
  A.terminal = function (c, x, y, t) {
    const on = lmOn('terminal');
    px(c, '#2a2e48', x + 2, y + 12, 12, 3);
    px(c, '#4a5078', x + 3, y - 8, 10, 21);
    px(c, '#6a7098', x + 3, y - 8, 10, 1);
    px(c, '#3a3f5c', x + 12, y - 8, 1, 21);
    px(c, '#0e1226', x + 4, y - 6, 8, 8);
    px(c, '#5a5f78', x + 5, y + 4, 6, 3);
    px(c, '#8a8fa8', x + 5, y + 4, 2, 1);
    px(c, '#8a8fa8', x + 8, y + 4, 2, 1);
    if (on) {
      px(c, P.cyan, x + 5, y - 5, 6, 1);
      px(c, P.pink, x + 5, y - 3, 4, 1);
      px(c, P.yellow, x + 5, y - 1, 1 + (Math.floor(t * 2) % 5), 1);
      px(c, P.green, x + 11, y + 8, 1, 1);
    } else if (Math.floor(t * 1.2) % 2) px(c, '#3a6a7a', x + 5, y - 2, 2, 1);
    px(c, P.pink, x + 6, y - 10, 4, 2);
  };
  A.billboard = function (c, x, y, t) {
    const on = lmOn('billboard');
    px(c, '#3a3f5c', x + 4, y - 2, 2, 17);
    px(c, '#3a3f5c', x + 26, y - 2, 2, 17);
    px(c, '#2a2e48', x + 2, y + 13, 6, 2);
    px(c, '#2a2e48', x + 24, y + 13, 6, 2);
    px(c, '#1a1a2e', x, y - 24, 32, 23);
    px(c, P.pink, x, y - 24, 32, 1);
    px(c, P.pink, x, y - 2, 32, 1);
    px(c, P.pink, x, y - 24, 1, 23);
    px(c, P.pink, x + 31, y - 24, 1, 23);
    px(c, '#0e1226', x + 2, y - 22, 28, 19);
    if (on) {
      const s = Math.floor(t * 6);
      px(c, P.yellow, x + 4, y - 20, 10, 2);
      px(c, P.cyan, x + 4, y - 16, 22, 1);
      px(c, P.pink, x + 4, y - 13, 16, 1);
      px(c, P.green, x + 4, y - 10, 19, 1);
      px(c, '#ffffff', x + 4 + (s % 24), y - 6, 3, 1);
      px(c, P.yellow, x + 22, y - 21, 6, 4);
      px(c, '#0e1226', x + 24, y - 20, 2, 2);
    } else {
      for (let i = 0; i < 9; i++) px(c, i % 2 ? '#2a3050' : '#3a4068', x + 3 + Math.floor(U.hash(i, Math.floor(t * 8), 3) * 26), y - 21 + Math.floor(U.hash(i, Math.floor(t * 8), 9) * 17), 2, 1);
    }
  };
  A.questboard = function (c, x, y, t) {
    px(c, '#5f4f3e', x + 2, y - 2, 2, 17);
    px(c, '#5f4f3e', x + 28, y - 2, 2, 17);
    px(c, '#4a3a2a', x - 1, y - 20, 34, 4);
    px(c, '#6a543c', x - 1, y - 20, 34, 1);
    px(c, '#8a6a44', x, y - 16, 32, 18);
    px(c, '#a8845a', x + 1, y - 15, 30, 16);
    const on = lmOn('questboard'),
      notes = on
        ? [
            [3, -13, '#f4e3c8'],
            [11, -14, '#ffd0e6'],
            [20, -13, '#fff7c0'],
            [5, -6, '#c8fff0'],
            [15, -7, '#f4e3c8'],
            [23, -6, '#ffd0e6']
          ]
        : [[4, -12, '#d8c8a8']];
    notes.forEach(function (n) {
      px(c, n[2], x + n[0], y + n[1], 6, 5);
      px(c, '#8a6a44', x + n[0] + 1, y + n[1] + 2, 4, 1);
      px(c, '#ff5a5a', x + n[0] + 2, y + n[1], 1, 1);
    });
    if (!on) {
      px(c, '#8a6a44', x + 14, y - 10, 1, 1);
      px(c, '#8a6a44', x + 22, y - 6, 1, 1);
      px(c, '#8a6a44', x + 9, y - 4, 1, 1);
    }
  };
  A.rankboard = function (c, x, y, t) {
    const on = lmOn('rankboard');
    px(c, '#3a3f5c', x + 7, y + 2, 2, 12);
    px(c, '#3a3f5c', x + 23, y + 2, 2, 12);
    px(c, '#2a2e48', x + 4, y + 13, 8, 2);
    px(c, '#2a2e48', x + 20, y + 13, 8, 2);
    px(c, '#23233a', x + 1, y - 22, 30, 25);
    px(c, P.yellow, x + 1, y - 22, 30, 1);
    px(c, '#4a4f6c', x + 1, y + 2, 30, 1);
    px(c, '#0e1226', x + 3, y - 19, 26, 20);
    px(c, P.yellow, x + 13, y - 26, 6, 4);
    px(c, P.yellow, x + 12, y - 28, 2, 3);
    px(c, P.yellow, x + 15, y - 29, 2, 4);
    px(c, P.yellow, x + 18, y - 28, 2, 3);
    if (on) {
      [
        ['#ffd84a', 20],
        ['#dfe6f4', 15],
        ['#d98a4a', 11],
        ['#5a5f78', 8]
      ].forEach(function (b, i) {
        px(c, b[0], x + 5, y - 17 + i * 4, 2, 2);
        px(c, b[0], x + 9, y - 17 + i * 4, b[1] - (i === 0 ? Math.floor(t) % 2 : 0), 2);
      });
    } else {
      px(c, '#2a3050', x + 5, y - 17, 20, 2);
      px(c, '#2a3050', x + 5, y - 13, 14, 2);
      px(c, '#2a3050', x + 5, y - 9, 17, 2);
      if (Math.floor(t * 1.5) % 2) px(c, '#4a6a8a', x + 5, y - 5, 3, 2);
    }
  };
  A.market = function (c, x, y, t) {
    const on = lmOn('market');
    px(c, '#5f4f3e', x + 1, y - 12, 2, 26);
    px(c, '#5f4f3e', x + 29, y - 12, 2, 26);
    px(c, '#7a6650', x, y + 4, 32, 10);
    px(c, '#8f7a62', x, y + 4, 32, 2);
    px(c, '#5f4f3e', x, y + 9, 32, 1);
    px(c, '#3f3428', x, y + 13, 32, 2);
    for (let i = 0; i < 32; i += 8) {
      px(c, P.pink, x + i - 1, y - 16, 4, 7);
      px(c, P.cream, x + i + 3, y - 16, 4, 7);
      px(c, '#c2337a', x + i - 1, y - 9, 4, 2);
      px(c, '#d8c8a8', x + i + 3, y - 9, 4, 2);
    }
    px(c, '#ff8ac0', x - 1, y - 16, 34, 1);
    if (on) {
      px(c, '#ffa53a', x + 4, y + 1, 4, 3);
      px(c, '#ff5a5a', x + 10, y, 4, 4);
      px(c, '#7dff8a', x + 17, y + 1, 5, 3);
      px(c, '#39e6d0', x + 24, y, 4, 4);
      px(c, P.yellow, x + 14, y - 6, 4, 4);
    } else {
      px(c, '#f4e3c8', x + 11, y - 4, 10, 6);
      px(c, '#8a6a44', x + 13, y - 2, 6, 1);
      px(c, '#8a6a44', x + 13, y, 4, 1);
    }
  };
  A.mine = function (c, x, y, t) {
    const on = lmOn('mine');
    px(c, '#3a3050', x - 2, y - 16, 36, 32);
    px(c, '#4d4266', x - 2, y - 16, 36, 2);
    px(c, '#0b0d1a', x + 4, y - 8, 24, 24);
    px(c, '#0b0d1a', x + 7, y - 11, 18, 4);
    px(c, '#151936', x + 8, y + 2, 16, 14);
    px(c, '#7a6650', x + 2, y - 10, 3, 26);
    px(c, '#7a6650', x + 27, y - 10, 3, 26);
    px(c, '#8f7a62', x + 1, y - 13, 30, 4);
    px(c, '#5f4f3e', x + 1, y - 10, 30, 1);
    px(c, '#5a5f78', x + 10, y + 8, 1, 8);
    px(c, '#5a5f78', x + 21, y + 8, 1, 8);
    px(c, '#3f3428', x + 9, y + 11, 14, 1);
    px(c, '#3f3428', x + 9, y + 14, 14, 1);
    px(c, P.yellow, x + 12, y - 20, 8, 6);
    px(c, '#23233a', x + 14, y - 18, 1, 3);
    px(c, '#23233a', x + 17, y - 18, 1, 3);
    px(c, '#23233a', x + 15, y - 19, 2, 1);
    px(c, on ? '#fff2c0' : '#4d4a66', x + 15, y - 9, 2, 3);
    if (!on) {
      for (let i = 0; i < 24; i += 4) {
        px(c, P.yellow, x + 4 + i, y + 3, 2, 2);
        px(c, '#23233a', x + 6 + i, y + 3, 2, 2);
      }
    }
  };
  A.shuttle = function (c, x, y, t) {
    const on = lmOn('shuttle');
    px(c, '#2a2e48', x + 2, y + 12, 12, 3);
    px(c, '#3b6fd6', x + 3, y - 4, 10, 17);
    px(c, '#5a8cf0', x + 3, y - 4, 10, 1);
    px(c, '#2c54a8', x + 12, y - 4, 1, 17);
    px(c, '#0e1226', x + 4, y - 2, 8, 6);
    px(c, on ? P.cyan : '#2a4a6a', x + 5, y - 1, 6, 1);
    px(c, on ? P.yellow : '#3a4a5a', x + 5, y + 1, 4, 1);
    if (!on && Math.floor(t * 1.3) % 2) px(c, '#5a7a9a', x + 5, y + 3, 2, 1);
    px(c, '#f4e3c8', x + 5, y + 6, 6, 2);
    px(c, '#23233a', x + 5, y + 9, 6, 1);
    px(c, '#8a8fa8', x + 7, y - 16, 2, 12);
    px(c, P.yellow, x + 4, y - 22, 8, 7);
    px(c, '#3b6fd6', x + 6, y - 20, 4, 3);
    px(c, '#f4f0ff', x + 7, y - 20, 2, 1);
  };

  // ------------------------------------------------------------------ 국수 포차 (3x2 타일)
  A.stall = function (c, x, y, t) {
    const open = NG.flags.has('stall'),
      serving = open && NG.time.within(17, 2);
    px(c, '#4a2a2a', x + 2, y + 6, 44, 26);
    px(c, '#6a3a3a', x + 2, y + 16, 44, 14);
    px(c, '#3a1f1f', x + 2, y + 29, 44, 3);
    px(c, '#5f4f3e', x + 2, y - 8, 3, 24);
    px(c, '#5f4f3e', x + 43, y - 8, 3, 24);
    if (serving) {
      px(c, '#1a1420', x + 5, y - 4, 38, 20);
      px(c, '#3a2a30', x + 5, y + 8, 38, 8);
      G.drawChar(c, 'meokmul', x + 24, y + 19, 0, Math.floor(t * 2) % 2 ? 1 : 0);
      px(c, '#8a8fa8', x + 8, y + 6, 8, 5);
      px(c, '#c8d0e0', x + 8, y + 6, 8, 1);
      px(c, '#8a8fa8', x + 32, y + 5, 7, 6);
    } else {
      px(c, '#5a5f78', x + 5, y - 4, 38, 20);
      for (let i = 0; i < 20; i += 4) px(c, '#454a62', x + 5, y - 4 + i, 38, 1);
      px(c, '#8a8fa8', x + 22, y + 12, 4, 2);
      if (open) px(c, '#f4e3c8', x + 18, y + 2, 12, 6);
    }
    px(c, '#c8a070', x, y + 14, 48, 4);
    px(c, '#e0bc8a', x, y + 14, 48, 1);
    px(c, '#8a6a44', x, y + 17, 48, 1);
    px(c, '#b8332a', x - 2, y - 20, 52, 12);
    px(c, '#d6453b', x - 2, y - 20, 52, 3);
    px(c, serving ? P.amber : '#8a6a3a', x - 2, y - 9, 52, 2);
    for (let i = 0; i < 52; i += 8) px(c, '#9a2a22', x - 2 + i, y - 17, 1, 8);
    px(c, '#23233a', x + 15, y - 19, 18, 9);
    const nc = serving ? P.yellow : open ? '#8a7a3a' : '#4d4a40';
    px(c, nc, x + 17, y - 17, 5, 1);
    px(c, nc, x + 19, y - 17, 1, 5);
    px(c, nc, x + 17, y - 13, 5, 1);
    px(c, nc, x + 25, y - 17, 1, 5);
    px(c, nc, x + 25, y - 15, 5, 1);
    px(c, nc, x + 29, y - 17, 1, 5);
    if (serving) {
      [
        [6, P.pink],
        [40, P.yellow]
      ].forEach(function (l) {
        px(c, '#23233a', x + l[0] + 1, y - 8, 1, 3);
        px(c, l[1], x + l[0], y - 5, 3, 5);
        px(c, '#fff7d0', x + l[0] + 1, y - 4, 1, 2);
      });
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.5 + i * 0.33) % 1;
        c.globalAlpha = (1 - ph) * 0.55;
        px(c, '#ffffff', x + 11 + i * 2 + Math.sin(ph * 6 + i) * 2, y + 4 - ph * 16, 2, 2);
      }
      c.globalAlpha = 1;
    }
  };

  // ------------------------------------------------------------------ 내 옥상 고정 시설
  A.bed = function (c, x, y, t) {
    px(c, '#5a5f78', x + 1, y + 11, 30, 4);
    px(c, '#3a3f5c', x + 1, y + 14, 30, 1);
    px(c, '#e8e4f0', x + 1, y - 2, 30, 14);
    px(c, '#e8e4f0', x + 3, y - 4, 26, 2);
    px(c, '#ffffff', x + 3, y - 4, 26, 1);
    px(c, '#b8b4d0', x + 1, y + 10, 30, 2);
    px(c, '#23344a', x + 4, y - 1, 24, 9);
    px(c, '#ffffff', x + 5, y, 7, 6);
    px(c, '#dfe6f4', x + 5, y + 5, 7, 1);
    px(c, P.pink, x + 12, y + 1, 15, 6);
    px(c, '#c2337a', x + 12, y + 6, 15, 1);
    px(c, '#ff8ac0', x + 12, y + 1, 15, 1);
    c.globalAlpha = 0.28;
    px(c, '#9fe8ff', x + 4, y - 1, 24, 4);
    c.globalAlpha = 1;
    px(c, Math.floor(t * 1.2) % 2 ? P.green : '#3a8a4a', x + 28, y + 9, 2, 1);
  };
  A.lotdoor = function (c, x, y, t) {
    // 3x2 타일 옥탑 계단실, 문은 아래 가운데
    px(c, '#2f3d48', x, y - 12, 48, 16);
    px(c, '#4a5f6c', x, y - 12, 48, 1);
    px(c, '#22303a', x, y + 2, 48, 2);
    px(c, '#3d5060', x, y + 4, 48, 28);
    px(c, '#4f6676', x, y + 4, 48, 1);
    px(c, '#2a3944', x, y + 29, 48, 3);
    px(c, '#16202a', x + 17, y + 10, 14, 22);
    px(c, '#24424a', x + 18, y + 11, 12, 21);
    px(c, P.cyan, x + 17, y + 10, 14, 1);
    px(c, P.cyan, x + 17, y + 10, 1, 22);
    px(c, P.cyan, x + 30, y + 10, 1, 22);
    px(c, '#ffffff', x + 27, y + 21, 1, 2);
    px(c, '#16202a', x + 19, y + 5, 10, 4);
    px(c, P.green, x + 20, y + 6, 8, 2);
    px(c, '#16202a', x + 4, y + 10, 9, 8);
    px(c, NG.env.nf > 0.3 ? '#ffcf7a' : '#2a4050', x + 5, y + 11, 7, 6);
    px(c, '#16202a', x + 35, y + 10, 9, 8);
    px(c, NG.env.nf > 0.3 ? '#ffcf7a' : '#2a4050', x + 36, y + 11, 7, 6);
    px(c, '#5a5f78', x + 6, y - 9, 9, 6);
    px(c, '#8a8fa8', x + 6, y - 9, 9, 1);
    px(c, '#8a8fa8', x + 40, y - 20, 1, 12);
    if (Math.floor(t * 1.5) % 2) px(c, '#ff5a5a', x + 40, y - 21, 1, 1);
  };
  A.lotsign = function (c, x, y) {
    px(c, '#5f4f3e', x + 7, y + 2, 2, 13);
    px(c, '#3b6fd6', x + 1, y - 8, 14, 11);
    px(c, '#5a8cf0', x + 1, y - 8, 14, 1);
    px(c, '#f4f0ff', x + 3, y - 6, 6, 1);
    px(c, '#f4f0ff', x + 3, y - 4, 9, 1);
    px(c, '#f4f0ff', x + 3, y - 2, 4, 1);
    px(c, P.yellow, x + 10, y - 2, 3, 3);
  };

  // ------------------------------------------------------------------ 장식 (가구/네온)
  A.lantern = function (c, x, y, t) {
    px(c, '#3a3050', x + 7, y + 3, 2, 12);
    px(c, '#3a3050', x + 5, y + 13, 6, 2);
    px(c, '#3a3050', x + 7, y - 9, 2, 3);
    px(c, '#ff8a5a', x + 4, y - 6, 8, 9);
    px(c, '#ffb86b', x + 5, y - 5, 6, 7);
    px(c, '#fff2c0', x + 6, y - 4, 3, 4);
    px(c, '#c2553a', x + 4, y - 6, 8, 1);
    px(c, '#c2553a', x + 4, y + 2, 8, 1);
  };
  A.holopot = function (c, x, y, t) {
    px(c, '#8a5a3a', x + 4, y + 9, 8, 6);
    px(c, '#a8744a', x + 3, y + 8, 10, 2);
    c.globalAlpha = 0.75 + 0.2 * Math.sin(t * 3 + x);
    px(c, '#7dff8a', x + 7, y - 2, 2, 10);
    px(c, '#4fd8a8', x + 3, y, 4, 3);
    px(c, '#4fd8a8', x + 9, y - 3, 4, 3);
    px(c, '#7df0c0', x + 5, y - 6, 6, 3);
    px(c, '#c8fff0', x + 6, y - 5, 2, 1);
    c.globalAlpha = 1;
  };
  A.crt = function (c, x, y, t) {
    px(c, '#5a5f78', x + 2, y + 11, 12, 4);
    px(c, '#8a8498', x + 1, y - 2, 14, 13);
    px(c, '#a8a2b8', x + 1, y - 2, 14, 1);
    px(c, '#101428', x + 3, y, 10, 8);
    for (let i = 0; i < 5; i++) px(c, i % 2 ? '#39e6d0' : '#9fe8ff', x + 3 + Math.floor(U.hash(i, Math.floor(t * 9), 5) * 8), y + Math.floor(U.hash(i, Math.floor(t * 9), 8) * 8), 2, 1);
    px(c, '#ff5a5a', x + 12, y + 9, 1, 1);
    px(c, '#8a8fa8', x + 4, y - 6, 1, 4);
    px(c, '#8a8fa8', x + 10, y - 7, 1, 5);
  };
  A.arcade = function (c, x, y, t) {
    px(c, '#5a3a8a', x + 2, y - 12, 12, 27);
    px(c, '#7a5ab8', x + 2, y - 12, 12, 2);
    px(c, '#3f2866', x + 13, y - 12, 1, 27);
    px(c, '#101428', x + 3, y - 8, 10, 8);
    px(c, P.pink, x + 4 + (Math.floor(t * 4) % 6), y - 6, 2, 2);
    px(c, P.cyan, x + 5, y - 3, 6, 1);
    px(c, P.yellow, x + 10, y - 7, 2, 1);
    px(c, '#3f2866', x + 3, y + 1, 10, 3);
    px(c, '#ff5a5a', x + 5, y + 1, 2, 2);
    px(c, P.yellow, x + 9, y + 2, 2, 1);
    px(c, '#23233a', x + 5, y + 7, 6, 4);
  };
  A.catsign = function (c, x, y, t) {
    px(c, '#3a3050', x + 7, y + 2, 2, 13);
    px(c, '#3a3050', x + 5, y + 13, 6, 2);
    px(c, '#23233a', x + 1, y - 12, 14, 14);
    const k = Math.sin(t * 5 + x) > -0.92 ? P.pink : '#7a2a55';
    px(c, k, x + 3, y - 10, 2, 3);
    px(c, k, x + 11, y - 10, 2, 3);
    px(c, k, x + 3, y - 7, 10, 1);
    px(c, k, x + 3, y - 7, 1, 7);
    px(c, k, x + 12, y - 7, 1, 7);
    px(c, k, x + 3, y - 1, 10, 1);
    px(c, '#ffffff', x + 5, y - 5, 1, 2);
    px(c, '#ffffff', x + 10, y - 5, 1, 2);
    px(c, k, x + 7, y - 3, 2, 1);
  };
  A.radio = function (c, x, y, t) {
    px(c, '#5f4f3e', x + 3, y + 10, 10, 5);
    px(c, '#8a5a3a', x + 2, y + 2, 12, 9);
    px(c, '#a8744a', x + 2, y + 2, 12, 1);
    px(c, '#23233a', x + 3, y + 4, 5, 5);
    px(c, '#5a5f78', x + 4, y + 5, 3, 3);
    px(c, P.yellow, x + 10, y + 4, 3, 2);
    px(c, '#f4e3c8', x + 10, y + 7, 3, 1);
    px(c, '#8a8fa8', x + 12, y - 5, 1, 7);
    if (Math.floor(t * 2) % 3 === 0) {
      px(c, P.cyan, x + 5, y - 3 - (Math.floor(t * 4) % 3), 1, 2);
      px(c, P.cyan, x + 6, y - 4 - (Math.floor(t * 4) % 3), 2, 1);
    }
  };
  A.vending = function (c, x, y, t) {
    px(c, '#1f5a8a', x + 2, y - 12, 12, 27);
    px(c, '#3a8ac0', x + 2, y - 12, 12, 2);
    px(c, '#164468', x + 13, y - 12, 1, 27);
    px(c, '#0e1226', x + 3, y - 9, 8, 12);
    [
      [P.pink, P.yellow, P.cyan],
      [P.green, P.pink, P.yellow],
      [P.cyan, P.green, P.pink]
    ].forEach(function (r, j) {
      r.forEach(function (k, i) {
        px(c, k, x + 4 + i * 2, y - 8 + j * 4, 1, 3);
      });
    });
    px(c, '#9fe8ff', x + 3, y - 9, 8, 1);
    px(c, P.yellow, x + 12, y - 4, 1, 2);
    px(c, '#0e1226', x + 4, y + 6, 8, 4);
    px(c, '#ffffff', x + 12, y - 8, 1, 2);
  };
  A.mirrorball = function (c, x, y, t) {
    px(c, '#3a3050', x + 7, y - 2, 2, 17);
    px(c, '#3a3050', x + 4, y + 13, 8, 2);
    const k = G.col(G.rainbow(t));
    px(c, '#c8d0e0', x + 4, y - 13, 8, 10);
    px(c, '#c8d0e0', x + 3, y - 11, 10, 6);
    px(c, '#8a8fa8', x + 4, y - 9, 8, 1);
    px(c, '#8a8fa8', x + 6, y - 13, 1, 10);
    px(c, '#8a8fa8', x + 9, y - 13, 1, 10);
    px(c, k, x + 5 + (Math.floor(t * 6) % 5), y - 12 + (Math.floor(t * 4) % 7), 2, 2);
    px(c, '#ffffff', x + 5, y - 12, 2, 1);
  };
  A.umbrella = function (c, x, y) {
    px(c, '#5a5f78', x + 4, y + 6, 8, 9);
    px(c, '#8a8fa8', x + 4, y + 6, 8, 1);
    px(c, '#3a3f5c', x + 4, y + 14, 8, 1);
    px(c, P.pink, x + 5, y - 4, 2, 11);
    px(c, '#c2337a', x + 5, y - 6, 1, 3);
    px(c, P.cyan, x + 8, y - 2, 2, 9);
    px(c, P.yellow, x + 10, y - 5, 1, 12);
    px(c, '#c9ae3a', x + 10, y - 7, 2, 2);
  };
  A.box = function (c, x, y) {
    px(c, '#b8905a', x + 2, y + 3, 12, 12);
    px(c, '#d0a870', x + 2, y + 3, 12, 2);
    px(c, '#8a6a3a', x + 2, y + 14, 12, 1);
    px(c, '#ff5a5a', x + 7, y + 3, 2, 12);
    px(c, '#ff5a5a', x + 2, y + 8, 12, 2);
    px(c, '#ff8a8a', x + 5, y + 1, 3, 2);
    px(c, '#ff8a8a', x + 8, y + 1, 3, 2);
  };
  A.table = function (c, x, y) {
    px(c, '#5f4f3e', x + 2, y + 9, 2, 6);
    px(c, '#5f4f3e', x + 12, y + 9, 2, 6);
    px(c, '#8f7a62', x, y + 5, 16, 4);
    px(c, '#a8937a', x, y + 5, 16, 1);
    px(c, '#f4f0ff', x + 6, y + 2, 4, 3);
    px(c, '#7dff8a', x + 7, y + 2, 2, 1);
  };
  A.stool = function (c, x, y) {
    px(c, '#3a3050', x + 4, y + 10, 2, 5);
    px(c, '#3a3050', x + 10, y + 10, 2, 5);
    px(c, '#c2337a', x + 3, y + 5, 10, 5);
    px(c, P.pink, x + 3, y + 5, 10, 2);
    px(c, '#ff8ac0', x + 4, y + 5, 4, 1);
  };
  A.wmetal = function (c, x, y) {
    px(c, '#4a5078', x, y - 8, 16, 24);
    px(c, '#6a7098', x, y - 8, 16, 2);
    px(c, '#3a3f5c', x, y + 13, 16, 3);
    px(c, '#3a3f5c', x + 7, y - 6, 1, 19);
    px(c, '#8a8fa8', x + 2, y - 4, 1, 1);
    px(c, '#8a8fa8', x + 13, y - 4, 1, 1);
    px(c, '#8a8fa8', x + 2, y + 10, 1, 1);
    px(c, '#8a8fa8', x + 13, y + 10, 1, 1);
  };
  A.wglass = function (c, x, y) {
    px(c, '#4a5078', x, y - 8, 16, 24);
    px(c, '#6a7098', x, y - 8, 16, 1);
    c.globalAlpha = 0.55;
    px(c, '#7fd0f0', x + 2, y - 6, 12, 16);
    c.globalAlpha = 1;
    px(c, '#c8f4ff', x + 3, y - 5, 2, 6);
    px(c, '#4a5078', x + 7, y - 6, 2, 16);
    px(c, '#3a3f5c', x, y + 12, 16, 4);
  };
  A.wfence = function (c, x, y) {
    px(c, '#5f4f3e', x + 1, y + 2, 2, 13);
    px(c, '#5f4f3e', x + 13, y + 2, 2, 13);
    px(c, '#7a6650', x, y + 4, 16, 2);
    px(c, '#7a6650', x, y + 9, 16, 2);
    px(c, '#3d8a70', x + 3, y + 3, 4, 3);
    px(c, '#4fbf8f', x + 8, y + 7, 5, 3);
    px(c, '#3d8a70', x + 5, y + 10, 3, 3);
    px(c, P.pink, x + 9, y + 6, 1, 1);
  };
  function neonPost(c, x, y) {
    px(c, '#3a3050', x + 7, y + 3, 2, 12);
    px(c, '#3a3050', x + 4, y + 13, 8, 2);
  }
  A.nstar = function (c, x, y, t) {
    neonPost(c, x, y);
    const k = Math.sin(t * 4 + x) > -0.9 ? P.yellow : '#8a7a3a';
    px(c, '#23233a', x + 1, y - 12, 14, 15);
    px(c, k, x + 7, y - 11, 2, 12);
    px(c, k, x + 2, y - 7, 12, 3);
    px(c, k, x + 4, y - 3, 3, 3);
    px(c, k, x + 9, y - 3, 3, 3);
    px(c, '#ffffff', x + 7, y - 7, 2, 2);
  };
  A.nheart = function (c, x, y, t) {
    neonPost(c, x, y);
    const k = Math.sin(t * 4.4 + x) > -0.9 ? P.pink : '#7a2a55';
    px(c, '#23233a', x + 1, y - 12, 14, 15);
    px(c, k, x + 3, y - 10, 4, 4);
    px(c, k, x + 9, y - 10, 4, 4);
    px(c, k, x + 2, y - 8, 12, 4);
    px(c, k, x + 4, y - 4, 8, 2);
    px(c, k, x + 6, y - 2, 4, 2);
    px(c, '#ffffff', x + 4, y - 9, 2, 1);
  };
  A.ntube = function (c, x, y, t) {
    px(c, '#3a3050', x + 5, y + 12, 6, 3);
    px(c, '#23233a', x + 6, y - 14, 4, 27);
    px(c, P.cyan, x + 7, y - 13, 2, 24);
    px(c, '#c8fff5', x + 7, y - 13, 1, 24);
    px(c, '#5a5f78', x + 6, y - 15, 4, 2);
  };

  // 바닥 조각 (16x16, 캐시)
  const F = PR.floorArt;
  F.wood = function (g) {
    px(g, '#8a6a48', 0, 0, 16, 16);
    for (let y = 0; y < 16; y += 4) {
      px(g, '#a8845c', 0, y, 16, 1);
      px(g, '#6a4f34', 0, y + 3, 16, 1);
    }
    px(g, '#6a4f34', 5, 0, 1, 4);
    px(g, '#6a4f34', 11, 4, 1, 4);
    px(g, '#6a4f34', 3, 8, 1, 4);
    px(g, '#6a4f34', 9, 12, 1, 4);
  };
  F.check = function (g) {
    px(g, '#dcd8ea', 0, 0, 16, 16);
    px(g, '#6a6890', 0, 0, 8, 8);
    px(g, '#6a6890', 8, 8, 8, 8);
    px(g, '#f4f0ff', 8, 0, 8, 1);
    px(g, '#f4f0ff', 0, 8, 8, 1);
    px(g, '#55537a', 0, 7, 8, 1);
    px(g, '#55537a', 8, 15, 8, 1);
  };
  F.turf = function (g) {
    px(g, '#3d9a5a', 0, 0, 16, 16);
    const r = U.rng(31);
    for (let i = 0; i < 22; i++) px(g, i % 3 ? '#57c074' : '#2f7a46', Math.floor(r() * 16), Math.floor(r() * 15), 1, 2);
  };
  F.grid = function (g) {
    px(g, '#2a2548', 0, 0, 16, 16);
    px(g, '#b48cff', 0, 0, 16, 1);
    px(g, '#b48cff', 0, 0, 1, 16);
    px(g, '#6a4fb0', 8, 1, 1, 15);
    px(g, '#6a4fb0', 1, 8, 15, 1);
    px(g, '#e0d0ff', 0, 0, 1, 1);
  };
  F.soil = function (g) {
    g.drawImage(G.tile(NG.tiles.ids.SOIL, 0, 0), 0, 0);
  };
  const floorCache = {};
  PR.floor = function (itemId) {
    if (floorCache[itemId]) return floorCache[itemId];
    const it = NG.item(itemId),
      fn = it.place && F[it.place.art];
    if (!fn) return null;
    const cv = G.canvas(16, 16);
    fn(cv.g);
    return (floorCache[itemId] = cv.c);
  };

  // 작물 (단계 0..3)
  PR.drawCrop = function (c, x, y, o, t) {
    const it = NG.item(o.id),
      need = o.need || 1,
      frac = Math.min(1, (o.g || 0) / need),
      stage = frac >= 1 ? 3 : frac >= 0.5 ? 2 : o.g > 0 ? 1 : 0;
    if (stage === 0) {
      px(c, '#7dff8a', x + 7, y + 9, 2, 2);
      px(c, '#c8fff0', x + 7, y + 8, 1, 1);
      return;
    }
    if (stage === 1) {
      px(c, '#4fbf5f', x + 7, y + 6, 2, 5);
      px(c, '#7dff8a', x + 5, y + 5, 2, 2);
      px(c, '#7dff8a', x + 9, y + 4, 2, 2);
      return;
    }
    px(c, '#3d8a4a', x + 7, y + 2, 2, 10);
    px(c, '#4fbf5f', x + 3, y + 5, 4, 3);
    px(c, '#4fbf5f', x + 9, y + 3, 4, 3);
    px(c, '#7dff8a', x + 4, y + 1, 3, 3);
    px(c, '#7dff8a', x + 9, y + 7, 3, 2);
    if (stage === 3) {
      const k = it.color || '#ff5a5a',
        b = Math.round(Math.sin(t * 3 + x) * 0.6);
      px(c, k, x + 5, y - 3 + b, 6, 5);
      px(c, k, x + 6, y - 4 + b, 4, 7);
      px(c, '#fff7d0', x + 6, y - 3 + b, 2, 2);
    }
  };

  // ------------------------------------------------------------------ 건물 (발자국 w x h 타일, 지붕이 한 타일 위로 겹침)
  const GLYPH = {
    home: ['..#..', '.###.', '#####', '.#.#.', '.###.'],
    bori: ['#...#', '.#.#.', '..#..', '.###.', '.###.'],
    miyu: ['#...#', '##.##', '#####', '#.#.#', '.###.'],
    halmae: ['..##.', '.###.', '###..', '.#...', '#....'],
    jijik: ['..##.', '..#.#', '..#..', '###..', '###..'],
    nut: ['.###.', '##.##', '#...#', '##.##', '.###.'],
    shop: ['#.#.#', '#####', '.###.', '.#.#.', '.....']
  };
  PR.drawBuilding = function (c, b, t) {
    const x = b.x * 16,
      y = b.y * 16,
      w = b.w * 16,
      h = b.h * 16,
      body = b.body,
      neon = G.col(b.color);
    const roof = G.shade(body, 0.7),
      lite = G.shade(body, 1.28),
      dark = G.shade(body, 0.8);
    px(c, roof, x, y - 14, w, 19);
    px(c, G.shade(body, 0.95), x, y - 14, w, 1);
    px(c, G.shade(body, 0.5), x, y + 3, w, 2);
    px(c, '#5a5f78', x + 5, y - 10, 9, 7);
    px(c, '#8a8fa8', x + 5, y - 10, 9, 1);
    px(c, '#3a3f5c', x + 7, y - 7, 5, 2);
    px(c, '#8a8fa8', x + w - 9, y - 24, 1, 14);
    if (Math.floor(t * 1.5 + b.x) % 2) px(c, '#ff5a5a', x + w - 9, y - 25, 1, 1);
    if (b.id === 'bori') {
      px(c, '#b8905a', x + 20, y - 11, 8, 8);
      px(c, '#d0a870', x + 20, y - 11, 8, 1);
      px(c, '#b8905a', x + 28, y - 8, 6, 5);
      px(c, '#ff5a5a', x + 23, y - 11, 2, 8);
    }
    if (b.id === 'miyu') {
      px(c, '#8a8fa8', x + 22, y - 6, 2, 4);
      px(c, '#c8d0e0', x + 18, y - 12, 10, 6);
      px(c, '#8a8fa8', x + 20, y - 10, 6, 3);
      px(c, P.pink, x + 23, y - 13, 1, 1);
    }
    if (b.id === 'halmae') {
      px(c, '#3d8a70', x + 18, y - 10, 5, 6);
      px(c, '#4fbf8f', x + 19, y - 12, 3, 3);
      px(c, '#3d8a70', x + 25, y - 9, 6, 5);
      px(c, '#4fbf8f', x + 26, y - 11, 4, 3);
      px(c, P.pink, x + 27, y - 11, 1, 1);
      px(c, P.yellow, x + 20, y - 12, 1, 1);
    }
    if (b.id === 'jijik') {
      px(c, '#23233a', x + 20, y - 12, 9, 9);
      px(c, '#5a5f78', x + 22, y - 10, 5, 5);
      px(c, P.cyan, x + 24, y - 8, 1, 1);
    }
    if (b.id === 'nut') {
      px(c, '#7a4a34', x + 19, y - 9, 6, 5);
      px(c, '#c8d0e0', x + 24, y - 12, 6, 6);
      px(c, roof, x + 26, y - 10, 2, 2);
      px(c, '#8a8498', x + 30, y - 8, 4, 4);
    }
    if (b.id === 'home') {
      px(c, P.cyan, x + 20, y - 9, 12, 1);
      px(c, '#3d8a70', x + 22, y - 12, 4, 3);
      px(c, '#4fbf8f', x + 23, y - 13, 2, 2);
    }
    px(c, body, x, y + 5, w, h - 5);
    px(c, lite, x, y + 5, w, 1);
    px(c, dark, x, y + h - 3, w, 3);
    px(c, G.shade(body, 0.9), x + 15, y + 6, 1, h - 9);
    px(c, G.shade(body, 0.9), x + w - 16, y + 6, 1, h - 9);
    const lit = !!b.lit,
      wc = lit ? '#ffcf7a' : '#1c1e3c',
      wc2 = lit ? '#fff0c0' : '#2a2d55';
    if (b.id === 'shop') {
      px(c, '#101428', x + 2, y + 24, 13, 14);
      px(c, wc, x + 3, y + 25, 11, 12);
      px(c, P.pink, x + 5, y + 31, 2, 4);
      px(c, P.cyan, x + 8, y + 29, 2, 6);
      px(c, P.yellow, x + 11, y + 32, 2, 3);
      px(c, '#101428', x + w - 15, y + 24, 13, 14);
      px(c, wc, x + w - 14, y + 25, 11, 12);
      px(c, P.green, x + w - 12, y + 30, 2, 5);
      px(c, P.pink, x + w - 9, y + 32, 2, 3);
      px(c, P.violet, x + w - 6, y + 29, 2, 6);
      for (let i = 0; i < w; i += 8) {
        px(c, P.pink, x + i, y + 16, 4, 6);
        px(c, P.cream, x + i + 4, y + 16, 4, 6);
        px(c, '#c2337a', x + i, y + 22, 4, 1);
        px(c, '#d8c8a8', x + i + 4, y + 22, 4, 1);
      }
      px(c, '#101428', x + 8, y + 6, w - 16, 9);
      px(c, neon, x + 8, y + 6, w - 16, 1);
      px(c, neon, x + 8, y + 14, w - 16, 1);
      px(c, neon, x + 8, y + 6, 1, 9);
      px(c, neon, x + w - 9, y + 6, 1, 9);
      glyph(c, GLYPH.shop, x + 12, y + 8, neon);
      px(c, P.pink, x + 20, y + 9, 3, 1);
      px(c, P.pink, x + 20, y + 11, 5, 1);
      px(c, P.cyan, x + 27, y + 9, 6, 1);
      px(c, P.cyan, x + 29, y + 11, 4, 1);
    } else {
      [4, w - 15].forEach(function (wx) {
        px(c, '#101428', x + wx, y + 11, 11, 10);
        px(c, wc, x + wx + 1, y + 12, 9, 8);
        px(c, wc2, x + wx + 1, y + 12, 9, 1);
        px(c, body, x + wx + 5, y + 12, 1, 8);
        px(c, dark, x + wx - 1, y + 21, 13, 1);
      });
      px(c, '#101428', x + 13, y + h - 31, 22, 9);
      px(c, neon, x + 13, y + h - 31, 22, 1);
      px(c, neon, x + 13, y + h - 23, 22, 1);
      px(c, neon, x + 13, y + h - 31, 1, 9);
      px(c, neon, x + 34, y + h - 31, 1, 9);
      glyph(c, GLYPH[b.id] || GLYPH.home, x + 16, y + h - 29, neon);
      px(c, neon, x + 23, y + h - 28, 9, 1);
      px(c, G.shade(neon, 0.7), x + 23, y + h - 26, 6, 1);
    }
    px(c, '#101428', x + 17, y + h - 20, 14, 20);
    px(c, G.mix(body, neon, 0.38), x + 18, y + h - 19, 12, 19);
    px(c, G.mix(body, neon, 0.2), x + 18, y + h - 9, 12, 9);
    px(c, neon, x + 17, y + h - 20, 14, 1);
    px(c, neon, x + 17, y + h - 20, 1, 20);
    px(c, neon, x + 30, y + h - 20, 1, 20);
    px(c, '#ffffff', x + 27, y + h - 10, 1, 2);
    if (b.id === 'home') {
      px(c, '#101428', x + 21, y + h - 17, 6, 5);
      px(c, lit ? '#ffcf7a' : '#2a4a5a', x + 22, y + h - 16, 4, 3);
    }
    if (b.zz) {
      const ph = (t * 0.6) % 1;
      c.globalAlpha = 1 - ph;
      px(c, '#c8d0ff', x + w - 14 + ph * 4, y - 22 - ph * 10, 3, 1);
      px(c, '#c8d0ff', x + w - 13 + ph * 4, y - 21 - ph * 10, 1, 1);
      px(c, '#c8d0ff', x + w - 14 + ph * 4, y - 20 - ph * 10, 3, 1);
      c.globalAlpha = 1;
    }
  };
  function glyph(c, rows, x, y, col) {
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) if (rows[j][i] === '#') px(c, col, x + i, y + j, 1, 1);
  }
  PR.glyph = glyph;

  // ------------------------------------------------------------------ 오브젝트 종류 등록 (그리기·충돌·빛). 상호작용은 activities.js 가 덧붙임
  const reg = NG.objects.register;
  reg('tree', {
    solid: true,
    draw(c, o, x, y, t) {
      A.tree(c, x, y, t, o);
    },
    light: o => (o.st && o.st.f ? { x: 8, y: -6, c: NG.item(o.fruit).color || 'amber', r: 22, a: 0.5 } : { x: 8, y: -6, c: 'green', r: 20, a: 0.28 })
  });
  reg('lamp', {
    solid: true,
    draw(c, o, x, y, t) {
      A.lamp(c, x, y, t, o);
    },
    light: o => (lampOn(o) ? { x: 8, y: -10, c: 'amber', r: o.weak ? 34 : 52, a: o.weak ? 0.55 : 0.95, refl: true, flick: o.weak ? 2 : 0 } : null)
  });
  reg('prop', {
    solid: o => o.solid !== false,
    draw(c, o, x, y, t, z) {
      const f = A[o.art];
      if (f) f(c, x, y, t, o, z);
    },
    light: o => o.glow || null
  });
  reg('fountain', {
    solid: true,
    draw(c, o, x, y, t) {
      A.fountain(c, x, y, t);
    },
    light: () =>
      NG.flags.has('fountain')
        ? [
            { x: 16, y: 4, c: 'cyan', r: 64, a: 0.9, refl: true },
            { x: 16, y: 20, c: 'pink', r: 40, a: 0.5 }
          ]
        : null
  });
  reg('landmark', {
    solid: true,
    draw(c, o, x, y, t) {
      const f = A[o.lm];
      if (f) f(c, x, y, t, o);
    },
    light(o) {
      const on = lmOn(o.lm);
      if (o.lm === 'terminal') return { x: 8, y: -3, c: 'cyan', r: on ? 30 : 12, a: on ? 0.8 : 0.3 };
      if (o.lm === 'billboard') return { x: 16, y: -12, c: 'pink', r: on ? 46 : 22, a: on ? 0.85 : 0.35, refl: on };
      if (o.lm === 'rankboard') return { x: 16, y: -10, c: 'yellow', r: on ? 36 : 14, a: on ? 0.7 : 0.25 };
      if (o.lm === 'shuttle') return { x: 8, y: -18, c: 'yellow', r: on ? 30 : 16, a: on ? 0.8 : 0.4 };
      if (o.lm === 'mine') return on ? { x: 16, y: -8, c: 'amber', r: 34, a: 0.8 } : null;
      if (o.lm === 'market') return on ? { x: 16, y: -6, c: 'warm', r: 40, a: 0.8 } : null;
      if (o.lm === 'questboard') return on ? { x: 16, y: -8, c: 'warm', r: 30, a: 0.6 } : null;
      return null;
    }
  });
  reg('door', {
    solid: true,
    draw(c, o, x, y, t, z) {
      const f = o.art && A[o.art];
      if (f) f(c, x, y, t, o, z);
    }
  }); // 건물 문은 건물 그림에 포함. 피처 구역은 o.art 로 문 그림 지정 가능
  reg('scrap', {
    solid: true,
    draw(c, o, x, y, t) {
      A.scrap(c, x, y, t, o);
    }
  });
  reg('cable', {
    solid: false,
    flat: true,
    draw(c, o, x, y, t) {
      A.cable(c, x, y, t);
    }
  });
  reg('item', {
    solid: false,
    flat: true,
    draw(c, o, x, y, t) {
      G.drawPickup(c, o.id, x, y, t);
    },
    light(o) {
      const it = NG.item(o.id);
      return it.cat === 'fruit' ? { x: 8, y: 10, c: it.color, r: 10, a: 0.45 } : o.id === 'p_chip' || o.id === 'sc_star' ? { x: 8, y: 10, c: 'yellow', r: 10, a: 0.5 } : null;
    }
  });
  reg('barrier', {
    solid: true,
    draw(c, o, x, y, t) {
      A.barrier(c, x, y, t);
    },
    light: () => ({ x: 8, y: 1, c: 'red', r: 10, a: 0.5 })
  });
  reg('stall', {
    solid: true,
    draw(c, o, x, y, t) {
      A.stall(c, x, y, t);
    },
    light: () =>
      NG.flags.has('stall') && NG.time.within(17, 2)
        ? [
            { x: 24, y: -6, c: 'amber', r: 56, a: 0.95, refl: true },
            { x: 8, y: -2, c: 'pink', r: 16, a: 0.6 },
            { x: 41, y: -2, c: 'yellow', r: 16, a: 0.6 }
          ]
        : null
  });
  reg('shuttlecar', {
    solid: true,
    draw(c, o, x, y, t) {
      A.shuttlecar(c, x, y, t);
    },
    light: () => [
      { x: 16, y: 22, c: 'cyan', r: 18, a: 0.5 },
      { x: 48, y: 22, c: 'cyan', r: 18, a: 0.5 },
      { x: 3, y: 8, c: 'pink', r: 12, a: 0.6 }
    ]
  });
  reg('bed', {
    solid: true,
    draw(c, o, x, y, t) {
      A.bed(c, x, y, t);
    },
    light: () => ({ x: 16, y: 4, c: 'pink', r: 26, a: 0.5 })
  });
  reg('lotdoor', {
    solid: true,
    draw(c, o, x, y, t) {
      A.lotdoor(c, x, y, t);
    },
    light: () => [
      { x: 24, y: 7, c: 'green', r: 16, a: 0.6 },
      { x: 24, y: 24, c: 'cyan', r: 26, a: 0.55, refl: true },
      { x: 9, y: 14, c: 'warm', r: 14, a: 0.6 },
      { x: 40, y: 14, c: 'warm', r: 14, a: 0.6 }
    ]
  });
  reg('lotsign', {
    solid: true,
    draw(c, o, x, y) {
      A.lotsign(c, x, y);
    }
  });
  reg('crop', {
    solid: false,
    draw(c, o, x, y, t) {
      PR.drawCrop(c, x, y, o, t);
    },
    light(o) {
      return (o.g || 0) >= (o.need || 1) ? { x: 8, y: 0, c: NG.item(o.id).color || 'green', r: 14, a: 0.5 } : null;
    }
  });
  reg('piece', {
    solid(o) {
      const pl = NG.item(o.id).place;
      return !!(pl && pl.solid);
    },
    draw(c, o, x, y, t, z) {
      const pl = NG.item(o.id).place,
        f = pl && A[pl.art];
      if (f) f(c, x, y, t, o, z);
      else G.drawPickup(c, o.id, x, y, t);
    },
    light(o, z) {
      const pl = NG.item(o.id).place;
      if (!pl || !pl.glow) return null;
      const g = pl.glow;
      return { x: 8, y: -4, c: g.c === 'rainbow' ? G.rainbow(NG.env.t) : g.c, r: g.r, a: 0.9, refl: true };
    }
  });
})();
