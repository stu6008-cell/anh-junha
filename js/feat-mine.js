// 반짝골 일기 — feat-mine.js : 고철굴 (3개 층, 광맥 캐기, 드릴 3단계, 두더 반장의 작업대, 매일 아침 다시 차오르는 광맥)
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    G = NG.gfx,
    W = NG.world,
    Z = NG.zones,
    UI = NG.ui,
    T = NG.T,
    px = G.px;
  const sfx = n => NG.audio.sfx(n);
  const tone = (f, d, ty, v, w, s) => {
    if (NG.audio.ready && !NG.audio.muted) NG.audio.tone(f, d, ty, v, w, s);
  };

  // ================================================================== 데이터
  // 광석·보석: hp = 광맥 내구도, c = 빛깔, gem = 결정 모양
  const ORES = {
    ore_rust: { name: '녹철 광석', icon: '🪨', sell: 15, hp: 3, c: '#c2542e', hint: '고철굴 1층', desc: '붉게 녹슨 철 덩어리. 흔하지만 타일로 깎으면 쓸모가 많다.' },
    ore_copper: { name: '구리 광석', icon: '🟠', sell: 30, hp: 4, c: '#ffa04d', hint: '고철굴 1·2층', desc: '주황빛이 도는 구리 덩이. 드릴 날을 벼리는 데 쓴다.' },
    gem_quartz: { name: '석영 조각', icon: '🔹', sell: 60, hp: 5, c: '#bfe8ff', gem: 1, hint: '고철굴 1층', desc: '맑게 비치는 조각. 불빛을 받으면 은은하게 반짝인다.' },
    ore_titan: { name: '티타늄 덩이', icon: '⚪', sell: 55, hp: 6, c: '#e6ecf7', hint: '고철굴 2·3층', desc: '가볍고 단단한 은빛 덩이. 깊은 굴에 들어갈 드릴은 이걸로 만든다.' },
    gem_cobalt: { name: '코발트 결정', icon: '🔷', sell: 90, hp: 8, c: '#4f8bff', gem: 1, hint: '고철굴 2층', desc: '냉각수처럼 새파란 결정. 만지면 살짝 차갑다.' },
    gem_violet: { name: '형광 자수정', icon: '🟣', sell: 150, hp: 10, c: '#c07bff', gem: 1, hint: '고철굴 2·3층', desc: '어둠 속에서 혼자 보랏빛으로 빛나는 수정.' },
    gem_ruby: { name: '네온 루비', icon: '🔴', sell: 180, hp: 12, c: '#ff3d68', gem: 1, hint: '고철굴 3층', desc: '불 켜진 간판처럼 새빨간 보석. 심층에서만 나온다.' },
    gem_emerald: { name: '플라스마 에메랄드', icon: '🟢', sell: 240, hp: 14, c: '#45ffab', gem: 1, hint: '고철굴 3층', desc: '안쪽에서 초록 불꽃이 일렁이는 보석.' },
    gem_diamond: { name: '별빛 다이아', icon: '💠', sell: 700, hp: 18, c: '#eafcff', gem: 1, hint: '고철굴 3층의 구석진 틈 · 운 좋은 날에만', desc: '밤하늘 한 조각을 가둔 듯한 보석. 운 좋은 날, 구석진 틈에만 열린다.' }
  };
  const ORE_IDS = Object.keys(ORES);

  const TIERS = [
    { name: '맨손', power: 0, desc: '아직 드릴이 없다.', info: '두더 반장에게 말을 걸어 보세요' },
    { id: 'k_drill1', name: '고물 손드릴', power: 1, desc: '두더 반장이 쥐여 준 낡은 손드릴. 덜덜거리지만 1층 광맥쯤은 문제없다.', info: '파워 1 · 1층에서 쓸 수 있어요' },
    { id: 'k_drill2', name: '구리날 드릴', power: 2, lumen: 1200, mats: [['ore_copper', 8]], desc: '구리 날을 새로 물린 드릴. 2층 승강기를 탈 수 있다.', info: '파워 2 · 2층까지 내려갈 수 있어요' },
    { id: 'k_drill3', name: '코어 드릴', power: 3, lumen: 3500, mats: [['ore_titan', 8], ['gem_violet', 2]], desc: '티타늄 날에 자수정 심을 박은 명품. 헤드램프도 더 밝아진다.', info: '파워 3 · 3층까지 · 20% 확률로 광석 하나 더 · 더 밝은 램프' }
  ];
  const RECIPES = [
    { id: 'fl_ore', n: 10, mats: [['ore_rust', 6]], lumen: 100, unit: '장' },
    { id: 'li_crystal', n: 1, mats: [['gem_quartz', 4]], lumen: 150 },
    { id: 'ne_tube', n: 1, mats: [['gem_cobalt', 3]], lumen: 300 }
  ];

  const FM = { name: '두더 반장', pitch: 210, color: 'amber' };
  const FM_CHAT = [
    '광맥은 하룻밤 자고 나면 다시 차오르슈. 오늘 다 캤으면 내일 또 오슈.',
    '"쨍!" 소리가 나면 급소를 맞힌 거유. 그럴 땐 두 배로 깎이슈.',
    '1층 녹철은 흔하지만, 바닥 타일로 깎으면 제법 근사하슈.',
    '나는 눈이 어두워서 헤드램프 없인 한 발짝도 못 가슈. 대신 코는 기가 막히슈.',
    '2층 냉각수 웅덩이엔 손 넣지 마슈. 시리다 못해 찌릿찌릿하슈.',
    '3층 깊은 데서는 가끔 두근거리는 소리가 나슈. 뭔가 잠들어 있는 거유.',
    '별빛 다이아는 구석진 틈에만 열리슈. 운 좋은 날에만 보이는 거유.',
    '캔 광석은 딸깍 상점에 팔아도 되고, 여기 작업대에서 옥상 자재로 깎아도 되슈.',
    '너트 그 친구는 광석이라면 사족을 못 쓰슈. 선물하면 좋아할 거유.'
  ];
  // 주민들이 고철굴 이야기를 꺼내는 대사 (한 번 다녀온 뒤부터)
  const RES_LINES = {
    bori: '고철굴은 냄새가 깊다멍! 킁킁… 저 아래에 반짝이는 게 잔뜩 묻혀 있다멍!',
    miyu: '고철굴 아래쪽은 신호가 안 잡힌다냥… 오프라인이라니, 조금 무섭고 조금 설렌다냥.',
    halmae: '고철굴에 다닌다고 들었구먼. 땅속은 어둡고 깊으니 욕심내지 말고 쉬엄쉬엄 캐게나.',
    jijik: "고철굴은 소리가 엄청 울려. '아—' 하면 '아— 아— 아—' 하고 돌아와. 과, 관객이 생긴 것 같아. 삐빅.",
    nut: '고철굴이라니, 이름부터 마음에 든다구! 깊이 들어갈수록 값진 게 나온다구. 캐 오면 감정은 공짜라구.'
  };
  // 도감에 실린 광석은 주민 부탁 목록에도 오른다
  const REQ = { nut: [['ore_rust', 2, 3], ['ore_copper', 1, 2], ['ore_titan', 1, 2]], halmae: [['gem_quartz', 1, 1]], miyu: [['gem_cobalt', 1, 1]] };

  // 층 정보. rects = 파낸 바닥(포함 좌표), avoid = 광맥이 생기지 않는 자리(둘레 1칸 포함)
  const LEVELS = [
    {
      n: 1, id: 'mine1', name: '고철굴 1층', sub: '1층 · 녹슨 갱도', need: 0,
      floor: '#3b2f2a', wall: '#1f1814', dark: '#0a0605', rockC: '#6e5d52', nodes: 8,
      rects: [[10, 11, 13, 14], [11, 6, 12, 10], [3, 2, 9, 7], [14, 2, 21, 7], [9, 4, 14, 5], [2, 10, 8, 13], [8, 12, 10, 12]],
      avoidRects: [[10, 11, 13, 14]], avoid: [[20, 3], [19, 3], [17, 5]],
      spawns: { default: { tx: 11, ty: 13, dir: 3 }, in: { tx: 11, ty: 13, dir: 3 }, lift: { tx: 19, ty: 3, dir: 1 } },
      weights: [['ore_rust', 55], ['ore_copper', 30], ['gem_quartz', 15]],
      lamps: [[6, 1], [17, 1], [5, 9], [10, 10]], lampC: '#ffb86b'
    },
    {
      n: 2, id: 'mine2', name: '고철굴 2층', sub: '2층 · 냉각수 동굴', need: 2,
      floor: '#26313f', wall: '#141b26', dark: '#03070d', rockC: '#5d6a7e', nodes: 8,
      rects: [[2, 2, 8, 6], [12, 2, 21, 8], [8, 4, 12, 5], [4, 10, 12, 13], [6, 6, 7, 10], [15, 10, 21, 13], [12, 11, 15, 12]],
      pool: [15, 4, 18, 6], avoidRects: [], avoid: [[3, 3], [4, 3], [20, 12], [19, 12]],
      spawns: { default: { tx: 4, ty: 3, dir: 2 }, lift: { tx: 4, ty: 3, dir: 2 }, down: { tx: 19, ty: 12, dir: 1 } },
      weights: [['ore_copper', 20], ['ore_titan', 40], ['gem_cobalt', 28], ['gem_violet', 12]],
      lamps: [[5, 1], [10, 9], [18, 9]], lampC: '#9fe8ff'
    },
    {
      n: 3, id: 'mine3', name: '고철굴 3층', sub: '3층 · 코어 심층', need: 3,
      floor: '#2a2140', wall: '#150f24', dark: '#07030f', rockC: '#5f5282', nodes: 6,
      rects: [[3, 3, 20, 12], [1, 6, 2, 8], [10, 1, 11, 2]],
      avoidRects: [[1, 6, 2, 8], [10, 1, 11, 2]], avoid: [[20, 12], [19, 12]],
      alcove: [[1, 7], [10, 1], [11, 1], [1, 6], [1, 8]],
      spawns: { default: { tx: 19, ty: 12, dir: 1 }, lift: { tx: 19, ty: 12, dir: 1 } },
      weights: [['ore_titan', 20], ['gem_violet', 25], ['gem_ruby', 30], ['gem_emerald', 25]],
      lamps: [], lampC: '#b48cff'
    }
  ];
  const LV = {};
  LEVELS.forEach(L => {
    LV[L.id] = L;
    L.floorT = 'MN' + L.n + '_FLOOR';
    L.rockT = 'MN' + L.n + '_ROCK';
    L.faceT = 'MN' + L.n + '_FACE';
  });

  // ================================================================== 저장되는 상태
  function fresh() {
    return { tier: 0, metForeman: false, broken: { mine1: [], mine2: [], mine3: [] }, dmg: { mine1: {}, mine2: {}, mine3: {} }, day: 0, l3Count: 0, relicFound: false, total: 0, visited: false, told: false, dexPaid: false };
  }
  let data = fresh();
  let swing = null; // 휘두르는 중인 한 방 { o, zone, tx, ty, t }
  let lastHit = null; // 내구도 막대를 보여 줄 광맥
  let benchLine = ''; // 작업대 패널 위쪽에 띄울 반장의 한마디
  let dripT = 3;
  let linesAdded = false;
  const parts = []; // 불꽃 알갱이
  const planCache = {};

  function dayCheck() {
    const d = NG.state ? NG.state.day : 0;
    if (data.day !== d) {
      data.day = d;
      data.broken = { mine1: [], mine2: [], mine3: [] };
      data.dmg = { mine1: {}, mine2: {}, mine3: {} };
    }
  }
  function setTier(n) {
    data.tier = n;
    const s = NG.state;
    TIERS.forEach((t, i) => {
      if (t.id && i !== n) delete s.keys[t.id];
    });
    if (TIERS[n].id) NG.inv.add(TIERS[n].id, 1, 'mine');
    NG.flags.set('drill', n);
  }
  // 다음 강화에 드는 재료는 상점의 "몽땅 팔기"에서 빠진다 (하나씩은 팔 수 있음)
  function reserved() {
    const nx = TIERS[data.tier + 1];
    return data.tier >= 1 && nx && nx.mats ? nx.mats.map(m => m[0]) : [];
  }

  // ================================================================== 아이템 / 도감
  UI.CAT.ore = '광물';
  NG.dex.addCategory({ id: 'ore', name: '광물', icon: '💎' });
  NG.addItems(
    ORE_IDS.map(function (id) {
      const o = ORES[id],
        it = { id: id, name: o.name, icon: o.icon, cat: 'ore', sell: o.sell, dex: 'ore', desc: o.desc, hint: o.hint, color: o.c };
      Object.defineProperty(it, 'loot', { enumerable: true, get: () => reserved().indexOf(id) < 0 });
      return it;
    })
  );
  NG.addItems([
    { id: 'relic_core', name: '잠든 코어', icon: '🔮', cat: 'ore', sell: 2000, dex: 'ore', color: '#b48cff', score: 40, hint: '고철굴 깊은 곳의 바위 속 · 아주 드물게', desc: '바위 속에서 잠자던 오래된 기계 심장. 가만히 두근거린다. 팔아도 되고, 옥상에 놓으면 은은하게 빛난다.', place: { type: 'neon', solid: true, art: 'reliccore', glow: { c: 'violet', r: 40 } } },
    { id: 'k_drill1', name: TIERS[1].name, icon: '⛏️', cat: 'key', sell: 0, key: true, desc: TIERS[1].desc },
    { id: 'k_drill2', name: TIERS[2].name, icon: '⛏️', cat: 'key', sell: 0, key: true, desc: TIERS[2].desc },
    { id: 'k_drill3', name: TIERS[3].name, icon: '⛏️', cat: 'key', sell: 0, key: true, desc: TIERS[3].desc },
    { id: 'fl_ore', name: '광석 타일 바닥', icon: '🔘', cat: 'build', sell: 8, buy: 20, score: 1, desc: '녹철을 납작하게 깎아 맞춘 바닥 타일. 붉은 점이 콕콕 박혀 있다.', place: { lot: true, type: 'floor', art: 'orefloor' } },
    { id: 'li_crystal', name: '수정 램프', icon: '💡', cat: 'decor', sell: 180, buy: 400, score: 20, desc: '석영 조각을 세워 만든 램프. 맑고 서늘한 빛이 난다.', place: { type: 'neon', solid: true, art: 'crystallamp', glow: { c: '#bfe8ff', r: 34 } } },
    { id: 'ne_tube', name: '코발트 네온 관', icon: '🔵', cat: 'build', sell: 270, buy: 580, score: 25, desc: '코발트 결정을 갈아 넣은 파란 네온 관. 밤 옥상이 시원해 보인다.', place: { lot: true, type: 'neon', solid: true, art: 'cobalttube', glow: { c: '#4f8bff', r: 32 } } }
  ]);
  if (NG.data.residents.nut && NG.data.residents.nut.likeCats.indexOf('ore') < 0) NG.data.residents.nut.likeCats.push('ore');

  function syncReqPools() {
    Object.keys(REQ).forEach(function (rid) {
      const r = NG.data.residents[rid];
      if (!r || !r.reqPool) return;
      r.reqPool = r.reqPool.filter(p => !p._mine);
      REQ[rid].forEach(function (p) {
        if (!NG.dex.has(p[0])) return;
        const e = p.slice();
        e._mine = 1;
        r.reqPool.push(e);
      });
    });
  }
  function addResidentLines() {
    if (linesAdded || !data.visited) return;
    linesAdded = true;
    Object.keys(RES_LINES).forEach(id => NG.addLines(id, 'chat', [RES_LINES[id]]));
  }

  // ================================================================== 소리
  NG.audio.addSfx('mlift', function () {
    NG.audio.tone(70, 0.55, 'sawtooth', 0.04, 0, 130);
    NG.audio.tone(140, 0.5, 'triangle', 0.03, 0.05, 260);
    NG.audio.noise(0.4, 0.03, 0, 300, 0.7);
  });
  NG.audio.addSfx('mbreak', function () {
    NG.audio.noise(0.2, 0.13, 0, 650, 0.8);
    NG.audio.tone(190, 0.14, 'square', 0.05, 0, 80);
    NG.audio.tone(990, 0.18, 'triangle', 0.045, 0.06, 1480);
  });
  NG.audio.addSfx('mcrit', function () {
    NG.audio.tone(1568, 0.12, 'triangle', 0.07);
    NG.audio.tone(2093, 0.22, 'sine', 0.05, 0.05);
  });
  NG.audio.addSfx('mcraft', function () {
    NG.audio.tone(330, 0.06, 'square', 0.05);
    NG.audio.tone(330, 0.06, 'square', 0.05, 0.11);
    NG.audio.tone(660, 0.16, 'triangle', 0.06, 0.24);
  });

  // ================================================================== 타일
  function speck(g, rnd, cols, n) {
    for (let i = 0; i < n; i++) px(g, cols[Math.floor(rnd() * cols.length)], Math.floor(rnd() * 16), Math.floor(rnd() * 16), 1, 1);
  }
  LEVELS.forEach(function (L) {
    const fl = L.floor,
      wl = L.wall,
      face = G.mix(wl, fl, 0.7),
      faceL = G.mix(fl, '#ffffff', 0.16),
      faceD = G.mix(wl, fl, 0.25),
      top = G.shade(wl, 0.7);
    L.rim = G.mix(wl, '#ffffff', 0.2);
    L.rim2 = G.mix(wl, fl, 0.5);
    NG.tiles.add(L.floorT, {
      walk: true,
      draw(g, v, f, rnd) {
        px(g, fl, 0, 0, 16, 16);
        speck(g, rnd, [G.shade(fl, 0.84), G.shade(fl, 0.84), G.shade(fl, 1.16)], 9);
        if (v === 3) {
          px(g, G.shade(fl, 1.38), 4, 9, 3, 2);
          px(g, G.shade(fl, 0.68), 4, 11, 3, 1);
          px(g, G.shade(fl, 1.3), 10, 5, 2, 1);
          px(g, G.shade(fl, 0.68), 10, 6, 2, 1);
        }
        if (v === 2) {
          px(g, G.shade(fl, 0.7), 3, 6, 4, 1);
          px(g, G.shade(fl, 0.7), 7, 7, 3, 1);
          px(g, G.shade(fl, 0.7), 9, 8, 1, 2);
        }
        if (L.n === 1) {
          speck(g, rnd, ['#7a4426'], 2);
          if (v === 1) px(g, '#b5653a', 11, 11, 2, 1);
        } else if (L.n === 2) {
          if (v === 1) {
            px(g, '#3d5068', 5, 4, 5, 1);
            px(g, '#8fb8d0', 6, 4, 1, 1);
          }
          if (v === 3) px(g, '#b8dcee', 5, 9, 1, 1);
        } else {
          if (v === 1) px(g, '#5a3890', 8, 10, 2, 1);
          if (v === 3) px(g, '#c05a9a', 11, 5, 1, 1);
        }
      }
    });
    NG.tiles.add(L.rockT, {
      walk: false,
      draw(g, v, f, rnd) {
        px(g, top, 0, 0, 16, 16);
        for (let i = 0; i < 3; i++) px(g, G.shade(wl, 0.92), Math.floor(rnd() * 11), Math.floor(rnd() * 13), 3 + Math.floor(rnd() * 3), 2 + Math.floor(rnd() * 2));
        for (let i = 0; i < 2; i++) px(g, G.shade(wl, 0.5), Math.floor(rnd() * 11), Math.floor(rnd() * 13), 3 + Math.floor(rnd() * 3), 2);
        if (L.n === 3 && v === 3) {
          px(g, '#4a2a78', 5, 6, 3, 1);
          px(g, '#4a2a78', 8, 7, 2, 1);
        }
      }
    });
    NG.tiles.add(L.faceT, {
      walk: false,
      draw(g, v, f, rnd) {
        px(g, top, 0, 0, 16, 16);
        px(g, G.shade(wl, 0.92), 2 + v * 3, 1, 4, 2);
        px(g, face, 0, 5, 16, 11);
        px(g, faceL, 0, 5, 16, 1);
        px(g, faceD, 0, 14, 16, 2);
        for (let i = 0; i < 3; i++) px(g, faceD, Math.floor(rnd() * 12), 7 + Math.floor(rnd() * 6), 2 + Math.floor(rnd() * 3), 1);
        for (let i = 0; i < 2; i++) px(g, G.mix(face, '#ffffff', 0.12), Math.floor(rnd() * 13), 7 + Math.floor(rnd() * 5), 2, 1);
        if (v === 3) px(g, faceD, 5 + Math.floor(rnd() * 5), 6, 1, 8);
        if (L.n === 1) {
          if (v === 1) px(g, '#8a4a2a', 4 + Math.floor(rnd() * 8), 6, 1, 4);
          if (v === 2) px(g, '#b5653a', 3 + Math.floor(rnd() * 9), 9, 2, 1);
        } else if (L.n === 2) {
          if (v !== 1) {
            px(g, '#a8dcee', 3 + Math.floor(rnd() * 4), 13, 1, 3);
            px(g, '#d8f4ff', 10 + Math.floor(rnd() * 4), 14, 1, 2);
          }
        } else if (v === 2) {
          const x = 3 + Math.floor(rnd() * 8);
          px(g, '#b46bff', x, 7, 1, 2);
          px(g, '#b46bff', x + 1, 9, 1, 2);
          px(g, '#ff4fa3', x + 2, 11, 1, 1);
        }
      }
    });
  });
  NG.tiles.add('MN_POOL', {
    walk: false,
    anim: true,
    draw(g, v, f) {
      px(g, '#0f7f94', 0, 0, 16, 16);
      px(g, '#0c6a80', 2 + v * 2, 10, 5, 2);
      for (let i = 0; i < 3; i++) {
        const x = (Math.floor(U.hash(v, i, 31) * 11) + f * 3) % 12,
          y = 2 + i * 5 + Math.floor(U.hash(v, i, 32) * 2);
        px(g, '#39e6d0', x, y, 4, 1);
        px(g, '#c8fff5', x + 1 + f, y, 1, 1);
      }
      if ((v + f) % 2) px(g, '#eaffff', 12, 4, 1, 1);
    }
  });

  // ================================================================== 구역 덧그림 (가장자리 그림자, 레일, 벽등, 배관, 광맥 무늬)
  function buildOverlay(L, z) {
    const cv = G.canvas(z.w * T, z.h * T),
      g = cv.g,
      POOL = NG.tiles.ids.MN_POOL;
    const walk = (x, y) => W.inb(z, x, y) && NG.tiles.defs[z.tiles[y * z.w + x]].walk;
    const pool = (x, y) => W.inb(z, x, y) && z.tiles[y * z.w + x] === POOL;
    const sh = (a, x, y, w, h) => {
      g.fillStyle = 'rgba(0,0,0,' + a + ')';
      g.fillRect(x, y, w, h);
    };
    for (let y = 0; y < z.h; y++)
      for (let x = 0; x < z.w; x++) {
        const X = x * T,
          Y = y * T;
        if (walk(x, y)) {
          if (!walk(x, y - 1) && !pool(x, y - 1)) {
            sh(0.4, X, Y, 16, 2);
            sh(0.2, X, Y + 2, 16, 2);
          }
          if (!walk(x - 1, y) && !pool(x - 1, y)) sh(0.24, X, Y, 2, 16);
          if (!walk(x + 1, y) && !pool(x + 1, y)) sh(0.15, X + 15, Y, 1, 16);
          if (pool(x, y - 1) || pool(x, y + 1) || pool(x - 1, y) || pool(x + 1, y)) {
            // 웅덩이 둘레의 서리
            for (let i = 0; i < 4; i++) px(g, U.hash(x, y, i) < 0.5 ? '#6f9ab4' : '#b8dcee', X + Math.floor(U.hash(x, y, i + 10) * 15), Y + Math.floor(U.hash(x, y, i + 20) * 15), U.hash(x, y, i + 30) < 0.3 ? 2 : 1, 1);
          }
        } else if (pool(x, y)) {
          if (!pool(x, y - 1)) {
            px(g, '#0a3f52', X, Y, 16, 2);
            px(g, '#8ffff0', X, Y + 2, 16, 1);
          }
          if (!pool(x, y + 1)) {
            px(g, '#8ffff0', X, Y + 14, 16, 1);
            px(g, '#3a4a5c', X, Y + 15, 16, 1);
          }
          if (!pool(x - 1, y)) {
            px(g, '#0a3f52', X, Y, 1, 16);
            px(g, '#8ffff0', X + 1, Y + 2, 1, 13);
          }
          if (!pool(x + 1, y)) {
            px(g, '#0a3f52', X + 15, Y, 1, 16);
            px(g, '#8ffff0', X + 14, Y + 2, 1, 13);
          }
        } else {
          if (walk(x, y - 1)) {
            px(g, L.rim, X, Y, 16, 1);
            px(g, L.rim2, X, Y + 1, 16, 1);
          }
          if (walk(x - 1, y)) px(g, L.rim2, X, Y, 1, 16);
          if (walk(x + 1, y)) px(g, L.rim2, X + 15, Y, 1, 16);
          // 3층: 벽 속을 흐르는 빛줄기
          if (L.n === 3 && (walk(x, y + 1) || walk(x - 1, y) || walk(x + 1, y) || walk(x, y - 1)) && U.hash(x, y, 71) < 0.34) {
            let vx = X + 3 + Math.floor(U.hash(x, y, 72) * 8),
              vy = Y + 2;
            for (let i = 0; i < 6; i++) {
              px(g, i % 3 === 2 ? '#ff4fa3' : '#9a5cf0', vx, vy, 1, 2);
              vy += 2;
              vx += U.hash(x, y, 80 + i) < 0.5 ? -1 : 1;
            }
          }
        }
      }
    // 벽등 (윗벽 앞면에 걸림)
    L.lamps.forEach(function (p) {
      const X = p[0] * T,
        Y = p[1] * T;
      px(g, '#3a3f58', X + 7, Y + 3, 2, 3);
      px(g, '#5a5f78', X + 5, Y + 5, 6, 1);
      px(g, L.lampC, X + 5, Y + 6, 6, 5);
      px(g, '#ffffff', X + 7, Y + 7, 2, 3);
      px(g, G.shade(L.lampC, 0.6), X + 5, Y + 11, 6, 1);
      px(g, '#3a3f58', X + 6, Y + 12, 4, 1);
    });
    if (L.n === 1) {
      // 광차 레일 (y=5 줄)
      for (let x = 4; x <= 19; x++) {
        const X = x * T,
          Y = 5 * T;
        for (let i = 1; i < 16; i += 5) {
          px(g, '#4a3626', X + i, Y + 3, 2, 10);
          px(g, '#5f4732', X + i, Y + 3, 1, 10);
        }
        px(g, '#7c8198', X, Y + 5, 16, 1);
        px(g, '#4a4f66', X, Y + 6, 16, 1);
        px(g, '#7c8198', X, Y + 10, 16, 1);
        px(g, '#4a4f66', X, Y + 11, 16, 1);
      }
      px(g, '#b5653a', 4 * T - 2, 5 * T + 3, 2, 10);
      px(g, '#b5653a', 20 * T, 5 * T + 3, 2, 10);
      // 갱도 버팀목
      [[10, 6], [13, 6], [10, 9], [13, 9]].forEach(function (p) {
        const X = p[0] * T + (p[0] === 10 ? 12 : 0),
          Y = p[1] * T;
        px(g, '#6a4f34', X, Y, 4, 16);
        px(g, '#8a6a48', X, Y, 1, 16);
        px(g, '#3f2c1e', X + 3, Y, 1, 16);
        px(g, '#8a8fa8', X + 1, Y + 3, 2, 1);
        px(g, '#8a8fa8', X + 1, Y + 12, 2, 1);
      });
    } else if (L.n === 2) {
      // 윗벽을 따라가는 냉각 배관
      for (let x = 12; x <= 21; x++) {
        const X = x * T,
          Y = 1 * T;
        px(g, '#3a5a78', X, Y + 7, 16, 4);
        px(g, '#6a9ac0', X, Y + 7, 16, 1);
        px(g, '#22384e', X, Y + 10, 16, 1);
        px(g, '#8a8fa8', X + 7, Y + 6, 2, 6);
      }
      px(g, '#ff5a5a', 14 * T + 2, 1 * T + 5, 5, 5);
      px(g, '#ffb0a0', 14 * T + 3, 1 * T + 6, 1, 1);
      px(g, '#23233a', 14 * T + 4, 1 * T + 7, 1, 1);
      px(g, '#3a5a78', 16 * T + 6, 1 * T + 11, 3, 5);
      px(g, '#6a9ac0', 16 * T + 6, 1 * T + 11, 1, 5);
      px(g, '#39e6d0', 16 * T + 7, 2 * T + 1, 1, 2);
    } else {
      // 기계 둘레의 점선 고리
      const cx = 11 * T,
        cy = 8 * T;
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2,
          x = Math.round(cx + Math.cos(a) * 30),
          y = Math.round(cy + Math.sin(a) * 26);
        if (walk(Math.floor(x / T), Math.floor(y / T))) px(g, i % 4 === 0 ? '#ff4fa3' : '#6a3fb0', x, y, i % 4 === 0 ? 2 : 1, 1);
      }
    }
    return cv.c;
  }

  // ================================================================== 오브젝트 그림
  const sprites = {};
  function oreSprite(id, stage, rockC) {
    const key = id + ':' + stage + ':' + rockC;
    if (sprites[key]) return sprites[key];
    const cv = G.canvas(16, 16),
      g = cv.g,
      o = ORES[id],
      c = o.c,
      cl = G.mix(c, '#ffffff', 0.6),
      cd = G.shade(c, 0.58),
      R = rockC,
      RL = G.mix(R, '#ffffff', 0.28),
      RD = G.shade(R, 0.62),
      K = '#140d12';
    g.fillStyle = 'rgba(0,0,0,0.38)';
    g.fillRect(2, 14, 12, 2);
    const rows = [[5, 6], [4, 8], [3, 10], [2, 12], [2, 12], [2, 12], [2, 12], [2, 12], [3, 10], [4, 8]];
    rows.forEach((r, i) => px(g, R, r[0], 5 + i, r[1], 1));
    px(g, RL, 5, 5, 4, 1);
    px(g, RL, 4, 6, 3, 1);
    px(g, RL, 3, 7, 2, 1);
    px(g, RL, 2, 8, 1, 2);
    px(g, RD, 3, 13, 10, 1);
    px(g, RD, 4, 14, 8, 1);
    px(g, RD, 13, 9, 1, 4);
    px(g, RD, 11, 12, 2, 1);
    if (o.gem) {
      const big = id === 'gem_diamond';
      // 가운데 큰 결정
      px(g, c, 7, big ? 1 : 2, 3, big ? 10 : 9);
      px(g, c, 8, big ? 0 : 1, 1, 1);
      px(g, cl, 7, big ? 1 : 2, 1, 8);
      px(g, cd, 9, 3, 1, 8);
      // 왼쪽 작은 결정
      px(g, c, 4, 6, 2, 6);
      px(g, c, 4, 5, 1, 1);
      px(g, cl, 4, 6, 1, 5);
      px(g, cd, 5, 8, 1, 4);
      // 오른쪽 결정
      px(g, c, 10, 5, 3, 7);
      px(g, c, 11, 4, 1, 1);
      px(g, cl, 10, 5, 1, 6);
      px(g, cd, 12, 6, 1, 6);
      px(g, '#ffffff', 8, 3, 1, 2);
      px(g, '#ffffff', 11, 6, 1, 1);
      if (big) {
        px(g, '#ffd6f2', 8, 6, 1, 2);
        px(g, '#c8f0ff', 5, 9, 1, 1);
        px(g, '#fff6c0', 11, 9, 1, 1);
      }
      if (stage >= 1) [[5, 12], [6, 13], [7, 12], [3, 10]].forEach(p => px(g, K, p[0], p[1], 1, 1));
      if (stage >= 2) [[9, 12], [10, 13], [11, 11], [8, 13], [8, 8], [8, 9], [7, 10]].forEach(p => px(g, K, p[0], p[1], 1, 1));
    } else {
      [[4, 9, 3, 2], [8, 6, 3, 3], [9, 11, 2, 2]].forEach(function (f) {
        px(g, c, f[0], f[1], f[2], f[3]);
        px(g, cl, f[0], f[1], 1, 1);
        px(g, cd, f[0] + f[2] - 1, f[1] + f[3] - 1, 1, 1);
      });
      px(g, c, 6, 12, 1, 1);
      px(g, c, 12, 8, 1, 1);
      if (stage >= 1) [[6, 6], [6, 7], [7, 8], [7, 9], [6, 10]].forEach(p => px(g, K, p[0], p[1], 1, 1));
      if (stage >= 2) [[5, 11], [4, 12], [8, 10], [8, 11], [9, 13], [11, 9], [12, 10], [3, 9]].forEach(p => px(g, K, p[0], p[1], 1, 1));
    }
    return (sprites[key] = cv.c);
  }

  const A = NG.props.art;
  A.minecart = function (c, x, y) {
    c.fillStyle = 'rgba(0,0,0,0.3)';
    c.fillRect(x + 1, y + 14, 14, 2);
    px(c, '#6a5a50', x + 2, y - 2, 12, 4);
    px(c, '#7c6a5e', x + 4, y - 4, 8, 2);
    px(c, '#d9763f', x + 5, y - 3, 2, 2);
    px(c, '#ffa04d', x + 9, y - 1, 2, 2);
    px(c, '#bfe8ff', x + 7, y - 1, 1, 1);
    px(c, '#5a5f78', x, y + 2, 16, 9);
    px(c, '#8a8fa8', x, y + 2, 16, 2);
    px(c, '#3d4258', x + 1, y + 9, 14, 2);
    px(c, '#b5653a', x + 3, y + 5, 2, 3);
    px(c, '#b5653a', x + 10, y + 6, 3, 2);
    px(c, '#c8d0e0', x + 1, y + 4, 1, 5);
    px(c, '#23233a', x + 2, y + 11, 4, 4);
    px(c, '#23233a', x + 10, y + 11, 4, 4);
    px(c, '#8a8fa8', x + 3, y + 12, 2, 2);
    px(c, '#8a8fa8', x + 11, y + 12, 2, 2);
  };
  A.mbarrel = function (c, x, y) {
    c.fillStyle = 'rgba(0,0,0,0.3)';
    c.fillRect(x + 2, y + 14, 12, 2);
    px(c, '#6a4a32', x + 3, y + 1, 10, 14);
    px(c, '#8a6444', x + 4, y + 1, 3, 14);
    px(c, '#4a3424', x + 11, y + 1, 2, 14);
    px(c, '#8a8fa8', x + 3, y + 4, 10, 1);
    px(c, '#8a8fa8', x + 3, y + 11, 10, 1);
    px(c, '#3f2c1e', x + 3, y + 14, 10, 1);
    px(c, '#4a3424', x + 4, y, 8, 2);
    px(c, '#7a5a40', x + 5, y, 6, 1);
    px(c, '#ffcf3a', x + 7, y + 6, 3, 3);
    px(c, '#23233a', x + 8, y + 7, 1, 1);
  };
  A.mpillar = function (c, x, y, t) {
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillRect(x, y + 30, 32, 3);
    px(c, '#3b2f5c', x + 2, y - 8, 28, 38);
    px(c, '#4d3f78', x + 2, y - 8, 6, 38);
    px(c, '#2a2145', x + 24, y - 8, 6, 38);
    px(c, '#332850', x + 10, y + 2, 1, 22);
    px(c, '#332850', x + 20, y - 2, 1, 18);
    px(c, '#5c4c8c', x, y - 12, 32, 6);
    px(c, '#7462ac', x, y - 12, 32, 1);
    px(c, '#2a2145', x, y - 6, 32, 1);
    px(c, '#2a2145', x, y + 27, 32, 5);
    px(c, '#4d3f78', x, y + 27, 32, 1);
    c.globalAlpha = 0.55 + 0.35 * Math.sin(t * 2 + x * 0.1);
    px(c, '#b48cff', x + 14, y - 1, 2, 6);
    px(c, '#b48cff', x + 12, y + 7, 6, 2);
    px(c, '#b48cff', x + 16, y + 11, 2, 8);
    px(c, '#ff4fa3', x + 13, y + 14, 2, 2);
    px(c, '#b48cff', x + 12, y + 21, 6, 1);
    c.globalAlpha = 1;
  };
  A.mmachine = function (c, x, y, t) {
    const p = 0.5 + 0.5 * Math.sin(t * 2.4);
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillRect(x, y + 30, 32, 3);
    px(c, '#23233a', x + 1, y + 4, 30, 27);
    px(c, '#3a3050', x + 1, y + 4, 30, 3);
    px(c, '#151936', x + 3, y + 24, 26, 5);
    for (let i = 0; i < 4; i++) px(c, '#5a5f78', x + 5 + i * 6, y + 26, 4, 1);
    px(c, '#5a5f78', x, y + 8, 4, 19);
    px(c, '#5a5f78', x + 28, y + 8, 4, 19);
    px(c, '#8a8fa8', x, y + 8, 1, 19);
    px(c, '#8a8fa8', x + 28, y + 8, 1, 19);
    px(c, p > 0.5 ? '#7dff8a' : '#2a5a3a', x + 5, y + 10, 2, 2);
    px(c, p < 0.5 ? '#ffe56b' : '#5a5030', x + 25, y + 10, 2, 2);
    px(c, '#ff4fa3', x + 8, y + 16, 16, 1);
    px(c, '#7a2a5a', x + 8, y + 19, 16, 1);
    // 심장부
    px(c, '#3a1030', x + 10, y - 7, 12, 14);
    px(c, '#3a1030', x + 8, y - 5, 16, 10);
    px(c, '#ff4fa3', x + 11, y - 6, 10, 12);
    px(c, '#ff4fa3', x + 9, y - 4, 14, 8);
    px(c, '#ff9ad0', x + 12, y - 4, 8, 8);
    c.globalAlpha = 0.35 + 0.65 * p;
    px(c, '#ffffff', x + 14, y - 2, 4, 4);
    c.globalAlpha = 1;
    px(c, '#8a8fa8', x + 7, y + 7, 18, 2);
    px(c, '#c8d0e0', x + 7, y + 7, 18, 1);
  };
  A.crystallamp = function (c, x, y, t) {
    px(c, '#3a3050', x + 4, y + 11, 8, 4);
    px(c, '#5a5f78', x + 4, y + 10, 8, 1);
    px(c, '#9fd0f0', x + 4, y + 4, 2, 7);
    px(c, '#9fd0f0', x + 10, y + 2, 2, 9);
    px(c, '#bfe8ff', x + 6, y - 3, 4, 14);
    px(c, '#bfe8ff', x + 7, y - 5, 2, 2);
    px(c, '#ffffff', x + 6, y - 3, 1, 12);
    px(c, '#7fb8e0', x + 9, y - 1, 1, 12);
    c.globalAlpha = 0.3 + 0.25 * Math.sin(t * 2 + x);
    px(c, '#ffffff', x + 7, y, 2, 6);
    c.globalAlpha = 1;
  };
  A.cobalttube = function (c, x, y) {
    px(c, '#3a3050', x + 5, y + 12, 6, 3);
    px(c, '#23233a', x + 6, y - 14, 4, 27);
    px(c, '#4f8bff', x + 7, y - 13, 2, 24);
    px(c, '#c8dcff', x + 7, y - 13, 1, 24);
    px(c, '#5a5f78', x + 6, y - 15, 4, 2);
    px(c, '#4f8bff', x + 7, y - 17, 2, 2);
    px(c, '#eaf2ff', x + 7, y - 17, 1, 1);
  };
  A.reliccore = function (c, x, y, t) {
    const p = 0.5 + 0.5 * Math.sin(t * 1.6);
    px(c, '#3a3050', x + 3, y + 10, 10, 5);
    px(c, '#5a5f78', x + 3, y + 9, 10, 1);
    px(c, '#23233a', x + 5, y + 7, 6, 2);
    px(c, '#5a2aa0', x + 5, y - 5, 6, 12);
    px(c, '#5a2aa0', x + 4, y - 3, 8, 8);
    px(c, '#9a5cf0', x + 5, y - 3, 6, 8);
    px(c, '#c8a8ff', x + 6, y - 2, 2, 3);
    c.globalAlpha = 0.25 + 0.6 * p;
    px(c, '#ffffff', x + 7, y, 2, 3);
    c.globalAlpha = 1;
    px(c, '#ff4fa3', x + 4, y + 1, 8, 1);
  };
  NG.props.floorArt.orefloor = function (g) {
    px(g, '#3f322d', 0, 0, 16, 16);
    [[0, 0], [8, 0], [0, 8], [8, 8]].forEach(function (a, i) {
      px(g, i % 3 ? '#6a5248' : '#735a4e', a[0] + 1, a[1] + 1, 7, 7);
      px(g, '#8a6e5e', a[0] + 1, a[1] + 1, 7, 1);
      px(g, '#8a6e5e', a[0] + 1, a[1] + 1, 1, 7);
      px(g, '#4a3830', a[0] + 7, a[1] + 2, 1, 6);
      px(g, '#4a3830', a[0] + 2, a[1] + 7, 6, 1);
    });
    px(g, '#d9763f', 3, 4, 2, 1);
    px(g, '#d9763f', 12, 11, 1, 2);
    px(g, '#ffa04d', 11, 3, 1, 1);
    px(g, '#d9763f', 5, 12, 1, 1);
  };
  G.addPickupIcon('relic_core', function (ctx, x, y, it, t) {
    px(ctx, '#5a2aa0', x + 5, y + 5, 6, 8);
    px(ctx, '#9a5cf0', x + 6, y + 6, 4, 6);
    ctx.globalAlpha = 0.4 + 0.5 * Math.sin(t * 3);
    px(ctx, '#ffffff', x + 7, y + 8, 2, 2);
    ctx.globalAlpha = 1;
  });

  // 두더 반장 (헤드램프를 쓴 두더지 로봇) — 16x22 칸
  G.addChar('dudeo', function (g, view, frame) {
    const l = frame === 1 ? -1 : 0,
      r = frame === 2 ? -1 : 0;
    if (view === 0) {
      px(g, '#3a2a22', 4, 19 + l, 3, 2);
      px(g, '#3a2a22', 9, 19 + r, 3, 2);
      px(g, '#6b5446', 3, 12, 10, 7);
      px(g, '#4a78a8', 4, 14, 8, 5);
      px(g, '#6aa0d0', 4, 14, 8, 1);
      px(g, '#35587c', 4, 18, 8, 1);
      px(g, '#ffcf3a', 7, 15, 2, 2);
      px(g, '#e8d8b8', 1, 13, 2, 4);
      px(g, '#e8d8b8', 13, 13, 2, 4);
      px(g, '#b8a888', 1, 16, 2, 1);
      px(g, '#b8a888', 13, 16, 2, 1);
      px(g, '#8a6f5c', 3, 6, 10, 7);
      px(g, '#a88a74', 4, 6, 8, 1);
      px(g, '#6b5446', 3, 12, 10, 1);
      px(g, '#23233a', 4, 8, 3, 3);
      px(g, '#23233a', 9, 8, 3, 3);
      px(g, '#23233a', 7, 9, 2, 1);
      px(g, '#39e6d0', 5, 9, 1, 1);
      px(g, '#39e6d0', 10, 9, 1, 1);
      px(g, '#c8a890', 6, 11, 4, 2);
      px(g, '#ff8fb0', 7, 10, 2, 2);
      px(g, '#ffcf3a', 3, 2, 10, 4);
      px(g, '#ffe88a', 4, 2, 8, 1);
      px(g, '#d8a020', 2, 5, 12, 1);
      px(g, '#5a5f78', 6, 1, 4, 3);
      px(g, '#fff7c8', 7, 2, 2, 2);
    } else if (view === 1) {
      px(g, '#3a2a22', 4, 19 + l, 3, 2);
      px(g, '#3a2a22', 9, 19 + r, 3, 2);
      px(g, '#6b5446', 4, 12, 9, 7);
      px(g, '#4a78a8', 5, 14, 7, 5);
      px(g, '#6aa0d0', 5, 14, 7, 1);
      px(g, '#35587c', 5, 18, 7, 1);
      px(g, '#e8d8b8', 2, 14, 3, 3);
      px(g, '#b8a888', 2, 16, 3, 1);
      px(g, '#8a6f5c', 3, 6, 9, 7);
      px(g, '#a88a74', 4, 6, 7, 1);
      px(g, '#c8a890', 1, 10, 3, 3);
      px(g, '#ff8fb0', 0, 10, 2, 2);
      px(g, '#23233a', 4, 8, 3, 3);
      px(g, '#39e6d0', 5, 9, 1, 1);
      px(g, '#ffcf3a', 3, 2, 10, 4);
      px(g, '#ffe88a', 4, 2, 8, 1);
      px(g, '#d8a020', 1, 5, 12, 1);
      px(g, '#5a5f78', 2, 2, 2, 3);
      px(g, '#fff7c8', 1, 3, 1, 1);
    } else {
      px(g, '#3a2a22', 4, 19 + l, 3, 2);
      px(g, '#3a2a22', 9, 19 + r, 3, 2);
      px(g, '#6b5446', 3, 12, 10, 7);
      px(g, '#4a78a8', 4, 13, 8, 6);
      px(g, '#35587c', 4, 18, 8, 1);
      px(g, '#6aa0d0', 5, 13, 1, 5);
      px(g, '#6aa0d0', 10, 13, 1, 5);
      px(g, '#e8d8b8', 1, 13, 2, 4);
      px(g, '#e8d8b8', 13, 13, 2, 4);
      px(g, '#8a6f5c', 3, 6, 10, 6);
      px(g, '#7a6050', 4, 8, 8, 3);
      px(g, '#ffcf3a', 3, 2, 10, 4);
      px(g, '#ffe88a', 4, 2, 8, 1);
      px(g, '#d8a020', 2, 5, 12, 1);
      px(g, '#ff8fb0', 7, 19, 2, 1);
    }
  });

  // ================================================================== 오브젝트 종류
  NG.objects.register('ore', {
    solid: true,
    icon: '⛏️',
    label: () => '캐기',
    draw(c, o, x, y, t, z) {
      const L = LV[z.id] || LEVELS[0],
        stage = o.hp <= o.max * 0.33 ? 2 : o.hp <= o.max * 0.66 ? 1 : 0;
      if (o._hit > NG.env.t) x += Math.sin(t * 80) > 0 ? 2 : -2;
      c.drawImage(oreSprite(o.ore, stage, L.rockC), x, y);
      const tw = Math.floor(t * 3 + x * 0.37) % 8;
      if (tw < 3) px(c, '#ffffff', x + [5, 9, 11][tw], y + [7, 4, 9][tw], 1, 1);
      if (o.ore === 'gem_diamond') {
        c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 4);
        px(c, G.col(G.rainbow(t)), x + 8, y + 4, 1, 3);
        px(c, G.col(G.rainbow(t + 1.2)), x + 11, y + 7, 1, 2);
        c.globalAlpha = 1;
      }
    },
    light(o) {
      const big = o.ore === 'gem_diamond';
      return { x: 8, y: 9, c: big ? G.rainbow(NG.env.t * 0.6) : ORES[o.ore].c, r: big ? 22 : ORES[o.ore].gem ? 15 : 12, a: big ? 0.9 : 0.75 };
    },
    interact(o, t) {
      if (swing) return;
      if (data.tier < 1) {
        sfx('error');
        UI.toast('맨손으로는 꿈쩍도 안 해. 두더 반장에게 먼저 말을 걸어 보자.', { icon: '⛏️' });
        return;
      }
      if (!NG.inv.canAdd(o.ore, 1)) {
        sfx('error');
        UI.toast('가방이 꽉 찼어!', { icon: '🎒' });
        return;
      }
      swing = { o: o, zone: t.zone, tx: t.tx, ty: t.ty, t: 0.13 };
      NG.player.play('hit', 0.3);
    }
  });
  NG.objects.register('lift', {
    solid: true,
    icon: '🛗',
    label: o => (o.need ? '내려가기' : '올라가기'),
    draw(c, o, x, y, t) {
      const locked = o.need && data.tier < o.need,
        col = locked ? '#ff5a5a' : o.need ? '#ffb347' : '#39e6d0';
      px(c, '#2a2e48', x - 1, y + 12, 18, 4);
      px(c, '#5a5f78', x - 1, y + 12, 18, 1);
      px(c, '#0b0d1a', x + 1, y - 12, 14, 24);
      px(c, '#151936', x + 3, y - 9, 10, 20);
      for (let i = 0; i < 3; i++) px(c, '#3a4060', x + 4 + i * 4, y - 9, 1, 20);
      px(c, '#3a4060', x + 3, y + 2, 10, 1);
      px(c, '#8a8fa8', x, y - 13, 2, 27);
      px(c, '#8a8fa8', x + 14, y - 13, 2, 27);
      px(c, '#c8d0e0', x, y - 13, 1, 27);
      px(c, '#5a5f78', x + 15, y - 13, 1, 27);
      px(c, '#ffcf3a', x - 1, y - 18, 18, 5);
      px(c, '#fff0a0', x - 1, y - 18, 18, 1);
      for (let i = 1; i < 18; i += 6) px(c, '#3a3050', x - 1 + i, y - 16, 3, 2);
      px(c, '#b08a20', x - 1, y - 13, 18, 1);
      c.globalAlpha = locked ? 1 : 0.65 + 0.35 * Math.sin(t * 4);
      if (locked) {
        px(c, col, x + 6, y - 7, 4, 4);
        px(c, '#23233a', x + 7, y - 6, 2, 2);
      } else if (o.need) {
        px(c, col, x + 5, y - 7, 6, 1);
        px(c, col, x + 6, y - 6, 4, 1);
        px(c, col, x + 7, y - 5, 2, 1);
      } else {
        px(c, col, x + 7, y - 7, 2, 1);
        px(c, col, x + 6, y - 6, 4, 1);
        px(c, col, x + 5, y - 5, 6, 1);
      }
      c.globalAlpha = 1;
      px(c, '#5a5f78', x + 2, y + 8, 12, 1);
    },
    light: o => ({ x: 8, y: -4, c: o.need && data.tier < o.need ? '#ff5a5a' : o.need ? 'amber' : 'cyan', r: 30, a: 0.75 }),
    interact(o) {
      if (o.need && data.tier < o.need) {
        sfx('error');
        UI.say(null, '더 깊이 내려가려면 더 센 드릴이 있어야 해. 두더 반장한테 물어보자.');
        return;
      }
      if (Z.travel(o.to, o.spawn, { silent: true })) sfx('mlift');
    }
  });
  NG.objects.register('ladder', {
    solid: true,
    icon: '🪜',
    label: () => '밖으로 나가기',
    draw(c, o, x, y, t) {
      c.globalAlpha = 0.12 + 0.04 * Math.sin(t * 2);
      px(c, '#cfe8ff', x + 1, y - 8, 14, 22);
      c.globalAlpha = 1;
      px(c, '#3a3050', x + 1, y + 13, 14, 2);
      px(c, '#8a8fa8', x + 3, y - 8, 2, 22);
      px(c, '#8a8fa8', x + 11, y - 8, 2, 22);
      px(c, '#c8d0e0', x + 3, y - 8, 1, 22);
      px(c, '#5a5f78', x + 12, y - 8, 1, 22);
      for (let yy = -5; yy <= 11; yy += 4) px(c, '#a8aec4', x + 5, y + yy, 6, 1);
      px(c, '#eaf4ff', x + 4, y - 10, 8, 2);
    },
    light: () => ({ x: 8, y: -2, c: '#cfe0ff', r: 34, a: 0.7 }),
    interact(o) {
      Z.travel(o.to, o.spawn);
    }
  });
  NG.objects.register('bench', {
    solid: true,
    icon: '🛠️',
    label: () => '작업대',
    draw(c, o, x, y) {
      px(c, '#4a3626', x + 1, y + 8, 2, 7);
      px(c, '#4a3626', x + 13, y + 8, 2, 7);
      px(c, '#5f4a36', x, y + 5, 16, 5);
      px(c, '#3f3024', x, y + 9, 16, 1);
      px(c, '#7a6650', x + 5, y + 6, 6, 3);
      px(c, '#ffcf3a', x + 7, y + 7, 2, 1);
      px(c, '#8f7a62', x - 1, y + 1, 18, 4);
      px(c, '#a8937a', x - 1, y + 1, 18, 1);
      px(c, '#8a8fa8', x + 1, y - 3, 4, 4);
      px(c, '#c8d0e0', x + 1, y - 3, 4, 1);
      px(c, '#5a5f78', x + 2, y - 1, 2, 2);
      px(c, '#ffcf3a', x + 6, y - 2, 5, 3);
      px(c, '#c8d0e0', x + 11, y - 1, 3, 1);
      px(c, '#23233a', x + 7, y + 1, 2, 1);
      px(c, '#5a5f78', x + 14, y - 8, 1, 9);
      px(c, '#5a5f78', x + 11, y - 9, 4, 1);
      px(c, '#ffb86b', x + 10, y - 8, 3, 2);
      px(c, '#fff2c0', x + 11, y - 7, 1, 1);
    },
    light: () => ({ x: 10, y: -2, c: 'warm', r: 32, a: 0.8 }),
    interact() {
      openBench();
    }
  });

  // ================================================================== 구역 생성
  function gen(L, z) {
    const ids = NG.tiles.ids;
    W.fill(z, 0, 0, z.w - 1, z.h - 1, L.rockT);
    L.rects.forEach(r => W.fill(z, r[0], r[1], r[2], r[3], L.floorT));
    if (L.pool) W.fill(z, L.pool[0], L.pool[1], L.pool[2], L.pool[3], 'MN_POOL');
    for (let y = 0; y < z.h - 1; y++)
      for (let x = 0; x < z.w; x++) if (W.tile(z, x, y) === ids[L.rockT] && W.tile(z, x, y + 1) === ids[L.floorT]) W.set(z, x, y, L.faceT);
    z.areas.any = [0, 0, z.w - 1, z.h - 1];
    L.lamps.forEach(p => z.lights.push({ x: p[0] * T + 8, y: p[1] * T + 12, c: L.lampC, r: 46, a: 0.85 }));
    if (L.n === 1) {
      W.add(z, 11, 14, { k: 'ladder', to: 'district', spawn: 'mine' });
      W.add(z, 13, 11, { k: 'bench' });
      W.add(z, 20, 3, { k: 'lift', to: 'mine2', spawn: 'lift', need: 2 });
      W.add(z, 17, 5, { k: 'prop', art: 'minecart', msg: '광석을 실어 나르던 수레다. 바퀴가 녹슬어 꼼짝도 안 한다.' });
      W.add(z, 10, 11, { k: 'prop', art: 'mbarrel', msg: '두더 반장의 간식 통이다. 뚜껑 틈으로 지렁이 젤리 냄새가 난다.' });
      z.solid[W.idx(z, 13, 13)] = 1; // 두더 반장이 서 있는 자리
    } else if (L.n === 2) {
      W.add(z, 3, 3, { k: 'lift', to: 'mine1', spawn: 'lift' });
      W.add(z, 20, 12, { k: 'lift', to: 'mine3', spawn: 'lift', need: 3 });
      W.add(z, 2, 6, { k: 'prop', art: 'mbarrel', msg: '"냉각수 — 마시지 마시오"라고 적혀 있다. 누가 마시려고 했던 걸까.' });
      z.lights.push({ x: 16.5 * T + 8, y: 5 * T + 8, c: 'cyan', r: 74, a: 0.85 });
      z.lights.push({ x: 15 * T + 8, y: 5 * T + 8, c: '#8ffff0', r: 30, a: 0.5 });
      z.lights.push({ x: 18 * T + 8, y: 5 * T + 8, c: '#8ffff0', r: 30, a: 0.5 });
    } else {
      W.add(z, 20, 12, { k: 'lift', to: 'mine2', spawn: 'down' });
      [[7, 5], [13, 5], [7, 9], [17, 7]].forEach(p => W.add(z, p[0], p[1], { k: 'prop', art: 'mpillar', w: 2, h: 2, glow: { x: 16, y: 10, c: 'violet', r: 28, a: 0.5 } }));
      W.add(z, 10, 7, { k: 'prop', art: 'mmachine', w: 2, h: 2, msg: '오래된 기계가 느릿느릿 숨을 쉰다. 분홍빛이 켜졌다 꺼졌다 한다.' });
      [[5, 2], [16, 2], [2, 10], [21, 6], [12, 13], [6, 13]].forEach(p => z.lights.push({ x: p[0] * T + 8, y: p[1] * T + 8, c: 'violet', r: 30, a: 0.45 }));
      z.lights.push({ x: 1.5 * T + 8, y: 7 * T + 8, c: '#8ffff0', r: 22, a: 0.3 });
      z.lights.push({ x: 10.5 * T + 8, y: 1.5 * T + 8, c: '#8ffff0', r: 22, a: 0.3 });
    }
  }

  // ---- 그날의 광맥 배치 (날짜 시드로 정해져서 다시 불러와도 같음)
  function inRect(r, x, y, pad) {
    return x >= r[0] - pad && x <= r[2] + pad && y >= r[1] - pad && y <= r[3] + pad;
  }
  function openGrid(z) {
    const open = new Uint8Array(z.w * z.h);
    for (let y = 0; y < z.h; y++)
      for (let x = 0; x < z.w; x++) {
        const i = y * z.w + x;
        if (!NG.tiles.defs[z.tiles[i]].walk || z.solid[i]) continue;
        const o = W.obj(z, x, y);
        if (o && o.k !== 'ore' && o.k !== 'item' && W.objSolid(o, z)) continue;
        open[i] = 1;
      }
    return open;
  }
  function connected(z, open, blocked, start, expect) {
    const seen = new Uint8Array(z.w * z.h),
      q = [start];
    seen[start] = 1;
    let n = 1;
    for (let h = 0; h < q.length; h++) {
      const i = q[h],
        x = i % z.w,
        y = (i - x) / z.w;
      for (let d = 0; d < 4; d++) {
        const nx = x + NG.DIRS[d][0],
          ny = y + NG.DIRS[d][1];
        if (!W.inb(z, nx, ny)) continue;
        const ni = ny * z.w + nx;
        if (seen[ni] || !open[ni] || blocked[ni]) continue;
        seen[ni] = 1;
        n++;
        q.push(ni);
      }
    }
    return expect < 0 ? n : n === expect;
  }
  function plan(L, z, day) {
    const c = planCache[L.id];
    if (c && c.day === day) return c.list;
    const rnd = U.rng((U.hash(NG.SEED, day, 310 + L.n) * 4294967296) >>> 0),
      open = openGrid(z),
      sp = L.spawns.default,
      start = sp.ty * z.w + sp.tx;
    const isOpen = (x, y) => W.inb(z, x, y) && !!open[y * z.w + x];
    let cands = [];
    for (let y = 0; y < z.h; y++)
      for (let x = 0; x < z.w; x++) {
        if (!isOpen(x, y)) continue;
        if (isOpen(x - 1, y) && isOpen(x + 1, y) && isOpen(x, y - 1) && isOpen(x, y + 1)) continue; // 벽에 붙은 칸만
        if (L.avoidRects.some(r => inRect(r, x, y, L.n === 3 ? 0 : 1))) continue;
        if (L.avoid.some(p => Math.max(Math.abs(p[0] - x), Math.abs(p[1] - y)) <= 1)) continue;
        if (L.n === 1 && y === 5) continue; // 레일 위에는 돋지 않음
        const below = W.obj(z, x, y + 1);
        if (below && below.k === 'prop' && below.h) continue; // 키 큰 기둥·기계 바로 뒤는 가려져서 뺌
        cands.push([x, y]);
      }
    cands = U.shuffle(cands, rnd) || cands;
    const blocked = new Uint8Array(z.w * z.h),
      list = [],
      total = connected(z, open, blocked, start, -1); // 들머리에서 걸어갈 수 있는 칸 수
    for (let k = 0; k < cands.length && list.length < L.nodes; k++) {
      const x = cands[k][0],
        y = cands[k][1],
        i = y * z.w + x;
      if (list.some(nd => Math.abs(nd.tx - x) <= 1 && Math.abs(nd.ty - y) <= 1)) continue;
      blocked[i] = 1;
      if (!connected(z, open, blocked, start, total - list.length - 1)) {
        blocked[i] = 0;
        continue;
      }
      list.push({ n: list.length, tx: x, ty: y, ore: U.wpick(L.weights, w => w[1], rnd)[0] });
    }
    // 별빛 다이아: 3층, 네 날 중 하루꼴, 언제나 구석진 틈에
    if (L.alcove && U.hash(NG.SEED, day, 977) < 0.25) {
      const al = U.shuffle(L.alcove.slice(), rnd) || L.alcove;
      for (let k = 0; k < al.length; k++) {
        const i = al[k][1] * z.w + al[k][0];
        if (!open[i]) continue;
        blocked[i] = 1;
        if (connected(z, open, blocked, start, total - list.length - 1)) {
          list.push({ n: 99, tx: al[k][0], ty: al[k][1], ore: 'gem_diamond' });
          break;
        }
        blocked[i] = 0;
      }
    }
    planCache[L.id] = { day: day, list: list };
    return list;
  }
  function layout(z) {
    const L = LV[z.id];
    if (!L || !NG.state) return;
    dayCheck();
    const del = [];
    z.objs.forEach(function (o, i) {
      if (o.k === 'ore') del.push(i);
    });
    del.forEach(i => z.objs.delete(i));
    const list = plan(L, z, NG.state.day),
      br = data.broken[z.id],
      dm = data.dmg[z.id],
      pt = Z.cur === z && NG.player ? W.tileOf(NG.player.x, NG.player.y) : null;
    list.forEach(function (nd) {
      if (br.indexOf(nd.n) >= 0) return;
      if (pt && pt[0] === nd.tx && pt[1] === nd.ty) {
        br.push(nd.n); // 발밑에는 돋아나지 않음
        return;
      }
      if (z.objs.has(nd.ty * z.w + nd.tx)) return;
      const max = ORES[nd.ore].hp;
      W.add(z, nd.tx, nd.ty, { k: 'ore', ore: nd.ore, n: nd.n, max: max, hp: dm[nd.n] > 0 ? Math.min(max, dm[nd.n]) : max });
    });
  }
  function leftToday(L) {
    const z = Z.inst[L.id] || Z.get(L.id);
    dayCheck();
    const list = plan(L, z, NG.state.day);
    return [list.filter(nd => data.broken[L.id].indexOf(nd.n) < 0).length, list.length];
  }

  const overlays = {};
  LEVELS.forEach(function (L) {
    Z.register(L.id, {
      name: L.name,
      w: 24,
      h: 16,
      ambient: { rain: false, light: { color: L.dark, alpha: 0.62, nf: 1 } },
      spawns: L.spawns,
      generate(z) {
        gen(L, z);
      },
      sync(z) {
        if (Z.cur === z) layout(z);
      },
      onEnter(z, from) {
        data.visited = true;
        addResidentLines();
        if (from !== z.id) UI.toast(L.sub, { icon: '⛏️', ms: 1900 });
      },
      drawUnder(ctx, z) {
        ctx.drawImage(overlays[L.id] || (overlays[L.id] = buildOverlay(L, z)), 0, 0);
      },
      dynLights:
        L.n === 3
          ? function (z, add) {
              const p = 0.5 + 0.5 * Math.sin(NG.env.t * 2.4);
              add(11 * T, 7 * T + 2, 'pink', 44 + p * 12, 0.55 + 0.3 * p);
            }
          : null
    });
  });

  // ================================================================== 캐기
  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n && parts.length < 90; i++) {
      const a = Math.random() * Math.PI * 2,
        v = speed * (0.4 + Math.random() * 0.8);
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 22, t: 0, life: 0.32 + Math.random() * 0.26, c: i % 3 === 0 ? '#ffffff' : color });
    }
  }
  function floatText(wx, wy, text, cls) {
    const host = document.getElementById('game');
    if (!host) return;
    const p = NG.render.toScreen(wx, wy),
      e = U.el('div', 'mn-float' + (cls ? ' ' + cls : ''), U.esc(text));
    e.style.left = Math.round(p[0]) + 'px';
    e.style.top = Math.round(p[1]) + 'px';
    host.appendChild(e);
    setTimeout(function () {
      if (e.parentNode) e.parentNode.removeChild(e);
    }, 760);
  }
  function impact(sw) {
    const o = sw.o,
      z = sw.zone;
    if (W.raw(z, sw.tx, sw.ty) !== o || Z.cur !== z) return;
    const L = LV[z.id],
      ore = ORES[o.ore],
      cx = sw.tx * T + 8,
      cy = sw.ty * T + 8,
      crit = Math.random() < 0.1,
      pow = TIERS[data.tier].power * (crit ? 2 : 1);
    o.hp -= pow;
    o._hit = NG.env.t + 0.22;
    lastHit = { o: o, tx: sw.tx, ty: sw.ty, until: NG.env.t + 1.6 };
    burst(cx, cy, ore.c, crit ? 10 : 6, 46);
    NG.render.addLight(cx, cy, ore.c, 26, 0.9);
    const k = 1 - Math.max(0, o.hp) / o.max;
    tone(520 + k * 640, 0.07, 'square', 0.05);
    tone((520 + k * 640) * 1.5, 0.05, 'triangle', 0.03, 0.02);
    if (crit) {
      sfx('mcrit');
      floatText(cx, cy - 10, '쨍!', 'crit');
    }
    if (o.hp > 0) {
      data.dmg[z.id][o.n] = o.hp;
      return;
    }
    // 광맥이 깨짐
    W.remove(z, sw.tx, sw.ty);
    lastHit = null;
    if (data.broken[z.id].indexOf(o.n) < 0) data.broken[z.id].push(o.n);
    delete data.dmg[z.id][o.n];
    data.total++;
    burst(cx, cy, ore.c, 12, 70);
    burst(cx, cy, L.rockC, 8, 50);
    sfx('mbreak');
    const first = !NG.dex.has(o.ore),
      bonus = data.tier >= 3 && Math.random() < 0.2 && NG.inv.canAdd(o.ore, 2),
      n = bonus ? 2 : 1,
      it = NG.item(o.ore);
    NG.inv.add(o.ore, n, 'mine');
    floatText(cx, cy - 4, it.icon + ' +' + n, '');
    if (first) {
      sfx('rare');
      UI.card({ icon: it.icon, title: it.name, sub: '도감에 새로 기록! · ' + U.lum(NG.economy.priceOf(o.ore, 'sell')), badge: 'NEW' });
    } else UI.toast(it.name + (bonus ? ' ×2 — 덤으로 하나 더!' : ''), { icon: it.icon, ms: 1300 });
    NG.events.emit('mine:break', { id: o.ore, level: L.n });
    // 드문 발견: 잠든 코어
    let relic = false;
    if (L.n === 3) {
      data.l3Count++;
      relic = Math.random() < 0.02 || (!data.relicFound && data.l3Count >= 60);
    } else if (L.n === 2) relic = Math.random() < 0.005;
    if (relic) foundRelic(z, sw.tx, sw.ty);
  }
  function foundRelic(z, tx, ty) {
    const first = !data.relicFound;
    data.relicFound = true;
    if (NG.inv.canAdd('relic_core', 1)) NG.inv.add('relic_core', 1, 'mine');
    else if (!z.objs.has(ty * z.w + tx)) W.add(z, tx, ty, { k: 'item', id: 'relic_core', src: 'mine', dyn: 1 });
    else if (!W.drop(z, tx, ty, 'relic_core', 3)) return;
    sfx('fanfare');
    burst(tx * T + 8, ty * T + 8, '#b48cff', 16, 80);
    UI.toast('바위 속에서 뭔가 두근거려… 잠든 코어를 찾았다!', { icon: '🔮', ms: 3600 });
    if (first) UI.card({ icon: '🔮', title: '잠든 코어', sub: '아주 귀한 발견! 옥상에 놓으면 은은하게 빛나요.', badge: 'NEW', ms: 4200 });
  }

  // ================================================================== 두더 반장
  function makeForeman() {
    return {
      id: 'dudeo',
      name: FM.name,
      kind: 'foreman',
      zone: 'mine1',
      x: 13 * T + 8,
      y: 13 * T + 12,
      dir: 1,
      frame: 0,
      sprite: 'dudeo',
      hidden: false,
      def: { color: 'amber' },
      emote: null,
      update() {
        const p = NG.player;
        this.emote = data.metForeman ? null : '!';
        if (U.dist(p.x, p.y, this.x, this.y) < 44) {
          const dx = p.x - this.x,
            dy = p.y - this.y;
          this.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
        } else this.dir = Math.floor(NG.env.t / 5) % 3 === 0 ? 0 : 1;
      },
      onTalk() {
        talkForeman();
      }
    };
  }
  async function meetForeman() {
    data.metForeman = true;
    await UI.say(FM, ['어서 오슈. 고철굴은 처음이슈? 이 손드릴 가져가슈.']);
    setTier(Math.max(1, data.tier));
    sfx('rare');
    UI.card({ icon: '⛏️', title: TIERS[1].name, sub: '반짝이는 광맥 앞에서 행동 버튼을 눌러요.', badge: 'NEW', ms: 3600 });
    await UI.say(FM, ['반짝이는 돌덩이 앞에서 휘두르면 되는 거유. 단단한 놈은 여러 번 두드려야 깨지슈.', '광맥은 하룻밤 자고 나면 다시 차오르슈. 욕심내지 말고 쉬엄쉬엄 캐슈.']);
  }
  function greetLine() {
    if (data.tier <= 1) return '오늘도 왔슈? 구리 광석 여덟 덩이만 모아 오면 드릴 날을 갈아 주겠슈.';
    if (data.tier === 2) return '2층 냉각수 동굴은 다녀왔슈? 티타늄이랑 자수정을 모아 오면 코어 드릴로 깎아 주겠슈.';
    return '코어 드릴 소리가 아주 듣기 좋슈. 심층은 어두우니 조심해서 다니슈.';
  }
  async function talkForeman() {
    if (!data.metForeman) {
      await meetForeman();
      return;
    }
    const v = await UI.choice(FM, greetLine(), [{ label: '🛠️ 작업대 보기', value: 'bench', sub: '드릴 강화 · 제작' }, { label: '💬 이야기하기', value: 'chat' }, { label: '다음에', value: 0 }], { cancel: 2 });
    if (v === 'bench') openBench();
    else if (v === 'chat') await UI.say(FM, U.pick(FM_CHAT));
  }

  // ================================================================== 작업대 패널
  function matRow(id, need) {
    const it = NG.item(id),
      have = NG.inv.count(id);
    return U.el('div', 'item-row', '<span class="ico">' + it.icon + '</span><span class="it"><b>' + U.esc(it.name) + '</b><small>' + U.esc(it.hint || '') + '</small></span><span class="pr' + (have >= need ? ' up' : ' no') + '">' + have + ' / ' + need + '</span>');
  }
  function sayBox(text) {
    return U.el('div', 'mn-say', '<span class="who">⛑️</span><span><b>두더 반장</b><br>' + U.esc(text) + '</span>');
  }
  function tryUpgrade(api) {
    const nx = TIERS[data.tier + 1];
    if (!nx) return;
    const miss = nx.mats.filter(m => NG.inv.count(m[0]) < m[1]).map(m => NG.item(m[0]).name);
    if (miss.length) {
      sfx('error');
      benchLine = '재료가 모자라슈. ' + U.josa(miss.join('이랑 '), '을', '를') + ' 더 캐 오슈.';
    } else if (!NG.wallet.can('lumen', nx.lumen)) {
      sfx('error');
      benchLine = '루멘이 모자라슈. 광석을 좀 팔고 다시 오슈.';
    } else {
      NG.wallet.spend('lumen', nx.lumen, 'drill');
      nx.mats.forEach(m => NG.inv.remove(m[0], m[1]));
      setTier(data.tier + 1);
      sfx('fanfare');
      benchLine = '됐수! 이제 ' + data.tier + '층도 거뜬할 거유.';
      UI.card({ icon: '⛏️', title: nx.name, sub: nx.info, badge: '강화', ms: 3800 });
    }
    api.refresh();
  }
  function renderDrill(body, api) {
    const cur = TIERS[data.tier],
      nx = TIERS[data.tier + 1];
    api.extra.innerHTML = '<span class="wal">' + U.lum(NG.state.lumen) + '</span>';
    body.appendChild(sayBox(benchLine || (nx ? greetLine() : '더 깎을 데가 없는 명품이슈.')));
    body.appendChild(U.el('div', 'detail', '<span class="d-ico">⛏️</span><span class="d-txt"><b>' + U.esc(cur.name) + '</b> <i class="tag">' + data.tier + '단계</i><p>' + U.esc(cur.desc) + '</p><small>' + U.esc(cur.info) + '</small></span>'));
    if (nx) {
      body.appendChild(U.el('div', 'sec', '다음 단계 · ' + U.esc(nx.name)));
      body.appendChild(U.el('p', 'note', U.esc(nx.info)));
      nx.mats.forEach(m => body.appendChild(matRow(m[0], m[1])));
      body.appendChild(U.el('div', 'item-row', '<span class="ico">💰</span><span class="it"><b>강화 비용</b><small>가진 돈 ' + U.lum(NG.state.lumen) + '</small></span><span class="pr' + (NG.wallet.can('lumen', nx.lumen) ? '' : ' no') + '">' + U.lum(nx.lumen) + '</span>'));
      const row = U.el('div', 'row');
      row.appendChild(UI.button('강화하기', '', () => tryUpgrade(api)));
      body.appendChild(row);
    } else body.appendChild(U.el('p', 'note', '드릴은 끝까지 강화했어요. 이제 3층 심층까지 마음껏 다닐 수 있어요.'));
    body.appendChild(U.el('div', 'sec', '오늘의 광맥'));
    LEVELS.forEach(function (L) {
      const open = data.tier >= Math.max(1, L.need),
        lt = open ? leftToday(L) : null;
      body.appendChild(U.el('div', 'item-row', '<span class="ico">' + (open ? '🪨' : '🔒') + '</span><span class="it"><b>' + U.esc(L.sub) + '</b><small>' + (open ? (lt[0] > 0 ? '아직 캘 수 있는 광맥이 있어요.' : '오늘은 다 캤어요. 내일 아침 다시 차올라요.') : U.esc(TIERS[L.need].name) + '이 있어야 내려갈 수 있어요.') + '</small></span><span class="stat">' + (open ? '남은 광맥 <b>' + lt[0] + '</b> / ' + lt[1] : '잠김') + '</span>'));
    });
    body.appendChild(U.el('p', 'note', '지금까지 캔 광맥: ' + U.fmt(data.total) + '개 · 강화 재료는 상점의 "몽땅 팔기"에서 빠져요.'));
  }
  function tryCraft(r, api) {
    const it = NG.item(r.id);
    if (r.mats.some(m => NG.inv.count(m[0]) < m[1])) {
      sfx('error');
      benchLine = '재료가 모자라슈. ' + U.josa(NG.item(r.mats[0][0]).name, '을', '를') + ' 더 캐 오슈.';
    } else if (!NG.wallet.can('lumen', r.lumen)) {
      sfx('error');
      benchLine = '루멘이 모자라슈. 광석을 좀 팔고 다시 오슈.';
    } else if (!NG.inv.canAdd(r.id, r.n)) {
      sfx('error');
      benchLine = '가방이 꽉 찼슈. 자리를 좀 비우고 오슈.';
      UI.toast('가방이 꽉 찼어!', { icon: '🎒' });
    } else {
      NG.wallet.spend('lumen', r.lumen, 'craft');
      r.mats.forEach(m => NG.inv.remove(m[0], m[1]));
      NG.inv.add(r.id, r.n, 'craft');
      sfx('mcraft');
      benchLine = '뚝딱, 다 됐슈. 옥상에 놓으면 근사할 거유.';
      UI.toast('뚝딱! ' + it.name + (r.n > 1 ? ' ' + r.n + (r.unit || '개') : '') + ' 완성.', { icon: it.icon });
    }
    api.refresh();
  }
  function renderCraft(body, api) {
    api.extra.innerHTML = '<span class="wal">' + U.lum(NG.state.lumen) + '</span>';
    body.appendChild(sayBox(benchLine || '캔 돌을 가져오면 옥상에 놓을 물건으로 깎아 주겠슈.'));
    RECIPES.forEach(function (r) {
      const it = NG.item(r.id),
        mats = r.mats.map(m => NG.item(m[0]).icon + ' ' + NG.item(m[0]).name + ' ' + NG.inv.count(m[0]) + '/' + m[1]).join(' · '),
        row = U.el('div', 'item-row', '<span class="ico">' + it.icon + '</span><span class="it"><b>' + U.esc(it.name) + (r.n > 1 ? ' ×' + r.n : '') + '</b><small>' + U.esc(mats) + ' · ' + U.lum(r.lumen) + '</small><small class="dim">' + U.esc(it.desc) + ' (가진 것 ' + NG.inv.count(r.id) + ')</small></span>'),
        acts = U.el('span', 'acts');
      const ok = !r.mats.some(m => NG.inv.count(m[0]) < m[1]) && NG.wallet.can('lumen', r.lumen);
      acts.appendChild(UI.button('만들기', 'small' + (ok ? '' : ' ghost'), () => tryCraft(r, api)));
      row.appendChild(acts);
      body.appendChild(row);
    });
    body.appendChild(U.el('p', 'note', '만든 자재는 가방에 들어가요. 건축 모드(B)에서 내 옥상에 놓을 수 있어요.'));
  }
  // 터치로 행동 버튼을 눌러 열면, 같은 터치의 '클릭'이 패널 바깥(배경)에 떨어져 곧바로 닫히는 것을 막음
  function guardBackdrop() {
    const layer = document.getElementById('panel-layer');
    if (!layer) return;
    let pressed = false;
    const pd = function () {
      pressed = true;
    };
    const ck = function (e) {
      if (e.target === layer && !pressed) e.stopImmediatePropagation();
      layer.removeEventListener('pointerdown', pd, true);
      layer.removeEventListener('click', ck, true);
    };
    layer.addEventListener('pointerdown', pd, true);
    layer.addEventListener('click', ck, true);
  }
  async function openBench() {
    if (!data.metForeman) await meetForeman();
    benchLine = '';
    UI.openPanel({
      id: 'minebench',
      title: '두더 반장의 작업대',
      icon: '🛠️',
      tabs: [
        { id: 'drill', label: '드릴 강화', render: renderDrill },
        { id: 'craft', label: '제작', render: renderCraft }
      ]
    });
    guardBackdrop();
  }

  // ================================================================== 화면에 얹는 글씨 스타일
  (function () {
    const st = document.createElement('style');
    st.textContent =
      '.mn-float{position:absolute;z-index:11;pointer-events:none;font-weight:900;font-size:15px;color:#fff;white-space:nowrap;text-shadow:0 2px 0 #0b0d1a,0 0 6px rgba(11,13,26,.9);transform:translate(-50%,-100%);animation:mn-up .74s ease-out forwards}' +
      '.mn-float.crit{font-size:24px;color:#ffe56b;text-shadow:0 2px 0 #7a3a00,0 0 10px rgba(255,160,60,.95)}' +
      '@keyframes mn-up{from{opacity:1;margin-top:0}70%{opacity:1}to{opacity:0;margin-top:-34px}}' +
      '.mn-say{display:flex;gap:10px;align-items:center;background:rgba(255,179,71,.12);border:1.5px solid rgba(255,179,71,.6);border-radius:12px;padding:8px 11px;margin:4px 0 8px;font-size:13.5px;line-height:1.5;word-break:keep-all}' +
      '.mn-say .who{font-size:26px;flex:0 0 auto}.mn-say b{color:#ffb347;font-size:12.5px}';
    document.head.appendChild(st);
  })();

  // ================================================================== 피처 등록
  function openCheck() {
    const s = NG.state;
    if (!s) return;
    if (s.day >= 3) {
      NG.flags.set('lm_mine', true);
      if (!data.told && !data.visited) {
        data.told = true;
        UI.toast('고철굴 안전 점검이 끝났대! 고철 마당 끝의 셔터가 열렸어.', { icon: '⛏️', ms: 4200 });
      }
    }
  }
  NG.features.register({
    id: 'mine',
    reset() {
      data = fresh();
      swing = null;
      lastHit = null;
      parts.length = 0;
      Object.keys(planCache).forEach(k => delete planCache[k]);
    },
    load(s) {
      if (!s || typeof s !== 'object') return;
      const d = fresh();
      d.tier = U.clamp(s.tier | 0, 0, 3);
      d.metForeman = !!s.metForeman || d.tier > 0;
      d.day = s.day | 0;
      ['mine1', 'mine2', 'mine3'].forEach(function (id) {
        if (s.broken && Array.isArray(s.broken[id])) d.broken[id] = s.broken[id].filter(n => typeof n === 'number');
        if (s.dmg && s.dmg[id] && typeof s.dmg[id] === 'object') Object.keys(s.dmg[id]).forEach(k => (d.dmg[id][k] = +s.dmg[id][k] || 0));
      });
      d.l3Count = s.l3Count | 0;
      d.relicFound = !!s.relicFound;
      d.total = s.total | 0;
      d.visited = !!s.visited;
      d.told = !!s.told;
      d.dexPaid = !!s.dexPaid;
      data = d;
    },
    save() {
      return data;
    },
    newDay() {
      dayCheck();
      openCheck();
      if (Z.cur && LV[Z.cur.id]) {
        layout(Z.cur);
        UI.toast('밤사이 광맥이 다시 차올랐다.', { icon: '✨' });
      }
    },
    update(dt) {
      if (swing) {
        swing.t -= dt;
        if (swing.t <= 0) {
          const sw = swing;
          swing = null;
          impact(sw);
        }
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.t += dt;
        if (p.t >= p.life) {
          parts.splice(i, 1);
          continue;
        }
        p.vy += 150 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      if (Z.cur && LV[Z.cur.id]) {
        dripT -= dt;
        if (dripT <= 0) {
          dripT = 2.6 + Math.random() * 4;
          const f = 1300 + Math.random() * 600;
          tone(f, 0.09, 'sine', 0.022, 0, f * 0.4);
          tone(f * 0.9, 0.07, 'sine', 0.01, 0.24, f * 0.36);
        }
      }
    },
    drawWorld() {
      const z = Z.cur;
      if (!z || !LV[z.id]) return;
      const p = NG.player;
      NG.render.addLight(p.x, p.y - 8, '#ffe6bd', data.tier >= 3 ? 64 : 52, 0.8); // 헤드램프
    },
    drawOverlay(ctx) {
      const z = Z.cur;
      if (!z || !LV[z.id]) return;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
        px(ctx, p.c, Math.round(p.x), Math.round(p.y), 1, 1);
      }
      ctx.globalAlpha = 1;
      if (lastHit && lastHit.until > NG.env.t && W.raw(z, lastHit.tx, lastHit.ty) === lastHit.o) {
        const o = lastHit.o,
          x = lastHit.tx * T + 1,
          y = lastHit.ty * T - 3,
          w = Math.max(1, Math.round((12 * Math.max(0, o.hp)) / o.max));
        px(ctx, '#0b0d1a', x, y, 14, 4);
        px(ctx, '#3a3050', x + 1, y + 1, 12, 2);
        px(ctx, ORES[o.ore].c, x + 1, y + 1, w, 2);
      }
    },
    onAction(t) {
      if (t.type === 'landmark' && t.id === 'mine') {
        if (NG.state.day < 3) {
          sfx('ui');
          UI.say(null, "셔터에 '안전 점검 중' 딱지가 붙어 있어.");
          return true;
        }
        NG.flags.set('lm_mine', true);
        Z.travel('mine1', 'in');
        return true;
      }
      return false;
    }
  });

  NG.events.on('game:start', function () {
    const s = NG.state;
    if (!s) return;
    for (let i = NG.npcs.length - 1; i >= 0; i--) if (NG.npcs[i].id === 'dudeo') NG.npcs.splice(i, 1);
    NG.npcs.push(makeForeman());
    // 드릴 열쇠 아이템과 깃발을 저장된 단계에 맞춤
    TIERS.forEach(function (t, i) {
      if (!t.id) return;
      if (i === data.tier) s.keys[t.id] = true;
      else delete s.keys[t.id];
    });
    NG.flags.set('drill', data.tier);
    dayCheck();
    openCheck();
    syncReqPools();
    addResidentLines();
    if (Z.cur && LV[Z.cur.id]) layout(Z.cur);
  });
  NG.events.on('dex:new', function (e) {
    if (e.cat === 'ore') syncReqPools();
  });
  NG.events.on('dex:complete', function (e) {
    if (e.cat !== 'ore' || data.dexPaid) return;
    data.dexPaid = true;
    NG.wallet.add('spark', 30, 'dex');
    UI.toast("도감 '광물' 완성! 스파크 30 획득", { icon: '⚡', ms: 3600 });
  });
  NG.shop.addNotice(function () {
    if (!NG.state) return null;
    const r = reserved().filter(id => NG.inv.count(id) > 0);
    return r.length ? '⛏️ 드릴 강화 재료(' + r.map(id => NG.item(id).name).join(', ') + ')는 "몽땅 팔기"에서 빼 뒀어요. 하나씩은 팔 수 있어요.' : null;
  });
})();
