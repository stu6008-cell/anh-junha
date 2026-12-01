// 반짝골 일기 — gfx.js : 픽셀 그리기 도우미, 발광 스프라이트, 타일 아틀라스(기본 타일 등록), 캐릭터 시트, 버그·줍는 물건 스프라이트
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    P = NG.PAL;
  const G = (NG.gfx = {});

  G.canvas = function (w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    return { c: c, g: g };
  };
  const px = (G.px = function (g, col, x, y, w, h) {
    g.fillStyle = col;
    g.fillRect(x | 0, y | 0, w == null ? 1 : w, h == null ? 1 : h);
  });
  G.col = c => P[c] || c;
  function rgb(hex) {
    hex = G.col(hex).replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    const n = parseInt(hex, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  G.rgb = rgb;
  G.rgba = (hex, a) => {
    const c = rgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  };
  G.mix = (a, b, t) => {
    const x = rgb(a),
      y = rgb(b);
    return 'rgb(' + Math.round(U.lerp(x[0], y[0], t)) + ',' + Math.round(U.lerp(x[1], y[1], t)) + ',' + Math.round(U.lerp(x[2], y[2], t)) + ')';
  };
  G.shade = (hex, f) => {
    const c = rgb(hex);
    return 'rgb(' + Math.min(255, Math.round(c[0] * f)) + ',' + Math.min(255, Math.round(c[1] * f)) + ',' + Math.min(255, Math.round(c[2] * f)) + ')';
  };
  const RAINBOW = ['pink', 'yellow', 'green', 'cyan', 'violet'];
  G.rainbow = t => RAINBOW[Math.floor(t * 1.2) % RAINBOW.length];

  // ------------------------------------------------------------------ 발광 스프라이트 (색별 64px 방사형, 한 번만 만듦)
  const glowCache = {};
  G.glow = function (color) {
    color = G.col(color);
    if (glowCache[color]) return glowCache[color];
    const cv = G.canvas(64, 64),
      gr = cv.g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, G.rgba(color, 1));
    gr.addColorStop(0.22, G.rgba(color, 0.6));
    gr.addColorStop(0.55, G.rgba(color, 0.18));
    gr.addColorStop(1, G.rgba(color, 0));
    cv.g.fillStyle = gr;
    cv.g.fillRect(0, 0, 64, 64);
    return (glowCache[color] = cv.c);
  };
  G.drawGlow = function (ctx, x, y, color, r, a) {
    if (a <= 0.004) return;
    ctx.globalAlpha = a > 1 ? 1 : a;
    ctx.drawImage(G.glow(color), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  };

  // ------------------------------------------------------------------ 타일 아틀라스
  const tileCache = [];
  G.tile = function (id, v, f) {
    const def = NG.tiles.defs[id];
    if (!def) return null;
    if (!def.anim) f = 0;
    const row = tileCache[id] || (tileCache[id] = []),
      k = v * 2 + f;
    if (!row[k]) {
      const cv = G.canvas(16, 16);
      def.draw(cv.g, v, f, U.rng(id * 977 + v * 131 + 7));
      row[k] = cv.c;
    }
    return row[k];
  };
  G.resetTiles = function () {
    tileCache.length = 0;
  };

  function speck(g, rnd, cols, n) {
    for (let i = 0; i < n; i++) px(g, cols[Math.floor(rnd() * cols.length)], Math.floor(rnd() * 16), Math.floor(rnd() * 16));
  }
  function waterTile(base, hi, n) {
    return function (g, v, f, rnd) {
      px(g, base, 0, 0, 16, 16);
      for (let i = 0; i < n; i++) {
        const y = 2 + Math.floor(rnd() * 13),
          x = (Math.floor(rnd() * 16) + f * 5) % 16,
          w = 2 + Math.floor(rnd() * 4);
        px(g, hi, x, y, w, 1);
        if (x + w > 16) px(g, hi, 0, y, x + w - 16, 1);
      }
      px(g, G.shade(base, 0.82), (3 + v * 4 + f * 3) % 16, 9, 3, 1);
    };
  }
  const TA = (name, def) => NG.tiles.add(name, def);
  TA('WALL', {
    walk: false,
    draw(g, v, f, rnd) {
      px(g, P.wall, 0, 0, 16, 16);
      px(g, '#151329', 0, 0, 16, 1);
      px(g, P.wallL, 0, 15, 16, 1);
      if (v === 3) {
        px(g, '#24224a', 6, 0, 2, 15);
        px(g, '#2f2c5c', 6, 4, 2, 1);
        px(g, '#2f2c5c', 6, 10, 2, 1);
      } else {
        const wc = ['#25234c', '#2d2a5c', '#211f44'];
        px(g, wc[v], 2, 4, 4, 7);
        px(g, wc[(v + 1) % 3], 10, 4, 4, 7);
        px(g, '#38356e', 2, 4, 4, 1);
        px(g, '#38356e', 10, 4, 4, 1);
        px(g, '#16142a', 4, 4, 1, 7);
        px(g, '#16142a', 12, 4, 1, 7);
      }
    }
  });
  TA('STREET', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, P.asphalt, 0, 0, 16, 16);
      speck(g, rnd, [P.asphaltD, P.asphaltD, P.asphaltL], 7);
      if (v === 3) {
        px(g, '#333e68', 3, 8, 10, 3);
        px(g, '#333e68', 5, 7, 6, 5);
        px(g, '#5767a0', 5, 8, 4, 1);
        px(g, '#42507f', 9, 10, 2, 1);
      }
      if (v === 2) px(g, P.asphaltD, 3, 11, 7, 1);
    }
  });
  TA('ROAD', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, P.road, 0, 0, 16, 16);
      speck(g, rnd, ['#2e2d46', '#3e3d5c'], 6);
      if (v === 3) px(g, '#2e2d46', 2, 5, 9, 1);
    }
  });
  TA('LANE', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, P.road, 0, 0, 16, 16);
      speck(g, rnd, ['#2e2d46', '#3e3d5c'], 5);
      px(g, '#7d7aa6', 2, 7, 9, 2);
      px(g, '#9a97c4', 2, 7, 9, 1);
    }
  });
  TA('PLAZA', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, P.plaza, 0, 0, 16, 16);
      px(g, P.plazaL, 0, 0, 16, 1);
      px(g, P.plazaL, 0, 0, 1, 16);
      px(g, P.plazaL, 8, 0, 1, 16);
      px(g, P.plazaL, 0, 8, 16, 1);
      px(g, '#43416a', 1, 15, 15, 1);
      px(g, '#43416a', 15, 1, 1, 15);
      if (v === 1) px(g, '#5f5d88', 3, 3, 2, 2);
      if (v === 2) px(g, '#454368', 11, 11, 2, 2);
    }
  });
  TA('MOSS', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, P.moss, 0, 0, 16, 16);
      speck(g, rnd, [P.mossL, P.mossD, P.mossD], 12);
      for (let i = 0; i < 3; i++) {
        const x = Math.floor(rnd() * 14),
          y = 2 + Math.floor(rnd() * 12);
        px(g, P.mossL, x, y, 1, 2);
        px(g, P.mossL, x + 1, y + 1, 1, 1);
      }
      if (v === 2) {
        px(g, P.cyan, 5, 6);
        px(g, '#c8fff5', 5, 5);
      }
      if (v === 3) {
        px(g, P.pink, 11, 10);
        px(g, '#ffd0e6', 11, 9);
      }
    }
  });
  TA('BANK', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, P.bank, 0, 0, 16, 16);
      px(g, P.bankL, 0, 0, 16, 2);
      px(g, P.bankD, 0, 7, 16, 1);
      px(g, P.bankD, (v % 2) * 5 + 3, 2, 1, 5);
      px(g, P.bankD, (v % 2) * 3 + 10, 8, 1, 5);
      px(g, '#3a3856', 0, 13, 16, 1);
      px(g, '#2b2946', 0, 14, 16, 2);
    }
  });
  TA('WATER', { walk: false, water: true, loc: 'canal', anim: true, draw: waterTile(P.water, P.waterL, 4) });
  TA('HARBOR', { walk: false, water: true, loc: 'harbor', anim: true, draw: waterTile(P.harbor, '#3470a8', 3) });
  TA('DEEP', { walk: false, water: true, loc: 'deep', anim: true, draw: waterTile(P.deep, P.deepL, 2) });
  function bridge(side) {
    return function (g, v, f, rnd) {
      px(g, P.bridge, 0, 0, 16, 16);
      for (let y = 3; y < 16; y += 4) px(g, P.bridgeD, 0, y, 16, 1);
      px(g, '#7d6a8c', 0, 0, 16, 1);
      const x = side ? 13 : 0;
      px(g, '#3c2f48', x, 0, 3, 16);
      px(g, '#8a78a0', side ? 13 : 2, 0, 1, 16);
      if (v % 2 === 0) px(g, P.cyan, x + 1, 7, 1, 2);
    };
  }
  TA('BRIDGE_L', { walk: true, draw: bridge(0) });
  TA('BRIDGE_R', { walk: true, draw: bridge(1) });
  TA('PLANK', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, P.plank, 0, 0, 16, 16);
      px(g, P.plankD, 0, 5, 16, 1);
      px(g, P.plankD, 0, 10, 16, 1);
      px(g, P.plankD, 0, 15, 16, 1);
      px(g, P.plankL, 0, 0, 16, 1);
      px(g, P.plankL, 0, 6, 16, 1);
      px(g, P.plankL, 0, 11, 16, 1);
      px(g, P.plankD, 3 + v * 3, 0, 1, 5);
      px(g, P.plankD, 12 - v * 2, 6, 1, 4);
      px(g, P.plankD, 6 + v, 11, 1, 4);
      px(g, '#3f3428', 1, 2);
      px(g, '#3f3428', 14, 8);
    }
  });
  TA('GRAVEL', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, P.gravel, 0, 0, 16, 16);
      speck(g, rnd, ['#4a4662', '#4a4662', '#625e7e'], 10);
      for (let i = 0; i < 4; i++) {
        const x = Math.floor(rnd() * 14),
          y = Math.floor(rnd() * 14);
        px(g, P.gravelL, x, y, 2, 1);
        px(g, '#45415c', x, y + 1, 2, 1);
      }
    }
  });
  TA('YARD', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, P.yard, 0, 0, 16, 16);
      speck(g, rnd, ['#403a4a', '#403a4a', '#5a5366', '#7a4a34'], 11);
      if (v === 1) {
        px(g, P.rust, 4, 9, 3, 1);
        px(g, '#8a4a2a', 5, 10, 2, 1);
      }
      if (v === 2) {
        px(g, P.metalD, 10, 4, 2, 2);
        px(g, P.metal, 10, 4, 1, 1);
      }
    }
  });
  TA('FENCE', {
    walk: false,
    draw(g, v, f, rnd) {
      px(g, '#2b2946', 0, 0, 16, 16);
      px(g, '#454261', 0, 0, 16, 3);
      px(g, '#5d5a7a', 0, 0, 16, 1);
      px(g, '#1f1d38', 0, 12, 16, 4);
      px(g, P.metalD, 0, 5, 16, 1);
      px(g, P.metalD, 0, 8, 16, 1);
      px(g, P.metal, 3, 3, 1, 8);
      px(g, P.metal, 11, 3, 1, 8);
    }
  });
  TA('SOIL', {
    walk: true,
    soil: true,
    draw(g, v, f, rnd) {
      px(g, '#18252c', 0, 0, 16, 16);
      px(g, P.cyan, 1, 1, 14, 14);
      px(g, '#22343c', 2, 2, 12, 12);
      px(g, '#2c2420', 3, 3, 10, 10);
      for (let i = 0; i < 7; i++) px(g, i % 2 ? '#3a302a' : '#241d1a', 4 + Math.floor(rnd() * 8), 4 + Math.floor(rnd() * 8));
    }
  });
  TA('ROOF', {
    walk: true,
    build: true,
    draw(g, v, f, rnd) {
      px(g, P.roof, 0, 0, 16, 16);
      px(g, P.roofD, 0, 15, 16, 1);
      px(g, P.roofD, 15, 0, 1, 16);
      px(g, P.roofL, 0, 0, 16, 1);
      px(g, P.roofL, 0, 0, 1, 16);
      speck(g, rnd, [P.roofD, P.roofL], 4);
      if (v === 3) px(g, '#33474d', 5, 6, 5, 4);
    }
  });
  TA('LOCK', {
    walk: false,
    draw(g, v, f, rnd) {
      px(g, '#222a31', 0, 0, 16, 16);
      for (let i = -16; i < 16; i += 8)
        for (let k = 0; k < 16; k++) {
          const x = i + k;
          if (x >= 0 && x < 16) px(g, '#283139', x, k, 2, 1);
        }
      px(g, '#1c2329', 0, 15, 16, 1);
      px(g, '#1c2329', 15, 0, 1, 16);
      if (v === 3) {
        px(g, '#c2552a', 5, 12, 6, 2);
        px(g, '#ff8a3a', 6, 6, 4, 6);
        px(g, '#ff8a3a', 7, 4, 2, 2);
        px(g, '#f4f0ff', 6, 8, 4, 1);
      }
      if (v === 1 && rnd() < 0.4) {
        px(g, '#3a3f4c', 4, 5, 7, 6);
        px(g, '#4a505e', 4, 5, 7, 1);
        px(g, '#2c3038', 7, 5, 1, 6);
      }
    }
  });
  TA('PARAPET', {
    walk: false,
    draw(g, v, f, rnd) {
      px(g, '#2c3d42', 0, 0, 16, 16);
      px(g, '#6b848c', 0, 0, 16, 2);
      px(g, '#4b6068', 0, 2, 16, 3);
      px(g, '#1e2b30', 0, 13, 16, 3);
      px(g, '#22323a', 7, 5, 1, 8);
      if (v === 0) px(g, P.cyan, 3, 8, 2, 1);
      if (v === 2) px(g, P.pink, 11, 8, 2, 1);
    }
  });
  function sky(low) {
    return function (g, v, f, rnd) {
      px(g, low ? '#1d2140' : '#191c38', 0, 0, 16, 16);
      if (!low) {
        for (let i = 0; i < 2; i++) px(g, '#5a6090', Math.floor(rnd() * 16), Math.floor(rnd() * 8));
      }
      const hs = low ? [14, 10, 16, 12] : [5, 0, 8, 3];
      const h1 = hs[v],
        h2 = hs[(v + 1) % 4];
      if (h1 > 0) {
        px(g, '#12122a', 0, 16 - h1, 9, h1);
        for (let y = 16 - h1 + 2; y < 15; y += 3) for (let x = 1; x < 8; x += 2) if (rnd() < 0.45) px(g, rnd() < 0.3 ? '#6a5a3a' : '#2a2a55', x, y);
      }
      if (h2 > 0) {
        px(g, '#0e0e22', 9, 16 - h2, 7, h2);
        for (let y = 16 - h2 + 2; y < 15; y += 3) for (let x = 10; x < 15; x += 2) if (rnd() < 0.4) px(g, rnd() < 0.3 ? '#3a6a6a' : '#26264e', x, y);
      }
    };
  }
  TA('SKY', { walk: false, draw: sky(false) });
  TA('SKYB', { walk: false, draw: sky(true) });
  TA('VOID', {
    walk: false,
    draw(g) {
      px(g, P.ink, 0, 0, 16, 16);
    }
  });
  TA('SHORE', {
    walk: true,
    anim: true,
    draw(g, v, f, rnd) {
      // 물과 맞닿은 자갈 (윗변이 젖어 있음)
      px(g, P.gravel, 0, 0, 16, 16);
      speck(g, rnd, ['#4a4662', '#4a4662', '#625e7e'], 8);
      for (let i = 0; i < 3; i++) {
        const x = Math.floor(rnd() * 14),
          y = 6 + Math.floor(rnd() * 8);
        px(g, P.gravelL, x, y, 2, 1);
        px(g, '#45415c', x, y + 1, 2, 1);
      }
      px(g, '#3f4468', 0, 0, 16, 4);
      px(g, '#343a60', 0, 0, 16, 2);
      px(g, '#4a5078', 0, 4, 16, 1);
      px(g, '#9fc8e8', (2 + v * 3 + f * 2) % 13, 1, 3, 1);
      px(g, '#7fb0d8', (9 + v * 2 + f * 3) % 14, 0, 2, 1);
    }
  });

  // ------------------------------------------------------------------ 캐릭터 시트 (16x22 칸, 열=프레임 0..2, 행=방향 0아래 1왼 2오른 3위)
  const CW = 16,
    CH = 22;
  G.CH_W = CW;
  G.CH_H = CH;
  const ink = '#1a1a2e';
  function legs(g, v, f, col) {
    if (v === 1) {
      const a = f === 1 ? -1 : f === 2 ? 1 : 0;
      px(g, col, 6 + a, 19, 2, f === 1 ? 2 : 3);
      px(g, col, 8 - a, 19, 2, f === 2 ? 2 : 3);
    } else {
      px(g, col, 5, 19, 2, f === 1 ? 2 : 3);
      px(g, col, 9, 19, 2, f === 2 ? 2 : 3);
    }
  }
  function torso(p, v, body, body2, hand) {
    if (v === 1) {
      p(body, 5, 12, 6, 7);
      p(body2, 5, 18, 6, 1);
      p(body2, 7, 13, 2, 4);
      p(hand, 7, 17, 2, 1);
    } else {
      p(body, 4, 12, 8, 7);
      p(body2, 4, 18, 8, 1);
      p(body2, 3, 13, 1, 4);
      p(body2, 12, 13, 1, 4);
      p(hand, 3, 17, 1, 1);
      p(hand, 12, 17, 1, 1);
    }
  }
  function head(p, v, fur) {
    if (v === 1) {
      p(fur, 3, 5, 9, 6);
      p(fur, 4, 4, 7, 1);
      p(fur, 4, 11, 7, 1);
    } else {
      p(fur, 3, 5, 10, 6);
      p(fur, 4, 4, 8, 1);
      p(fur, 4, 11, 8, 1);
    }
  }
  const mk = (g, f) => (c, x, y, w, h) => px(g, c, x, y + (f ? -1 : 0), w, h);

  const HOODS = [
    ['#39e6d0', '#22a898'],
    ['#ff4fa3', '#c2337a'],
    ['#ffe56b', '#c9ae3a']
  ];
  function drawPlayer(hood) {
    const H = HOODS[hood][0],
      H2 = HOODS[hood][1];
    return function (g, v, f) {
      const p = mk(g, f);
      legs(g, v, f, '#23233a');
      torso(p, v, '#3b4370', '#2b3156', P.cream);
      head(p, v, H);
      if (v === 0) {
        p(H2, 4, 4, 8, 1);
        p(P.cream, 5, 6, 6, 5);
        p(ink, 6, 8, 1, 2);
        p(ink, 9, 8, 1, 2);
        p('#f7a8a8', 5, 10, 1, 1);
        p('#f7a8a8', 10, 10, 1, 1);
        p(H, 5, 12, 6, 1);
        p(H2, 8, 13, 1, 5);
      } else if (v === 3) {
        p(H2, 4, 4, 8, 1);
        p(H2, 7, 6, 2, 4);
        p('#2a2a45', 5, 13, 6, 5);
        p('#3a3a5c', 5, 13, 6, 1);
        p(P.pink, 7, 15, 2, 1);
      } else {
        p(H2, 4, 4, 7, 1);
        p(P.cream, 3, 7, 3, 4);
        p(ink, 4, 8, 1, 2);
        p(H, 6, 12, 4, 1);
        p('#2a2a45', 10, 13, 2, 5);
        p(P.pink, 11, 14, 1, 1);
      }
    };
  }
  const CHARS = {
    player0: drawPlayer(0),
    player1: drawPlayer(1),
    player2: drawPlayer(2),
    bori(g, v, f) {
      const fur = '#e8a45a',
        fur2 = '#fff0d8',
        p = mk(g, f);
      legs(g, v, f, '#c98a44');
      if (v === 3) {
        p(fur2, 7, 14, 3, 4);
      }
      torso(p, v, '#3b6fd6', '#2c54a8', fur);
      head(p, v, fur);
      if (v === 0) {
        p(fur, 3, 2, 2, 3);
        p(fur, 11, 2, 2, 3);
        p('#b5653a', 4, 3, 1, 1);
        p('#b5653a', 11, 3, 1, 1);
        p(fur2, 3, 8, 3, 3);
        p(fur2, 10, 8, 3, 3);
        p(fur2, 6, 9, 4, 3);
        p(ink, 5, 7, 1, 2);
        p(P.cyan, 10, 7, 1, 2);
        p(ink, 7, 9, 2, 1);
        p(fur2, 5, 6, 1, 1);
        p(fur2, 10, 6, 1, 1);
        p('#ff5a5a', 4, 12, 8, 1);
        p(P.yellow, 7, 13, 2, 2);
      } else if (v === 3) {
        p(fur, 3, 2, 2, 3);
        p(fur, 11, 2, 2, 3);
        p('#ff5a5a', 4, 12, 8, 1);
        p(fur2, 7, 15, 3, 3);
        p(fur, 8, 16, 1, 1);
      } else {
        p(fur, 6, 2, 2, 3);
        p(fur2, 2, 8, 3, 3);
        p(ink, 2, 8, 1, 1);
        p(ink, 5, 7, 1, 2);
        p(fur2, 4, 10, 3, 1);
        p('#ff5a5a', 5, 12, 6, 1);
        p(fur2, 11, 14, 2, 2);
        p(fur, 12, 13, 2, 2);
        p(fur2, 13, 13, 1, 1);
      }
    },
    miyu(g, v, f) {
      const fur = '#6b6490',
        fur2 = '#8f87b8',
        p = mk(g, f);
      legs(g, v, f, '#4d4770');
      if (v === 3) {
        p(fur, 11, 15, 1, 4);
        p(fur, 12, 13, 1, 3);
        p(fur2, 12, 12, 1, 1);
      }
      torso(p, v, '#2b2b45', '#1f1f35', fur);
      head(p, v, fur);
      if (v !== 1) {
        p(fur, 3, 1, 1, 1);
        p(fur, 3, 2, 2, 1);
        p(fur, 3, 3, 3, 1);
        p(fur, 12, 1, 1, 1);
        p(fur, 11, 2, 2, 1);
        p(fur, 10, 3, 3, 1);
      }
      if (v === 0) {
        p(P.pink, 4, 3, 1, 1);
        p(P.pink, 11, 3, 1, 1);
        p(ink, 3, 7, 10, 2);
        p(P.pink, 4, 7, 8, 1);
        p(fur2, 7, 10, 2, 1);
        p('#3a3a5c', 5, 15, 6, 2);
        p(P.pink, 7, 15, 2, 1);
      } else if (v === 1) {
        p(fur, 6, 1, 1, 1);
        p(fur, 6, 2, 2, 1);
        p(fur, 5, 3, 4, 1);
        p(ink, 3, 7, 6, 2);
        p(P.pink, 3, 7, 5, 1);
        p(fur, 11, 16, 2, 1);
        p(fur, 12, 13, 1, 3);
        p(fur, 13, 11, 1, 3);
        p(fur2, 13, 10, 1, 1);
      }
    },
    halmae(g, v, f) {
      const skin = '#8fcf8a',
        skin2 = '#6fae6e',
        shell = '#5a7a4a',
        shellL = '#7f9f5c',
        belly = '#f0e0a0',
        hat = '#e6d28a',
        gold = '#ffd84a',
        p = mk(g, f);
      legs(g, v, f, skin2);
      if (v === 0) {
        p(shell, 2, 11, 12, 8);
        p(shellL, 2, 11, 12, 1);
        p(belly, 5, 12, 6, 7);
        p(skin, 3, 13, 2, 3);
        p(skin, 11, 13, 2, 3);
        p(skin, 4, 5, 8, 6);
        p(skin, 5, 11, 6, 1);
        p('#e6eeff', 5, 7, 3, 3);
        p('#e6eeff', 8, 7, 3, 3);
        p(ink, 6, 8, 1, 1);
        p(ink, 9, 8, 1, 1);
        p(skin2, 7, 10, 2, 1);
      } else if (v === 3) {
        p(skin, 4, 5, 8, 6);
        p(shell, 2, 11, 12, 8);
        p(shellL, 3, 12, 10, 6);
        p(shell, 7, 12, 2, 6);
        p(shell, 3, 14, 10, 1);
        p(shell, 3, 16, 10, 1);
        p(gold, 6, 13, 4, 3);
        p('#b58a1a', 7, 14, 2, 1);
      } else {
        p(belly, 5, 13, 3, 6);
        p(skin, 5, 14, 2, 3);
        p(shell, 7, 10, 7, 9);
        p(shellL, 9, 11, 4, 6);
        p(shell, 10, 11, 1, 6);
        p(gold, 14, 13, 1, 3);
        p(gold, 15, 12, 1, 5);
        p(skin, 3, 5, 7, 6);
        p(skin, 4, 11, 5, 1);
        p('#e6eeff', 3, 7, 3, 3);
        p(ink, 4, 8, 1, 1);
      }
      if (v === 1) {
        p(hat, 1, 4, 11, 1);
        p(hat, 4, 2, 5, 2);
        p('#ff8a8a', 4, 3, 5, 1);
      } else {
        p(hat, 2, 4, 12, 1);
        p(hat, 5, 2, 6, 2);
        p('#ff8a8a', 5, 3, 6, 1);
      }
    },
    jijik(g, v, f) {
      const m = '#c8d0e0',
        m2 = '#8a8fa8',
        scr = '#1c2440',
        body = '#2a9d8f',
        body2 = '#1f7a6f',
        p = mk(g, f);
      legs(g, v, f, m2);
      if (v === 1) {
        p(body, 6, 14, 5, 5);
        p(body2, 6, 18, 5, 1);
        p(m2, 8, 15, 1, 3);
        p(m, 3, 6, 9, 8);
        p(m2, 3, 13, 9, 1);
        p(scr, 3, 8, 5, 4);
        p(P.cyan, 4, 9, 2, 2);
        p(m2, 9, 9, 2, 2);
        p(m2, 7, 3, 1, 3);
        p(P.pink, 7, 2, 1, 1);
      } else {
        p(body, 5, 14, 6, 5);
        p(body2, 5, 18, 6, 1);
        p(m2, 4, 15, 1, 3);
        p(m2, 11, 15, 1, 3);
        p(m, 3, 6, 10, 8);
        p(m2, 3, 13, 10, 1);
        p(m2, 2, 9, 1, 2);
        p(m2, 13, 9, 1, 2);
        p(m2, 8, 3, 1, 3);
        p(P.pink, 8, 2, 1, 1);
        if (v === 0) {
          p(scr, 4, 8, 8, 4);
          p(P.cyan, 5, 9, 2, 2);
          p(P.cyan, 9, 9, 2, 2);
          p(P.yellow, 7, 15, 2, 1);
        } else {
          p(m2, 5, 8, 6, 4);
          p(scr, 6, 9, 4, 1);
          p(scr, 6, 11, 4, 1);
          p(body2, 6, 15, 4, 2);
        }
      }
    },
    nut(g, v, f) {
      const fur = '#9a98a8',
        fur2 = '#dcdae6',
        mask = '#3a3848',
        p = mk(g, f);
      legs(g, v, f, '#6e6c7c');
      if (v === 3) {
        p(fur, 6, 15, 4, 6);
      }
      torso(p, v, '#8a5a3a', '#6a4428', fur);
      head(p, v, fur);
      if (v === 0) {
        p(mask, 3, 3, 2, 2);
        p(mask, 11, 3, 2, 2);
        p(mask, 3, 7, 10, 2);
        p('#fff', 5, 7, 1, 1);
        p('#fff', 10, 7, 1, 1);
        p(fur2, 6, 9, 4, 3);
        p(ink, 7, 9, 2, 1);
        p(P.yellow, 5, 5, 2, 1);
        p(P.yellow, 9, 5, 2, 1);
        p(mask, 7, 5, 2, 1);
        p('#6a4428', 9, 15, 2, 2);
        p(fur2, 6, 12, 4, 1);
      } else if (v === 3) {
        p(mask, 3, 3, 2, 2);
        p(mask, 11, 3, 2, 2);
        p(mask, 3, 5, 10, 1);
        p(fur, 6, 15, 4, 5);
        p(mask, 6, 16, 4, 1);
        p(mask, 6, 18, 4, 1);
        p(mask, 7, 20, 2, 1);
      } else {
        p(mask, 7, 3, 2, 2);
        p(mask, 3, 7, 5, 2);
        p('#fff', 4, 7, 1, 1);
        p(fur2, 2, 9, 3, 2);
        p(ink, 2, 9, 1, 1);
        p(P.yellow, 5, 5, 2, 1);
        p(mask, 7, 5, 4, 1);
        p(fur, 11, 12, 3, 7);
        p(mask, 11, 13, 3, 1);
        p(mask, 11, 15, 3, 1);
        p(mask, 11, 17, 3, 1);
      }
    },
    ddalkkak(g, v, f) {
      const red = '#d6453b',
        red2 = '#a8322a',
        glass = '#1c2440',
        m2 = '#8a8fa8',
        p = mk(g, f);
      legs(g, v, f, m2);
      if (v === 1) {
        p(red, 4, 4, 8, 15);
        p(red2, 4, 18, 8, 1);
        p('#e86a5e', 4, 4, 8, 1);
        p(glass, 4, 5, 4, 2);
        p(P.cyan, 4, 6, 2, 1);
        p(red2, 9, 6, 2, 10);
        p(m2, 7, 10, 1, 4);
      } else {
        p(red, 3, 4, 10, 15);
        p(red2, 3, 18, 10, 1);
        p('#e86a5e', 3, 4, 10, 1);
        p(m2, 2, 10, 1, 4);
        p(m2, 13, 10, 1, 4);
        if (v === 0) {
          p(glass, 4, 5, 8, 2);
          p(P.cyan, 5, 6, 2, 1);
          p(P.cyan, 9, 6, 2, 1);
          p(glass, 4, 8, 8, 6);
          p(P.pink, 5, 9, 1, 2);
          p(P.yellow, 7, 9, 1, 2);
          p(P.cyan, 9, 9, 1, 2);
          p(P.green, 5, 12, 1, 2);
          p(P.pink, 7, 12, 1, 2);
          p(P.yellow, 9, 12, 1, 2);
          p('#f4f4ff', 11, 9, 1, 4);
          p(P.yellow, 11, 15, 1, 2);
          p(ink, 5, 16, 5, 2);
        } else {
          p(red2, 5, 7, 6, 1);
          p(red2, 5, 9, 6, 1);
          p(red2, 5, 11, 6, 1);
          p(P.yellow, 9, 14, 2, 2);
          p(ink, 9, 15, 1, 1);
        }
      }
      p(P.yellow, 7, 2, 2, 2);
      p('#fff7c0', 7, 2, 1, 1);
    },
    meokmul(g, v, f) {
      const skin = '#b07ad8',
        skin2 = '#8a5ab8',
        p = mk(g, f),
        a = f === 1 ? 1 : 0,
        b = f === 2 ? 1 : 0;
      px(g, skin2, 3, 19 + a, 2, 2);
      px(g, skin2, 6, 20 - b, 2, 2);
      px(g, skin2, 9, 20 - a, 2, 2);
      px(g, skin2, 12, 19 + b, 2, 2);
      p(skin, 4, 12, 8, 7);
      p('#f4f4ff', 5, 13, 6, 6);
      p('#d8d8ee', 7, 15, 2, 2);
      p(skin, 2, 13, 2, 3);
      p(skin, 12, 13, 2, 3);
      head(p, 0, skin);
      p('#fff', 5, 7, 2, 2);
      p('#fff', 9, 7, 2, 2);
      p(ink, 6, 8, 1, 1);
      p(ink, 9, 8, 1, 1);
      p(skin2, 7, 10, 2, 1);
      p('#c89ae8', 4, 5, 2, 1);
      p('#fff', 4, 1, 8, 2);
      p('#fff', 5, 0, 6, 1);
      p('#fff', 5, 3, 6, 1);
      p('#d8d8ee', 5, 3, 6, 1);
    }
  };
  G.addChar = function (id, drawFn) {
    CHARS[id] = drawFn;
    delete sheets[id];
  }; // drawFn(g, view(0 앞,1 왼,3 뒤), frame(0..2))
  const sheets = {};
  G.charSheet = function (id) {
    if (sheets[id]) return sheets[id];
    const fn = CHARS[id] || CHARS.player0,
      cv = G.canvas(CW * 3, CH * 4);
    for (let d = 0; d < 4; d++)
      for (let f = 0; f < 3; f++) {
        const g = cv.g;
        g.save();
        if (d === 2) {
          g.translate(f * CW + CW, d * CH);
          g.scale(-1, 1);
        } else g.translate(f * CW, d * CH);
        fn(g, d === 2 ? 1 : d, f);
        g.restore();
      }
    return (sheets[id] = cv.c);
  };
  // (x, y) = 발 중심(스프라이트 아래 가운데)
  G.drawChar = function (ctx, id, x, y, dir, frame) {
    ctx.drawImage(G.charSheet(id), frame * CW, dir * CH, CW, CH, Math.round(x) - 8, Math.round(y) - CH + 1, CW, CH);
  };
  G.shadow = function (ctx, x, y, w) {
    ctx.fillStyle = 'rgba(8,8,20,0.32)';
    w = w || 8;
    ctx.fillRect(Math.round(x) - w / 2, Math.round(y) - 1, w, 2);
    ctx.fillRect(Math.round(x) - w / 2 + 1, Math.round(y) - 2, w - 2, 4);
  };

  // ------------------------------------------------------------------ 버그 스프라이트 (x, y = 몸 중심)
  G.drawBug = function (ctx, id, x, y, t, face) {
    x = Math.round(x);
    y = Math.round(y);
    const f = Math.floor(t * 10) % 2,
      p = (c, dx, dy, w, h) => px(ctx, c, x + (face < 0 ? -dx - (w || 1) + 1 : dx), y + dy, w, h);
    switch (id) {
      case 'b_ant':
        p('#2a1a14', -2, 0, 2, 2);
        p('#2a1a14', 0, 0, 1, 1);
        p('#2a1a14', 1, -1, 2, 2);
        p('#ffb347', 1, -3, 2, 2);
        p('#2a1a14', -2 + f, 2, 1, 1);
        p('#2a1a14', 1 - f, 2, 1, 1);
        break;
      case 'b_ladybug':
        p('#e03a3a', -2, -2, 4, 3);
        p('#ff6a6a', -1, -2, 2, 1);
        p('#1a1a2e', 2, -1, 1, 2);
        p('#1a1a2e', -1, -1, 1, 1);
        p('#1a1a2e', 0, 0, 1, 1);
        p('#1a1a2e', -2 + f, 1, 1, 1);
        p('#1a1a2e', 1 - f, 1, 1, 1);
        break;
      case 'b_butterfly': {
        const c = Math.floor(t * 4) % 2 ? '#b48cff' : '#39e6d0',
          c2 = Math.floor(t * 4) % 2 ? '#ff4fa3' : '#b48cff';
        p('#1a1a2e', 0, -2, 1, 4);
        if (f) {
          p(c, -3, -3, 3, 3);
          p(c, 1, -3, 3, 3);
          p(c2, -2, 0, 2, 2);
          p(c2, 1, 0, 2, 2);
        } else {
          p(c, -1, -3, 1, 3);
          p(c, 1, -3, 1, 3);
          p(c2, -1, 0, 1, 2);
          p(c2, 1, 0, 1, 2);
        }
        break;
      }
      case 'b_bee':
        p('#ffe56b', -2, -1, 4, 3);
        p('#1a1a2e', -1, -1, 1, 3);
        p('#1a1a2e', 1, -1, 1, 3);
        p('#1a1a2e', 2, 0, 1, 1);
        p(f ? '#c8d0e0' : '#8a8fa8', f ? -3 : -1, -3, f ? 6 : 2, 1);
        p('#8a8fa8', 0, -2, 1, 1);
        break;
      case 'b_snail':
        p('#f4e3c8', -3, 1, 6, 1);
        p('#f4e3c8', 3, -1, 1, 2);
        p('#8a8fa8', -2, -3, 4, 4);
        p('#39e6d0', -1, -2, 2, 2);
        p('#5a5f78', 0, -1, 1, 1);
        break;
      case 'b_cricket':
        p('#4fbf5f', -2, -1, 5, 2);
        p('#7dff8a', -1, -1, 2, 1);
        p('#2a6a3a', -3, 1 - f, 1, 2);
        p('#2a6a3a', 2, 1 - f, 1, 2);
        p('#2a6a3a', 3, -3, 1, 2);
        break;
      case 'b_firefly':
        p('#2a2a45', -1, -1, 3, 2);
        p(f ? '#fff7c0' : '#ffe56b', -3, -1, 2, 2);
        p('#8a8fa8', 0, -2 - f, 2, 1);
        break;
      case 'b_beetle':
        p('#c8d0e0', -2, -2, 5, 4);
        p('#ffffff', -1, -2, 2, 1);
        p('#8a8fa8', 0, -2, 1, 4);
        p('#5a5f78', 3, -1, 1, 2);
        p('#5a5f78', -2 + f, 2, 1, 1);
        p('#5a5f78', 2 - f, 2, 1, 1);
        break;
      case 'b_spider':
        p('#7a5ac8', -1, -2, 3, 3);
        p('#b48cff', 0, -1, 1, 1);
        p('#3a2a6a', -3, -2 + f, 2, 1);
        p('#3a2a6a', 2, -2 + f, 2, 1);
        p('#3a2a6a', -3, 1 - f, 2, 1);
        p('#3a2a6a', 2, 1 - f, 2, 1);
        break;
      case 'b_moth': {
        const c = Math.floor(t * 8) % 3 === 0 ? '#fff7c0' : '#ffd84a';
        p('#8a6a1a', 0, -2, 1, 4);
        if (f) {
          p(c, -4, -3, 4, 3);
          p(c, 1, -3, 4, 3);
          p('#ffb347', -3, 0, 3, 2);
          p('#ffb347', 1, 0, 3, 2);
        } else {
          p(c, -2, -3, 2, 4);
          p(c, 1, -3, 2, 4);
        }
        break;
      }
      default:
        p('#ffffff', -1, -1, 3, 3);
    }
  };

  // ------------------------------------------------------------------ 바닥에 놓인 물건 (x, y = 타일 왼쪽 위)
  const ICON = {
    fruit(g, x, y, it) {
      const c = it.color || '#ffa53a';
      px(g, c, x + 5, y + 8, 6, 5);
      px(g, c, x + 6, y + 7, 4, 7);
      px(g, '#fff7c0', x + 6, y + 8, 2, 2);
      px(g, '#3d8a70', x + 8, y + 5, 1, 2);
      px(g, '#7dff8a', x + 9, y + 5, 2, 1);
    },
    p_gear(g, x, y) {
      px(g, '#b5653a', x + 5, y + 7, 6, 6);
      px(g, '#8a4a2a', x + 7, y + 6, 2, 8);
      px(g, '#8a4a2a', x + 4, y + 9, 8, 2);
      px(g, '#3d3c5c', x + 7, y + 9, 2, 2);
    },
    p_screw(g, x, y) {
      px(g, '#c8d0e0', x + 5, y + 6, 4, 2);
      px(g, '#8a8fa8', x + 6, y + 8, 2, 2);
      px(g, '#8a8fa8', x + 7, y + 10, 2, 2);
      px(g, '#5a5f78', x + 9, y + 12, 2, 2);
    },
    p_lens(g, x, y) {
      px(g, '#5a5f78', x + 5, y + 6, 6, 8);
      px(g, '#5a5f78', x + 4, y + 7, 8, 6);
      px(g, '#9fe8ff', x + 5, y + 7, 6, 6);
      px(g, '#ffffff', x + 6, y + 8, 2, 2);
    },
    p_disk(g, x, y) {
      px(g, '#3a4a8a', x + 4, y + 6, 8, 8);
      px(g, '#c8d0e0', x + 6, y + 6, 4, 3);
      px(g, '#f4e3c8', x + 5, y + 10, 6, 3);
      px(g, '#1a1a2e', x + 8, y + 7, 1, 1);
    },
    p_battery(g, x, y) {
      px(g, '#5a5f78', x + 5, y + 6, 5, 8);
      px(g, '#7dff8a', x + 6, y + 10, 3, 3);
      px(g, '#c8d0e0', x + 6, y + 5, 3, 1);
      px(g, '#23233a', x + 6, y + 7, 3, 2);
    },
    p_chip(g, x, y, it, t) {
      const c = G.col(G.rainbow(t * 2));
      px(g, '#23233a', x + 4, y + 7, 8, 6);
      px(g, c, x + 5, y + 8, 6, 4);
      px(g, '#ffffff', x + 6, y + 9, 2, 1);
      px(g, '#ffd84a', x + 5, y + 6, 1, 1);
      px(g, '#ffd84a', x + 8, y + 6, 1, 1);
      px(g, '#ffd84a', x + 10, y + 6, 1, 1);
      px(g, '#ffd84a', x + 5, y + 13, 1, 1);
      px(g, '#ffd84a', x + 8, y + 13, 1, 1);
    },
    sc_scrap(g, x, y) {
      px(g, '#6a6478', x + 4, y + 9, 5, 4);
      px(g, '#8a8498', x + 5, y + 8, 3, 2);
      px(g, '#8a5a3a', x + 8, y + 10, 4, 4);
      px(g, '#4a4458', x + 6, y + 12, 3, 2);
    },
    sc_copper(g, x, y) {
      px(g, '#d98a4a', x + 5, y + 7, 6, 6);
      px(g, '#3d3c5c', x + 7, y + 9, 2, 2);
      px(g, '#ffb878', x + 5, y + 7, 3, 1);
      px(g, '#d98a4a', x + 11, y + 11, 2, 1);
    },
    sc_magnet(g, x, y) {
      px(g, '#e03a3a', x + 4, y + 6, 3, 7);
      px(g, '#e03a3a', x + 9, y + 6, 3, 7);
      px(g, '#e03a3a', x + 4, y + 11, 8, 2);
      px(g, '#f4f4ff', x + 4, y + 6, 3, 2);
      px(g, '#f4f4ff', x + 9, y + 6, 3, 2);
    },
    sc_silver(g, x, y) {
      px(g, '#dfe6f4', x + 5, y + 7, 6, 6);
      px(g, '#aab2c8', x + 7, y + 6, 2, 8);
      px(g, '#aab2c8', x + 4, y + 9, 8, 2);
      px(g, '#3d3c5c', x + 7, y + 9, 2, 2);
      px(g, '#ffffff', x + 5, y + 7, 2, 1);
    },
    sc_gold(g, x, y) {
      px(g, '#ffd84a', x + 4, y + 7, 8, 6);
      px(g, '#b58a1a', x + 5, y + 9, 6, 1);
      px(g, '#b58a1a', x + 7, y + 8, 1, 4);
      px(g, '#fff7c0', x + 4, y + 7, 3, 1);
      px(g, '#7dff8a', x + 10, y + 11, 1, 1);
    },
    sc_star(g, x, y) {
      px(g, '#ffe56b', x + 7, y + 5, 2, 9);
      px(g, '#ffe56b', x + 4, y + 8, 8, 3);
      px(g, '#ffe56b', x + 5, y + 11, 2, 2);
      px(g, '#ffe56b', x + 9, y + 11, 2, 2);
      px(g, '#ffffff', x + 7, y + 8, 2, 2);
    },
    m_cable(g, x, y) {
      px(g, '#b5653a', x + 4, y + 9, 7, 1);
      px(g, '#39e6d0', x + 6, y + 7, 1, 5);
      px(g, '#b5653a', x + 9, y + 8, 1, 4);
      px(g, '#39e6d0', x + 5, y + 11, 6, 1);
    },
    any(g, x, y, it, t) {
      px(g, '#8a5a3a', x + 4, y + 8, 8, 6);
      px(g, '#a8744a', x + 4, y + 8, 8, 2);
      px(g, '#ffe56b', x + 7, y + 8, 2, 6);
      if (Math.floor(t * 3) % 2) px(g, '#ffffff', x + 11, y + 6, 1, 1);
    }
  };
  G.drawPickup = function (ctx, id, x, y, t) {
    const it = NG.item(id),
      fn = ICON[id] || (it.cat === 'fruit' || it.cat === 'crop' ? ICON.fruit : ICON.any);
    ctx.fillStyle = 'rgba(8,8,20,0.28)';
    ctx.fillRect(x + 4, y + 13, 8, 2);
    fn(ctx, x, y, it, t || 0);
  };
  G.addPickupIcon = function (id, fn) {
    ICON[id] = fn;
  }; // fn(ctx, x, y, item, t)
})();
