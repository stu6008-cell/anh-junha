// 반짝골 일기 — art-chars.js : 고화질(HD) 캐릭터 — 태엽 할매 · 지직 · 너트 · 딸깍 사장 · 먹물 씨 · 두더 반장, 장터 상인, 매표 로봇 띠링
// 규칙은 ART_GUIDE.md: 칸 32×54 고운 픽셀, 발바닥 51행, 각진 머리(공 모양 금지), 외곽선·네온 테두리빛은 시스템이 넣음
(function () {
  'use strict';
  const NG = window.NG,
    G = NG.gfx,
    HD = NG.hd;
  if (!HD || !G.addCharHD) return;
  const P = HD.PAL,
    Buf = HD.Buf,
    S = HD.S,
    R = HD.R,
    E = HD.E,
    Poly = HD.Poly,
    Line = HD.Line,
    Recolor = HD.Recolor,
    paste = HD.paste,
    legsFront = HD.rig.legsFront,
    legsSide = HD.rig.legsSide;
  const CW = 32,
    CH = 54,
    PK = P.PK,
    PKD = P.PKD,
    PKL = P.PKL,
    CY = P.CY,
    CYD = P.CYD,
    CYL = P.CYL,
    YE = P.YE,
    YED = P.YED,
    YEL = P.YEL,
    VI = P.VI,
    GR = P.GR,
    OR = P.OR,
    RD = P.RD,
    MT = P.MT,
    MTL = P.MTL,
    MTD = P.MTD,
    WHT = '#ffffff',
    GLINT = '#eafffb',
    DARK = '#11132a';

  // 눈: 2×3 어두운 눈 + 왼쪽 위 흰 점 (깜빡일 때는 가로줄)
  function eye(b, x, y, blink, col) {
    if (blink) R(b, x, y + 2, 2, 1, col);
    else {
      R(b, x, y, 2, 3, col);
      S(b, x, y, WHT);
    }
  }
  // 등록 도우미: parts = { legs(b, view, p), front(u, p), side(u, p), back(u, p) } — 윗몸(u)은 걸을 때 p.bob 만큼 내려앉는다
  function reg(id, parts, opts) {
    G.addCharHD(
      id,
      function (b, view, p) {
        const u = Buf(CW, CH);
        parts.legs(b, view, p);
        (view === 0 ? parts.front : view === 3 ? parts.back : parts.side)(u, p);
        paste(b, u, 0, p.bob);
      },
      opts
    );
  }

  // ================================================================== 태엽 할매 — 태엽 감는 거북 정원사 (밀짚모자 + 새싹, 돋보기 안경, 등딱지에 꽂힌 황동 태엽)
  (function () {
    const sk = '#8fcf8a',
      skD = '#5d9a62',
      skL = '#c6f0b8',
      skK = '#3f7350',
      shl = '#5f8a4e',
      shlD = '#3f6140',
      shlL = '#93bd68',
      shlK = '#2c4630',
      hat = '#ead58c',
      hatD = '#b99a50',
      hatL = '#fff4be',
      br = '#ffd24a',
      brD = '#b5861a',
      brL = '#fff3a8',
      ap = '#6551a0',
      apD = '#45366f',
      apL = '#8d79cc',
      sc = '#ff8fb8',
      scD = '#c95a88',
      scL = '#ffc4dc',
      pl = '#f0e2a6',
      plD = '#cdb878',
      lens = '#c9fff8',
      eyeC = '#22301f',
      LEG = { pants: [sk, skD, skL], boot: ['#e85a8c', '#b03a66'], bootH: 5, sole: '#3a2a4a', acc: YE },
      LEGB = Object.assign({ back: true }, LEG);
    const HEAD = [[11, 8], [21, 8], [24, 11.5], [24.5, 18], [22, 21.5], [19.5, 22.5], [12.5, 22.5], [10, 21.5], [7.5, 18], [8, 11.5]];
    const turn = p => p.f === 1 || p.f === 3; // 걸을 때 태엽이 돌아간다
    function hatTop(b, x0, x1, bx0, bx1) {
      // 납작한 밀짚모자: 챙(7~8행) + 각진 모자 꼭대기(3~6행) + 분홍 띠 + 새싹
      R(b, bx0 + 1, 7, bx1 - bx0 - 1, 1, hat);
      R(b, bx0, 8, bx1 - bx0 + 1, 1, hat);
      Poly(b, [[x0, 7], [x0 + 1.5, 2.5], [x1 - 1.5, 2.5], [x1, 7]], hat);
      R(b, x0, 5, x1 - x0, 2, PK, [hat]);
      Recolor(b, (x, y) => y <= 8 && x >= x1 - 2, { [hat]: hatD, [PK]: PKD });
      Recolor(b, (x, y) => y === 8 && x > bx0 + 3, { [hat]: hatD });
      R(b, x0 + 2, 3, 5, 1, hatL, [hat]);
      R(b, bx0 + 1, 7, 6, 1, hatL, [hat]);
      S(b, x0 + 3, 4, hatD, [hat]);
      S(b, x0 + 6, 4, hatD, [hat]);
      const cx = (x0 + x1) >> 1;
      S(b, cx, 2, '#4fbf5f');
      S(b, cx - 1, 1, GR);
      S(b, cx + 1, 1, GR);
    }
    function front(b, p) {
      // 태엽 (어깨 뒤로 솟은 손잡이)
      R(b, 26, 20, 2, 6, brD);
      if (turn(p)) {
        R(b, 26, 13, 2, 8, br);
        R(b, 26, 13, 1, 8, brL);
      } else {
        R(b, 23, 12, 4, 7, br);
        R(b, 27, 12, 4, 7, br);
        R(b, 23, 12, 7, 1, brL);
        R(b, 30, 13, 1, 6, brD);
        R(b, 24, 14, 2, 3, brD);
        R(b, 28, 14, 2, 3, brD);
        R(b, 26, 19, 2, 1, br);
      }
      // 등딱지 (몸통 양옆으로 넓게)
      Poly(b, [[8, 24], [24, 24], [27, 27], [27, 37], [24, 41], [8, 41], [5, 37], [5, 27]], shl);
      Recolor(b, (x, y) => x >= 24 && y >= 24, { [shl]: shlD });
      R(b, 5, 28, 1, 8, shlL, [shl]);
      R(b, 6, 27, 1, 3, shlL, [shl]);
      // 팔
      R(b, 5, 26, 3, 9 + p.al, sk);
      R(b, 5, 27, 1, 5, skL);
      R(b, 5, 33 + p.al, 3, 1, br);
      R(b, 5, 34 + p.al, 3, 3, sk);
      S(b, 7, 36 + p.al, skD);
      R(b, 24, 26, 3, 9 + p.ar, skD);
      R(b, 24, 33 + p.ar, 3, 1, brD);
      R(b, 24, 34 + p.ar, 3, 3, skD);
      // 배딱지 + 정원 앞치마
      R(b, 9, 24, 14, 17, pl);
      R(b, 20, 24, 3, 17, plD);
      R(b, 10, 28, 12, 11, ap);
      R(b, 11, 24, 2, 4, ap);
      R(b, 19, 24, 2, 4, apD);
      Recolor(b, (x, y) => x >= 19 && y >= 28 && y <= 38, { [ap]: apD });
      R(b, 10, 28, 1, 10, apL);
      R(b, 10, 28, 9, 1, apL);
      R(b, 10, 38, 12, 1, apD);
      R(b, 13, 32, 6, 4, apL);
      R(b, 13, 32, 6, 1, '#b6a6ea');
      R(b, 18, 33, 1, 3, ap);
      S(b, 15, 31, '#4fbf5f');
      S(b, 15, 30, GR);
      S(b, 16, 29, GR);
      S(b, 14, 30, GR);
      S(b, 17, 34, CY);
      // 뜨개 목도리
      R(b, 10, 22, 12, 3, sc);
      R(b, 19, 22, 3, 3, scD);
      R(b, 10, 22, 5, 1, scL);
      R(b, 17, 25, 3, 4, sc);
      R(b, 19, 25, 1, 4, scD);
      S(b, 17, 29, scD);
      S(b, 19, 29, scD);
      // 얼굴: 정수리는 좁고 볼이 넓은 거북 얼굴 + 밝은 부리
      Poly(b, HEAD, sk);
      Recolor(b, (x, y) => x >= 22 && y >= 8 && y <= 22, { [sk]: skD });
      R(b, 9, 11, 1, 4, skL, [sk]);
      Poly(b, [[10.5, 17.5], [21.5, 17.5], [22, 19.5], [19, 22.5], [13, 22.5], [10, 19.5]], skL, [sk, skD]);
      Recolor(b, (x, y) => x >= 20 && y >= 17 && y <= 22, { [skL]: '#a6dc9c' });
      R(b, 9, 9, 14, 1, skD, [sk, skL]);
      S(b, 13, 19, skK);
      R(b, 14, 20, 4, 1, skK);
      S(b, 18, 19, skK);
      S(b, 15, 18, skD);
      S(b, 17, 18, skD);
      R(b, 10, 17, 2, 1, '#ffa9b8');
      R(b, 20, 17, 2, 1, '#f494a6');
      // 돋보기 안경 (황동 테 + 청록 렌즈)
      R(b, 9, 11, 7, 6, br);
      R(b, 16, 11, 7, 6, br);
      R(b, 9, 16, 14, 1, brD);
      R(b, 22, 12, 1, 5, brD);
      R(b, 10, 12, 5, 4, lens);
      R(b, 17, 12, 5, 4, lens);
      S(b, 14, 15, '#8fe6da');
      S(b, 21, 15, '#8fe6da');
      eye(b, 12, 12, p.blink, eyeC);
      eye(b, 18, 12, p.blink, eyeC);
      S(b, 8, 13, brD);
      S(b, 23, 13, brD);
      hatTop(b, 10, 22, 4, 27);
    }
    function back(b, p) {
      // 팔
      R(b, 4, 27, 3, 8 + p.al, sk);
      R(b, 4, 28, 1, 4, skL);
      R(b, 4, 33 + p.al, 3, 1, br);
      R(b, 4, 34 + p.al, 3, 3, sk);
      R(b, 25, 27, 3, 8 + p.ar, skD);
      R(b, 25, 33 + p.ar, 3, 1, brD);
      R(b, 25, 34 + p.ar, 3, 3, skD);
      // 꼬리
      R(b, 15, 41, 2, 2, sk);
      S(b, 16, 43, skD);
      // 등딱지: 각진 육각 판
      Poly(b, [[10, 23], [22, 23], [28, 30], [26, 38], [21, 41.5], [11, 41.5], [6, 38], [4, 30]], shl);
      Recolor(b, (x, y) => (x >= 23 || y >= 39) && y >= 23, { [shl]: shlD });
      Poly(b, [[12.5, 27], [19.5, 27], [22.5, 32], [19.5, 37], [12.5, 37], [9.5, 32]], shlL, [shl, shlD]);
      Line(b, 12, 26, 10, 23, shlK);
      Line(b, 19, 26, 21, 23, shlK);
      Line(b, 23, 32, 27, 31, shlK);
      Line(b, 20, 37, 22, 41, shlK);
      Line(b, 12, 37, 10, 41, shlK);
      Line(b, 9, 32, 5, 31, shlK);
      Line(b, 12, 26, 19, 26, shlK);
      Line(b, 12, 37, 19, 37, shlK);
      Line(b, 12, 26, 9, 32, shlK);
      Line(b, 9, 32, 12, 37, shlK);
      Line(b, 19, 26, 22, 32, shlK);
      Line(b, 22, 32, 19, 37, shlK);
      R(b, 6, 29, 1, 4, shlL, [shl]);
      R(b, 11, 24, 6, 1, shlL, [shl]);
      // 황동 태엽 (걸을 때 돌아감)
      if (turn(p)) {
        R(b, 14, 25, 4, 4, br);
        R(b, 14, 35, 4, 4, br);
        R(b, 15, 26, 2, 2, brD);
        R(b, 15, 36, 2, 2, brD);
        R(b, 14, 25, 4, 1, brL);
        R(b, 17, 35, 1, 4, brD);
      } else {
        R(b, 9, 30, 5, 4, br);
        R(b, 18, 30, 5, 4, br);
        R(b, 10, 31, 2, 2, brD);
        R(b, 20, 31, 2, 2, brD);
        R(b, 9, 30, 5, 1, brL);
        R(b, 18, 30, 5, 1, brL);
        R(b, 22, 31, 1, 3, brD);
      }
      R(b, 14, 30, 4, 4, brD);
      R(b, 15, 31, 2, 2, br);
      S(b, 15, 31, brL);
      // 목도리 (뒤)
      R(b, 10, 22, 12, 2, sc);
      R(b, 19, 22, 3, 2, scD);
      R(b, 10, 22, 5, 1, scL);
      // 뒤통수
      Poly(b, HEAD, sk);
      Recolor(b, (x, y) => x >= 22 && y >= 8 && y <= 22, { [sk]: skD });
      R(b, 9, 11, 1, 4, skL, [sk]);
      R(b, 9, 9, 14, 1, skD, [sk, skL]);
      R(b, 10, 18, 12, 1, skD, [sk]);
      R(b, 11, 20, 10, 1, skD, [sk]);
      R(b, 12, 12, 2, 1, skD);
      R(b, 18, 14, 2, 1, skD);
      S(b, 15, 15, skD);
      R(b, 12, 10, 4, 1, skL, [sk]);
      S(b, 8, 13, brD);
      S(b, 23, 13, brD);
      hatTop(b, 10, 22, 4, 27);
      // 모자 띠 매듭과 늘어진 끈
      R(b, 15, 5, 2, 2, PKL);
      R(b, 14, 7, 2, 4, PK);
      R(b, 17, 7, 2, 5, PKD);
    }
    function side(b, p) {
      const st = p.st;
      // 먼 팔
      if (st > 0) {
        Poly(b, [[9, 27], [13, 27], [9, 34], [5, 34]], skD);
        R(b, 5, 34, 3, 2, skD);
      }
      // 태엽 (등 뒤로 튀어나옴)
      R(b, 26, 30, 2, 2, brD);
      if (turn(p)) {
        R(b, 28, 30, 3, 2, br);
        R(b, 28, 30, 3, 1, brL);
      } else {
        R(b, 28, 26, 3, 4, br);
        R(b, 28, 32, 3, 4, br);
        R(b, 29, 30, 1, 2, br);
        R(b, 28, 26, 3, 1, brL);
        S(b, 29, 28, brD);
        S(b, 29, 33, brD);
        R(b, 30, 33, 1, 3, brD);
      }
      // 등딱지 (옆)
      Poly(b, [[15, 23], [21, 23], [25, 27], [26.5, 33], [24.5, 39], [20, 41], [15, 41]], shl);
      Recolor(b, (x, y) => (x >= 24 || y >= 39) && y >= 23, { [shl]: shlD });
      Line(b, 16, 23, 21, 23, shlL, [shl]);
      Line(b, 22, 24, 24, 26, shlL, [shl]);
      Line(b, 20, 25, 20, 39, shlK, [shl, shlD]);
      Line(b, 17, 31, 25, 31, shlK, [shl, shlD]);
      Line(b, 20, 25, 23, 27, shlK, [shl, shlD]);
      Line(b, 20, 37, 23, 39, shlK, [shl, shlD]);
      // 배딱지 + 앞치마
      R(b, 10, 25, 7, 16, pl);
      R(b, 15, 25, 2, 16, plD);
      R(b, 10, 28, 6, 11, ap);
      R(b, 10, 28, 1, 10, apL);
      R(b, 10, 38, 6, 1, apD);
      R(b, 15, 28, 1, 10, apD);
      R(b, 12, 24, 2, 4, ap);
      R(b, 11, 33, 3, 3, apL);
      S(b, 12, 32, GR);
      S(b, 12, 34, CY);
      // 목 + 목도리
      R(b, 11, 20, 7, 4, skD);
      R(b, 10, 22, 9, 3, sc);
      R(b, 16, 22, 3, 3, scD);
      R(b, 10, 22, 4, 1, scL);
      R(b, 17, 25, 3, 4, sc);
      R(b, 19, 25, 1, 4, scD);
      // 옆얼굴: 앞으로 내민 목 + 부리
      Poly(b, [[7.5, 9], [17, 8.5], [20, 11], [20.5, 17], [18.5, 21], [13, 22.5], [8, 22], [4.5, 20.5], [3.5, 18], [5, 14.5], [7, 12]], sk);
      Recolor(b, (x, y) => x >= 18 && y >= 8 && y <= 22, { [sk]: skD });
      Poly(b, [[3.5, 18], [5, 15.5], [11, 16.5], [13, 19], [12, 22.5], [8, 22], [4.5, 20.5]], skL, [sk]);
      R(b, 7, 9, 12, 1, skD, [sk]);
      Line(b, 5, 20, 9, 20, skK);
      S(b, 10, 19, skK);
      S(b, 5, 17, skD);
      R(b, 12, 18, 2, 1, '#ffa9b8');
      R(b, 14, 19, 4, 1, skD, [sk]);
      // 안경
      R(b, 6, 11, 7, 6, br);
      R(b, 6, 16, 7, 1, brD);
      R(b, 12, 12, 1, 5, brD);
      R(b, 7, 12, 5, 4, lens);
      S(b, 11, 15, '#8fe6da');
      eye(b, 8, 12, p.blink, eyeC);
      R(b, 13, 13, 6, 1, brD);
      hatTop(b, 8, 20, 2, 23);
      R(b, 20, 6, 2, 3, PKD);
      S(b, 21, 9, PK);
      S(b, 21, 10, PKD);
      // 가까운 팔
      const wx = 12 + 3 * st;
      Poly(b, [[12, 26], [16, 26], [wx + 4, 33], [wx, 33]], sk);
      Line(b, 15, 27, wx + 3, 32, skD, [sk]);
      Line(b, 12, 27, wx, 32, skL, [sk]);
      R(b, wx, 33, 4, 1, br);
      R(b, wx, 34, 4, 3, sk);
      R(b, wx + 3, 34, 1, 3, skD);
      if (st < 0) Poly(b, [[10, 28], [11, 28], [8, 33], [6, 33]], skD, [null]);
    }
    reg('halmae', {
      legs(b, view, p) {
        if (view === 1) legsSide(b, p, LEG);
        else legsFront(b, p, view === 3 ? LEGB : LEG);
      },
      front: front,
      side: side,
      back: back
    });
  })();

  // ------------------------------------------------------------------ 로봇·꼬마용 다리 (굵기와 시작 행을 고를 수 있음)
  // o: { x0, x1 (왼·오른 다리 x), w, top, leg:[기본,그늘], boot:[기본,그늘], bootH, sole, acc, back, nx, fx (옆모습 가까운·먼 다리 x), stride }
  function legsF(b, p, o) {
    const lifts = [p.ll, p.lr],
      bh = o.bootH || 4;
    for (let s = 0; s < 2; s++) {
      const x = s ? o.x1 : o.x0,
        by = 52 - bh - lifts[s],
        bw = o.w + 2;
      R(b, x, o.top, o.w, by - o.top, o.leg[0]);
      R(b, x + o.w - 1, o.top, 1, by - o.top, o.leg[1]);
      if (s) R(b, x, o.top, 1, by - o.top, o.leg[1]);
      if (o.knee) R(b, x, o.top + ((by - o.top) >> 1), o.w, 1, o.knee);
      R(b, x - 1, by, bw, bh, o.boot[0]);
      R(b, x - 1 + bw - 2, by, 2, bh - 1, o.boot[1]);
      R(b, x - 1, by + bh - 1, bw, 1, o.sole);
      if (o.back) R(b, x + ((o.w - 2) >> 1), by, 2, bh - 1, o.acc);
      else R(b, x, by + 1, 2, 1, o.acc);
    }
  }
  function legsS(b, p, o) {
    const st = p.st,
      bh = o.bootH || 4,
      k = o.stride == null ? 3 : o.stride,
      legs = [
        { near: 0, hx: o.fx, ax: o.fx + k * st, lift: st ? (st > 0 ? 1 : 0) : p.lr * 2 },
        { near: 1, hx: o.nx, ax: o.nx - k * st, lift: st ? (st < 0 ? 1 : 0) : p.ll * 2 }
      ];
    legs.forEach(function (L) {
      const by = 52 - bh - L.lift,
        c = L.near ? o.leg[0] : o.leg[1],
        bc = L.near ? o.boot[0] : o.boot[1],
        tmp = Buf(CW, CH);
      Poly(tmp, [[L.hx, o.top], [L.hx + o.w, o.top], [L.ax + o.w, by], [L.ax, by]], c);
      if (o.knee) R(tmp, Math.round((L.hx + L.ax) / 2), o.top + ((by - o.top) >> 1), o.w, 1, o.knee);
      R(tmp, L.ax - 1, by, o.w + 2, bh, bc);
      R(tmp, L.ax - 2, by + 1, 1, bh - 1, bc);
      if (L.near) R(tmp, L.ax + o.w - 1, by, 2, bh - 1, o.boot[1]);
      R(tmp, L.ax - 2, by + bh - 1, o.w + 3, 1, o.sole);
      R(tmp, L.ax, by + 1, 2, 1, o.acc);
      paste(b, tmp, 0, 0);
    });
  }

  // ================================================================== 지직 — 수줍은 꼬마 안드로이드 (브라운관 머리 + 화면 얼굴, 휜 안테나, 귀 스피커, 청록 판초, 등에 멘 앰프)
  (function () {
    const m = '#c8d0e0',
      mD = '#8a8fa8',
      mL = '#f1f4fc',
      mK = '#5d627c',
      scr = '#121836',
      scrL = '#1d2750',
      tl = '#2a9d8f',
      tlD = '#1b6f69',
      tlL = '#58d0bc',
      amp = '#2b2f52',
      ampL = '#4a5080',
      ampD = '#1a1c38',
      LEG = { x0: 11, x1: 18, w: 3, top: 38, leg: [mD, mK], knee: mK, boot: ['#eef0fa', '#aab4de'], bootH: 4, sole: PK, acc: CY, nx: 12, fx: 16 },
      LEGB = Object.assign({ back: true }, LEG);
    const BOX = [[7, 9], [25, 9], [27, 11], [27, 23], [25, 25], [7, 25], [5, 23], [5, 11]];
    function antenna(b, x, dir) {
      Line(b, x, 8, x + 2 * dir, 4, mD);
      S(b, x, 8, mK);
      const bx = x + 2 * dir - 1;
      R(b, bx, 1, 3, 3, PK);
      S(b, bx, 1, PKL);
      S(b, bx + 2, 3, PKD);
    }
    function headBox(b) {
      Poly(b, BOX, m);
      Recolor(b, (x, y) => (x >= 24 || y === 24) && y >= 9 && y <= 24, { [m]: mD });
      R(b, 8, 9, 11, 1, mL, [m]);
      R(b, 5, 12, 1, 7, mL, [m]);
      S(b, 6, 10, mD);
      S(b, 25, 10, mK);
      S(b, 6, 23, mD);
      S(b, 25, 23, mK);
    }
    function arms(b, p) {
      R(b, 6, 30, 2, 6 + p.al, m);
      R(b, 7, 30, 1, 6 + p.al, mD);
      R(b, 5, 36 + p.al, 3, 2, m);
      S(b, 7, 37 + p.al, mD);
      R(b, 24, 30, 2, 6 + p.ar, mD);
      R(b, 25, 30, 1, 6 + p.ar, mK);
      R(b, 24, 36 + p.ar, 3, 2, mD);
      S(b, 26, 37 + p.ar, mK);
    }
    function poncho(b) {
      Poly(b, [[11, 27], [21, 27], [25, 38], [7, 38]], tl);
      Recolor(b, (x, y) => x >= 20 && y >= 27 && y <= 37, { [tl]: tlD });
      Line(b, 11, 28, 8, 36, tlL, [tl]);
      R(b, 7, 36, 18, 1, YE, [tl, tlD, tlL]);
      R(b, 20, 36, 5, 1, YED, [YE]);
      R(b, 7, 37, 18, 1, tlD, [tl, tlL]);
    }
    function front(b, p) {
      antenna(b, 15, 1);
      // 귀 스피커
      R(b, 3, 14, 3, 7, mD);
      R(b, 3, 14, 1, 7, m);
      S(b, 4, 17, CY);
      R(b, 26, 14, 3, 7, mK);
      S(b, 27, 17, PK);
      headBox(b);
      // 화면 얼굴
      R(b, 8, 12, 16, 10, scr);
      R(b, 8, 12, 16, 1, '#0a0d20');
      R(b, 9, 13, 5, 1, scrL);
      R(b, 9, 14, 1, 3, scrL);
      if (p.blink) {
        R(b, 11, 16, 3, 1, CY);
        R(b, 18, 16, 3, 1, CY);
      } else {
        R(b, 11, 14, 3, 4, CY);
        R(b, 18, 14, 3, 4, CY);
        S(b, 11, 14, WHT);
        S(b, 18, 14, WHT);
        R(b, 11, 17, 3, 1, CYD);
        R(b, 18, 17, 3, 1, CYD);
      }
      R(b, 9, 19, 2, 1, PK);
      R(b, 21, 19, 2, 1, PK);
      S(b, 14, 19, CYL);
      R(b, 15, 20, 2, 1, CYL);
      S(b, 17, 19, CYL);
      // 화면 아래 스피커 구멍 + 전원등
      R(b, 11, 23, 1, 1, mD);
      R(b, 13, 23, 1, 1, mD);
      R(b, 15, 23, 1, 1, mD);
      R(b, 17, 23, 1, 1, mD);
      S(b, 21, 23, GR);
      R(b, 14, 25, 4, 2, mK);
      arms(b, p);
      poncho(b);
      // 깃 + 가슴 스피커 + 노란 손잡이 + 음표 스티커
      Poly(b, [[11, 26.5], [21, 26.5], [20, 29], [16, 30.5], [12, 29]], tlD);
      R(b, 11, 27, 10, 1, tlL);
      R(b, 13, 31, 6, 5, scr);
      R(b, 13, 31, 6, 1, mK);
      R(b, 15, 33, 2, 2, CY);
      S(b, 15, 33, CYL);
      S(b, 14, 32, mK);
      S(b, 17, 32, mK);
      S(b, 14, 35, mK);
      S(b, 17, 35, mK);
      R(b, 20, 33, 2, 2, YE);
      S(b, 21, 34, YED);
      S(b, 10, 33, PK);
      S(b, 10, 32, PK);
      S(b, 11, 31, PK);
      S(b, 9, 34, PK);
    }
    function back(b, p) {
      antenna(b, 16, -1);
      R(b, 3, 14, 3, 7, mD);
      R(b, 3, 14, 1, 7, m);
      S(b, 4, 17, PK);
      R(b, 26, 14, 3, 7, mK);
      S(b, 27, 17, CY);
      headBox(b);
      // 뒤판: 통풍구 + 스티커 + 충전 단자
      R(b, 9, 12, 14, 10, mD);
      R(b, 9, 12, 14, 1, mK);
      R(b, 22, 13, 1, 9, mK);
      R(b, 11, 14, 8, 1, mK);
      R(b, 11, 16, 8, 1, mK);
      R(b, 11, 18, 8, 1, mK);
      R(b, 20, 15, 2, 2, PK);
      S(b, 20, 15, PKL);
      S(b, 11, 20, YE);
      S(b, 13, 20, CY);
      R(b, 14, 25, 4, 2, mK);
      arms(b, p);
      poncho(b);
      // 늘어진 모자
      Poly(b, [[10, 26.5], [22, 26.5], [21, 29], [16, 31], [11, 29]], tlD);
      R(b, 10, 27, 12, 1, tlL);
      // 등에 멘 작은 앰프
      R(b, 10, 30, 12, 7, amp);
      R(b, 10, 30, 12, 1, ampL);
      R(b, 20, 31, 2, 6, ampD);
      Poly(b, [[13, 31.5], [18, 31.5], [19.5, 33.5], [18, 36], [13, 36], [11.5, 33.5]], scr);
      R(b, 15, 33, 2, 2, CY);
      S(b, 15, 33, CYL);
      S(b, 20, 32, PK);
      S(b, 20, 34, YE);
      // 머리에서 앰프로 가는 전선
      Line(b, 13, 25, 12, 29, PKD);
    }
    function side(b, p) {
      const st = p.st;
      if (st > 0) {
        Poly(b, [[10, 30], [12, 30], [9, 36], [7, 36]], mK);
        R(b, 6, 36, 3, 2, mK);
      }
      // 등 앰프
      R(b, 20, 29, 5, 8, amp);
      R(b, 20, 29, 5, 1, ampL);
      R(b, 24, 30, 1, 7, ampD);
      R(b, 21, 31, 3, 3, scr);
      S(b, 22, 32, CY);
      S(b, 22, 35, PK);
      Line(b, 19, 25, 21, 28, PKD);
      // 판초 (옆)
      Poly(b, [[12, 27], [20, 27], [22, 38], [9, 38]], tl);
      Recolor(b, (x, y) => x >= 18 && y >= 27 && y <= 37, { [tl]: tlD });
      Line(b, 12, 28, 10, 36, tlL, [tl]);
      R(b, 9, 36, 13, 1, YE, [tl, tlD, tlL]);
      R(b, 18, 36, 4, 1, YED, [YE]);
      R(b, 9, 37, 13, 1, tlD, [tl, tlL]);
      R(b, 12, 27, 8, 1, tlL);
      R(b, 14, 25, 4, 2, mK);
      antenna(b, 16, 1);
      // 브라운관 옆모습: 앞은 두툼한 테, 뒤로 갈수록 좁아짐
      Poly(b, [[6, 9], [19, 9], [25, 11.5], [26, 13], [26, 21], [25, 22.5], [19, 25], [6, 25], [4, 23], [4, 11]], m);
      Recolor(b, (x, y) => (x >= 20 || y === 24) && y >= 9 && y <= 24, { [m]: mD });
      R(b, 7, 9, 10, 1, mL, [m]);
      R(b, 12, 10, 1, 14, mD);
      // 화면 (비스듬히 보임)
      R(b, 5, 12, 7, 10, scr);
      R(b, 5, 12, 7, 1, '#0a0d20');
      R(b, 9, 13, 2, 1, scrL);
      if (p.blink) R(b, 7, 16, 2, 1, CY);
      else {
        R(b, 7, 14, 2, 4, CY);
        S(b, 7, 14, WHT);
        R(b, 7, 17, 2, 1, CYD);
      }
      R(b, 9, 19, 2, 1, PK);
      R(b, 5, 20, 2, 1, CYL);
      // 귀 스피커
      R(b, 14, 13, 6, 8, mD);
      R(b, 14, 13, 6, 1, m);
      R(b, 19, 14, 1, 7, mK);
      R(b, 15, 15, 4, 4, scr);
      R(b, 16, 16, 2, 2, CY);
      S(b, 16, 16, CYL);
      // 뒤 통풍구
      R(b, 22, 14, 3, 1, mK);
      R(b, 22, 16, 3, 1, mK);
      R(b, 22, 18, 3, 1, mK);
      // 가까운 팔
      const wx = 14 + 3 * st;
      Poly(b, [[15, 29], [17, 29], [wx + 2, 36], [wx, 36]], m);
      Line(b, 16, 30, wx + 1, 35, mD, [m]);
      R(b, wx - 1, 36, 3, 2, m);
      S(b, wx + 1, 37, mD);
    }
    reg('jijik', {
      legs(b, view, p) {
        if (view === 1) legsS(b, p, LEG);
        else legsF(b, p, view === 3 ? LEGB : LEG);
      },
      front: front,
      side: side,
      back: back
    });
  })();

  // ================================================================== 너트 — 고물 수집 너구리 (이마 고글, 눈가 무늬, 공구 벨트, 오른손 자석 장갑, 줄무늬 꼬리, 고물 배낭)
  (function () {
    const fur = '#9a98a8',
      furD = '#737189',
      furL = '#c6c4d6',
      mask = '#3a3848',
      maskD = '#2a2838',
      muz = '#ebe9f4',
      muzD = '#c2c0d4',
      earIn = '#ff9ec4',
      nose = '#241c2c',
      shine = '#fff3c4',
      vest = '#a2683a',
      vestD = '#734828',
      vestL = '#cc9360',
      belt = '#3b2a22',
      beltL = '#5e4636',
      pack = '#59608a',
      packD = '#3c4268',
      packL = '#8a92bd',
      LEG = { pants: ['#46486a', '#30324c', '#46486a'], boot: ['#7a4a2c', '#573320'], bootH: 5, sole: YE, acc: CY },
      LEGB = Object.assign({ back: true }, LEG);
    const HEAD = [[10, 7], [22, 7], [25.5, 10.5], [26, 14], [29.5, 18.5], [24.5, 19.5], [21, 22.5], [11, 22.5], [7.5, 19.5], [2.5, 18.5], [6, 14], [6.5, 10.5]];
    // 자석 장갑 (말굽자석 + 주황 소매끝). 홀수 걸음에 청록 불꽃
    function magnet(b, x, y, p, dim) {
      const r = dim ? '#c23a50' : RD;
      R(b, x, y, 6, 2, OR);
      R(b, x, y + 2, 6, 2, r);
      R(b, x, y + 4, 2, 3, r);
      R(b, x + 4, y + 4, 2, 3, r);
      R(b, x, y + 6, 2, 1, MTL);
      R(b, x + 4, y + 6, 2, 1, MTL);
      S(b, x, y + 2, '#ff9aa8');
      R(b, x + 5, y + 2, 1, 4, '#c23a50');
      if (p.f === 1 || p.f === 3) {
        S(b, x + 2, y + 6, CY);
        S(b, x + 3, y + 5, CYL);
      } else S(b, x + 3, y + 6, CYD);
    }
    function goggles(b) {
      R(b, 7, 8, 18, 2, belt);
      R(b, 8, 6, 7, 5, MT);
      R(b, 17, 6, 7, 5, MT);
      R(b, 8, 10, 7, 1, MTD);
      R(b, 17, 10, 7, 1, MTD);
      R(b, 23, 7, 1, 4, MTD);
      R(b, 14, 7, 1, 4, MTD);
      R(b, 8, 6, 6, 1, MTL);
      R(b, 17, 6, 6, 1, MTL);
      R(b, 9, 7, 5, 3, YE);
      R(b, 18, 7, 5, 3, YE);
      R(b, 9, 7, 2, 1, YEL);
      R(b, 18, 7, 2, 1, YEL);
      R(b, 12, 9, 2, 1, YED);
      R(b, 21, 9, 2, 1, YED);
      R(b, 15, 8, 2, 1, MTD);
    }
    function ears(b, isBack) {
      Poly(b, [[6.5, 10], [7.5, 2], [13.5, 7.5]], fur);
      S(b, 8, 3, furL);
      Poly(b, [[25.5, 10], [24.5, 2], [18.5, 7.5]], furD);
      if (isBack) {
        R(b, 8, 4, 1, 3, furL);
        S(b, 9, 3, mask);
        S(b, 23, 3, mask);
        return;
      }
      Poly(b, [[8, 8.5], [8.5, 4.5], [11.5, 7.5]], earIn);
      Poly(b, [[24, 8.5], [23.5, 4.5], [20.5, 7.5]], '#e88ab0');
    }
    function torso(b, p, isBack) {
      // 왼쪽 팔(화면 왼쪽) + 오른쪽 팔
      R(b, 4, 26, 4, 8 + p.al, fur);
      R(b, 5, 25, 3, 1, fur);
      R(b, 4, 27, 1, 5, furL);
      R(b, 24, 26, 4, 8 + p.ar, furD);
      R(b, 24, 25, 3, 1, furD);
      if (isBack) {
        R(b, 4, 34 + p.al, 4, 3, mask);
        magnet(b, 23, 33 + p.ar, p, true);
      } else {
        magnet(b, 3, 33 + p.al, p);
        R(b, 24, 34 + p.ar, 4, 3, maskD);
      }
      R(b, 9, 24, 14, 14, vest);
      R(b, 8, 25, 16, 4, vest);
      Recolor(b, (x, y) => x >= 20 && x <= 23 && y >= 24 && y <= 37, { [vest]: vestD });
      R(b, 8, 26, 1, 3, vestL);
      R(b, 9, 29, 1, 8, vestL);
    }
    function beltOn(b, x, w) {
      R(b, x, 33, w, 3, belt);
      R(b, x, 33, w, 1, beltL);
    }
    function front(b, p) {
      // 꼬리 (몸 뒤로 살짝)
      Poly(b, [[23, 31], [28, 27.5], [30.5, 30], [30.5, 37], [28, 41], [23, 41]], furD);
      Recolor(b, (x, y) => x >= 24 && (y === 30 || y === 31 || y === 35 || y === 36 || y === 40), { [furD]: mask });
      ears(b);
      Poly(b, HEAD, fur);
      Recolor(b, (x, y) => x >= 23 && y >= 7 && y <= 22, { [fur]: furD });
      // 눈가 무늬 두 쪽 + 흰 눈썹
      Poly(b, [[5.5, 13.5], [8.5, 11.5], [14, 12], [15, 15], [13, 18], [7.5, 18], [3.5, 18]], mask, [fur, furD]);
      Poly(b, [[26.5, 13.5], [23.5, 11.5], [18, 12], [17, 15], [19, 18], [24.5, 18], [28.5, 18]], maskD, [fur, furD]);
      R(b, 8, 11, 6, 1, muz, [fur]);
      R(b, 18, 11, 6, 1, muzD, [fur, furD]);
      if (p.blink) {
        R(b, 10, 15, 3, 1, shine);
        R(b, 19, 15, 3, 1, shine);
      } else {
        R(b, 10, 13, 3, 3, shine);
        R(b, 19, 13, 3, 3, shine);
        eye(b, 11, 13, false, '#1a1626');
        eye(b, 19, 13, false, '#1a1626');
      }
      // 주둥이
      Poly(b, [[11.5, 17.5], [20.5, 17.5], [21.5, 20], [19, 22.5], [13, 22.5], [10.5, 20]], muz, [fur, furD, mask, maskD]);
      Recolor(b, (x, y) => x >= 19 && y >= 17 && y <= 22, { [muz]: muzD });
      R(b, 15, 18, 2, 2, nose);
      S(b, 15, 18, '#7a6e88');
      R(b, 15, 20, 2, 1, '#6a5e78');
      S(b, 14, 21, '#6a5e78');
      S(b, 17, 21, '#6a5e78');
      R(b, 9, 19, 2, 1, '#ffa9b8');
      R(b, 21, 19, 2, 1, '#f494a6');
      goggles(b);
      torso(b, p, false);
      // 분홍 목수건
      Poly(b, [[10.5, 22.5], [21.5, 22.5], [16, 29.5]], PK);
      Recolor(b, (x, y) => x >= 17 && y >= 22 && y <= 29, { [PK]: PKD });
      R(b, 11, 23, 5, 1, PKL, [PK]);
      // 가슴 주머니 (드라이버) + 덧댄 천
      R(b, 10, 29, 4, 3, vestD);
      R(b, 10, 29, 4, 1, vestL);
      R(b, 11, 26, 1, 3, CY);
      S(b, 11, 25, MTL);
      R(b, 18, 29, 4, 3, vestD);
      R(b, 19, 30, 2, 1, YE);
      beltOn(b, 8, 16);
      R(b, 15, 33, 2, 3, YE);
      S(b, 15, 33, YEL);
      R(b, 9, 34, 4, 4, vestD);
      R(b, 9, 34, 4, 1, vestL);
      S(b, 11, 36, CY);
      R(b, 20, 35, 1, 4, MTL);
      R(b, 19, 39, 3, 1, MTL);
      S(b, 20, 39, MTD);
      R(b, 9, 37, 14, 1, vestD, [vest]);
    }
    function backpack(b) {
      // 삐죽 솟은 파이프 + 안테나
      R(b, 19, 17, 2, 8, MT);
      R(b, 19, 17, 1, 8, MTL);
      R(b, 18, 16, 4, 2, MTD);
      Line(b, 11, 24, 11, 15, MTD);
      R(b, 10, 13, 3, 2, PK);
      S(b, 10, 13, PKL);
      // 배낭 틀
      Poly(b, [[10, 24], [22, 24], [24, 26], [24, 35], [22, 37], [10, 37], [8, 35], [8, 26]], pack);
      Recolor(b, (x, y) => (x >= 21 || y >= 36) && y >= 24 && y <= 37, { [pack]: packD });
      R(b, 10, 24, 9, 1, packL, [pack]);
      R(b, 8, 27, 1, 6, packL, [pack]);
      R(b, 10, 27, 12, 1, packD);
      // 달아 놓은 톱니 + 표시등 + 덮개 끈
      Poly(b, [[13, 29.5], [17, 29.5], [18.5, 32], [17, 34.5], [13, 34.5], [11.5, 32]], YE);
      R(b, 14, 31, 2, 2, packD);
      S(b, 13, 30, YEL);
      R(b, 16, 33, 2, 1, YED);
      S(b, 20, 30, CY);
      S(b, 20, 32, PK);
      R(b, 10, 35, 4, 1, packL);
    }
    function back(b, p) {
      ears(b, true);
      Poly(b, HEAD, fur);
      Recolor(b, (x, y) => x >= 23 && y >= 7 && y <= 22, { [fur]: furD });
      R(b, 11, 7, 7, 1, furL, [fur]);
      // 뒤통수 무늬 + 고글 끈과 버클
      R(b, 14, 11, 4, 1, furD, [fur]);
      R(b, 13, 14, 6, 1, furD, [fur]);
      R(b, 12, 17, 8, 1, furD, [fur]);
      R(b, 10, 20, 12, 1, furD, [fur]);
      R(b, 6, 9, 20, 2, belt);
      R(b, 6, 9, 20, 1, beltL);
      R(b, 14, 8, 4, 4, MT);
      R(b, 14, 8, 4, 1, MTL);
      S(b, 16, 10, YE);
      torso(b, p, true);
      beltOn(b, 8, 16);
      R(b, 9, 37, 14, 1, vestD, [vest]);
      // 꼬리 (오른쪽 아래로 늘어짐)
      Poly(b, [[17, 36], [22, 35], [28, 39], [29.5, 44], [27, 47.5], [22, 46], [18, 41]], fur);
      Recolor(b, (x, y) => y >= 35 && y <= 47 && (x + y) % 7 < 2 && x >= 17, { [fur]: mask });
      Recolor(b, (x, y) => y >= 44 && x >= 22, { [fur]: furD });
      backpack(b);
    }
    // glove = 가까운 팔에 자석 장갑 (오른쪽을 볼 때)
    function side(b, p, glove) {
      const st = p.st;
      if (st > 0) {
        Poly(b, [[9, 26], [13, 26], [9, 34], [5, 34]], furD);
        if (glove) R(b, 5, 34, 4, 3, maskD);
        else magnet(b, 4, 33, p, true);
      }
      // 꼬리
      Poly(b, [[20, 34], [26, 29], [30.5, 32], [30.5, 40], [27, 44.5], [22, 41]], fur);
      Recolor(b, (x, y) => x >= 20 && y >= 29 && y <= 44 && (x - y + 40) % 6 < 2, { [fur]: mask });
      Recolor(b, (x, y) => x >= 28 && y >= 29 && y <= 44, { [fur]: furD });
      // 배낭 (옆) + 파이프·안테나
      R(b, 24, 16, 2, 8, MT);
      R(b, 24, 16, 1, 8, MTL);
      Line(b, 22, 23, 22, 14, MTD);
      R(b, 21, 12, 3, 2, PK);
      S(b, 21, 12, PKL);
      Poly(b, [[21, 23], [26, 23], [28, 25], [28, 33], [21, 33]], pack);
      Recolor(b, (x, y) => (x >= 26 || y >= 32) && y >= 23 && y <= 33, { [pack]: packD });
      R(b, 22, 23, 4, 1, packL, [pack]);
      R(b, 22, 26, 6, 1, packD);
      S(b, 25, 29, CY);
      // 조끼
      R(b, 9, 25, 13, 13, vest);
      R(b, 10, 24, 11, 1, vest);
      Recolor(b, (x, y) => x >= 19 && x <= 21 && y >= 24 && y <= 37, { [vest]: vestD });
      R(b, 9, 27, 1, 9, vestL);
      R(b, 9, 37, 13, 1, vestD);
      beltOn(b, 9, 13);
      R(b, 10, 34, 3, 4, vestD);
      R(b, 10, 34, 3, 1, vestL);
      S(b, 11, 36, CY);
      // 귀
      Poly(b, [[9, 9.5], [10.5, 2.5], [14.5, 8]], furD);
      Poly(b, [[14, 9.5], [16.5, 1.5], [22, 8]], fur);
      Poly(b, [[16, 8.3], [17, 4], [20, 7.8]], earIn);
      // 옆얼굴: 뾰족한 주둥이 + 뒤로 뻗친 볼털
      Poly(b, [[10, 7], [21, 7], [24.5, 10.5], [25, 15], [28.5, 19], [23.5, 19.5], [20, 22.5], [11, 22.5], [7, 21.5], [3.5, 20.5], [2, 18.5], [4.5, 16], [7, 11]], fur);
      Recolor(b, (x, y) => x >= 22 && y >= 7 && y <= 22, { [fur]: furD });
      Poly(b, [[5.5, 14], [8.5, 11.5], [13, 12], [15, 14], [14.5, 17.5], [9, 18.5], [5, 17]], mask, [fur]);
      R(b, 8, 11, 5, 1, muz, [fur]);
      if (p.blink) R(b, 8, 15, 3, 1, shine);
      else {
        R(b, 8, 13, 3, 3, shine);
        eye(b, 8, 13, false, '#1a1626');
      }
      Poly(b, [[2, 18.5], [4.5, 16.5], [9.5, 18], [12, 19.5], [11, 22.5], [7, 21.5], [3.5, 20.5]], muz, [fur, mask]);
      R(b, 2, 17, 2, 2, nose);
      S(b, 2, 17, '#7a6e88');
      Line(b, 4, 20, 7, 20, '#6a5e78');
      R(b, 12, 19, 2, 1, '#ffa9b8');
      // 이마 고글 (옆)
      R(b, 12, 8, 13, 2, belt);
      R(b, 6, 6, 7, 5, MT);
      R(b, 6, 6, 6, 1, MTL);
      R(b, 6, 10, 7, 1, MTD);
      R(b, 12, 7, 1, 4, MTD);
      R(b, 7, 7, 5, 3, YE);
      R(b, 7, 7, 2, 1, YEL);
      R(b, 10, 9, 2, 1, YED);
      // 목수건
      Poly(b, [[10, 22], [20, 22], [19, 25], [12, 27.5]], PK);
      R(b, 16, 22, 4, 3, PKD, [PK]);
      R(b, 11, 22, 4, 1, PKL, [PK]);
      Poly(b, [[19, 23], [23, 25], [20, 27]], PKD);
      // 가까운 팔
      const wx = 13 + 3 * st;
      Poly(b, [[13, 26], [17, 26], [wx + 4, 34], [wx, 34]], fur);
      Line(b, 13, 27, wx, 33, furL, [fur]);
      Line(b, 16, 27, wx + 3, 33, furD, [fur]);
      if (glove) magnet(b, wx - 1, 33, p);
      else R(b, wx, 34, 4, 3, mask);
    }
    G.addCharHD(
      'nut',
      function (b, view, p) {
        const u = Buf(CW, CH);
        if (view === 0) {
          legsFront(b, p, LEG);
          front(u, p);
        } else if (view === 3) {
          legsFront(b, p, LEGB);
          back(u, p);
        } else {
          legsSide(b, p, LEG);
          side(u, p, view === 2);
        }
        paste(b, u, 0, p.bob);
        if (view === 2) HD.flipX(b);
      },
      { ownRight: true }
    );
  })();

  // ================================================================== 딸깍 사장 — 걸어 다니는 자판기 로봇 (화면 얼굴, 음료 진열창, 동전 투입구, 나비넥타이, 꼭대기 경광등, 옆구리 네온 「딸깍」)
  (function () {
    const rd = '#e2504a',
      rdD = '#a93434',
      rdL = '#ff9482',
      rdK = '#7a2230',
      gl = '#141a36',
      glK = '#0a0d20',
      glL = '#243060',
      tray = '#2b3358',
      LEG = { x0: 10, x1: 19, w: 3, top: 43, leg: [MT, MTD], boot: ['#3d4570', '#2a3052'], bootH: 4, sole: YE, acc: CY, nx: 11, fx: 17, stride: 2 },
      LEGB = Object.assign({ back: true }, LEG);
    const BOX = [[7, 6], [25, 6], [27, 8], [27, 42], [25, 44], [7, 44], [5, 42], [5, 8]];
    const CANS = [[PK, YE, CY], [GR, OR, PK], [CY, VI, YE]];
    function lamp(b, x, p) {
      R(b, x - 1, 5, 6, 1, MTD);
      R(b, x, 2, 4, 3, YE);
      R(b, x, 2, 2, 1, YEL);
      R(b, x + 3, 3, 1, 2, YED);
      if (p.f === 1 || p.f === 3) R(b, x + 1, 3, 2, 1, WHT);
    }
    function box(b) {
      Poly(b, BOX, rd);
      Recolor(b, (x, y) => (x >= 24 || y >= 42) && y >= 6 && y <= 43, { [rd]: rdD });
      R(b, 8, 6, 12, 1, rdL, [rd]);
      R(b, 5, 9, 1, 22, rdL, [rd]);
    }
    function arms(b, p) {
      R(b, 2, 21, 3, 3, MT);
      S(b, 2, 21, MTL);
      R(b, 2, 24, 2, 7 + p.al, MT);
      R(b, 3, 24, 1, 7 + p.al, MTD);
      const y = 31 + p.al;
      R(b, 1, y, 4, 2, MTL);
      R(b, 1, y + 2, 1, 2, MTL);
      R(b, 4, y + 2, 1, 2, MT);
      S(b, 2, y, CY);
      R(b, 27, 21, 3, 3, MTD);
      R(b, 28, 24, 2, 7 + p.ar, MTD);
      const y2 = 31 + p.ar;
      R(b, 27, y2, 4, 2, MT);
      R(b, 27, y2 + 2, 1, 2, MT);
      R(b, 30, y2 + 2, 1, 2, MTD);
      S(b, 29, y2, PK);
    }
    function front(b, p) {
      lamp(b, 14, p);
      arms(b, p);
      box(b);
      // 화면 얼굴 (깜빡임 = 웃는 눈)
      R(b, 7, 8, 18, 8, gl);
      R(b, 7, 8, 18, 1, glK);
      R(b, 8, 9, 5, 1, glL);
      if (p.blink) {
        S(b, 10, 12, CY);
        S(b, 11, 11, CY);
        S(b, 12, 12, CY);
        S(b, 19, 12, CY);
        S(b, 20, 11, CY);
        S(b, 21, 12, CY);
      } else {
        R(b, 10, 10, 3, 3, CY);
        R(b, 19, 10, 3, 3, CY);
        S(b, 10, 10, WHT);
        S(b, 19, 10, WHT);
        R(b, 10, 12, 3, 1, CYD);
        R(b, 19, 12, 3, 1, CYD);
      }
      S(b, 13, 13, CYL);
      R(b, 14, 14, 4, 1, CYL);
      S(b, 18, 13, CYL);
      S(b, 8, 13, PK);
      S(b, 23, 13, PK);
      // 나비넥타이
      R(b, 12, 16, 3, 2, YE);
      R(b, 17, 16, 3, 2, YED);
      R(b, 15, 16, 2, 2, PK);
      S(b, 12, 16, YEL);
      // 진열창: 음료 캔 3×3
      R(b, 7, 18, 13, 15, gl);
      R(b, 7, 18, 13, 1, glK);
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const col = CANS[r][c],
            x = 8 + c * 4,
            y = 19 + r * 5;
          R(b, x, y, 3, 4, col);
          S(b, x, y, HD.mix(col, '#ffffff', 0.6));
          R(b, x + 2, y + 1, 1, 3, HD.mix(col, '#101020', 0.35));
        }
        if (r < 2) R(b, 7, 23 + r * 5, 13, 1, tray);
      }
      // 오른쪽 조작판: 동전 투입구 + 단추 + 카드 단말
      R(b, 21, 18, 4, 15, rdD);
      R(b, 21, 18, 4, 1, rdK);
      R(b, 22, 20, 2, 4, MTL);
      R(b, 23, 21, 1, 2, glK);
      S(b, 22, 26, CY);
      S(b, 23, 26, YE);
      S(b, 22, 28, PK);
      S(b, 23, 28, GR);
      R(b, 22, 30, 2, 2, gl);
      S(b, 22, 30, CY);
      // 꺼내는 곳 + 아래 네온 띠
      R(b, 8, 35, 16, 5, gl);
      R(b, 8, 35, 16, 1, glK);
      R(b, 9, 36, 14, 3, tray);
      R(b, 9, 36, 14, 1, MTD);
      R(b, 14, 37, 4, 1, MTL);
      R(b, 7, 41, 18, 1, CY);
      R(b, 7, 41, 4, 1, CYL);
      R(b, 21, 41, 4, 1, CYD);
    }
    function back(b, p) {
      lamp(b, 14, p);
      arms(b, p);
      // 전원 플러그 꼬리
      Line(b, 6, 37, 3, 40, tray);
      R(b, 1, 40, 3, 3, YE);
      S(b, 1, 40, YEL);
      S(b, 1, 43, MTL);
      S(b, 3, 43, MTL);
      box(b);
      // 뒤판: 통풍구, 점검문, 경고 줄무늬
      R(b, 8, 9, 16, 26, rdD);
      R(b, 8, 9, 16, 1, rdK);
      R(b, 23, 10, 1, 25, rdK);
      R(b, 10, 11, 12, 1, rdK);
      R(b, 10, 13, 12, 1, rdK);
      R(b, 10, 15, 12, 1, rdK);
      R(b, 10, 18, 12, 12, rd);
      R(b, 10, 18, 12, 1, rdL);
      R(b, 21, 19, 1, 11, rdK);
      S(b, 11, 19, MTL);
      S(b, 20, 19, MTL);
      S(b, 11, 28, MTL);
      S(b, 20, 28, MTD);
      R(b, 14, 23, 4, 1, MTL);
      R(b, 14, 24, 4, 1, MTD);
      R(b, 17, 26, 3, 2, YE);
      S(b, 18, 26, gl);
      S(b, 12, 21, CY);
      S(b, 12, 23, PK);
      R(b, 8, 36, 16, 4, YE);
      Recolor(b, (x, y) => y >= 36 && y <= 39 && (x + y) % 4 < 2, { [YE]: gl });
      R(b, 7, 41, 18, 1, CY);
      R(b, 7, 41, 4, 1, CYL);
      R(b, 21, 41, 4, 1, CYD);
    }
    function side(b, p) {
      const st = p.st;
      lamp(b, 13, p);
      // 옆면 상자
      Poly(b, [[9, 6], [22, 6], [24, 8], [24, 42], [22, 44], [9, 44], [7, 42], [7, 8]], rd);
      Recolor(b, (x, y) => (x >= 22 || y >= 42) && y >= 6 && y <= 43, { [rd]: rdD });
      R(b, 9, 6, 9, 1, rdL, [rd]);
      // 앞면이 비스듬히 보임: 화면 · 진열창 · 꺼내는 곳
      R(b, 7, 8, 3, 8, gl);
      if (p.blink) R(b, 7, 11, 2, 1, CY);
      else {
        R(b, 7, 10, 2, 3, CY);
        S(b, 7, 10, WHT);
      }
      S(b, 7, 14, CYL);
      R(b, 7, 18, 3, 15, gl);
      R(b, 8, 19, 2, 4, PK);
      R(b, 8, 24, 2, 4, GR);
      R(b, 8, 29, 2, 4, CY);
      S(b, 8, 19, PKL);
      S(b, 8, 29, CYL);
      R(b, 7, 35, 3, 5, gl);
      R(b, 7, 16, 2, 2, YE);
      R(b, 10, 7, 1, 36, rdD);
      // 옆판 아래 네온 띠 (글씨판과 팔은 뒤집기가 끝난 뒤에 그린다)
      R(b, 11, 41, 12, 1, CY);
      R(b, 11, 41, 3, 1, CYL);
      R(b, 20, 41, 3, 1, CYD);
      R(b, 12, 8, 9, 1, rdK);
      R(b, 12, 10, 9, 1, rdK);
    }
    // 옆구리 네온 「딸깍」 + 팔. 글씨는 좌우로 뒤집으면 안 되므로 뒤집기가 끝난 뒤에 찍는다 (fl = 오른쪽을 보는 그림)
    function sideTop(b, p, fl) {
      const dy = p.bob,
        rr = (x, y, w, h, c) => R(b, fl ? 32 - x - w : x, y + dy, w, h, c),
        x0 = fl ? 12 : 11;
      R(b, x0, 13 + dy, 9, 23, gl);
      R(b, x0, 13 + dy, 9, 1, glK);
      ['딸', '깍'].forEach(function (ch, i) {
        const t = HD.pixText(ch, 9, 500),
          tx = x0 + Math.max(0, (9 - t.w) >> 1),
          ty = 15 + dy + i * 10 + Math.max(0, (9 - t.h) >> 1);
        for (let k = 0; k < t.pts.length; k++) if (t.pts[k][0] < 9) S(b, tx + t.pts[k][0], ty + t.pts[k][1], i ? CY : YE);
      });
      // 팔 (어깨 관절 + 집게손) — 옆판 뒤쪽 가장자리에 달림
      const wx = 20 + 2 * p.st;
      rr(19, 21, 4, 4, MTD);
      rr(19, 21, 4, 1, MTL);
      rr(20, 22, 1, 1, PK);
      for (let i = 0; i < 7; i++) rr(Math.round(20 + ((wx - 20) * i) / 6), 25 + i, 2, 1, i % 3 === 2 ? MTD : MT);
      rr(wx - 1, 32, 4, 2, MTL);
      rr(wx - 1, 34, 1, 2, MTL);
      rr(wx + 2, 34, 1, 2, MT);
    }
    G.addCharHD(
      'ddalkkak',
      function (b, view, p) {
        const u = Buf(CW, CH);
        if (view === 0) {
          legsF(b, p, LEG);
          front(u, p);
        } else if (view === 3) {
          legsF(b, p, LEGB);
          back(u, p);
        } else {
          legsS(b, p, LEG);
          side(u, p);
        }
        paste(b, u, 0, p.bob);
        if (view === 2) HD.flipX(b);
        if (view === 1 || view === 2) sideTop(b, p, view === 2);
      },
      { ownRight: true, blinkEvery: 4.4 }
    );
  })();

  // ================================================================== 먹물 씨 — 국수 포차의 문어 요리사 (주름 요리 모자 + 네온 띠, 콧수염, 앞치마, 국자 든 다리, 기계 다리 하나, 끝이 빛나는 다리 넷)
  (function () {
    const sk = '#b07ad8',
      skD = '#8a5ab8',
      skL = '#d6acf2',
      skK = '#5a3786',
      suck = '#f8cdf0',
      wh = '#f4f1ff',
      whD = '#c9c6e0',
      whK = '#9d9abc',
      eyeC = '#241630';
    const HEAD = [[9, 9], [23, 9], [27, 12], [27.5, 16], [25, 20.5], [21.5, 24.5], [10.5, 24.5], [7, 20.5], [4.5, 16], [5, 12]];
    // 다리 넷: 사각형 묶음을 따로 그려서 들어 올린다 (짝을 엇갈려 듦)
    const TENT = [
      { r: [[9, 38, 3, 5], [8, 43, 3, 4], [7, 47, 3, 3], [4, 50, 6, 2]], tip: [4, 49], k: 'lr', sh: 0 },
      { r: [[13, 38, 3, 9], [12, 47, 3, 3], [11, 50, 4, 2]], tip: [11, 49], k: 'll', sh: 0 },
      { r: [[16, 38, 3, 9], [17, 47, 3, 3], [17, 50, 4, 2]], tip: [20, 49], k: 'lr', sh: 1 },
      { r: [[20, 38, 3, 5], [21, 43, 3, 4], [22, 47, 3, 3], [22, 50, 6, 2]], tip: [27, 49], k: 'll', sh: 1 }
    ];
    function legsOcto(b, p, isBack) {
      TENT.forEach(function (T) {
        const tmp = Buf(CW, CH),
          c = T.sh ? skD : sk,
          cD = T.sh ? skK : skD;
        T.r.forEach(function (q, i) {
          R(tmp, q[0], q[1], q[2], q[3], c);
          if (i < T.r.length - 1) R(tmp, q[0] + q[2] - 1, q[1], 1, q[3], cD);
          else {
            R(tmp, q[0], q[1] + 1, q[2], 1, cD);
            if (!isBack) for (let x = q[0] + 1; x < q[0] + q[2]; x += 2) S(tmp, x, q[1] + 1, suck);
          }
        });
        if (!T.sh) R(tmp, T.r[0][0], 38, 1, 8, skL, [sk]);
        S(tmp, T.tip[0], T.tip[1], c);
        S(tmp, T.tip[0], T.tip[1] - 1, CY);
        paste(b, tmp, 0, -p[T.k]);
      });
    }
    function hat(b, x0, w) {
      // 주름 잡힌 요리 모자 (각진 봉우리 셋) + 분홍 네온 띠
      const x1 = x0 + w;
      R(b, x0 - 1, 3, w + 2, 4, wh);
      R(b, x0, 2, w, 1, wh);
      R(b, x0 + 3, 1, w - 6, 1, wh);
      Recolor(b, (x, y) => y <= 6 && x >= x1 - 2, { [wh]: whD });
      R(b, x0 + 3, 2, 1, 4, whD, [wh]);
      R(b, x1 - 4, 2, 1, 4, whD, [wh]);
      R(b, x0, 6, w, 1, whD, [wh]);
      R(b, x0, 3, 2, 1, '#ffffff', [wh]);
      R(b, x0, 7, w, 2, whD);
      R(b, x0, 8, w, 1, PK);
      R(b, x0, 8, 3, 1, PKL);
      R(b, x1 - 3, 8, 3, 1, PKD);
      R(b, x0, 7, w - 3, 1, wh);
    }
    function mech(b, p, fl) {
      // 기계 다리(팔): 마디마다 청록 관절
      const rr = (x, y, w, h, c) => R(b, fl ? 32 - x - w : x, y, w, h, c),
        a = p.ar;
      rr(22, 27, 3, 3, MT);
      rr(24, 29, 3, 3, MTD);
      rr(25, 32, 3, 3 + a, MT);
      rr(24, 35 + a, 3, 2, MTD);
      rr(23, 37 + a, 2, 2, MTL);
      rr(22, 27, 3, 1, MTL);
      rr(24, 29, 1, 1, CY);
      rr(26, 32, 1, 1, CY);
      rr(25, 35 + a, 1, 1, CY);
    }
    function ladleArm(b, p, fl) {
      // 국자를 치켜든 다리(팔). 국자에는 노란 국물과 김
      const rr = (x, y, w, h, c) => R(b, fl ? 32 - x - w : x, y, w, h, c),
        a = p.al,
        c = fl ? skD : sk;
      rr(3, 8 - a, 1, 15, MTL);
      rr(1, 3 - a, 5, 4, MT);
      rr(2, 7 - a, 3, 1, MTD);
      rr(5, 4 - a, 1, 3, MTD);
      rr(1, 3 - a, 5, 1, MTL);
      rr(2, 3 - a, 3, 1, YE);
      rr(3, 1 - a, 1, 1, CYL);
      rr(7, 27, 3, 3, c);
      rr(4, 26, 4, 3, c);
      rr(2, 21 - a, 3, 6 + a, c);
      rr(2, 20 - a, 2, 1, c);
      if (!fl) {
        rr(4, 26, 3, 1, skL);
        rr(2, 22 - a, 1, 4, skL);
      }
      rr(5, 28, 1, 1, suck);
      rr(4, 24 - a, 1, 1, suck);
    }
    function front(b, p) {
      ladleArm(b, p, false);
      mech(b, p, false);
      // 몸 + 앞치마
      R(b, 9, 25, 14, 13, sk);
      R(b, 20, 25, 3, 13, skD);
      R(b, 10, 26, 12, 12, wh);
      R(b, 19, 26, 3, 12, whD);
      R(b, 10, 37, 12, 1, whD);
      R(b, 10, 26, 1, 10, '#ffffff');
      S(b, 13, 29, whK);
      S(b, 18, 29, whK);
      S(b, 13, 32, whK);
      S(b, 18, 32, whK);
      // 앞치마의 국수 그릇 표시 (노란 그릇 + 청록 김)
      R(b, 14, 34, 4, 1, YE);
      R(b, 14, 35, 4, 1, YED);
      S(b, 15, 36, YED);
      S(b, 16, 36, YED);
      S(b, 15, 32, CY);
      S(b, 16, 31, CY);
      S(b, 16, 33, CYD);
      // 목수건
      R(b, 10, 24, 12, 2, PK);
      R(b, 19, 24, 3, 2, PKD);
      R(b, 10, 24, 5, 1, PKL);
      R(b, 15, 26, 2, 2, PKD);
      // 얼굴
      Poly(b, HEAD, sk);
      Recolor(b, (x, y) => x >= 23 && y >= 9 && y <= 24, { [sk]: skD });
      R(b, 5, 12, 1, 4, skL, [sk]);
      R(b, 9, 10, 14, 1, skD, [sk]);
      S(b, 8, 12, skL);
      S(b, 10, 22, skL);
      S(b, 24, 13, skL);
      S(b, 22, 21, skK);
      if (p.blink) {
        R(b, 10, 15, 4, 1, skK);
        R(b, 18, 15, 4, 1, skK);
      } else {
        R(b, 10, 13, 4, 4, '#ffffff');
        R(b, 18, 13, 4, 4, '#ffffff');
        R(b, 11, 14, 2, 3, eyeC);
        R(b, 19, 14, 2, 3, eyeC);
        S(b, 11, 14, '#ffffff');
        S(b, 19, 14, '#ffffff');
        R(b, 13, 16, 1, 1, whD);
        R(b, 21, 16, 1, 1, whD);
      }
      R(b, 10, 11, 4, 1, skK);
      R(b, 18, 11, 4, 1, skK);
      // 콧수염 + 입 + 볼
      R(b, 12, 19, 3, 1, skK);
      R(b, 17, 19, 3, 1, skK);
      S(b, 11, 18, skK);
      S(b, 20, 18, skK);
      R(b, 15, 18, 2, 1, skD);
      R(b, 15, 21, 2, 1, skK);
      R(b, 8, 18, 2, 1, '#ff9ec4');
      R(b, 22, 18, 2, 1, '#e88ab0');
      hat(b, 10, 12);
    }
    function back(b, p) {
      ladleArm(b, p, true);
      mech(b, p, true);
      R(b, 9, 25, 14, 13, sk);
      R(b, 20, 25, 3, 13, skD);
      R(b, 9, 26, 1, 9, skL);
      R(b, 9, 37, 14, 1, skD);
      // 앞치마 끈 + 뒤에서 묶은 리본
      Line(b, 11, 26, 15, 31, wh);
      Line(b, 20, 26, 16, 31, whD);
      R(b, 9, 32, 14, 1, wh);
      R(b, 20, 32, 3, 1, whD);
      R(b, 13, 31, 2, 3, wh);
      R(b, 17, 31, 2, 3, whD);
      R(b, 15, 32, 2, 1, whK);
      R(b, 14, 34, 1, 3, wh);
      R(b, 17, 34, 1, 3, whD);
      R(b, 10, 24, 12, 2, PK);
      R(b, 19, 24, 3, 2, PKD);
      R(b, 10, 24, 5, 1, PKL);
      Poly(b, HEAD, sk);
      Recolor(b, (x, y) => x >= 23 && y >= 9 && y <= 24, { [sk]: skD });
      R(b, 5, 12, 1, 4, skL, [sk]);
      R(b, 9, 10, 14, 1, skD, [sk]);
      // 뒤통수 점무늬
      R(b, 10, 13, 2, 2, skL);
      R(b, 16, 12, 3, 2, skL);
      R(b, 20, 16, 2, 2, skK, [skD, sk]);
      R(b, 12, 18, 3, 2, skL);
      S(b, 17, 20, skL);
      S(b, 9, 20, skL);
      R(b, 11, 23, 10, 1, skD, [sk]);
      hat(b, 10, 12);
    }
    function ladleLow(b, c) {
      // 국자를 앞으로 받쳐 든 팔 (옆모습)
      Poly(b, [[11, 27], [15, 28], [10, 33.5], [6, 31.5]], c);
      Line(b, 8, 31, 3, 29, MTL);
      Poly(b, [[0, 26], [5, 26], [4, 30], [1, 30]], MT);
      R(b, 1, 26, 3, 1, YE);
      S(b, 4, 27, MTD);
      S(b, 4, 28, MTD);
      S(b, 2, 24, CYL);
      S(b, 7, 31, suck);
    }
    // near = 가까운 팔이 국자 든 팔인가 (오른쪽을 볼 때)
    function side(b, p, near) {
      const st = p.st;
      if (!near) ladleLow(b, skD);
      // 몸 + 앞치마 (옆)
      R(b, 10, 25, 11, 13, sk);
      R(b, 18, 25, 3, 13, skD);
      R(b, 10, 26, 6, 12, wh);
      R(b, 14, 26, 2, 12, whD);
      R(b, 10, 37, 6, 1, whD);
      R(b, 16, 32, 5, 1, wh);
      R(b, 20, 31, 2, 3, whD);
      S(b, 12, 30, whK);
      R(b, 11, 34, 3, 1, YE);
      R(b, 11, 35, 3, 1, YED);
      R(b, 10, 24, 10, 2, PK);
      R(b, 17, 24, 3, 2, PKD);
      R(b, 10, 24, 4, 1, PKL);
      // 옆얼굴: 뒤로 불룩한 머리, 앞으로 살짝 내민 입
      Poly(b, [[9, 9], [19, 9], [24, 7.5], [29.5, 11], [28, 17], [24, 22.5], [12, 24.5], [7, 23], [4.5, 19.5], [5, 13]], sk);
      Recolor(b, (x, y) => x >= 20 && y <= 8, { [sk]: skL });
      Recolor(b, (x, y) => x >= 23 && y >= 9 && y <= 24, { [sk]: skD });
      R(b, 8, 10, 12, 1, skD, [sk]);
      R(b, 20, 13, 3, 2, skL);
      R(b, 17, 17, 2, 2, skL);
      S(b, 24, 18, skK);
      S(b, 21, 20, skL);
      if (p.blink) R(b, 7, 15, 4, 1, skK);
      else {
        R(b, 7, 13, 4, 4, '#ffffff');
        R(b, 7, 14, 2, 3, eyeC);
        S(b, 7, 14, '#ffffff');
        S(b, 10, 16, whD);
      }
      R(b, 7, 11, 4, 1, skK);
      R(b, 4, 19, 4, 1, skK);
      S(b, 8, 18, skK);
      S(b, 5, 21, skK);
      R(b, 11, 18, 2, 1, '#ff9ec4');
      hat(b, 9, 11);
      // 가까운 팔
      if (near) ladleLow(b, sk);
      else {
        const wx = 14 + 3 * st;
        R(b, 13, 26, 5, 3, MTD);
        R(b, 13, 26, 5, 1, MT);
        R(b, 14 + st, 29, 3, 3, '#59608a');
        R(b, wx, 32, 3, 3, MTD);
        R(b, wx, 35, 3, 2, MT);
        S(b, 15 + st, 29, CY);
        S(b, wx + 1, 32, CY);
      }
    }
    const SLEG = { nx: 11, fx: 15, w: 4, top: 38, leg: [sk, skD], boot: [sk, skD], bootH: 3, sole: suck, acc: CY };
    G.addCharHD(
      'meokmul',
      function (b, view, p) {
        const u = Buf(CW, CH);
        if (view === 0) {
          legsOcto(b, p, false);
          front(u, p);
        } else if (view === 3) {
          legsOcto(b, p, true);
          back(u, p);
        } else {
          // 뒤로 끌리는 다리 하나 + 걷는 다리 둘
          R(b, 19, 38, 3, 6, skD);
          R(b, 21, 44, 3, 4, skD);
          R(b, 23, 47 - (p.st ? 1 : 0), 4, 2, skD);
          S(b, 27, 46 - (p.st ? 1 : 0), CY);
          legsS(b, p, SLEG);
          side(u, p, view === 2);
        }
        paste(b, u, 0, p.bob);
        if (view === 2) HD.flipX(b);
      },
      { ownRight: true, blinkEvery: 4 }
    );
  })();

  // ================================================================== 두더 반장 — 고철굴의 두더지 로봇 반장 (안전모 + 헤드램프, 청록 불빛 고글, 뾰족한 분홍 코, 형광 조끼, 쇠 발톱 손, 등 배터리)
  (function () {
    const fur = '#8a6f5c',
      furD = '#6b5446',
      furL = '#ab8d77',
      furK = '#47352b',
      muz = '#e3ccb2',
      muzD = '#c2a88e',
      nose = '#ff8fb0',
      hat = '#ffcf3a',
      hatD = '#d59a1c',
      hatL = '#ffeb9a',
      vs = '#ff8a3c',
      vsD = '#c95f2a',
      vsL = '#ffb679',
      ov = '#4a78a8',
      ovD = '#35587c',
      ovL = '#6fa5d6',
      lens = '#141a36',
      bat = '#3d4570',
      batD = '#2a3052',
      batL = '#5d6796',
      LEG = { x0: 10, x1: 18, w: 4, top: 40, leg: [ov, ovD], boot: ['#4f3b30', '#33261f'], bootH: 4, sole: YE, acc: OR, nx: 11, fx: 15, stride: 2 },
      LEGB = Object.assign({ back: true }, LEG);
    const HEAD = [[8, 11], [24, 11], [26.5, 14], [26, 19], [22, 23], [18.5, 25.5], [13.5, 25.5], [10, 23], [6, 19], [5.5, 14]];
    function helmet(b) {
      Poly(b, [[8, 10], [9, 5.5], [12, 3], [20, 3], [23, 5.5], [24, 10]], hat);
      Recolor(b, (x, y) => x >= 21 && y <= 9, { [hat]: hatD });
      R(b, 12, 3, 6, 1, hatL, [hat]);
      R(b, 9, 6, 1, 3, hatL, [hat]);
      R(b, 10, 5, 1, 1, hatL, [hat]);
      R(b, 8, 8, 16, 1, furK);
      R(b, 6, 10, 20, 2, hatD);
      R(b, 6, 10, 15, 1, hat);
      R(b, 6, 10, 5, 1, hatL);
    }
    function claw(b, x, y, dim) {
      // 쇠 발톱 손: 넓적한 손등 + 발톱 셋 + 청록 관절
      const a = dim ? MTD : MT,
        l = dim ? MT : MTL;
      R(b, x, y, 6, 4, a);
      R(b, x, y, 6, 1, l);
      R(b, x + 5, y + 1, 1, 3, dim ? '#2c3358' : MTD);
      R(b, x, y + 4, 1, 2, l);
      R(b, x + 2, y + 4, 2, 3, l);
      R(b, x + 5, y + 4, 1, 2, a);
      S(b, x + 2, y + 1, dim ? CYD : CY);
    }
    function body(b, p) {
      R(b, 2, 27, 5, 7 + p.al, fur);
      R(b, 3, 26, 4, 1, fur);
      R(b, 2, 28, 1, 5, furL);
      claw(b, 1, 34 + p.al, false);
      R(b, 25, 27, 5, 7 + p.ar, furD);
      R(b, 25, 26, 4, 1, furD);
      claw(b, 25, 34 + p.ar, true);
      Poly(b, [[9, 26], [23, 26], [25, 28], [25, 41], [7, 41], [7, 28]], ov);
      Recolor(b, (x, y) => x >= 22 && y >= 26 && y <= 40, { [ov]: ovD });
      R(b, 7, 29, 1, 10, ovL, [ov]);
      R(b, 7, 40, 18, 1, ovD);
    }
    function vest(b) {
      Poly(b, [[9, 26], [23, 26], [25, 28], [25, 35], [7, 35], [7, 28]], vs);
      Recolor(b, (x, y) => x >= 22 && y >= 26 && y <= 34, { [vs]: vsD });
      R(b, 7, 28, 1, 6, vsL, [vs]);
      R(b, 9, 26, 6, 1, vsL, [vs]);
      R(b, 7, 31, 18, 2, YE);
      R(b, 7, 31, 6, 1, YEL);
      R(b, 22, 31, 3, 2, YED);
      R(b, 7, 34, 18, 1, vsD);
    }
    function front(b, p) {
      body(b, p);
      vest(b);
      // 목깃 사이로 보이는 털 + 세로 반사띠 + 이름표 + 주머니의 스패너
      Poly(b, [[12.5, 26], [19.5, 26], [16, 30.5]], fur);
      R(b, 10, 27, 2, 4, YE);
      R(b, 20, 27, 2, 4, YED);
      R(b, 9, 33, 3, 1, CY);
      S(b, 9, 33, CYL);
      R(b, 13, 36, 6, 4, ovD);
      R(b, 13, 36, 6, 1, ovL);
      R(b, 17, 34, 1, 3, MTL);
      R(b, 16, 33, 3, 1, MTL);
      S(b, 17, 33, ovD);
      // 얼굴: 넓적한 머리 + 가운데로 뾰족한 주둥이
      Poly(b, HEAD, fur);
      Recolor(b, (x, y) => x >= 23 && y >= 11 && y <= 25, { [fur]: furD });
      R(b, 6, 14, 1, 4, furL, [fur]);
      Poly(b, [[12, 19], [20, 19], [21, 22], [18.5, 25.5], [13.5, 25.5], [11, 22]], muz, [fur, furD]);
      Recolor(b, (x, y) => x >= 19 && y >= 19 && y <= 25, { [muz]: muzD });
      R(b, 14, 20, 4, 3, nose);
      S(b, 14, 20, '#ffd0de');
      R(b, 17, 21, 1, 2, '#d96a8e');
      R(b, 15, 24, 2, 1, furK);
      R(b, 7, 21, 3, 1, furL);
      R(b, 8, 23, 2, 1, furL);
      R(b, 22, 21, 3, 1, furL);
      R(b, 22, 23, 2, 1, furL);
      // 고글 (청록 불빛 눈)
      R(b, 6, 15, 20, 2, furK);
      R(b, 8, 13, 7, 6, MTD);
      R(b, 17, 13, 7, 6, MTD);
      R(b, 8, 13, 7, 1, MT);
      R(b, 17, 13, 7, 1, MT);
      R(b, 9, 14, 5, 4, lens);
      R(b, 18, 14, 5, 4, lens);
      R(b, 15, 15, 2, 1, MT);
      if (p.blink) {
        R(b, 10, 16, 3, 1, CYD);
        R(b, 19, 16, 3, 1, CYD);
      } else {
        R(b, 10, 15, 3, 2, CY);
        R(b, 19, 15, 3, 2, CY);
        S(b, 10, 15, WHT);
        S(b, 19, 15, WHT);
        S(b, 13, 14, '#2a3a6a');
        S(b, 22, 14, '#2a3a6a');
      }
      helmet(b);
      // 헤드램프
      R(b, 13, 4, 6, 6, MTD);
      R(b, 13, 4, 6, 1, MT);
      R(b, 14, 5, 4, 4, '#fff7c8');
      R(b, 14, 5, 2, 2, WHT);
      R(b, 17, 6, 1, 3, YE);
      R(b, 14, 8, 3, 1, YE);
    }
    function back(b, p) {
      body(b, p);
      vest(b);
      // 꼬리
      R(b, 15, 41, 2, 3, furD);
      S(b, 15, 44, nose);
      // 등 배터리 + 눈금등 + 안전모로 가는 전선
      Line(b, 20, 27, 22, 11, batD);
      R(b, 11, 27, 10, 9, bat);
      R(b, 11, 27, 10, 1, batL);
      R(b, 19, 28, 2, 8, batD);
      R(b, 11, 35, 10, 1, batD);
      R(b, 13, 29, 1, 4, GR);
      R(b, 15, 29, 1, 4, GR);
      R(b, 17, 29, 1, 4, YE);
      S(b, 13, 34, CY);
      R(b, 16, 34, 3, 1, batL);
      R(b, 13, 37, 6, 3, ovD);
      R(b, 13, 37, 6, 1, ovL);
      // 뒤통수
      Poly(b, HEAD, fur);
      Recolor(b, (x, y) => x >= 23 && y >= 11 && y <= 25, { [fur]: furD });
      R(b, 6, 14, 1, 4, furL, [fur]);
      R(b, 11, 18, 10, 1, furD, [fur]);
      R(b, 12, 21, 8, 1, furD, [fur]);
      R(b, 14, 23, 4, 1, furD, [fur]);
      R(b, 6, 15, 20, 2, furK);
      R(b, 14, 14, 4, 4, MTD);
      R(b, 14, 14, 4, 1, MT);
      S(b, 15, 16, CY);
      helmet(b);
      R(b, 14, 5, 4, 3, hatD);
      R(b, 14, 5, 4, 1, hat);
    }
    function side(b, p) {
      const st = p.st;
      if (st > 0) {
        Poly(b, [[8, 27], [12, 27], [8, 34], [4, 34]], furD);
        claw(b, 2, 34, true);
      }
      // 꼬리 + 등 배터리 + 전선
      R(b, 23, 37, 3, 2, furD);
      S(b, 26, 37, nose);
      Line(b, 24, 27, 22, 11, batD);
      R(b, 22, 27, 5, 9, bat);
      R(b, 22, 27, 5, 1, batL);
      R(b, 26, 28, 1, 8, batD);
      S(b, 24, 30, GR);
      S(b, 24, 32, YE);
      // 몸 (작업복 + 형광 조끼)
      Poly(b, [[10, 26], [21, 26], [23, 28], [23, 41], [8, 41], [8, 28]], ov);
      Recolor(b, (x, y) => x >= 20 && y >= 26 && y <= 40, { [ov]: ovD });
      R(b, 8, 40, 15, 1, ovD);
      Poly(b, [[10, 26], [21, 26], [23, 28], [23, 35], [8, 35], [8, 28]], vs);
      Recolor(b, (x, y) => x >= 20 && y >= 26 && y <= 34, { [vs]: vsD });
      R(b, 8, 28, 1, 6, vsL, [vs]);
      R(b, 8, 31, 15, 2, YE);
      R(b, 8, 31, 5, 1, YEL);
      R(b, 20, 31, 3, 2, YED);
      R(b, 8, 34, 15, 1, vsD);
      R(b, 10, 36, 4, 4, ovD);
      R(b, 10, 36, 4, 1, ovL);
      // 옆얼굴: 길게 뻗은 주둥이 끝에 분홍 코
      Poly(b, [[8, 11], [22, 11], [25, 14], [25, 20], [22, 24], [13, 25.5], [8, 24.5], [3, 23], [0.5, 21], [1, 19], [5, 16.5], [6, 13]], fur);
      Recolor(b, (x, y) => x >= 22 && y >= 11 && y <= 25, { [fur]: furD });
      Poly(b, [[0.5, 21], [1, 19], [5, 17], [10, 18.5], [12, 21.5], [11, 25], [8, 24.5], [3, 23]], muz, [fur]);
      R(b, 0, 18, 3, 3, nose);
      S(b, 0, 18, '#ffd0de');
      S(b, 2, 20, '#d96a8e');
      Line(b, 3, 22, 7, 23, furK);
      R(b, 9, 21, 3, 1, furL);
      R(b, 10, 23, 2, 1, furL);
      R(b, 16, 20, 5, 1, furD, [fur]);
      R(b, 13, 15, 12, 2, furK);
      R(b, 7, 13, 7, 6, MTD);
      R(b, 7, 13, 7, 1, MT);
      R(b, 8, 14, 5, 4, lens);
      if (p.blink) R(b, 9, 16, 3, 1, CYD);
      else {
        R(b, 9, 15, 3, 2, CY);
        S(b, 9, 15, WHT);
      }
      // 안전모 (옆) + 앞쪽 헤드램프
      Poly(b, [[7, 10], [8, 6], [11, 3.5], [19, 3], [23, 5], [24.5, 10]], hat);
      Recolor(b, (x, y) => x >= 21 && y <= 9, { [hat]: hatD });
      R(b, 11, 4, 7, 1, hatL, [hat]);
      R(b, 8, 8, 16, 1, furK);
      R(b, 3, 10, 22, 2, hatD);
      R(b, 3, 10, 16, 1, hat);
      R(b, 3, 10, 5, 1, hatL);
      R(b, 4, 4, 5, 6, MTD);
      R(b, 4, 4, 5, 1, MT);
      R(b, 4, 5, 2, 4, '#fff7c8');
      S(b, 4, 5, WHT);
      S(b, 6, 6, YE);
      // 가까운 팔
      const wx = 13 + 2 * st;
      Poly(b, [[13, 27], [18, 27], [wx + 5, 34], [wx, 34]], fur);
      Line(b, 13, 28, wx, 33, furL, [fur]);
      Line(b, 17, 28, wx + 4, 33, furD, [fur]);
      claw(b, wx - 1, 34, false);
    }
    reg('dudeo', {
      legs(b, view, p) {
        if (view === 1) legsS(b, p, LEG);
        else legsF(b, p, view === 3 ? LEGB : LEG);
      },
      front: front,
      side: side,
      back: back
    });
  })();

  // ================================================================== 장터 상인 셋 (좌판 뒤로 윗몸만 보임) — 32×34 고운 픽셀, 아래 두 줄은 계산대에 가려진다
  const VW = 32,
    VH = 34;
  const VENDOR = {
    // 콩알 씨 — 씨앗 좌판의 참새 로봇: 밤색 모자털, 볼 점, 어두운 눈가리개 속 청록 눈, 새싹 안테나, 초록 앞치마
    seed(b, blink) {
      const br = '#96704a',
        brD = '#6f4f33',
        brL = '#bb946a',
        cap = '#6b4028',
        capL = '#8f5a3a',
        cr = '#f6e6cc',
        crD = '#d3bf9f',
        vis = '#1a1c38',
        ap = '#4fbf5f',
        apD = '#35904a',
        apL = '#8dff9e';
      // 새싹 안테나
      R(b, 15, 4, 2, 4, '#3f9a4c');
      R(b, 12, 2, 3, 2, GR);
      R(b, 17, 1, 3, 2, GR);
      S(b, 12, 2, '#d6ffd8');
      S(b, 19, 2, '#4fbf5f');
      // 날개 (옆구리에 접음)
      Poly(b, [[3, 24], [8, 21.5], [9, 34], [4, 32]], brD);
      Line(b, 5, 25, 6, 31, cap);
      Poly(b, [[29, 24], [24, 21.5], [23, 34], [28, 32]], cap);
      // 몸 + 크림색 가슴 + 초록 앞치마
      R(b, 7, 21, 18, 13, br);
      R(b, 22, 21, 3, 13, brD);
      Poly(b, [[10, 21], [22, 21], [23, 34], [9, 34]], cr);
      R(b, 20, 22, 3, 12, crD, [cr]);
      R(b, 11, 26, 10, 8, ap);
      R(b, 18, 26, 3, 8, apD);
      R(b, 11, 26, 10, 1, apL);
      R(b, 12, 23, 1, 3, apD);
      R(b, 19, 23, 1, 3, apD);
      R(b, 15, 29, 2, 3, cr);
      S(b, 14, 28, cr);
      S(b, 17, 28, cr);
      S(b, 13, 31, CY);
      // 머리: 납작한 정수리, 넓은 볼
      Poly(b, [[9, 8], [23, 8], [26, 11], [26.5, 17], [24, 21.5], [8, 21.5], [5.5, 17], [6, 11]], br);
      Recolor(b, (x, y) => x >= 23 && y >= 8 && y <= 21, { [br]: brD });
      Recolor(b, (x, y) => y >= 8 && y <= 10, { [br]: cap, [brD]: '#55301e' });
      R(b, 10, 8, 8, 1, capL, [cap]);
      Poly(b, [[6.5, 15.5], [12, 15.5], [12.5, 21.5], [8, 21.5], [5.5, 17.5]], cr);
      Poly(b, [[25.5, 15.5], [20, 15.5], [19.5, 21.5], [24, 21.5], [26.5, 17.5]], crD);
      R(b, 8, 18, 2, 2, cap);
      R(b, 22, 18, 2, 2, cap);
      // 눈가리개 + 청록 눈
      R(b, 7, 11, 18, 4, vis);
      R(b, 7, 11, 18, 1, '#2c3058');
      if (blink) {
        R(b, 10, 13, 3, 1, CYD);
        R(b, 19, 13, 3, 1, CYD);
      } else {
        R(b, 10, 12, 3, 2, CY);
        R(b, 19, 12, 3, 2, CY);
        S(b, 10, 12, WHT);
        S(b, 19, 12, WHT);
      }
      S(b, 6, 12, MT);
      S(b, 25, 12, MTD);
      // 부리
      Poly(b, [[13, 15.5], [19, 15.5], [16, 20.5]], YE);
      R(b, 16, 16, 3, 1, YED, [YE]);
      R(b, 16, 17, 2, 3, YED, [YE]);
      S(b, 14, 16, YEL);
    },
    // 못박 씨 — 자재 좌판의 비버: 주황 작업모, 연필, 외눈 청록 렌즈, 큰 앞니, 망치, 뒤로 치켜든 넓적 꼬리
    mat(b, blink) {
      const fur = '#8f5d3e',
        furD = '#6a412a',
        furL = '#b58058',
        furK = '#3f2618',
        mz = '#d2a67c',
        mzD = '#b08660',
        cap = '#ffb347',
        capD = '#d5842a',
        capL = '#ffd58f',
        ov = '#3d4570',
        ovD = '#2a3052',
        ovL = '#5d6796',
        wood = '#b98a58';
      // 넓적 꼬리 (격자 무늬)
      Poly(b, [[23, 16], [29, 10], [31.5, 13], [31, 23], [27, 28], [23, 27]], furD);
      Recolor(b, (x, y) => x >= 24 && ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0), { [furD]: furK });
      // 망치 (왼쪽에 들고 있음)
      R(b, 4, 18, 2, 12, wood);
      R(b, 5, 18, 1, 12, '#8a6038');
      R(b, 1, 14, 8, 4, MT);
      R(b, 1, 14, 8, 1, MTL);
      R(b, 7, 15, 2, 3, MTD);
      S(b, 1, 17, MTD);
      // 몸 + 멜빵 작업복
      R(b, 8, 24, 16, 10, fur);
      R(b, 21, 24, 3, 10, furD);
      R(b, 3, 27, 5, 4, fur);
      R(b, 3, 27, 5, 1, furL);
      R(b, 24, 26, 4, 8, furD);
      R(b, 10, 27, 12, 7, ov);
      R(b, 19, 27, 3, 7, ovD);
      R(b, 10, 27, 12, 1, ovL);
      R(b, 11, 24, 2, 3, ov);
      R(b, 19, 24, 2, 3, ovD);
      S(b, 11, 27, YE);
      S(b, 20, 27, YE);
      R(b, 13, 29, 6, 4, ovD);
      R(b, 14, 28, 1, 2, MTL);
      R(b, 16, 28, 1, 2, MTL);
      S(b, 18, 31, CY);
      // 귀
      R(b, 5, 8, 4, 4, fur);
      R(b, 6, 9, 2, 2, '#e89a9a');
      R(b, 23, 8, 4, 4, furD);
      R(b, 24, 9, 2, 2, '#c97878');
      // 머리
      Poly(b, [[9, 10], [23, 10], [26, 13], [26.5, 18], [24, 22], [19.5, 24.5], [12.5, 24.5], [8, 22], [5.5, 18], [6, 13]], fur);
      Recolor(b, (x, y) => x >= 23 && y >= 10 && y <= 24, { [fur]: furD });
      R(b, 6, 13, 1, 4, furL, [fur]);
      // 눈: 왼쪽은 보통 눈, 오른쪽은 청록 렌즈
      eye(b, 11, 14, blink, '#241630');
      R(b, 17, 15, 9, 1, furK);
      R(b, 18, 13, 5, 5, MTD);
      R(b, 18, 13, 5, 1, MT);
      R(b, 19, 14, 3, 3, blink ? CYD : CY);
      if (!blink) S(b, 19, 14, WHT);
      R(b, 10, 12, 4, 1, furK);
      // 주둥이 + 코 + 앞니
      Poly(b, [[11, 18], [21, 18], [22, 21], [19.5, 24.5], [12.5, 24.5], [10, 21]], mz, [fur, furD]);
      Recolor(b, (x, y) => x >= 19 && y >= 18 && y <= 24, { [mz]: mzD });
      R(b, 14, 18, 4, 2, furK);
      S(b, 14, 18, '#7a5a4a');
      R(b, 14, 21, 2, 3, '#ffffff');
      R(b, 16, 21, 2, 3, '#e4e0f0');
      R(b, 8, 19, 2, 1, '#f09a9a');
      // 작업모 + 귀 뒤 연필
      Poly(b, [[9, 10], [10, 5.5], [13, 4], [19, 4], [22, 5.5], [23, 10]], cap);
      Recolor(b, (x, y) => x >= 20 && y <= 9, { [cap]: capD });
      R(b, 12, 4, 6, 1, capL, [cap]);
      R(b, 7, 10, 18, 2, capD);
      R(b, 7, 10, 12, 1, cap);
      R(b, 14, 6, 4, 2, YE);
      S(b, 14, 6, YEL);
      Line(b, 24, 6, 27, 3, PK);
      S(b, 27, 3, '#3a2a22');
    },
    // 찌릿 양 — 스파크 교환소의 전기뱀장어: 어항 속에서 헤엄침 (분홍 리본, 전극 단자, 아래 네온 띠). dy = 뱀장어가 뜨는 높이
    spark(b, blink, dy) {
      const gl = '#12304a',
        w0 = '#1f5a8a',
        w1 = '#2b74a8',
        wL = '#9fe8ff',
        el = '#ffe56b',
        elD = '#c9a22a',
        elL = '#fff7c0';
      // 어항 틀 + 물
      R(b, 0, 2, 32, 2, MT);
      R(b, 0, 2, 32, 1, MTL);
      R(b, 26, 2, 6, 2, MTD);
      R(b, 0, 4, 32, 30, gl);
      R(b, 2, 5, 28, 29, w0);
      R(b, 2, 5, 28, 2, w1);
      R(b, 2, 5, 28, 1, wL);
      R(b, 2, 7, 1, 8, wL);
      R(b, 4, 8, 1, 3, w1);
      R(b, 26, 6, 4, 28, '#1a4c78', [w0]);
      // 전극 단자 + 전선
      R(b, 3, 0, 3, 2, PK);
      S(b, 3, 0, PKL);
      R(b, 26, 0, 3, 2, CY);
      S(b, 26, 0, CYL);
      R(b, 4, 4, 1, 3, MTD);
      R(b, 27, 4, 1, 3, MTD);
      // 물풀
      R(b, 5, 26, 1, 8, '#35904a');
      R(b, 7, 29, 1, 5, '#4fbf5f');
      S(b, 4, 27, '#4fbf5f');
      S(b, 6, 24, '#4fbf5f');
      // 뱀장어: 각진 S 자 몸통
      const e = Buf(VW, VH);
      R(e, 7, 26, 18, 4, el);
      R(e, 7, 29, 18, 1, elD);
      R(e, 21, 20, 4, 7, el);
      R(e, 24, 20, 1, 7, elD);
      R(e, 5, 27, 3, 2, elD);
      S(e, 4, 28, elD);
      Poly(e, [[10, 13], [22, 13], [25, 16], [25, 21.5], [21, 23.5], [11, 23.5], [8, 21], [8, 16]], el);
      Recolor(e, (x, y) => x >= 23 && y >= 13 && y <= 23, { [el]: elD });
      R(e, 11, 13, 8, 1, elL, [el]);
      R(e, 9, 26, 10, 1, elL, [el]);
      R(e, 12, 27, 2, 1, PK);
      R(e, 16, 27, 2, 1, CY);
      R(e, 20, 27, 2, 1, PK);
      // 얼굴
      if (blink) {
        R(e, 12, 18, 2, 1, '#241630');
        R(e, 19, 18, 2, 1, '#241630');
      } else {
        eye(e, 12, 16, false, '#241630');
        eye(e, 19, 16, false, '#241630');
      }
      S(e, 15, 20, '#a8801c');
      R(e, 16, 21, 2, 1, '#a8801c');
      S(e, 18, 20, '#a8801c');
      R(e, 10, 19, 2, 1, '#ff9ec4');
      R(e, 21, 19, 2, 1, '#f08ab0');
      // 분홍 리본
      Poly(e, [[10, 9], [15, 11.5], [10, 14]], PK);
      Poly(e, [[21, 9], [16, 11.5], [21, 14]], PKD);
      R(e, 15, 11, 2, 2, PKL);
      S(e, 10, 10, PKL);
      paste(b, e, 0, -dy);
      // 유리 반짝임 + 아래 네온 띠
      Line(b, 21, 7, 24, 10, wL, [w0, w1]);
      S(b, 25, 12, wL, [w0]);
    }
  };
  function vendorSprite(v, bob, blink) {
    return HD.sprite('ven:' + v + ':' + bob + ':' + (blink ? 1 : 0), VW, VH, function (b) {
      if (v === 'spark') return VENDOR.spark(b, blink, bob);
      const u = Buf(VW, VH);
      VENDOR[v](u, blink);
      paste(b, u, 0, bob ? 0 : 1);
    });
  }
  // 좌판 뒤 상인 그리기: cx = 가운데, by = 계산대 윗면 (feat-market.js 의 drawVendor 가 고화질일 때 이쪽으로 넘김)
  function drawVendor(c, v, cx, by, t) {
    if (!VENDOR[v]) return false;
    const bob = Math.floor(t * 2 + cx) % 2,
      blink = (t * 1.1 + cx * 0.37) % 4.2 < 0.14;
    HD.blit(c, vendorSprite(v, bob, blink), cx - 8, by - 16);
    if (v === 'spark') {
      // 전기 불꽃과 공기 방울 (고운 픽셀 = 0.5)
      const s = Math.floor(t * 5);
      if (s % 3 === 0) {
        c.fillStyle = '#ffffff';
        c.fillRect(cx - 6 + (s % 9) * 1.5, by - 12 + (s % 5) * 2, 0.5, 1);
        c.fillStyle = CY;
        c.fillRect(cx + 5 - (s % 7) * 1.5, by - 4 - (s % 3) * 2, 1, 0.5);
      }
      c.fillStyle = '#c8f4ff';
      c.fillRect(cx + 5, by - 6 - (Math.floor(t * 4) % 14) * 0.5, 0.5, 0.5);
      c.fillRect(cx - 5.5, by - 3 - (Math.floor(t * 3 + 4) % 18) * 0.5, 0.5, 0.5);
    }
    return true;
  }
  HD.drawVendor = function (c, v, cx, by, t) {
    return c === NG.render.ctx ? drawVendor(c, v, cx, by, t) : false; // 작은 초상화 캔버스에는 그리지 않음 (HD.vendorPortrait 가 따로 있음)
  };
  // 장터 창 말상자에 쓰는 상인 초상화 (선명하게 3배로 키운 캔버스)
  const vPort = {};
  HD.vendorPortrait = function (v) {
    if (!VENDOR[v]) return null;
    if (vPort[v]) return vPort[v];
    const cv = G.canvas(36 * 3, 36 * 3),
      g = cv.g;
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#1a2040';
    g.fillRect(0, 0, 108, 108);
    g.drawImage(vendorSprite(v, 1, false), 6, 2 * 3, VW * 3, VH * 3);
    g.fillStyle = '#7a6650';
    g.fillRect(0, 99, 108, 9);
    g.fillStyle = '#8f7a62';
    g.fillRect(0, 99, 108, 3);
    cv.c.style.imageRendering = 'auto';
    return (vPort[v] = cv.c);
  };
  HD.chars = { vendorSprite: vendorSprite, drawVendor: drawVendor };

  // ================================================================== 띠링 — 정류장의 표 찍는 펭귄 로봇 (차장 모자, 안테나 등, 가슴의 표 구멍, 청록 띠). 32×52, 발바닥이 칸 아래에 닿음
  function botSprite(on, lampN, arm, dy) {
    return HD.sprite('bot:' + (on ? 1 : 0) + lampN + arm + dy, 32, 52, function (b) {
      const nv = '#2f3a5e',
        nvD = '#1c2440',
        nvL = '#46548a',
        wh = '#f4f0ff',
        whD = '#cfcbe4',
        bk = '#ffb347',
        bkD = '#d5842a',
        cap = '#3b6fd6',
        capD = '#2a4fa0',
        capL = '#6a9af5',
        led = on ? CY : '#3a4670',
        u = Buf(32, 52);
      // 발 (움직이지 않음)
      R(b, 8, 48, 7, 4, bk);
      R(b, 17, 48, 7, 4, bk);
      R(b, 8, 51, 7, 1, bkD);
      R(b, 17, 51, 7, 1, bkD);
      R(b, 22, 48, 2, 3, bkD);
      S(b, 10, 50, bkD);
      S(b, 19, 50, bkD);
      // 안테나 + 등
      R(u, 15, 3, 2, 4, MTD);
      R(u, 14, 0, 4, 3, on ? (lampN ? YE : PK) : '#5a5f78');
      if (on) S(u, 14, 0, lampN ? YEL : PKL);
      // 날개: 왼쪽은 내리고, 오른쪽은 표를 들어 흔듦
      Poly(u, [[6, 27], [2, 30], [2, 39], [6, 41]], nv);
      R(u, 2, 31, 1, 7, nvL, [nv]);
      if (on && arm) {
        Poly(u, [[26, 30], [30, 26], [31.5, 19], [29, 19], [26, 25]], nvD);
        R(u, 27, 14, 4, 6, YE);
        R(u, 27, 14, 4, 1, YEL);
        R(u, 30, 15, 1, 5, YED);
        S(u, 28, 16, nvD);
        S(u, 28, 18, nvD);
      } else {
        Poly(u, [[26, 27], [30, 30], [30, 39], [26, 41]], nvD);
        if (on) {
          R(u, 27, 38, 4, 5, YE);
          R(u, 27, 38, 4, 1, YEL);
          R(u, 30, 39, 1, 4, YED);
          S(u, 28, 40, nvD);
        }
      }
      // 몸: 각진 통 + 흰 배판
      Poly(u, [[9, 24], [23, 24], [27, 28], [27, 43], [24, 47.5], [8, 47.5], [5, 43], [5, 28]], nv);
      Recolor(u, (x, y) => (x >= 23 || y >= 46) && y >= 24 && y <= 47, { [nv]: nvD });
      R(u, 5, 29, 1, 10, nvL, [nv]);
      Poly(u, [[10, 27], [22, 27], [23.5, 44], [8.5, 44]], wh);
      Recolor(u, (x, y) => x >= 20 && y >= 27 && y <= 43, { [wh]: whD });
      R(u, 9, 43, 14, 1, whD);
      // 가슴: 표시등 셋 + 표 나오는 구멍 + 삐져나온 표 + 청록 띠
      S(u, 12, 29, led);
      S(u, 14, 29, on ? PK : '#5a5f78');
      S(u, 16, 29, on ? YE : '#5a5f78');
      R(u, 11, 32, 10, 2, nvD);
      R(u, 11, 32, 10, 1, '#0d1024');
      if (on) {
        R(u, 13, 33, 6, 5, YE);
        R(u, 13, 33, 6, 1, YED);
        R(u, 14, 35, 4, 1, YED);
        S(u, 18, 37, YED);
        S(u, 13, 37, YEL);
      }
      R(u, 9, 40, 14, 1, led);
      if (on) R(u, 9, 40, 3, 1, CYL);
      // 머리 + 흰 얼굴판
      Poly(u, [[8, 11], [24, 11], [26.5, 14], [26.5, 20], [23.5, 24], [8.5, 24], [5.5, 20], [5.5, 14]], nv);
      Recolor(u, (x, y) => x >= 23 && y >= 11 && y <= 23, { [nv]: nvD });
      R(u, 6, 14, 1, 5, nvL, [nv]);
      Poly(u, [[9, 14.5], [15, 13.5], [16, 15], [17, 13.5], [23, 14.5], [24, 19.5], [21, 22.5], [11, 22.5], [8, 19.5]], wh);
      Recolor(u, (x, y) => x >= 21 && y >= 13 && y <= 22, { [wh]: whD });
      if (on) {
        R(u, 10, 16, 3, 3, CY);
        R(u, 19, 16, 3, 3, CY);
        S(u, 10, 16, WHT);
        S(u, 19, 16, WHT);
        R(u, 10, 18, 3, 1, CYD);
        R(u, 19, 18, 3, 1, CYD);
        R(u, 9, 20, 2, 1, '#ff9ec4');
        R(u, 21, 20, 2, 1, '#f08ab0');
      } else {
        R(u, 10, 18, 3, 1, led);
        R(u, 19, 18, 3, 1, led);
      }
      Poly(u, [[13, 18.5], [19, 18.5], [16, 22.5]], bk);
      R(u, 16, 19, 3, 1, bkD, [bk]);
      R(u, 16, 20, 2, 2, bkD, [bk]);
      // 차장 모자
      Poly(u, [[8, 10], [9, 5.5], [23, 5.5], [24, 10]], cap);
      Recolor(u, (x, y) => x >= 21 && y <= 9, { [cap]: capD });
      R(u, 10, 6, 9, 1, capL, [cap]);
      R(u, 8, 8, 16, 1, YE);
      R(u, 21, 8, 3, 1, YED);
      R(u, 6, 10, 20, 2, capD);
      R(u, 6, 10, 14, 1, cap);
      R(u, 15, 6, 2, 2, YE);
      S(u, 15, 6, YEL);
      paste(b, u, 0, dy);
    });
  }
  (function () {
    const kind = NG.objects && NG.objects.kinds && NG.objects.kinds.sec_bot;
    if (!kind) return;
    HD.override(kind, 'draw', function (c, o, x, y, t) {
      const lit = kind.light ? !!kind.light(o) : true, // 매표소가 열려 있을 때만 불이 들어옴
        dy = lit ? (Math.sin(t * 3) > 0.3 ? 1 : 0) : 2,
        arm = lit && Math.floor(t * 2) % 4 === 0 ? 1 : 0;
      G.shadow(c, x + 8, y + 15, 10);
      HD.blitTile(c, botSprite(lit, Math.floor(t * 2) % 2, arm, dy), x, y);
      if (!lit && Math.floor(t * 1.2) % 2) {
        // 졸고 있음: z z
        c.fillStyle = '#aab4de';
        c.fillRect(x + 13, y - 9, 2, 0.5);
        c.fillRect(x + 14, y - 8.5, 0.5, 0.5);
        c.fillRect(x + 13.5, y - 8, 0.5, 0.5);
        c.fillRect(x + 13, y - 7.5, 2, 0.5);
        c.fillRect(x + 15.5, y - 12, 1.5, 0.5);
        c.fillRect(x + 16, y - 11.5, 0.5, 0.5);
        c.fillRect(x + 15.5, y - 11, 1.5, 0.5);
      }
    });
  })();
  HD.chars.botSprite = botSprite;

  // ================================================================== 대화창 초상화 — 말하는 이의 머리·어깨(고화질 그림 32×32)를 정수배로 키워 대화창 왼쪽 위에 세운다 (글은 가리지 않음)
  // js/ui.js 의 dlgNext 가 'dlg:speaker' { sp } 를 알려 준다. 이름 없는 설명글에는 띄우지 않는다
  (function () {
    const css = document.createElement('style');
    css.textContent =
      '#dialogue{--face:96px}' +
      '#dlg-face{position:absolute;left:12px;bottom:calc(100% - 5px);box-sizing:content-box;width:var(--face);height:var(--face);image-rendering:pixelated;image-rendering:crisp-edges;' +
      'border:2px solid var(--fc,#ff4fa3);border-radius:12px 12px 5px 5px;background:linear-gradient(180deg,#27224f 0%,#15122e 62%,#0d0b1e 100%);' +
      'box-shadow:0 0 16px rgba(57,230,208,.22),0 6px 16px rgba(0,0,0,.55);pointer-events:none}' +
      '#dialogue.has-face #dlg-name{left:calc(var(--face) + 26px)}' +
      '@media (max-width:520px),(max-height:460px){#dialogue{--face:64px}}' +
      '@media (min-width:1280px) and (min-height:800px){#dialogue{--face:128px}}';
    document.head.appendChild(css);
    const EXTRA = { '두더 반장': { id: 'dudeo' }, 띠링: { bot: 1 }, '콩알 씨': { ven: 'seed' }, '못박 씨': { ven: 'mat' }, '찌릿 양': { ven: 'spark' } };
    let names = null,
      cv = null,
      cur = null,
      timer = 0;
    function lookup(sp) {
      if (!sp || !sp.name) return null;
      if (sp.sprite && HD.hasChar(sp.sprite)) return { id: sp.sprite };
      if (!names) {
        names = {};
        [NG.data.residents, NG.data.keepers].forEach(function (tb) {
          Object.keys(tb || {}).forEach(function (k) {
            if (tb[k].name && tb[k].sprite && HD.hasChar(tb[k].sprite)) names[tb[k].name] = { id: tb[k].sprite };
          });
        });
      }
      return names[sp.name] || EXTRA[sp.name] || null;
    }
    function paint(blink) {
      if (!cv || !cur) return;
      const g = cv.getContext('2d'),
        s = cur.src;
      g.clearRect(0, 0, 32, 32);
      // 바닥 쪽 네온 빛 + 가는 주사선
      g.fillStyle = cur.col;
      g.globalAlpha = 0.16;
      g.fillRect(0, 26, 32, 6);
      g.globalAlpha = 0.09;
      g.fillRect(0, 21, 32, 5);
      g.globalAlpha = 0.05;
      g.fillStyle = '#ffffff';
      for (let y = 0; y < 32; y += 2) g.fillRect(0, y, 32, 1);
      g.globalAlpha = 1;
      if (s.id) g.drawImage(HD.charSheet(s.id), blink ? 160 : 0, 0, 32, 32, 0, 0, 32, 32);
      else if (s.bot) g.drawImage(botSprite(true, blink ? 1 : 0, 0, 0), 0, 0, 32, 32, 0, 0, 32, 32);
      else g.drawImage(vendorSprite(s.ven, 1, blink), 0, 0, 32, 32, 0, 0, 32, 32);
    }
    function tick() {
      // 가끔 눈을 깜빡임 (대화창이 떠 있는 동안만)
      timer = 0;
      if (!cur) return;
      paint(true);
      timer = setTimeout(function () {
        paint(false);
        timer = setTimeout(tick, 2600 + Math.random() * 1800);
      }, 140);
    }
    NG.events.on('dlg:speaker', function (ev) {
      const box = document.getElementById('dialogue');
      if (!box) return;
      const src = lookup(ev && ev.sp);
      if (timer) clearTimeout(timer);
      timer = 0;
      if (!src) {
        cur = null;
        box.classList.remove('has-face');
        if (cv) cv.style.display = 'none';
        return;
      }
      if (!cv) {
        cv = document.createElement('canvas');
        cv.id = 'dlg-face';
        cv.width = 32;
        cv.height = 32;
        cv.setAttribute('aria-hidden', 'true');
        box.appendChild(cv);
      }
      cur = { src: src, col: ev.sp.color ? G.col(ev.sp.color) : PK };
      cv.style.display = '';
      cv.style.setProperty('--fc', cur.col);
      box.classList.add('has-face');
      paint(false);
      timer = setTimeout(tick, 1800 + Math.random() * 1200);
    });
  })();
})();
