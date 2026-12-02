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
})();
