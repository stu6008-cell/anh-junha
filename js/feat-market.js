// 반짝골 일기 — feat-market.js : 반짝 장터
// 매일 바뀌는 시세(오늘의 인기 / 한산 / 급등 품목 / 내일 예보), 좌판 셋(씨앗·자재·스파크 교환소), 내 좌판(위탁 판매), 광장 전광판.
// 시세는 NG.economy 의 가격 수정자로 들어가므로 딸깍 상점의 '팔기' 탭에도 그대로 보입니다.
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    W = NG.world,
    G = NG.gfx,
    UI = NG.ui,
    P = NG.PAL,
    px = G.px,
    el = U.el,
    esc = U.esc,
    A = NG.props.art,
    F = NG.props.floorArt;
  const sfx = n => NG.audio.sfx(n);

  const OPEN_H = 10,
    CLOSE_H = 22,
    FIRST_DAY = 2,
    UNLOCK_AT = 2000;

  // ------------------------------------------------------------------ 분류
  const CATS = [
    { id: 'fish', name: '물고기', icon: '🐟', c: '#5aa0ff' },
    { id: 'bug', name: '버그', icon: '🦋', c: '#7dff8a' },
    { id: 'part', name: '부품', icon: '⚙️', c: '#c8d0e0' },
    { id: 'fruit', name: '열매', icon: '🍊', c: '#ffa53a' },
    { id: 'crop', name: '작물', icon: '🥬', c: '#7dff8a' },
    { id: 'scrap', name: '고철', icon: '🧲', c: '#ff5a5a' },
    { id: 'ore', name: '광물', icon: '💎', c: '#39e6d0' },
    { id: 'sector', name: '바깥 특산', icon: '🎫', c: '#b48cff' }
  ];
  const CAT = {};
  CATS.forEach(c => (CAT[c.id] = c));
  // 분류별 배율 추첨표 [배율, 가중치]
  const ROLL = [
    [0.8, 15],
    [0.9, 20],
    [1, 30],
    [1.1, 20],
    [1.25, 15]
  ];
  const HOT_X = 1.5,
    COLD_X = 0.7,
    SURGE_X = 1.8;

  function catOf(it) {
    if (!it) return null;
    if (it.dex === 'sector' || it.dex === 'ore') return it.dex;
    if (CAT[it.cat]) return it.cat;
    return CAT[it.dex] ? it.dex : null;
  }
  const sellable = it => !!it && it.sell > 0 && !it.nosell;

  // ------------------------------------------------------------------ 저장 데이터
  const fresh = () => ({
    day: 0,
    mult: {},
    prev: {},
    hot: null,
    cold: null,
    surge: [],
    forecast: null,
    nextHot: null,
    nextDay: 0,
    hotHistory: [],
    sold: {}, // 오늘 좌판에서 산 횟수 (키 → 횟수)
    earned: 0, // 장터 시세로 판 누적 금액 (내 좌판 열기 조건)
    unlocked: false,
    consign: [null, null, null, null], // {id, n, tag}
    pending: [], // 팔렸지만 아직 안 받은 수익 [{id, n, total}]
    seen: false
  });
  let data = fresh();
  const view = { vendor: 'seed', line: '', cs: { mode: 'slots', slot: 0, id: null, n: 1 } };
  let liveC = null,
    flagT = 0;

  const rngFor = (day, salt) => U.rng((U.hash(NG.SEED, day, salt) * 4294967296) >>> 0);
  const active = () => !!NG.state && NG.state.day >= FIRST_DAY && data.day === NG.state.day;
  const isOpen = () => !!NG.state && NG.state.day >= FIRST_DAY && NG.time.within(OPEN_H, CLOSE_H);
  const fmtX = m => '×' + m.toFixed(2).replace(/0$/, '');

  // 팔 수 있는 물건이 하나라도 등록된 분류 (광물·바깥 특산은 해당 기능이 있을 때만 나타남)
  function liveCats() {
    const day = NG.state ? NG.state.day : 0,
      cnt = Object.keys(NG.items).length;
    if (liveC && liveC.day === day && liveC.cnt === cnt) return liveC.list;
    const has = {};
    Object.keys(NG.items).forEach(function (k) {
      const it = NG.items[k];
      if (sellable(it)) {
        const c = catOf(it);
        if (c) has[c] = 1;
      }
    });
    liveC = { day: day, cnt: cnt, list: CATS.filter(c => has[c.id]).map(c => c.id) };
    return liveC.list;
  }
  function foundCats() {
    const f = {};
    Object.keys(NG.state.dex || {}).forEach(function (id) {
      const c = catOf(NG.items[id]);
      if (c) f[c] = 1;
    });
    return f;
  }
  function pickHot(rnd, live, exclude) {
    const found = foundCats();
    let c = live.filter(id => found[id] && exclude.indexOf(id) < 0);
    if (!c.length) c = live.filter(id => exclude.indexOf(id) < 0);
    if (!c.length) c = live.slice();
    return c.length ? U.pick(c, rnd) : null;
  }

  // ------------------------------------------------------------------ 하루 시세 굴리기
  function roll(day) {
    const rnd = rngFor(day, 4101),
      live = liveCats(),
      hist = data.hotHistory.slice(-2);
    const hot =
      data.nextHot && data.nextDay === day && live.indexOf(data.nextHot) >= 0 && hist.indexOf(data.nextHot) < 0
        ? data.nextHot
        : pickHot(rnd, live, hist);
    const rest = live.filter(c => c !== hot),
      cold = rest.length ? U.pick(rest, rnd) : null;
    const mult = {};
    live.forEach(function (c) {
      mult[c] = U.wpick(ROLL, r => r[1], rnd)[0];
    });
    if (hot) mult[hot] = HOT_X;
    if (cold) mult[cold] = COLD_X;
    // 급등 품목: 도감에 있는 물건 3개 (인기 분류 밖에서 먼저)
    const known = Object.keys(NG.state.dex || {})
      .filter(id => sellable(NG.items[id]) && catOf(NG.items[id]))
      .sort();
    let pool = U.shuffle(
      known.filter(id => catOf(NG.items[id]) !== hot),
      rnd
    );
    if (pool.length < 3)
      pool = pool.concat(
        U.shuffle(
          known.filter(id => catOf(NG.items[id]) === hot),
          rnd
        )
      );
    data.prev = data.day === day - 1 ? data.mult : {};
    data.mult = mult;
    data.hot = hot;
    data.cold = cold;
    data.surge = pool.slice(0, 3);
    data.day = day;
    data.sold = {};
    if (hot) data.hotHistory.push(hot);
    data.hotHistory = data.hotHistory.slice(-6);
    // 내일의 인기를 미리 정해 두고, 예보는 70%만 맞음
    const nr = rngFor(day, 4102);
    data.nextHot = pickHot(nr, live, data.hotHistory.slice(-2));
    data.nextDay = day + 1;
    const others = live.filter(c => c !== data.nextHot);
    data.forecast = nr() < 0.7 || !others.length ? data.nextHot : U.pick(others, nr);
  }
  function ensureDay() {
    if (NG.state && NG.state.day >= FIRST_DAY && data.day !== NG.state.day) roll(NG.state.day);
  }
  function multOf(id, it) {
    if (data.surge.indexOf(id) >= 0) return SURGE_X;
    const c = catOf(it);
    return c && data.mult[c] != null ? data.mult[c] : 1;
  }

  // 시세는 마을 전체에 적용: 상점 팔기 탭 / 몽땅 팔기 / 장터 팔기 모두 같은 값
  NG.economy.addModifier(function (p, id, mode, it) {
    if (mode !== 'sell' || !active()) return p;
    return p * multOf(id, it);
  });
  NG.shop.addNotice(function (shopId) {
    return shopId === 'ddalkkak' && active() && data.hot ? '오늘의 인기: ' + CAT[data.hot].name + ' 1.5배!' : null;
  });

  // ------------------------------------------------------------------ 새 물건: 작물 2종 + 장터 전용 자재/가구/네온
  const piece = (id, name, icon, buy, cat, place, desc) => ({ id: id, name: name, icon: icon, cat: cat, sell: Math.floor(buy / 2), buy: buy, place: place, desc: desc });
  NG.addItems([
    { id: 'c_rcarrot', name: '무지개당근', icon: '🥕', cat: 'crop', sell: 330, dex: 'crop', color: '#ff9a4a', desc: '뽑을 때마다 색이 다른 당근. 씹으면 일곱 가지 맛이 난다나.', hint: '반짝 장터 씨앗 좌판의 특별 씨앗' },
    { id: 'c_sberry', name: '별빛딸기', icon: '🍓', cat: 'crop', sell: 620, dex: 'crop', color: '#ff6a9a', desc: '씨앗 하나하나가 작은 별처럼 반짝이는 딸기.', hint: '반짝 장터 씨앗 좌판의 특별 씨앗' },
    { id: 's_rcarrot', name: '무지개당근 씨앗', icon: '🌱', cat: 'seed', sell: 40, buy: 80, seed: { crop: 'c_rcarrot', days: 4 }, desc: '화분칸에 심으면 4일 뒤 수확. 장터에서만 구할 수 있다.' },
    { id: 's_sberry', name: '별빛딸기 모종', icon: '🌱', cat: 'seed', sell: 75, buy: 150, seed: { crop: 'c_sberry', days: 5 }, desc: '화분칸에 심으면 5일 뒤 수확. 기다린 만큼 값이 좋다.' },
    piece('mkf_glass', '유리 바닥', '🟦', 50, 'build', { type: 'floor', art: 'mkglass', lot: true }, '발밑이 살짝 비치는 푸른 유리 바닥.'),
    piece('mkf_rug', '털실 러그', '🧶', 80, 'build', { type: 'floor', art: 'mkrug', lot: true }, '손으로 짠 폭신한 러그. 바닥처럼 깔 수 있다.'),
    piece('mkw_hedge', '홀로 산울타리', '🌿', 60, 'build', { type: 'wall', solid: true, art: 'mkhedge', lot: true }, '가지치기가 필요 없는 홀로그램 산울타리.'),
    piece('mkd_shelf', '만화책 책장', '📚', 300, 'decor', { type: 'furn', solid: true, art: 'mkshelf' }, '누가 읽다 만 만화책이 빼곡한 책장.'),
    piece('mkd_grill', '숯불 화로', '🔥', 340, 'decor', { type: 'neon', solid: true, art: 'mkgrill', glow: { c: 'warm', r: 30 } }, '타닥타닥 숯불이 타는 화로. 곁에 있으면 따뜻하다.'),
    piece('mkd_fridge', '미니 냉장고', '🧃', 380, 'decor', { type: 'furn', solid: true, art: 'mkfridge' }, '자석이 붙은 작은 냉장고. 안에는 주스뿐.'),
    piece('mkd_sofa', '중고 소파', '🛋️', 420, 'decor', { type: 'furn', solid: true, art: 'mksofa' }, '조금 낡았지만 푹 꺼지는 맛이 일품인 소파.'),
    piece('mkd_tent', '방수포 텐트', '⛺', 500, 'decor', { type: 'furn', solid: true, art: 'mktent' }, '비 오는 날 안에서 빗소리를 듣기 좋은 텐트.'),
    piece('mkd_tub', '옥상 욕조', '🛁', 650, 'decor', { type: 'furn', solid: true, art: 'mktub' }, '거품이 보글보글. 고무 오리도 함께 온다.'),
    piece('mkd_scope', '별보기 망원경', '🔭', 900, 'decor', { type: 'furn', solid: true, art: 'mkscope' }, '맑은 밤이면 네온 너머의 별이 보인다.'),
    piece('mkn_arrow', '화살표 네온', '➡️', 220, 'decor', { type: 'neon', solid: true, art: 'mkarrow', glow: { c: 'cyan', r: 30 } }, '어디든 "이쪽이에요" 하고 알려 주는 네온.'),
    piece('mkn_open', "'영업중' 네온", '🈺', 280, 'decor', { type: 'neon', solid: true, art: 'mkopen', glow: { c: 'pink', r: 32 } }, '깜빡깜빡. 가게가 아니어도 걸어 두고 싶다.'),
    piece('mkn_noodle', '국수 네온', '🍥', 320, 'decor', { type: 'neon', solid: true, art: 'mknoodle', glow: { c: 'amber', r: 32 } }, '김이 모락모락 나는 국수 그릇 네온.'),
    piece('mkn_moon', '초승달 네온', '🌛', 800, 'decor', { type: 'neon', solid: true, art: 'mkmoon', glow: { c: 'yellow', r: 38 } }, '스파크 교환소에서만 바꿔 주는 초승달 네온.'),
    piece('mkn_rainbow', '무지개 네온 아치', '🌈', 1200, 'decor', { type: 'neon', solid: true, art: 'mkrainbow', glow: { c: 'rainbow', r: 44 } }, '색이 천천히 흐르는 무지개 아치. 반짝골의 자랑거리.')
  ]);
  const MAT = ['mkf_glass', 'mkf_rug', 'mkw_hedge', 'mkd_shelf', 'mkd_grill', 'mkd_fridge', 'mkd_sofa', 'mkd_tent', 'mkd_tub', 'mkd_scope', 'mkn_arrow', 'mkn_open', 'mkn_noodle'];
  const SPARK_ROT = [
    ['d_catsign', 25],
    ['d_arcade', 30],
    ['d_vending', 40],
    ['d_mirrorball', 60]
  ];

  // ------------------------------------------------------------------ 조각 그림
  function post(c, x, y) {
    px(c, '#3a3f5c', x + 7, y + 2, 2, 12);
    px(c, '#2a2e48', x + 5, y + 13, 6, 2);
  }
  F.mkglass = function (g) {
    px(g, '#2a4a6a', 0, 0, 16, 16);
    px(g, '#3a6a8a', 1, 1, 14, 14);
    px(g, '#9fe8ff', 0, 0, 16, 1);
    px(g, '#9fe8ff', 0, 0, 1, 16);
    px(g, '#1f3a54', 15, 1, 1, 15);
    px(g, '#1f3a54', 1, 15, 15, 1);
    px(g, '#c8f4ff', 3, 3, 4, 1);
    px(g, '#c8f4ff', 3, 4, 1, 3);
    px(g, '#5a9aba', 9, 11, 4, 1);
    px(g, '#5a9aba', 12, 8, 1, 3);
  };
  F.mkrug = function (g) {
    px(g, '#b05a86', 0, 0, 16, 16);
    px(g, '#f4e3c8', 1, 1, 14, 14);
    px(g, '#c877a0', 2, 2, 12, 12);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) px(g, (i + j) % 2 ? '#ffe56b' : '#f4e3c8', 4 + i * 4, 4 + j * 4, 2, 2);
    for (let i = 0; i < 16; i += 2) {
      px(g, '#f4e3c8', i, 0, 1, 1);
      px(g, '#f4e3c8', i + 1, 15, 1, 1);
    }
  };
  A.mkhedge = function (c, x, y, t) {
    px(c, '#1f5a4a', x, y + 2, 16, 13);
    px(c, '#2f8a6a', x, y + 1, 16, 4);
    px(c, '#4fbf8f', x + 1, y, 14, 2);
    px(c, '#163f36', x, y + 14, 16, 1);
    const s = Math.floor(t * 2);
    for (let i = 0; i < 4; i++) px(c, i % 2 ? P.cyan : '#7dffc8', x + 1 + Math.floor(U.hash(i, s, x) * 14), y + 3 + Math.floor(U.hash(i, s, 7) * 10), 1, 1);
  };
  A.mkshelf = function (c, x, y) {
    const cols = [P.pink, P.cyan, P.yellow, P.violet, P.green, '#ff8a3a'];
    px(c, '#5a4030', x + 1, y - 10, 14, 25);
    px(c, '#8a6a48', x + 1, y - 10, 14, 1);
    px(c, '#3f2c20', x + 14, y - 9, 1, 24);
    [-8, -1, 6].forEach(function (dy, r) {
      px(c, '#241a22', x + 2, y + dy, 12, 6);
      for (let i = 0; i < 5; i++) {
        const low = (i + r) % 3 === 0 ? 1 : 0;
        px(c, cols[(i + r * 2) % 6], x + 3 + i * 2, y + dy + 1 + low, 2, 5 - low);
      }
    });
  };
  A.mkgrill = function (c, x, y, t) {
    const f = Math.floor(t * 6);
    px(c, '#3a3f5c', x + 3, y + 8, 2, 7);
    px(c, '#3a3f5c', x + 11, y + 8, 2, 7);
    px(c, '#5a5f78', x + 1, y + 3, 14, 6);
    px(c, '#8a8fa8', x + 1, y + 3, 14, 1);
    px(c, '#23233a', x + 2, y + 4, 12, 2);
    for (let i = 0; i < 6; i++) px(c, (i + f) % 3 ? '#ff8a3a' : '#ffe56b', x + 2 + i * 2, y + 4, 2, 1);
    px(c, '#ff5a5a', x + 4 + (f % 3) * 3, y + 1, 2, 2);
    px(c, '#ffe56b', x + 7 + (f % 2) * 2, y, 1, 2);
  };
  A.mkfridge = function (c, x, y) {
    px(c, '#c8d0e0', x + 3, y - 7, 10, 22);
    px(c, '#eef2fa', x + 3, y - 7, 10, 1);
    px(c, '#8a8fa8', x + 12, y - 6, 1, 21);
    px(c, '#8a8fa8', x + 3, y + 1, 10, 1);
    px(c, '#5a5f78', x + 10, y - 4, 1, 3);
    px(c, '#5a5f78', x + 10, y + 4, 1, 4);
    px(c, P.pink, x + 5, y - 4, 2, 2);
    px(c, P.yellow, x + 6, y + 5, 2, 2);
    px(c, '#3a3f5c', x + 3, y + 14, 10, 1);
  };
  A.mksofa = function (c, x, y) {
    px(c, '#7a3a5a', x, y, 16, 8);
    px(c, '#9a4a72', x + 1, y + 1, 14, 2);
    px(c, '#b05a86', x + 2, y + 7, 12, 5);
    px(c, '#c877a0', x + 2, y + 7, 12, 1);
    px(c, '#8a4266', x + 8, y + 8, 1, 4);
    px(c, '#8a4266', x, y + 5, 3, 9);
    px(c, '#8a4266', x + 13, y + 5, 3, 9);
    px(c, '#a85a80', x, y + 5, 3, 1);
    px(c, '#a85a80', x + 13, y + 5, 3, 1);
    px(c, '#3a2030', x + 1, y + 14, 2, 1);
    px(c, '#3a2030', x + 13, y + 14, 2, 1);
    px(c, P.yellow, x + 4, y + 4, 3, 3);
  };
  A.mktent = function (c, x, y) {
    px(c, '#c8d0e0', x + 7, y - 4, 2, 2);
    for (let i = 0; i < 16; i++) {
      const w = Math.min(16, 2 + i);
      px(c, i % 4 === 3 ? '#2f7a8a' : '#3a9aa8', x + 8 - Math.floor(w / 2), y - 2 + i, w, 1);
    }
    px(c, '#5ac0cc', x + 7, y - 2, 1, 6);
    px(c, '#14283a', x + 7, y + 5, 2, 9);
    px(c, '#14283a', x + 6, y + 8, 4, 6);
    px(c, P.yellow, x + 8, y + 9, 1, 1);
  };
  A.mktub = function (c, x, y, t) {
    const b = Math.floor(t * 2) % 2;
    px(c, '#8a8fa8', x + 2, y + 12, 2, 3);
    px(c, '#8a8fa8', x + 12, y + 12, 2, 3);
    px(c, '#e8eef8', x, y + 4, 16, 9);
    px(c, '#ffffff', x, y + 4, 16, 1);
    px(c, '#b8c0d4', x, y + 12, 16, 1);
    px(c, '#b8c0d4', x + 15, y + 5, 1, 7);
    px(c, '#7fe8ff', x + 1, y + 5, 14, 2);
    px(c, '#ffffff', x + 3 + b, y + 3, 2, 2);
    px(c, '#ffffff', x + 7 - b, y + 2, 3, 3);
    px(c, P.yellow, x + 12, y + 3, 2, 2);
    px(c, '#ff8a3a', x + 14, y + 4, 1, 1);
  };
  A.mkscope = function (c, x, y) {
    px(c, '#5a5f78', x + 7, y + 3, 2, 11);
    px(c, '#5a5f78', x + 4, y + 9, 1, 6);
    px(c, '#5a5f78', x + 11, y + 9, 1, 6);
    px(c, '#5a5f78', x + 5, y + 8, 6, 1);
    for (let i = 0; i < 6; i++) px(c, i < 2 ? '#c8d0e0' : '#8a8fa8', x + 2 + i * 2, y + 3 - i * 2, 3, 3);
    px(c, P.cyan, x + 13, y - 8, 2, 2);
    px(c, '#ffffff', x + 14, y - 8, 1, 1);
    px(c, P.pink, x + 2, y + 5, 2, 1);
  };
  A.mkarrow = function (c, x, y, t) {
    post(c, x, y);
    px(c, '#23233a', x, y - 9, 16, 12);
    const k = Math.sin(t * 5 + x) > -0.8 ? P.cyan : '#1f6a66';
    px(c, k, x + 2, y - 4, 8, 2);
    px(c, k, x + 9, y - 7, 2, 8);
    px(c, k, x + 11, y - 5, 2, 4);
    px(c, k, x + 13, y - 4, 1, 2);
    px(c, '#ffffff', x + 2 + (Math.floor(t * 8) % 8), y - 4, 2, 1);
  };
  A.mkopen = function (c, x, y, t) {
    post(c, x, y);
    px(c, '#23233a', x, y - 10, 16, 13);
    const on = Math.floor(t * 1.5) % 6 !== 5,
      k = on ? P.pink : '#6a2a4a',
      k2 = on ? P.cyan : '#1f5a5a';
    px(c, k, x + 1, y - 9, 14, 1);
    px(c, k, x + 1, y + 1, 14, 1);
    px(c, k, x + 1, y - 9, 1, 11);
    px(c, k, x + 14, y - 9, 1, 11);
    px(c, k2, x + 3, y - 7, 3, 1);
    px(c, k2, x + 3, y - 1, 3, 1);
    px(c, k2, x + 3, y - 7, 1, 7);
    px(c, k2, x + 5, y - 7, 1, 7);
    px(c, k2, x + 7, y - 7, 1, 7);
    px(c, k2, x + 8, y - 4, 1, 1);
    px(c, k2, x + 9, y - 7, 1, 3);
    px(c, k2, x + 9, y - 3, 1, 3);
    px(c, on ? P.yellow : '#7a6a2a', x + 12, y - 7, 1, 4);
    px(c, on ? P.yellow : '#7a6a2a', x + 12, y - 1, 1, 1);
  };
  A.mknoodle = function (c, x, y, t) {
    post(c, x, y);
    px(c, '#23233a', x, y - 11, 16, 14);
    const k = Math.sin(t * 4 + x) > -0.9 ? P.amber : '#7a5a2a',
      s = Math.floor(t * 3) % 3;
    px(c, k, x + 2, y - 3, 12, 1);
    px(c, k, x + 3, y - 2, 10, 2);
    px(c, k, x + 5, y, 6, 1);
    px(c, P.cream, x + 4, y - 5, 2, 2);
    px(c, P.cream, x + 7, y - 6, 2, 3);
    px(c, P.cream, x + 10, y - 5, 2, 2);
    px(c, P.pink, x + 13, y - 10, 1, 7);
    px(c, P.pink, x + 11, y - 10, 1, 5);
    px(c, '#ffffff', x + 4 + s * 2, y - 9 + (s % 2), 1, 2);
  };
  A.mkmoon = function (c, x, y, t) {
    post(c, x, y);
    px(c, '#1a1a2e', x + 1, y - 13, 14, 15);
    const k = Math.sin(t * 2 + x) > -0.95 ? P.yellow : '#8a7a3a';
    px(c, k, x + 6, y - 12, 4, 1);
    px(c, k, x + 4, y - 11, 4, 1);
    px(c, k, x + 3, y - 10, 3, 2);
    px(c, k, x + 2, y - 8, 3, 5);
    px(c, k, x + 3, y - 3, 3, 2);
    px(c, k, x + 4, y - 1, 4, 1);
    px(c, k, x + 6, y, 4, 1);
    px(c, k, x + 10, y - 1, 2, 1);
    px(c, k, x + 10, y - 11, 2, 1);
    px(c, '#ffffff', x + 11, y - 8, 1, 1);
    px(c, P.cyan, x + 12, y - 4, 1, 1);
    px(c, '#ffffff', x + 8, y - 6, 1, 1);
  };
  A.mkrainbow = function (c, x, y, t) {
    const cols = [P.pink, P.yellow, P.green, P.cyan, P.violet],
      s = Math.floor(t * 1.5);
    for (let i = 0; i < 3; i++) {
      const k = cols[(i + s) % 5];
      px(c, k, x + 2 + i, y - 12 + i, 12 - i * 2, 1);
      px(c, k, x + 1 + i, y - 11 + i, 1, 24 - i);
      px(c, k, x + 14 - i, y - 11 + i, 1, 24 - i);
    }
    px(c, '#ffffff', x + 7, y - 12, 2, 1);
    px(c, '#2a2e48', x, y + 13, 5, 2);
    px(c, '#2a2e48', x + 11, y + 13, 5, 2);
  };

  // ------------------------------------------------------------------ 상인과 좌판
  const VEND = {
    seed: {
      name: '콩알 씨',
      stall: '씨앗 좌판',
      icon: '🌱',
      pitch: 520,
      a: '#4fbf5f',
      b: '#f4e3c8',
      light: 'green',
      hi: ['짹! 오늘 모종은 싱싱해요, 짹!', '짹짹! 비 온 다음 날 심으면 쑥쑥 커요, 짹!', '짹! 특별 씨앗은 하루에 세 봉지뿐이에요, 짹!'],
      thx: ['짹! 잘 키워 주세요, 짹!', '짹짹! 물은 비가 줄 거예요, 짹!']
    },
    mat: {
      name: '못박 씨',
      stall: '자재 좌판',
      icon: '🔨',
      pitch: 170,
      a: '#ffb347',
      b: '#5a4a3a',
      light: 'amber',
      hi: ['튼튼한 자재만 판다는 말씀. 오늘의 떨이도 보고 가라는 말씀!', '집은 바닥부터 깔아야 한다는 말씀. 암, 그렇다는 말씀!', '내 꼬리로 두드려 본 물건만 내놓는다는 말씀!'],
      thx: ['좋은 안목이라는 말씀!', '튼튼하게 오래 쓰라는 말씀!']
    },
    spark: {
      name: '찌릿 양',
      stall: '스파크 교환소',
      icon: '⚡',
      pitch: 440,
      a: '#b48cff',
      b: '#2a2548',
      light: 'violet',
      hi: ['찌릿~ 스파크는 넉넉히 모아 오셨나요?', '찌릿~ 여긴 루멘은 안 받아요. 반짝이는 스파크만요~', '찌릿찌릿~ 어항 유리는 두드리지 말아 주세요~'],
      thx: ['찌릿~ 좋은 교환이었어요~', '찌릿! 또 모아 오세요~']
    },
    mine: { name: '내 좌판', stall: '내 좌판', icon: '🧺', a: '#39e6d0', b: '#f4e3c8', light: 'cyan' }
  };
  const STALLS = [
    { v: 'seed', tx: 33, ty: 20 },
    { v: 'mat', tx: 36, ty: 20 },
    { v: 'spark', tx: 39, ty: 20 },
    { v: 'mine', tx: 42, ty: 20 }
  ];

  // 상인 그림: cx = 가운데, by = 계산대 윗면 (그 위로 14px쯤)
  function drawVendor(c, v, cx, by, t) {
    if (NG.hd && NG.hd.on && NG.hd.drawVendor && NG.hd.drawVendor(c, v, cx, by, t)) return; // 고화질 상인 (js/art-chars.js)
    const bob = Math.floor(t * 2 + cx) % 2,
      y = by - bob;
    if (v === 'seed') {
      px(c, '#6a4f34', cx - 6, y - 5 - bob, 2, 4);
      px(c, '#6a4f34', cx + 4, y - 5 - bob, 2, 4);
      px(c, '#8a6a48', cx - 4, y - 10, 8, 11);
      px(c, '#a8845c', cx - 3, y - 11, 6, 1);
      px(c, '#f4e3c8', cx - 3, y - 4, 6, 5);
      px(c, '#23233a', cx - 4, y - 8, 8, 2);
      const blink = Math.floor(t * 1.3 + cx) % 7 === 0;
      px(c, blink ? '#1f6a66' : P.cyan, cx - 3, y - 8, 2, 1);
      px(c, blink ? '#1f6a66' : P.cyan, cx + 1, y - 8, 2, 1);
      px(c, P.yellow, cx - 1, y - 6, 2, 2);
      px(c, '#8a8fa8', cx, y - 14, 1, 3);
      px(c, P.pink, cx - 1, y - 15, 2, 2);
    } else if (v === 'mat') {
      px(c, '#7a5238', cx - 6, y - 10, 2, 2);
      px(c, '#7a5238', cx + 4, y - 10, 2, 2);
      px(c, '#7a5238', cx - 5, y - 9, 10, 10);
      px(c, '#5f3f2a', cx + 4, y - 8, 1, 9);
      px(c, P.yellow, cx - 5, y - 13, 10, 3);
      px(c, '#fff7c0', cx - 4, y - 13, 4, 1);
      px(c, '#ffb347', cx - 6, y - 10, 12, 1);
      px(c, '#0e1226', cx - 3, y - 7, 1, 2);
      px(c, '#3a3f5c', cx + 1, y - 8, 3, 3);
      px(c, P.cyan, cx + 2, y - 7, 1, 1);
      px(c, '#a8845c', cx - 2, y - 5, 4, 3);
      px(c, '#23233a', cx - 1, y - 5, 2, 1);
      px(c, '#ffffff', cx - 1, y - 2, 2, 2);
    } else if (v === 'spark') {
      // 어항 속 전기뱀장어
      px(c, '#5a5f78', cx - 8, by - 15, 16, 1);
      px(c, '#12304a', cx - 8, by - 14, 16, 14);
      px(c, '#1f5a8a', cx - 7, by - 13, 14, 12);
      px(c, '#9fe8ff', cx - 7, by - 13, 14, 1);
      px(c, '#9fe8ff', cx - 7, by - 12, 1, 4);
      px(c, P.yellow, cx - 5, y - 3, 9, 2);
      px(c, P.yellow, cx + 3, y - 6, 2, 3);
      px(c, P.yellow, cx - 2, y - 8, 6, 3);
      px(c, '#fff7c0', cx - 1, y - 8, 3, 1);
      px(c, '#0e1226', cx - 1, y - 7, 1, 1);
      px(c, '#0e1226', cx + 2, y - 7, 1, 1);
      px(c, P.pink, cx - 2, y - 10, 2, 2);
      px(c, P.pink, cx + 1, y - 10, 2, 2);
      px(c, '#ff9ad0', cx, y - 9, 1, 1);
      const s = Math.floor(t * 5);
      if (s % 4 === 0) {
        px(c, '#ffffff', cx - 6 + (s % 9), by - 11 + (s % 5), 1, 2);
        px(c, P.cyan, cx + 5 - (s % 7), by - 4 - (s % 3), 2, 1);
      }
      px(c, '#c8f4ff', cx + 5, by - 10 - (Math.floor(t * 3) % 4), 1, 1);
    }
  }
  function drawGoods(c, v, x, y, t) {
    if (v === 'seed') {
      [3, 9, 22, 27].forEach(function (dx, i) {
        px(c, '#b5653a', x + dx, y + 1, 3, 3);
        px(c, '#d98a5a', x + dx, y + 1, 3, 1);
        px(c, i % 2 ? '#7dff8a' : '#4fbf5f', x + dx + 1, y - 2, 1, 3);
        px(c, '#7dff8a', x + dx + (i % 2 ? 2 : 0), y - 2, 1, 1);
      });
    } else if (v === 'mat') {
      px(c, '#a8845c', x + 2, y + 1, 9, 2);
      px(c, '#8a6a48', x + 3, y - 1, 7, 2);
      px(c, '#c8a070', x + 3, y - 1, 7, 1);
      px(c, '#8a8fa8', x + 23, y, 6, 4);
      px(c, '#c8d0e0', x + 23, y, 6, 1);
      px(c, P.pink, x + 25, y + 2, 2, 1);
    } else if (v === 'spark') {
      [
        [3, P.violet],
        [7, P.cyan],
        [26, P.yellow]
      ].forEach(function (g, i) {
        px(c, g[1], x + g[0], y - 1, 2, 5);
        px(c, g[1], x + g[0] - 1, y + 1, 4, 2);
        if (Math.floor(t * 3 + i) % 3 === 0) px(c, '#ffffff', x + g[0], y, 1, 1);
      });
    } else {
      data.consign.forEach(function (s, i) {
        if (!s) return;
        const it = NG.item(s.id),
          k = it.color || (CAT[catOf(it)] || {}).c || P.cream;
        px(c, '#8a6a48', x + 3 + i * 7, y, 5, 4);
        px(c, k, x + 4 + i * 7, y - 2, 3, 3);
        px(c, '#ffffff', x + 4 + i * 7, y - 2, 1, 1);
      });
    }
  }
  function drawStall(c, o, x, y, t) {
    const v = o.v,
      S = VEND[v],
      mine = v === 'mine',
      on = mine ? data.unlocked : isOpen();
    px(c, '#5f4f3e', x + 1, y - 15, 2, 29);
    px(c, '#5f4f3e', x + 29, y - 15, 2, 29);
    px(c, '#3f3428', x + 1, y + 13, 30, 2);
    if (on && !mine) drawVendor(c, v, x + 16, y + 4, t);
    px(c, '#7a6650', x, y + 4, 32, 10);
    px(c, '#8f7a62', x, y + 4, 32, 2);
    px(c, '#5f4f3e', x, y + 9, 32, 1);
    if (on) {
      drawGoods(c, v, x, y, t);
      for (let i = 0; i < 32; i += 8) {
        px(c, S.a, x + i - 1, y - 20, 4, 7);
        px(c, S.b, x + i + 3, y - 20, 4, 7);
        px(c, G.shade(S.a, 0.72), x + i - 1, y - 13, 4, 2);
        px(c, G.shade(S.b, 0.8), x + i + 3, y - 13, 4, 2);
      }
      px(c, G.mix(S.a, '#ffffff', 0.45), x - 1, y - 20, 34, 1);
      // 줄전구
      [5, 16, 27].forEach(function (dx, i) {
        px(c, '#23233a', x + dx, y - 11, 1, 1);
        px(c, Math.floor(t * 2 + i) % 3 ? P.yellow : '#fff7d0', x + dx - 1, y - 10, 3, 2);
      });
      if (mine && data.pending.length) {
        const b = Math.round(Math.sin(t * 5) * 1.5);
        px(c, '#b58a1a', x + 13, y - 28 + b, 6, 6);
        px(c, P.yellow, x + 14, y - 29 + b, 4, 8);
        px(c, P.yellow, x + 12, y - 27 + b, 8, 4);
        px(c, '#fff7c0', x + 14, y - 27 + b, 2, 2);
      }
    } else if (mine) {
      // 아직 못 받은 빈 좌판
      px(c, '#5f4f3e', x + 1, y - 15, 30, 2);
      px(c, '#f4e3c8', x + 11, y - 3, 10, 7);
      px(c, '#8a6a44', x + 13, y - 1, 6, 1);
      px(c, '#8a6a44', x + 13, y + 1, 4, 1);
      px(c, '#ff5a5a', x + 15, y - 3, 2, 1);
    } else {
      // 장이 서지 않는 시간: 방수포
      px(c, '#4a4455', x - 1, y - 17, 34, 3);
      px(c, '#5d5670', x - 1, y - 17, 34, 1);
      px(c, '#c8a070', x + 7, y - 17, 1, 3);
      px(c, '#c8a070', x + 24, y - 17, 1, 3);
      px(c, '#4a5a78', x - 1, y - 1, 34, 13);
      px(c, '#5d6e90', x - 1, y - 1, 34, 2);
      [5, 13, 20, 27].forEach(dx => px(c, '#3a4868', x + dx, y + 1, 1, 11));
      px(c, '#c8a070', x - 1, y + 6, 34, 1);
    }
  }
  NG.objects.register('mkstall', {
    solid: true,
    icon: o => VEND[o.v].icon,
    label: o => (o.v === 'mine' ? (data.unlocked ? '내 좌판' : '살펴보기') : isOpen() ? '좌판' : '살펴보기'),
    draw(c, o, x, y, t) {
      drawStall(c, o, x, y, t);
    },
    light(o) {
      const on = o.v === 'mine' ? data.unlocked : isOpen();
      return on ? { x: 16, y: -4, c: VEND[o.v].light, r: 30, a: 0.7, refl: true } : null;
    },
    interact(o) {
      useStall(o.v);
    }
  });
  NG.events.on('zone:create', function (e) {
    if (e.id !== 'district') return;
    const z = e.zone;
    STALLS.forEach(function (s) {
      // 처음 뿌려진 케이블 같은 임시 물건(dyn)은 치우고 세운다. 다른 고정 시설이 있으면 그 좌판은 건너뜀(천막에서 이용 가능)
      [
        [s.tx, s.ty],
        [s.tx + 1, s.ty],
        [s.tx, s.ty + 1],
        [s.tx + 1, s.ty + 1]
      ].forEach(function (q) {
        const o = W.raw(z, q[0], q[1]);
        if (o && o.dyn) W.remove(z, q[0], q[1]);
      });
      if (W.raw(z, s.tx, s.ty) || W.raw(z, s.tx + 1, s.ty)) return;
      if (!W.add(z, s.tx, s.ty, { k: 'mkstall', v: s.v, w: 2, h: 1 })) return;
      z.keyTiles.push([s.tx, s.ty + 1], [s.tx + 1, s.ty + 1]);
    });
  });

  // ------------------------------------------------------------------ 전광판: 오늘의 인기를 픽셀로
  const ICONS = {
    fish: ['.........', '..aaa...a', '.aaaaa.aa', 'aawaaaaaa', 'aaaaaaaaa', '.aaaaa.aa', '..aaa...a', '.........', '.........'],
    bug: ['aa.....aa', 'aaa...aaa', 'aaaa.aaaa', '.aaabaaa.', '...aba...', '.aaabaaa.', 'aaa.b.aaa', 'aa.....aa', '.........'],
    part: ['...a.a...', '.a.aaa.a.', '..aaaaa..', 'aaab.baaa', '.aa...aa.', 'aaab.baaa', '..aaaaa..', '.a.aaa.a.', '...a.a...'],
    fruit: ['....b....', '...bb....', '..aaaaa..', '.aawaaaa.', '.awaaaaa.', '.aaaaaaa.', '.aaaaaaa.', '..aaaaa..', '.........'],
    crop: ['....a....', '..a.a.a..', '.aa.a.aa.', '.aaaaaaa.', '..aaaaa..', '...bbb...', '..bbbbb..', '...bbb...', '.........'],
    scrap: ['.aaa.aaa.', '.aaa.aaa.', '.www.www.', '.aaa.aaa.', '.aaa.aaa.', '.aaaaaaa.', '.aaaaaaa.', '..aaaaa..', '.........'],
    ore: ['.........', '..aaaaa..', '.awwaaab.', 'aawaaaabb', '.aaaaabb.', '..aaabb..', '...abb...', '....b....', '.........'],
    sector: ['....a....', '....a....', '...aaa...', 'aaaaaaaaa', '.aaawaaa.', '..aaaaa..', '..aa.aa..', '.aa...aa.', '.a.....a.']
  };
  const GLYPH = {
    x: ['...', 'a.a', '.a.', 'a.a', '...'],
    1: ['.a.', 'aa.', '.a.', '.a.', 'aaa'],
    5: ['aaa', 'a..', 'aa.', '..a', 'aa.'],
    '.': ['.', '.', '.', '.', 'a']
  };
  const iconCache = {};
  function catIcon(id) {
    if (iconCache[id]) return iconCache[id];
    const cv = G.canvas(9, 9),
      col = CAT[id].c,
      dark = G.shade(col, 0.55);
    ICONS[id].forEach(function (row, j) {
      for (let i = 0; i < row.length; i++) {
        const ch = row.charAt(i);
        if (ch !== '.') px(cv.g, ch === 'a' ? col : ch === 'b' ? dark : '#ffffff', i, j, 1, 1);
      }
    });
    return (iconCache[id] = cv.c);
  }
  function pxText(c, s, x, y, col) {
    for (let k = 0; k < s.length; k++) {
      const g = GLYPH[s.charAt(k)];
      if (!g) continue;
      for (let j = 0; j < 5; j++) for (let i = 0; i < g[j].length; i++) if (g[j].charAt(i) === 'a') px(c, col, x + i, y + j, 1, 1);
      x += g[0].length + 1;
    }
  }
  function drawScreen(c, x, y, t) {
    const s = Math.floor(t * 2),
      live = liveCats();
    px(c, '#0e1226', x + 2, y - 22, 28, 19);
    px(c, s % 2 ? '#3a1f4a' : '#2a1838', x + 3, y - 22, 11, 11);
    c.drawImage(catIcon(data.hot), x + 4, y - 21);
    pxText(c, 'x1.5', x + 16, y - 19, s % 4 === 3 ? '#ffffff' : P.yellow);
    px(c, P.green, x + 21, y - 13, 3, 1);
    px(c, P.green, x + 22, y - 14, 1, 1);
    live.forEach(function (id, i) {
      const m = data.mult[id] || 1,
        h = Math.max(1, Math.round((m - 0.6) * 7)),
        col = id === data.hot ? (s % 2 ? P.yellow : P.pink) : m > 1 ? P.green : m < 1 ? '#ff5a5a' : '#8a8fa8';
      px(c, col, x + 4 + i * 3, y - 4 - h, 2, h);
    });
    px(c, '#3a4068', x + 3, y - 4, 26, 1);
    px(c, '#ffffff', x + 3 + (Math.floor(t * 8) % 25), y - 4, 2, 1);
  }
  const billboard0 = A.billboard;
  A.billboard = function (c, x, y, t, o, z) {
    if (billboard0) billboard0(c, x, y, t, o, z);
    if (NG.flags.has('lm_billboard') && active() && data.hot) drawScreen(c, x, y, t);
  };

  // ------------------------------------------------------------------ 좌판 진열 (날짜 시드)
  function line(v, id, o) {
    return Object.assign({ key: v + ':' + id, v: v, id: id, n: 1, cur: 'lumen', stock: 1 }, o);
  }
  function moonSpore() {
    const k = Object.keys(NG.items).filter(id => NG.items[id].seed && NG.items[id].name.indexOf('달버섯') >= 0)[0];
    if (!k) return null;
    return NG.dex.has(k) || NG.dex.has(NG.items[k].seed.crop) || NG.inv.count(k) > 0 ? k : null;
  }
  function ticketItem() {
    const k = NG.items.t_shuttle ? 't_shuttle' : Object.keys(NG.items).filter(id => NG.items[id].name === '셔틀 티켓')[0];
    const it = k && NG.items[k];
    return it && !(it.soldOut && it.soldOut()) ? k : null;
  }
  function stockOf(v) {
    const day = NG.state.day,
      out = [];
    if (v === 'seed') {
      const rnd = rngFor(day, 4111),
        pumpkin = NG.flags.has('pumpkin') || NG.flags.has('seed_pumpkin') || NG.flags.get('lotLevel', 0) >= 1;
      U.shuffle(['s_lettuce', 's_tomato', 's_pepper', 's_pumpkin'], rnd)
        .filter(id => id !== 's_pumpkin' || pumpkin)
        .slice(0, 2)
        .forEach(function (id) {
          const base = NG.economy.priceOf(id, 'buy');
          out.push(line(v, id, { price: Math.round(base * 0.8), was: base, stock: 5, sec: '오늘의 씨앗 (20% 할인)' }));
        });
      const r = rnd(),
        moon = moonSpore(),
        sp = ['s_rcarrot', 's_sberry'].concat(moon ? [moon] : []),
        id = sp[Math.floor(r * 3) % sp.length];
      out.push(line(v, id, { price: id === moon ? 90 : NG.economy.priceOf(id, 'buy'), stock: 3, sec: '오늘의 특별 씨앗' }));
    } else if (v === 'mat') {
      const rnd = rngFor(day, 4112),
        list = U.shuffle(MAT, rnd).filter(id => id !== 'mkn_noodle' || NG.flags.has('stall'));
      const bulk = id => /floor|wall/.test(NG.item(id).place.type);
      list.slice(0, 4).forEach(function (id) {
        out.push(line(v, id, { price: NG.economy.priceOf(id, 'buy'), stock: bulk(id) ? 10 : 2, sec: '오늘 들어온 자재' }));
      });
      const d = list[4];
      if (d) {
        const base = NG.economy.priceOf(d, 'buy');
        out.push(line(v, d, { price: Math.round(base * 0.7), was: base, stock: bulk(d) ? 5 : 1, sec: '오늘의 떨이 (30% 할인)' }));
      }
    } else if (v === 'spark') {
      const rnd = rngFor(day, 4113),
        tk = ticketItem(),
        rot = U.pick(SPARK_ROT, rnd);
      if (tk) out.push(line(v, tk, { price: 25, cur: 'spark', stock: 3, sec: '늘 있는 교환품' }));
      out.push(line(v, 'bf_neon', { n: 10, price: 40, cur: 'spark', stock: 2, sec: '늘 있는 교환품' }));
      out.push(line(v, 's_sberry', { n: 2, price: 30, cur: 'spark', stock: 2, sec: '늘 있는 교환품' }));
      out.push(line(v, 'mkn_moon', { price: 80, cur: 'spark', stock: 1, sec: '늘 있는 교환품' }));
      out.push(line(v, 'mkn_rainbow', { price: 120, cur: 'spark', stock: 1, sec: '늘 있는 교환품' }));
      out.push(line(v, rot[0], { price: rot[1], cur: 'spark', stock: 1, sec: '오늘의 교환품' }));
    }
    return out.filter(e => !!NG.items[e.id]);
  }
  const leftOf = e => Math.max(0, e.stock - (data.sold[e.key] || 0));
  const priceText = (cur, n) => (cur === 'spark' ? '⚡ ' + U.fmt(n) : U.lum(n));
  function buyLine(e) {
    const it = NG.item(e.id),
      V = VEND[e.v];
    if (leftOf(e) <= 0) return false;
    if (!NG.wallet.can(e.cur, e.price)) {
      UI.toast(e.cur === 'spark' ? '스파크가 모자라요.' : '루멘이 모자라요.', { icon: '💸' });
      sfx('error');
      return false;
    }
    if (!it.onBuy && !NG.inv.canAdd(e.id, e.n)) {
      UI.toast('가방이 가득 찼어요.', { icon: '🎒' });
      sfx('error');
      return false;
    }
    if (!NG.economy.buy(e.id, e.n, { price: e.price / e.n, cur: e.cur, shop: 'market' })) return false;
    data.sold[e.key] = (data.sold[e.key] || 0) + 1;
    sfx(e.cur === 'spark' ? 'spark' : 'coin');
    view.line = U.pick(V.thx);
    UI.toast(it.name + (e.n > 1 ? ' ' + e.n + '개' : '') + ' 구매!', { icon: it.icon });
    return true;
  }

  // ------------------------------------------------------------------ 내 좌판 (위탁)
  const TAGS = [
    { id: 'low', label: '싸게', m: 1.1, p: 100 },
    { id: 'mid', label: '제값', m: 1.3, p: 70 },
    { id: 'high', label: '비싸게', m: 1.7, p: 35 }
  ];
  const TAG = {};
  TAGS.forEach(t => (TAG[t.id] = t));
  const tagPrice = (id, tag) => Math.round(NG.economy.basePrice(id, 'sell') * TAG[tag].m);
  function friends() {
    return (NG.data.residentOrder || []).filter(id => NG.social.hearts(id) >= 3).length;
  }
  function chanceOf(id, tag) {
    const c = catOf(NG.items[id]);
    let p = TAG[tag].p + Math.min(15, friends() * 3);
    if (active() && c && c === data.hot) p += 20;
    if (active() && c && c === data.cold) p -= 20;
    return U.clamp(p, 5, 100);
  }
  const pendingSum = () => data.pending.reduce((a, p) => a + p.total, 0);
  function resolveConsign(day) {
    let sum = 0;
    data.consign.forEach(function (s, i) {
      if (!s || !NG.items[s.id] || !TAG[s.tag]) return;
      if (rngFor(day, 4200 + i)() * 100 >= chanceOf(s.id, s.tag)) return;
      const total = tagPrice(s.id, s.tag) * s.n;
      data.pending.push({ id: s.id, n: s.n, total: total });
      data.consign[i] = null;
      sum += total;
    });
    return sum;
  }
  function collect() {
    const sum = pendingSum();
    if (sum <= 0) return 0;
    const list = data.pending;
    data.pending = [];
    NG.wallet.add('lumen', sum, 'sell');
    NG.state.stats.sold += sum;
    list.forEach(p => NG.events.emit('sell', { id: p.id, n: p.n, total: p.total, unit: Math.round(p.total / p.n), source: 'consign' }));
    return sum;
  }
  NG.events.on('sell', function (e) {
    if (!e || e.source === 'consign' || !NG.state || NG.state.day < FIRST_DAY) return;
    data.earned += e.total || 0;
    if (!data.unlocked && data.earned >= UNLOCK_AT) {
      data.unlocked = true;
      sfx('fanfare');
      UI.card({ icon: '🧺', title: '내 좌판', sub: '못박 씨가 빈 좌판 하나를 내줬다!', badge: 'NEW' });
      if (UI.panelId() === 'market') UI.refreshPanel();
    }
  });
  // 장터에서 직접 팔기: sell 이벤트는 source:'market' 로 한 번만
  function sellHere(id, n) {
    n = Math.min(n, NG.inv.count(id));
    const unit = NG.economy.priceOf(id, 'sell');
    if (n <= 0 || unit <= 0 || !NG.inv.remove(id, n)) return 0;
    const total = unit * n;
    NG.wallet.add('lumen', total, 'sell');
    NG.state.stats.sold += total;
    NG.events.emit('sell', { id: id, n: n, total: total, unit: unit, source: 'market' });
    return total;
  }

  // ------------------------------------------------------------------ 패널
  const css = document.createElement('style');
  css.textContent = [
    '.mk-hot{display:flex;align-items:center;gap:10px;margin:8px 0 2px;padding:9px 12px;border-radius:12px;background:linear-gradient(90deg,rgba(255,79,163,.3),rgba(255,179,71,.16));border:1.5px solid rgba(255,229,107,.75);box-shadow:0 0 14px rgba(255,79,163,.25)}',
    '.mk-hot .f{font-size:26px;line-height:1}.mk-hot small{display:block;font-size:11.5px;color:var(--yellow);font-weight:700}.mk-hot b{font-size:17px;color:#fff;word-break:keep-all}',
    '.mk-m{font-weight:800;font-size:14.5px;white-space:nowrap;flex:0 0 auto;min-width:66px;text-align:right;color:var(--cream)}.mk-m.up{color:var(--green)}.mk-m.down{color:#ff8a8a}',
    '.mk-m i{font-style:normal;font-size:11px;opacity:.85;margin-left:4px}',
    '.mk-tag{display:inline-block;font-style:normal;font-size:10.5px;font-weight:800;border-radius:6px;padding:1px 6px;margin-left:5px;vertical-align:1px;white-space:nowrap}',
    '.mk-tag.hot{background:var(--pink);color:#fff}.mk-tag.cold{background:rgba(90,160,255,.35);color:#cfe4ff}.mk-tag.sale{background:var(--yellow);color:#3a2a00}.mk-tag.out{background:rgba(255,255,255,.16);color:var(--cream)}',
    '.mk-bar{height:6px;border-radius:3px;background:rgba(255,255,255,.12);margin-top:6px;overflow:hidden}.mk-bar i{display:block;height:100%;border-radius:3px;background:var(--cyan)}',
    '.mk-vend{display:flex;gap:6px;margin:8px 0 6px}.mk-vend .btn{flex:1 1 0;min-width:0;padding:7px 2px;font-size:12.5px;white-space:normal;line-height:1.25;word-break:keep-all}',
    '.mk-say{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:12px;background:rgba(0,0,0,.26);margin:6px 0 4px}',
    '.mk-say canvas{width:54px;height:54px;image-rendering:pixelated;image-rendering:crisp-edges;flex:0 0 auto;border-radius:10px;background:rgba(57,230,208,.1)}',
    '.mk-say b{display:block;color:var(--pink);font-size:13px}.mk-say span{font-size:13.5px;line-height:1.4;word-break:keep-all}',
    '.item-row.mk-low{opacity:.6}.mk-old{text-decoration:line-through;opacity:.7}',
    '.mk-slots{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}',
    '.mk-slot{border:1.5px dashed rgba(57,230,208,.45);border-radius:12px;padding:9px 6px;text-align:center;min-height:132px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;background:rgba(57,230,208,.05)}',
    '.mk-slot.full{border-style:solid;border-color:rgba(255,229,107,.6);background:rgba(255,229,107,.07)}',
    '.mk-slot .i{font-size:26px;line-height:1.1}.mk-slot b{font-size:13px;color:#fff;word-break:keep-all}.mk-slot small{font-size:11.5px;opacity:.88;word-break:keep-all}.mk-slot .btn{margin-top:4px}',
    '.mk-tags{display:flex;flex-direction:column;gap:6px;margin-top:8px}.mk-tags .btn{display:flex;justify-content:space-between;align-items:center;gap:8px;white-space:normal;text-align:left;font-size:14px}',
    '.mk-tags .btn small{font-weight:600;font-size:12px;opacity:.95;white-space:nowrap}',
    '.mk-step{display:flex;align-items:center;gap:12px;justify-content:center;margin:10px 0 2px}.mk-step b{font-size:18px;min-width:52px;text-align:center;color:#fff}'
  ].join('\n');
  document.head.appendChild(css);

  const portraits = {};
  function portrait(v) {
    const hp = NG.hd && NG.hd.on && NG.hd.vendorPortrait && NG.hd.vendorPortrait(v); // 고화질 초상화 (js/art-chars.js)
    if (hp) return hp;
    if (portraits[v]) return portraits[v];
    const cv = G.canvas(18, 18);
    px(cv.g, '#1a2040', 0, 0, 18, 18);
    drawVendor(cv.g, v, 9, 16, 0.6);
    px(cv.g, '#7a6650', 0, 16, 18, 2);
    px(cv.g, '#8f7a62', 0, 16, 18, 1);
    return (portraits[v] = cv.c);
  }
  function sayBox(v, text) {
    const box = el('div', 'mk-say');
    box.appendChild(portrait(v));
    box.appendChild(el('div', '', '<b>' + esc(VEND[v].name) + '</b><span>' + esc(text) + '</span>'));
    return box;
  }
  function head(api) {
    api.extra.innerHTML = '<span class="wal">' + U.lum(NG.state.lumen) + '</span> <span class="wal sp">⚡ ' + U.fmt(NG.state.spark) + '</span>';
  }
  const cmpClass = m => (m > 1 ? ' up' : m < 1 ? ' down' : '');

  // --- 시세판
  function renderBoard(body, api) {
    head(api);
    ensureDay();
    if (!active() || !data.hot) {
      body.appendChild(el('p', 'empty', '시세판은 2일차 아침부터 켜져요.'));
      return;
    }
    const hot = CAT[data.hot];
    body.appendChild(el('div', 'mk-hot', '<span class="f">🔥</span><span><small>오늘의 인기</small><b>' + hot.icon + ' ' + esc(hot.name) + ' 1.5배!</b></span>'));
    body.appendChild(el('div', 'sec', '분류별 시세'));
    liveCats().forEach(function (id) {
      const c = CAT[id],
        m = data.mult[id] != null ? data.mult[id] : 1,
        pv = data.prev[id],
        arrow = pv == null ? '' : m > pv ? '▲' : m < pv ? '▼' : '―';
      body.appendChild(
        el(
          'div',
          'item-row',
          '<span class="ico">' +
            c.icon +
            '</span><span class="it"><b>' +
            esc(c.name) +
            (id === data.hot ? '<i class="mk-tag hot">🔥 오늘의 인기</i>' : id === data.cold ? '<i class="mk-tag cold">💤 한산</i>' : '') +
            '</b><small>' +
            (pv == null ? '어제 시세 없음' : '어제 ' + fmtX(pv)) +
            '</small></span><span class="mk-m' +
            cmpClass(m) +
            '">' +
            fmtX(m) +
            (arrow ? '<i>' + arrow + '</i>' : '') +
            '</span>'
        )
      );
    });
    body.appendChild(el('div', 'sec', '급등 품목'));
    if (!data.surge.length) body.appendChild(el('p', 'note', '도감에 물건이 생기면 급등 품목이 뜨기 시작해요.'));
    data.surge.forEach(function (id) {
      const it = NG.item(id);
      body.appendChild(
        el(
          'div',
          'item-row',
          '<span class="ico">' +
            it.icon +
            '</span><span class="it"><b>' +
            esc(it.name) +
            '</b><small>평소 ' +
            U.lum(NG.economy.basePrice(id, 'sell')) +
            ' → 오늘 ' +
            U.lum(NG.economy.priceOf(id, 'sell')) +
            '</small></span><span class="mk-m up">' +
            fmtX(SURGE_X) +
            '<i>▲</i></span>'
        )
      );
    });
    if (data.forecast && CAT[data.forecast])
      body.appendChild(el('div', 'notice', '📻 내일 예보: ' + esc(U.josa(CAT[data.forecast].name, '이', '가')) + ' 오를 것 같다는 소문'));
    body.appendChild(el('p', 'note', '시세는 매일 아침 6시에 바뀌어요. 딸깍 상점에서 팔아도, 장터에서 팔아도 똑같이 적용돼요. 예보는 가끔 빗나가요.'));
  }

  // --- 좌판
  function renderStalls(body, api) {
    head(api);
    const tabs = el('div', 'mk-vend');
    ['seed', 'mat', 'spark'].forEach(function (v) {
      const b = UI.button(VEND[v].icon + ' ' + VEND[v].stall, 'small' + (view.vendor === v ? '' : ' ghost'), function () {
        if (view.vendor === v) return;
        sfx('ui');
        view.vendor = v;
        view.line = '';
        api.refresh(false);
      });
      tabs.appendChild(b);
    });
    body.appendChild(tabs);
    const v = view.vendor,
      V = VEND[v];
    body.appendChild(sayBox(v, view.line || V.hi[Math.floor(U.hash(NG.state.day, v.length, 41) * V.hi.length)]));
    let sec = null;
    stockOf(v).forEach(function (e) {
      const it = NG.item(e.id),
        left = leftOf(e);
      if (e.sec !== sec) {
        sec = e.sec;
        body.appendChild(el('div', 'sec', esc(sec)));
      }
      let sub = left > 0 ? '남은 수량 ' + left : '오늘은 다 팔렸어요';
      if (e.was) sub += ' · 정가 <span class="mk-old">' + U.lum(e.was) + '</span>';
      if (it.seed) sub += ' · ' + it.seed.days + '일 뒤 수확';
      const row = el(
        'div',
        'item-row' + (left > 0 ? '' : ' mk-low'),
        '<span class="ico">' +
          it.icon +
          '</span><span class="it"><b>' +
          esc(it.name) +
          (e.n > 1 ? ' <i class="dim">×' + e.n + '</i>' : '') +
          (e.was ? '<i class="mk-tag sale">할인</i>' : '') +
          '</b><small>' +
          sub +
          '</small></span><span class="pr' +
          (left > 0 && !NG.wallet.can(e.cur, e.price) ? ' no' : '') +
          '">' +
          priceText(e.cur, e.price) +
          '</span>'
      );
      const bx = el('span', 'acts'),
        b = UI.button(left > 0 ? '사기' : '품절', 'small' + (left > 0 ? '' : ' ghost'), function () {
          buyLine(e);
          api.refresh();
        });
      if (left <= 0) b.disabled = true;
      bx.appendChild(b);
      row.appendChild(bx);
      body.appendChild(row);
    });
    if (v === 'spark') body.appendChild(el('p', 'note', '스파크(⚡)는 의뢰와 골목 일을 도우면 모여요.'));
  }

  // --- 팔기
  function renderSell(body, api) {
    head(api);
    ensureDay();
    const stacks = NG.inv.list(it => !it.nosell && NG.economy.priceOf(it.id, 'sell') > 0);
    if (!stacks.length) {
      body.appendChild(el('p', 'empty', '팔 수 있는 물건이 없어요. 가방을 채워서 다시 와요!'));
      return;
    }
    const prices = {};
    let upTotal = 0;
    stacks.forEach(function (s) {
      const p = NG.economy.priceOf(s.id, 'sell'),
        b = NG.economy.basePrice(s.id, 'sell');
      prices[s.id] = [p, b];
      if (p > b && NG.shop.isLoot(NG.item(s.id))) upTotal += p * s.n;
    });
    const top = el('div', 'row between');
    top.appendChild(el('span', 'note', '오늘 시세로 사 줘요. 값이 오른 것만 골라 팔 수도 있어요.'));
    const all = UI.button('오른 것만 팔기 +' + U.lum(upTotal), upTotal > 0 ? '' : 'ghost', function () {
      let total = 0;
      NG.inv
        .list(it => NG.shop.isLoot(it) && !it.nosell && NG.economy.priceOf(it.id, 'sell') > NG.economy.basePrice(it.id, 'sell'))
        .map(s => [s.id, s.n])
        .forEach(function (p) {
          total += sellHere(p[0], p[1]);
        });
      if (total > 0) {
        sfx('coin');
        UI.toast('오른 것만 팔아서 ' + U.lum(total) + ' 벌었어요!', { icon: '💰' });
        NG.events.emit('shop:sold', { shop: 'market', total: total });
      } else sfx('error');
      api.refresh();
    });
    if (upTotal <= 0) all.disabled = true;
    top.appendChild(all);
    body.appendChild(top);
    stacks
      .slice()
      .sort((a, b) => prices[b.id][0] / prices[b.id][1] - prices[a.id][0] / prices[a.id][1])
      .forEach(function (s) {
        const it = NG.item(s.id),
          p = prices[s.id][0],
          base = prices[s.id][1],
          surge = data.surge.indexOf(s.id) >= 0 && active();
        const row = el(
          'div',
          'item-row' + (p < base ? ' mk-low' : ''),
          '<span class="ico">' +
            it.icon +
            '</span><span class="it"><b>' +
            esc(it.name) +
            ' <i class="dim">×' +
            s.n +
            '</i>' +
            (surge ? '<i class="mk-tag hot">급등</i>' : '') +
            '</b><small>' +
            (p < base ? '평소 ' + U.lum(base) + ' · 오늘은 값이 내렸어요' : p > base ? '평소 <span class="mk-old">' + U.lum(base) + '</span>' : UI.CAT[it.cat] || '평소 값 그대로') +
            '</small></span><span class="pr' +
            (p > base ? ' up' : p < base ? ' down' : '') +
            '">' +
            U.lum(p) +
            (p > base ? ' ▲' : p < base ? ' ▼' : '') +
            '</span>'
        );
        const bx = el('span', 'acts');
        const doSell = function (n) {
          const t = sellHere(s.id, n);
          if (t) {
            sfx('coin');
            if (n > 1) UI.toast('+' + U.lum(t), { icon: '💰' });
            NG.events.emit('shop:sold', { shop: 'market', total: t });
          }
          api.refresh();
        };
        bx.appendChild(
          UI.button('1개', 'small', function () {
            doSell(1);
          })
        );
        if (s.n > 1)
          bx.appendChild(
            UI.button('전부', 'small ghost', function () {
              doSell(s.n);
            })
          );
        row.appendChild(bx);
        body.appendChild(row);
      });
  }

  // --- 내 좌판
  function renderMine(body, api) {
    head(api);
    const cs = view.cs;
    if (!data.unlocked) {
      const got = Math.min(data.earned, UNLOCK_AT);
      body.appendChild(sayBox('mat', '장터 시세로 ' + U.lum(UNLOCK_AT) + '어치를 팔면 빈 좌판 하나를 내주겠다는 말씀!'));
      body.appendChild(
        el('div', 'note', '지금까지 판 금액 <b>' + U.lum(got) + '</b> / ' + U.lum(UNLOCK_AT) + '<div class="mk-bar"><i style="width:' + Math.floor((got / UNLOCK_AT) * 100) + '%"></i></div>')
      );
      body.appendChild(el('p', 'note', '내 좌판에 물건을 올려 두면 밤사이 이웃들이 사 가요. 상점보다 비싸게 팔 수 있지만, 비쌀수록 안 팔릴 수도 있어요.'));
      return;
    }
    if (cs.mode === 'pick') return renderPick(body, api);
    if (cs.mode === 'tag' && cs.id && NG.inv.count(cs.id) > 0) return renderTag(body, api);
    cs.mode = 'slots';
    const sum = pendingSum();
    if (sum > 0) {
      const box = el('div', 'row between');
      box.appendChild(el('span', 'notice', '어젯밤 좌판 수익 ' + U.lum(sum)));
      box.appendChild(
        UI.button('수익 받기', '', function () {
          const got = collect();
          if (got) {
            sfx('coin');
            UI.toast('좌판 수익 +' + U.lum(got), { icon: '🧺' });
          }
          api.refresh();
        })
      );
      body.appendChild(box);
    }
    const grid = el('div', 'mk-slots');
    data.consign.forEach(function (s, i) {
      let cell;
      if (s && NG.items[s.id]) {
        const it = NG.item(s.id);
        cell = el(
          'div',
          'mk-slot full',
          '<span class="i">' +
            it.icon +
            '</span><b>' +
            esc(it.name) +
            ' ×' +
            s.n +
            '</b><small>가격표 ' +
            TAG[s.tag].label +
            ' · ' +
            U.lum(tagPrice(s.id, s.tag) * s.n) +
            '</small><small>팔릴 확률 약 ' +
            chanceOf(s.id, s.tag) +
            '%</small>'
        );
        cell.appendChild(
          UI.button('내리기', 'small ghost', function () {
            if (!NG.inv.canAdd(s.id, s.n)) {
              UI.toast('가방이 가득 찼어요.', { icon: '🎒' });
              sfx('error');
              return;
            }
            data.consign[i] = null;
            NG.inv.add(s.id, s.n, 'return');
            sfx('remove');
            api.refresh();
          })
        );
      } else {
        data.consign[i] = null;
        cell = el('div', 'mk-slot', '<span class="i">🧺</span><small>빈 자리</small>');
        cell.appendChild(
          UI.button('올리기', 'small', function () {
            sfx('ui');
            cs.mode = 'pick';
            cs.slot = i;
            api.nav = 1;
            api.refresh(false);
          })
        );
      }
      grid.appendChild(cell);
    });
    body.appendChild(grid);
    body.appendChild(
      el('p', 'note', '한 자리에 같은 물건을 5개까지 올릴 수 있어요. 결과는 다음 날 아침에 나와요. 안 팔린 물건은 그대로 남아요. (오늘의 인기 분류 +20%, 한산 −20%, 하트 3개 이상인 이웃 한 명당 +3%)')
    );
  }
  function backBtn(api, mode) {
    return UI.button('← 돌아가기', 'small ghost', function () {
      sfx('ui');
      view.cs.mode = mode;
      api.nav = mode === 'pick' ? 1 : 0;
      api.refresh(false);
    });
  }
  function renderPick(body, api) {
    const cs = view.cs;
    const top = el('div', 'row between');
    top.appendChild(el('span', 'note', '좌판에 올릴 물건을 골라요.'));
    top.appendChild(backBtn(api, 'slots'));
    body.appendChild(top);
    const stacks = NG.inv.list(it => NG.shop.isLoot(it) && sellable(it));
    if (!stacks.length) {
      body.appendChild(el('p', 'empty', '올릴 만한 물건이 없어요. 물고기나 작물을 모아 와요!'));
      return;
    }
    stacks.forEach(function (s) {
      const it = NG.item(s.id);
      const row = el(
        'div',
        'item-row',
        '<span class="ico">' + it.icon + '</span><span class="it"><b>' + esc(it.name) + ' <i class="dim">×' + s.n + '</i></b><small>평소 ' + U.lum(NG.economy.basePrice(s.id, 'sell')) + '</small></span>'
      );
      const bx = el('span', 'acts');
      bx.appendChild(
        UI.button('고르기', 'small', function () {
          sfx('ui');
          cs.mode = 'tag';
          cs.id = s.id;
          cs.n = Math.min(5, s.n);
          api.nav = 4; // 기본 선택: '제값'
          api.refresh(false);
        })
      );
      row.appendChild(bx);
      body.appendChild(row);
    });
  }
  function renderTag(body, api) {
    const cs = view.cs,
      it = NG.item(cs.id),
      max = Math.min(5, NG.inv.count(cs.id));
    cs.n = U.clamp(cs.n, 1, max);
    const top = el('div', 'row between');
    top.appendChild(el('span', 'note', '몇 개를, 얼마에 올릴까요?'));
    top.appendChild(backBtn(api, 'pick'));
    body.appendChild(top);
    body.appendChild(
      el('div', 'detail', '<span class="d-ico" style="font-size:34px">' + it.icon + '</span><span class="d-txt"><b>' + esc(it.name) + '</b><br><small class="dim">평소 ' + U.lum(NG.economy.basePrice(cs.id, 'sell')) + ' · 가방에 ' + NG.inv.count(cs.id) + '개</small></span>')
    );
    const step = el('div', 'mk-step');
    const minus = UI.button('−', 'small ghost', function () {
        cs.n = Math.max(1, cs.n - 1);
        api.refresh();
      }),
      plus = UI.button('+', 'small ghost', function () {
        cs.n = Math.min(max, cs.n + 1);
        api.refresh();
      });
    step.appendChild(minus);
    step.appendChild(el('b', '', cs.n + '개'));
    step.appendChild(plus);
    body.appendChild(step);
    const tags = el('div', 'mk-tags');
    TAGS.forEach(function (tg) {
      const b = UI.button(
        '<span>' + tg.label + ' · ' + U.lum(tagPrice(cs.id, tg.id) * cs.n) + '</span><small>팔릴 확률 약 ' + chanceOf(cs.id, tg.id) + '%</small>',
        tg.id === 'mid' ? '' : 'ghost',
        function () {
          if (data.consign[cs.slot] || !NG.inv.remove(cs.id, cs.n)) {
            sfx('error');
            cs.mode = 'slots';
            api.refresh(false);
            return;
          }
          data.consign[cs.slot] = { id: cs.id, n: cs.n, tag: tg.id };
          sfx('place');
          UI.toast('좌판에 올렸어요. 결과는 내일 아침에!', { icon: '🧺' });
          cs.mode = 'slots';
          api.nav = 0;
          api.refresh(false);
        }
      );
      tags.appendChild(b);
    });
    body.appendChild(tags);
  }

  function openMarket(tab, only) {
    ensureDay();
    view.cs.mode = 'slots';
    view.line = '';
    const all = [
      { id: 'board', label: '시세판', render: renderBoard },
      { id: 'stalls', label: '좌판', render: renderStalls },
      { id: 'sell', label: '팔기', render: renderSell },
      { id: 'mine', label: '내 좌판' + (pendingSum() > 0 ? ' 💰' : ''), render: renderMine }
    ];
    if (only) {
      const t = all.filter(x => x.id === only)[0];
      return UI.openPanel({ id: 'market', title: only === 'board' ? '전광판 · 오늘의 시세' : '내 좌판', icon: only === 'board' ? '📺' : '🧺', cls: 'wide', render: t.render });
    }
    return UI.openPanel({ id: 'market', title: '반짝 장터', icon: '🏮', cls: 'wide', tabs: all, tab: tab || 'board' });
  }
  const closedLine = () => (NG.state.day < FIRST_DAY ? '천막이 접혀 있어. 장터는 내일 아침 10시에 연대.' : '천막이 접혀 있어. 장터는 아침 10시에 열어. (밤 10시까지)');
  function enter(tab) {
    if (!isOpen()) {
      UI.say(null, [closedLine()]);
      return;
    }
    ensureDay();
    if (!data.seen) {
      data.seen = true;
      UI.say({ name: '못박 씨', pitch: VEND.mat.pitch }, ['어서 오라는 말씀! 여기가 반짝 장터라는 말씀.', '값은 매일 아침 오르락내리락한다는 말씀. 시세판부터 보고 가라는 말씀!']).then(function () {
        openMarket(tab);
      });
      return;
    }
    openMarket(tab);
  }
  function useStall(v) {
    if (v === 'mine') {
      if (!data.unlocked) {
        UI.say(null, ['비어 있는 좌판이다. 쪽지가 붙어 있다.', '"장터 시세로 ' + U.lum(UNLOCK_AT) + '어치를 팔면 내준다는 말씀! — 못박" (지금 ' + U.lum(Math.min(data.earned, UNLOCK_AT)) + ')']);
        return;
      }
      openMarket('mine', 'mine');
      return;
    }
    if (!isOpen()) {
      UI.say(null, [NG.state.day < FIRST_DAY ? '좌판에 방수포가 덮여 있어. 장터는 내일 아침 10시에 연대.' : '좌판에 방수포가 덮여 있어. 장터는 아침 10시부터 밤 10시까지야.']);
      return;
    }
    view.vendor = v;
    enter('stalls');
  }

  // ------------------------------------------------------------------ 터치 유령 클릭 막기
  // 행동 버튼(pointerdown)으로 패널이 열리면, 손을 뗄 때 생기는 click 이 방금 열린 패널의 바깥(닫힘)이나 버튼에 떨어진다.
  // pointerdown 처리 중에 열린 패널에 한해, 바로 뒤따르는 click 한 번만 삼킨다.
  let downTick = false,
    ghostUntil = 0;
  window.addEventListener(
    'pointerdown',
    function () {
      downTick = true;
      setTimeout(function () {
        downTick = false;
      }, 0);
    },
    true
  );
  window.addEventListener(
    'click',
    function (e) {
      downTick = false;
      if (performance.now() >= ghostUntil) return;
      ghostUntil = 0;
      const layer = document.getElementById('panel-layer');
      if (layer && layer.contains(e.target)) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true
  );
  NG.events.on('panel:open', function () {
    if (downTick) ghostUntil = performance.now() + 700;
  });

  // ------------------------------------------------------------------ 랜드마크 불빛
  function syncFlags() {
    if (!NG.state) return;
    NG.flags.set('lm_billboard', NG.state.day >= FIRST_DAY);
    NG.flags.set('lm_market', isOpen());
  }
  // 예전 저장에서 좌판 자리에 놓여 있던 장식은 가방으로 돌려줌
  function refundBlocked() {
    try {
      const d = NG.save.peek(),
        dz = d && d.zones && d.zones.district,
        z = NG.zones.get('district');
      if (!dz || !dz.dyn || !z) return;
      const mine = {};
      STALLS.forEach(function (s) {
        const o = W.raw(z, s.tx, s.ty);
        if (o && o.k === 'mkstall') mine[s.ty * z.w + s.tx] = mine[s.ty * z.w + s.tx + 1] = 1;
      });
      dz.dyn.forEach(function (e) {
        if (mine[e[0]] && e[1] && e[1].k === 'piece' && NG.items[e[1].id] && NG.inv.add(e[1].id, 1, 'return'))
          UI.toast('장터 좌판 자리에 있던 ' + NG.item(e[1].id).name + '은(는) 가방으로 돌아왔어요.', { icon: '📦' });
      });
    } catch (err) {
      /* 저장을 못 읽어도 게임은 계속 */
    }
  }
  NG.events.on('game:load', refundBlocked);
  NG.events.on('game:start', function () {
    liveC = null;
    ensureDay();
    syncFlags();
  });

  // ------------------------------------------------------------------ 피처 등록
  NG.features.register({
    id: 'market',
    reset() {
      data = fresh();
      view.vendor = 'seed';
      view.line = '';
      view.cs = { mode: 'slots', slot: 0, id: null, n: 1 };
      liveC = null;
      flagT = 0;
    },
    load(saved) {
      if (!saved || typeof saved !== 'object') return;
      data = Object.assign(fresh(), saved);
      ['mult', 'prev', 'sold'].forEach(function (k) {
        if (!data[k] || typeof data[k] !== 'object') data[k] = {};
      });
      ['surge', 'hotHistory', 'pending'].forEach(function (k) {
        if (!Array.isArray(data[k])) data[k] = [];
      });
      const cs = Array.isArray(data.consign) ? data.consign : [];
      data.consign = [0, 1, 2, 3].map(i => (cs[i] && NG.items[cs[i].id] && TAG[cs[i].tag] ? cs[i] : null));
      data.surge = data.surge.filter(id => !!NG.items[id]);
      data.pending = data.pending.filter(p => p && p.total > 0);
    },
    save() {
      return data;
    },
    newDay(day) {
      const sum = resolveConsign(day);
      liveC = null;
      if (day >= FIRST_DAY) {
        roll(day);
        if (day === FIRST_DAY) UI.toast('반짝 장터가 문을 열었대요! (아침 10시 ~ 밤 10시)', { icon: '🏮', ms: 3600 });
        if (data.hot) UI.toast('오늘의 인기: ' + CAT[data.hot].name + ' 1.5배!', { icon: '🔥', ms: 3200 });
      }
      if (sum > 0) UI.toast('밤사이 내 좌판에서 물건이 팔렸어요! (+' + U.lum(sum) + ', 내 좌판에서 받기)', { icon: '🧺', ms: 3800 });
      syncFlags();
    },
    update(dt) {
      flagT -= dt;
      if (flagT <= 0) {
        flagT = 0.5;
        syncFlags();
      }
    },
    onAction(t) {
      if (t.type !== 'landmark') return false;
      if (t.id === 'market') {
        enter('board');
        return true;
      }
      if (t.id === 'billboard') {
        if (!NG.state || NG.state.day < FIRST_DAY) return false;
        ensureDay();
        openMarket('board', 'board');
        return true;
      }
      return false;
    }
  });

  // 다른 기능/테스트에서 읽을 수 있는 창구
  NG.market = {
    get data() {
      return data;
    },
    isOpen: isOpen,
    multOf: id => (active() ? multOf(id, NG.items[id]) : 1),
    catOf: id => catOf(NG.items[id]),
    cats: CATS,
    stockOf: stockOf,
    open: openMarket,
    chanceOf: chanceOf
  };
})();
