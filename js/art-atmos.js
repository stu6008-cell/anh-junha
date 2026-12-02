// 반짝골 일기 — art-atmos.js : 고화질(HD) 분위기 담당 — 네온 한글 간판, 외벽·건물 옆면 꾸밈, 젖은 바닥 반사·웅덩이·비, 가로등 빛기둥, 드론·김·전선, 홀로나무·가로등
// 전부 '보이는 것'만 바꾼다 (충돌·위치·저장·글 내용은 그대로). 기본 화질에서는 아무것도 하지 않고 예전 그림이 그대로 나온다. ART_GUIDE.md 의 OVERRIDE STRATEGY 참고
(function () {
  'use strict';
  const NG = window.NG;
  if (!NG || !NG.hd || !NG.render || !NG.props) return;
  const HD = NG.hd,
    G = NG.gfx,
    U = NG.util,
    T = NG.T,
    RN = NG.render,
    PR = NG.props,
    A = PR.art,
    P = HD.PAL;
  const Buf = HD.Buf,
    S = HD.S,
    Gt = HD.Gt,
    R = HD.R,
    Poly = HD.Poly,
    Line = HD.Line,
    Recolor = HD.Recolor,
    mix = HD.mix;
  const AT = (NG.atmos = {});
  const INK = P.INK,
    PK = P.PK,
    CY = P.CY,
    YE = P.YE,
    VI = P.VI,
    MT = P.MT,
    MTL = P.MTL,
    MTD = P.MTD;
  const hex = c => {
    c = G.col(c);
    return /^#[0-9a-f]{6}$/i.test(c) ? c : '#ffa53a';
  };
  const fr = (c, col, x, y, w, h) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }; // 고운 픽셀(0.5) 단위로 직접 찍기
  const lampLit = []; // 이번 프레임에 켜져 있는 가로등 (빛기둥용, 세계 좌표)
  let wet = 0; // 바닥이 젖은 정도 0..1 (비가 오면 천천히 차오르고 그치면 천천히 마름)

  // ================================================================== 홀로나무: 층층이 놓인 각진 홀로그램 판 + 꺾인 와이어 줄기 + 주사선 + 글리치 줄
  const GLITCH = [
    [
      [14, 3],
      [32, -3],
      [43, 2]
    ],
    [
      [18, -4],
      [29, 3],
      [46, -2],
      [11, 2]
    ]
  ];
  function treeSprite(col, phase, gl) {
    return HD.sprite(
      'at:tree:' + (col || '-') + ':' + phase + ':' + gl,
      54,
      72,
      function (b) {
        const pads = [
            { cx: 16, cy: 42, w: 13, h: 5 },
            { cx: 38, cy: 31, w: 13, h: 5 },
            { cx: 24, cy: 16, w: 15, h: 6 }
          ],
          TT = '#7ff5e6',
          M = '#39cdbb',
          D = '#2590a8',
          DD = '#1f7896',
          M2 = '#2fb3bb';
        // 받침 (홀로그램 투사기)
        R(b, 22, 68, 10, 3, MTD);
        R(b, 23, 66, 8, 2, MT);
        R(b, 23, 66, 8, 1, MTL);
        R(b, 29, 67, 2, 1, MTD);
        R(b, 20, 64, 14, 2, CY);
        R(b, 20, 64, 14, 1, P.CYL);
        S(b, 24, 69, PK);
        S(b, 29, 69, YE);
        const wire = (x0, y0, x1, y1) => {
          Line(b, x0, y0, x1, y1, '#1b9a8e');
          Line(b, x0 + 1, y0, x1 + 1, y1, '#157a70');
        };
        wire(26, 63, 26, 50);
        wire(26, 50, 18, 45);
        wire(26, 54, 36, 36);
        wire(30, 44, 26, 22);
        for (let y = 22; y < 64; y += 3) for (let x = 10; x < 44; x++) if (Gt(b, x, y) === '#1b9a8e') S(b, x, y, '#8ff5dd');
        pads.forEach(function (p) {
          const cx = p.cx,
            cy = p.cy,
            w = p.w,
            h = p.h;
          Poly(b, [[cx - w, cy], [cx - w + 5, cy - h], [cx + w - 5, cy - h], [cx + w, cy]], M);
          Poly(b, [[cx - w, cy], [cx + w, cy], [cx + w - 5, cy + h - 1], [cx - w + 5, cy + h - 1]], D);
          Recolor(b, (x, y) => x > cx + 3 && y >= cy - h && y <= cy + h, { [M]: M2, [D]: DD });
          Poly(b, [[cx - w + 5, cy - h], [cx - 2, cy - h], [cx - 6, cy], [cx - w, cy]], TT, [M]);
          Line(b, cx - w + 5, cy - h, cx + w - 5, cy - h, '#d6fff7');
          Line(b, cx - w, cy, cx - w + 5, cy - h, '#b4fbee');
          Line(b, cx + w - 5, cy - h, cx + w, cy, '#8ff5e6');
          Line(b, cx - w, cy, cx + w, cy, '#b4fbee', [M, D, TT, M2, DD]);
          S(b, cx - w + 5, cy - h, '#ffffff');
          S(b, cx + w - 5, cy - h, '#ffffff');
        });
        // 주사선 (phase 에 따라 위로 흐름)
        const lite = {};
        [TT, M, D, DD, M2].forEach(c => (lite[c] = mix(c, '#ffffff', 0.24)));
        Recolor(b, (x, y) => (y + phase) % 3 === 0 && y < 62, lite);
        // 글리치 줄: 한 줄을 옆으로 밀고 분홍·청록 잔상을 붙임
        GLITCH[gl].forEach(function (q) {
          const row = q[0],
            sh = q[1],
            line = [];
          for (let x = 0; x < b.w; x++) line.push(Gt(b, x, row));
          for (let x = 0; x < b.w; x++) {
            const k = x - sh;
            b.a[row * b.w + x] = k >= 0 && k < b.w ? line[k] : null;
          }
          let first = -1,
            last = -1;
          for (let x = 0; x < b.w; x++)
            if (Gt(b, x, row)) {
              if (first < 0) first = x;
              last = x;
            }
          if (first >= 0) {
            S(b, first - 1, row, PK);
            S(b, first - 2, row, PK);
            S(b, last + 1, row, CY);
          }
        });
        // 열매: 판 아래에 매달린 마름모 열매 (색 = 과일 종류). 다 따면 꼭지만 남음
        const fl = col ? mix(col, '#ffffff', 0.62) : null,
          fd = col ? mix(col, '#3a1040', 0.4) : null;
        [
          [11, 51],
          [21, 50],
          [34, 40],
          [43, 39],
          [19, 25]
        ].forEach(function (q) {
          const x = q[0],
            y = q[1];
          S(b, x, y - 4, '#b9ff7c');
          if (!col) return;
          S(b, x, y - 3, '#b9ff7c');
          R(b, x - 1, y - 2, 3, 5, col);
          R(b, x - 2, y - 1, 5, 3, col);
          S(b, x - 1, y - 1, fl);
          S(b, x - 1, y, fl);
          S(b, x + 1, y + 1, fd);
          S(b, x + 2, y, fd);
          S(b, x, y + 2, fd);
        });
      },
      { outline: '#0a2f3a' }
    );
  }
  const TW = [
    [3, 30],
    [50, 20],
    [8, 8],
    [46, 50],
    [36, 6],
    [48, 34],
    [5, 52]
  ];
  HD.override(A, 'tree', function (c, x, y, t, o) {
    let dx = 0;
    if (o && o._sh > t) dx = Math.sin(t * 60) > 0 ? 1 : -1;
    const has = !!(o && o.st && o.st.f),
      col = has ? hex(NG.item(o.fruit).color || '#ffa53a') : null,
      ph = Math.floor(t * 2.4 + x * 0.13) % 3,
      gl = U.hash(Math.floor(t * 8), x | 0, 7) < 0.07 ? 1 : 0;
    G.shadow(c, x + 8, y + 15, 12);
    HD.blitTile(c, treeSprite(col, ph, gl), x + dx, y);
    // 반짝이는 입자 (고운 픽셀 하나씩)
    const ox = x + dx + 8 - 13.5,
      oy = y + 16 - 36;
    for (let i = 0; i < TW.length; i++) {
      const k = Math.sin(t * 2.1 + i * 1.9 + x * 0.3);
      if (k > 0.25) fr(c, k > 0.8 ? '#ffffff' : '#bafff2', ox + TW[i][0] / 2, oy + TW[i][1] / 2 - (k > 0.8 ? 0.5 : 0), 0.5, 0.5);
    }
    // 받침의 투사 빛이 숨쉬듯
    c.globalAlpha = 0.35 + 0.25 * Math.sin(t * 3 + x);
    fr(c, '#eafffb', ox + 10.5, oy + 31.5, 6, 0.5);
    c.globalAlpha = 1;
  });

  // ================================================================== 사이버 가로등: 외팔 등 + 경고 상자 + 작은 안내판 + LED
  function lampSprite(on) {
    return HD.sprite('at:lamp:' + (on ? 1 : 0), 30, 78, function (b) {
      R(b, 9, 74, 10, 2, MTD);
      R(b, 10, 72, 8, 2, MT);
      R(b, 10, 72, 8, 1, MTL);
      R(b, 16, 72, 2, 2, MTD);
      R(b, 13, 12, 1, 60, MTL);
      R(b, 14, 12, 1, 60, MT);
      R(b, 15, 12, 1, 60, MTD);
      R(b, 13, 40, 3, 1, MTD);
      R(b, 13, 58, 3, 1, MTD);
      R(b, 12, 66, 5, 2, MTD);
      R(b, 12, 66, 1, 2, MT);
      // 외팔 + 등갓
      R(b, 13, 10, 15, 2, MT);
      R(b, 13, 10, 15, 1, MTL);
      R(b, 26, 12, 2, 2, MTD);
      R(b, 17, 12, 10, 1, MTD);
      Line(b, 16, 17, 20, 12, MTD);
      R(b, 18, 13, 8, 2, on ? '#fff5d8' : '#3a3858');
      R(b, 18, 13, 1, 2, on ? P.PKL : '#2c2a48');
      R(b, 25, 13, 1, 2, on ? P.PKL : '#2c2a48');
      R(b, 12, 8, 3, 2, MTD);
      S(b, 13, 7, MT);
      // 경고 상자 (빨간 불)
      R(b, 6, 18, 7, 4, MTD);
      R(b, 6, 18, 7, 1, MT);
      S(b, 6, 20, P.RD);
      S(b, 8, 20, '#262c4c');
      R(b, 12, 20, 1, 1, MTD);
      // 안내판
      R(b, 9, 30, 11, 8, '#11132a');
      R(b, 10, 31, 9, 1, on ? YE : P.YED);
      R(b, 10, 33, 6, 1, on ? YE : P.YED);
      R(b, 10, 35, 8, 1, on ? P.YED : '#6a5a2a');
      R(b, 13, 47, 3, 3, on ? PK : P.PKD);
      S(b, 13, 47, on ? P.PKL : PK);
      R(b, 13, 53, 3, 2, on ? CY : P.CYD);
    });
  }
  const lampOn = o => NG.flags.has('lamps') || !!(o && o.weak);
  HD.override(A, 'lamp', function (c, x, y, t, o) {
    const on = lampOn(o),
      lit = on && (!(o && o.weak) || Math.sin(t * 9 + x) > -0.6),
      flip = Math.floor(x / T / 6) % 2 === 1; // 번갈아 가며 팔 방향을 바꿈
    G.shadow(c, x + 8, y + 15, 8);
    HD.blitTile(c, lampSprite(lit), x, y, 0, 0, flip);
    const hx = flip ? x + 4.5 : x + 11.5; // 등갓 가운데
    if (lit) {
      fr(c, '#ffffff', hx - 1.5, y - 16.5, 3, 0.5);
      lampLit.push({ x: hx, y: y - 15.5, gy: y + 15, k: o && o.weak ? 0.6 : 1 });
    }
    if (Math.floor(t * 1.4 + x) % 2) fr(c, '#ff9aa8', flip ? x + 12 : x + 3.5, y - 13, 0.5, 0.5); // 경고등 깜빡
  });

  // ================================================================== 조명 패스 (고화질): 흐리고 어둑한 낮에도 네온이 보이고, 밤에는 네온이 강하게. 반사는 바닥 패스에서 따로 그림
  let dark = null,
    coneCv = null,
    poolCv = null;
  function cone() {
    if (coneCv) return coneCv;
    const cv = G.canvas(64, 80),
      g = cv.g,
      gr = g.createLinearGradient(0, 0, 0, 80);
    gr.addColorStop(0, 'rgba(255,228,190,0.5)');
    gr.addColorStop(0.5, 'rgba(255,225,190,0.2)');
    gr.addColorStop(1, 'rgba(255,225,190,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(27, 0);
    g.lineTo(37, 0);
    g.lineTo(64, 80);
    g.lineTo(0, 80);
    g.closePath();
    g.fill();
    // 빛기둥 속 먼지 줄 (도트 느낌)
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = 'rgba(0,0,0,0.25)';
    for (let y = 1; y < 80; y += 2) g.fillRect(0, y, 64, 1);
    return (coneCv = cv.c);
  }
  function pool() {
    if (poolCv) return poolCv;
    const cv = G.canvas(96, 32),
      g = cv.g;
    g.save();
    g.scale(1, 32 / 96);
    const gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    gr.addColorStop(0, 'rgba(255,226,180,0.55)');
    gr.addColorStop(0.6, 'rgba(255,214,160,0.2)');
    gr.addColorStop(1, 'rgba(255,214,160,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 96, 96);
    g.restore();
    return (poolCv = cv.c);
  }
  const legacyLighting = RN.pass.lighting;
  function lighting(z, amb) {
    const fixed = z.def.ambient && z.def.ambient.light;
    if (!HD.on || fixed) {
      lampLit.length = 0;
      return legacyLighting(z, amb);
    }
    const ctx = RN.ctx,
      Q = RN.Q,
      view = RN.view(),
      nf = amb.nf,
      day = 1 - nf;
    RN.collectLights(z);
    const L = RN.lights();
    // 흐린 날의 남보라 장막: 낮에도 살짝 어둑하게 (밤의 어둡기는 그대로)
    const alpha = Math.min(0.68, amb.alpha + 0.12 * day),
      color = G.mix(amb.color, '#1a1446', 0.2 + 0.4 * day);
    if (!dark || dark.c.width !== RN.vw * Q || dark.c.height !== RN.vh * Q) {
      dark = G.canvas(RN.vw * Q, RN.vh * Q);
      dark.g.imageSmoothingEnabled = false;
    }
    const g = dark.g,
      hk = 0.35 + 0.65 * nf; // 낮에도 빛 주변은 조금 걷힘
    g.setTransform(Q, 0, 0, Q, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, RN.vw, RN.vh);
    g.fillStyle = G.rgba(color, alpha);
    g.fillRect(0, 0, RN.vw, RN.vh);
    g.globalCompositeOperation = 'destination-out';
    const wh = G.glowHD('#ffffff');
    for (let i = 0; i < L.length; i++) {
      const l = L[i],
        r = l.r * 1.25;
      g.globalAlpha = Math.min(1, l.a * 0.8 * hk);
      g.drawImage(wh, l.x - r, l.y - r, r * 2, r * 2);
    }
    for (let i = 0; i < lampLit.length; i++) {
      const p = lampLit[i];
      g.globalAlpha = 0.5 * hk * p.k;
      g.drawImage(pool(), p.x - view.x - 24, p.gy - view.y - 9, 48, 16);
    }
    if (AT.darkPass) AT.darkPass(g, z, view, hk, wh); // 젖은 바닥의 반사 자리는 어둠을 조금 걷어 냄
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    ctx.drawImage(dark.c, 0, 0, RN.vw, RN.vh);

    ctx.globalCompositeOperation = 'lighter';
    const k = 0.2 + 0.45 * nf;
    for (let i = 0; i < L.length; i++) G.drawGlow(ctx, L[i].x, L[i].y, L[i].c, L[i].r, L[i].a * k);
    // 가로등 빛기둥 + 바닥의 빛 웅덩이
    const ck = 0.3 + 0.7 * nf;
    for (let i = 0; i < lampLit.length; i++) {
      const p = lampLit[i],
        sx = p.x - view.x,
        sy = p.y - view.y,
        h = p.gy - p.y + 2;
      ctx.globalAlpha = 0.5 * ck * p.k;
      ctx.drawImage(cone(), sx - 15, sy, 30, h);
      ctx.globalAlpha = 0.32 * ck * p.k;
      ctx.drawImage(pool(), sx - 20, p.gy - view.y - 6, 40, 13);
    }
    ctx.globalAlpha = 1;
    lampLit.length = 0;
    if (AT.glowPass) AT.glowPass(ctx, z, view, nf); // 간판 번짐 등 (아래에서 정의)
    // 밤 물결에 비친 네온 (render.js 와 같은 규칙)
    if (nf > 0.2) {
      const x0 = Math.floor(view.x / T),
        x1 = Math.floor((view.x + view.w) / T),
        y0 = Math.floor(view.y / T),
        y1 = Math.floor((view.y + view.h) / T);
      for (let ty = y0; ty <= y1; ty++)
        for (let tx = x0; tx <= x1; tx++) {
          if (tx < 0 || ty < 0 || tx >= z.w || ty >= z.h) continue;
          const td = NG.tiles.defs[z.tiles[ty * z.w + tx]];
          if (!td.water) continue;
          const h = U.hash(tx, ty, 5);
          if (h > 0.17) continue;
          ctx.globalAlpha = nf * (0.25 + 0.2 * Math.sin(RN.t * 2 + tx));
          fr(ctx, h < 0.085 ? PK : CY, tx * T - view.x + 2 + Math.floor((RN.t * 6 + tx * 5) % 8), ty * T - view.y + 4 + Math.floor(h * 60), 5, 0.5);
        }
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  RN.pass.lighting = lighting;

  // ================================================================== 네온 한글 간판 (굵은 글씨를 작게 그려 도트로 끊은 것 + 테두리 + 번짐)
  const NAMED = { pink: PK, cyan: CY, yellow: YE, violet: VI, green: P.GR, amber: P.OR, warm: P.WARM, red: P.RD };
  const ncol = c => NAMED[c] || hex(c);
  // o = { text, px, col, vertical, parts, pad, minW, minH }  (크기는 고운 픽셀) → 켜진/꺼진 캔버스
  function signCv(o, lit) {
    const px = o.px || 12,
      parts = o.vertical ? o.parts || o.text.split('').filter(ch => ch !== ' ') : [o.text],
      ts = parts.map(p => HD.pixText(p, px)),
      pad = o.pad == null ? 2 : o.pad;
    let w, h;
    if (o.vertical) {
      w = Math.max.apply(null, ts.map(t => t.w)) + pad * 2 + 2;
      h = ts.reduce((a, t) => a + t.h + 2, 0) - 2 + pad * 2 + 2;
    } else {
      w = ts[0].w + pad * 2 + 4;
      h = ts[0].h + pad * 2 + 2;
    }
    w = Math.max(w, o.minW || 0);
    h = Math.max(h, o.minH || 0);
    const key = 'at:sign:' + parts.join('/') + '|' + px + '|' + o.col + '|' + (o.vertical ? 1 : 0) + '|' + w + 'x' + h + '|' + (lit ? 1 : 0);
    return HD.sprite(
      key,
      w + 2,
      h + 2,
      function (b) {
        const col = lit ? o.col : mix(o.col, '#1c1a33', 0.76),
          bg = lit ? mix(P.SIGNBG, o.col, 0.1) : P.SIGNBG,
          hi = mix(col, '#ffffff', 0.5),
          edge = '#04030a';
        R(b, 0, 0, w + 2, h + 2, edge);
        R(b, 1, 1, w, h, bg);
        R(b, 1, 1, w, 1, col);
        R(b, 1, h, w, 1, col);
        R(b, 1, 1, 1, h, col);
        R(b, w, 1, 1, h, col);
        if (lit) R(b, 2, 1, Math.max(1, (w >> 1) - 2), 1, hi);
        S(b, 1, 1, edge);
        S(b, w, 1, edge);
        S(b, 1, h, edge);
        S(b, w, h, edge);
        if (o.vertical) {
          let yy = 1 + Math.floor((h - (ts.reduce((a, t) => a + t.h + 2, 0) - 2)) / 2);
          ts.forEach(function (t, i) {
            HD.text(b, parts[i], 1 + Math.floor((w - t.w) / 2), yy, col, px, lit);
            yy += t.h + 2;
          });
        } else HD.text(b, parts[0], 1 + Math.floor((w - ts[0].w) / 2), 1 + Math.floor((h - ts[0].h) / 2), col, px, lit);
        if (lit) {
          // 글씨·테두리 둘레의 판을 살짝 물들여 번진 느낌
          const tint = mix(bg, o.col, 0.26),
            add = [];
          for (let y = 2; y < h; y++)
            for (let x = 2; x < w; x++) {
              if (Gt(b, x, y) !== bg) continue;
              const n = [Gt(b, x - 1, y), Gt(b, x + 1, y), Gt(b, x, y - 1), Gt(b, x, y + 1)];
              if (n.some(c => c === col || c === hi)) add.push([x, y]);
            }
          add.forEach(q => S(b, q[0], q[1], tint));
        }
      },
      { outline: false }
    );
  }
  // 간판 하나: { x, y, w, h (아트 px), col, cvOn, cvOff, on(), fk(0 없음 | 1 가끔 | 2 지직), seed, gy(반사가 시작되는 바닥 y), rl(반사 길이) }
  function mkSign(o) {
    const on = signCv(o, true),
      s = {
        cvOn: on,
        cvOff: signCv(o, false),
        w: on.width / 2,
        h: on.height / 2,
        col: o.col,
        on: o.on || null,
        fk: o.fk || 0,
        seed: o.seed || 0,
        gy: o.gy,
        rl: o.rl || 0,
        refl: o.refl !== false,
        halo: o.halo == null ? 1 : o.halo
      };
    s.x = HD.snap(o.x != null ? o.x : o.cx - s.w / 2);
    s.y = HD.snap(o.y != null ? o.y : o.cy - s.h / 2);
    return s;
  }
  // 지금 밝기: 0 꺼짐, 1 켜짐, 그 사이 = 깜빡이는 중
  function signLv(s, t) {
    if (s.on && !s.on()) return 0;
    if (s.fk === 2) return U.hash(Math.floor(t * 11), s.seed | 0, 3) < 0.06 ? 0.3 : 1;
    if (s.fk === 1) {
      const tt = (t + s.seed * 1.37) % (7 + (s.seed % 5));
      return tt < 0.07 || (tt > 0.16 && tt < 0.22) ? 0.3 : 1;
    }
    return 1;
  }
  function drawSign(c, s, t) {
    HD.blit(c, signLv(s, t) >= 0.6 ? s.cvOn : s.cvOff, s.x, s.y);
  }

  // ------------------------------------------------------------------ 구역별 준비물 (간판 목록·웅덩이 등). 구역 객체에는 아무것도 적지 않음
  const store = new WeakMap();
  const lmOn = id => NG.flags.has('lm_' + id);
  const HOUSE = {
    home: { name: '우리 집' },
    bori: { name: '보리네', blade: '택배', bcol: CY },
    miyu: { name: '미유네', blade: '수리', bcol: VI, fk: 2 },
    nut: { name: '너트네', blade: '고물', bcol: PK },
    halmae: { name: '할매네', blade: '꽃집', bcol: PK },
    jijik: { name: '지직네', blade: '노래', bcol: YE },
    shop: { name: '딸깍 상점', blade: '24시', parts: ['24', '시'], bcol: PK }
  };
  const WALLTXT = ['오락실', '반짝골', '24시', '만화방', '전파사', '충전소', '야시장', '고물상', '안전'];
  const LMSIGN = {
    mine: { text: '광산', px: 12, col: YE, dy: -17 },
    shuttle: { text: '정류장', px: 10, col: YE, vertical: true, dx: 8, top: -27 },
    market: { text: '반짝 장터', px: 11, col: PK, dy: -22 },
    questboard: { text: '의뢰판', px: 11, col: CY, dy: -25.5 },
    rankboard: { text: '골목 랭킹', px: 10, col: YE, dy: -28 },
    terminal: { text: '단말기', px: 10, col: CY, dx: 8, dy: -16 },
    billboard: { text: '오늘의 시세', px: 10, col: PK, dy: -29.5 }
  };
  function prep(z) {
    let d = store.get(z);
    if (d) return d;
    d = { all: [], bld: {}, lm: {}, stall: [], wall: [] };
    store.set(z, d);
    if (z.id !== 'district') return d;
    let seed = 1;
    const reg = function (s, light) {
      s.seed = s.seed || seed++ * 3.7;
      d.all.push(s);
      if (light) s.light = light;
      return s;
    };
    // 건물: 문 위 이름 간판 + 옆면에 튀어나온 세로 간판
    (z.buildings || []).forEach(function (b) {
      const H = HOUSE[b.id];
      if (!H) return;
      const X = b.x * T,
        Y = b.y * T,
        col = ncol(b.color),
        shop = b.id === 'shop',
        list = (d.bld[b.id] = []);
      list.push(
        reg(
          mkSign({
            text: H.name,
            px: shop ? 13 : 12,
            col: col,
            cx: X + 24,
            cy: shop ? Y + 10.5 : Y + 21.5,
            minW: shop ? 66 : 46,
            minH: 20,
            gy: Y + 48,
            fk: H.fk || (b.x % 2 ? 1 : 0)
          })
        )
      );
      if (H.blade) {
        const bl = mkSign({ text: H.blade, parts: H.parts, px: 11, col: H.bcol, vertical: true, x: X + 47.5, y: Y - 9, gy: Y + 48, fk: b.x % 3 === 0 ? 1 : 0, halo: 0.8 });
        list.push(reg(bl, { r: 20, a: 0.6 }));
      }
    });
    // 위쪽 외벽 간판 (게임이 쓰는 플래그 그대로)
    (z.signs || []).forEach(function (sg, i) {
      const vert = i === 8;
      d.wall.push(
        reg(
          mkSign({
            text: WALLTXT[i % WALLTXT.length],
            px: 11,
            col: ncol(sg.c),
            vertical: vert,
            cx: sg.x + sg.w / 2,
            cy: vert ? 14.5 : sg.y + 4.5,
            minW: vert ? 0 : sg.w * 2 + 2,
            minH: vert ? 0 : 20,
            gy: 32,
            on: sg.flag ? () => NG.flags.has(sg.flag) : null,
            fk: i % 4 === 1 ? 2 : i % 2 ? 0 : 1
          })
        )
      );
    });
    // 랜드마크
    Object.keys(LMSIGN).forEach(function (id) {
      const m = NG.landmarks && NG.landmarks[id],
        q = LMSIGN[id];
      if (!m) return;
      const lx = m.tx * T,
        ly = m.ty * T,
        o = { text: q.text, px: q.px, col: q.col, vertical: q.vertical, gy: ly + 16, on: () => lmOn(id), fk: id === 'billboard' ? 2 : id === 'market' ? 1 : 0, halo: id === 'shuttle' ? 0.25 : 0.8 };
      if (q.vertical) {
        const probe = signCv(o, true);
        o.x = lx + q.dx - probe.width / 4;
        o.y = ly + q.top;
      } else {
        o.cx = lx + (q.dx == null ? (m.w * T) / 2 : q.dx);
        o.cy = ly + q.dy;
      }
      d.lm[id] = reg(mkSign(o)); // 랜드마크에는 게임이 이미 빛을 두고 있음
    });
    // 국수 포차: 천막의 가게 이름 + 기둥의 세로 '국수'
    z.objs.forEach(function (o, i) {
      if (o.k !== 'stall') return;
      const sx = (i % z.w) * T,
        sy = Math.floor(i / z.w) * T,
        serving = () => NG.flags.has('stall') && NG.time.within(17, 2);
      d.stall.push(reg(mkSign({ text: '먹물 포차', px: 10, col: P.OR, cx: sx + 24, cy: sy - 14.5, minW: 38, minH: 20, gy: sy + 32, on: serving, fk: 1 })));
      d.stall.push(reg(mkSign({ text: '국수', px: 12, col: PK, vertical: true, x: sx - 8.5, y: sy - 22, gy: sy + 32, on: serving, halo: 0.8 }), { r: 20, a: 0.6 }));
    });
    return d;
  }
  // 새로 생긴 간판의 빛을 조명 패스에 알림 (건물 이름·외벽 간판은 게임이 이미 같은 자리에 빛을 두고 있음)
  HD.glow.provider('district', function (z, push) {
    const d = store.get(z);
    if (!d) return;
    const t = RN.t;
    for (let i = 0; i < d.all.length; i++) {
      const s = d.all[i];
      if (!s.light) continue;
      const lv = signLv(s, t);
      if (lv > 0) push({ x: s.x + s.w / 2, y: s.y + s.h / 2, radius: s.light.r, colour: s.col, kind: 'sign', a: s.light.a * lv, w: s.w, h: s.h });
    }
  });
  // 간판 번짐: 간판 크기에 맞춘 납작한 발광 (조명 패스에서, 화면 좌표)
  AT.glowPass = function (ctx, z, view, nf) {
    const d = store.get(z);
    if (!d) return;
    const t = RN.t,
      k = 0.16 + 0.3 * nf;
    for (let i = 0; i < d.all.length; i++) {
      const s = d.all[i];
      if (s.x > view.x + view.w + 30 || s.x + s.w < view.x - 30 || s.y > view.y + view.h + 30 || s.y + s.h < view.y - 30) continue;
      const lv = signLv(s, t);
      if (lv <= 0) continue;
      const gw = s.w * 1.9 + 14,
        gh = s.h * 2.2 + 14;
      ctx.globalAlpha = k * lv * s.halo;
      ctx.drawImage(G.glowHD(s.col), s.x + s.w / 2 - view.x - gw / 2, s.y + s.h / 2 - view.y - gh / 2, gw, gh);
    }
    ctx.globalAlpha = 1;
  };

  // ================================================================== 위쪽 외벽 (가로 768 × 세로 32 아트 px 를 통째로 한 장에 그림): 창문·실외기·셔터·배관·전선·포스터·홀로 광고
  const WALL_W = 768,
    WALL_H = 32;
  let wallBase = null,
    wallLit = null;
  const drips = [], // 실외기 물방울 자리 (아트 px)
    vents = []; // 김이 나오는 자리 (아트 px)
  function buildWall(signs) {
    const b = Buf(WALL_W * 2, WALL_H * 2),
      lit = Buf(WALL_W * 2, WALL_H * 2),
      rnd = U.rng(20261),
      Wf = WALL_W * 2,
      N0 = P.NAVY0,
      N1 = P.NAVY1,
      DK = '#06050f';
    // 벽 바탕: 패널 이음매 + 가로줄, 위는 어두운 옥상 턱과 모노레일 레일, 아래는 선반과 굽도리
    R(b, 0, 0, Wf, 64, N1);
    for (let x = 0; x < Wf; x += 52) {
      if (rnd() < 0.4) R(b, x, 18, 52, 36, '#131129');
      R(b, x, 18, 1, 36, '#0a0919');
    }
    for (let y = 30; y < 54; y += 12) R(b, 0, y, Wf, 1, '#0c0a1e');
    for (let i = 0; i < 260; i++) S(b, Math.floor(rnd() * Wf), 19 + Math.floor(rnd() * 34), rnd() < 0.5 ? '#16142e' : '#0c0a1e');
    R(b, 0, 0, Wf, 12, N0);
    R(b, 0, 12, Wf, 2, '#0a0919');
    R(b, 0, 14, Wf, 3, MTD);
    R(b, 0, 14, Wf, 1, '#565f8e');
    R(b, 0, 17, Wf, 1, N0);
    for (let x = 20; x < Wf; x += 96) {
      R(b, x, 10, 6, 4, '#262b4c');
      R(b, x, 10, 6, 1, MTD);
      S(b, x + 2, 12, x % 192 === 20 ? P.RD : P.CYD);
    }
    R(b, 0, 54, Wf, 2, '#262347');
    R(b, 0, 54, Wf, 1, '#34315c');
    R(b, 0, 56, Wf, 1, '#0a0919');
    R(b, 0, 57, Wf, 6, '#1c1a36');
    R(b, 0, 57, Wf, 1, '#2a2750');
    R(b, 0, 63, Wf, 1, N0);
    for (let x = 10; x < Wf; x += 88) R(b, x, 53, 2, 4, MTD);
    for (let x = 0; x < Wf; x += 26) S(b, x, 60, '#12102a');

    // 부품들 (좌표 = 고운 픽셀)
    const win = function (x, y, w, h, col, night) {
      R(b, x - 1, y - 1, w + 2, h + 2, DK);
      R(b, x - 2, y + h + 1, w + 4, 1, '#262347');
      const paint = function (t, c) {
        R(t, x, y, w, h, c);
        R(t, x, y, w, 1, mix(c, '#ffffff', 0.35));
        R(t, x + (w >> 1), y, 1, h, mix(c, '#000000', 0.45));
        R(t, x, y + (h >> 1), w, 1, mix(c, '#000000', 0.45));
        R(t, x + w - 2, y + 1, 2, h - 1, mix(c, '#000000', 0.2), [c]);
      };
      if (night) {
        paint(b, '#1a2548');
        S(b, x + 1, y + 1, '#33427a');
        paint(lit, col);
      } else paint(b, col);
      return [x, y, w, h];
    };
    const pot = function (t, x, y) {
      // 창가의 작은 화분 그림자
      R(t, x, y - 2, 3, 2, '#3a2a30');
      S(t, x + 1, y - 3, '#2f6a4a');
      S(t, x, y - 4, '#2f6a4a');
      S(t, x + 2, y - 4, '#2f6a4a');
    };
    const cat = function (t, x, y) {
      // 창가에 앉은 고양이 그림자
      R(t, x, y - 4, 4, 4, '#2a1c30');
      R(t, x + 1, y - 6, 3, 2, '#2a1c30');
      S(t, x + 1, y - 7, '#2a1c30');
      S(t, x + 3, y - 7, '#2a1c30');
      S(t, x - 1, y - 1, '#2a1c30');
    };
    const ac = function (x, y) {
      R(b, x, y, 26, 16, MTD);
      R(b, x, y, 26, 1, MT);
      R(b, x, y, 1, 16, '#565f8e');
      R(b, x + 22, y + 1, 4, 15, '#2c3358');
      R(b, x + 3, y + 3, 14, 11, '#1c2140');
      for (let i = 0; i < 5; i++) R(b, x + 4, y + 4 + i * 2, 12, 1, '#55608a');
      R(b, x + 9, y + 3, 2, 11, '#2c3358');
      R(b, x + 19, y + 4, 2, 1, P.RD);
      R(b, x + 19, y + 7, 2, 1, '#55608a');
      R(b, x + 19, y + 9, 2, 1, '#55608a');
      R(b, x + 2, y + 16, 2, 2, '#262b4c');
      R(b, x + 21, y + 16, 2, 2, '#262b4c');
      R(b, x - 1, y - 1, 28, 1, DK);
      R(b, x - 1, y, 1, 16, DK);
      R(b, x + 26, y, 1, 16, DK);
      R(b, x, y + 16, 26, 1, DK, [N1, '#131129', '#0c0a1e', '#0a0919', '#16142e']);
      R(b, x + 6, y + 17, 1, 54 - (y + 17), '#1e2a4a'); // 물 자국
      S(b, x + 6, y + 18, '#3a5a8a');
      drips.push([(x + 6) / 2, (y + 18) / 2]);
    };
    const shutter = function (x, w) {
      R(b, x - 1, 21, w + 2, 33, DK);
      for (let y = 23; y < 53; y += 3) {
        R(b, x, y, w, 2, '#2a2850');
        R(b, x, y, w, 1, '#34315c');
      }
      R(b, x, 52, w, 1, P.YED);
      R(b, x + (w >> 1) - 1, 48, 3, 3, MT);
      S(b, x + (w >> 1), 49, DK);
      R(b, x - 1, 19, w + 2, 2, '#262347');
    };
    const poster = function (x, y, w, h, c1, c2, kind) {
      R(b, x - 1, y - 1, w + 2, h + 2, DK);
      R(b, x, y, w, h, c1);
      R(b, x, y, w, 1, mix(c1, '#ffffff', 0.35));
      if (kind === 0) {
        R(b, x + 2, y + 2, w - 4, 2, c2);
        for (let j = y + 6; j < y + h - 1; j += 2) R(b, x + 2, j, 2 + Math.floor(rnd() * (w - 5)), 1, mix(c1, '#000000', 0.4));
      } else if (kind === 1) {
        // 별 스티커
        const cx = x + (w >> 1),
          cy = y + (h >> 1);
        R(b, cx - 2, cy - 1, 5, 2, c2);
        R(b, cx - 1, cy - 2, 3, 4, c2);
        S(b, cx, cy - 3, c2);
        S(b, cx - 2, cy + 2, c2);
        S(b, cx + 2, cy + 2, c2);
      } else {
        // 고양이 얼굴 스티커
        const cx = x + (w >> 1),
          cy = y + (h >> 1);
        R(b, cx - 3, cy - 1, 7, 4, c2);
        S(b, cx - 3, cy - 2, c2);
        S(b, cx + 3, cy - 2, c2);
        S(b, cx - 1, cy, DK);
        S(b, cx + 1, cy, DK);
      }
      S(b, x + w - 1, y + h - 1, mix(c1, '#000000', 0.5)); // 귀퉁이가 살짝 들뜸
    };
    const vent = function (x, y) {
      R(b, x - 1, y - 1, 18, 10, DK);
      R(b, x, y, 16, 8, '#2c3358');
      R(b, x, y, 16, 1, MTD);
      for (let i = 1; i < 8; i += 2) R(b, x + 1, y + i, 14, 1, '#0c0a1e');
      vents.push([(x + 8) / 2, y / 2]);
    };
    const pipeV = function (x, y0, y1) {
      R(b, x, y0, 3, y1 - y0, MTD);
      R(b, x, y0, 1, y1 - y0, '#565f8e');
      R(b, x + 2, y0, 1, y1 - y0, '#262b4c');
      for (let y = y0 + 6; y < y1 - 2; y += 14) {
        R(b, x - 1, y, 5, 2, '#262b4c');
        R(b, x - 1, y, 5, 1, MT);
      }
    };
    const pipeH = function (x0, x1, y) {
      R(b, x0, y, x1 - x0, 3, MTD);
      R(b, x0, y, x1 - x0, 1, '#565f8e');
      R(b, x0, y + 2, x1 - x0, 1, '#262b4c');
      for (let x = x0 + 8; x < x1 - 2; x += 22) {
        R(b, x, y - 1, 2, 5, '#262b4c');
        R(b, x, y - 1, 1, 5, MT);
      }
    };
    const box = function (x, y) {
      // 두꺼비집: 작은 불 + 경고 딱지
      R(b, x - 1, y - 1, 14, 18, DK);
      R(b, x, y, 12, 16, '#3b3862');
      R(b, x, y, 12, 1, '#565f8e');
      R(b, x + 9, y + 1, 3, 15, '#2a2750');
      R(b, x + 2, y + 3, 5, 4, YE);
      Line(b, x + 2, y + 6, x + 6, y + 3, DK);
      S(b, x + 2, y + 10, P.GR);
      S(b, x + 4, y + 10, P.RD);
      R(b, x + 2, y + 12, 6, 1, '#2a2750');
    };
    const wire = function (x0, y0, x1, y1, sag) {
      // 처진 전선
      let px0 = x0,
        py0 = y0;
      const n = Math.max(6, Math.abs(x1 - x0) >> 3);
      for (let i = 1; i <= n; i++) {
        const k = i / n,
          x = x0 + (x1 - x0) * k,
          y = y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * sag;
        Line(b, px0, py0, x, y, '#04030a');
        px0 = x;
        py0 = y;
      }
    };
    const WARM = P.WARM,
      WC = '#39cfd6',
      WV = '#a47cf0';

    // 간판이 없는 빈 구간마다 채움 (아트 x: 16–46, 76–158, 184–222, 244–302, 330–398, 422–478, 506–526, 550–590, 620–670, 광산 입구 696–744 는 비움)
    // ① 16–46
    pipeV(34, 18, 54);
    win(46, 26, 16, 14, WARM, true);
    pot(lit, 48, 40);
    win(68, 26, 16, 14, '#1a2548', false);
    // ② 76–158
    ac(156, 24);
    shutter(206, 46);
    poster(260, 24, 12, 16, '#d9457c', YE, 0);
    poster(276, 30, 10, 10, '#2a305c', YE, 1);
    win(292, 24, 18, 16, WC, false);
    R(b, 296, 30, 4, 10, '#1b6f7a');
    R(b, 303, 33, 3, 7, '#1b6f7a');
    // ③ 184–222 : 홀로 광고판 자리 (움직이는 화면은 따로 그림)
    R(b, 375, 19, 64, 34, DK);
    R(b, 376, 20, 62, 32, '#1a1038');
    R(b, 372, 30, 4, 2, MTD);
    R(b, 439, 30, 4, 2, MTD);
    R(b, 380, 52, 2, 3, MTD);
    R(b, 432, 52, 2, 3, MTD);
    // ④ 244–302
    win(492, 24, 16, 14, WV, true);
    cat(lit, 500, 38);
    win(514, 24, 16, 14, WARM, false);
    pot(b, 516, 38);
    ac(540, 30);
    box(576, 28);
    poster(594, 36, 9, 9, '#ffe56b', '#d9457c', 2);
    pipeV(608, 18, 54);
    // ⑤ 330–398 : 불 켜진 진열창 (가게 안이 따뜻하게 보임)
    R(b, 663, 23, 60, 30, DK);
    R(b, 664, 24, 58, 28, '#ff9f5c');
    R(b, 664, 24, 58, 7, P.WARML);
    R(b, 664, 24, 58, 1, '#fff0c8');
    R(b, 692, 24, 2, 28, '#7a3f1c');
    R(b, 664, 44, 58, 1, '#c26a30');
    [[668, 8], [676, 12], [684, 6], [698, 10], [706, 14], [714, 7]].forEach(q => R(b, q[0], 44 - q[1], 5, q[1], '#5a2f18'));
    S(b, 677, 31, P.RD);
    S(b, 707, 29, CY);
    R(b, 660, 20, 66, 3, '#d9457c');
    for (let x = 660; x < 726; x += 8) R(b, x, 20, 4, 3, '#f4f1ff');
    R(b, 660, 23, 66, 1, '#7a2350');
    vent(736, 30);
    ac(762, 22);
    // ⑥ 422–478
    win(850, 24, 16, 14, WC, true);
    win(872, 24, 16, 14, '#1a2548', false);
    win(894, 24, 16, 14, WARM, true);
    pot(lit, 904, 38);
    poster(918, 26, 14, 18, '#39cdbb', '#1a1038', 0);
    box(938, 30);
    // ⑦ 506–526
    ac(1016, 26);
    // ⑧ 550–590
    pipeV(1100, 18, 54);
    shutter(1110, 40);
    win(1158, 24, 16, 14, WV, true);
    // ⑨ 620–670
    win(1244, 24, 16, 14, WARM, true);
    cat(lit, 1247, 38);
    vent(1270, 32);
    poster(1296, 26, 12, 12, '#ffe56b', DK, 1);
    ac(1312, 26);
    // 광산 옆 경고 띠
    for (let x = 1372; x < 1396; x += 8) {
      R(b, x, 50, 4, 4, YE);
      R(b, x + 4, 50, 4, 4, DK);
    }
    win(1500, 26, 16, 14, WARM, true);
    // 전체를 가로지르는 배관과 전선
    pipeH(0, 150, 46);
    pipeH(318, 372, 48);
    pipeH(442, 488, 48);
    pipeH(790, 846, 48);
    pipeH(960, 1012, 48);
    pipeH(1186, 1240, 48);
    wire(0, 4, 300, 6, 5);
    wire(260, 3, 660, 7, 6);
    wire(620, 5, 1060, 4, 6);
    wire(1010, 3, 1400, 6, 5);
    wire(1360, 5, 1536, 3, 4);
    // 간판을 벽에 붙드는 받침 (간판 위·아래의 짧은 쇠막대)
    signs.forEach(function (s) {
      const x = Math.round(s.x * 2),
        y = Math.round(s.y * 2),
        w = Math.round(s.w * 2);
      R(b, x + 3, y - 2, 2, 2, MTD);
      R(b, x + w - 5, y - 2, 2, 2, MTD);
    });
    wallBase = HD.toCanvas(b);
    wallLit = HD.toCanvas(lit);
  }
  // 홀로 광고판 화면 (62×32 고운 픽셀, 3장을 돌려 가며)
  function adFrame(f) {
    return HD.sprite(
      'at:ad:' + f,
      62,
      32,
      function (b) {
        for (let y = 0; y < 32; y++) R(b, 0, y, 62, 1, y % 2 ? '#3a1d6a' : '#2a1552');
        if (f === 2) {
          HD.text(b, '반짝', 6, 4, P.PKL, 11, false);
          HD.text(b, '세일', 32, 16, P.CYL, 11, false);
          R(b, 4, 20, 22, 2, CY);
          R(b, 36, 8, 20, 2, PK);
        } else {
          // 국수 그릇 + 김
          R(b, 6, 14, 18, 3, PK);
          R(b, 8, 17, 14, 5, PK);
          R(b, 10, 22, 10, 2, P.PKD);
          R(b, 8, 13, 14, 1, P.YEL);
          R(b, 7, 14, 16, 1, P.PKL);
          S(b, 11, 9 - f, P.WH);
          S(b, 12, 8 - f, P.WH);
          S(b, 16, 10 - f, P.WH);
          S(b, 17, 9 - f, P.WH);
          Line(b, 20, 6, 25, 13, P.YEL);
          Line(b, 22, 6, 27, 13, P.YEL);
          R(b, 32, 6, 22, 2, CY);
          R(b, 32, 12, 14, 2, P.CYL);
          R(b, 32, 18, 18, 2, CY);
          R(b, 32, 24, 9 + f * 6, 2, YE);
        }
        // 글리치 줄
        const row = [5, 19, 27][f],
          sh = [3, -4, 2][f],
          line = [];
        for (let x = 0; x < 62; x++) line.push(Gt(b, x, row));
        for (let x = 0; x < 62; x++) b.a[row * 62 + x] = line[(x - sh + 62) % 62];
      },
      { outline: false }
    );
  }
  const AD = { x: 188, y: 10 }; // 광고 화면의 왼쪽 위 (아트 px)
  HD.glow.add('district', { x: AD.x + 15.5, y: AD.y + 8, radius: 26, colour: VI, kind: 'screen', a: 0.6, w: 31, h: 16 });

  function drawWall(c, z, view, d) {
    if (view.y >= WALL_H + 2) return;
    if (!wallBase) buildWall(d.wall);
    const t = RN.t,
      nf = NG.env.nf,
      sx = Math.max(0, Math.floor(view.x)),
      sw = Math.min(WALL_W - sx, Math.ceil(view.w) + 2);
    if (sw <= 0) return;
    c.drawImage(wallBase, sx * 2, 0, sw * 2, WALL_H * 2, sx, 0, sw, WALL_H);
    const la = U.clamp((nf - 0.12) / 0.3, 0, 1); // 밤에만 켜지는 창문
    if (la > 0) {
      c.globalAlpha = la;
      c.drawImage(wallLit, sx * 2, 0, sw * 2, WALL_H * 2, sx, 0, sw, WALL_H);
      c.globalAlpha = 1;
    }
    // 홀로 광고 (가끔 지직)
    const f = Math.floor(t * 0.45) % 3;
    HD.blit(c, adFrame(f), AD.x, AD.y);
    if (U.hash(Math.floor(t * 10), 5, 1) < 0.07) {
      c.globalAlpha = 0.5;
      fr(c, '#eafffb', AD.x, AD.y + Math.floor(U.hash(Math.floor(t * 10), 2, 9) * 14), 31, 0.5);
      c.globalAlpha = 1;
    }
    // 실외기: 물방울이 맺혔다 떨어짐 + 빨간 불 깜빡
    for (let i = 0; i < drips.length; i++) {
      const q = drips[i],
        ph = (t * 0.55 + i * 0.37) % 1;
      if (ph < 0.55) fr(c, '#7ab8ff', q[0], q[1] + (ph > 0.4 ? 0.5 : 0), 0.5, 0.5 + (ph > 0.25 ? 0.5 : 0));
      else {
        const k = (ph - 0.55) / 0.45,
          y = q[1] + 1 + k * k * (WALL_H + 1 - q[1]);
        if (y < WALL_H + 1) fr(c, '#9fd0ff', q[0], y, 0.5, 1);
        else {
          fr(c, '#cfe6ff', q[0] - 1, WALL_H + 1.5, 0.5, 0.5);
          fr(c, '#cfe6ff', q[0] + 1, WALL_H + 1.5, 0.5, 0.5);
        }
      }
      if (Math.floor(t * 1.1 + i) % 3 === 0) fr(c, '#ff9aa8', q[0] + 6.5, q[1] - 7, 1, 0.5);
    }
    // 벽 환풍구에서 새는 김
    for (let i = 0; i < vents.length; i++) {
      const q = vents[i];
      for (let k = 0; k < 4; k++) {
        const ph = (t * 0.45 + k / 4 + i * 0.3) % 1,
          sz = 1 + ph * 1.5;
        c.globalAlpha = (1 - ph) * 0.22;
        fr(c, '#cdd6ff', HD.snap(q[0] - 1 + Math.sin(ph * 5 + k * 2) * (1 + ph * 2)), HD.snap(q[1] - 1 - ph * 9), HD.snap(sz), HD.snap(sz * 0.6) + 0.5);
      }
    }
    c.globalAlpha = 1;
    for (let i = 0; i < d.wall.length; i++) drawSign(c, d.wall[i], t);
  }
  AT.drawWall = drawWall;

  // ================================================================== 늦게 끼워 넣기 (모든 파일이 실린 뒤): 다른 그림 위에 간판을 덧그림
  function install() {
    const defs = NG.zones.defs,
      dist = defs && defs.district;
    if (dist) {
      // 타일 위·오브젝트 아래: 외벽 한 장 + 외벽 간판. 예전 간판(네모 무늬)은 그리지 않게 잠깐 비워 두고, 모노레일·물결은 그대로 그 위에
      const under0 = dist.drawUnder;
      dist.drawUnder = function (c, z, view) {
        if (!HD.on) return under0 && under0.call(this, c, z, view);
        const d = prep(z),
          keep = z.signs;
        drawWall(c, z, view, d);
        z.signs = [];
        try {
          if (under0) under0.call(this, c, z, view);
        } finally {
          z.signs = keep;
        }
      };
    }
    // 건물: 원래 그림을 그린 뒤 이름 간판·세로 간판을 덧그림
    const bld0 = PR.drawBuilding;
    PR.drawBuilding = function (c, b, t) {
      bld0.call(this, c, b, t);
      if (!HD.on) return;
      const z = NG.zones.cur,
        d = z && prep(z),
        list = d && d.bld[b.id];
      if (!list || z.buildings.indexOf(b) < 0) return;
      if (AT.dressBuilding) AT.dressBuilding(c, b, t);
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        if (i > 0) {
          // 세로 간판을 벽에 잇는 팔
          fr(c, MTD, s.x - 1, s.y + 2, 1.5, 1);
          fr(c, MT, s.x - 1, s.y + 2, 1.5, 0.5);
          fr(c, MTD, s.x - 1, s.y + s.h - 3.5, 1.5, 1);
        }
        drawSign(c, s, t);
      }
    };
    // 랜드마크·포차: 원래 그림 위에 간판
    const kinds = NG.objects.kinds;
    if (kinds.landmark) {
      const lm0 = kinds.landmark.draw;
      kinds.landmark.draw = function (c, o, x, y, t, z) {
        lm0.apply(this, arguments);
        if (!HD.on || !z) return;
        const s = prep(z).lm[o.lm];
        if (!s) return;
        if (o.lm !== 'mine' && o.lm !== 'shuttle') {
          // 간판을 받치는 두 다리
          fr(c, MTD, s.x + 2, s.y + s.h, 1, 2);
          fr(c, MTD, s.x + s.w - 3, s.y + s.h, 1, 2);
        }
        drawSign(c, s, t);
      };
    }
    if (kinds.stall) {
      const st0 = kinds.stall.draw;
      kinds.stall.draw = function (c, o, x, y, t, z) {
        st0.apply(this, arguments);
        if (!HD.on) return;
        z = z || NG.zones.cur;
        const list = z ? prep(z).stall : [];
        for (let i = 0; i < list.length; i++) {
          if (i === 1) fr(c, MTD, list[i].x + 3, list[i].y - 1.5, 2, 1.5);
          drawSign(c, list[i], t);
        }
      };
    }
  }
  NG.events.on('boot', install);

  // ================================================================== 젖은 바닥: 웅덩이 + 발광원마다 아래로 길게 끊어진 반사 (바닥 패스 = 타일 위, 물건 아래)
  const reflCache = {};
  // 세로로 끊어진 반사 무늬 (w, len = 고운 픽셀). 위가 진하고 아래로 갈수록 흐려짐
  function reflCv(col, w, len, v) {
    w = Math.max(4, Math.round(w / 4) * 4);
    len = Math.round(len / 8) * 8;
    const key = col + '|' + w + '|' + len + '|' + v;
    if (reflCache[key]) return reflCache[key];
    const cv = G.canvas(w + 4, len),
      g = cv.g,
      rgb = G.rgb(col),
      pre = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',';
    for (let xx = 0; xx < w; xx++) {
      if (U.hash(xx, 9, w + v * 0) < 0.2) continue; // 빈 세로줄
      const ck = 0.5 + 0.5 * U.hash(xx, 3, w),
        ed = Math.min(1, (Math.min(xx, w - 1 - xx) + 1) / 3),
        cl = len * (0.5 + 0.5 * U.hash(xx, 5, w));
      let yy = Math.floor(U.hash(xx, 2, w) * 3);
      while (yy < cl) {
        // 세로 토막 + 틈 (프레임 v 에 따라 토막이 조금 밀려 물결처럼 보임)
        const seg = 2 + Math.floor(U.hash(xx, yy, 7) * 7),
          gap = 1 + Math.floor(U.hash(xx, yy, 11) * 3);
        for (let k = 0; k < seg && yy + k < cl; k++) {
          const y = yy + k,
            a = ck * ed * Math.pow(1 - y / cl, 1.1);
          if (a < 0.03) continue;
          g.fillStyle = pre + a.toFixed(3) + ')';
          g.fillRect(2 + xx + Math.round(Math.sin(y * 0.33 + v * 1.6 + xx * 0.05)), y + v, 1, 1);
        }
        yy += seg + gap;
      }
    }
    return (reflCache[key] = cv.c);
  }
  AT.darkPass = function (g, z, view, hk, wh) {
    const d = store.get(z);
    if (!d || !d.all.length) return;
    const t = RN.t,
      k = hk * (0.4 + 0.3 * wet);
    for (let i = 0; i < d.all.length; i++) {
      const s = d.all[i];
      if (!s.refl || s.x > view.x + view.w + 8 || s.x + s.w < view.x - 8 || s.gy > view.y + view.h || s.gy + 50 < view.y) continue;
      const lv = signLv(s, t);
      if (lv <= 0) continue;
      const w = s.w * 1.5 + 6,
        len = (s.rl || 15 + s.h * 0.5) * 1.7;
      g.globalAlpha = k * lv;
      g.drawImage(wh, s.x + s.w / 2 - view.x - w / 2, s.gy - view.y - len * 0.35, w, len * 1.35);
    }
  };
  // 반사 하나 그리기: (cx, gy) = 바닥에서 반사가 시작되는 곳의 가운데, w·len = 아트 px
  function refl(c, col, cx, gy, w, len, a, v) {
    if (a < 0.015) return;
    const cv = reflCv(col, w * 2, len * 2, v);
    c.globalAlpha = a > 1 ? 1 : a;
    c.drawImage(cv, HD.snap(cx - cv.width / 4), gy, cv.width / 2, cv.height / 2);
  }
  const puddleCv = {};
  function puddleShape(w, h) {
    // 양 끝이 깎인 납작한 웅덩이 (고운 픽셀)
    const key = w + 'x' + h;
    if (puddleCv[key]) return puddleCv[key];
    const cv = G.canvas(w + 12, h),
      g = cv.g;
    for (let j = 0; j < h; j++) {
      const k = Math.round((1 - Math.abs(((j + 0.5) / h) * 2 - 1)) * 6);
      g.fillStyle = 'rgba(4,4,16,0.62)';
      g.fillRect(6 - k, j, w + 2 * k, 1);
    }
    g.fillStyle = 'rgba(90,110,190,0.35)'; // 위쪽 가장자리에 비친 하늘빛
    g.fillRect(4, 0, w + 4, 1);
    return (puddleCv[key] = cv.c);
  }
  const STREETS = { STREET: 1, ROAD: 1, PLAZA: 1, YARD: 1 };
  const HL = [
    [PK, CY],
    [CY, YE],
    [VI, PK],
    [YE, CY]
  ];
  function puddles(z, d) {
    if (d.pud) return d.pud;
    const out = (d.pud = []);
    for (let ty = 2; ty < z.h - 1; ty++)
      for (let tx = 1; tx < z.w - 2; tx++) {
        const i = ty * z.w + tx,
          n0 = NG.tiles.defs[z.tiles[i]],
          n1 = NG.tiles.defs[z.tiles[i + 1]];
        if (!n0 || !n1 || !STREETS[n0.name] || !STREETS[n1.name] || z.solid[i] || z.solid[i + 1]) continue;
        if (U.hash(tx, ty, 91) > 0.1) continue;
        const o = z.objs.get(i);
        if (o && o.k !== 'cable' && o.k !== 'item') continue;
        const w = 16 + Math.floor(U.hash(tx, ty, 5) * 5) * 4,
          h = 6 + Math.floor(U.hash(tx, ty, 6) * 3) * 2;
        out.push({
          x: tx * T + 1 + Math.floor(U.hash(tx, ty, 7) * 6),
          y: ty * T + 3 + Math.floor(U.hash(tx, ty, 8) * 8),
          w: w,
          h: h,
          rank: U.hash(tx, ty, 17),
          hl: HL[Math.floor(U.hash(tx, ty, 21) * HL.length)],
          s: U.hash(tx, ty, 33)
        });
      }
    return out;
  }
  const GRATES = [
    [18 * T + 2, 8 * T + 5],
    [5 * T + 3, 7 * T + 6],
    [37 * T + 1, 19 * T + 5]
  ]; // 김이 올라오는 바닥 쇠창살 (아트 px, 걸어 다니는 데 아무 영향 없음)
  const grate = () =>
    HD.sprite(
      'at:grate',
      24,
      12,
      function (b) {
        R(b, 0, 0, 24, 12, '#262347');
        R(b, 0, 0, 24, 1, '#3b3862');
        R(b, 1, 1, 22, 10, '#0a0918');
        for (let x = 3; x < 22; x += 4) R(b, x, 2, 2, 8, '#2f2b52');
        R(b, 1, 6, 22, 1, '#1c1a36');
        S(b, 1, 1, MTD);
        S(b, 22, 1, MTD);
        S(b, 1, 10, MTD);
        S(b, 22, 10, MTD);
      },
      { outline: false }
    );
  let lastT = -1,
    fdt = 0;
  function ground(c, z, view) {
    const t = RN.t,
      am = z.def.ambient || {};
    fdt = lastT < 0 ? 0 : U.clamp(t - lastT, 0, 0.1);
    const target = NG.env.rain ? 1 : 0;
    if (lastT < 0) wet = target;
    else wet = target > wet ? Math.min(1, wet + fdt / 5) : Math.max(0, wet - fdt / 16);
    lastT = t;
    if (am.light) return;
    const nf = NG.env.nf,
      d = prep(z),
      district = z.id === 'district',
      rv = NG.env.rain ? Math.floor(t * 5) % 2 : 0,
      base = (0.42 + 0.45 * wet) * (0.4 + 0.6 * nf);
    if (district) {
      // 외벽 바로 아래의 그늘
      if (view.y < 40) {
        c.fillStyle = 'rgba(5,4,16,0.34)';
        c.fillRect(view.x, WALL_H, view.w, 1.5);
        c.fillStyle = 'rgba(5,4,16,0.16)';
        c.fillRect(view.x, WALL_H + 1.5, view.w, 2);
      }
      const gr = grate();
      for (let i = 0; i < GRATES.length; i++) HD.blit(c, gr, GRATES[i][0], GRATES[i][1]);
      // 웅덩이 (비가 오면 더 많이)
      const pd = puddles(z, d),
        thr = 0.3 + 0.7 * wet;
      for (let i = 0; i < pd.length; i++) {
        const p = pd[i];
        if (p.rank > thr || p.x > view.x + view.w || p.x + 20 < view.x || p.y > view.y + view.h || p.y + 8 < view.y) continue;
        const pa = U.clamp((thr - p.rank) / 0.06, 0, 1),
          w = p.w / 2;
        c.globalAlpha = pa;
        c.drawImage(puddleShape(p.w, p.h), p.x - 3, p.y, w + 6, p.h / 2);
        c.globalAlpha = pa * (0.2 + 0.4 * nf);
        fr(c, p.hl[0], p.x + 1.5, p.y + 1, w * 0.36, 0.5);
        fr(c, p.hl[1], p.x + w * 0.5, p.y + 1.5, w * 0.3, 0.5);
        c.globalAlpha = pa * 0.25;
        fr(c, '#ffffff', p.x + w * 0.25, p.y + p.h / 2 - 1.5, w * 0.22, 0.5);
        if (NG.env.rain) {
          // 빗방울 동그라미
          const ph = (t * 1.6 + p.s * 7) % 1,
            cx = p.x + w * (0.25 + 0.5 * U.hash(Math.floor(t * 1.6 + p.s * 7), i, 4)),
            r = 0.5 + ph * 3;
          c.globalAlpha = pa * (1 - ph) * 0.6;
          fr(c, '#cfe6ff', cx - r, p.y + p.h / 4, 0.5, 0.5);
          fr(c, '#cfe6ff', cx + r, p.y + p.h / 4, 0.5, 0.5);
          fr(c, '#cfe6ff', cx - r / 2, p.y + p.h / 4 - 0.5, r, 0.5);
        }
      }
      c.globalAlpha = 1;
    }
    // 반사
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < d.all.length; i++) {
      const s = d.all[i];
      if (!s.refl || s.x > view.x + view.w + 4 || s.x + s.w < view.x - 4 || s.gy > view.y + view.h || s.gy + 50 < view.y) continue;
      const lv = signLv(s, t);
      if (lv > 0) refl(c, s.col, s.x + s.w / 2, s.gy, s.w, s.rl || 15 + s.h * 0.5, base * lv * 1.25, rv);
    }
    if (am.rain !== false) {
      const fl = HD.glow.frame;
      for (let i = 0; i < fl.length; i++) {
        const l = fl[i];
        if (!l.refl || (district && l.kind === 'static') || l.kind === 'sign') continue;
        const w = U.clamp(l.radius * 0.16, 5, 9);
        refl(c, hex(l.colour), l.x, l.y + 26, w, 18 + w, base * Math.min(1, l.a) * 0.85, rv);
      }
    }
    if (district) {
      // 건물의 불 켜진 창문도 짧게 비침
      for (let i = 0; i < z.buildings.length; i++) {
        const b = z.buildings[i];
        if (!b.lit) continue;
        refl(c, P.WARM, b.x * T + 9, (b.y + b.h) * T, 10, 12, base * 0.8, rv);
        refl(c, P.WARM, b.x * T + 39, (b.y + b.h) * T, 10, 12, base * 0.8, rv);
      }
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }

  // ================================================================== 비 (고화질): 가늘고 비스듬한 빗줄기 두 겹 + 바닥에 튀는 물
  const drops = [],
    splash = [];
  let rainW = 0,
    rainH = 0;
  function seedRain() {
    rainW = RN.vw;
    rainH = RN.vh;
    drops.length = 0;
    const n = Math.round(U.clamp((rainW * rainH) / 520, 70, 170));
    for (let i = 0; i < n; i++) drops.push({ x: Math.random() * (rainW + 50), y: Math.random() * rainH, s: 0.75 + Math.random() * 0.6, far: i % 3 === 0, end: Math.random() * rainH });
  }
  function rainHD(dt) {
    const ctx = RN.ctx;
    if (rainW !== RN.vw || rainH !== RN.vh) seedRain();
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? 'rgba(178,212,255,0.5)' : 'rgba(150,180,235,0.26)';
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        if (d.far !== !pass) continue;
        const v = (d.far ? 190 : 285) * d.s;
        d.y += v * dt;
        d.x -= v * 0.16 * dt;
        if (d.y > d.end || d.y > rainH) {
          if (!d.far && d.end < rainH && splash.length < 26) splash.push({ x: d.x, y: d.end, t: 0 });
          d.y = -8 - Math.random() * 30;
          d.x = Math.random() * (rainW + 50);
          d.end = d.far ? rainH + 9 : rainH * (0.12 + Math.random() * 0.95);
        }
        const x = HD.snap(d.x),
          y = HD.snap(d.y),
          n = d.far ? 1.5 : 2.5;
        ctx.fillRect(x, y, 0.5, n);
        ctx.fillRect(x - 0.5, y + n, 0.5, n);
        if (!d.far) ctx.fillRect(x - 1, y + n * 2, 0.5, 1.5);
      }
    }
    for (let i = splash.length - 1; i >= 0; i--) {
      const s = splash[i];
      s.t += dt;
      if (s.t > 0.26) {
        splash.splice(i, 1);
        continue;
      }
      const k = s.t / 0.26,
        r = 0.5 + k * 3,
        x = HD.snap(s.x),
        y = HD.snap(s.y);
      ctx.fillStyle = 'rgba(214,236,255,' + (0.62 * (1 - k)).toFixed(2) + ')';
      ctx.fillRect(x - r, y, 1, 0.5);
      ctx.fillRect(x + r - 0.5, y, 1, 0.5);
      if (k < 0.6) {
        ctx.fillRect(x - r * 0.5, y - 1 - k * 2, 0.5, 0.5);
        ctx.fillRect(x + r * 0.5, y - 1.5 - k * 2, 0.5, 0.5);
        ctx.fillRect(x, y - 0.5, 0.5, 0.5);
      }
    }
  }
  const rain0 = RN.pass.rain;
  RN.pass.rain = function (dt) {
    return HD.on ? rainHD(dt) : rain0(dt);
  };

  // ================================================================== 하늘을 가로지르는 배달 드론 · 쇠창살의 김 · 가로등 사이 전구줄 (전부 오브젝트 위에 그림)
  function droneSprite(v, f) {
    return HD.sprite('at:drone:' + v + ':' + f, 22, 20, function (b) {
      const box = v ? '#d9457c' : '#c9a22a',
        boxL = v ? '#f684ad' : YE,
        boxD = v ? '#a02d5a' : '#8a6a1a';
      R(b, 8, 5, 6, 3, MT);
      R(b, 8, 5, 6, 1, MTL);
      R(b, 12, 6, 2, 2, MTD);
      if (f) {
        R(b, 2, 3, 6, 1, MTL);
        R(b, 14, 3, 6, 1, MTL);
      } else {
        R(b, 3, 3, 4, 1, MT);
        R(b, 15, 3, 4, 1, MT);
      }
      S(b, 5, 4, MTD);
      S(b, 16, 4, MTD);
      R(b, 6, 5, 2, 1, MTD);
      R(b, 14, 5, 2, 1, MTD);
      R(b, 10, 8, 2, 2, '#11132a');
      S(b, 10, 8, CY);
      S(b, 8, 8, MTD);
      S(b, 13, 8, MTD);
      // 매달린 택배 상자
      S(b, 9, 10, MTD);
      S(b, 12, 10, MTD);
      R(b, 7, 11, 8, 6, box);
      R(b, 7, 11, 8, 1, boxL);
      R(b, 13, 12, 2, 5, boxD);
      R(b, 10, 11, 2, 6, P.WH);
      S(b, 8, 13, boxL);
    });
  }
  const drones = [];
  function spawnDrone(d, first) {
    d.dir = Math.random() < 0.5 ? 1 : -1;
    d.x = first ? Math.random() * 768 : d.dir > 0 ? -30 : 798;
    d.y = 44 + Math.random() * 290;
    d.v = 20 + Math.random() * 12;
    d.wait = first ? 0 : 6 + Math.random() * 16;
    d.kind = Math.random() < 0.5 ? 1 : 0;
    d.ph = Math.random() * 6;
  }
  for (let i = 0; i < 3; i++) {
    const d = {};
    spawnDrone(d, true);
    drones.push(d);
  }
  function stepDrones(dt) {
    for (let i = 0; i < drones.length; i++) {
      const d = drones[i];
      if (d.wait > 0) {
        d.wait -= dt;
        continue;
      }
      d.x += d.dir * d.v * dt;
      if (d.x < -40 || d.x > 808) spawnDrone(d, false);
    }
  }
  const droneY = (d, t) => d.y - 30 + Math.sin(t * 1.7 + d.ph) * 1.5;
  HD.glow.provider('district', function (z, push) {
    const t = RN.t;
    for (let i = 0; i < drones.length; i++) {
      const d = drones[i];
      if (d.wait > 0) continue;
      const on = Math.floor(t * 2.2 + d.ph) % 2 === 0;
      push({ x: d.x, y: droneY(d, t) + 3, radius: on ? 11 : 6, colour: on ? P.RD : CY, kind: 'fx', a: on ? 0.7 : 0.35 });
    }
  });
  const STRINGS = []; // 전구줄: { x0, y0, x1, y1, cv, bulbs: [[x, y, col]] }
  const BULBC = [PK, CY, YE, VI];
  function strings(z, d) {
    if (d.str) return d.str;
    const out = (d.str = []),
      rows = {};
    (z.lampSpots || []).forEach(function (q) {
      (rows[q[1]] = rows[q[1]] || []).push(q[0]);
    });
    Object.keys(rows).forEach(function (ry) {
      const xs = rows[ry].sort((a, b) => a - b),
        y = ry * T - 17.5;
      for (let i = 0; i + 1 < xs.length; i++) {
        const x0 = xs[i] * T + 8,
          x1 = xs[i + 1] * T + 8,
          len = x1 - x0,
          sag = 3 + len / 28,
          w = Math.round(len * 2),
          cv = G.canvas(w + 2, Math.ceil(sag * 2) + 8),
          g = cv.g,
          bulbs = [];
        g.fillStyle = '#05040c';
        for (let px = 0; px <= w; px++) {
          const k = px / w,
            yy = Math.round(Math.sin(k * Math.PI) * sag * 2);
          g.fillRect(px, yy, 1, 1);
          if (px % 2 === 0) g.fillRect(px, yy + 1, 1, 1);
        }
        const n = Math.max(2, Math.round(len / 14));
        for (let j = 1; j < n; j++) {
          const k = j / n,
            bx = Math.round(k * w),
            by = Math.round(Math.sin(k * Math.PI) * sag * 2);
          g.fillRect(bx, by + 1, 1, 2);
          g.fillStyle = '#2a2750';
          g.fillRect(bx - 1, by + 3, 3, 3);
          g.fillStyle = '#05040c';
          bulbs.push([x0 + bx / 2 - 0.5, y + by / 2 + 1.5, BULBC[(i + j) % 4]]);
        }
        out.push({ x: x0, y: y, cv: cv.c, bulbs: bulbs, x1: x1 });
      }
    });
    STRINGS.length = 0;
    out.forEach(s => STRINGS.push(s));
    return out;
  }
  function over(c, z, view) {
    const t = RN.t,
      d = prep(z),
      nf = NG.env.nf;
    // 전구줄
    const st = strings(z, d),
      lit = NG.flags.has('lamps');
    for (let i = 0; i < st.length; i++) {
      const s = st[i];
      if (s.x1 < view.x || s.x > view.x + view.w || s.y > view.y + view.h || s.y + 20 < view.y) continue;
      c.globalAlpha = 0.85;
      c.drawImage(s.cv, s.x, s.y, s.cv.width / 2, s.cv.height / 2);
      c.globalAlpha = 1;
      if (lit)
        for (let j = 0; j < s.bulbs.length; j++) {
          const q = s.bulbs[j];
          fr(c, q[2], q[0], q[1], 1.5, 1.5);
          fr(c, '#ffffff', q[0] + 0.5, q[1] + 0.5, 0.5, 0.5);
        }
    }
    // 쇠창살의 김: 각진 작은 덩이가 흔들리며 올라가다 사라짐
    for (let i = 0; i < GRATES.length; i++) {
      const gx = GRATES[i][0] + 6,
        gy = GRATES[i][1] + 2;
      if (gx < view.x - 20 || gx > view.x + view.w + 20 || gy < view.y - 4 || gy - 34 > view.y + view.h) continue;
      for (let k = 0; k < 8; k++) {
        const ph = (t * 0.3 + k / 8 + i * 0.21) % 1,
          x = HD.snap(gx + Math.sin(ph * 5 + k * 2.1 + i) * (1.5 + ph * 4) + (k % 3) - 1),
          y = HD.snap(gy - ph * 30),
          sz = 1 + ph * 2.5;
        c.globalAlpha = (1 - ph) * (ph < 0.1 ? ph * 10 : 1) * (0.2 + 0.1 * nf);
        fr(c, '#cdd6ff', x - sz / 2, y, HD.snap(sz), HD.snap(sz * 0.6));
        fr(c, '#cdd6ff', x - sz / 2 + 0.5, y - 0.5, HD.snap(sz * 0.7), HD.snap(sz * 0.6) + 1);
      }
    }
    c.globalAlpha = 1;
    // 드론: 바닥의 옅은 그림자 + 밤에는 아래로 비추는 가는 빛줄 + 깜빡이는 불
    stepDrones(fdt);
    for (let i = 0; i < drones.length; i++) {
      const dr = drones[i];
      if (dr.wait > 0 || dr.x < view.x - 16 || dr.x > view.x + view.w + 16 || dr.y < view.y - 4 || dr.y - 44 > view.y + view.h) continue;
      const y = droneY(dr, t),
        x = HD.snap(dr.x);
      c.fillStyle = 'rgba(5,4,16,0.22)';
      c.fillRect(x - 4, dr.y, 8, 1.5);
      c.fillRect(x - 3, dr.y - 0.5, 6, 2.5);
      if (nf > 0.1) {
        c.globalAlpha = 0.1 * nf;
        fr(c, P.RD, x, y + 9, 0.5, dr.y - y - 9);
        c.globalAlpha = 0.5 * nf;
        fr(c, P.RD, x - 1, dr.y + 0.5, 2.5, 0.5);
        c.globalAlpha = 1;
      }
      HD.blit(c, droneSprite(dr.kind, Math.floor(t * 14) % 2), x - 5.5, y - 3, dr.dir < 0);
      if (Math.floor(t * 2.2 + dr.ph) % 2 === 0) fr(c, '#ff9aa8', x + (dr.dir < 0 ? -1.5 : 1), y, 0.5, 0.5);
    }
  }
  // 조명 패스에서: 켜진 전구는 어둠 위에 다시 밝게 찍음 (작은 빛을 수십 개 더하는 것보다 훨씬 쌈)
  const glow0 = AT.glowPass;
  AT.glowPass = function (ctx, z, view, nf) {
    glow0(ctx, z, view, nf);
    if (z.id !== 'district' || !NG.flags.has('lamps') || nf < 0.05) return;
    const tw = RN.t;
    for (let i = 0; i < STRINGS.length; i++) {
      const s = STRINGS[i];
      if (s.x1 < view.x || s.x > view.x + view.w || s.y > view.y + view.h || s.y + 20 < view.y) continue;
      for (let j = 0; j < s.bulbs.length; j++) {
        const q = s.bulbs[j],
          x = q[0] - view.x,
          y = q[1] - view.y;
        ctx.globalAlpha = nf * (0.75 + 0.25 * Math.sin(tw * 2 + i + j * 1.7));
        fr(ctx, q[2], x, y, 1.5, 1.5);
        ctx.globalAlpha *= 0.3;
        fr(ctx, q[2], x - 1, y - 0.5, 3.5, 2.5);
        fr(ctx, q[2], x - 0.5, y - 1, 2.5, 3.5);
      }
    }
    ctx.globalAlpha = 1;
  };

  function install2() {
    const g0 = RN.pass.ground;
    RN.pass.ground = function (c, z, view) {
      if (g0) g0(c, z, view);
      if (HD.on) ground(c, z, view);
    };
    const dist = NG.zones.defs && NG.zones.defs.district;
    if (dist) {
      const over0 = dist.drawOver;
      dist.drawOver = function (c, z, view) {
        if (over0) over0.call(this, c, z, view);
        if (HD.on) over(c, z, view);
      };
    }
  }
  NG.events.on('boot', install2);

  // ================================================================== 건물 앞면의 빈 곳 꾸미기: 실외기(물방울)·배관·포스터·스티커·계량기 (건물 그림 위에 덧그림, 문·창문·간판 자리는 건드리지 않음)
  const DRESS = {
    home: { ac: 0, post: [CY, YE, 1], pipe: 1 },
    bori: { ac: 1, post: [YE, '#2a305c', 3], pipe: 0 },
    miyu: { ac: 0, post: [PK, P.WH, 2], pipe: 1 },
    nut: { ac: 1, post: ['#39cdbb', '#1a1038', 4], pipe: 0 },
    halmae: { ac: -1, post: [P.GR, PK, 5], pipe: 1, flowers: 1 },
    jijik: { ac: 0, post: [VI, YE, 6], pipe: 1 },
    shop: { ac: -1, pipe: 0 }
  };
  function dressSprite(id) {
    const q = DRESS[id];
    return HD.sprite(
      'at:dress:' + id,
      96,
      96,
      function (b) {
        const DK = '#06050f';
        // 빗물 홈통 (한쪽 모서리)
        const px = q.pipe ? 91 : 2;
        R(b, px, 12, 3, 82, MTD);
        R(b, px, 12, 1, 82, '#565f8e');
        R(b, px + 2, 12, 1, 82, '#262b4c');
        for (let y = 20; y < 90; y += 22) {
          R(b, px - 1, y, 5, 2, '#262b4c');
          R(b, px - 1, y, 5, 1, MT);
        }
        R(b, px - 1, 92, 5, 2, '#262b4c');
        if (id === 'shop') return;
        const side = function (left) {
          return left ? 5 : 67;
        };
        // 실외기 (창문 아래)
        if (q.ac >= 0) {
          const x = side(q.ac === 0) + 1,
            y = 52;
          R(b, x - 1, y - 1, 24, 16, DK);
          R(b, x, y, 22, 14, MTD);
          R(b, x, y, 22, 1, MT);
          R(b, x, y, 1, 14, '#565f8e');
          R(b, x + 18, y + 1, 4, 13, '#2c3358');
          R(b, x + 2, y + 2, 13, 10, '#1c2140');
          for (let i = 0; i < 5; i++) R(b, x + 3, y + 3 + i * 2, 11, 1, '#55608a');
          R(b, x + 8, y + 2, 1, 10, '#2c3358');
          S(b, x + 19, y + 3, P.RD);
          S(b, x + 19, y + 6, '#55608a');
          R(b, x + 2, y + 15, 2, 3, '#262b4c');
          R(b, x + 18, y + 15, 2, 3, '#262b4c');
          R(b, x + 6, y + 15, 1, 26, '#1e2a4a'); // 물 자국
        }
        // 반대쪽: 포스터·스티커·계량기
        const x0 = side(q.ac !== 0) + 2,
          c1 = q.post[0],
          c2 = q.post[1],
          kind = q.post[2];
        R(b, x0 - 1, 51, 14, 20, DK);
        R(b, x0, 52, 12, 18, c1);
        R(b, x0, 52, 12, 1, mix(c1, '#ffffff', 0.4));
        R(b, x0 + 10, 53, 2, 17, mix(c1, '#000000', 0.25));
        const cx = x0 + 5,
          cy = 59;
        if (kind === 1) {
          // 별
          R(b, cx - 2, cy - 1, 5, 2, c2);
          R(b, cx - 1, cy - 2, 3, 4, c2);
          S(b, cx, cy - 3, c2);
          S(b, cx - 2, cy + 2, c2);
          S(b, cx + 2, cy + 2, c2);
        } else if (kind === 2) {
          // 고양이 얼굴
          R(b, cx - 3, cy - 1, 7, 4, c2);
          S(b, cx - 3, cy - 2, c2);
          S(b, cx + 3, cy - 2, c2);
          S(b, cx - 1, cy, DK);
          S(b, cx + 1, cy, DK);
        } else if (kind === 3) {
          // 택배 상자
          R(b, cx - 3, cy - 2, 7, 6, c2);
          R(b, cx - 3, cy - 2, 7, 1, '#444e88');
          R(b, cx, cy - 2, 1, 6, P.WH);
        } else if (kind === 4) {
          // 톱니
          R(b, cx - 2, cy - 2, 5, 5, c2);
          S(b, cx, cy - 3, c2);
          S(b, cx, cy + 3, c2);
          S(b, cx - 3, cy, c2);
          S(b, cx + 3, cy, c2);
          S(b, cx, cy, c1);
        } else if (kind === 5) {
          // 꽃
          R(b, cx - 1, cy - 3, 3, 3, c2);
          S(b, cx, cy - 2, YE);
          R(b, cx, cy, 1, 4, '#2f6a4a');
          S(b, cx - 1, cy + 2, '#2f6a4a');
          S(b, cx + 1, cy + 1, '#2f6a4a');
        } else {
          // 음표
          R(b, cx + 1, cy - 3, 1, 6, c2);
          R(b, cx - 1, cy + 2, 3, 2, c2);
          R(b, cx + 2, cy - 3, 2, 1, c2);
          S(b, cx + 3, cy - 2, c2);
        }
        R(b, x0 + 2, 65, 8, 1, mix(c1, '#000000', 0.4));
        R(b, x0 + 2, 67, 5, 1, mix(c1, '#000000', 0.4));
        S(b, x0 + 11, 69, mix(c1, '#000000', 0.55));
        // 계량기 + 작은 스티커
        R(b, x0 + 14, 60, 9, 12, DK);
        R(b, x0 + 15, 61, 7, 10, '#3b3862');
        R(b, x0 + 15, 61, 7, 1, '#565f8e');
        R(b, x0 + 16, 63, 5, 3, '#11132a');
        S(b, x0 + 17, 64, P.GR);
        S(b, x0 + 19, 64, YE);
        R(b, x0 + 18, 71, 1, 6, '#262b4c');
        R(b, x0 + 3, 76, 6, 5, kind % 2 ? PK : YE);
        R(b, x0 + 3, 76, 6, 1, P.WH);
        S(b, x0 + 5, 78, DK);
        R(b, x0 + 12, 80, 5, 4, CY);
        S(b, x0 + 13, 81, DK);
        if (q.flowers) {
          // 창문 아래 꽃 상자
          [5, 67].forEach(function (fx) {
            R(b, fx, 44, 22, 4, '#6a4a34');
            R(b, fx, 44, 22, 1, '#8a6a4a');
            for (let i = 0; i < 5; i++) {
              R(b, fx + 2 + i * 4, 41, 2, 3, '#2f8a5a');
              S(b, fx + 2 + i * 4, 40, i % 2 ? PK : YE);
            }
          });
        }
      },
      { outline: false }
    );
  }
  AT.dressBuilding = function (c, b, t) {
    const q = DRESS[b.id];
    if (!q) return;
    const X = b.x * T,
      Y = b.y * T;
    HD.blit(c, dressSprite(b.id), X, Y);
    if (q.ac >= 0) {
      // 실외기 물방울
      const dx = X + (q.ac === 0 ? 6 : 68) / 2 + 3,
        dy = Y + 34,
        ph = (t * 0.5 + b.x * 0.31) % 1;
      if (ph < 0.6) fr(c, '#7ab8ff', dx, dy, 0.5, ph > 0.35 ? 1 : 0.5);
      else {
        const k = (ph - 0.6) / 0.4,
          y = dy + 1 + k * k * 12.5;
        fr(c, '#9fd0ff', dx, Math.min(y, Y + 47), 0.5, 1);
      }
      if (Math.floor(t * 1.2 + b.x) % 3 === 0) fr(c, '#ff9aa8', dx + 6.5, Y + 27.5, 0.5, 0.5);
    }
  };
  // 시험용: 바닥 젖은 정도를 바로 정함
  AT.setWet = function (v) {
    wet = v;
  };
})();
