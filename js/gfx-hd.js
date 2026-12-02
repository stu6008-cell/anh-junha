// 반짝골 일기 — gfx-hd.js : 고화질(HD) 도트 도구 상자. 버퍼·도형·외곽선·네온 테두리빛, 한글 네온 간판, 2배 해상도 설정(화질/화면 효과), HD 캐릭터 시트, 빛 목록
// 좌표 약속: "아트 픽셀" = 예전 그림의 1픽셀(타일 16칸). "고운 픽셀" = 그 절반. HD 스프라이트는 고운 픽셀로 그리고, 화면에는 아트 좌표(0.5 단위)로 놓는다.
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    G = NG.gfx;
  const HD = (NG.hd = G.hd = {});

  // ================================================================== 팔레트 (어두운 남색 바탕 + 분홍·청록·노랑·보라 네온)
  const INK = '#0d0a1c',
    PK = '#ff4fa3',
    CY = '#39e6d0',
    YE = '#ffe56b',
    VI = '#b48cff',
    GR = '#8dff9e',
    OR = '#ff9a3c',
    RD = '#ff4f6a',
    MT = '#7d87b4',
    MTL = '#aab4de',
    MTD = '#3d4570';
  HD.PAL = {
    INK: INK, // 외곽선
    PK: PK,
    PKD: '#c23a7e',
    PKL: '#ffc0e0',
    CY: CY,
    CYD: '#1b9a8e',
    CYL: '#c9fff8',
    YE: YE,
    YED: '#c9a22a',
    YEL: '#fff7c0',
    VI: VI,
    VID: '#7a5ac8',
    GR: GR,
    OR: OR,
    RD: RD,
    WH: '#f4f1ff',
    MT: MT, // 금속 3톤
    MTL: MTL,
    MTD: MTD,
    NAVY0: '#07060f', // 가장 어두운 그늘
    NAVY1: '#100e24', // 건물 벽
    NAVY2: '#16142b',
    NAVY3: '#211e3c', // 인도
    NAVY4: '#2f2b52',
    NAVY5: '#3b3862', // 차선·밝은 돌
    SIGNBG: '#0b0a1c', // 간판 바탕
    WARM: '#ffb86b', // 따뜻한 창문
    WARML: '#ffd08a'
  };

  // ================================================================== 설정 (기기마다 따로 저장: 화질, 화면 효과)
  const KEY = 'banjjakgol.gfx.v1';
  const cfg = { q: 'hd', fx: true };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && (s.q === 'hd' || s.q === 'basic')) cfg.q = s.q;
    if (s && typeof s.fx === 'boolean') cfg.fx = s.fx;
  } catch (e) {
    /* 저장소를 못 쓰는 환경 */
  }
  function saveCfg() {
    try {
      localStorage.setItem(KEY, JSON.stringify(cfg));
    } catch (e) {
      /* 무시 */
    }
  }
  HD.cfg = cfg;
  Object.defineProperty(HD, 'on', { get: () => cfg.q === 'hd' }); // 고화질인가
  Object.defineProperty(HD, 'Q', { get: () => (cfg.q === 'hd' ? 2 : 1) }); // 아트 픽셀 하나 = Q×Q 캔버스 픽셀
  HD.setQuality = function (q, opts) {
    q = q === 'basic' ? 'basic' : 'hd';
    opts = opts || {};
    if (!opts.auto) perf.auto = false; // 직접 골랐으면 자동 조절은 그만
    if (cfg.q === q) return;
    cfg.q = q;
    if (!opts.temp) saveCfg();
    if (NG.render && NG.render.resize) NG.render.resize();
    NG.events.emit('gfx:quality', { q: q, auto: !!opts.auto });
  };
  HD.setFx = function (on) {
    cfg.fx = !!on;
    saveCfg();
    layoutFx();
    NG.events.emit('gfx:fx', { on: cfg.fx });
  };

  // ================================================================== 도트 버퍼 (색 문자열 배열. 색은 '#rrggbb' 로 쓴다)
  function Buf(w, h) {
    return { w: w, h: h, a: new Array(w * h).fill(null) };
  }
  // only = 이 색들 위에만 칠하기(배열)
  function S(b, x, y, c, only) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= b.w || y >= b.h) return;
    if (only && only.indexOf(b.a[y * b.w + x]) < 0) return;
    b.a[y * b.w + x] = c;
  }
  function Gt(b, x, y) {
    return x < 0 || y < 0 || x >= b.w || y >= b.h ? null : b.a[y * b.w + x];
  }
  function R(b, x, y, w, h, c, only) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) S(b, x + i, y + j, c, only);
  }
  // 타원. 작은 부품(반지름 4 이하)에만! 큰 공 모양은 금지 (Poly 로 각지게)
  function E(b, cx, cy, rx, ry, c, o) {
    o = o || {};
    for (let y = Math.floor(cy - ry) - 1; y <= Math.ceil(cy + ry) + 1; y++)
      for (let x = Math.floor(cx - rx) - 1; x <= Math.ceil(cx + rx) + 1; x++) {
        const dx = (x + 0.5 - cx) / rx,
          dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy > 1) continue;
        let col = c;
        if (o.shade) {
          const k = o.k || 0.88,
            sx = (x + 0.5 - (cx - rx * 0.16)) / (rx * k),
            sy = (y + 0.5 - (cy - ry * 0.16)) / (ry * k);
          if (sx * sx + sy * sy > 1) col = o.shade;
        }
        S(b, x, y, col, o.only);
      }
  }
  // 다각형 채우기 (점 좌표는 소수 가능. 픽셀 중심이 안에 들면 칠함)
  function Poly(b, pts, c, only) {
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p[0] < x0) x0 = p[0];
      if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1];
      if (p[1] > y1) y1 = p[1];
    }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++)
      for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
        const px = x + 0.5,
          py = y + 0.5;
        let ins = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const a = pts[i],
            d = pts[j];
          if (a[1] > py !== d[1] > py && px < ((d[0] - a[0]) * (py - a[1])) / (d[1] - a[1]) + a[0]) ins = !ins;
        }
        if (ins) S(b, x, y, c, only);
      }
  }
  function Line(b, x0, y0, x1, y1, c, only) {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0),
      dy = Math.abs(y1 - y0),
      sx = x0 < x1 ? 1 : -1,
      sy = y0 < y1 ? 1 : -1;
    let e = dx - dy;
    for (;;) {
      S(b, x0, y0, c, only);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 > -dy) {
        e -= dy;
        x0 += sx;
      }
      if (e2 < dx) {
        e += dx;
        y0 += sy;
      }
    }
  }
  // pred(x, y) 가 참인 곳에서 map 에 있는 색을 바꿈 → 그늘/밝은 면 만들기
  function Recolor(b, pred, map) {
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const c = b.a[y * b.w + x];
        if (c && map[c] && pred(x, y)) b.a[y * b.w + x] = map[c];
      }
  }
  // 1픽셀 어두운 외곽선 (빈 칸 중 상하좌우에 그림이 있는 곳)
  function Outline(b, col) {
    col = col || INK;
    const add = [];
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) if (!b.a[y * b.w + x] && (Gt(b, x - 1, y) || Gt(b, x + 1, y) || Gt(b, x, y - 1) || Gt(b, x, y + 1))) add.push(y * b.w + x);
    for (let i = 0; i < add.length; i++) b.a[add[i]] = col;
  }
  function hex3(c) {
    return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  }
  const HEX6 = /^#[0-9a-f]{6}$/i;
  function mix(a, b, t) {
    if (!HEX6.test(a) || !HEX6.test(b)) return a;
    const A = hex3(a),
      B = hex3(b);
    let s = '#';
    for (let i = 0; i < 3; i++) s += ('0' + Math.round(A[i] + (B[i] - A[i]) * t).toString(16)).slice(-2);
    return s;
  }
  // 네온 테두리빛: 외곽선 바로 안쪽 픽셀을 왼쪽은 분홍, 오른쪽은 청록으로 물들임 (Outline 다음에 부른다)
  function Rim(b, ol, cl, cr, tl, tr) {
    ol = ol || INK;
    cl = cl || PK;
    cr = cr || CY;
    tl = tl == null ? 0.48 : tl;
    tr = tr == null ? 0.42 : tr;
    const s = b.a.slice();
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const i = y * b.w + x,
          c = s[i];
        if (!c || c === ol) continue;
        if (x > 0 && s[i - 1] === ol) b.a[i] = mix(c, cl, tl);
        else if (x < b.w - 1 && s[i + 1] === ol) b.a[i] = mix(c, cr, tr);
      }
  }
  function flipX(b) {
    for (let y = 0; y < b.h; y++) {
      const o = y * b.w;
      for (let x = 0; x < b.w >> 1; x++) {
        const t = b.a[o + x];
        b.a[o + x] = b.a[o + b.w - 1 - x];
        b.a[o + b.w - 1 - x] = t;
      }
    }
    return b;
  }
  // src 의 칠해진 픽셀을 dst 의 (dx, dy) 에 덮어 그림
  function paste(dst, src, dx, dy, only) {
    dx = dx | 0;
    dy = dy | 0;
    for (let y = 0; y < src.h; y++)
      for (let x = 0; x < src.w; x++) {
        const c = src.a[y * src.w + x];
        if (c) S(dst, x + dx, y + dy, c, only);
      }
    return dst;
  }
  // 기본색 → [기본, 그늘, 밝은 면] 3톤 (그늘은 남보라 쪽으로, 밝은 면은 흰색 쪽으로)
  function tones(c, ks, kl) {
    return [c, mix(c, '#1a1040', ks == null ? 0.38 : ks), mix(c, '#ffffff', kl == null ? 0.36 : kl)];
  }
  // 버퍼 → 캔버스 (가로로 이어진 같은 색은 한 번에 칠함)
  function toCanvas(b) {
    const cv = G.canvas(b.w, b.h),
      g = cv.g;
    for (let y = 0; y < b.h; y++) {
      let x = 0;
      while (x < b.w) {
        const c = b.a[y * b.w + x];
        if (!c) {
          x++;
          continue;
        }
        let n = 1;
        while (x + n < b.w && b.a[y * b.w + x + n] === c) n++;
        g.fillStyle = c;
        g.fillRect(x, y, n, 1);
        x += n;
      }
    }
    return cv.c;
  }
  function drawBuf(g, b, x, y) {
    g.drawImage(toCanvas(b), x, y);
  }
  Object.assign(HD, {
    Buf: Buf,
    S: S,
    Gt: Gt,
    R: R,
    E: E,
    Poly: Poly,
    Line: Line,
    Recolor: Recolor,
    Outline: Outline,
    Rim: Rim,
    mix: mix,
    hex3: hex3,
    flipX: flipX,
    paste: paste,
    tones: tones,
    toCanvas: toCanvas,
    drawBuf: drawBuf
  });

  // ------------------------------------------------------------------ 캐시되는 HD 스프라이트
  // HD.sprite(key, w, h, build, opts) → 캔버스. build(b) 가 버퍼에 그림. opts.outline: 색(기본 INK) | false, opts.rim: true | [왼세기, 오른세기]
  const sprites = {};
  HD.sprite = function (key, w, h, build, opts) {
    if (sprites[key]) return sprites[key];
    opts = opts || {};
    const b = Buf(w, h);
    build(b);
    if (opts.outline !== false) Outline(b, opts.outline || INK);
    if (opts.rim) Rim(b, opts.outline || INK, PK, CY, opts.rim[0], opts.rim[1]);
    return (sprites[key] = toCanvas(b));
  };
  HD.dropSprite = function (prefix) {
    Object.keys(sprites).forEach(k => {
      if (k.indexOf(prefix) === 0) delete sprites[k];
    });
  };
  const snap = (HD.snap = v => Math.round(v * 2) / 2);
  // HD 캔버스를 아트 좌표 (x, y) = 왼쪽 위에 그림. 고화질에서는 고운 픽셀 1:1, 기본 화질에서는 절반 크기로 부드럽게 줄여 그림
  HD.blit = function (ctx, cv, x, y, flip) {
    const w = cv.width / 2,
      h = cv.height / 2;
    x = snap(x);
    y = snap(y);
    const sm = cfg.q !== 'hd';
    if (sm) ctx.imageSmoothingEnabled = true;
    if (flip) {
      ctx.save();
      ctx.translate(x + w, y);
      ctx.scale(-1, 1);
      ctx.drawImage(cv, 0, 0, w, h);
      ctx.restore();
    } else ctx.drawImage(cv, x, y, w, h);
    if (sm) ctx.imageSmoothingEnabled = false;
  };
  // 타일 왼쪽 위 (x, y) 를 받아, 스프라이트의 아래 가운데를 그 타일의 아래 가운데에 맞춰 그림 (ox, oy = 아트 픽셀 단위 추가 이동)
  HD.blitTile = function (ctx, cv, x, y, ox, oy, flip) {
    HD.blit(ctx, cv, x + 8 - cv.width / 4 + (ox || 0), y + 16 - cv.height / 2 + (oy || 0), flip);
  };
  // 시트의 한 칸만 그리기 (sx, sy, sw, sh = 고운 픽셀)
  HD.blitPart = function (ctx, cv, sx, sy, sw, sh, x, y) {
    const sm = cfg.q !== 'hd';
    if (sm) ctx.imageSmoothingEnabled = true;
    ctx.drawImage(cv, sx, sy, sw, sh, snap(x), snap(y), sw / 2, sh / 2);
    if (sm) ctx.imageSmoothingEnabled = false;
  };

  // ------------------------------------------------------------------ 덮어쓰기 도우미
  // const old = HD.override(NG.props.art, 'tree', function (c, x, y, t, o) { … });
  // 고화질일 때만 새 함수가 불리고, 기본 화질에서는 원래 함수가 그대로 불린다. 반환값 = 원래 함수 (새 함수 안에서 불러도 됨)
  HD.override = function (obj, key, hdFn) {
    const old = obj[key];
    obj[key] = function () {
      return cfg.q === 'hd' ? hdFn.apply(this, arguments) : old ? old.apply(this, arguments) : undefined;
    };
    obj[key].legacy = old;
    obj[key].hd = hdFn;
    return old;
  };

  // ------------------------------------------------------------------ 발광: 고화질에서는 부드럽게 늘려 그림
  // 예전 64px 발광 그림을 크게 늘리면 계단이 지고, 부드럽게 늘리기(보간)는 느린 기기에서 비싸다 → 256px 짜리를 따로 만들어 보간 없이 그림
  const legacyGlow = G.drawGlow,
    glowHD = {};
  G.glowHD = function (color) {
    color = G.col(color);
    if (glowHD[color]) return glowHD[color];
    const cv = G.canvas(256, 256),
      gr = cv.g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, G.rgba(color, 1));
    gr.addColorStop(0.22, G.rgba(color, 0.6));
    gr.addColorStop(0.55, G.rgba(color, 0.18));
    gr.addColorStop(1, G.rgba(color, 0));
    cv.g.fillStyle = gr;
    cv.g.fillRect(0, 0, 256, 256);
    return (glowHD[color] = cv.c);
  };
  G.drawGlow = function (ctx, x, y, color, r, a) {
    if (cfg.q !== 'hd') return legacyGlow(ctx, x, y, color, r, a);
    if (a <= 0.004) return;
    ctx.globalAlpha = a > 1 ? 1 : a;
    ctx.drawImage(G.glowHD(color), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  };

  // ================================================================== 한글 네온 간판: 굵은 글씨를 작게 그린 뒤 도트로 끊어 냄
  const FONT = '"Noto Sans CJK KR","Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo","Nanum Gothic","Pretendard",sans-serif';
  const ptCache = {};
  let meas = null;
  // → { w, h, pts: [[x, y], …] } (고운 픽셀. 글자 둘레 여백은 잘라 냄)
  HD.pixText = function (str, px, weight) {
    px = px || 12;
    const key = str + '|' + px + '|' + (weight || 900);
    if (ptCache[key]) return ptCache[key];
    if (!meas) meas = G.canvas(4, 4);
    const f = (weight || 900) + ' ' + px + 'px ' + FONT;
    meas.g.font = f;
    const w0 = Math.ceil(meas.g.measureText(str).width) + 6,
      h0 = Math.ceil(px * 1.7) + 6,
      c = document.createElement('canvas');
    c.width = w0;
    c.height = h0;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.font = f;
    g.textBaseline = 'top';
    g.fillStyle = '#fff';
    g.fillText(str, 3, 3 + Math.round(px * 0.15));
    const d = g.getImageData(0, 0, w0, h0).data,
      raw = [];
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1,
      y1 = -1;
    for (let y = 0; y < h0; y++)
      for (let x = 0; x < w0; x++)
        if (d[(y * w0 + x) * 4 + 3] > 96) {
          raw.push([x, y]);
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    const pts = raw.map(p => [p[0] - x0, p[1] - y0]);
    return (ptCache[key] = { w: raw.length ? x1 - x0 + 1 : 0, h: raw.length ? y1 - y0 + 1 : 0, pts: pts });
  };
  // 버퍼에 글씨 찍기. 네온관처럼 가운데 심지를 조금 밝게 (core = false 로 끔)
  HD.text = function (b, str, x, y, col, px, core) {
    const t = HD.pixText(str, px),
      set = {};
    for (let i = 0; i < t.pts.length; i++) set[t.pts[i][0] + ',' + t.pts[i][1]] = 1;
    const hi = mix(col, '#ffffff', 0.5);
    for (let i = 0; i < t.pts.length; i++) {
      const p = t.pts[i],
        inner = core !== false && set[p[0] - 1 + ',' + p[1]] && set[p[0] + 1 + ',' + p[1]] && set[p[0] + ',' + (p[1] - 1)] && set[p[0] + ',' + (p[1] + 1)];
      S(b, x + p[0], y + p[1], inner ? hi : col);
    }
    return t;
  };
  // HD.sign({ text, px, col, vertical, bg, frame, pad }) → 캔버스 (어두운 판 + 네온 테두리 + 글씨). 같은 설정은 한 번만 만듦
  HD.sign = function (o) {
    const px = o.px || 12,
      col = o.col || PK,
      key =
        'sign:' +
        o.text +
        '|' +
        px +
        '|' +
        col +
        '|' +
        (o.vertical ? 1 : 0) +
        '|' +
        (o.bg || '') +
        '|' +
        (o.frame === false ? 0 : 1) +
        '|' +
        (o.pad == null ? '' : o.pad);
    if (sprites[key]) return sprites[key];
    const pad = o.pad == null ? 2 : o.pad,
      bg = o.bg || HD.PAL.SIGNBG;
    let w, h, parts;
    if (o.vertical) {
      parts = o.text.split('').filter(ch => ch !== ' ');
      const ts = parts.map(ch => HD.pixText(ch, px));
      w =
        Math.max.apply(
          null,
          ts.map(t => t.w)
        ) +
        pad * 2 +
        2;
      h = ts.reduce((a, t) => a + t.h + 2, 0) + pad * 2;
      const b = Buf(w + 2, h + 2);
      plate(b, w, h, bg, col, o.frame !== false);
      let yy = 1 + pad + 1;
      ts.forEach(function (t, i) {
        HD.text(b, parts[i], 1 + Math.floor((w - t.w) / 2), yy, col, px);
        yy += t.h + 2;
      });
      S(b, w + 1, 5, MTD);
      S(b, w + 1, 6, MTD);
      return (sprites[key] = toCanvas(b));
    }
    const t = HD.pixText(o.text, px);
    w = t.w + pad * 2 + 4;
    h = t.h + pad * 2 + 2;
    const b = Buf(w + 2, h + 2);
    plate(b, w, h, bg, col, o.frame !== false);
    HD.text(b, o.text, 1 + pad + 2, 1 + pad + 1, col, px);
    return (sprites[key] = toCanvas(b));
  };
  function plate(b, w, h, bg, col, frame) {
    R(b, 0, 0, w + 2, h + 2, '#04030a');
    R(b, 1, 1, w, h, bg);
    if (!frame) return;
    R(b, 1, 1, w, 1, col);
    R(b, 1, h, w, 1, col);
    R(b, 1, 1, 1, h, col);
    R(b, w, 1, 1, h, col);
    const hi = mix(col, '#ffffff', 0.5);
    R(b, 2, 1, Math.max(1, (w >> 1) - 2), 1, hi);
    S(b, 1, 1, '#04030a');
    S(b, w, 1, '#04030a');
    S(b, 1, h, '#04030a');
    S(b, w, h, '#04030a');
  }

  // ================================================================== HD 타일 (32×32 고운 픽셀). 등록이 없으면 예전 16×16 타일을 그대로 씀
  const tileFns = {},
    tileHDCache = {};
  // HD.addTile('STREET', (b, variant, frame, rnd) => { … })  b = 32×32 버퍼 (외곽선은 자동으로 넣지 않음)
  HD.addTile = function (name, drawFn) {
    tileFns[name] = drawFn;
    Object.keys(tileHDCache).forEach(k => {
      if (k.indexOf(name + ':') === 0) delete tileHDCache[k];
    });
  };
  G.tileHD = function (id, v, f) {
    const def = NG.tiles.defs[id];
    if (!def) return null;
    const fn = tileFns[def.name];
    if (!fn) return null;
    if (!def.anim) f = 0;
    const key = def.name + ':' + v + ':' + f;
    if (!tileHDCache[key]) {
      const b = Buf(32, 32);
      fn(b, v, f, U.rng(id * 977 + v * 131 + 7));
      tileHDCache[key] = toCanvas(b);
    }
    return tileHDCache[key];
  };

  // ================================================================== 빛 목록 (구역별 발광원). 누구나 더할 수 있고, 조명 패스와 젖은 바닥 반사가 같이 씀
  // 발광원: { x, y, radius, colour, kind, a?, refl?, w?, h?, on?(), flag?, flick?, always? }  좌표·반지름 = 세계 아트 픽셀
  // kind: 'sign' 간판 | 'lamp' 가로등 | 'window' 창문 | 'screen' 화면 | 'holo' 홀로그램 | 'prop' 소품 | 'fx' 효과
  const glowStatic = {},
    glowProv = [];
  HD.glow = {
    add(zoneId, src) {
      (glowStatic[zoneId] || (glowStatic[zoneId] = [])).push(src);
      return src;
    },
    remove(zoneId, src) {
      const l = glowStatic[zoneId],
        i = l ? l.indexOf(src) : -1;
      if (i >= 0) l.splice(i, 1);
    },
    clear(zoneId, kind) {
      if (!glowStatic[zoneId]) return;
      glowStatic[zoneId] = kind ? glowStatic[zoneId].filter(s => s.kind !== kind) : [];
    },
    // 매 프레임 불리는 공급자. fn(zone, push) 안에서 push(src) 로 이번 프레임의 발광원을 넘김. zoneId = '*' 면 모든 구역
    provider(zoneId, fn) {
      glowProv.push({ z: zoneId, fn: fn });
      return fn;
    },
    list(zoneId) {
      return (glowStatic[zoneId] || []).filter(live);
    },
    // render.js 가 부름: 지금 켜져 있는 발광원을 하나씩 cb 로 넘김
    each(zone, cb) {
      const l = glowStatic[zone.id];
      if (l) for (let i = 0; i < l.length; i++) if (live(l[i])) cb(l[i]);
      for (let i = 0; i < glowProv.length; i++) {
        const p = glowProv[i];
        if (p.z !== '*' && p.z !== zone.id) continue;
        try {
          p.fn(zone, function (s) {
            if (live(s)) cb(s);
          });
        } catch (e) {
          console.error('[NG.hd.glow] 공급자 오류', e);
        }
      }
    },
    frame: [] // 지난 프레임에 화면 근처에 있던 모든 빛 (엔진 빛 포함) — render.js 가 채움. 항목: { x, y, radius, colour, kind, a, refl }
  };
  function live(s) {
    if (!s.always && cfg.q !== 'hd') return false;
    if (s.flag && !NG.flags.has(s.flag)) return false;
    if (s.on && !s.on()) return false;
    return true;
  }

  // ================================================================== HD 캐릭터 시트
  // 칸 32×54 고운 픽셀 (= 16×27 아트 픽셀), 발바닥 = 51행, 좌우 중심 = x 16. 열 = 0 서기, 1..4 걷기, 5 눈 깜빡임. 행 = 방향 0 아래 1 왼 2 오른 3 위
  const CW = 32,
    CH = 54,
    COLS = 6;
  HD.CHAR = { W: CW, H: CH, FEET: 51, COLS: COLS };
  // 자세: bob = 윗몸이 내려앉는 양, ll/lr = 왼(옆모습에서는 앞쪽)·오른 다리 들기, al/ar = 팔 흔들기, st = 옆모습 보폭 (+1 = 앞쪽 다리가 앞으로)
  const POSES = (HD.POSES = [
    { f: 0, bob: 0, ll: 0, lr: 0, al: 0, ar: 0, st: 0, blink: false },
    { f: 1, bob: 1, ll: 0, lr: 3, al: -1, ar: 1, st: 1, blink: false },
    { f: 2, bob: 0, ll: 0, lr: 1, al: 0, ar: 0, st: 0, blink: false },
    { f: 3, bob: 1, ll: 3, lr: 0, al: 1, ar: -1, st: -1, blink: false },
    { f: 4, bob: 0, ll: 1, lr: 0, al: 0, ar: 0, st: 0, blink: false },
    { f: 5, bob: 0, ll: 0, lr: 0, al: 0, ar: 0, st: 0, blink: true }
  ]);
  const LEGACY_FRAME = [0, 1, 0, 2, 0, 0]; // 새 프레임 번호 → 예전 3프레임 시트
  const hchars = {},
    hsheets = {},
    legacyIds = { player0: 1, player1: 1, player2: 1, bori: 1, miyu: 1, halmae: 1, jijik: 1, nut: 1, ddalkkak: 1, meokmul: 1 };
  const legacyAddChar = G.addChar;
  G.addChar = function (id, fn) {
    legacyIds[id] = 1;
    return legacyAddChar(id, fn);
  };
  // G.addCharHD(id, drawFn, opts)
  //   drawFn(b, view, pose): b = 32×54 버퍼, view = 0 앞 / 1 왼쪽 / 3 뒤 (opts.ownRight 이면 2 = 오른쪽도 직접 그림), pose = HD.POSES 의 한 항목
  //   외곽선과 네온 테두리빛은 시스템이 넣는다. opts: { rim: [왼, 오른] | false, outline: 색, ownRight: bool, blinkEvery: 초 }
  G.addCharHD = HD.addChar = function (id, drawFn, opts) {
    hchars[id] = { fn: drawFn, o: opts || {}, seed: (U.hashStr(id) % 1000) / 100 };
    delete hsheets[id];
  };
  HD.hasChar = id => !!hchars[id];
  HD.charIds = () => Object.keys(hchars);
  function buildFrame(def, d, f) {
    const b = Buf(CW, CH),
      o = def.o,
      own = d === 2 && o.ownRight;
    def.fn(b, d === 2 && !own ? 1 : d, POSES[f]);
    if (d === 2 && !own) flipX(b);
    const ol = o.outline || INK;
    Outline(b, ol);
    if (o.rim !== false) Rim(b, ol, PK, CY, o.rim ? o.rim[0] : 0.48, o.rim ? o.rim[1] : 0.42);
    return b;
  }
  HD.charFrame = (id, dir, f) => (hchars[id] ? buildFrame(hchars[id], dir, f) : null); // 버퍼 하나 (초상화 등에 쓸 때)
  HD.charSheet = function (id) {
    if (hsheets[id]) return hsheets[id];
    const def = hchars[id];
    if (!def) return null;
    const cv = G.canvas(CW * COLS, CH * 4);
    for (let d = 0; d < 4; d++) for (let f = 0; f < COLS; f++) cv.g.drawImage(toCanvas(buildFrame(def, d, f)), f * CW, d * CH);
    return (hsheets[id] = cv.c);
  };
  // 이 스프라이트가 예전(22px)보다 얼마나 더 큰가 (아트 픽셀). 말풍선·우산 높이 맞출 때 씀
  G.charLift = function (id) {
    return hchars[id] && (cfg.q === 'hd' || !legacyIds[id]) ? 5 : 0;
  };
  const legacyDrawChar = G.drawChar;
  // (x, y) = 발 중심. frame: 0 서기, 1..4 걷기 (예전 시트만 있는 캐릭터는 0·1·2 로 바꿔 그림)
  G.drawChar = function (ctx, id, x, y, dir, frame) {
    frame = frame | 0;
    dir = dir | 0;
    const def = hchars[id];
    if (!def || (cfg.q !== 'hd' && legacyIds[id])) {
      legacyDrawChar(ctx, id, x, y, dir, LEGACY_FRAME[frame] || 0);
      return;
    }
    let col = frame > 4 ? 0 : frame;
    if (col === 0) {
      const ev = def.o.blinkEvery || 3.6;
      if ((NG.env.t + def.seed) % ev < 0.13) col = 5;
    }
    HD.blitPart(ctx, HD.charSheet(id), col * CW, dir * CH, CW, CH, x - 8, y - 25.5);
  };
  // 발밑 그림자: 가운데는 진하고 가장자리는 옅은 각진 도트 그림자
  const shadowCache = {};
  const legacyShadow = G.shadow;
  G.shadow = function (ctx, x, y, w) {
    if (cfg.q !== 'hd') return legacyShadow(ctx, x, y, w);
    w = w || 8;
    let cv = shadowCache[w];
    if (!cv) {
      const W2 = w * 2 + 4,
        c = G.canvas(W2, 8),
        g = c.g,
        rows = [6, 3, 1, 0, 0, 1, 3, 6];
      for (let j = 0; j < 8; j++) {
        g.fillStyle = 'rgba(5,4,16,0.22)';
        g.fillRect(rows[j], j, W2 - rows[j] * 2, 1);
        if (j >= 1 && j <= 6) {
          const k = rows[j] + 3;
          g.fillStyle = 'rgba(5,4,16,0.3)';
          g.fillRect(k, j, W2 - k * 2, 1);
        }
      }
      cv = shadowCache[w] = c.c;
    }
    ctx.drawImage(cv, snap(x) - cv.width / 4, snap(y) - 2.5, cv.width / 2, 4);
  };

  // ------------------------------------------------------------------ 캐릭터 뼈대 도우미 (다리)
  // o: { pants:[기본,그늘,밝음], cut: 바지 길이(행 수, 그 아래는 skin), skin:[…], boot:[기본,그늘], bootH, sole, acc, accW, back }
  function legsFront(b, p, o) {
    const lifts = [p.ll, p.lr],
      bh = o.bootH || 4,
      cut = o.cut == null ? 99 : o.cut;
    for (let s = 0; s < 2; s++) {
      const x0 = s ? 17 : 10,
        lift = lifts[s],
        by = 52 - bh - lift;
      for (let y = 37; y < by; y++) {
        const pal = y - 37 >= cut ? o.skin : o.pants;
        R(b, x0, y, 5, 1, pal[0]);
        if (s === 0) S(b, 14, y, pal[1]);
        else {
          S(b, 17, y, pal[1]);
          R(b, 20, y, 2, 1, pal[1]);
        }
      }
      const bx = s ? 17 : 9;
      R(b, bx, by, 6, bh, o.boot[0]);
      R(b, bx + 4, by, 2, bh - 1, o.boot[1]);
      R(b, bx, by + bh - 1, 6, 1, o.sole);
      if (o.back) R(b, bx + 2, by, 2, bh - 1, o.acc);
      else R(b, bx + 1, by + 1, o.accW || 2, 1, o.acc);
    }
    R(b, 15, 37, 2, 3, o.pants[0]);
  }
  // 옆모습(왼쪽을 봄). 먼 다리는 그늘 색으로 먼저, 가까운 다리를 위에
  function legsSide(b, p, o) {
    const st = p.st,
      bh = o.bootH || 4,
      cut = o.cut == null ? 99 : o.cut;
    const legs = [
      { near: 0, hx: 15, ax: 15 + 3 * st, lift: st ? (st > 0 ? 1 : 0) : p.lr * 2 },
      { near: 1, hx: 12, ax: 12 - 3 * st, lift: st ? (st < 0 ? 1 : 0) : p.ll * 2 }
    ];
    legs.forEach(function (L) {
      const k = L.near ? 0 : 1,
        by = 52 - bh - L.lift,
        pc = o.pants[k],
        sc = o.skin ? o.skin[k] : pc,
        tmp = Buf(CW, CH);
      Poly(tmp, [[L.hx, 37], [L.hx + 6, 37], [L.ax + 6, by], [L.ax, by]], pc);
      if (cut < 20) Recolor(tmp, (x, y) => y - 37 >= cut, { [pc]: sc });
      if (L.near) {
        // 뒤쪽 가장자리 그늘
        for (let y = 37; y < by; y++) {
          let xr = -1;
          for (let x = CW - 1; x >= 0; x--)
            if (tmp.a[y * CW + x]) {
              xr = x;
              break;
            }
          if (xr >= 0) tmp.a[y * CW + xr] = y - 37 >= cut && o.skin ? o.skin[1] : o.pants[1];
        }
      }
      const bc = L.near ? o.boot[0] : o.boot[1];
      R(tmp, L.ax - 1, by, 7, bh, bc);
      R(tmp, L.ax - 2, by + 1, 1, bh - 1, bc);
      if (L.near) R(tmp, L.ax + 4, by, 2, bh - 1, o.boot[1]);
      R(tmp, L.ax - 2, by + bh - 1, 8, 1, o.sole);
      R(tmp, L.ax, by + 1, o.accW || 2, 1, o.acc);
      paste(b, tmp, 0, 0);
    });
  }
  HD.rig = { legsFront: legsFront, legsSide: legsSide };

  // ================================================================== 주인공 (후드 3색) — 테크웨어 점퍼, 이마 고글, 뺨 LED, 슬링백
  const HOOD = [
    { h: '#3bdccb', d: '#1fa698', l: '#90f5e8', dd: '#126b62', ac: PK, acD: '#c23a7e', ac2: CY, ac2D: '#1b9a8e', ac2L: '#b8fff5' },
    { h: '#ff5fae', d: '#c93a80', l: '#ffa9d4', dd: '#7a1f52', ac: CY, acD: '#1b9a8e', ac2: YE, ac2D: '#c9a22a', ac2L: '#fff7c0' },
    { h: '#ffdf66', d: '#d0a43a', l: '#fff5b5', dd: '#86661c', ac: PK, acD: '#c23a7e', ac2: CY, ac2D: '#1b9a8e', ac2L: '#b8fff5' }
  ];
  function mkPlayer(hi) {
    const H = HOOD[hi],
      hood = H.h,
      hoodD = H.d,
      hoodL = H.l,
      hoodDD = H.dd,
      AC = H.ac,
      ACD = H.acD,
      A2 = H.ac2,
      A2D = H.ac2D,
      A2L = H.ac2L,
      skin = '#ffe3cc',
      skinD = '#eebb9e',
      hair = '#33254a',
      hairL = '#574183',
      eye = '#241630',
      jk = '#2a305c',
      jkD = '#1a1f42',
      jkL = '#444e88',
      glove = '#181a30',
      gloveD = '#10122a',
      pants = ['#20243f', '#14172b', '#2d3358'],
      LEG = { pants: pants, boot: ['#f2f2fa', '#babdd6'], bootH: 4, sole: A2, acc: AC },
      LEGB = Object.assign({ back: true }, LEG);
    function front(b, p) {
      const al = p.al,
        ar = p.ar;
      // 각진 후드
      Poly(b, [[9, 6], [12, 3], [20, 3], [23, 6], [24.5, 12], [23.5, 19], [20.5, 22.5], [11.5, 22.5], [8.5, 19], [7.5, 12]], hood);
      Recolor(b, (x, y) => x >= 22, { [hood]: hoodD });
      Recolor(b, (x, y) => (y <= 4 && x <= 18) || (x <= 8 && y <= 15), { [hood]: hoodL });
      R(b, 13, 3, 1, 3, hoodD, [hood, hoodL]);
      R(b, 19, 3, 1, 3, hoodD, [hood, hoodL, hoodD]);
      Poly(b, [[10, 8], [22, 8], [23.5, 12], [23.5, 17.5], [20, 21.5], [12, 21.5], [8.5, 17.5], [8.5, 12]], hoodDD);
      Poly(b, [[11, 9], [21, 9], [22.5, 12], [22.5, 17], [19.5, 20.5], [12.5, 20.5], [9.5, 17], [9.5, 12]], skin);
      Recolor(b, (x, y) => (x >= 21 && y >= 10) || y >= 20, { [skin]: skinD });
      // 앞머리 + 네온 브릿지
      R(b, 10, 9, 12, 3, hair, [skin, skinD]);
      R(b, 10, 12, 3, 2, hair, [skin, skinD]);
      R(b, 10, 14, 1, 2, hair, [skin, skinD]);
      R(b, 20, 12, 2, 1, hair, [skin, skinD]);
      R(b, 15, 12, 1, 1, hair, [skin]);
      R(b, 17, 9, 2, 4, AC, [hair, skin]);
      S(b, 12, 9, hairL);
      S(b, 13, 9, hairL);
      S(b, 20, 10, hairL);
      // 이마 고글
      R(b, 8, 6, 16, 1, '#1a1c30');
      R(b, 9, 4, 6, 4, '#11132a');
      R(b, 17, 4, 6, 4, '#11132a');
      R(b, 15, 5, 2, 1, '#11132a');
      R(b, 10, 5, 4, 2, CY);
      R(b, 18, 5, 4, 2, CY);
      S(b, 10, 5, '#eafffb');
      S(b, 18, 5, '#eafffb');
      S(b, 13, 6, '#1b9a8e');
      S(b, 21, 6, '#1b9a8e');
      // 눈 · 볼 · 입 · 뺨 LED
      if (p.blink) {
        R(b, 13, 16, 2, 1, eye);
        R(b, 17, 16, 2, 1, eye);
      } else {
        R(b, 13, 14, 2, 3, eye);
        R(b, 17, 14, 2, 3, eye);
        S(b, 13, 14, '#ffffff');
        S(b, 17, 14, '#ffffff');
        S(b, 14, 16, '#6a4a80');
        S(b, 18, 16, '#6a4a80');
      }
      R(b, 11, 17, 2, 1, '#ffb3bd');
      R(b, 19, 17, 2, 1, '#f7a3ae');
      R(b, 15, 18, 2, 1, '#c96a78');
      S(b, 21, 15, CY);
      // 팔
      R(b, 5, 25, 3, 10 + al, jk);
      S(b, 6, 24, jk);
      S(b, 7, 24, jk);
      R(b, 5, 26, 1, 4, jkL);
      R(b, 5, 30, 3, 1, AC);
      R(b, 5, 35 + al, 3, 3, glove);
      S(b, 5, 36 + al, A2);
      R(b, 24, 25, 3, 10 + ar, jkD);
      S(b, 24, 24, jkD);
      S(b, 25, 24, jkD);
      R(b, 24, 30, 3, 1, ACD);
      R(b, 24, 35 + ar, 3, 3, gloveD);
      S(b, 26, 36 + ar, A2D);
      // 몸통: 테크웨어 점퍼
      R(b, 9, 24, 14, 13, jk);
      R(b, 8, 25, 16, 3, jk);
      Recolor(b, (x, y) => x >= 20 && x <= 23 && y >= 24 && y <= 36, { [jk]: jkD });
      R(b, 8, 25, 1, 3, jkL);
      R(b, 9, 28, 1, 8, jkL);
      R(b, 16, 25, 1, 11, AC);
      for (let i = 0; i < 11; i++) R(b, 10 + i, 25 + Math.round(i * 0.95), 2, 1, '#0c0e22');
      R(b, 14, 28, 2, 2, YE);
      S(b, 14, 28, '#fff7c0');
      R(b, 19, 27, 3, 2, A2);
      S(b, 19, 27, A2L);
      R(b, 9, 36, 14, 1, AC);
      Recolor(b, (x, y) => y === 36 && x >= 20, { [AC]: ACD });
      // 후드 깃 + 끈
      R(b, 10, 21, 12, 3, hoodD);
      R(b, 11, 21, 5, 1, hood);
      R(b, 13, 23, 1, 4, '#f4f4ff');
      R(b, 18, 23, 1, 4, '#d5d5ea');
      S(b, 13, 27, AC);
      S(b, 18, 27, AC);
    }
    function back(b, p) {
      const al = p.al,
        ar = p.ar;
      Poly(b, [[9, 6], [12, 3], [20, 3], [23, 6], [24.5, 12], [23.5, 19], [20.5, 22.5], [11.5, 22.5], [8.5, 19], [7.5, 12]], hood);
      Recolor(b, (x, y) => x >= 22, { [hood]: hoodD });
      Recolor(b, (x, y) => (y <= 4 && x <= 18) || (x <= 8 && y <= 15), { [hood]: hoodL });
      // 후드 뒤 솔기 + 주름
      R(b, 9, 8, 14, 1, hoodD, [hood]);
      R(b, 16, 9, 1, 9, hoodD, [hood, hoodL]);
      Line(b, 16, 17, 12, 21, hoodD, [hood]);
      Line(b, 16, 17, 20, 21, hoodDD, [hood, hoodD]);
      Poly(b, [[13.5, 20], [19.5, 20], [16.5, 23]], hoodD, [hood]);
      R(b, 10, 10, 2, 1, hoodL, [hood]);
      R(b, 10, 11, 1, 3, hoodL, [hood]);
      // 고글 끈
      R(b, 8, 6, 16, 2, '#1a1c30');
      R(b, 15, 6, 2, 2, MT);
      S(b, 15, 6, MTL);
      S(b, 20, 6, CY);
      S(b, 10, 6, '#2d3358');
      // 팔
      R(b, 5, 25, 3, 10 + al, jk);
      S(b, 6, 24, jk);
      S(b, 7, 24, jk);
      R(b, 5, 26, 1, 4, jkL);
      R(b, 5, 30, 3, 1, AC);
      R(b, 5, 35 + al, 3, 3, glove);
      R(b, 24, 25, 3, 10 + ar, jkD);
      S(b, 24, 24, jkD);
      S(b, 25, 24, jkD);
      R(b, 24, 30, 3, 1, ACD);
      R(b, 24, 35 + ar, 3, 3, gloveD);
      // 등
      R(b, 9, 24, 14, 13, jk);
      R(b, 8, 25, 16, 3, jk);
      Recolor(b, (x, y) => x >= 20 && x <= 23 && y >= 24 && y <= 36, { [jk]: jkD });
      R(b, 8, 25, 1, 3, jkL);
      R(b, 9, 28, 1, 8, jkL);
      R(b, 16, 27, 1, 8, jkD, [jk]);
      R(b, 9, 36, 14, 1, AC);
      Recolor(b, (x, y) => y === 36 && x >= 20, { [AC]: ACD });
      // 슬링백: 오른 어깨 → 왼 허리 끈, 허리의 작은 가방
      for (let i = 0; i < 9; i++) R(b, 20 - i, 25 + Math.round(i * 0.8), 2, 1, '#0c0e22');
      R(b, 9, 29, 8, 6, '#181a30');
      R(b, 9, 29, 8, 1, '#2d3358');
      R(b, 15, 30, 2, 5, '#0c0e22');
      R(b, 10, 31, 4, 1, A2);
      S(b, 10, 31, A2L);
      S(b, 13, 33, AC);
      S(b, 10, 33, '#2d3358');
      S(b, 11, 33, '#2d3358');
      // 후드 깃
      R(b, 10, 21, 12, 3, hoodD);
      R(b, 11, 21, 5, 1, hood);
      R(b, 16, 21, 1, 3, hoodDD);
    }
    function side(b, p) {
      const st = p.st;
      // 먼 팔 (앞으로 나왔을 때만 보임)
      if (st > 0) {
        Poly(b, [[10, 26], [13, 26], [9, 35], [6, 35]], jkD);
        R(b, 6, 35, 3, 3, gloveD);
      }
      // 등 뒤 슬링백
      R(b, 21, 28, 4, 7, '#181a30');
      R(b, 21, 28, 4, 1, '#2d3358');
      R(b, 24, 29, 1, 6, '#0c0e22');
      S(b, 22, 30, A2);
      S(b, 23, 30, A2);
      S(b, 22, 32, AC);
      // 몸통
      R(b, 10, 25, 12, 12, jk);
      R(b, 11, 24, 10, 1, jk);
      Recolor(b, (x, y) => x >= 19 && x <= 21 && y >= 24 && y <= 36, { [jk]: jkD });
      R(b, 10, 26, 1, 10, AC);
      R(b, 11, 26, 1, 9, jkL);
      R(b, 10, 36, 12, 1, AC);
      Recolor(b, (x, y) => y === 36 && x >= 19, { [AC]: ACD });
      for (let i = 0; i < 7; i++) R(b, 13 + i, 24 + Math.round(i * 0.9), 2, 1, '#0c0e22'); // 끈
      // 후드
      Poly(b, [[11, 5], [14, 3], [21, 3], [24.5, 6.5], [25.5, 12.5], [24.5, 19], [21, 22.5], [12, 22.5], [9.5, 20], [8.5, 12], [9, 8]], hood);
      Poly(b, [[24, 9.5], [27.4, 12.5], [24.5, 15.5]], hood); // 뒤로 뾰족한 후드 끝
      Recolor(b, (x, y) => x >= 23, { [hood]: hoodD });
      Recolor(b, (x, y) => y <= 4 && x <= 20, { [hood]: hoodL });
      Line(b, 20, 5, 22, 21, hoodD, [hood]);
      Poly(b, [[8.5, 9], [16, 8], [17.5, 12], [17.5, 17.5], [14.5, 21.5], [10.5, 21.5], [8.5, 18]], hoodDD);
      Poly(b, [[8.5, 10], [15, 9], [16.5, 12], [16.5, 17], [14, 20.5], [10.5, 20.5], [8.5, 17.5]], skin);
      S(b, 7, 15, skin);
      S(b, 7, 16, skinD);
      Recolor(b, (x, y) => y >= 20 || (x >= 15 && y >= 12), { [skin]: skinD });
      R(b, 8, 9, 9, 3, hair, [skin, skinD]);
      R(b, 14, 12, 3, 3, hair, [skin, skinD]);
      R(b, 16, 15, 1, 2, hair, [skin, skinD]);
      R(b, 11, 9, 2, 4, AC, [hair, skin]);
      S(b, 9, 9, hairL);
      S(b, 14, 10, hairL);
      // 이마 고글 (옆)
      R(b, 9, 6, 16, 1, '#1a1c30');
      R(b, 7, 4, 7, 4, '#11132a');
      R(b, 8, 5, 4, 2, CY);
      S(b, 8, 5, '#eafffb');
      S(b, 11, 6, '#1b9a8e');
      S(b, 18, 6, MT);
      // 눈 · 볼 · 입 · 뺨 LED
      if (p.blink) R(b, 10, 16, 2, 1, eye);
      else {
        R(b, 10, 14, 2, 3, eye);
        S(b, 10, 14, '#ffffff');
        S(b, 11, 16, '#6a4a80');
      }
      R(b, 12, 17, 2, 1, '#ffb3bd');
      S(b, 9, 18, '#c96a78');
      S(b, 15, 16, CY);
      // 후드 깃 + 끈
      R(b, 11, 21, 10, 3, hoodD);
      R(b, 12, 21, 4, 1, hood);
      R(b, 12, 23, 1, 4, '#f4f4ff');
      S(b, 12, 27, AC);
      // 가까운 팔
      const wx = 14 + 3 * st;
      Poly(b, [[14, 25], [18, 25], [wx + 4, 35], [wx, 35]], jk);
      R(b, 15, 24, 2, 1, jk);
      Line(b, 14, 26, wx, 34, jkL, [jk]);
      Line(b, 17, 26, wx + 3, 34, jkD, [jk]);
      Line(b, 14 + Math.round(1.5 * st), 30, 17 + Math.round(1.5 * st), 30, AC, [jk, jkL, jkD]);
      R(b, wx, 35, 4, 3, glove);
      S(b, wx, 36, A2);
      if (st < 0) {
        // 먼 팔이 뒤로
        Poly(b, [[20, 27], [22, 27], [25, 34], [23, 34]], jkD, [null]);
      }
    }
    return function (b, view, p) {
      const u = Buf(CW, CH);
      if (view === 0) {
        legsFront(b, p, LEG);
        R(b, 10, 41, 2, 4, pants[2], [pants[0]]);
        R(b, 10, 41, 2, 1, '#5a63a0', [pants[2]]);
        R(b, 11, 45, 3, 1, pants[1], [pants[0]]);
        R(b, 18, 45, 2, 1, '#0d0f20', [pants[0]]);
        front(u, p);
      } else if (view === 3) {
        legsFront(b, p, LEGB);
        R(b, 19, 41, 2, 4, '#0d0f20', [pants[0], pants[1]]);
        R(b, 11, 44, 3, 1, pants[1], [pants[0]]);
        back(u, p);
      } else {
        legsSide(b, p, LEG);
        side(u, p);
      }
      paste(b, u, 0, p.bob);
    };
  }
  for (let i = 0; i < 3; i++) G.addCharHD('player' + i, mkPlayer(i));

  // ================================================================== 보리 — 사이보그 시바견 배달부 (기계 귀·렌즈 눈·기계 팔은 보리의 왼쪽)
  (function () {
    const fur = '#ec9a4c',
      furD = '#c46f2e',
      furL = '#fac488',
      cream = '#fff3dc',
      creamD = '#efd4ab',
      pink = '#f5a09c',
      eye = '#281813',
      jk = '#3f82dc',
      jkD = '#2a59a6',
      jkL = '#77b1f7',
      band = '#181a30',
      box = '#ffb347',
      boxD = '#c47a1e',
      boxL = '#ffd98a',
      LEG = { pants: ['#262c4c', '#181c36', '#262c4c'], cut: 4, skin: [fur, furD, furL], boot: ['#f4f4fa', '#c4c7de'], bootH: 5, sole: '#ff9a3c', acc: jk },
      LEGB = Object.assign({ back: true }, LEG);
    const HEAD = [[10, 7], [22, 7], [25, 10.5], [26.5, 15], [24.5, 19], [20.5, 22.5], [11.5, 22.5], [7.5, 19], [5.5, 15], [7, 10.5]];
    function mechArm(b, x, y, len, lit) {
      // 기계 팔 (윗팔 5, 관절 1, 아랫팔, 집게손)
      const a = lit ? MT : MT,
        l = MTL,
        d = MTD;
      R(b, x, y, 3, 5, a);
      R(b, x, y, 1, 5, l);
      R(b, x + 2, y, 1, 5, d);
      R(b, x, y + 5, 3, 1, band);
      R(b, x, y + 6, 3, len - 6, a);
      R(b, x + 2, y + 6, 1, len - 6, d);
      S(b, x + 1, y + 7, CY);
      R(b, x, y + len, 3, 2, d);
      S(b, x, y + len + 2, d);
      S(b, x + 2, y + len + 2, d);
    }
    function pawArm(b, x, y, len, dark) {
      const c = dark ? jkD : jk;
      R(b, x, y, 3, len - 2, c);
      if (!dark) R(b, x, y + 1, 1, 4, jkL);
      R(b, x, y + len - 2, 3, 1, dark ? '#a9b7dc' : '#e8f0ff');
      R(b, x, y + len - 1, 3, 3, dark ? creamD : cream);
      S(b, x + 1, y + len + 1, dark ? '#d9b98a' : creamD);
    }
    function front(b, p) {
      // 말린 꼬리
      E(b, 26.6, 36, 4, 4, fur, { shade: furD });
      E(b, 26.9, 36.3, 2, 2, cream);
      S(b, 27, 36, creamD);
      // 귀: 왼쪽은 털, 오른쪽은 기계 귀
      Poly(b, [[8, 9.5], [9.2, 0.6], [14.5, 7.5]], fur);
      Poly(b, [[9.6, 7.8], [10, 3.6], [12.8, 7.2]], pink);
      Poly(b, [[24, 9.5], [22.8, 0.6], [17.5, 7.5]], MT);
      R(b, 21, 4, 1, 4, CY);
      S(b, 22, 2, MTL);
      S(b, 20, 7, MTD);
      S(b, 23, 7, MTD);
      // 얼굴형: 볼이 넓고 턱이 좁은 시바 얼굴 + 볼털
      Poly(b, HEAD, fur);
      Poly(b, [[3.6, 17.5], [6.5, 13.5], [8, 19.5]], fur);
      Poly(b, [[28.4, 17.5], [25.5, 13.5], [24, 19.5]], fur);
      Recolor(b, (x, y) => x >= 24 && y >= 8 && y <= 23, { [fur]: furD });
      R(b, 11, 7, 7, 1, furL, [fur]);
      R(b, 7, 11, 1, 3, furL, [fur]);
      Poly(b, [[8.5, 16.2], [12, 13.4], [16, 15.8], [20, 13.4], [23.5, 16.2], [24.5, 19], [20.5, 22.5], [11.5, 22.5], [7.5, 19]], cream, [fur, furD, furL]);
      Poly(b, [[3.6, 17.5], [7, 16], [8, 19.5]], cream, [fur]);
      Poly(b, [[28.4, 17.5], [25, 16], [24, 19.5]], creamD, [fur, furD]);
      Recolor(b, (x, y) => x >= 21 && y >= 17 && y <= 23, { [cream]: creamD });
      // 눈썹 점, 왼쪽 눈
      R(b, 11, 10, 2, 1, cream);
      if (p.blink) R(b, 11, 14, 2, 1, eye);
      else {
        R(b, 11, 12, 2, 3, eye);
        S(b, 11, 12, '#ffffff');
      }
      // 오른쪽 눈: 사이보그 렌즈
      R(b, 18, 10, 5, 5, MTD);
      R(b, 19, 9, 3, 1, MTD);
      R(b, 19, 15, 3, 1, MTD);
      R(b, 19, 11, 3, 3, p.blink ? '#1b9a8e' : CY);
      if (p.blink) R(b, 19, 12, 3, 1, '#eafffb');
      else {
        S(b, 19, 11, '#eafffb');
        S(b, 21, 13, '#1b9a8e');
      }
      R(b, 23, 12, 2, 1, MT);
      S(b, 18, 10, MT);
      S(b, 22, 14, '#262c4c');
      // 코 · 입 · 볼
      R(b, 15, 16, 2, 2, eye);
      S(b, 15, 16, '#5c4238');
      S(b, 14, 19, '#8a4a2c');
      S(b, 17, 19, '#8a4a2c');
      R(b, 15, 20, 2, 1, '#8a4a2c');
      R(b, 15, 21, 2, 1, '#f08a8a');
      R(b, 8, 17, 2, 1, pink);
      // LED 목걸이
      R(b, 10, 23, 12, 2, band);
      S(b, 12, 23, CY);
      S(b, 19, 23, CY);
      R(b, 15, 24, 2, 1, YE);
      // 왼팔(소매 + 앞발), 오른팔(기계 팔)
      S(b, 6, 25, jk);
      S(b, 7, 25, jk);
      pawArm(b, 5, 26, 10 + p.al, false);
      mechArm(b, 24, 25, 10 + p.ar, false);
      // 배달 조끼: 반사 띠
      R(b, 9, 25, 14, 12, jk);
      R(b, 8, 26, 16, 3, jk);
      Recolor(b, (x, y) => x >= 20 && x <= 23 && y >= 25 && y <= 36, { [jk]: jkD });
      R(b, 8, 26, 1, 3, jkL);
      R(b, 9, 29, 1, 7, jkL);
      R(b, 16, 26, 1, 10, jkD);
      R(b, 9, 31, 14, 1, '#eef4ff');
      R(b, 20, 31, 3, 1, '#a9b7dc');
      R(b, 9, 32, 14, 1, YE);
      R(b, 20, 32, 3, 1, '#c9a22a');
      R(b, 11, 27, 3, 3, YE);
      S(b, 11, 27, '#fff7c0');
      S(b, 13, 29, '#d9a81e');
      R(b, 11, 34, 3, 1, jkD);
      R(b, 18, 34, 3, 1, '#20488a');
    }
    function back(b, p) {
      // 귀 (뒤에서 보면 기계 귀가 왼쪽)
      Poly(b, [[8, 9.5], [9.2, 0.6], [14.5, 7.5]], MT);
      S(b, 9, 3, MTL);
      S(b, 9, 4, MTL);
      S(b, 11, 6, MTD);
      S(b, 12, 7, MTD);
      S(b, 10, 5, CY);
      Poly(b, [[24, 9.5], [22.8, 0.6], [17.5, 7.5]], furD);
      S(b, 22, 3, fur);
      S(b, 21, 5, fur);
      Poly(b, HEAD, fur);
      Poly(b, [[3.6, 17.5], [6.5, 13.5], [8, 19.5]], fur);
      Poly(b, [[28.4, 17.5], [25.5, 13.5], [24, 19.5]], fur);
      Recolor(b, (x, y) => x >= 24 && y >= 8 && y <= 23, { [fur]: furD });
      R(b, 11, 7, 7, 1, furL, [fur]);
      R(b, 7, 11, 1, 3, furL, [fur]);
      Poly(b, [[3.6, 17.5], [6, 16.5], [7, 19.5]], cream, [fur]);
      Poly(b, [[28.4, 17.5], [26, 16.5], [25, 19.5]], creamD, [fur, furD]);
      // 뒤통수 털결 + 렌즈 끈
      S(b, 12, 9, furL);
      S(b, 18, 9, furL);
      R(b, 6, 12, 20, 1, band);
      R(b, 14, 11, 4, 3, MTD);
      S(b, 15, 12, CY);
      S(b, 16, 12, MTL);
      // LED 목걸이
      R(b, 10, 23, 12, 2, band);
      S(b, 12, 23, CY);
      S(b, 19, 23, CY);
      // 팔: 왼쪽이 기계 팔
      mechArm(b, 5, 25, 10 + p.al, true);
      S(b, 24, 25, jkD);
      S(b, 25, 25, jkD);
      pawArm(b, 24, 26, 10 + p.ar, true);
      // 조끼 등판
      R(b, 9, 25, 14, 12, jk);
      R(b, 8, 26, 16, 3, jk);
      Recolor(b, (x, y) => x >= 20 && x <= 23 && y >= 25 && y <= 36, { [jk]: jkD });
      R(b, 8, 26, 1, 3, jkL);
      R(b, 9, 29, 1, 7, jkL);
      R(b, 9, 33, 14, 1, '#eef4ff');
      R(b, 20, 33, 3, 1, '#a9b7dc');
      R(b, 9, 34, 14, 1, YE);
      R(b, 20, 34, 3, 1, '#c9a22a');
      // 배달 상자 가방
      R(b, 10, 24, 12, 9, box);
      R(b, 10, 24, 12, 1, boxL);
      R(b, 20, 25, 2, 8, boxD);
      R(b, 10, 32, 12, 1, boxD);
      R(b, 10, 25, 1, 7, boxL);
      R(b, 12, 26, 7, 5, band);
      R(b, 15, 27, 1, 1, CY);
      R(b, 14, 28, 3, 1, CY);
      R(b, 13, 29, 5, 1, CY);
      S(b, 15, 27, '#eafffb');
      S(b, 19, 31, RD);
      // 말린 꼬리 (가방 아래, 오른쪽으로 말림)
      E(b, 18.5, 36.4, 3.5, 3.2, fur, { shade: furD });
      E(b, 18.8, 36.6, 1.6, 1.4, cream);
      S(b, 19, 36, creamD);
    }
    // nat = true 면 보리의 오른쪽 옆얼굴(털 귀·보통 눈·소매 팔), 아니면 왼쪽 옆얼굴(기계 귀·렌즈·기계 팔)
    function side(b, p, nat) {
      const st = p.st;
      // 먼 팔
      if (st > 0) {
        if (nat) {
          Poly(b, [[10, 26], [13, 26], [9, 35], [6, 35]], MTD);
          R(b, 6, 35, 3, 2, MTD);
        } else {
          Poly(b, [[10, 26], [13, 26], [9, 34], [6, 34]], jkD);
          R(b, 6, 34, 3, 3, creamD);
        }
      }
      // 말린 꼬리 (뒤)
      E(b, 24.6, 38, 3.6, 3.6, fur, { shade: furD });
      E(b, 24.9, 38.3, 1.8, 1.8, cream);
      // 배달 상자 가방
      R(b, 21, 24, 6, 10, box);
      R(b, 21, 24, 6, 1, boxL);
      R(b, 26, 25, 1, 9, boxD);
      R(b, 21, 33, 6, 1, boxD);
      R(b, 22, 26, 3, 4, band);
      S(b, 23, 27, CY);
      S(b, 23, 28, CY);
      S(b, 23, 31, RD);
      // 조끼
      R(b, 10, 25, 12, 12, jk);
      Recolor(b, (x, y) => x >= 19 && x <= 21 && y >= 25 && y <= 36, { [jk]: jkD });
      R(b, 10, 27, 1, 8, jkL);
      R(b, 10, 31, 12, 1, '#eef4ff');
      R(b, 19, 31, 3, 1, '#a9b7dc');
      R(b, 10, 32, 12, 1, YE);
      R(b, 19, 32, 3, 1, '#c9a22a');
      R(b, 11, 34, 3, 1, jkD);
      R(b, 20, 25, 1, 9, band); // 가방 끈
      // 귀: 먼 귀(어둡게) → 가까운 귀
      if (nat) {
        Poly(b, [[9.5, 9.5], [11.5, 2.2], [15.5, 8]], MTD);
        Poly(b, [[14.5, 9.5], [17, 0.6], [22, 8]], fur);
        Poly(b, [[16.4, 8], [17.4, 3.6], [19.8, 7.4]], pink);
      } else {
        Poly(b, [[9.5, 9.5], [11.5, 2.2], [15.5, 8]], furD);
        Poly(b, [[14.5, 9.5], [17, 0.6], [22, 8]], MT);
        R(b, 18, 4, 1, 4, CY);
        S(b, 17, 2, MTL);
        S(b, 16, 7, MTD);
        S(b, 20, 7, MTD);
      }
      // 옆얼굴: 주둥이가 앞으로 나온 시바
      Poly(b, [[11.5, 7], [21, 7], [24.5, 10], [25.5, 15], [24, 19.5], [20.5, 22.5], [12, 22.5], [9, 21.5], [5, 20.5], [3.5, 18.5], [4, 16], [8, 14], [9, 10]], fur);
      Poly(b, [[23.5, 14.5], [28.2, 18], [23.5, 20.5]], fur);
      Recolor(b, (x, y) => x >= 23 && y >= 8 && y <= 23, { [fur]: furD });
      R(b, 12, 7, 7, 1, furL, [fur]);
      R(b, 9, 10, 1, 3, furL, [fur]);
      Poly(b, [[3.5, 18.5], [4, 16], [8, 15], [12, 13.8], [15.5, 16], [17, 19.5], [14.5, 22.5], [12, 22.5], [9, 21.5], [5, 20.5]], cream, [fur, furD, furL]);
      Recolor(b, (x, y) => y >= 21 && x >= 9, { [cream]: creamD });
      // 눈
      if (nat) {
        R(b, 10, 10, 2, 1, cream);
        if (p.blink) R(b, 10, 14, 2, 1, eye);
        else {
          R(b, 10, 12, 2, 3, eye);
          S(b, 10, 12, '#ffffff');
        }
      } else {
        R(b, 8, 10, 5, 5, MTD);
        R(b, 9, 9, 3, 1, MTD);
        R(b, 9, 15, 3, 1, MTD);
        R(b, 9, 11, 3, 3, p.blink ? '#1b9a8e' : CY);
        if (p.blink) R(b, 9, 12, 3, 1, '#eafffb');
        else {
          S(b, 9, 11, '#eafffb');
          S(b, 11, 13, '#1b9a8e');
        }
        R(b, 13, 12, 4, 1, MT);
        S(b, 8, 10, MT);
      }
      // 코 · 입 · 볼
      R(b, 3, 16, 2, 2, eye);
      S(b, 4, 16, '#5c4238');
      S(b, 5, 19, '#8a4a2c');
      S(b, 6, 19, '#8a4a2c');
      S(b, 7, 20, '#8a4a2c');
      S(b, 8, 20, '#f08a8a');
      R(b, 12, 18, 2, 1, pink);
      // LED 목걸이
      R(b, 11, 23, 10, 2, band);
      S(b, 12, 23, CY);
      S(b, 16, 23, CY);
      R(b, 11, 24, 2, 1, YE);
      // 가까운 팔
      const wx = 14 + 3 * st;
      if (nat) {
        Poly(b, [[14, 25], [18, 25], [wx + 4, 33], [wx, 33]], jk);
        Line(b, 14, 26, wx, 32, jkL, [jk]);
        Line(b, 17, 26, wx + 3, 32, jkD, [jk]);
        R(b, wx, 33, 4, 1, '#e8f0ff');
        R(b, wx, 34, 4, 3, cream);
        S(b, wx + 3, 36, creamD);
      } else {
        const ex = 14 + Math.round(1.5 * st);
        Poly(b, [[14, 25], [18, 25], [ex + 4, 30], [ex, 30]], MT);
        Line(b, 14, 25, ex, 29, MTL, [MT]);
        R(b, ex, 30, 4, 1, band);
        Poly(b, [[ex, 31], [ex + 4, 31], [wx + 4, 35], [wx, 35]], MT);
        Line(b, ex + 3, 31, wx + 3, 34, MTD, [MT]);
        S(b, ex + 1, 32, CY);
        R(b, wx, 35, 4, 2, MTD);
        S(b, wx, 37, MTD);
        S(b, wx + 3, 37, MTD);
      }
    }
    G.addCharHD(
      'bori',
      function (b, view, p) {
        const u = Buf(CW, CH);
        if (view === 0) {
          legsFront(b, p, LEG);
          R(b, 10, 41, 1, 5, furL, [fur]);
          front(u, p);
        } else if (view === 3) {
          legsFront(b, p, LEGB);
          R(b, 10, 41, 1, 5, furL, [fur]);
          back(u, p);
        } else {
          legsSide(b, p, LEG);
          side(u, p, view === 2);
          if (view === 2) {
            paste(b, u, 0, p.bob);
            flipX(b);
            return;
          }
        }
        paste(b, u, 0, p.bob);
      },
      { ownRight: true, rim: [0.42, 0.4] }
    );
  })();

  // ================================================================== 미유 — 네온 바이저를 쓴 고양이 해커 (목 헤드폰, 큰 후드티, LED 꼬리)
  (function () {
    const fur = '#b9aee0',
      furD = '#8d81c0',
      furL = '#ddd5f6',
      ear = '#ff9ec4',
      hd = '#1c1832',
      hdL = '#322b58',
      hdD = '#110e22',
      vis = '#11132a',
      LEG = { pants: ['#252040', '#161228', '#252040'], boot: ['#3a3266', '#28224a'], bootH: 6, sole: PK, acc: CY, accW: 3 },
      LEGB = Object.assign({ back: true }, LEG);
    const HEAD = [[9.5, 6.5], [22.5, 6.5], [26, 10.5], [26.5, 15.5], [23.5, 20], [19.5, 22.5], [12.5, 22.5], [8.5, 20], [5.5, 15.5], [6, 10.5]];
    function front(b, p) {
      // 꼬리 + LED 링
      R(b, 27, 28, 2, 12, furD);
      R(b, 28, 25, 2, 4, furD);
      S(b, 29, 24, fur);
      R(b, 27, 32, 3, 1, CY);
      R(b, 26, 39, 2, 2, furD);
      // 귀
      Poly(b, [[7.5, 9], [8.5, 0.5], [14.5, 6.5]], fur);
      Poly(b, [[9, 7.5], [9.4, 3.4], [12.6, 6.6]], ear);
      Poly(b, [[24.5, 9], [23.5, 0.5], [17.5, 6.5]], furD);
      Poly(b, [[23, 7.5], [22.6, 3.4], [19.4, 6.6]], '#e88ab0');
      S(b, 24, 4, YE);
      // 고양이 얼굴형: 넓고 납작, 볼털
      Poly(b, HEAD, fur);
      Poly(b, [[3.6, 16.5], [6.5, 14], [7.6, 19]], fur);
      Poly(b, [[28.4, 16.5], [25.5, 14], [24.4, 19]], furD);
      Recolor(b, (x, y) => x >= 24 && y >= 7 && y <= 23, { [fur]: furD });
      R(b, 11, 7, 7, 1, furL, [fur]);
      Poly(b, [[11.5, 17.5], [13, 16], [19, 16], [20.5, 17.5], [20.5, 20], [18.5, 22], [13.5, 22], [11.5, 20]], furL, [fur, furD]);
      R(b, 15, 17, 2, 1, ear);
      S(b, 14, 19, '#5d4f96');
      S(b, 17, 19, '#5d4f96');
      R(b, 15, 20, 2, 1, '#5d4f96');
      S(b, 9, 18, '#f4f1ff');
      S(b, 8, 19, '#f4f1ff');
      S(b, 22, 18, '#f4f1ff');
      S(b, 23, 19, '#f4f1ff');
      // 네온 바이저 (깜빡임 = 화면이 잠깐 줄 두 개로)
      R(b, 7, 11, 18, 5, vis);
      if (p.blink) {
        R(b, 8, 12, 16, 3, '#1c1d3c');
        R(b, 10, 13, 4, 1, PK);
        R(b, 18, 13, 4, 1, CY);
      } else {
        R(b, 8, 12, 8, 3, PK);
        R(b, 16, 12, 8, 3, CY);
        R(b, 15, 12, 1, 3, '#c07cff');
        R(b, 16, 12, 1, 3, '#8aa2ff');
        R(b, 9, 12, 4, 1, '#ffc0e0');
        R(b, 20, 12, 3, 1, '#c9fff8');
        R(b, 8, 14, 7, 1, '#e0458f');
        R(b, 17, 14, 7, 1, '#30c9b6');
      }
      S(b, 6, 13, MT);
      S(b, 25, 13, MTD);
      // 목 헤드폰
      R(b, 10, 22, 12, 2, hdL);
      R(b, 8, 21, 3, 4, MT);
      R(b, 21, 21, 3, 4, MTD);
      S(b, 8, 21, MTL);
      S(b, 9, 22, CY);
      S(b, 22, 22, PK);
      // 큰 후드티 + 회로 무늬
      R(b, 4, 26, 4, 11 + p.al, hd);
      S(b, 5, 25, hd);
      S(b, 6, 25, hd);
      S(b, 7, 25, hd);
      R(b, 4, 27, 1, 5, hdL);
      R(b, 4, 36 + p.al, 4, 1, PK);
      R(b, 5, 37 + p.al, 2, 1, fur);
      R(b, 24, 26, 4, 11 + p.ar, hdD);
      S(b, 24, 25, hdD);
      S(b, 25, 25, hdD);
      S(b, 26, 25, hdD);
      R(b, 24, 36 + p.ar, 4, 1, '#1fb5a5');
      R(b, 25, 37 + p.ar, 2, 1, furD);
      R(b, 9, 24, 14, 14, hd);
      R(b, 8, 25, 16, 4, hd);
      Recolor(b, (x, y) => x >= 20 && x <= 23 && y >= 24 && y <= 37, { [hd]: hdD });
      R(b, 8, 26, 1, 3, hdL);
      R(b, 9, 29, 1, 8, hdL);
      R(b, 11, 27, 4, 1, CY);
      R(b, 14, 27, 1, 4, CY);
      R(b, 14, 30, 3, 1, CY);
      S(b, 17, 30, '#eafffb');
      R(b, 19, 32, 1, 4, PK);
      R(b, 17, 35, 3, 1, PK);
      S(b, 11, 27, '#eafffb');
      R(b, 12, 33, 6, 1, hdL);
      R(b, 9, 37, 14, 1, hdL);
    }
    function back(b, p) {
      // 꼬리 (뒤에서 보면 왼쪽) + LED 링
      R(b, 3, 28, 2, 12, fur);
      R(b, 2, 25, 2, 4, fur);
      S(b, 2, 24, furL);
      R(b, 2, 32, 3, 1, CY);
      R(b, 4, 39, 2, 2, fur);
      // 귀 (뒷면)
      Poly(b, [[7.5, 9], [8.5, 0.5], [14.5, 6.5]], fur);
      S(b, 9, 3, furL);
      S(b, 9, 4, furL);
      S(b, 8, 4, YE);
      Poly(b, [[24.5, 9], [23.5, 0.5], [17.5, 6.5]], furD);
      Poly(b, HEAD, fur);
      Poly(b, [[3.6, 16.5], [6.5, 14], [7.6, 19]], fur);
      Poly(b, [[28.4, 16.5], [25.5, 14], [24.4, 19]], furD);
      Recolor(b, (x, y) => x >= 24 && y >= 7 && y <= 23, { [fur]: furD });
      R(b, 11, 7, 7, 1, furL, [fur]);
      // 줄무늬
      R(b, 15, 7, 2, 3, furD, [fur, furL]);
      R(b, 11, 8, 1, 2, furD, [fur]);
      R(b, 20, 8, 1, 2, furD, [fur]);
      R(b, 14, 17, 4, 1, furD, [fur]);
      R(b, 15, 19, 2, 1, furD, [fur]);
      // 바이저 끈 + 뒤통수 모듈
      R(b, 6, 12, 20, 2, vis);
      R(b, 13, 11, 6, 4, vis);
      R(b, 14, 12, 2, 2, PK);
      R(b, 16, 12, 2, 2, CY);
      S(b, 14, 12, '#ffc0e0');
      S(b, 6, 13, MT);
      S(b, 25, 13, MTD);
      // 목 헤드폰
      R(b, 10, 22, 12, 2, hdL);
      R(b, 8, 21, 3, 4, MT);
      R(b, 21, 21, 3, 4, MTD);
      S(b, 8, 21, MTL);
      S(b, 9, 22, PK);
      S(b, 22, 22, CY);
      // 후드티 등판
      R(b, 4, 26, 4, 11 + p.al, hd);
      S(b, 5, 25, hd);
      S(b, 6, 25, hd);
      S(b, 7, 25, hd);
      R(b, 4, 27, 1, 5, hdL);
      R(b, 4, 36 + p.al, 4, 1, CY);
      R(b, 24, 26, 4, 11 + p.ar, hdD);
      S(b, 24, 25, hdD);
      S(b, 25, 25, hdD);
      S(b, 26, 25, hdD);
      R(b, 24, 36 + p.ar, 4, 1, '#c23a7e');
      R(b, 9, 24, 14, 14, hd);
      R(b, 8, 25, 16, 4, hd);
      Recolor(b, (x, y) => x >= 20 && x <= 23 && y >= 24 && y <= 37, { [hd]: hdD });
      R(b, 8, 26, 1, 3, hdL);
      R(b, 9, 29, 1, 8, hdL);
      // 늘어진 후드
      Poly(b, [[10, 24], [22, 24], [21, 29], [16, 32], [11, 29]], hdL);
      Poly(b, [[12, 25], [20, 25], [19.5, 28], [16, 30], [12.5, 28]], '#262048');
      R(b, 10, 24, 12, 1, '#4a4280');
      // 회로 무늬
      R(b, 11, 34, 5, 1, CY);
      S(b, 11, 34, '#eafffb');
      R(b, 15, 32, 1, 2, CY);
      R(b, 18, 33, 3, 1, PK);
      R(b, 18, 33, 1, 3, PK);
      R(b, 9, 37, 14, 1, hdL);
    }
    function side(b, p) {
      const st = p.st;
      // 먼 팔
      if (st > 0) {
        Poly(b, [[9, 26], [13, 26], [8, 36], [4, 36]], hdD);
        R(b, 4, 36, 4, 1, '#1fb5a5');
        R(b, 5, 37, 2, 1, furD);
      }
      // 꼬리 (뒤) + LED 링
      R(b, 24, 29, 2, 10, furD);
      R(b, 25, 26, 2, 4, furD);
      S(b, 26, 25, fur);
      R(b, 24, 33, 3, 1, CY);
      R(b, 22, 38, 3, 2, furD);
      // 후드티
      R(b, 9, 25, 13, 13, hd);
      R(b, 10, 24, 11, 1, hd);
      Recolor(b, (x, y) => x >= 19 && x <= 21 && y >= 24 && y <= 37, { [hd]: hdD });
      R(b, 9, 27, 1, 9, hdL);
      R(b, 9, 37, 13, 1, hdL);
      R(b, 10, 31, 3, 1, CY);
      S(b, 10, 31, '#eafffb');
      R(b, 11, 33, 1, 3, PK);
      // 늘어진 후드 (등 쪽)
      Poly(b, [[17, 23.5], [23, 24], [23.5, 29], [20, 30.5], [18, 27]], hdL);
      R(b, 18, 24, 5, 1, '#4a4280');
      // 귀: 먼 귀(어둡게) → 가까운 귀
      Poly(b, [[9, 9], [11, 2], [15, 7.5]], furD);
      Poly(b, [[14, 9], [17, 0.5], [23, 7.5]], fur);
      Poly(b, [[16.2, 7.8], [17.4, 3.4], [20.4, 7.2]], ear);
      S(b, 21, 5, YE);
      // 옆얼굴: 넓적하고 각진 고양이 얼굴 + 작은 주둥이 + 뒤로 뻗친 볼털
      Poly(b, [[10.5, 6.5], [22.5, 6.5], [26, 10.5], [26.5, 15.5], [23.5, 20], [19.5, 22.5], [12.5, 22.5], [8.5, 21.5], [5.5, 20], [4.5, 18], [5.5, 15.5], [7, 10.5]], fur);
      Poly(b, [[24.5, 13.5], [29.4, 17.5], [24, 20.5]], fur);
      Recolor(b, (x, y) => x >= 23 && y >= 7 && y <= 23, { [fur]: furD });
      R(b, 12, 7, 7, 1, furL, [fur]);
      Poly(b, [[4.5, 18], [5.5, 16], [10.5, 16.5], [12.5, 19], [11.5, 22], [8.5, 21.5], [5.5, 20]], furL, [fur]);
      R(b, 4, 17, 2, 1, ear);
      S(b, 6, 19, '#5d4f96');
      S(b, 7, 20, '#5d4f96');
      S(b, 10, 18, '#f4f1ff');
      S(b, 11, 19, '#f4f1ff');
      // 네온 바이저 (옆)
      R(b, 5, 11, 16, 5, vis);
      if (p.blink) {
        R(b, 6, 12, 14, 3, '#1c1d3c');
        R(b, 7, 13, 4, 1, PK);
        R(b, 14, 13, 4, 1, CY);
      } else {
        R(b, 6, 12, 6, 3, PK);
        R(b, 12, 12, 1, 3, '#c07cff');
        R(b, 13, 12, 1, 3, '#8aa2ff');
        R(b, 14, 12, 6, 3, CY);
        R(b, 7, 12, 3, 1, '#ffc0e0');
        R(b, 16, 12, 3, 1, '#c9fff8');
        R(b, 6, 14, 6, 1, '#e0458f');
        R(b, 14, 14, 6, 1, '#30c9b6');
      }
      R(b, 21, 13, 3, 1, MT);
      S(b, 4, 13, MT);
      // 목 헤드폰
      R(b, 11, 22, 10, 2, hdL);
      R(b, 13, 20, 4, 5, MT);
      R(b, 13, 20, 4, 1, MTL);
      R(b, 16, 21, 1, 4, MTD);
      R(b, 14, 22, 2, 2, CY);
      S(b, 14, 22, '#eafffb');
      // 가까운 팔 (넓은 소매)
      const wx = 13 + 3 * st;
      Poly(b, [[13, 25], [18, 25], [wx + 5, 36], [wx, 36]], hd);
      Line(b, 13, 26, wx, 35, hdL, [hd]);
      Line(b, 17, 26, wx + 4, 35, hdD, [hd]);
      R(b, wx, 36, 5, 1, PK);
      R(b, wx + 1, 37, 3, 2, fur);
      S(b, wx + 3, 38, furD);
    }
    G.addCharHD('miyu', function (b, view, p) {
      const u = Buf(CW, CH);
      if (view === 0) {
        legsFront(b, p, LEG);
        front(u, p);
      } else if (view === 3) {
        legsFront(b, p, LEGB);
        back(u, p);
      } else {
        legsSide(b, p, LEG);
        side(u, p);
      }
      paste(b, u, 0, p.bob);
    });
  })();

  // ================================================================== 화면 마감: 주사선 + 비네트 (캔버스 위에 얹는 CSS 한 겹. 프레임 비용 없음)
  let fxEl = null;
  function layoutFx() {
    const R0 = NG.render,
      host = document.getElementById('game'),
      cvEl = document.getElementById('cv');
    if (!host || !cvEl) return;
    if (!fxEl) {
      const css = document.createElement('style');
      css.textContent =
        '#fx{position:absolute;left:0;top:0;pointer-events:none;z-index:5;background:' +
        'radial-gradient(ellipse at center,rgba(0,0,0,0) 52%,rgba(4,3,14,.20) 78%,rgba(4,3,14,.46) 100%),' +
        'repeating-linear-gradient(to bottom,rgba(0,0,0,0) 0,rgba(0,0,0,0) calc(var(--sl)/2),rgba(0,0,0,.075) calc(var(--sl)/2),rgba(0,0,0,.075) var(--sl))}' +
        '.gfx-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:6px 0 12px}' +
        '.gfx-row .gfx-btns{display:flex;gap:6px}.gfx-row .btn.on{box-shadow:0 0 12px rgba(255,79,163,.55)}';
      document.head.appendChild(css);
      fxEl = document.createElement('div');
      fxEl.id = 'fx';
      fxEl.setAttribute('aria-hidden', 'true');
      host.insertBefore(fxEl, cvEl.nextSibling);
    }
    fxEl.classList.toggle('hidden', !cfg.fx);
    if (R0) {
      fxEl.style.width = cvEl.style.width;
      fxEl.style.height = cvEl.style.height;
      fxEl.style.setProperty('--sl', R0.S + 'px');
    }
  }
  HD.onResize = layoutFx; // render.js 가 캔버스 크기를 바꾼 뒤 부름

  // ================================================================== 프레임 시간 재기 + 느릴 때 자동으로 기본 화질로
  const perf = (HD.perf = { ms: 16.7, cpu: 0, auto: true, force: false, slowMs: 26, win: 3000, last: 0 });
  let lastTs = 0,
    acc = 0,
    cnt = 0,
    slow = 0,
    probe = null;
  function winDone(avg) {
    perf.last = avg;
    if (!perf.auto || !NG.game || !NG.game.started) return;
    if (navigator.webdriver && !perf.force) return; // 자동화 브라우저(테스트)에서는 화질을 멋대로 바꾸지 않음
    if (probe) {
      if (probe.settle) {
        probe.settle = false;
        return;
      }
      if (avg < probe.hd * 0.8) {
        saveCfg(); // 기본 화질이 확실히 빠르다 → 그대로 둠
        NG.ui.toast('화면이 버벅여서 화질을 「기본」으로 낮췄어요. 도움말 → 화면에서 다시 바꿀 수 있어요.', { icon: '🖥️', ms: 5200 });
      } else {
        HD.setQuality('hd', { auto: true, temp: true }); // 화질 탓이 아니었다 → 되돌리고 더는 건드리지 않음
        perf.auto = false;
      }
      probe = null;
      return;
    }
    if (cfg.q !== 'hd') return;
    if (avg > perf.slowMs) {
      if (++slow >= 2) {
        slow = 0;
        probe = { hd: avg, settle: true };
        HD.setQuality('basic', { auto: true, temp: true });
      }
    } else slow = 0;
  }
  function tick(ts) {
    requestAnimationFrame(tick);
    const d = ts - lastTs;
    lastTs = ts;
    if (d <= 0 || d > 250 || document.hidden) return; // 탭 전환·멈춤은 세지 않음
    perf.ms += (d - perf.ms) * 0.05;
    acc += d;
    cnt++;
    if (acc >= perf.win) {
      const avg = acc / cnt;
      acc = 0;
      cnt = 0;
      winDone(avg);
    }
  }
  requestAnimationFrame(function (ts) {
    lastTs = ts;
    requestAnimationFrame(tick);
  });

  // ================================================================== 도움말 패널에 「화면」 탭 추가 (화질 · 화면 효과)
  function gfxTab() {
    return {
      id: 'gfx',
      label: '화면',
      render(body, api) {
        body.innerHTML = '';
        const box = U.el('div', 'help');
        const row = function (title, desc, opts) {
          box.appendChild(U.el('h4', '', title));
          const r = U.el('div', 'gfx-row'),
            btns = U.el('div', 'gfx-btns');
          r.appendChild(U.el('p', '', desc));
          opts.forEach(function (o) {
            btns.appendChild(
              NG.ui.button(o.label, 'small' + (o.on ? ' on' : ' ghost'), function () {
                o.pick();
                api.refresh();
              })
            );
          });
          r.appendChild(btns);
          box.appendChild(r);
        };
        row('🖥️ 화질', '고화질은 도트를 두 배로 촘촘하게 그려요. 화면이 버벅이면 기본으로 바꿔 보세요.', [
          { label: '고화질', on: cfg.q === 'hd', pick: () => HD.setQuality('hd') },
          { label: '기본', on: cfg.q !== 'hd', pick: () => HD.setQuality('basic') }
        ]);
        row('📺 화면 효과', '옛 모니터 같은 가로 줄무늬와 가장자리 어둡게 하기예요.', [
          { label: '켜기', on: cfg.fx, pick: () => HD.setFx(true) },
          { label: '끄기', on: !cfg.fx, pick: () => HD.setFx(false) }
        ]);
        box.appendChild(U.el('p', 'note', '이 설정은 이 기기에만 저장돼요.'));
        body.appendChild(box);
      }
    };
  }
  NG.events.on('boot', function () {
    const UI = NG.ui,
      open = UI.openPanel;
    UI.openPanel = function (def) {
      if (def && def.id === 'help' && def.tabs && !def.tabs.some(t => t.id === 'gfx')) def.tabs.push(gfxTab());
      return open.apply(this, arguments);
    };
    // 그리기에 든 시간(ms) 재기
    const Rn = NG.render,
      draw = Rn.draw;
    Rn.draw = function (dt) {
      const t0 = performance.now();
      draw(dt);
      perf.cpu += (performance.now() - t0 - perf.cpu) * 0.05;
    };
    layoutFx();
  });
})();
