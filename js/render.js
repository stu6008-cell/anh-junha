// 반짝골 일기 — render.js : 캔버스 크기·카메라, 타일/바닥/오브젝트(y 정렬)/캐릭터 그리기, 낮밤 조명과 발광, 젖은 반사, 비, 말풍선·짓기 유령
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    T = NG.T,
    W = NG.world,
    Z = NG.zones,
    G = NG.gfx,
    px = G.px,
    P = NG.PAL,
    PR = NG.props;
  const R = (NG.render = { S: 3, Q: 1, vw: 320, vh: 180, cam: { x: 0, y: 0 }, t: 0 }); // S = 아트 픽셀 하나의 CSS 크기, Q = 아트 픽셀 하나의 캔버스 픽셀 수 (고화질 2, 기본 1)
  const HD = G.hd;
  const lift = id => (G.charLift ? G.charLift(id) : 0); // HD 캐릭터는 키가 5px 더 큼
  const cv = document.getElementById('cv'),
    ctx = cv.getContext('2d');
  const dark = G.canvas(4, 4);
  let view = { x: 0, y: 0, w: 320, h: 180 };
  const frameLights = []; // 이번 프레임에만 쓰는 빛 (R.addLight)
  const drawList = [],
    visObjs = [];
  const rain = [],
    splashes = [];

  R.resize = function () {
    const iw = Math.max(200, window.innerWidth),
      ih = Math.max(200, window.innerHeight);
    // 고운 픽셀(아트 픽셀의 절반) 하나가 기기 픽셀 d 개에 딱 맞도록 배율을 정함 → 어느 화질에서도 도트가 고르게 보임
    const dpr = window.devicePixelRatio || 1,
      d = Math.max(Math.ceil(dpr - 0.01), Math.round((Math.min(iw, ih) * dpr) / 380));
    R.S = (2 * d) / dpr;
    R.Q = HD && HD.on ? 2 : 1;
    R.vw = Math.ceil(iw / R.S);
    R.vh = Math.ceil(ih / R.S);
    cv.width = R.vw * R.Q;
    cv.height = R.vh * R.Q;
    cv.style.width = R.vw * R.S + 'px';
    cv.style.height = R.vh * R.S + 'px';
    dark.c.width = R.vw * R.Q;
    dark.c.height = R.vh * R.Q;
    ctx.imageSmoothingEnabled = false;
    dark.g.imageSmoothingEnabled = R.Q === 1; // 고화질에서는 256px 발광 그림을 보간 없이 씀 (느린 기기 배려)
    rain.length = 0;
    for (let i = 0; i < 90; i++) rain.push({ x: Math.random() * (R.vw + 60), y: Math.random() * R.vh, s: 0.8 + Math.random() * 0.5 });
    R.snap();
    if (HD && HD.onResize) HD.onResize();
  };
  R.view = () => view;
  R.addLight = function (x, y, c, r, a, refl) {
    frameLights.push({ x: x, y: y, c: c, r: r, a: a == null ? 0.8 : a, refl: !!refl });
  }; // 세계 좌표. 매 프레임 다시 불러야 함
  R.toScreen = (x, y) => [(x - view.x) * R.S, (y - view.y) * R.S];

  function camTarget() {
    const z = Z.cur,
      p = NG.player;
    if (!z) return [0, 0];
    const zw = z.w * T,
      zh = z.h * T;
    let tx, ty;
    if (NG.ui.titleOpen) {
      const span = Math.max(0, zw - R.vw);
      tx = span * (0.5 + 0.5 * Math.sin(R.t * 0.045));
      ty = 20 * T - R.vh / 2;
    } else {
      tx = p.x - R.vw / 2;
      ty = p.y - 10 - R.vh / 2;
    }
    tx = zw <= R.vw ? (zw - R.vw) / 2 : U.clamp(tx, 0, zw - R.vw);
    ty = zh <= R.vh ? (zh - R.vh) / 2 : U.clamp(ty, 0, zh - R.vh);
    return [tx, ty];
  }
  R.snap = function () {
    const t = camTarget();
    R.cam.x = t[0];
    R.cam.y = t[1];
    view = { x: Math.round(t[0] * R.Q) / R.Q, y: Math.round(t[1] * R.Q) / R.Q, w: R.vw, h: R.vh };
  };

  // ------------------------------------------------------------------ 낮밤
  const KEYS = [
    [0, '#0b0d2a', 0.62],
    [4, '#0b0d2a', 0.62],
    [5, '#2a2a5a', 0.42],
    [6, '#ff9a76', 0.2],
    [9, '#6a7ab0', 0.05],
    [16, '#6a7ab0', 0.05],
    [18, '#ff6a4a', 0.2],
    [20, '#1a1440', 0.5],
    [23, '#0b0d2a', 0.62],
    [24, '#0b0d2a', 0.62]
  ];
  R.ambient = function (z) {
    const am = z.def.ambient || {};
    if (am.light)
      return { color: am.light.color || '#0b0d2a', alpha: am.light.alpha == null ? 0.5 : am.light.alpha, nf: am.light.nf == null ? 1 : am.light.nf };
    const h = NG.time.hf() % 24;
    let i = 0;
    while (i < KEYS.length - 2 && h >= KEYS[i + 1][0]) i++;
    const a = KEYS[i],
      b = KEYS[i + 1],
      k = U.clamp((h - a[0]) / Math.max(0.001, b[0] - a[0]), 0, 1);
    let alpha = U.lerp(a[2], b[2], k),
      color = G.mix(a[1], b[1], k);
    const nf = U.clamp((alpha - 0.12) / 0.38, 0, 1);
    if (NG.state.rain && am.rain !== false) {
      alpha = Math.min(0.7, alpha + 0.09);
      color = G.mix(color, '#20304a', 0.35);
    }
    return { color: color, alpha: alpha, nf: nf };
  };

  // ------------------------------------------------------------------ 캐릭터
  function drawTool(p) {
    const a = p.anim;
    if (!a) return;
    const d = NG.DIRS[p.dir],
      k = Math.min(1, p.animT / a.dur),
      x = Math.round(p.x),
      y = Math.round(p.y) - 8;
    if (a.type === 'net') {
      const base = Math.atan2(d[1], d[0]),
        ang = base - 1.2 + k * 2.4,
        hx = x + Math.cos(ang) * 14,
        hy = y + Math.sin(ang) * 12;
      for (let i = 3; i < 11; i += 2) px(ctx, '#c8a070', x + Math.cos(ang) * i, y + Math.sin(ang) * i * 0.86, 2, 2);
      px(ctx, '#f4f0ff', hx - 3, hy - 3, 7, 1);
      px(ctx, '#f4f0ff', hx - 3, hy + 3, 7, 1);
      px(ctx, '#f4f0ff', hx - 3, hy - 3, 1, 7);
      px(ctx, '#f4f0ff', hx + 3, hy - 3, 1, 7);
      ctx.globalAlpha = 0.4;
      px(ctx, '#9fe8ff', hx - 2, hy - 2, 5, 5);
      ctx.globalAlpha = 1;
    } else if (a.type === 'hit') {
      const sw = Math.sin(k * Math.PI),
        hx = x + d[0] * (6 + sw * 5),
        hy = y + d[1] * (6 + sw * 5) - (1 - sw) * 5;
      px(ctx, '#8a8fa8', hx - 1, hy - 1, 3, 6);
      px(ctx, '#c8d0e0', hx - 2, hy - 3, 5, 3);
      px(ctx, '#3d3c5c', hx, hy - 3, 1, 2);
      if (k > 0.4 && k < 0.8) {
        px(ctx, P.yellow, hx + d[0] * 4 - 2, hy + d[1] * 4 - 2, 1, 1);
        px(ctx, '#ffffff', hx + d[0] * 5 + 2, hy + d[1] * 5, 1, 1);
        px(ctx, P.yellow, hx + d[0] * 3, hy + d[1] * 3 + 3, 1, 1);
      }
    } else if (a.type === 'pull' || a.type === 'pick') {
      px(ctx, '#f4e3c8', x + d[0] * 7 - 1, y + d[1] * 6 + 3 - Math.round(Math.sin(k * Math.PI) * 3), 2, 2);
    }
  }
  function drawFishing(p) {
    const F = NG.fishing;
    if (!F.active) return;
    const d = NG.DIRS[p.dir],
      x0 = Math.round(p.x) + d[0] * 5,
      y0 = Math.round(p.y) - 12,
      tipx = x0 + d[0] * 6 + (d[0] === 0 ? 4 : 0),
      tipy = y0 - 6;
    for (let i = 0; i <= 5; i++) px(ctx, '#c8a070', Math.round(U.lerp(x0, tipx, i / 5)), Math.round(U.lerp(y0 + 4, tipy, i / 5)), 1, 1);
    if (F.phase === 'cast') return;
    let by = F.by + (F.dip > 0 ? 1 : 0) + Math.round(Math.sin(R.t * 3) * 0.6);
    const n = 9;
    ctx.globalAlpha = 0.6;
    for (let i = 1; i < n; i++) {
      const k = i / n;
      px(ctx, '#e6eeff', Math.round(U.lerp(tipx, F.bx, k)), Math.round(U.lerp(tipy, by, k) + Math.sin(k * Math.PI) * 4), 1, 1);
    }
    ctx.globalAlpha = 1;
    if (F.phase === 'bite') {
      const r = 3 + ((F.t * 18) % 6);
      ctx.globalAlpha = 0.8;
      px(ctx, '#e6f6ff', F.bx - r, by + 1, 2, 1);
      px(ctx, '#e6f6ff', F.bx + r - 1, by + 1, 2, 1);
      px(ctx, '#e6f6ff', F.bx - 1, by - r / 2, 2, 1);
      ctx.globalAlpha = 1;
      px(ctx, '#ff5a5a', F.bx - 1, by + 1, 3, 1);
    } else {
      px(ctx, '#ffffff', F.bx - 1, by - 2, 3, 2);
      px(ctx, '#ff5a5a', F.bx - 1, by, 3, 2);
      if (F.dip > 0) {
        ctx.globalAlpha = 0.6;
        px(ctx, '#c8e8ff', F.bx - 4, by + 1, 2, 1);
        px(ctx, '#c8e8ff', F.bx + 3, by + 1, 2, 1);
        ctx.globalAlpha = 1;
      }
    }
  }
  function drawPlayer() {
    const p = NG.player;
    let x = p.x;
    if (p.anim && p.anim.type === 'shake') x += Math.sin(p.animT * 50) > 0 ? 1 : -1;
    G.shadow(ctx, x, p.y, 9);
    if (p.dir === 3) {
      R.pass.tool(p);
      R.pass.fishing(p);
    }
    G.drawChar(ctx, p.sprite(), x, p.y, p.dir, p.frame);
    if (p.dir !== 3) {
      R.pass.tool(p);
      R.pass.fishing(p);
    }
  }
  function drawNpc(n) {
    G.shadow(ctx, n.x, n.y, 9);
    G.drawChar(ctx, n.sprite, n.x, n.y, n.dir || 0, n.frame || 0);
    if (NG.env.rain && n.kind === 'resident') {
      const c = G.col(n.def.color || 'pink'),
        x = Math.round(n.x),
        y = Math.round(n.y) - 24 - lift(n.sprite);
      px(ctx, c, x - 6, y + 1, 13, 2);
      px(ctx, c, x - 4, y, 9, 1);
      px(ctx, G.shade(c, 0.7), x - 6, y + 3, 13, 1);
      px(ctx, '#c8d0e0', x + 5, y + 3, 1, 9);
    }
  }
  function drawBugEnt(b) {
    const hov = b.it.fly ? 6 + Math.sin(b.t * 5) * 2 : 0;
    ctx.fillStyle = 'rgba(8,8,20,0.28)';
    ctx.fillRect(Math.round(b.x) - 2, Math.round(b.y) + 2, 5, 2);
    G.drawBug(ctx, b.id, b.x, b.y - hov, b.t, b.face);
  }

  // ------------------------------------------------------------------ 빛 모으기
  const L = [];
  function pushLight(x, y, c, r, a, refl, seed, mode, kind) {
    if (a <= 0.01) return;
    if (x + r < view.x - 12 || x - r > view.x + view.w + 12 || y + r + 60 < view.y || y - r > view.y + view.h) return;
    let f = 0.88 + 0.12 * Math.sin(R.t * 3 + (seed || x) * 0.37);
    if (mode === 'buzz' && U.hash(Math.floor(R.t * 11), (seed || x) | 0, 3) < 0.05) f *= 0.25;
    if (mode === 2 && Math.sin(R.t * 9 + x) < -0.6) f *= 0.15;
    L.push({ x: x - view.x, y: y - view.y, c: c === 'rainbow' ? G.rainbow(R.t) : c, r: r, a: a * f, refl: refl, wx: x, wy: y, kind: kind || 'light' });
  }
  function collectLights(z) {
    L.length = 0;
    const sl = z.lights;
    for (let i = 0; i < sl.length; i++) {
      const l = sl[i];
      if (l.flag && !NG.flags.has(l.flag)) continue;
      if (l.on && !l.on()) continue;
      pushLight(l.x, l.y, l.c, l.r, l.a == null ? 0.8 : l.a, l.refl, i * 7.3, l.buzz ? 'buzz' : 0, l.kind || 'static');
    }
    for (let i = 0; i < visObjs.length; i++) {
      const v = visObjs[i],
        k = v.k;
      if (!k.light) continue;
      const ls = k.light(v.o, z);
      if (!ls) continue;
      if (Array.isArray(ls)) {
        for (let j = 0; j < ls.length; j++)
          pushLight(
            v.x + ls[j].x,
            v.y + ls[j].y,
            ls[j].c,
            ls[j].r,
            ls[j].a == null ? 0.8 : ls[j].a,
            ls[j].refl,
            v.x + j,
            ls[j].flick || 0,
            ls[j].kind || 'obj'
          );
      } else
        pushLight(
          v.x + (ls.x == null ? 8 : ls.x),
          v.y + (ls.y == null ? 0 : ls.y),
          ls.c,
          ls.r,
          ls.a == null ? 0.8 : ls.a,
          ls.refl,
          v.x,
          ls.flick || 0,
          ls.kind || 'obj'
        );
    }
    z.floors.forEach(function (id, i) {
      const pl = NG.item(id).place;
      if (pl && pl.glow) pushLight((i % z.w) * T + 8, Math.floor(i / z.w) * T + 8, pl.glow.c, pl.glow.r, 0.4, false, i, 0, 'floor');
    });
    if (!NG.ui.titleOpen) {
      const p = NG.player;
      pushLight(p.x, p.y - 8, '#cfd8ff', 40, 0.5, false, 1, 0, 'player');
    }
    const zid = z.id;
    for (let i = 0; i < NG.npcs.length; i++) {
      const n = NG.npcs[i];
      if (n.zone !== zid || n.hidden) continue;
      pushLight(n.x, n.y - 9, (n.def && n.def.color) || 'cyan', 16, 0.42, false, i + 3, 0, 'npc');
    }
    if (z.def.bugs)
      for (let i = 0; i < NG.bugs.list.length; i++) {
        const b = NG.bugs.list[i];
        pushLight(b.x, b.y - (b.it.fly ? 6 : 0), b.it.glow || 'yellow', b.id === 'b_firefly' || b.id === 'b_moth' ? 14 : 9, 0.75, false, i + 9, 0, 'bug');
      }
    if (z.def.dynLights)
      z.def.dynLights(z, function (x, y, c, r, a, refl) {
        pushLight(x, y, c, r, a == null ? 0.8 : a, refl, x, 0, 'dyn');
      });
    // 빛 목록 약속(HD.glow)으로 등록된 발광원
    if (HD)
      HD.glow.each(z, function (s) {
        pushLight(s.x, s.y, s.colour, s.radius, s.a == null ? 0.8 : s.a, s.refl, s.x * 0.37 + s.y, s.flick || 0, s.kind || 'prop');
      });
    for (let i = 0; i < frameLights.length; i++) {
      const l = frameLights[i];
      pushLight(l.x, l.y, l.c, l.r, l.a, l.refl, l.x, 0, 'fx');
    }
    frameLights.length = 0;
    if (HD) {
      // 지난 프레임의 빛 목록 (세계 좌표) — 젖은 바닥 반사 등 다른 패스가 읽음
      const fr = HD.glow.frame;
      fr.length = 0;
      for (let i = 0; i < L.length; i++) fr.push({ x: L[i].wx, y: L[i].wy, radius: L[i].r, colour: L[i].c, kind: L[i].kind, a: L[i].a, refl: !!L[i].refl });
    }
  }
  R.collectLights = collectLights;
  R.lights = () => L; // 화면 좌표(x, y) + 세계 좌표(wx, wy) 의 이번 프레임 빛
  function lighting(z, amb) {
    const nf = amb.nf,
      wet = NG.env.rain;
    collectLights(z);
    if (amb.alpha > 0.01) {
      const g = dark.g;
      g.setTransform(R.Q, 0, 0, R.Q, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      g.clearRect(0, 0, R.vw, R.vh);
      g.fillStyle = G.rgba(amb.color, amb.alpha);
      g.fillRect(0, 0, R.vw, R.vh);
      if (nf > 0.02) {
        g.globalCompositeOperation = 'destination-out';
        const w = R.Q > 1 && G.glowHD ? G.glowHD('#ffffff') : G.glow('#ffffff');
        for (let i = 0; i < L.length; i++) {
          const l = L[i],
            r = l.r * 1.25;
          g.globalAlpha = Math.min(1, l.a * 0.8 * nf);
          g.drawImage(w, l.x - r, l.y - r, r * 2, r * 2);
        }
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1;
      }
      ctx.drawImage(dark.c, 0, 0, R.vw, R.vh); // 어둠 층도 화면과 같은 해상도 → 1:1 로 덮음
    }
    ctx.globalCompositeOperation = 'lighter';
    const k = 0.1 + 0.5 * nf;
    for (let i = 0; i < L.length; i++) {
      const l = L[i];
      G.drawGlow(ctx, l.x, l.y, l.c, l.r, l.a * k);
      if (l.refl && nf > 0.05) {
        ctx.globalAlpha = Math.min(1, (wet ? 0.34 : 0.13) * nf * l.a);
        ctx.drawImage(R.Q > 1 && G.glowHD ? G.glowHD(l.c) : G.glow(l.c), l.x - 10, l.y + 8, 20, 54);
        ctx.globalAlpha = 1;
      }
    }
    // 밤 물결에 비친 네온
    if (nf > 0.2 && !(z.def.ambient && z.def.ambient.light)) {
      const x0 = Math.floor(view.x / T),
        x1 = Math.floor((view.x + view.w) / T),
        y0 = Math.floor(view.y / T),
        y1 = Math.floor((view.y + view.h) / T);
      for (let ty = y0; ty <= y1; ty++)
        for (let tx = x0; tx <= x1; tx++) {
          if (!W.inb(z, tx, ty)) continue;
          const td = NG.tiles.defs[z.tiles[ty * z.w + tx]];
          if (!td.water) continue;
          const h = U.hash(tx, ty, 5);
          if (h > 0.17) continue;
          ctx.globalAlpha = nf * (0.25 + 0.2 * Math.sin(R.t * 2 + tx));
          px(ctx, h < 0.085 ? P.pink : P.cyan, tx * T - view.x + 2 + Math.floor((R.t * 6 + tx * 5) % 8), ty * T - view.y + 4 + Math.floor(h * 60), 5, 1);
        }
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  function drawRain(dt) {
    ctx.fillStyle = 'rgba(159,216,255,0.42)';
    for (let i = 0; i < rain.length; i++) {
      const d = rain[i];
      d.y += 270 * d.s * dt;
      d.x -= 42 * d.s * dt;
      if (d.y > R.vh) {
        d.y = -8;
        d.x = Math.random() * (R.vw + 60);
        if (splashes.length < 14) splashes.push({ x: Math.random() * R.vw, y: Math.random() * R.vh, t: 0 });
      }
      ctx.fillRect(d.x | 0, d.y | 0, 1, 4);
      ctx.fillRect((d.x | 0) - 1, (d.y | 0) + 4, 1, 3);
    }
    ctx.fillStyle = 'rgba(200,232,255,0.5)';
    for (let i = splashes.length - 1; i >= 0; i--) {
      const s = splashes[i];
      s.t += dt;
      if (s.t > 0.22) {
        splashes.splice(i, 1);
        continue;
      }
      const r = 1 + s.t * 12;
      ctx.fillRect((s.x - r) | 0, s.y | 0, 1, 1);
      ctx.fillRect((s.x + r) | 0, s.y | 0, 1, 1);
      ctx.fillRect(s.x | 0, (s.y - 1) | 0, 1, 1);
    }
  }

  // ------------------------------------------------------------------ 말풍선·표시
  function bubble(x, y, kind) {
    x = Math.round(x);
    y = Math.round(y + Math.sin(R.t * 4) * 1.2);
    px(ctx, '#0b0d1a', x - 5, y - 11, 11, 11);
    px(ctx, '#ffffff', x - 4, y - 12, 9, 13);
    px(ctx, '#ffffff', x - 5, y - 11, 11, 10);
    px(ctx, '#ffffff', x - 1, y + 1, 3, 1);
    px(ctx, '#ffffff', x, y + 2, 1, 1);
    if (kind === '!') {
      px(ctx, P.pink, x - 1, y - 10, 2, 6);
      px(ctx, P.pink, x - 1, y - 3, 2, 2);
    } else if (kind === '✔') {
      px(ctx, '#2fb86a', x - 3, y - 6, 1, 2);
      px(ctx, '#2fb86a', x - 2, y - 5, 1, 2);
      px(ctx, '#2fb86a', x - 1, y - 4, 1, 2);
      px(ctx, '#2fb86a', x, y - 5, 1, 2);
      px(ctx, '#2fb86a', x + 1, y - 6, 1, 2);
      px(ctx, '#2fb86a', x + 2, y - 7, 1, 2);
      px(ctx, '#2fb86a', x + 3, y - 8, 1, 2);
    } else if (kind === '♥') {
      px(ctx, P.pink, x - 3, y - 9, 3, 3);
      px(ctx, P.pink, x + 1, y - 9, 3, 3);
      px(ctx, P.pink, x - 3, y - 7, 7, 2);
      px(ctx, P.pink, x - 2, y - 5, 5, 1);
      px(ctx, P.pink, x - 1, y - 4, 3, 1);
      px(ctx, P.pink, x, y - 3, 1, 1);
    } else {
      px(ctx, '#5a5f78', x - 3, y - 6, 1, 1);
      px(ctx, '#5a5f78', x, y - 6, 1, 1);
      px(ctx, '#5a5f78', x + 3, y - 6, 1, 1);
    }
  }
  function overlays(z) {
    const zid = z.id,
      p = NG.player;
    for (let i = 0; i < NG.npcs.length; i++) {
      const n = NG.npcs[i];
      if (n.zone !== zid || n.hidden) continue;
      if (n.emote) bubble(n.x, n.y - 25 - lift(n.sprite), n.emote);
      if (n.perform) {
        for (let k = 0; k < 2; k++) {
          const ph = (R.t * 0.6 + k * 0.5) % 1,
            x = Math.round(n.x + 8 + k * 5 + Math.sin(ph * 6) * 2),
            y = Math.round(n.y - 18 - lift(n.sprite) - ph * 14);
          ctx.globalAlpha = 1 - ph;
          px(ctx, k ? P.pink : P.cyan, x, y, 1, 5);
          px(ctx, k ? P.pink : P.cyan, x - 2, y + 3, 3, 2);
          px(ctx, k ? P.pink : P.cyan, x + 1, y, 2, 1);
        }
        ctx.globalAlpha = 1;
      }
    }
    if (NG.ui.titleOpen) return;
    const F = NG.fishing;
    if (F.active && F.phase === 'bite') {
      const x = Math.round(p.x),
        y = Math.round(p.y) - 26 - lift(p.sprite()) - Math.round(Math.abs(Math.sin(R.t * 14)) * 2);
      px(ctx, '#0b0d1a', x - 3, y - 9, 6, 13);
      px(ctx, P.yellow, x - 2, y - 8, 4, 7);
      px(ctx, P.yellow, x - 2, y, 4, 3);
      px(ctx, '#ffffff', x - 2, y - 8, 1, 3);
    }
    if (p.sneak && p.moving) {
      const sy = Math.round(p.y) - 25 - lift(p.sprite());
      px(ctx, '#e6eeff', Math.round(p.x) - 4, sy, 1, 1);
      px(ctx, '#e6eeff', Math.round(p.x), sy, 1, 1);
      px(ctx, '#e6eeff', Math.round(p.x) + 4, sy, 1, 1);
    }
    // 짓기 유령 / 대상 표시
    const t = NG.act.last;
    if (NG.build.active) {
      const b = NG.build.target(),
        x = b.tx * T,
        y = b.ty * T,
        col = b.ok ? '#7dff8a' : '#ff5a5a';
      if (b.mode === 'place' && b.ok) {
        ctx.globalAlpha = 0.6;
        const pl = b.item.place;
        if (pl.type === 'floor' || pl.type === 'soil') {
          const f = PR.floor(b.item.id);
          if (f) ctx.drawImage(f, x, y, T, T);
        } else if (PR.art[pl.art]) PR.art[pl.art](ctx, x, y, R.t, { id: b.item.id }, z);
        ctx.globalAlpha = 1;
      }
      ctx.globalAlpha = 0.22 + 0.1 * Math.sin(R.t * 6);
      px(ctx, col, x, y, T, T);
      ctx.globalAlpha = 1;
      px(ctx, col, x, y, 5, 1);
      px(ctx, col, x, y, 1, 5);
      px(ctx, col, x + 11, y, 5, 1);
      px(ctx, col, x + 15, y, 1, 5);
      px(ctx, col, x, y + 15, 5, 1);
      px(ctx, col, x, y + 11, 1, 5);
      px(ctx, col, x + 11, y + 15, 5, 1);
      px(ctx, col, x + 15, y + 11, 1, 5);
    } else if (t && t.tx != null && (t.type === 'obj' || t.type === 'landmark' || t.type === 'soil') && !NG.ui.isBlocking()) {
      const o = t.obj,
        w = ((o && o.w) || 1) * T,
        h = ((o && o.h) || 1) * T,
        x = t.tx * T,
        y = t.ty * T,
        k = Math.round(Math.sin(R.t * 5) * 0.8);
      ctx.globalAlpha = 0.85;
      const c = '#ffffff';
      px(ctx, c, x - 1 - k, y - 1 - k, 4, 1);
      px(ctx, c, x - 1 - k, y - 1 - k, 1, 4);
      px(ctx, c, x + w - 3 + k, y - 1 - k, 4, 1);
      px(ctx, c, x + w + k, y - 1 - k, 1, 4);
      px(ctx, c, x - 1 - k, y + h + k, 4, 1);
      px(ctx, c, x - 1 - k, y + h - 3 + k, 1, 4);
      px(ctx, c, x + w - 3 + k, y + h + k, 4, 1);
      px(ctx, c, x + w + k, y + h - 3 + k, 1, 4);
      ctx.globalAlpha = 1;
    }
  }

  // ------------------------------------------------------------------ 한 프레임
  R.draw = function (dt) {
    const s = NG.state,
      z = Z.cur;
    R.t += dt;
    NG.env.t = R.t;
    if (!s || !z) {
      ctx.setTransform(R.Q, 0, 0, R.Q, 0, 0);
      ctx.fillStyle = P.ink;
      ctx.fillRect(0, 0, R.vw, R.vh);
      return;
    }
    const ct = camTarget(),
      kk = Math.min(1, dt * 9);
    R.cam.x += (ct[0] - R.cam.x) * kk;
    R.cam.y += (ct[1] - R.cam.y) * kk;
    if (Math.abs(ct[0] - R.cam.x) < 0.3) R.cam.x = ct[0];
    if (Math.abs(ct[1] - R.cam.y) < 0.3) R.cam.y = ct[1];
    view = { x: Math.round(R.cam.x * R.Q) / R.Q, y: Math.round(R.cam.y * R.Q) / R.Q, w: R.vw, h: R.vh }; // 고화질에서는 카메라도 고운 픽셀 단위로 움직임
    const amb = R.ambient(z);
    NG.env.nf = amb.nf;
    NG.env.rain = !!s.rain && z.def.ambient.rain !== false;
    ctx.setTransform(R.Q, 0, 0, R.Q, 0, 0); // 기본 변환: 아래의 모든 그리기는 아트 픽셀 좌표로 하고, 캔버스에는 Q배로 찍힘
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = P.ink;
    ctx.fillRect(0, 0, R.vw, R.vh);
    ctx.save();
    ctx.translate(-view.x, -view.y);

    // 타일 + 바닥 조각
    const x0 = Math.max(0, Math.floor(view.x / T)),
      x1 = Math.min(z.w - 1, Math.floor((view.x + view.w) / T)),
      y0 = Math.max(0, Math.floor(view.y / T)),
      y1 = Math.min(z.h - 1, Math.floor((view.y + view.h) / T));
    const wf = Math.floor(R.t * 2) % 2,
      hasFloors = z.floors.size > 0,
      hdT = R.Q > 1 && !!G.tileHD;
    for (let ty = y0; ty <= y1; ty++)
      for (let tx = x0; tx <= x1; tx++) {
        const i = ty * z.w + tx;
        ctx.drawImage((hdT && G.tileHD(z.tiles[i], z.vars[i], wf)) || G.tile(z.tiles[i], z.vars[i], wf), tx * T, ty * T, T, T); // HD 타일(32px)이 있으면 그것을, 없으면 예전 16px 타일을 2배로
        if (hasFloors) {
          const f = z.floors.get(i);
          if (f) {
            const fc = PR.floor(f);
            if (fc) ctx.drawImage(fc, tx * T, ty * T, T, T);
          }
        }
      }
    if (z.def.drawUnder) z.def.drawUnder(ctx, z, view);

    // 오브젝트 모으기 (키 큰 것·여러 칸짜리를 위해 넉넉히)
    drawList.length = 0;
    visObjs.length = 0;
    const ox0 = Math.max(0, x0 - 4),
      ox1 = Math.min(z.w - 1, x1 + 1),
      oy0 = Math.max(0, y0 - 2),
      oy1 = Math.min(z.h - 1, y1 + 3);
    for (let ty = oy0; ty <= oy1; ty++)
      for (let tx = ox0; tx <= ox1; tx++) {
        const o = z.objs.get(ty * z.w + tx);
        if (!o || o.k === '_ref') continue;
        const k = NG.objects.kinds[o.k];
        if (!k) continue;
        const v = { o: o, k: k, x: tx * T, y: ty * T };
        visObjs.push(v);
        if (k.flat) {
          if (k.draw) k.draw(ctx, o, v.x, v.y, R.t, z);
        } else drawList.push({ y: (ty + (o.h || 1)) * T - 1, t: 0, v: v });
      }
    for (let i = 0; i < z.buildings.length; i++) {
      const b = z.buildings[i];
      if ((b.x + b.w) * T < view.x - 8 || b.x * T > view.x + view.w + 8) continue;
      drawList.push({ y: (b.y + b.h) * T - 2, t: 1, b: b });
    }
    const zid = z.id;
    for (let i = 0; i < NG.npcs.length; i++) {
      const n = NG.npcs[i];
      if (n.zone === zid && !n.hidden) drawList.push({ y: n.y, t: 2, n: n });
    }
    if (z.def.bugs) for (let i = 0; i < NG.bugs.list.length; i++) drawList.push({ y: NG.bugs.list[i].y + 5, t: 3, g: NG.bugs.list[i] });
    if (!NG.ui.titleOpen) drawList.push({ y: NG.player.y + 0.1, t: 4 });
    drawList.sort((a, b) => a.y - b.y);
    if (R.pass.ground) R.pass.ground(ctx, z, view); // 바닥 위·물건 아래 (젖은 바닥 반사 등). 세계 좌표
    for (let i = 0; i < drawList.length; i++) {
      const d = drawList[i];
      if (d.t === 0) {
        if (d.v.k.draw) d.v.k.draw(ctx, d.v.o, d.v.x, d.v.y, R.t, z);
      } else if (d.t === 1) PR.drawBuilding(ctx, d.b, R.t);
      else if (d.t === 2) {
        if (d.n.draw) d.n.draw(ctx, d.n, R.t);
        else R.pass.npc(d.n);
      } else if (d.t === 3) R.pass.bug(d.g);
      else R.pass.player();
    }
    ctx.globalAlpha = 1;
    if (z.def.drawOver) z.def.drawOver(ctx, z, view);
    if (!NG.ui.titleOpen) NG.features.call('drawWorld', ctx, view);
    ctx.restore();

    R.pass.lighting(z, amb);
    if (NG.env.rain) R.pass.rain(dt);

    ctx.save();
    ctx.translate(-view.x, -view.y);
    R.pass.overlays(z);
    if (!NG.ui.titleOpen) NG.features.call('drawOverlay', ctx, view);
    ctx.restore();
    ctx.globalAlpha = 1;
    if (R.pass.post) R.pass.post(ctx, z, view); // 화면 좌표 마무리 효과
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    const fa = Z.fadeAlpha();
    if (fa > 0) {
      ctx.fillStyle = 'rgba(11,13,26,' + fa + ')';
      ctx.fillRect(0, 0, R.vw, R.vh);
    }
  };
  // 그리기 단계들. 다른 파일(js/art-*.js)이 감싸서 바꿀 수 있음: const old = R.pass.rain; R.pass.rain = dt => (NG.hd.on ? mine(dt) : old(dt));
  R.ctx = ctx;
  R.pass = {
    lighting: lighting,
    rain: drawRain,
    overlays: overlays,
    npc: drawNpc,
    player: drawPlayer,
    bug: drawBugEnt,
    tool: drawTool,
    fishing: drawFishing,
    bubble: bubble,
    ground: null,
    post: null
  };
  window.addEventListener('resize', R.resize);
  window.addEventListener('orientationchange', function () {
    setTimeout(R.resize, 150);
  });
})();
