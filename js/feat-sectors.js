// 반짝골 일기 — feat-sectors.js : 바깥 구역 — 깜빡 셔틀 매표소(띠링)와 다섯 구역(안개 습지·유리 사막·서버 설원·포자 정원·고철 산호섬),
// 구역마다 다른 물고기·버그·채집물(도감 '바깥 구역' 20종), 하루 한 번 보물 캡슐, 막차(새벽 2시) 규칙
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    T = NG.T,
    W = NG.world,
    Z = NG.zones,
    G = NG.gfx,
    px = G.px,
    UI = NG.ui,
    D = NG.data,
    PAL = NG.PAL;
  const sfx = n => NG.audio && NG.audio.sfx(n);
  const TIRING = { name: '띠링', pitch: 900, color: 'cyan' };
  const FARE_ANY = 25,
    FARE_PICK = 40,
    MAX_TICKETS = 3,
    ZW = 20,
    ZH = 14,
    STOP = { tx: 9, ty: 11 };

  // ================================================================== 구역 목록
  const SECTORS = [
    {
      id: 'sec_marsh', key: 'marsh', n: 1, name: '안개 습지', icon: '🌫️', color: '#7bd88f', edge: 'SM_EDGE', plat: 'SEC_PLAT',
      pick: 'sp_lotus', nPick: 4, piece: 'dx_reedlamp', bugs: ['sb_diver'], water: true,
      desc: '옅은 안개가 깔린 연못 마을',
      sign: '「안개 습지」 연못가에는 형광 연꽃이 피고, 물가에는 물방개봇이 기어다닌다. 밤 연못에는 등불 아귀가 떠오른다고 한다.'
    },
    {
      id: 'sec_dune', key: 'dune', n: 2, name: '유리 사막', icon: '🏜️', color: '#9fe8ff', edge: 'SD_EDGE', plat: 'SEC_PLAT',
      pick: 'sp_bead', nPick: 4, piece: 'dx_cactus', bugs: ['sb_scorpion', 'sb_dragonfly'], water: false,
      desc: '보랏빛 모래와 유리 결정의 땅',
      sign: '「유리 사막」 모래 속에 유리구슬이 묻혀 있다. 부서진 태양광판을 두드리면 전지 조각이 떨어진다. 전갈은 해가 떠 있을 때만 나온다.'
    },
    {
      id: 'sec_snow', key: 'snow', n: 3, name: '서버 설원', icon: '❄️', color: '#35e0d0', edge: 'SS_EDGE', plat: 'SEC_PLAT',
      pick: 'sp_coolant', nPick: 4, piece: 'dx_snowserver', bugs: ['sb_moth'], water: true,
      desc: '눈에 묻힌 서버들이 깜빡이는 벌판',
      sign: '「서버 설원」 얼어붙은 호수의 얼음 구멍에서 낚시를 할 수 있다. 눈에 묻힌 서버 랙 곁에는 냉각 결정이 맺힌다.'
    },
    {
      id: 'sec_spore', key: 'spore', n: 4, name: '포자 정원', icon: '🍄', color: '#ff4fa3', edge: 'SP_OUT', plat: 'SEC_PLAT',
      pick: null, nPick: 0, piece: 'dx_mstool', bugs: ['sb_glow', 'sb_beetle'], water: false,
      desc: '왕버섯이 자라는 유리 온실',
      sign: '「포자 정원」 갓이 환하게 빛나는 왕버섯을 흔들면 야광 버섯이 떨어진다. 포자 모판에서는 달버섯 포자를 얻을 수 있다.'
    },
    {
      id: 'sec_reef', key: 'reef', n: 5, name: '고철 산호섬', icon: '🏝️', color: '#ff7a8a', edge: 'SR_DEEP', plat: 'SR_PIER',
      pick: 'sp_conch', nPick: 4, piece: 'dx_corallamp', bugs: [], water: true,
      desc: '얕은 바다에 둘러싸인 모래섬',
      sign: '「고철 산호섬」 섬을 둘러싼 얕은 바다 어디서나 낚시를 할 수 있다. 물가 모래밭에서는 소라 스피커를 주울 수 있다.'
    }
  ];
  const SEC = {};
  SECTORS.forEach(s => (SEC[s.id] = s));
  const MUSH = [[4, 3], [8, 6], [13, 3], [15, 8], [5, 9]],
    BEDS = [[11, 9], [16, 4]],
    WRECKS = [[4, 9], [15, 3]],
    RACKS = [[3, 3], [16, 5], [4, 10], [15, 10]];

  // ================================================================== 아이템 (도감 '바깥 구역' 20종)
  const items = [];
  const add = (sec, id, name, icon, cat, sell, extra) =>
    items.push(Object.assign({ id: id, name: name, icon: icon, cat: cat, sell: sell, dex: 'sector', sector: sec, loot: true }, extra || {}));
  // 안개 습지
  add('marsh', 'sf_loach', '안개 미꾸라지', '🪱', 'fish', 90, { loc: 'sec_marsh', when: 'any', rar: 'c', desc: '안개 속을 미끄러지듯 헤엄치는 미꾸라지. 잡아도 손에서 쏙쏙 빠져나간다.' });
  add('marsh', 'sf_angler', '등불 아귀', '🔦', 'fish', 650, { loc: 'sec_marsh', when: 'night', rar: 'r', desc: '이마에 작은 등불을 달고 다니는 아귀. 밤 연못에서 불빛이 깜빡이면 이 녀석이다.' });
  add('marsh', 'sb_diver', '물방개봇', '🫧', 'bug', 120, { when: 'any', area: ['안개 습지 물가'], alert: 28, flee: 30, w: 10, glow: '#39e6d0', desc: '물가를 뽀글뽀글 기어다니는 물방개 로봇. 느긋해서 살금살금 다가가면 쉽게 잡힌다.' });
  add('marsh', 'sp_lotus', '형광 연꽃', '🪷', 'sector', 80, { color: '#ff8ad0', hint: '안개 습지 · 연못 가장자리', desc: '안개 속에서 은은하게 빛나는 연꽃. 물가에 서서 손을 뻗으면 딸 수 있다.' });
  // 유리 사막
  add('dune', 'sb_scorpion', '태양광 전갈', '🦂', 'bug', 180, { when: 'day', area: ['유리 사막'], alert: 40, flee: 85, w: 10, glow: '#ffb347', desc: '등에 작은 태양광판을 지고 다니는 전갈. 해가 떠 있을 때만 움직이고, 무척 빠르다.' });
  add('dune', 'sb_dragonfly', '유리 잠자리', '🪰', 'bug', 150, { when: 'any', area: ['유리 사막'], alert: 36, flee: 58, w: 12, fly: true, glow: '#9fe8ff', desc: '유리 날개가 빛을 받으면 무지갯빛으로 반짝이는 잠자리.' });
  add('dune', 'sp_bead', '모래 유리구슬', '🧿', 'sector', 60, { color: '#9fe8ff', hint: '유리 사막 · 모래 위', desc: '모래가 햇볕에 녹았다 굳은 유리구슬. 속에 작은 무지개가 들어 있다.' });
  add('dune', 'sp_cell', '태양 전지 조각', '☀️', 'sector', 110, { color: '#ffe56b', hint: '유리 사막 · 부서진 태양광판', desc: '부서진 태양광판에서 떨어진 조각. 아직도 따뜻하다.' });
  // 서버 설원
  add('snow', 'sf_smelt', '얼음 빙어칩', '❄️', 'fish', 100, { loc: 'sec_snow', when: 'any', rar: 'c', desc: '얼음 구멍 아래를 떼 지어 다니는 빙어. 비늘이 메모리칩처럼 반짝인다.' });
  add('snow', 'sf_whale', '서리 고래봇', '🐋', 'fish', 800, { loc: 'sec_snow', when: 'any', rar: 'r', desc: '손바닥만 한 꼬마 고래 로봇. 등에서 찬 김을 퐁퐁 뿜는다.' });
  add('snow', 'sb_moth', '눈송이 나방', '🌨️', 'bug', 160, { when: 'any', area: ['서버 설원'], alert: 36, flee: 58, w: 10, fly: true, glow: '#ffffff', desc: '눈송이처럼 하얗고 폭신한 나방. 눈 위에 내려앉으면 구별이 안 된다.' });
  add('snow', 'sp_coolant', '냉각 결정', '🧊', 'sector', 95, { color: '#8fd8ff', hint: '서버 설원 · 서버 랙 곁', desc: '서버를 식히던 냉각수가 얼어붙은 결정. 쥐고 있으면 손이 시리다.' });
  // 포자 정원
  add('spore', 'sb_glow', '포자 반딧불', '💫', 'bug', 130, { when: 'any', area: ['포자 정원'], alert: 32, flee: 58, w: 16, fly: true, glow: '#ffe56b', desc: '포자를 먹고 노랗게 빛나는 반딧불. 온실 안을 둥둥 떠다닌다.' });
  add('spore', 'sb_beetle', '버섯 딱정봇', '🐛', 'bug', 210, { when: 'any', area: ['포자 정원 왕버섯 곁'], alert: 44, flee: 85, w: 9, glow: '#ff4fa3', desc: '등딱지가 버섯갓처럼 생긴 딱정벌레 로봇. 왕버섯 곁에 숨어 있고 무척 빠르다.' });
  add('spore', 'sp_shroom', '야광 버섯', '🍄', 'sector', 70, { color: '#35e0d0', hint: '포자 정원 · 왕버섯을 흔든다', desc: '어둠 속에서 빛나는 버섯. 왕버섯을 흔들면 톡톡 떨어진다.' });
  add('spore', 'sc_moon', '달버섯', '🌕', 'crop', 300, { color: '#ffe9a8', desc: '보름달처럼 둥글고 노란 버섯. 포자를 화분칸에 심고 사흘을 기다리면 열린다.' });
  // 고철 산호섬
  add('reef', 'sf_clown', '산호 광대봇', '🪸', 'fish', 110, { loc: 'sec_reef', when: 'any', rar: 'c', desc: '산호 사이를 들락거리는 줄무늬 로봇 물고기. 장난을 좋아한다.' });
  add('reef', 'sf_ray', '톱니 가오리', '🦈', 'fish', 260, { loc: 'sec_reef', when: 'any', rar: 'u', desc: '가장자리가 톱니처럼 생긴 가오리. 모래 바닥을 스르륵 미끄러진다.' });
  add('reef', 'sf_jelly', '등대 해파리', '🪼', 'fish', 750, { loc: 'sec_reef', when: 'night', rar: 'r', desc: '밤바다를 등대처럼 밝히는 해파리. 멀리서도 빛이 보인다.' });
  add('reef', 'sp_conch', '소라 스피커', '🐚', 'sector', 85, { color: '#ffc8a8', hint: '고철 산호섬 · 물가 모래밭', desc: '귀에 대면 파도 소리 대신 옛 노래가 흘러나오는 소라.' });
  NG.addItems(items);
  NG.addItems([
    { id: 'ss_moon', name: '달버섯 포자', icon: '🌑', cat: 'seed', sell: 45, buy: 90, seed: { crop: 'sc_moon', days: 3 }, desc: '화분칸에 심으면 3일 뒤 달버섯을 수확. 포자 정원의 포자 모판에서 얻는다.' },
    {
      id: 't_shuttle', name: '셔틀 티켓', icon: '🎫', cat: 'ticket', sell: 0, buy: FARE_ANY, nosell: true,
      desc: '깜빡 셔틀을 한 번 탈 수 있는 표. 어느 구역에 닿을지는 타 봐야 안다. (매표소에 3장까지 맡겨 둔다)',
      onBuy(it, n) {
        addTicket(n || 1, 'buy');
      },
      soldOut: () => !NG.state || data.tickets >= MAX_TICKETS
    }
  ]);
  // 캡슐에서만 나오는 구역 한정 장식 5종
  const deco = (id, name, icon, art, glow, desc) =>
    NG.addItems([{ id: id, name: name, icon: icon, cat: 'decor', sell: 150, buy: 300, score: 25, place: Object.assign({ type: glow ? 'neon' : 'furn', solid: true, art: art }, glow ? { glow: glow } : {}), desc: desc }]);
  deco('dx_reedlamp', '갈대 등불', '🎋', 'sec_reedlamp', { c: 'green', r: 34 }, '갈대 사이에 초록 등을 매단 장식. 안개 습지의 보물 캡슐에서만 나온다.');
  deco('dx_cactus', '유리 선인장', '🌵', 'sec_cactus', null, '유리로 빚은 선인장. 물은 안 줘도 된다. 유리 사막의 보물 캡슐에서만 나온다.');
  deco('dx_snowserver', '눈사람 서버', '⛄', 'sec_snowserver', { c: 'cyan', r: 30 }, '배에서 LED가 깜빡이는 눈사람. 서버 설원의 보물 캡슐에서만 나온다.');
  deco('dx_mstool', '왕버섯 스툴', '💺', 'sec_mstool', { c: 'pink', r: 28 }, '앉으면 폭신한 버섯 의자. 포자 정원의 보물 캡슐에서만 나온다.');
  deco('dx_corallamp', '산호 조명', '🪔', 'sec_corallamp', { c: 'warm', r: 34 }, '가지 끝에 불이 켜지는 산호. 고철 산호섬의 보물 캡슐에서만 나온다.');

  UI.CAT.sector = '바깥 특산';
  UI.CAT.ticket = '티켓';
  NG.dex.addCategory({ id: 'sector', name: '바깥 구역', icon: '🚌' });
  SECTORS.forEach(s => (D.locName[s.id] = s.name));
  if (D.residents && D.residents.halmae) {
    D.residents.halmae.likeIds.push('sp_lotus');
    D.residents.halmae.likeHint += ' 형광 연꽃도 반긴다.';
  }
  if (D.landmarkLines) D.landmarkLines.shuttle = ['바깥 구역으로 가는 셔틀 정류장이다.', '정류장 불이 꺼져 있어. 가로등이 켜지면 셔틀도 다닌대.'];

  // ================================================================== 저장 데이터
  const fresh = () => ({ tickets: 0, visited: {}, last: null, day: 0, taken: {}, capsule: {}, owned: [], met: false, dexPaid: false, told: false });
  let data = fresh(),
    trip = null, // 이번 나들이 수확 집계 { id, n, val }
    prints = [], // 설원 발자국
    bugT = 15,
    ambT = 5,
    stepT = 0,
    view = { mode: 'main', line: '' };

  function ensureDay() {
    const s = NG.state;
    if (!s || data.day === s.day) return;
    data.day = s.day;
    data.taken = {};
    data.capsule = {};
  }
  const taken = sid => data.taken[sid] || (data.taken[sid] = []);
  const has = (sid, k) => taken(sid).indexOf(k) >= 0;
  const mark = (sid, k) => {
    if (!has(sid, k)) taken(sid).push(k);
  };
  const wreckHits = (sid, i) => taken(sid).filter(k => k.indexOf('w' + i + '_') === 0).length;
  const hasFeat = id => !!NG.features.get(id);
  // 운행 조건: 가로등 프로젝트(lamps). 프로젝트 기능이 빠진 판에서는 3일차부터 다님
  const isOpen = () => !!NG.state && (NG.flags.has('lamps') || (!hasFeat('projects') && NG.state.day >= 3));
  const reefOpen = () => NG.flags.has('pier') || !hasFeat('projects');
  const inSector = () => (Z.cur && SEC[Z.cur.id] ? SEC[Z.cur.id] : null);
  const dayRng = (day, salt) => U.rng((U.hash(NG.SEED, day, salt) * 4294967296) >>> 0);

  function addTicket(n, source) {
    data.tickets = Math.min(9, (data.tickets | 0) + (n || 1));
    if (source !== 'quiet')
      UI.toast('셔틀 티켓 ×' + (n || 1) + ' — 정류장 매표소에 맡겨 뒀어요. (보유 ' + data.tickets + '장)', { icon: '🎫', ms: 3200 });
    if (UI.panelId() === 'shuttle') UI.refreshPanel();
    return data.tickets;
  }

  // ================================================================== 타일
  const TA = (name, def) => NG.tiles.add(name, def);
  const speck = (g, rnd, cols, n) => {
    for (let i = 0; i < n; i++) px(g, cols[Math.floor(rnd() * cols.length)], Math.floor(rnd() * 16), Math.floor(rnd() * 16));
  };
  const water = (base, hi, n) =>
    function (g, v, f, rnd) {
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
  const planks = (base, hi, lo) =>
    function (g, v) {
      px(g, lo, 0, 0, 16, 16);
      for (let y = 0; y < 16; y += 4) {
        px(g, base, 0, y, 16, 3);
        px(g, hi, 0, y, 16, 1);
        px(g, lo, (v * 5 + y * 3) % 13 + 1, y + 1, 1, 1);
      }
      px(g, lo, 5 + v * 2, 0, 1, 3);
      px(g, lo, 11 - v * 2, 8, 1, 3);
    };
  TA('SEC_PLAT', {
    walk: true,
    draw(g, v) {
      px(g, '#2a2e48', 0, 0, 16, 16);
      px(g, '#454b6e', 1, 1, 14, 14);
      px(g, '#565c80', 1, 1, 14, 1);
      px(g, '#3a3f5c', 1, 14, 14, 1);
      for (let y = 4; y < 14; y += 4) for (let x = 3 + (y % 8 ? 0 : 2); x < 14; x += 4) px(g, '#5f668c', x, y, 2, 1);
      px(g, v % 2 ? PAL.yellow : PAL.cyan, 7, 7, 2, 2);
    }
  });
  // ---- 안개 습지
  const grassDraw = base =>
    function (g, v, f, rnd) {
      px(g, base, 0, 0, 16, 16);
      speck(g, rnd, ['#35604f', '#244039', '#244039'], 11);
      for (let i = 0; i < 3; i++) {
        const x = Math.floor(rnd() * 14),
          y = 2 + Math.floor(rnd() * 12);
        px(g, '#3f7a5e', x, y, 1, 2);
        px(g, '#3f7a5e', x + 1, y + 1, 1, 1);
      }
      if (v === 2) {
        px(g, '#7bd88f', 5, 6);
        px(g, '#d8ffe6', 5, 5);
      }
      if (v === 3) {
        px(g, '#24555c', 4, 8, 8, 3);
        px(g, '#24555c', 6, 7, 5, 5);
        px(g, '#3f8088', 6, 8, 3, 1);
      }
    };
  TA('SM_GRASS', { walk: true, draw: grassDraw('#2b4a44') });
  TA('SM_MOSS', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, '#35604f', 0, 0, 16, 16);
      speck(g, rnd, ['#3f7a5e', '#2b4a44', '#2f5648'], 13);
      if (v === 1) px(g, '#7bd88f', 10, 4);
      if (v === 3) {
        px(g, '#b48cff', 6, 9);
        px(g, '#e8dcff', 6, 8);
      }
    }
  });
  const marshWater = water('#1d4a55', '#2f7078', 4);
  TA('SM_WATER', {
    walk: false,
    water: true,
    loc: 'sec_marsh',
    anim: true,
    draw(g, v, f, rnd) {
      marshWater(g, v, f, rnd);
      if (v === 3) {
        px(g, '#2f7a5a', 8, 4 + f, 5, 3);
        px(g, '#3d9a70', 9, 4 + f, 3, 1);
        px(g, '#1d4a55', 10, 5 + f, 1, 1);
      }
    }
  });
  TA('SM_BOARD', { walk: true, draw: planks('#7a6650', '#96806a', '#4f4234') });
  TA('SM_REED', {
    walk: false,
    anim: true,
    draw(g, v, f, rnd) {
      grassDraw('#2b4a44')(g, 0, f, rnd);
      for (let i = 0; i < 5; i++) {
        const x = 1 + i * 3 + ((v + i) % 2),
          h = 9 + ((i * 5 + v * 3) % 5),
          sw = f ? (i % 2 ? 1 : -1) : 0;
        px(g, '#3f8a5a', x, 16 - Math.ceil(h / 2), 1, Math.ceil(h / 2));
        px(g, '#7bd88f', x + sw, 16 - h, 1, Math.floor(h / 2));
        if ((i + v) % 2 === 0) px(g, '#b5653a', x + sw, 15 - h, 1, 3);
        else px(g, '#c8ffd8', x + sw, 15 - h, 1, 1);
      }
    }
  });
  TA('SM_EDGE', {
    walk: false,
    draw(g, v, f, rnd) {
      px(g, '#132b28', 0, 0, 16, 16);
      for (let i = 0; i < 5; i++) {
        const x = Math.floor(rnd() * 12),
          y = Math.floor(rnd() * 12);
        px(g, '#1c4038', x, y + 1, 6, 4);
        px(g, '#1c4038', x + 1, y, 4, 6);
        px(g, '#27584a', x + 1, y + 1, 3, 2);
      }
      if (v === 3) px(g, '#7bd88f', 7, 7);
      if (v === 1) px(g, '#39e6d0', 11, 4);
    }
  });
  // ---- 유리 사막
  TA('SD_SAND', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, '#5a4a6a', 0, 0, 16, 16);
      speck(g, rnd, ['#6d5a7c', '#4d3f5c', '#64527a'], 9);
      px(g, '#4d3f5c', 2 + v * 2, 5, 7, 1);
      px(g, '#6d5a7c', 3 + v * 2, 4, 5, 1);
      px(g, '#4d3f5c', 8 - v * 2, 12, 6, 1);
      if (v === 3) {
        px(g, '#5fb8d8', 7, 8, 2, 3);
        px(g, '#9fe8ff', 7, 8, 1, 2);
        px(g, '#e8fbff', 7, 7, 1, 1);
      }
    }
  });
  TA('SD_ALT', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, '#64527a', 0, 0, 16, 16);
      speck(g, rnd, ['#6d5a7c', '#7c6a8c', '#5a4a6a'], 12);
      px(g, '#7c6a8c', 1 + v * 3, 9, 6, 1);
      if (v === 3) px(g, '#9fe8ff', 11, 5);
    }
  });
  TA('SD_RIDGE', {
    walk: false,
    draw(g, v, f, rnd) {
      px(g, '#5a4a6a', 0, 0, 16, 16);
      px(g, '#3c3050', 0, 3, 16, 11);
      px(g, '#8a769a', 0, 2, 16, 1);
      px(g, '#6d5a7c', 0, 3, 16, 2);
      px(g, '#8a769a', 2 + v * 3, 1, 5, 1);
      px(g, '#2c2240', 0, 12, 16, 2);
      speck(g, rnd, ['#4a3c60', '#332846'], 8);
      if (v !== 0) {
        px(g, '#5fb8d8', 4 + v * 2, 5, 2, 5);
        px(g, '#9fe8ff', 4 + v * 2, 5, 1, 4);
        px(g, '#e8fbff', 4 + v * 2, 4, 1, 1);
      }
    }
  });
  TA('SD_EDGE', {
    walk: false,
    draw(g, v, f, rnd) {
      px(g, '#2c2240', 0, 0, 16, 16);
      px(g, '#3c3050', 0, 4, 16, 1);
      px(g, '#3c3050', 0, 10, 16, 1);
      px(g, '#221a34', 0, 5, 16, 1);
      px(g, '#221a34', 0, 11, 16, 1);
      speck(g, rnd, ['#3c3050', '#241c36'], 8);
      if (v === 3 || v === 1) {
        const x = 3 + v * 2;
        px(g, '#3f8aa8', x, 3, 3, 9);
        px(g, '#9fe8ff', x, 3, 1, 8);
        px(g, '#e8fbff', x, 2, 1, 1);
      }
    }
  });
  // ---- 서버 설원
  TA('SS_SNOW', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, '#cfe3f2', 0, 0, 16, 16);
      speck(g, rnd, ['#b5cfe6', '#ffffff', '#e4f0fa', '#e4f0fa'], 9);
      if (v === 3) {
        px(g, '#b5cfe6', 4, 9, 8, 2);
        px(g, '#ffffff', 4, 8, 7, 1);
      }
      if (v === 1) px(g, '#a3c0dc', 10, 5, 3, 1);
    }
  });
  TA('SS_ALT', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, '#c0d8ec', 0, 0, 16, 16);
      speck(g, rnd, ['#cfe3f2', '#a8c4de', '#b5cfe6'], 12);
      px(g, '#a8c4de', 2 + v * 3, 11, 5, 1);
    }
  });
  const iceDraw = function (g, v, f, rnd) {
    px(g, '#8fc3e8', 0, 0, 16, 16);
    for (let i = 0; i < 3; i++) {
      const x = Math.floor(rnd() * 10),
        y = Math.floor(rnd() * 12) + 1;
      px(g, '#b8dcf4', x, y + 2, 3, 1);
      px(g, '#b8dcf4', x + 3, y + 1, 2, 1);
      px(g, '#b8dcf4', x + 5, y, 2, 1);
    }
    if (v === 3) {
      px(g, '#6fa8d4', 3, 6, 4, 1);
      px(g, '#6fa8d4', 7, 7, 3, 1);
      px(g, '#6fa8d4', 10, 8, 3, 1);
      px(g, '#6fa8d4', 7, 8, 1, 4);
    }
    if (v === 1) px(g, '#ffffff', 11, 3);
  };
  TA('SS_ICE', { walk: true, draw: iceDraw });
  TA('SS_HOLE', {
    walk: false,
    water: true,
    loc: 'sec_snow',
    anim: true,
    draw(g, v, f, rnd) {
      iceDraw(g, 0, f, rnd);
      px(g, '#e8f6ff', 3, 3, 10, 10);
      px(g, '#e8f6ff', 2, 5, 12, 6);
      px(g, '#17325c', 4, 4, 8, 8);
      px(g, '#17325c', 3, 6, 10, 4);
      px(g, '#24508a', 5, 5 + f, 4, 1);
      px(g, '#3a78b8', 8, 9 - f, 3, 1);
      px(g, '#6fa8d4', 4, 11, 8, 1);
    }
  });
  TA('SS_EDGE', {
    walk: false,
    draw(g, v, f, rnd) {
      px(g, '#a8c2dc', 0, 0, 16, 16);
      speck(g, rnd, ['#bcd2e8', '#94b0cc'], 8);
      if (v === 3) {
        px(g, '#2a3350', 4, 3, 8, 11);
        px(g, '#3a4670', 4, 3, 8, 1);
        px(g, '#151936', 6, 6, 4, 1);
        px(g, '#151936', 6, 9, 4, 1);
        px(g, '#35e0d0', 10, 6);
        px(g, '#e8f6ff', 3, 1, 10, 3);
        px(g, '#cfe3f2', 2, 12, 12, 4);
      } else {
        const x = 3 + v * 3;
        px(g, '#27405a', x + 2, 2, 2, 3);
        px(g, '#27405a', x + 1, 5, 4, 3);
        px(g, '#27405a', x, 8, 6, 4);
        px(g, '#1c2f44', x + 2, 12, 2, 2);
        px(g, '#e8f6ff', x + 2, 1, 2, 2);
        px(g, '#e8f6ff', x + 1, 5, 3, 1);
        px(g, '#e8f6ff', x, 8, 4, 1);
      }
    }
  });
  // ---- 포자 정원
  TA('SP_SOIL', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, '#2a2338', 0, 0, 16, 16);
      speck(g, rnd, ['#3a2f4d', '#221c2e', '#322a44'], 11);
      if (v === 2) {
        px(g, '#ff4fa3', 5, 7, 3, 1);
        px(g, '#f4e3c8', 6, 8, 1, 2);
      }
      if (v === 3) {
        px(g, '#35e0d0', 9, 5, 3, 1);
        px(g, '#f4e3c8', 10, 6, 1, 2);
        px(g, '#ffe56b', 4, 11);
      }
    }
  });
  TA('SP_ALT', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, '#342a48', 0, 0, 16, 16);
      speck(g, rnd, ['#3a2f4d', '#453958', '#2a2338'], 13);
      if (v === 1) px(g, '#35e0d0', 4, 10);
      if (v === 3) px(g, '#b48cff', 11, 6);
    }
  });
  TA('SP_GLASS', {
    walk: false,
    draw(g, v) {
      px(g, '#22343c', 0, 0, 16, 16);
      px(g, '#4a6f7a', 1, 1, 14, 12);
      px(g, '#5c8794', 1, 1, 14, 1);
      px(g, '#22343c', 7, 0, 2, 14);
      px(g, '#7fb0bc', 2 + v, 3, 1, 4);
      px(g, '#7fb0bc', 3 + v, 2, 1, 2);
      px(g, '#7fb0bc', 10 + (v % 2), 6, 1, 4);
      px(g, '#3d5f6a', 1, 10, 6, 3);
      px(g, '#3d5f6a', 9, 10, 6, 3);
      px(g, '#162228', 0, 14, 16, 2);
      if (v === 3) {
        px(g, '#7bd88f', 3, 9, 2, 3);
        px(g, '#56b088', 12, 8, 1, 4);
      }
    }
  });
  TA('SP_OUT', {
    walk: false,
    draw(g, v, f, rnd) {
      px(g, '#0d0b18', 0, 0, 16, 16);
      speck(g, rnd, ['#151226', '#1a1630'], 6);
      if (v === 3) px(g, '#5a4a8a', 6, 7);
      if (v === 1) px(g, '#2c5a66', 11, 4);
    }
  });
  // ---- 고철 산호섬
  TA('SR_SAND', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, '#d9c79a', 0, 0, 16, 16);
      speck(g, rnd, ['#c9b584', '#e6d8b0', '#cfbc8c'], 10);
      if (v === 3) {
        px(g, '#ff9aa8', 6, 8, 3, 2);
        px(g, '#ffd0d6', 6, 8, 1, 1);
      }
      if (v === 1) px(g, '#b8a474', 9, 5, 4, 1);
    }
  });
  TA('SR_ALT', {
    walk: true,
    draw(g, v, f, rnd) {
      px(g, '#cfbc8c', 0, 0, 16, 16);
      speck(g, rnd, ['#c9b584', '#d9c79a', '#bca878'], 12);
      px(g, '#bca878', 2 + v * 3, 10, 6, 1);
      if (v === 3) px(g, '#8a8fa8', 10, 4, 2, 1);
    }
  });
  const shallow = water('#2a8fa8', '#5fc4d6', 4);
  TA('SR_SHALLOW', {
    walk: false,
    water: true,
    loc: 'sec_reef',
    anim: true,
    draw(g, v, f, rnd) {
      shallow(g, v, f, rnd);
      if (v === 3) {
        px(g, '#3da3b8', 4, 11, 7, 1);
        px(g, '#ff9aa8', 10, 5, 2, 2);
      }
    }
  });
  TA('SR_DEEP', { walk: false, water: true, loc: 'sec_reef', anim: true, draw: water('#1c6a8a', '#2f8fae', 3) });
  TA('SR_PIER', { walk: true, draw: planks('#8f7a62', '#a8937a', '#5f4f3e') });

  // ================================================================== 그림: 바닥 아이콘·버그·소품
  const sparkle = (c, x, y, t, seed) => {
    const k = Math.floor(t * 3 + seed) % 5;
    if (k === 0) px(c, '#ffffff', x, y, 1, 1);
    else if (k === 1) {
      px(c, '#ffffff', x - 1, y, 3, 1);
      px(c, '#ffffff', x, y - 1, 1, 3);
    }
  };
  const ICONS = {
    sp_lotus(c, x, y, it, t) {
      const b = Math.round(Math.sin(t * 2 + x) * 0.6);
      px(c, '#2f7a5a', x + 3, y + 9, 10, 4);
      px(c, '#2f7a5a', x + 4, y + 8, 8, 6);
      px(c, '#3d9a70', x + 4, y + 9, 7, 1);
      px(c, '#ff6ab8', x + 5, y + 5 + b, 6, 4);
      px(c, '#ff8ad0', x + 4, y + 6 + b, 8, 2);
      px(c, '#ffd0ee', x + 6, y + 4 + b, 4, 3);
      px(c, '#ffe56b', x + 7, y + 6 + b, 2, 2);
    },
    sp_bead(c, x, y) {
      px(c, '#5fb8d8', x + 5, y + 8, 6, 5);
      px(c, '#9fe8ff', x + 6, y + 7, 4, 7);
      px(c, '#5fb8d8', x + 6, y + 13, 4, 1);
      px(c, '#ffffff', x + 6, y + 8, 2, 2);
      px(c, PAL.pink, x + 8, y + 11, 1, 1);
      px(c, PAL.yellow, x + 9, y + 10, 1, 1);
    },
    sp_cell(c, x, y) {
      px(c, '#1c2a5c', x + 4, y + 7, 8, 6);
      px(c, '#3b6fd6', x + 4, y + 7, 8, 1);
      px(c, '#9fe8ff', x + 7, y + 8, 1, 5);
      px(c, '#3b6fd6', x + 4, y + 10, 8, 1);
      px(c, '#0e1226', x + 11, y + 11, 1, 2);
      px(c, PAL.yellow, x + 10, y + 5, 2, 2);
    },
    sp_coolant(c, x, y) {
      px(c, '#5fa8e0', x + 4, y + 10, 2, 4);
      px(c, '#8fd8ff', x + 6, y + 4, 3, 10);
      px(c, '#c8f0ff', x + 6, y + 4, 1, 9);
      px(c, '#8fd8ff', x + 9, y + 8, 3, 6);
      px(c, '#c8f0ff', x + 9, y + 8, 1, 5);
      px(c, '#ffffff', x + 7, y + 3, 1, 1);
    },
    sp_shroom(c, x, y) {
      px(c, '#f4e3c8', x + 7, y + 10, 2, 4);
      px(c, '#35e0d0', x + 4, y + 7, 8, 3);
      px(c, '#35e0d0', x + 5, y + 6, 6, 1);
      px(c, '#c8fff5', x + 5, y + 7, 2, 1);
      px(c, '#ffffff', x + 9, y + 8, 1, 1);
      px(c, '#1f9a8c', x + 4, y + 10, 8, 1);
    },
    sp_conch(c, x, y) {
      px(c, '#ffc8a8', x + 4, y + 8, 8, 5);
      px(c, '#ffe2d0', x + 5, y + 7, 5, 2);
      px(c, '#e89a8a', x + 9, y + 6, 3, 3);
      px(c, '#ff7a8a', x + 10, y + 5, 2, 2);
      px(c, '#c96a6a', x + 5, y + 11, 4, 1);
      px(c, '#ffffff', x + 5, y + 8, 2, 1);
    },
    ss_moon(c, x, y) {
      px(c, '#3a2f4d', x + 5, y + 8, 6, 5);
      px(c, '#ffe9a8', x + 6, y + 9, 2, 2);
      px(c, '#ffe9a8', x + 9, y + 11, 1, 1);
      px(c, '#fff7d0', x + 8, y + 9, 1, 1);
    }
  };
  Object.keys(ICONS).forEach(id => G.addPickupIcon(id, ICONS[id]));

  // 버그 그림: 코어 G.drawBug 에는 종을 덧붙일 자리가 없어 감싸서 우리 종만 처리
  const BUGART = {
    sb_diver(p, f) {
      p('#1f6f78', -3, -2, 6, 4);
      p('#39e6d0', -2, -2, 4, 1);
      p('#0e3a40', -3, 1, 6, 1);
      p('#c8fff5', 2, -1, 1, 1);
      p('#0e3a40', -3 + f, 2, 1, 1);
      p('#0e3a40', 2 - f, 2, 1, 1);
      if (f) p('#c8fff5', -4, -4, 1, 1);
      else p('#c8fff5', -5, -3, 1, 1);
    },
    sb_scorpion(p, f) {
      p('#c9762a', -3, -1, 5, 3);
      p('#2f4a80', -2, -2, 3, 1);
      p('#9fe8ff', -2, -2, 1, 1);
      p('#c9762a', -4, -3, 1, 3);
      p('#c9762a', -3, -4, 2, 1);
      p('#ffe56b', -1, -4 - f, 1, 1);
      p('#e89a4a', 2, -1 + f, 2, 1);
      p('#e89a4a', 2, 1 - f, 2, 1);
      p('#7a4418', -2 + f, 2, 1, 1);
      p('#7a4418', 1 - f, 2, 1, 1);
    },
    sb_dragonfly(p, f) {
      if (f) {
        p('#c8f6ff', -2, -3, 2, 3);
        p('#9fe8ff', 1, -3, 2, 3);
      } else {
        p('#c8f6ff', -3, -1, 3, 1);
        p('#9fe8ff', 1, -1, 3, 1);
        p('#e8fbff', -2, 1, 2, 1);
      }
      p('#3a6a8a', -3, 0, 6, 1);
      p('#9fe8ff', 3, -1, 1, 2);
    },
    sb_moth(p, f) {
      if (f) {
        p('#ffffff', -3, -2, 3, 3);
        p('#ffffff', 1, -2, 3, 3);
        p('#cfe3f2', -3, 0, 1, 1);
        p('#cfe3f2', 3, 0, 1, 1);
      } else {
        p('#e8f6ff', -2, -3, 2, 4);
        p('#e8f6ff', 1, -3, 2, 4);
      }
      p('#8aa8c8', 0, -2, 1, 4);
      p('#35e0d0', 0, -3, 1, 1);
    },
    sb_glow(p, f) {
      p('rgba(255,229,107,0.35)', -3, -3, 6, 6);
      p('rgba(255,229,107,0.5)', -2, -2, 4, 4);
      p('#fff7c0', -1, -1, 2, 2);
      p('#5a4a2a', 1, -1, 1, 1);
      if (f) p('#ffffff', -2, -3, 1, 1);
      else p('#ffffff', 1, -3, 1, 1);
    },
    sb_beetle(p, f) {
      p('#3a2f4d', -3, 0, 6, 2);
      p('#ff4fa3', -3, -3, 6, 3);
      p('#ff4fa3', -2, -4, 4, 1);
      p('#ffd0e6', -2, -3, 1, 1);
      p('#ffd0e6', 1, -2, 1, 1);
      p('#f4e3c8', 3, 0, 1, 1);
      p('#221c2e', -3 + f, 2, 1, 1);
      p('#221c2e', 0, 2, 1, 1);
      p('#221c2e', 2 - f, 2, 1, 1);
    }
  };
  const drawBug0 = G.drawBug;
  G.drawBug = function (ctx, id, x, y, t, face) {
    const fn = BUGART[id];
    if (!fn) return drawBug0.apply(this, arguments);
    x = Math.round(x);
    y = Math.round(y);
    fn((c, dx, dy, w, h) => px(ctx, c, x + (face < 0 ? -dx - (w || 1) + 1 : dx), y + dy, w, h), Math.floor(t * 10) % 2, t);
  };
  // 바깥 구역 버그는 그 구역에서만 나오게 (본 구역의 추첨에서 뺌)
  const types0 = NG.bugs.types;
  NG.bugs.types = function () {
    const l = types0.apply(this, arguments);
    return inSector() ? l : l.filter(it => !it.sector);
  };
  // 낚시 추첨: 바깥 구역의 물결 포인트는 흔한 종을 빼는 대신 드묾·희귀 확률을 3배로 (종 수가 적어 희귀 확정이 되는 것을 막음)
  const roll0 = NG.fishing.roll;
  NG.fishing.roll = function (loc, spot) {
    if (!SEC[loc]) return roll0.apply(this, arguments);
    const c = NG.fishing.candidates(loc),
      cnt = {};
    if (!c.length) return null;
    c.forEach(it => {
      cnt[it.rar] = (cnt[it.rar] || 0) + 1;
    });
    return U.wpick(c, it => (((D.rarW && D.rarW[it.rar]) || 30) / cnt[it.rar]) * (spot && it.rar !== 'c' ? 3 : 1));
  };

  const A = NG.props.art;
  A.sec_post = function (c, x, y, t, o) {
    const col = G.col((o && o.c) || 'cyan');
    px(c, '#23233a', x + 5, y + 12, 6, 2);
    px(c, '#3a3f5c', x + 7, y - 9, 2, 22);
    px(c, '#565c80', x + 7, y - 9, 1, 22);
    px(c, '#23233a', x + 4, y - 13, 8, 5);
    px(c, col, x + 5, y - 12, 6, 3);
    px(c, '#ffffff', x + 6, y - 12, 2, 1);
  };
  A.sec_sign = function (c, x, y, t, o) {
    const col = G.col((o && o.c) || 'cyan');
    px(c, '#5a5f78', x + 7, y + 4, 2, 10);
    px(c, '#23233a', x + 5, y + 13, 6, 2);
    px(c, col, x, y - 7, 16, 12);
    px(c, '#151936', x + 1, y - 6, 14, 10);
    px(c, col, x + 3, y - 4, 10, 1);
    px(c, '#f4e3c8', x + 3, y - 2, 7, 1);
    px(c, '#f4e3c8', x + 3, y, 9, 1);
    px(c, '#8a8fa8', x + 3, y + 2, 5, 1);
  };
  A.sec_shard = function (c, x, y, t) {
    c.fillStyle = 'rgba(8,8,20,0.28)';
    c.fillRect(x + 3, y + 12, 11, 3);
    px(c, '#3f8aa8', x + 5, y - 7, 5, 20);
    px(c, '#5fb8d8', x + 5, y - 7, 3, 20);
    px(c, '#9fe8ff', x + 5, y - 7, 1, 20);
    px(c, '#e8fbff', x + 6, y - 9, 2, 3);
    px(c, '#3f8aa8', x + 10, y + 2, 3, 11);
    px(c, '#9fe8ff', x + 10, y + 2, 1, 10);
    px(c, '#5fb8d8', x + 2, y + 6, 3, 7);
    px(c, '#c8f6ff', x + 2, y + 6, 1, 6);
    sparkle(c, x + 8, y - 5, t, x);
  };
  A.sec_rack = function (c, x, y, t) {
    px(c, '#1c2440', x + 2, y - 9, 12, 22);
    px(c, '#2a3350', x + 3, y - 9, 10, 22);
    px(c, '#3a4670', x + 3, y - 9, 10, 2);
    for (let i = 0; i < 4; i++) {
      px(c, '#151936', x + 4, y - 5 + i * 4, 8, 2);
      const on = U.hash(Math.floor(t * 2.5), i, x) > 0.4;
      px(c, on ? '#35e0d0' : '#1c5a58', x + 10, y - 5 + i * 4, 1, 1);
      if (i % 2) px(c, U.hash(Math.floor(t * 1.3), i + 7, x) > 0.6 ? '#ff4fa3' : '#5a2a48', x + 5, y - 5 + i * 4, 1, 1);
    }
    px(c, '#f4faff', x + 1, y - 12, 14, 3);
    px(c, '#e8f6ff', x + 2, y - 13, 9, 1);
    px(c, '#b5cfe6', x + 1, y - 9, 14, 1);
    px(c, '#e4f0fa', x, y + 10, 16, 4);
    px(c, '#f4faff', x + 1, y + 9, 9, 1);
    px(c, '#b5cfe6', x, y + 14, 16, 1);
  };
  const coral = (c, x, y, a, b) => {
    px(c, G.shade(a, 0.8), x + 6, y + 8, 4, 6);
    px(c, a, x + 3, y + 2, 2, 9);
    px(c, a, x + 3, y + 9, 5, 2);
    px(c, a, x + 7, y - 4, 2, 14);
    px(c, a, x + 11, y + 1, 2, 9);
    px(c, a, x + 9, y + 8, 4, 2);
    px(c, a, x + 5, y - 1, 2, 2);
    px(c, G.shade(a, 1.18), x + 7, y - 4, 1, 13);
    px(c, G.shade(a, 1.18), x + 3, y + 2, 1, 8);
    px(c, b, x + 3, y + 1, 2, 2);
    px(c, b, x + 7, y - 5, 2, 2);
    px(c, b, x + 11, y, 2, 2);
    px(c, b, x + 5, y - 2, 2, 1);
  };
  A.sec_coral = function (c, x, y, t, o) {
    c.fillStyle = 'rgba(8,8,20,0.22)';
    c.fillRect(x + 2, y + 12, 12, 3);
    if (o && o.v) coral(c, x, y, '#ffb84a', '#ff7a8a');
    else coral(c, x, y, '#ff7a8a', '#ffd84a');
    sparkle(c, x + 12, y - 1, t, x);
  };
  // 캡슐 한정 장식
  A.sec_reedlamp = function (c, x, y) {
    px(c, '#3f8a5a', x + 4, y - 3, 1, 17);
    px(c, '#4fa86a', x + 7, y - 9, 1, 23);
    px(c, '#3f8a5a', x + 11, y - 5, 1, 19);
    px(c, '#b5653a', x + 4, y - 6, 1, 3);
    px(c, '#b5653a', x + 11, y - 8, 1, 3);
    px(c, '#23233a', x + 7, y - 10, 2, 1);
    px(c, '#56c878', x + 5, y - 4, 6, 7);
    px(c, '#7bd88f', x + 6, y - 5, 4, 9);
    px(c, '#d8ffe6', x + 7, y - 3, 2, 4);
    px(c, '#2f5648', x + 3, y + 12, 10, 2);
  };
  A.sec_cactus = function (c, x, y, t) {
    px(c, '#b5653a', x + 4, y + 10, 8, 4);
    px(c, '#d98a5a', x + 4, y + 10, 8, 1);
    px(c, '#5fb8d8', x + 6, y - 7, 4, 17);
    px(c, '#9fe8ff', x + 6, y - 7, 1, 17);
    px(c, '#c8f6ff', x + 7, y - 8, 2, 1);
    px(c, '#5fb8d8', x + 2, y - 1, 2, 5);
    px(c, '#5fb8d8', x + 2, y + 3, 4, 2);
    px(c, '#9fe8ff', x + 2, y - 1, 1, 5);
    px(c, '#5fb8d8', x + 12, y - 4, 2, 6);
    px(c, '#5fb8d8', x + 10, y + 1, 4, 2);
    px(c, '#9fe8ff', x + 12, y - 4, 1, 5);
    px(c, PAL.pink, x + 7, y - 10, 2, 2);
    sparkle(c, x + 9, y - 3, t, x);
  };
  A.sec_snowserver = function (c, x, y, t) {
    c.fillStyle = 'rgba(8,8,20,0.25)';
    c.fillRect(x + 2, y + 12, 12, 3);
    px(c, '#e8f6ff', x + 3, y + 3, 10, 10);
    px(c, '#e8f6ff', x + 2, y + 5, 12, 6);
    px(c, '#f4faff', x + 5, y - 5, 6, 8);
    px(c, '#f4faff', x + 4, y - 3, 8, 4);
    px(c, '#b5cfe6', x + 3, y + 12, 10, 1);
    px(c, '#2a3350', x + 5, y + 5, 6, 5);
    px(c, '#151936', x + 6, y + 6, 4, 1);
    px(c, '#151936', x + 6, y + 8, 4, 1);
    px(c, Math.floor(t * 2) % 2 ? '#35e0d0' : '#1c5a58', x + 9, y + 6, 1, 1);
    px(c, Math.floor(t * 2) % 2 ? '#5a2a48' : '#ff4fa3', x + 9, y + 8, 1, 1);
    px(c, '#151936', x + 6, y - 3, 1, 1);
    px(c, '#151936', x + 9, y - 3, 1, 1);
    px(c, '#ffb347', x + 7, y - 1, 3, 1);
    px(c, PAL.pink, x + 4, y + 2, 8, 2);
    px(c, PAL.pink, x + 10, y + 3, 2, 4);
  };
  A.sec_mstool = function (c, x, y) {
    c.fillStyle = 'rgba(8,8,20,0.25)';
    c.fillRect(x + 3, y + 13, 10, 2);
    px(c, '#f4e3c8', x + 6, y + 8, 4, 6);
    px(c, '#d8c4a8', x + 9, y + 8, 1, 6);
    px(c, '#ff4fa3', x + 2, y + 3, 12, 5);
    px(c, '#ff4fa3', x + 4, y + 1, 8, 2);
    px(c, '#ff8ac4', x + 4, y + 1, 6, 1);
    px(c, '#c93a80', x + 2, y + 7, 12, 1);
    px(c, '#ffffff', x + 4, y + 4, 2, 2);
    px(c, '#ffffff', x + 10, y + 3, 2, 1);
    px(c, '#ffffff', x + 8, y + 5, 1, 1);
  };
  A.sec_corallamp = function (c, x, y, t) {
    px(c, '#5a5f78', x + 4, y + 11, 8, 3);
    px(c, '#8a8fa8', x + 4, y + 11, 8, 1);
    coral(c, x, y - 2, '#ff7a8a', '#fff2c0');
    px(c, '#ffe56b', x + 7, y - 8, 2, 2);
    sparkle(c, x + 4, y - 3, t, x);
  };

  // ================================================================== 오브젝트 종류
  const reg = NG.objects.register;
  reg('sec_tram', {
    solid: true,
    icon: '🚌',
    label: () => '셔틀 타기',
    draw(c, o, x, y, t) {
      const hov = Math.round(Math.sin(t * 1.5));
      c.fillStyle = 'rgba(8,8,20,0.35)';
      c.fillRect(x + 3, y + 12, 26, 3);
      y += hov - 3;
      px(c, '#a8a4c0', x + 1, y - 2, 30, 12);
      px(c, '#d8d4e6', x + 2, y - 6, 28, 15);
      px(c, '#f4f0ff', x + 3, y - 8, 26, 3);
      px(c, '#0e1226', x + 10, y - 7, 12, 2);
      px(c, Math.floor(t * 2) % 2 ? PAL.yellow : PAL.amber, x + 11, y - 7, 10, 1);
      px(c, '#1c2440', x + 4, y - 4, 24, 6);
      px(c, PAL.cyan, x + 4, y - 4, 24, 1);
      px(c, '#2f4a80', x + 5, y - 2, 7, 3);
      px(c, '#2f4a80', x + 13, y - 2, 6, 3);
      px(c, '#2f4a80', x + 20, y - 2, 7, 3);
      px(c, '#5a8cf0', x + 6, y - 2, 2, 1);
      px(c, '#b8b4d0', x + 13, y + 3, 6, 6);
      px(c, '#1c2440', x + 14, y + 4, 4, 3);
      px(c, PAL.pink, x + 2, y + 4, 3, 3);
      px(c, PAL.yellow, x + 27, y + 4, 3, 3);
      px(c, PAL.pink, x + 7, y + 7, 5, 1);
      px(c, PAL.pink, x + 20, y + 7, 5, 1);
      px(c, '#3a3f5c', x + 5, y + 9, 8, 2);
      px(c, '#3a3f5c', x + 19, y + 9, 8, 2);
      px(c, PAL.cyan, x + 6, y + 10, 6, 1);
      px(c, PAL.cyan, x + 20, y + 10, 6, 1);
    },
    light: () => [
      { x: 9, y: 10, c: 'cyan', r: 16, a: 0.55 },
      { x: 23, y: 10, c: 'cyan', r: 16, a: 0.55 },
      { x: 16, y: -6, c: 'yellow', r: 20, a: 0.6 }
    ],
    interact() {
      returnPrompt();
    }
  });
  reg('sec_pick', {
    solid: false,
    underfoot: true,
    icon: o => NG.item(o.item).icon,
    label: o => (o.item === 'sp_lotus' ? '따기' : '줍기'),
    draw(c, o, x, y, t) {
      const fn = ICONS[o.item];
      if (o.item !== 'sp_lotus') {
        c.fillStyle = 'rgba(8,8,20,0.28)';
        c.fillRect(x + 4, y + 13, 8, 2);
      }
      if (fn) fn(c, x, y, NG.item(o.item), t);
      else G.drawPickup(c, o.item, x, y, t);
      sparkle(c, x + 12, y + 4, t, x + y);
    },
    light: o => ({ x: 8, y: 8, c: NG.item(o.item).color || 'cyan', r: 13, a: 0.6 }),
    interact(o, t) {
      const sid = t.zone.id;
      if (!NG.act.give(o.item, 1, 'sector')) return;
      W.remove(t.zone, t.tx, t.ty);
      mark(sid, 'p' + o.n);
      sfx('pickup');
      NG.player.play('pick', 0.14);
      NG.events.emit('pickup', { id: o.item, source: 'sector' });
      refreshTracker();
    }
  });
  reg('sec_capsule', {
    solid: true,
    icon: '🎁',
    label: (o, z) => (data.capsule[z.id] ? '살펴보기' : '열기'),
    draw(c, o, x, y, t, z) {
      c.fillStyle = 'rgba(8,8,20,0.3)';
      c.fillRect(x + 3, y + 13, 10, 2);
      if (data.capsule[z.id]) {
        px(c, '#a8a4c0', x + 3, y + 9, 8, 4);
        px(c, '#f4f0ff', x + 3, y + 9, 8, 1);
        px(c, '#23233a', x + 4, y + 10, 6, 2);
        px(c, '#c93a80', x + 10, y + 10, 5, 4);
        px(c, PAL.pink, x + 10, y + 10, 4, 3);
        return;
      }
      const b = Math.round(Math.sin(t * 2.2 + x) * 1);
      px(c, PAL.pink, x + 3, y + 2 + b, 10, 5);
      px(c, PAL.pink, x + 5, y + b, 6, 2);
      px(c, '#ffd0e6', x + 5, y + 1 + b, 3, 2);
      px(c, '#c93a80', x + 12, y + 3 + b, 1, 4);
      px(c, PAL.yellow, x + 3, y + 7 + b, 10, 1);
      px(c, '#f4f0ff', x + 3, y + 8 + b, 10, 4);
      px(c, '#f4f0ff', x + 5, y + 12 + b, 6, 1);
      px(c, '#a8a4c0', x + 3, y + 11 + b, 10, 1);
      px(c, '#a8a4c0', x + 12, y + 8 + b, 1, 3);
      sparkle(c, x + 13, y + b, t, x);
      sparkle(c, x + 2, y + 6 + b, t, x + 2);
    },
    light: (o, z) => (data.capsule[z.id] ? null : { x: 8, y: 6, c: 'pink', r: 20, a: 0.75 }),
    interact(o, t) {
      openCapsule(t.zone);
    }
  });
  const shroomState = (z, o) => (has(z.id, 'm' + o.i) ? 'done' : planOf(z).ripe.indexOf(o.i) >= 0 ? 'ripe' : 'young');
  reg('sec_shroom', {
    solid: true,
    icon: '🍄',
    label: (o, z) => (shroomState(z, o) === 'ripe' ? '흔들기' : '살펴보기'),
    draw(c, o, x, y, t, z) {
      const st = shroomState(z, o),
        base = o.c === 'cyan' ? '#35e0d0' : '#ff4fa3',
        cap = st === 'ripe' ? base : G.shade(base, st === 'done' ? 0.62 : 0.5),
        hi = st === 'ripe' ? (o.c === 'cyan' ? '#c8fff5' : '#ffc0e0') : G.shade(base, 0.8);
      c.fillStyle = 'rgba(8,8,20,0.3)';
      c.fillRect(x + 2, y + 13, 12, 2);
      if (o._sh > t) x += Math.round(Math.sin(t * 46) * 1.4);
      px(c, '#f4e3c8', x + 6, y - 2, 4, 16);
      px(c, '#d8c4a8', x + 9, y - 2, 1, 16);
      px(c, '#f4e3c8', x + 5, y + 11, 6, 3);
      px(c, G.shade(cap, 0.7), x, y - 2, 16, 2);
      px(c, cap, x - 1, y - 7, 18, 5);
      px(c, cap, x + 1, y - 10, 14, 3);
      px(c, cap, x + 4, y - 12, 8, 2);
      px(c, hi, x + 3, y - 10, 5, 1);
      px(c, hi, x + 1, y - 7, 2, 1);
      px(c, '#ffffff', x + 3, y - 7, 2, 2);
      px(c, '#ffffff', x + 10, y - 9, 2, 2);
      px(c, '#ffffff', x + 12, y - 5, 2, 1);
      px(c, '#ffffff', x + 7, y - 5, 1, 1);
      if (st === 'ripe') {
        px(c, '#35e0d0', x, y + 10, 4, 2);
        px(c, '#f4e3c8', x + 1, y + 12, 2, 2);
        px(c, '#35e0d0', x + 12, y + 9, 4, 2);
        px(c, '#f4e3c8', x + 13, y + 11, 2, 3);
        sparkle(c, x + 14, y - 12, t, x);
      }
    },
    light(o, z) {
      const st = shroomState(z, o),
        col = o.c === 'cyan' ? '#35e0d0' : '#ff4fa3';
      return st === 'ripe' ? { x: 8, y: -5, c: col, r: 30, a: 0.85 } : { x: 8, y: -5, c: col, r: 16, a: 0.3 };
    },
    interact(o, t) {
      const z = t.zone,
        st = shroomState(z, o);
      if (st !== 'ripe') {
        UI.toast(st === 'done' ? '오늘은 이미 흔들었다. 야광 버섯은 내일 다시 돋는다.' : '아직 덜 자란 왕버섯이다. 갓이 환하게 빛나는 버섯을 흔들어 보자.', { icon: '🍄' });
        return;
      }
      o._sh = NG.env.t + 0.4;
      sfx('shake');
      NG.player.play('shake', 0.4, function () {
        mark(z.id, 'm' + o.i);
        dropAt(z, t.tx, t.ty, 'sp_shroom', 2);
        sfx('drop');
        refreshTracker();
      });
    }
  });
  reg('sec_wreck', {
    solid: true,
    icon: '🔧',
    label: (o, z) => (wreckHits(z.id, o.i) < 2 ? '두드리기' : '살펴보기'),
    draw(c, o, x, y, t, z) {
      const h = wreckHits(z.id, o.i);
      c.fillStyle = 'rgba(8,8,20,0.3)';
      c.fillRect(x, y + 12, 16, 3);
      if (o._hit > t) x += Math.round(Math.sin(t * 60) * 1);
      px(c, '#5a5f78', x + 2, y + 5, 2, 9);
      px(c, '#5a5f78', x + 12, y + 3, 2, 11);
      px(c, '#8a8fa8', x + 2, y + 5, 1, 9);
      px(c, '#3a3f5c', x - 1, y - 6, 18, 12);
      px(c, h >= 2 ? '#1a2444' : '#1c2a5c', x, y - 5, 16, 10);
      px(c, h >= 2 ? '#2a3a6a' : '#3b6fd6', x, y - 5, 16, 1);
      px(c, h >= 2 ? '#2a3a6a' : '#3b6fd6', x + 5, y - 5, 1, 10);
      px(c, h >= 2 ? '#2a3a6a' : '#3b6fd6', x + 10, y - 5, 1, 10);
      px(c, h >= 2 ? '#2a3a6a' : '#3b6fd6', x, y, 16, 1);
      if (h < 2) {
        px(c, '#9fe8ff', x + 1, y - 4, 3, 1);
        px(c, '#9fe8ff', x + 6, y - 4, 2, 1);
        px(c, '#5a8cf0', x + 11, y + 1, 4, 1);
      }
      px(c, '#0e1226', x + 12, y - 5, 4, 3);
      px(c, '#0e1226', x + 13, y - 2, 2, 1);
      if (h >= 1) {
        px(c, '#0e1226', x, y + 2, 4, 3);
        px(c, '#0e1226', x + 6, y - 3, 3, 2);
      }
      if (h >= 2) {
        px(c, '#0e1226', x + 6, y + 1, 4, 4);
        px(c, '#0e1226', x + 1, y - 4, 3, 3);
      } else sparkle(c, x + 3, y - 3, t, x);
    },
    light: (o, z) => (wreckHits(z.id, o.i) < 2 ? { x: 8, y: 0, c: '#9fe8ff', r: 16, a: 0.5 } : null),
    interact(o, t) {
      const z = t.zone,
        h = wreckHits(z.id, o.i);
      if (h >= 2) {
        UI.toast('쓸 만한 조각은 다 떼어 냈다. 내일이면 모래바람이 새 조각을 드러내 줄 것이다.', { icon: '☀️' });
        return;
      }
      mark(z.id, 'w' + o.i + '_' + h);
      o._hit = NG.env.t + 0.2;
      sfx('hit');
      NG.player.play('hit', 0.2);
      dropAt(z, t.tx, t.ty, 'sp_cell', 1);
      if (h === 1) UI.toast('태양광판에서 마지막 조각이 떨어졌다!', { icon: '☀️', ms: 1800 });
      refreshTracker();
    }
  });
  reg('sec_bed', {
    solid: true,
    icon: '🌑',
    label: (o, z) => (has(z.id, 'b' + o.i) ? '살펴보기' : '포자 받기'),
    draw(c, o, x, y, t, z) {
      const done = has(z.id, 'b' + o.i);
      px(c, '#4f4234', x, y + 4, 16, 11);
      px(c, '#7a6650', x, y + 4, 16, 9);
      px(c, '#96806a', x, y + 4, 16, 1);
      px(c, '#1c1626', x + 2, y + 6, 12, 5);
      px(c, '#2a2338', x + 2, y + 6, 12, 1);
      if (done) {
        px(c, '#3a2f4d', x + 4, y + 8, 1, 1);
        px(c, '#3a2f4d', x + 9, y + 9, 1, 1);
        return;
      }
      const b = Math.round(Math.sin(t * 2.4 + x) * 0.6);
      px(c, '#f4e3c8', x + 5, y + 5, 1, 3);
      px(c, '#ffe9a8', x + 4, y + 2 + b, 3, 3);
      px(c, '#fff7d0', x + 4, y + 2 + b, 1, 1);
      px(c, '#f4e3c8', x + 10, y + 6, 1, 2);
      px(c, '#ffe9a8', x + 9, y + 4 - b, 3, 2);
      px(c, '#ffe9a8', x + 7, y + 8, 1, 1);
      px(c, '#ffe9a8', x + 12, y + 9, 1, 1);
      sparkle(c, x + 8, y + 1, t, x);
    },
    light: (o, z) => (has(z.id, 'b' + o.i) ? null : { x: 8, y: 4, c: '#ffe9a8', r: 16, a: 0.6 }),
    interact(o, t) {
      const sid = t.zone.id;
      if (has(sid, 'b' + o.i)) {
        UI.toast('모판이 비어 있다. 포자는 내일 다시 맺힌다.', { icon: '🌑' });
        return;
      }
      if (!NG.act.give('ss_moon', 1, 'sector', true)) return;
      mark(sid, 'b' + o.i);
      sfx('pickup');
      NG.player.play('pick', 0.2);
      UI.toast('달버섯 포자를 받았다. 옥상 화분칸에 심으면 사흘 뒤 달버섯이 열려요.', { icon: '🌑', ms: 3200 });
      NG.events.emit('pickup', { id: 'ss_moon', source: 'sector' });
      refreshTracker();
    }
  });
  // 정류장의 표 찍는 펭귄 로봇 '띠링'
  reg('sec_bot', {
    solid: true,
    icon: '🎫',
    label: () => (isOpen() ? '매표소' : '살펴보기'),
    draw(c, o, x, y, t) {
      const on = isOpen(),
        b = on ? Math.round(Math.sin(t * 3) * 0.7) : 1;
      G.shadow(c, x + 8, y + 15, 10);
      px(c, '#ffb347', x + 4, y + 13, 3, 2);
      px(c, '#ffb347', x + 9, y + 13, 3, 2);
      px(c, '#1c2440', x + 3, y + 1 + b, 10, 12);
      px(c, '#2a3350', x + 3, y + 1 + b, 9, 12);
      px(c, '#f4f0ff', x + 5, y + 5 + b, 6, 8);
      px(c, '#d8d4e6', x + 5, y + 12 + b, 6, 1);
      px(c, '#2a3350', x + 1, y + 3 + b, 2, 6);
      px(c, '#2a3350', x + 13, y + 3 + b, 2, on && Math.floor(t * 2) % 4 === 0 ? 4 : 6);
      px(c, '#2a3350', x + 3, y - 5 + b, 10, 7);
      px(c, '#f4f0ff', x + 4, y - 3 + b, 8, 4);
      px(c, on ? PAL.cyan : '#3a4670', x + 5, y - 2 + b, 2, 2);
      px(c, on ? PAL.cyan : '#3a4670', x + 9, y - 2 + b, 2, 2);
      if (on) {
        px(c, '#ffffff', x + 5, y - 2 + b, 1, 1);
        px(c, '#ffffff', x + 9, y - 2 + b, 1, 1);
      }
      px(c, '#ffb347', x + 7, y + b, 2, 2);
      px(c, '#3b6fd6', x + 3, y - 6 + b, 10, 2);
      px(c, '#5a8cf0', x + 3, y - 6 + b, 10, 1);
      px(c, PAL.yellow, x + 7, y - 6 + b, 2, 1);
      px(c, '#8a8fa8', x + 8, y - 9 + b, 1, 3);
      px(c, on ? (Math.floor(t * 2) % 2 ? PAL.yellow : PAL.pink) : '#5a5f78', x + 7, y - 10 + b, 3, 2);
      if (on) {
        px(c, PAL.yellow, x + 13, y + 2 + b, 3, 2);
        px(c, '#fff7c0', x + 13, y + 2 + b, 1, 1);
      } else if (Math.floor(t * 1.2) % 2) {
        px(c, '#8a8fa8', x + 13, y - 8, 2, 1);
        px(c, '#8a8fa8', x + 14, y - 7, 1, 1);
        px(c, '#8a8fa8', x + 13, y - 6, 2, 1);
      }
    },
    light: () => (isOpen() ? { x: 8, y: -6, c: 'cyan', r: 18, a: 0.6 } : null),
    interact() {
      booth();
    }
  });

  function dropAt(z, tx, ty, id, n) {
    for (let i = 0; i < n; i++) {
      const spot = W.findFree(z, tx, ty, 2);
      if (spot) W.add(z, spot[0], spot[1], { k: 'item', id: id, src: 'sector', sec: 1, dyn: 1 });
      else NG.act.give(id, 1, 'sector');
    }
  }

  // ================================================================== 구역 생성
  function frame(z, s, ground, alt) {
    W.fill(z, 0, 0, ZW - 1, ZH - 1, s.edge);
    for (let y = 1; y <= ZH - 2; y++)
      for (let x = 1; x <= ZW - 2; x++) W.set(z, x, y, U.hash(Math.floor(x / 2) + s.n * 13, Math.floor((y + s.n) / 2), 31) < 0.3 ? alt : ground);
  }
  function common(z, s, signAt) {
    W.fill(z, 9, 11, 10, 12, s.plat);
    W.add(z, 9, 13, { k: 'sec_tram', w: 2, h: 1 });
    z.keyTiles.push([9, 12], [10, 12], [9, 11]);
    if (s.key !== 'spore') {
      W.add(z, 8, 12, { k: 'prop', art: 'sec_post', c: s.color, glow: { x: 8, y: -10, c: s.color, r: 34, a: 0.85, refl: s.key === 'reef' } });
      W.add(z, 11, 12, { k: 'prop', art: 'sec_post', c: s.color, glow: { x: 8, y: -10, c: s.color, r: 34, a: 0.85, refl: s.key === 'reef' } });
    } else {
      z.lights.push({ x: 8 * T + 8, y: 12 * T, c: s.color, r: 30, a: 0.7 }, { x: 11 * T + 8, y: 12 * T, c: 'cyan', r: 30, a: 0.7 });
    }
    W.add(z, signAt[0], signAt[1], { k: 'prop', art: 'sec_sign', c: s.color, msg: s.sign });
    z.areas.any = [1, 1, ZW - 2, 10];
  }
  // 생성이 끝난 뒤: 채집물·캡슐·버그가 놓일 수 있는 자리 목록과 물가 테두리
  function finish(z, s) {
    const reach = W.reach(z, STOP.tx, STOP.ty, -1),
      c = { ground: [], picks: [], caps: [], bug: {} },
      isW = (x, y) => {
        const td = W.tdef(z, x, y);
        return !!(td && td.water && W.inb(z, x, y));
      },
      nearObj = (x, y, r, pred) => {
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) {
            const o = W.obj(z, x + dx, y + dy);
            if (o && pred(o)) return true;
          }
        return false;
      },
      n4 = (x, y, f) => f(x, y - 1) || f(x - 1, y) || f(x + 1, y) || f(x, y + 1),
      R = (x, y) => W.inb(z, x, y) && !!reach[y * z.w + x];
    const node = o => o.k === 'sec_shroom' || o.k === 'sec_wreck' || o.k === 'sec_bed';
    for (let y = 1; y <= ZH - 2; y++)
      for (let x = 1; x <= ZW - 2; x++) {
        const nm = W.tdef(z, x, y).name;
        if (s.key === 'marsh' && nm === 'SM_WATER' && n4(x, y, R)) c.picks.push([x, y]);
        if (!R(x, y) || z.objs.has(y * z.w + x) || nm === s.plat) continue;
        c.ground.push([x, y]);
        const far = Math.abs(x - 9.5) + Math.abs(y - 11.5) >= 5;
        if (far && nm !== 'SM_BOARD' && !nearObj(x, y, 2, node)) c.caps.push([x, y]);
        if (s.key === 'dune' && far && !nearObj(x, y, 2, node)) c.picks.push([x, y]);
        if (s.key === 'snow' && nearObj(x, y, 1, o => o.art === 'sec_rack')) c.picks.push([x, y]);
        if (s.key === 'reef' && y < 10 && n4(x, y, isW)) c.picks.push([x, y]);
        if (s.key === 'marsh' && n4(x, y, isW)) (c.bug.sb_diver = c.bug.sb_diver || []).push([x, y]);
        if (s.key === 'spore' && nearObj(x, y, 1, o => o.k === 'sec_shroom')) (c.bug.sb_beetle = c.bug.sb_beetle || []).push([x, y]);
      }
    z._c = c;
    // 테두리: 낮은 타일(물·얼음·흙) 쪽에 그릴 [x, y, 방향] — 0 위, 1 왼쪽, 2 오른쪽, 3 아래
    const low = { marsh: n => n === 'SM_WATER', reef: n => n === 'SR_SHALLOW' || n === 'SR_DEEP', snow: n => n === 'SS_ICE' || n === 'SS_HOLE', dune: n => n === 'SD_SAND' || n === 'SD_ALT', spore: n => n === 'SP_SOIL' || n === 'SP_ALT' }[s.key],
      high = { marsh: n => n !== 'SM_WATER' && n !== 'SM_EDGE', reef: n => n === 'SR_SAND' || n === 'SR_ALT' || n === 'SR_PIER', snow: n => n === 'SS_SNOW' || n === 'SS_ALT', dune: n => n === 'SD_RIDGE', spore: n => n === 'SP_GLASS' }[s.key],
      nb = [[0, -1], [-1, 0], [1, 0], [0, 1]];
    z._edges = [];
    for (let y = 0; y < ZH; y++)
      for (let x = 0; x < ZW; x++) {
        if (!low(W.tdef(z, x, y).name)) continue;
        for (let d = 0; d < 4; d++) {
          const nx = x + nb[d][0],
            ny = y + nb[d][1];
          if (W.inb(z, nx, ny) && high(W.tdef(z, nx, ny).name)) z._edges.push([x, y, d]);
        }
      }
  }
  const GEN = {
    marsh(z, s, rnd) {
      frame(z, s, 'SM_GRASS', 'SM_MOSS');
      W.fill(z, 2, 2, 7, 6, 'SM_WATER');
      W.fill(z, 12, 5, 17, 9, 'SM_WATER');
      [[2, 2], [7, 6], [12, 9], [17, 5]].forEach(p => W.set(z, p[0], p[1], 'SM_GRASS'));
      W.fill(z, 9, 3, 10, 10, 'SM_BOARD');
      common(z, s, [11, 11]);
      const lamp = { k: 'prop', art: 'lantern', glow: { x: 8, y: 2, c: 'warm', r: 36, a: 0.85 }, msg: '안개 속에서 초롱이 따뜻하게 빛난다.' };
      W.add(z, 11, 3, Object.assign({}, lamp));
      W.add(z, 8, 10, Object.assign({}, lamp));
      W.add(z, 16, 2, Object.assign({}, lamp));
      // 갈대: 물가 타일의 30% (길이 끊기지 않을 때만)
      const isW = (x, y) => W.tdef(z, x, y).name === 'SM_WATER',
        count = () => {
          const r = W.reach(z, STOP.tx, STOP.ty, -1);
          let n = 0;
          for (let i = 0; i < r.length; i++) n += r[i];
          return n;
        };
      let total = count();
      for (let y = 1; y <= 10; y++)
        for (let x = 1; x <= ZW - 2; x++) {
          const nm = W.tdef(z, x, y).name;
          if ((nm !== 'SM_GRASS' && nm !== 'SM_MOSS') || z.objs.has(y * z.w + x)) continue;
          if (!(isW(x, y - 1) || isW(x - 1, y) || isW(x + 1, y) || isW(x, y + 1))) continue;
          if (rnd() >= 0.3) continue;
          W.set(z, x, y, 'SM_REED');
          if (count() !== total - 1) W.set(z, x, y, nm);
          else total--;
        }
      z.areas['안개 습지 물가'] = [1, 1, ZW - 2, 10];
      z.lights.push({ x: 4 * T + 8, y: 4 * T, c: '#7bd88f', r: 30, a: 0.35 }, { x: 15 * T, y: 7 * T, c: '#39e6d0', r: 30, a: 0.35 });
    },
    dune(z, s) {
      frame(z, s, 'SD_SAND', 'SD_ALT');
      W.fill(z, 3, 4, 7, 4, 'SD_RIDGE');
      W.fill(z, 12, 8, 16, 8, 'SD_RIDGE');
      common(z, s, [11, 11]);
      WRECKS.forEach((p, i) => W.add(z, p[0], p[1], { k: 'sec_wreck', i: i }));
      [[2, 2], [17, 6], [8, 7], [13, 11], [18, 1]].forEach(function (p) {
        W.add(z, p[0], p[1], { k: 'prop', art: 'sec_shard', glow: { x: 8, y: 0, c: '#9fe8ff', r: 26, a: 0.75 }, msg: '모래에서 솟은 커다란 유리 결정이다. 손을 대면 따뜻하다.' });
      });
      z.areas['유리 사막'] = [1, 1, ZW - 2, 10];
    },
    snow(z, s) {
      frame(z, s, 'SS_SNOW', 'SS_ALT');
      W.fill(z, 6, 3, 13, 8, 'SS_ICE');
      [[8, 5], [11, 4], [10, 7]].forEach(p => W.set(z, p[0], p[1], 'SS_HOLE'));
      common(z, s, [11, 11]);
      RACKS.forEach(function (p) {
        W.add(z, p[0], p[1], { k: 'prop', art: 'sec_rack', glow: { x: 8, y: 0, c: '#35e0d0', r: 22, a: 0.7 }, msg: '눈에 반쯤 묻힌 서버 랙이다. 아직도 불빛이 깜빡인다.' });
      });
      z.areas['서버 설원'] = [1, 1, ZW - 2, 10];
      [[8, 5], [11, 4], [10, 7]].forEach(p => z.lights.push({ x: p[0] * T + 8, y: p[1] * T + 8, c: '#5aa0ff', r: 16, a: 0.4 }));
    },
    spore(z, s) {
      W.fill(z, 0, 0, ZW - 1, ZH - 1, 'SP_OUT');
      W.fill(z, 1, 1, ZW - 2, ZH - 2, 'SP_GLASS');
      for (let y = 2; y <= 11; y++) for (let x = 2; x <= 17; x++) W.set(z, x, y, U.hash(Math.floor(x / 2) + 7, Math.floor(y / 2), 31) < 0.3 ? 'SP_ALT' : 'SP_SOIL');
      common(z, s, [11, 11]);
      MUSH.forEach((p, i) => W.add(z, p[0], p[1], { k: 'sec_shroom', i: i, c: i % 2 ? 'cyan' : 'pink' }));
      BEDS.forEach((p, i) => W.add(z, p[0], p[1], { k: 'sec_bed', i: i }));
      z.areas['포자 정원'] = [2, 2, 17, 10];
      z.areas['포자 정원 왕버섯 곁'] = [2, 2, 17, 10];
      z.areas.any = [2, 2, 17, 10];
      [[5, 2], [10, 2], [15, 2], [3, 7], [17, 7], [10, 6]].forEach((p, i) => z.lights.push({ x: p[0] * T, y: p[1] * T, c: i % 2 ? 'violet' : '#35e0d0', r: 44, a: 0.42 }));
    },
    reef(z, s) {
      W.fill(z, 0, 0, ZW - 1, ZH - 1, 'SR_DEEP');
      W.fill(z, 1, 1, ZW - 2, ZH - 2, 'SR_SHALLOW');
      for (let y = 1; y <= 12; y++)
        for (let x = 1; x <= 18; x++) {
          const dx = (x - 9.5) / 6.5,
            dy = (y - 6.5) / 4;
          if (dx * dx + dy * dy <= 1) W.set(z, x, y, U.hash(Math.floor(x / 2) + 3, Math.floor(y / 2), 31) < 0.3 ? 'SR_ALT' : 'SR_SAND');
        }
      W.fill(z, 9, 10, 10, 12, 'SR_PIER');
      common(z, s, [11, 10]);
      [[5, 5], [14, 4], [13, 9]].forEach(function (p, i) {
        W.add(z, p[0], p[1], { k: 'prop', art: 'sec_coral', v: i % 2, glow: { x: 8, y: 2, c: i % 2 ? '#ffd84a' : '#ff7a8a', r: 28, a: 0.7 }, msg: '고철 위에 자란 산호다. 가지 끝이 은은하게 빛난다.' });
      });
    }
  };

  // ---- 그날의 배치 (rng(day, 구역) 으로 고정)
  function spaced(list, n, minD) {
    const out = [];
    for (let pass = 0; pass < 2 && out.length < n; pass++)
      for (let i = 0; i < list.length && out.length < n; i++) {
        const p = list[i];
        if (out.indexOf(p) >= 0) continue;
        if (pass === 0 && out.some(q => Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])) < minD)) continue;
        out.push(p);
      }
    return out;
  }
  function planOf(z) {
    const day = NG.state ? NG.state.day : 0;
    if (z._plan && z._plan.day === day) return z._plan;
    const s = SEC[z.id],
      rnd = dayRng(day, 500 + s.n * 17),
      c = z._c || { picks: [], caps: [] };
    const picks = spaced(U.shuffle(c.picks, rnd), s.nPick, 3),
      caps = c.caps.filter(p => !picks.some(q => q[0] === p[0] && q[1] === p[1]));
    return (z._plan = {
      day: day,
      picks: picks,
      cap: caps.length ? caps[Math.floor(rnd() * caps.length)] : null,
      ripe: s.key === 'spore' ? U.shuffle([0, 1, 2, 3, 4], rnd).slice(0, 3) : [],
      roll: rnd(),
      lum: 40 + Math.floor(rnd() * 11) * 5
    });
  }
  function put(z, p, o) {
    if (W.add(z, p[0], p[1], o)) return true;
    const alt = W.findFree(z, p[0], p[1], 2);
    return !!(alt && W.add(z, alt[0], alt[1], o));
  }
  function applyDay(z) {
    const s = SEC[z.id];
    if (!s || !NG.state || !z._c) return;
    ensureDay();
    const day = NG.state.day,
      del = [];
    z.objs.forEach(function (o, i) {
      if (o.k === 'sec_pick' || o.k === 'sec_capsule' || (o.k === 'item' && o.sec && z.data.day !== day)) del.push(i);
    });
    del.forEach(i => z.objs.delete(i));
    z.data.day = day;
    const pl = planOf(z);
    pl.picks.forEach(function (p, n) {
      if (!has(s.id, 'p' + n)) put(z, p, { k: 'sec_pick', item: s.pick, n: n });
    });
    if (pl.cap) put(z, pl.cap, { k: 'sec_capsule' });
  }
  function remain(s) {
    const z = Z.inst[s.id];
    if (!z || !z._c) return null;
    const pl = planOf(z);
    let n = 0;
    pl.picks.forEach((p, i) => {
      if (!has(s.id, 'p' + i)) n++;
    });
    if (s.key === 'spore') {
      pl.ripe.forEach(i => {
        if (!has(s.id, 'm' + i)) n++;
      });
      BEDS.forEach((b, i) => {
        if (!has(s.id, 'b' + i)) n++;
      });
    }
    if (s.key === 'dune')
      WRECKS.forEach((w, i) => {
        if (wreckHits(s.id, i) < 2) n++;
      });
    return { n: n, cap: !!pl.cap && !data.capsule[s.id] };
  }
  function refreshTracker() {
    const s = inSector();
    if (!s || !NG.state) {
      NG.hud.setTracker('sector', null);
      return;
    }
    const r = remain(s);
    if (!r) return;
    const text = r.n || r.cap ? [r.n ? '남은 채집 ' + r.n + '곳' : '채집 완료', r.cap ? '보물 캡슐 1개' : '캡슐 열었음'].join(' · ') : '오늘 특산은 다 챙겼어요 · 셔틀로 돌아가기';
    NG.hud.setTracker('sector', {
      icon: s.icon,
      text: text,
      onClick() {
        UI.toast('돌아갈 땐 정류장의 셔틀에 말을 걸어요. 막차는 새벽 2시!', { icon: '🚌', ms: 3000 });
      }
    });
  }

  // ================================================================== 구역 분위기 (그림)
  const fogSprite = () => G.glow('#b4dcd2');
  function drawUnder(ctx, z, view) {
    const s = SEC[z.id],
      t = NG.env.t,
      f = Math.floor(t * 2) % 2,
      edge = NG.tiles.ids[s.edge];
    // 구역 바깥(화면이 구역보다 클 때)은 테두리 타일로 이어 그림
    const x0 = Math.floor(view.x / T),
      x1 = Math.floor((view.x + view.w) / T),
      y0 = Math.floor(view.y / T),
      y1 = Math.floor((view.y + view.h) / T);
    if (x0 < 0 || y0 < 0 || x1 >= z.w || y1 >= z.h)
      for (let ty = y0; ty <= y1; ty++)
        for (let tx = x0; tx <= x1; tx++) {
          if (tx >= 0 && ty >= 0 && tx < z.w && ty < z.h) continue;
          const h = U.hash(tx + 40, ty + 40, 9);
          ctx.drawImage(G.tile(edge, h < 0.1 ? 3 : Math.floor(h * 30) % 3, f), tx * T, ty * T);
        }
    const E = z._edges || [];
    for (let i = 0; i < E.length; i++) {
      const e = E[i],
        X = e[0] * T,
        Y = e[1] * T,
        d = e[2];
      if (s.key === 'marsh') {
        if (d === 0) {
          px(ctx, '#12343c', X, Y, 16, 3);
          px(ctx, '#3f8088', X, Y + 3, 16, 1);
        } else if (d === 3) px(ctx, '#3f8088', X, Y + 15, 16, 1);
        else px(ctx, '#3f8088', d === 1 ? X : X + 15, Y, 1, 16);
      } else if (s.key === 'reef') {
        const w = 1 + ((f + e[0] + e[1]) % 2);
        ctx.globalAlpha = 0.85;
        if (d === 0) {
          px(ctx, '#bfa878', X, Y, 16, 1);
          px(ctx, '#e8fbff', X, Y + 1, 16, w);
        } else if (d === 3) px(ctx, '#e8fbff', X, Y + 16 - w, 16, w);
        else px(ctx, '#e8fbff', d === 1 ? X : X + 16 - w, Y, w, 16);
        ctx.globalAlpha = 0.3;
        if (d === 0) px(ctx, '#8fe0ea', X, Y + 1 + w, 16, 2);
        else if (d === 3) px(ctx, '#8fe0ea', X, Y + 14 - w, 16, 2);
        else px(ctx, '#8fe0ea', d === 1 ? X + w : X + 14 - w, Y, 2, 16);
        ctx.globalAlpha = 1;
      } else if (s.key === 'snow') {
        if (d === 0) {
          px(ctx, '#f4faff', X, Y, 16, 2);
          px(ctx, '#6fa8d4', X, Y + 2, 16, 1);
        } else if (d === 3) px(ctx, '#f4faff', X, Y + 14, 16, 2);
        else px(ctx, '#f4faff', d === 1 ? X : X + 14, Y, 2, 16);
      } else if (d === 0) {
        ctx.globalAlpha = s.key === 'dune' ? 0.38 : 0.45;
        px(ctx, '#0a0818', X, Y, 16, s.key === 'dune' ? 4 : 3);
        ctx.globalAlpha = 1;
      }
    }
    if (s.key === 'snow') {
      for (let i = 0; i < prints.length; i++) {
        const p = prints[i],
          a = 1 - (t - p.t) / 4;
        if (a <= 0) continue;
        ctx.globalAlpha = a * 0.9;
        px(ctx, '#7f9fc0', p.x - 1, p.y - 1, 2, 2);
        px(ctx, '#f4faff', p.x - 1, p.y + 1, 2, 1);
      }
      ctx.globalAlpha = 1;
    }
  }
  const FX = {
    marsh(ctx, z, view, t) {
      const zw = z.w * T;
      ctx.fillStyle = 'rgba(180,220,210,0.10)';
      ctx.fillRect(view.x, view.y, view.w, view.h);
      const fog = fogSprite();
      for (let i = 0; i < 3; i++) {
        const w = 150 + i * 30,
          x = ((t * (5 + i * 2.5) + i * 150) % (zw + w)) - w,
          y = 18 + i * 62 + Math.sin(t * 0.3 + i * 2) * 8;
        ctx.globalAlpha = 0.3;
        ctx.drawImage(fog, x, y, w, 56);
      }
      ctx.globalAlpha = 1;
    },
    dune(ctx, z, view, t) {
      ctx.fillStyle = 'rgba(255,170,90,0.08)';
      ctx.fillRect(view.x, view.y, view.w, view.h);
      for (let i = 0; i < 16; i++) {
        const ph = Math.sin(t * 1.7 + i * 2.3);
        if (ph < 0.72) continue;
        const x = 16 + Math.floor(U.hash(i, 3, 71) * (z.w * T - 32)),
          y = 16 + Math.floor(U.hash(i, 5, 71) * (z.h * T - 40));
        px(ctx, '#ffffff', x, y, 1, 1);
        if (ph > 0.92) {
          px(ctx, '#e8fbff', x - 1, y, 3, 1);
          px(ctx, '#e8fbff', x, y - 1, 1, 3);
        }
      }
    },
    snow(ctx, z, view, t) {
      for (let i = 0; i < 40; i++) {
        const sp = 7 + U.hash(i, 1, 53) * 9,
          x = view.x + Math.floor(U.hash(i, 2, 53) * view.w),
          y = view.y + ((U.hash(i, 3, 53) * view.h + t * sp) % view.h);
        ctx.globalAlpha = 0.55 + 0.4 * U.hash(i, 4, 53);
        px(ctx, '#ffffff', x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
      }
      ctx.globalAlpha = 1;
    },
    spore(ctx, z, view, t) {
      const h = 11 * T;
      for (let i = 0; i < 30; i++) {
        const sp = 4 + U.hash(i, 1, 67) * 6,
          x = 2 * T + U.hash(i, 2, 67) * 16 * T + Math.sin(t * 0.8 + i) * 4,
          y = 12 * T - ((U.hash(i, 3, 67) * h + t * sp) % h);
        if (i % 3 === 0) G.drawGlow(ctx, x, y, '#ffe56b', 5, 0.3);
        ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(t * 1.3 + i * 1.9));
        px(ctx, i % 5 === 0 ? '#fff7c0' : '#ffe56b', x, y, 1, 1);
      }
      ctx.globalAlpha = 1;
    },
    reef(ctx, z, view, t) {
      // 갈매기 드론 두 마리가 가끔 지나감
      const zw = z.w * T;
      ctx.globalAlpha = 0.9 - 0.45 * NG.env.nf;
      for (let i = 0; i < 2; i++) {
        const x = Math.floor(((t * (13 + i * 5) + i * 260) % (zw + 240)) - 60),
          y = Math.floor(26 + i * 70 + Math.sin(t * 0.7 + i * 2) * 7),
          fl = Math.floor(t * 4 + i) % 2;
        px(ctx, '#f4f0ff', x - 4, y - (fl ? 2 : 0), 3, 1);
        px(ctx, '#f4f0ff', x + 2, y - (fl ? 2 : 0), 3, 1);
        px(ctx, '#d8d4e6', x - 1, y - 1, 3, 2);
        px(ctx, PAL.amber, x + 2, y, 1, 1);
        px(ctx, PAL.cyan, x, y - 1, 1, 1);
      }
      ctx.globalAlpha = 1;
    }
  };

  // ================================================================== 구역 등록
  SECTORS.forEach(function (s) {
    const ambient = s.key === 'spore' ? { rain: false, light: { color: '#0c0a24', alpha: 0.42, nf: 0.85 } } : s.key === 'dune' || s.key === 'snow' ? { rain: false } : {};
    Z.register(s.id, {
      name: s.name,
      w: ZW,
      h: ZH,
      ambient: ambient,
      sector: s.key,
      spawns: { default: { tx: STOP.tx, ty: STOP.ty, dir: 3 }, stop: { tx: STOP.tx, ty: STOP.ty, dir: 3 } },
      bugs: s.bugs.length > 0,
      bugTypes: s.bugs,
      bugCap: () => 3,
      fishSpots: [s.water ? 1 : 0, 0],
      generate(z, rnd) {
        GEN[s.key](z, s, rnd);
        finish(z, s);
      },
      sync(z) {
        applyDay(z);
      },
      newDay(z) {
        applyDay(z);
      },
      onEnter() {
        prints = [];
        bugT = 15;
        ambT = 3;
      },
      drawUnder: drawUnder
    });
  });

  // ================================================================== 매표소
  const CSS =
    '.sx-btns{display:grid;gap:8px;margin:10px 0 6px}' +
    '.sx-btns .btn{width:100%;white-space:normal;text-align:left;line-height:1.3}' +
    '.sx-btns .btn small{display:block;font-weight:600;font-size:12px;opacity:.92;margin-top:1px;word-break:keep-all}' +
    '.sx-say{display:flex;gap:8px;align-items:flex-start}.sx-say i{font-style:normal;font-size:20px;line-height:1.1}' +
    '.sx-wal{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0}.sx-wal .chip{box-shadow:none;font-size:13px}' +
    '.item-row.sx-lock{opacity:.5}';
  function sectorFound(s) {
    const l = items.filter(it => it.sector === s.key);
    return [l.filter(it => NG.dex.has(it.id)).length, l.length];
  }
  function pool() {
    return SECTORS.filter(s => s.key !== 'reef' || reefOpen());
  }
  function randomDest() {
    let p = pool();
    if (p.length > 1 && data.last) p = p.filter(s => s.id !== data.last);
    return U.pick(p).id;
  }
  function renderBooth(body, api) {
    const s = NG.state;
    body.appendChild(U.el('div', 'notice sx-say', '<i>🐧</i><span>' + U.esc(view.line) + '</span>'));
    body.appendChild(
      U.el(
        'div',
        'sx-wal',
        '<span class="chip">보유 스파크 <b class="wal sp">⚡ ' + U.fmt(s.spark) + '</b></span><span class="chip sub">🎫 셔틀 티켓 ' + data.tickets + '장</span>'
      )
    );
    if (view.mode === 'main') {
      const box = U.el('div', 'sx-btns');
      box.appendChild(UI.button('🎲 어디든 좋아 (' + FARE_ANY + '⚡)<small>어느 구역에 닿을지는 타 봐야 알아요</small>', '', () => ride('any', null, api)));
      box.appendChild(UI.button('🗺️ 골라서 가기 (' + FARE_PICK + '⚡)<small>한 번 가 본 구역만 고를 수 있어요</small>', '', () => {
        sfx('ui');
        view.mode = 'pick';
        view.line = Object.keys(data.visited).length ? '띠링! 가 보신 구역 중에서 골라 주세요.' : '아직 가 보신 구역이 없네요. 먼저 "어디든 좋아"로 떠나 보세요!';
        api.nav = 0;
        api.refresh(false);
      }));
      const tk = UI.button('🎫 보유 티켓으로 타기 (' + data.tickets + '장)<small>티켓 한 장으로 "어디든 좋아" 한 번</small>', '', () => ride('ticket', null, api));
      if (data.tickets <= 0) tk.disabled = true;
      box.appendChild(tk);
      box.appendChild(UI.button('그만둘래', 'ghost', () => api.close()));
      body.appendChild(box);
      body.appendChild(U.el('div', 'sec', '노선 안내'));
      SECTORS.forEach(s2 => body.appendChild(routeRow(s2, false, api)));
      body.appendChild(U.el('p', 'note', '운행은 아침 6시부터 밤 10시까지. 돌아올 땐 그곳 정류장의 셔틀에 말을 걸어요. 막차는 새벽 2시!'));
    } else {
      body.appendChild(U.el('div', 'sec', '어디로 갈까요? (' + FARE_PICK + '⚡)'));
      SECTORS.forEach(s2 => body.appendChild(routeRow(s2, true, api)));
      const box = U.el('div', 'sx-btns');
      box.appendChild(UI.button('뒤로', 'ghost', () => {
        sfx('ui');
        view.mode = 'main';
        view.line = '띠링! 어디로 모실까요?';
        api.nav = 0;
        api.refresh(false);
      }));
      body.appendChild(box);
    }
  }
  function routeRow(s, pickable, api) {
    const n = data.visited[s.id] || 0,
      known = n > 0,
      f = sectorFound(s);
    const row = U.el(
      'div',
      'item-row' + (known ? '' : ' sx-lock'),
      known
        ? '<span class="ico">' + s.icon + '</span><span class="it"><b>' + U.esc(s.name) + '</b><small>' + U.esc(s.desc) + ' · ' + n + '번 다녀옴</small></span>'
        : '<span class="ico">❔</span><span class="it"><b>???</b><small>' + (s.key === 'reef' && !reefOpen() ? '부두가 고쳐지면 뱃길 너머 노선이 열린대요' : '아직 가 보지 못한 구역') + '</small></span>'
    );
    if (pickable && known) {
      const acts = U.el('span', 'acts');
      acts.appendChild(UI.button('여기로', 'small', () => ride('pick', s.id, api)));
      row.appendChild(acts);
    } else if (known) row.appendChild(U.el('span', 'stat', '특산 <b>' + f[0] + '</b> / ' + f[1]));
    return row;
  }
  function ride(mode, dest, api) {
    if (!NG.time.within(6, 22)) {
      view.line = '오늘 운행은 끝났어요. 내일 아침 6시에 만나요.';
      sfx('error');
      api.refresh();
      return;
    }
    const cost = mode === 'any' ? FARE_ANY : mode === 'pick' ? FARE_PICK : 0;
    if (mode === 'ticket' && data.tickets <= 0) return;
    if (cost && !NG.wallet.can('spark', cost)) {
      view.line = '스파크가 모자라요. 의뢰판 일을 해 보는 건 어때요?';
      sfx('error');
      api.refresh();
      return;
    }
    if (mode === 'pick' && !(data.visited[dest] > 0)) return;
    if (mode === 'ticket') data.tickets--;
    else NG.wallet.spend('spark', cost, 'ticket');
    const id = dest || randomDest();
    UI.closePanel(true);
    sfx('tiring');
    UI.say(TIRING, mode === 'pick' ? '띠링! ' + SEC[id].name + '행 한 장! 문 닫습니다~' : '띠링! 오늘의 행선지는… ' + SEC[id].name + '!').then(function () {
      sfx('tram');
      if (!Z.travel(id, 'stop', { silent: true })) Z.travel(id, 'stop', { instant: true });
    });
  }
  let boothAt = 0;
  function openBooth() {
    view = { mode: 'main', line: '띠링! 어디로 모실까요?' };
    boothAt = performance.now();
    UI.openPanel({ id: 'shuttle', title: '깜빡 셔틀 매표소', icon: '🚏', render: renderBooth });
  }
  // 터치: 행동 버튼을 누르는 순간 패널이 열리면, 손을 뗄 때 생기는 click 이 패널 바깥(배경)에 떨어져 곧바로 닫혀 버림 → 막 열린 동안의 배경 탭은 무시
  document.addEventListener(
    'click',
    function (e) {
      if (e.target && e.target.id === 'panel-layer' && UI.panelId() === 'shuttle' && performance.now() - boothAt < 450) e.stopPropagation();
    },
    true
  );
  function booth() {
    if (!NG.state || UI.isBlocking()) return;
    if (!isOpen()) {
      sfx('ui');
      UI.say(null, '정류장 불이 꺼져 있어. 가로등이 켜지면 셔틀도 다닌대.');
      return;
    }
    NG.flags.set('lm_shuttle', true);
    if (!NG.time.within(6, 22)) {
      sfx('ui');
      UI.say(TIRING, '오늘 운행은 끝났어요. 내일 아침 6시에 만나요.');
      return;
    }
    if (!data.met) {
      data.met = true;
      sfx('tiring');
      UI.say(TIRING, [
        '띠링! 깜빡 셔틀 매표소예요. 저는 표 찍는 로봇, 띠링이에요.',
        '스파크를 내면 호버 셔틀로 바깥 구역까지 모셔다 드려요. 구역마다 거기서만 만나는 물고기랑 버그가 있답니다.',
        '첫 손님 기념으로 티켓 한 장을 찍어 드릴게요. 띠링!'
      ]).then(function () {
        addTicket(1, 'welcome');
        sfx('spark');
        openBooth();
      });
      return;
    }
    openBooth();
  }
  function returnPrompt() {
    UI.choice(
      null,
      '반짝골로 돌아갈까요?',
      [
        { label: '돌아가기', value: true },
        { label: '조금 더 있을래', value: false }
      ],
      { cancel: 1 }
    ).then(function (ok) {
      if (!ok) return;
      sfx('tram');
      Z.travel('district', 'shuttle', { silent: true });
    });
  }
  function openCapsule(z) {
    const s = SEC[z.id];
    if (data.capsule[s.id]) {
      UI.toast('빈 캡슐이다. 내일이면 새 캡슐이 어딘가에 떨어져 있을 것이다.', { icon: '🎁' });
      return;
    }
    const pl = planOf(z),
      owned = data.owned.indexOf(s.piece) >= 0;
    let kind = pl.roll < 0.6 ? 'lum' : pl.roll < 0.85 ? 'spark' : 'piece';
    if (!owned && (data.visited[s.id] || 0) >= 3) kind = 'piece';
    if (kind === 'piece' && !NG.inv.canAdd(s.piece, 1)) {
      UI.toast('가방이 가득 차서 캡슐을 열 수 없어요.', { icon: '🎒' });
      sfx('error');
      return;
    }
    data.capsule[s.id] = true;
    NG.player.play('pick', 0.3);
    let what, icon;
    if (kind === 'lum') {
      NG.wallet.add('lumen', pl.lum, 'capsule');
      what = pl.lum + '루멘';
      icon = '💰';
      sfx('coin');
    } else if (kind === 'spark') {
      NG.wallet.add('spark', 5, 'capsule');
      what = '스파크 5개';
      icon = '⚡';
      sfx('spark');
    } else {
      NG.inv.add(s.piece, 1, 'capsule');
      if (!owned) data.owned.push(s.piece);
      what = NG.item(s.piece).name;
      icon = NG.item(s.piece).icon;
      sfx('rare');
    }
    UI.card({ icon: icon, title: what, sub: '보물 캡슐 · ' + s.name, badge: kind === 'piece' && !owned ? 'NEW' : '' });
    UI.say(null, '딸깍! 캡슐 안에 ' + U.josa(what, '이', '가') + ' 들어 있었다.' + (kind === 'piece' ? ' 짓기(🔨)에서 옥상이나 골목에 놓을 수 있다.' : ''));
    refreshTracker();
  }

  // ================================================================== 버그 보충 · 발자국 · 소리
  function spawnBug(z, minD) {
    const B = NG.bugs,
      p = NG.player;
    if (!z.def.bugs || !z._c || B.list.length >= 3) return null;
    const ok = B.types().filter(B.okNow);
    if (!ok.length) return null;
    const it = U.wpick(ok, t => t.w || 10),
      spots = z._c.bug[it.id] || z._c.ground;
    for (let i = 0; i < 24 && spots.length; i++) {
      const q = U.pick(spots);
      if (W.solid(z, q[0], q[1])) continue;
      const x = q[0] * T + 8,
        y = q[1] * T + 10;
      if (U.dist(x, y, p.x, p.y) < minD || B.list.some(b => U.dist(b.x, b.y, x, y) < 28)) continue;
      return B.spawn(it.id, q[0], q[1]);
    }
    return null;
  }
  function ambience(s) {
    const a = NG.audio;
    if (!a || !a.tone) return;
    if (s.key === 'marsh') {
      a.tone(180, 0.09, 'square', 0.016, 0, 120);
      a.tone(180, 0.09, 'square', 0.016, 0.17, 120);
    } else if (s.key === 'reef') {
      a.tone(1500, 0.07, 'triangle', 0.018, 0, 2100);
      a.tone(1700, 0.09, 'triangle', 0.018, 0.13, 2300);
    } else if (s.key === 'spore') a.tone(U.pick([660, 784, 988]), 0.3, 'sine', 0.014);
    else if (s.key === 'snow') a.tone(U.pick([1318, 1568]), 0.35, 'sine', 0.009);
    else if (a.noise) a.noise(0.9, 0.012, 0, 500, 0.6);
  }
  if (NG.audio && NG.audio.addSfx) {
    NG.audio.addSfx('tiring', function () {
      NG.audio.tone(1320, 0.09, 'square', 0.05);
      NG.audio.tone(1760, 0.16, 'square', 0.05, 0.1);
    });
    NG.audio.addSfx('tram', function () {
      NG.audio.tone(200, 0.55, 'sawtooth', 0.03, 0, 620);
      NG.audio.noise(0.55, 0.03, 0, 900, 0.7);
    });
  }

  // ================================================================== 피처
  NG.sectors = {
    list: SECTORS,
    addTicket: addTicket,
    tickets: () => data.tickets,
    visited: id => (id ? data.visited[id] || 0 : Object.assign({}, data.visited)),
    isOpen: isOpen,
    open: booth
  };
  NG.features.register({
    id: 'sectors',
    init() {
      const st = document.createElement('style');
      st.textContent = CSS;
      document.head.appendChild(st);
    },
    reset() {
      data = fresh();
      trip = null;
      prints = [];
    },
    load(saved) {
      data = Object.assign(fresh(), saved || {});
      ['visited', 'taken', 'capsule'].forEach(k => {
        if (!data[k] || typeof data[k] !== 'object' || Array.isArray(data[k])) data[k] = {};
      });
      if (!Array.isArray(data.owned)) data.owned = [];
      data.tickets = Math.max(0, data.tickets | 0);
    },
    save() {
      return data;
    },
    newDay() {
      ensureDay();
      Object.keys(Z.inst).forEach(id => {
        if (SEC[id]) applyDay(Z.inst[id]);
      });
      NG.flags.set('lm_shuttle', isOpen());
      refreshTracker();
    },
    update(dt) {
      const s = inSector();
      if (!s) return;
      const z = Z.cur,
        p = NG.player;
      // 막차: 새벽 2시가 되면 자동으로 돌아감
      if (NG.time.within(2, 6)) {
        if (NG.fishing.active) NG.fishing.cancel();
        UI.toast('막차 시간이에요! 반짝골로 돌아갑니다.', { icon: '🚌', ms: 4200 });
        sfx('tram');
        Z.travel('district', 'shuttle', { silent: true });
        return;
      }
      if (z.def.bugs) {
        bugT -= dt;
        if (bugT <= 0) {
          bugT = 15;
          spawnBug(z, 88);
        }
      }
      ambT -= dt;
      if (ambT <= 0) {
        ambT = U.rf(5, 11);
        ambience(s);
      }
      if (s.key === 'snow') {
        const now = NG.env.t;
        while (prints.length && now - prints[0].t > 4) prints.shift();
        stepT -= dt;
        if (p.moving && stepT <= 0) {
          stepT = 0.2;
          const tl = W.tileOf(p.x, p.y),
            nm = W.tdef(z, tl[0], tl[1]).name;
          if (nm === 'SS_SNOW' || nm === 'SS_ALT') {
            const side = prints.length % 2 ? 2 : -2,
              v = p.dir === 0 || p.dir === 3;
            prints.push({ x: Math.round(p.x + (v ? side : 0)), y: Math.round(p.y - 1 + (v ? 0 : side * 0.5)), t: now });
            if (prints.length > 48) prints.shift();
          }
        }
      }
    },
    drawOverlay(ctx, view2) {
      const s = inSector();
      if (s && FX[s.key]) FX[s.key](ctx, Z.cur, view2, NG.env.t);
    },
    onAction(t) {
      if (t.type === 'landmark' && t.id === 'shuttle') {
        booth();
        return true;
      }
      if (t.type === 'obj' && t.kind === 'shuttlecar' && isOpen()) {
        UI.say(null, '깜빡 셔틀이 조용히 떠 있다. 표는 매표기 옆의 띠링에게서 끊을 수 있다.');
        return true;
      }
      return false;
    }
  });

  // ================================================================== 이벤트
  NG.events.on('zone:create', function (e) {
    if (e.id !== 'district') return;
    const z = e.zone,
      cand = [[9, 4], [7, 4], [9, 5], [7, 5]];
    for (let i = 0; i < cand.length; i++) {
      const c = cand[i];
      if (W.inb(z, c[0], c[1]) && !W.solid(z, c[0], c[1]) && !z.objs.has(c[1] * z.w + c[0]) && W.add(z, c[0], c[1], { k: 'sec_bot' })) {
        z.keyTiles.push([c[0], c[1] + 1]);
        break;
      }
    }
  });
  NG.events.on('zone:enter', function (e) {
    const s = SEC[e.id];
    if (!NG.state) return;
    if (s) {
      const z = Z.cur;
      applyDay(z);
      // 코어가 미리 뿌린 버그 대신, 이 구역 규칙(자리·거리)대로 다시 채움
      if (z.def.bugs) {
        NG.bugs.list.length = 0;
        for (let i = 0; i < 3; i++) spawnBug(z, 60);
      }
      if (e.from && e.from !== e.id) {
        const first = !(data.visited[s.id] > 0);
        data.visited[s.id] = (data.visited[s.id] || 0) + 1;
        data.last = s.id;
        trip = { id: s.id, n: 0, val: 0 };
        NG.events.emit('sector:visit', { id: s.id, first: first, count: data.visited[s.id] });
        if (first) {
          sfx('fanfare');
          UI.card({ icon: s.icon, title: s.name, sub: s.desc, badge: '새 구역', ms: 4200 });
        } else UI.toast(s.name + '에 도착했어요.', { icon: s.icon, ms: 2200 });
        if (!data.told) {
          data.told = true;
          UI.toast('돌아갈 땐 정류장의 셔틀에 말을 걸어요. 막차는 새벽 2시!', { icon: '🚌', ms: 5200 });
        }
      }
    } else if (e.from && SEC[e.from]) {
      if (trip && trip.n > 0) UI.toast('반짝골 도착! 이번 나들이 수확: ' + trip.n + '개 (약 ' + U.lum(trip.val) + '어치)', { icon: '🧺', ms: 4200 });
      else if (e.id === 'district') UI.toast('반짝골에 도착했어요.', { icon: '🚌', ms: 2000 });
      trip = null;
    }
    refreshTracker();
  });
  NG.events.on('gain', function (e) {
    if (!trip || !inSector() || e.source === 'debug' || e.source === 'capsule') return;
    trip.n += e.n;
    trip.val += (NG.item(e.id).sell || 0) * e.n;
  });
  NG.events.on('game:start', function () {
    if (!NG.state) return;
    ensureDay();
    Object.keys(Z.inst).forEach(id => {
      if (SEC[id]) {
        Z.inst[id]._plan = null;
        applyDay(Z.inst[id]);
      }
    });
    NG.flags.set('lm_shuttle', isOpen());
    refreshTracker();
  });
  NG.events.on('flag', function (e) {
    if (e.key !== 'lamps' || !NG.state) return;
    NG.flags.set('lm_shuttle', isOpen());
    if (e.value && !e.prev && !UI.titleOpen) UI.toast('정류장에 불이 들어왔어요! 깜빡 셔틀이 다시 다녀요.', { icon: '🚏', ms: 4200 });
  });
  NG.events.on('dex:complete', function (e) {
    if (e.cat !== 'sector' || data.dexPaid) return;
    data.dexPaid = true;
    NG.wallet.add('spark', 30, 'dex');
    UI.toast("도감 '바깥 구역' 완성! 스파크 30 획득", { icon: '⚡', ms: 3600 });
  });
})();
