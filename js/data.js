// 반짝골 일기 — data.js : 팔레트, 아이템 표, 물고기/버그 출현 규칙, 주민과 대사, 상점 진열 데이터
(function () {
  'use strict';
  const NG = window.NG;
  const D = NG.data = {};

  // ------------------------------------------------------------------ 팔레트
  NG.PAL = {
    ink: '#0b0d1a', indigo: '#151936', night: '#141226',
    asphalt: '#3d3c5c', asphaltD: '#34334f', asphaltL: '#48476a',
    road: '#353450', plaza: '#4c4a70', plazaL: '#59577f',
    moss: '#2f6b5a', mossL: '#3d8a70', mossD: '#275a4c',
    bank: '#5d5a7a', bankL: '#757296', bankD: '#454261',
    water: '#1f4a80', waterL: '#3a78b0', harbor: '#1b4274', deep: '#14305c', deepL: '#27528c',
    bridge: '#6a5878', bridgeD: '#54455f', plank: '#7a6650', plankD: '#5f4f3e', plankL: '#8f7a62',
    gravel: '#55516e', gravelL: '#7a769a', yard: '#4a4455', rust: '#b5653a',
    wall: '#1c1a33', wallL: '#2a2850', roof: '#3a4f55', roofL: '#456066', roofD: '#2c3d42',
    bodyA: '#2b3156', bodyB: '#3a2f55', bodyC: '#24404a',
    pink: '#ff4fa3', cyan: '#39e6d0', violet: '#b48cff', amber: '#ffb347', yellow: '#ffe56b', green: '#7dff8a',
    warm: '#ffb86b', cream: '#f4e3c8', white: '#ffffff', red: '#ff5a5a', blue: '#5aa0ff',
    metal: '#8a8fa8', metalD: '#5a5f78', metalL: '#c8d0e0', dark: '#23233a'
  };

  // ------------------------------------------------------------------ 도감 분류
  [['fish', '물고기', '🐟'], ['bug', '버그', '🦋'], ['part', '부품', '⚙️'], ['fruit', '빛열매', '🍊'], ['crop', '작물', '🥬'], ['scrap', '고철 보물', '🧲']]
    .forEach(c => NG.dex.addCategory({ id: c[0], name: c[1], icon: c[2] }));

  // ------------------------------------------------------------------ 아이템
  const items = [];
  const add = (id, name, icon, cat, sell, extra) => { items.push(Object.assign({ id: id, name: name, icon: icon, cat: cat, sell: sell }, extra || {})); };

  // 물고기 12종 — loc: canal 운하 / harbor 항구 / deep 깊은 물, when: any|day|night, rain: 비 필요, rar: c 흔함 / u 드묾 / r 희귀
  add('f_cancarp', '깡통 붕어', '🐟', 'fish', 40, { dex: 'fish', loc: 'canal', when: 'any', rar: 'c', desc: '빈 깡통을 집 삼아 사는 붕어. 운하 어디서나 꼬리를 흔든다.' });
  add('f_minnow', '네온 송사리', '🐠', 'fish', 55, { dex: 'fish', loc: 'canal', when: 'any', rar: 'c', desc: '떼 지어 다니면 물속에 간판이 켜진 것 같다.' });
  add('f_shrimp', '나사 새우', '🦐', 'fish', 60, { dex: 'fish', loc: 'harbor', when: 'any', rar: 'c', desc: '꼬리를 돌돌 말아 나사처럼 헤엄친다. 항구의 단골.' });
  add('f_crab', '볼트 게', '🦀', 'fish', 75, { dex: 'fish', loc: 'harbor', when: 'any', rar: 'c', desc: '집게로 볼트를 조이는 게 취미. 옆으로만 걷는다.' });
  add('f_koi', '회로 잉어', '🐡', 'fish', 120, { dex: 'fish', loc: 'canal', when: 'day', rar: 'u', desc: '비늘에 금빛 회로 무늬가 흐른다. 낮에만 수면 가까이 올라온다.' });
  add('f_frog', '배터리 개구리', '🐸', 'fish', 130, { dex: 'fish', loc: 'canal', when: 'any', rain: true, rar: 'u', desc: '비를 맞으면 충전되는 개구리. 비 오는 날 운하에서만 만난다.' });
  add('f_squid', '형광 오징어', '🦑', 'fish', 160, { dex: 'fish', loc: 'harbor', when: 'night', rar: 'u', desc: '밤 항구를 은은하게 밝히는 오징어. 먹물도 형광색.' });
  add('f_cray', '안테나 가재', '🦞', 'fish', 180, { dex: 'fish', loc: 'harbor', when: 'any', rar: 'u', desc: '긴 더듬이로 라디오 전파를 잡는다. 가끔 뉴스를 흥얼거린다.' });
  add('f_octo', '홀로 문어', '🐙', 'fish', 320, { dex: 'fish', loc: 'deep', when: 'night', rar: 'u', desc: '몸이 반쯤 투명한 홀로그램 문어. 깊은 물의 밤 손님.' });
  add('f_turtle', '태엽 거북', '🐢', 'fish', 380, { dex: 'fish', loc: 'deep', when: 'day', rar: 'u', desc: '등에 작은 태엽이 달렸다. 할매의 먼 친척이라는 소문.' });
  add('f_dom', '무지개 데이터돔', '🐬', 'fish', 700, { dex: 'fish', loc: 'deep', when: 'any', rar: 'r', desc: '비늘마다 다른 색 데이터가 흐른다. 깊은 물의 보석.' });
  add('f_catfish', '달빛 메기', '🌙', 'fish', 900, { dex: 'fish', loc: 'canal', when: 'night', rain: true, rar: 'r', desc: '비 오는 밤 운하에만 뜨는 전설의 메기. 수염이 달빛처럼 빛난다.' });

  // 버그 10종 — alert 경계 반경(px), flee 도주 속도(px/s), area 출현 구역, when/rain 조건, w 가중치
  add('b_ant', '픽셀 개미', '🐜', 'bug', 30, { dex: 'bug', when: 'day', area: ['road'], alert: 20, flee: 30, w: 30, glow: '#ffb347', desc: '네모난 픽셀 부스러기를 나르는 개미. 길 위를 바쁘게 오간다.' });
  add('b_ladybug', '네온 무당벌레', '🐞', 'bug', 50, { dex: 'bug', when: 'day', area: ['park'], alert: 28, flee: 34, w: 26, glow: '#ff5a5a', desc: '등 무늬가 깜빡깜빡. 홀로나무를 흔들면 가끔 떨어진다.' });
  add('b_butterfly', '글리치 나비', '🦋', 'bug', 80, { dex: 'bug', when: 'day', rain: false, area: ['park', 'plaza'], alert: 36, flee: 55, w: 22, fly: true, glow: '#b48cff', desc: '날갯짓할 때마다 색이 지지직 바뀐다. 맑은 낮에만 난다.' });
  add('b_bee', '윙윙 드론벌', '🐝', 'bug', 90, { dex: 'bug', when: 'day', area: ['park', 'station'], alert: 36, flee: 58, w: 18, fly: true, glow: '#ffe56b', desc: '작은 프로펠러로 나는 벌. 꽃 대신 충전기를 찾아다닌다.' });
  add('b_snail', '나사 달팽이', '🐌', 'bug', 70, { dex: 'bug', when: 'any', rain: true, area: ['road', 'park', 'plaza', 'alley', 'yard', 'market'], alert: 12, flee: 10, w: 30, glow: '#39e6d0', desc: '나사 모양 껍데기를 진 달팽이. 비 오는 날이면 어디든 나온다.' });
  add('b_cricket', '전파 귀뚜라미', '🦗', 'bug', 110, { dex: 'bug', when: 'night', area: ['park'], alert: 40, flee: 80, w: 24, glow: '#7dff8a', desc: '울음소리가 라디오 주파수와 겹친다. 밤 공원의 연주자.' });
  add('b_firefly', '반딧불 봇', '✨', 'bug', 140, { dex: 'bug', when: 'night', area: ['bank'], alert: 32, flee: 55, w: 22, fly: true, glow: '#ffe56b', desc: '꽁무니 전구를 깜빡이며 운하 둑을 떠다닌다.' });
  add('b_beetle', '크롬 풍뎅이', '🪲', 'bug', 200, { dex: 'bug', when: 'night', area: ['yard'], alert: 44, flee: 85, w: 16, glow: '#c8d0e0', desc: '거울처럼 반짝이는 등껍질. 밤의 야적장에서만 보인다.' });
  add('b_spider', '정전기 거미', '🕷️', 'bug', 260, { dex: 'bug', when: 'night', rain: true, area: ['alley'], alert: 40, flee: 85, w: 16, glow: '#b48cff', desc: '비 오는 밤, 주택 골목 전선에서 내려온다. 만지면 찌릿!' });
  add('b_moth', '황금 오류나방', '🦟', 'bug', 800, { dex: 'bug', when: 'night', hours: [22, 4], area: ['lamp'], flag: 'lamps', chance: 0.04, alert: 48, flee: 110, w: 100, fly: true, glow: '#ffd84a', desc: '켜진 가로등 아래에만 나타나는 금빛 오류. 숨도 죽이고 다가가야 한다.' });

  // 떠밀려온 부품 6종 — w 확률(%)
  add('p_gear', '녹슨 톱니', '⚙️', 'part', 20, { dex: 'part', w: 35, desc: '어느 기계의 일부였을까. 아직 잘 돌아간다.' });
  add('p_screw', '굽은 나사', '🔩', 'part', 25, { dex: 'part', w: 25, desc: '살짝 휘었지만 쓸모는 충분하다고 너트가 말했다.' });
  add('p_lens', '유리 렌즈', '🔍', 'part', 45, { dex: 'part', w: 18, desc: '들여다보면 골목이 거꾸로 보인다.' });
  add('p_disk', '구형 디스크', '💾', 'part', 60, { dex: 'part', w: 12, desc: '옛날 데이터가 잠든 디스크. 미유가 탐낸다.' });
  add('p_battery', '반쪽 배터리', '🔋', 'part', 90, { dex: 'part', w: 7, desc: '반만 남았는데도 따뜻하다.' });
  add('p_chip', '무지개 칩', '💎', 'part', 300, { dex: 'part', w: 3, desc: '빛에 따라 일곱 색으로 반짝이는 귀한 칩.' });

  // 빛열매 3종
  add('fr_tangerine', '네온귤', '🍊', 'fruit', 30, { dex: 'fruit', color: '#ffa53a', desc: '껍질에서 주황 불빛이 새어 나온다. 새콤달콤.' });
  add('fr_peach', '전기복숭아', '🍑', 'fruit', 35, { dex: 'fruit', color: '#ff7eb6', desc: '한입 베어 물면 혀끝이 살짝 찌릿하다.' });
  add('fr_starapple', '별사과', '🍎', 'fruit', 45, { dex: 'fruit', color: '#ffe56b', desc: '자르면 별 모양 씨방이 반짝인다.' });

  // 작물 4종 + 씨앗
  add('c_lettuce', '빛상추', '🥬', 'crop', 70, { dex: 'crop', color: '#7dff8a', desc: '잎맥이 은은하게 빛나는 상추. 아삭아삭.' });
  add('c_tomato', '네온토마토', '🍅', 'crop', 150, { dex: 'crop', color: '#ff5a5a', desc: '밤이 되면 빨간 꼬마전구처럼 보인다.' });
  add('c_pepper', '불꽃고추', '🌶️', 'crop', 240, { dex: 'crop', color: '#ff8a3a', desc: '매운맛 대신 스파크가 튄다는 고추.' });
  add('c_pumpkin', '전구호박', '🎃', 'crop', 520, { dex: 'crop', color: '#ffb347', desc: '속이 환하게 빛나는 호박. 닷새를 기다린 보람.' });
  add('s_lettuce', '빛상추 씨앗', '🌱', 'seed', 10, { buy: 20, seed: { crop: 'c_lettuce', days: 2 }, desc: '화분칸에 심으면 2일 뒤 수확. 비 오는 날은 더 빨리 자란다.' });
  add('s_tomato', '네온토마토 씨앗', '🌱', 'seed', 20, { buy: 40, seed: { crop: 'c_tomato', days: 3 }, desc: '화분칸에 심으면 3일 뒤 수확.' });
  add('s_pepper', '불꽃고추 씨앗', '🌱', 'seed', 30, { buy: 60, seed: { crop: 'c_pepper', days: 4 }, desc: '화분칸에 심으면 4일 뒤 수확.' });
  add('s_pumpkin', '전구호박 씨앗', '🌱', 'seed', 60, { buy: 120, seed: { crop: 'c_pumpkin', days: 5 }, desc: '화분칸에 심으면 5일 뒤 수확. 값이 아주 좋다.' });

  // 고철 전리품
  add('sc_scrap', '고철 조각', '🧱', 'scrap', 15, { w: 50, desc: '평범한 고철. 모으면 꽤 쏠쏠하다.' });
  add('sc_copper', '구리선', '🧵', 'scrap', 30, { dex: 'scrap', w: 30, desc: '돌돌 말린 구리선. 반짝이는 건 대체로 돈이 된다.' });
  add('sc_magnet', '자석', '🧲', 'scrap', 50, { dex: 'scrap', w: 15, desc: '주머니에 넣으면 동전이 달라붙는다.' });
  add('sc_silver', '은빛 기어', '🥈', 'scrap', 150, { dex: 'scrap', w: 70, rare: true, desc: '여섯 번째 타격에서 튀어나온 은빛 톱니.' });
  add('sc_gold', '황금 회로', '🥇', 'scrap', 400, { dex: 'scrap', w: 25, rare: true, desc: '금으로 새긴 회로판. 너트가 보면 눈이 돌아간다.' });
  add('sc_star', '별조각 코어', '⭐', 'scrap', 900, { dex: 'scrap', w: 5, rare: true, desc: '별똥별이 식어서 된 코어라고들 한다.' });

  add('m_cable', '케이블 뭉치', '🪢', 'misc', 5, { desc: '골목에서 뽑은 엉킨 케이블. 푼돈이지만 골목이 깨끗해진다.' });
  add('q_parcel', '배달 꾸러미', '📦', 'quest', 0, { desc: '이웃이 맡긴 꾸러미. 받는 이에게 말을 걸면 전해 준다.', nosell: true });

  // 장식 10종 + 답례 장식 — place: { type: furn|neon, solid, art, glow:{c,r}, h }
  const deco = (id, name, icon, buy, art, extra) => add(id, name, icon, 'decor', Math.floor(buy / 2), Object.assign({ buy: buy, place: Object.assign({ type: 'furn', solid: true, art: art }, (extra && extra.place) || {}) }, extra && extra.desc ? { desc: extra.desc } : {}));
  deco('d_bench', '네온 벤치', '🪑', 200, 'bench', { desc: '등받이에 네온 줄이 들어간 벤치. 앉으면 엉덩이가 따뜻하다.' });
  deco('d_lantern', '종이 초롱', '🏮', 150, 'lantern', { place: { type: 'neon', glow: { c: 'warm', r: 34 } }, desc: '따뜻한 빛을 내는 종이 초롱. 밤에 놓으면 골목이 포근해진다.' });
  deco('d_pot', '홀로 화분', '🪴', 180, 'holopot', { desc: '물을 안 줘도 되는 홀로그램 화분.' });
  deco('d_crt', '낡은 브라운관', '📺', 350, 'crt', { place: { type: 'neon', glow: { c: 'cyan', r: 28 } }, desc: '지지직거리는 화면이 은근히 아늑하다.' });
  deco('d_arcade', '미니 오락기', '🕹️', 600, 'arcade', { place: { type: 'neon', glow: { c: 'violet', r: 32 } }, desc: '동전을 넣지 않아도 데모 화면이 돈다.' });
  deco('d_catsign', '고양이 간판', '🐱', 450, 'catsign', { place: { type: 'neon', glow: { c: 'pink', r: 36 } }, desc: '분홍 네온으로 그린 고양이. 밤에 켜진다.' });
  deco('d_radio', '중고 라디오', '📻', 300, 'radio', { desc: '가끔 지직이의 노래가 나온다는 소문.' });
  deco('d_vending', '자판기', '🥤', 800, 'vending', { place: { type: 'neon', glow: { c: 'cyan', r: 36 } }, desc: '음료는 안 나오지만 불빛은 확실하다.' });
  deco('d_mirrorball', '미러볼 기둥', '🪩', 1200, 'mirrorball', { place: { type: 'neon', glow: { c: 'rainbow', r: 44 } }, desc: '빙글빙글 도는 미러볼. 색이 계속 바뀐다.' });
  deco('d_umbrella', '우산 꽂이', '☂️', 120, 'umbrella', { desc: '비가 잦은 반짝골의 필수품.' });
  deco('d_box', '보리의 배달 상자', '📦', 300, 'box', { desc: '보리가 리본까지 묶어 준 상자.' });

  // 건축 자재 (내 옥상 전용) — type: floor 바닥 / wall 벽 / soil 화분칸 / neon 네온 / furn 가구
  const piece = (id, name, icon, buy, place, desc) => add(id, name, icon, 'build', Math.floor(buy / 2), { buy: buy, place: Object.assign({ lot: true }, place), desc: desc });
  piece('bf_wood', '나무 데크 바닥', '🟫', 20, { type: 'floor', art: 'wood' }, '따뜻한 색 나무 데크. 맨발로 걷고 싶어진다.');
  piece('bf_tile', '체크 타일 바닥', '🔲', 25, { type: 'floor', art: 'check' }, '반듯한 체크무늬 타일.');
  piece('bf_turf', '인조 잔디', '🟩', 25, { type: 'floor', art: 'turf' }, '옥상에 까는 폭신한 잔디.');
  piece('bf_neon', '네온 격자 바닥', '🟪', 60, { type: 'floor', art: 'grid', glow: { c: 'violet', r: 14 } }, '밤이 되면 격자 선이 은은하게 빛난다.');
  piece('bf_soil', '수경 화분칸', '🪴', 150, { type: 'soil', art: 'soil' }, '씨앗을 심을 수 있는 화분칸. 옥상 어디든 놓을 수 있다.');
  piece('bw_metal', '철판 벽', '🧱', 40, { type: 'wall', solid: true, art: 'wmetal' }, '튼튼한 철판 벽. 이어 붙여 방을 만들 수 있다.');
  piece('bw_glass', '유리 벽', '🪟', 60, { type: 'wall', solid: true, art: 'wglass' }, '바깥이 비치는 유리 벽.');
  piece('bw_fence', '덩굴 울타리', '🌿', 30, { type: 'wall', solid: true, art: 'wfence' }, '덩굴이 감긴 낮은 울타리.');
  piece('bn_star', '네온 사인 · 별', '⭐', 220, { type: 'neon', solid: true, art: 'nstar', glow: { c: 'yellow', r: 32 } }, '노란 별 모양 네온 사인.');
  piece('bn_heart', '네온 사인 · 하트', '💗', 220, { type: 'neon', solid: true, art: 'nheart', glow: { c: 'pink', r: 32 } }, '분홍 하트 모양 네온 사인.');
  piece('bn_tube', '네온 튜브 스탠드', '💡', 160, { type: 'neon', solid: true, art: 'ntube', glow: { c: 'cyan', r: 30 } }, '청록빛 네온 튜브. 여러 개 세우면 길이 된다.');
  piece('bt_table', '평상 테이블', '🍵', 140, { type: 'furn', solid: true, art: 'table' }, '차 한 잔 올려 두기 좋은 낮은 테이블.');
  piece('bt_stool', '폭신 스툴', '🛋️', 90, { type: 'furn', solid: true, art: 'stool' }, '작고 폭신한 스툴.');

  // 음식 (국수 포차)
  add('fd_ramen', '반짝 라멘', '🍜', 'food', 40, { buy: 120, food: { buff: 'speed', hours: 6, msg: '후루룩! 발걸음이 가벼워졌다. (이동 속도 +15%)' }, desc: '먹으면 게임 6시간 동안 이동 속도 +15%.' });
  add('fd_oden', '꼬치 어묵', '🍢', 'food', 20, { buy: 60, food: { msg: '뜨끈하다. 마음까지 데워지는 맛.' }, lovedByAll: true, desc: '선물하면 누구나 좋아한다.' });
  add('fd_tea', '버블 전해질티', '🧋', 'food', 30, { buy: 90, food: { buff: 'focus', hours: 6, msg: '정신이 또렷해졌다. (낚시 반응 시간 +0.1초)' }, desc: '먹으면 게임 6시간 동안 낚시 반응 시간이 늘어난다.' });
  add('fd_dumpling', '만두 한 판', '🥟', 'food', 50, { buy: 150, food: { msg: '육즙이 팡! 든든하다.' }, giftBonus: 3, desc: '선물하면 우정이 크게 오른다(+3).' });

  // 특전(열쇠 아이템) — 가방 칸을 차지하지 않음
  add('k_neck', '보리의 번개 목걸이', '⚡', 'key', 0, { key: true, desc: '이동 속도가 영원히 +10%.' });
  add('k_visor', '미유의 야시경', '🕶️', 'key', 0, { key: true, desc: '밤에 버그의 경계 반경이 20% 줄어든다.' });
  add('k_can', '할매의 물조리개', '🚿', 'key', 0, { key: true, desc: '심는 작물이 하루 일찍 자란다.' });
  add('k_song', '지직의 노래', '🎵', 'key', 0, { key: true, desc: '골목 배경음악에 새 곡이 섞여 흐른다.' });
  add('k_glove', '너트의 자석 장갑', '🧤', 'key', 0, { key: true, desc: '매일 물가에 부품이 2개 더 떠밀려 온다.' });

  // 상점 특별 상품 (사는 즉시 적용)
  add('u_bigbag', '넉넉한 가방', '🎒', 'upgrade', 0, { buy: 1500, desc: '가방이 20칸에서 30칸으로 넓어진다.', onBuy() { NG.state.bagSize = 30; NG.ui && NG.ui.toast('🎒 가방이 30칸으로 넓어졌어요!'); }, soldOut() { return NG.state.bagSize >= 30; } });

  NG.addItems(items);

  // 고철 더미 표
  D.scrapCommon = ['sc_scrap', 'sc_copper', 'sc_magnet'];   // + 5% 동전 주머니
  D.scrapRare = ['sc_silver', 'sc_gold', 'sc_star'];
  D.parts = ['p_gear', 'p_screw', 'p_lens', 'p_disk', 'p_battery', 'p_chip'];
  D.rarW = { c: 60, u: 30, r: 10 };
  D.rarName = { c: '흔함', u: '드묾', r: '희귀' };
  D.fishWindow = { c: 0.80, u: 0.60, r: 0.45 };
  D.locName = { canal: '운하', harbor: '항구', deep: '깊은 물' };

  // 상점 진열
  D.shopFixed = ['s_lettuce', 's_tomato', 's_pepper', 'bf_soil', 'd_umbrella', 'd_lantern'];        // 매일 고정 6종
  D.shopDecor = ['d_bench', 'd_pot', 'd_crt', 'd_arcade', 'd_catsign', 'd_radio', 'd_vending', 'd_mirrorball']; // 이 중 4종이 날짜 시드로 바뀜
  D.shopBuild = ['bf_wood', 'bf_tile', 'bf_turf', 'bf_neon', 'bw_metal', 'bw_glass', 'bw_fence', 'bn_star', 'bn_heart', 'bn_tube', 'bt_table', 'bt_stool'];
  D.noodleMenu = ['fd_ramen', 'fd_oden', 'fd_tea', 'fd_dumpling'];
  D.lotCost = [0, 2000, 5000, 10000];      // 옥상 확장 1~3단계 비용(ℓ)

  // 우정
  D.heartAt = [5, 12, 22, 35, 50];

  // ------------------------------------------------------------------ 주민
  // hours: [일어나는 시, 자는 시] / likes: 좋아하는 분류·아이템 / reqPool: 부탁으로 고를 품목 [id, 최소, 최대]
  D.residents = {
    bori: {
      id: 'bori', name: '보리', title: '사이보그 시바견 배달부', sprite: 'bori', home: 'h_bori', color: 'amber', pitch: 560, speed: 44,
      hours: [6, 21], likeCats: ['fruit', 'bug'], likeIds: [],
      likeHint: '과일과 버그를 좋아한다.',
      reqPool: [['fr_tangerine', 2, 3], ['fr_peach', 2, 3], ['fr_starapple', 1, 2], ['b_ant', 1, 2], ['b_ladybug', 1, 1], ['b_snail', 1, 1]],
      gifts: { 2: { items: [['s_tomato', 3]] }, 4: { items: [['d_box', 1]] }, 5: { key: 'k_neck' } },
      lines: {
        hello: ['새 이웃이다멍! 짐은 내가 다 날라 놨다멍. 꼬리가 멈추질 않는다멍!'],
        morning: ['좋은 아침이다멍! 오늘 배달은 벌써 세 건 끝냈다멍!', '아침 공기 냄새가 좋다멍! 킁킁, 어디서 국수 끓이는 냄새도 난다멍?'],
        day: ['{name}! 같이 뛸래멍? 네온로 끝에서 끝까지 12초 걸린다멍!', '택배 상자는 냄새만 맡아도 어디로 갈지 안다멍. 코에 내비가 달렸다멍!'],
        evening: ['해 지는 골목이 제일 예쁘다멍. 간판이 하나씩 켜질 때 꼬리가 저절로 흔들린다멍.'],
        night: ['밤에는 살살 걷는다멍. 다들 자니까 발톱 소리도 조심한다멍…'],
        rain: ['비 오는 날엔 털이 찌릿찌릿하다멍… 그래도 배달은 간다멍!', '빗물 웅덩이는 못 참는다멍! 첨벙첨벙이다멍!'],
        chat: ['홀로나무는 흔들면 열매가 두 개씩 떨어진다멍. 하루 지나면 또 열린다멍!', '버그한테는 살금살금 가야 한다멍. 나는 맨날 뛰어가서 다 놓친다멍…', '딸깍 사장님은 아홉 시에 문을 연다멍. 늦잠꾸러기 자판기다멍!', '{name}네 옥상, 놀러 가도 되냐멍? 냄새가 벌써 아늑하다멍!'],
        like: ['우와아! 이거 내가 제일 좋아하는 거다멍! 고맙다멍!!'],
        ok: ['선물이다멍? 고맙다멍! 잘 간직하겠다멍!'],
        gifted: ['오늘은 벌써 선물 받았다멍. 욕심쟁이가 되면 안 된다멍!'],
        reqFetch: ['부탁이 있다멍! {item} {n}개만 구해 줄 수 있냐멍? 배달하느라 시간이 없다멍…'],
        reqDeliver: ['이 꾸러미를 {to}에게 전해 줄 수 있냐멍? 나는 반대쪽 배달이 밀렸다멍!'],
        reqCable: ['길에 케이블이 엉켜서 자꾸 발이 걸린다멍! 5개만 뽑아 주면 좋겠다멍!'],
        reqAccept: ['역시 좋은 이웃이다멍! 기다리겠다멍!'],
        reqDecline: ['괜찮다멍! 바쁘면 다음에 부탁한다멍!'],
        reqRemind: ['부탁한 거, 잊지 않았냐멍? 천천히 해도 된다멍!'],
        reqDone: ['해냈다멍! 최고다멍! 이건 수고비다멍!'],
        parcel: ['꾸러미다멍? 킁킁… {from}의 냄새다멍! 고맙다멍!'],
        heart2: ['우리 이제 진짜 친구다멍! 이거 받아라멍, 씨앗이다멍!'],
        heart4: ['배달 상자를 하나 예쁘게 꾸며 봤다멍. 옥상에 놔 달라멍!'],
        heart5: ['이건 내 번개 목걸이다멍. 걸면 발이 빨라진다멍! 너한테 주고 싶다멍!'],
        glow: ['가로등이 켜지니까 밤 배달이 하나도 안 무섭다멍!']
      }
    },
    miyu: {
      id: 'miyu', name: '미유', title: '네온 바이저를 쓴 고양이 해커', sprite: 'miyu', home: 'h_miyu', color: 'pink', pitch: 700, speed: 38,
      hours: [16, 4], likeCats: ['fish'], likeIds: ['p_disk', 'p_chip'],
      likeHint: '물고기, 디스크와 칩을 좋아한다. 낮에는 잔다.',
      reqPool: [['f_cancarp', 1, 2], ['f_minnow', 1, 2], ['f_shrimp', 1, 2], ['f_crab', 1, 1], ['p_gear', 1, 2], ['p_screw', 1, 2]],
      gifts: { 2: { lumen: 300 }, 4: { items: [['d_catsign', 1]] }, 5: { key: 'k_visor' } },
      lines: {
        hello: ['…새 이웃이냥. 미유다냥. 낮에는 자니까, 볼일은 밤에 보라냥…'],
        morning: ['…아직도 안 잤다냥. 해 뜨는 건 봐도 봐도 눈부시다냥…'],
        day: ['…지금 몇 시냥. 해 떠 있으면 말 걸지 말라냥…'],
        evening: ['…하암. 이제 막 일어났다냥. 모니터 불빛이 눈부시다냥…', '저녁은 건너뛰고 야식부터 먹는 게 해커의 예의다냥…'],
        night: ['운하에 달빛 메기가 떴다는 소문, 들었냥…? 비 오는 밤에만 나온다더라냥.', '밤 골목은 조용해서 좋다냥. 키보드 소리만 또각또각… 최고다냥.'],
        rain: ['빗소리 들으면서 코딩하면 버그가 덜 생긴다냥… 기분 탓이냥?'],
        chat: ['항구 쪽 물고기는 운하랑 종류가 다르다냥. 밤에는 형광 오징어도 올라온다냥…', '구형 디스크에는 옛날 고양이 영상이 들어 있을지도 모른다냥. 보물이다냥…', '가짜 입질에 속으면 초보다냥. 찌가 쑥 들어갈 때까지 참으라냥…', '물 위에 반짝이는 물결이 보이면 거기에 던지라냥. 큰 놈이 숨어 있다냥…'],
        like: ['…오. 이건 좀 마음에 든다냥. 받아 두겠다냥… 고맙다냥.'],
        ok: ['…뭐, 받아는 두겠다냥. 성의는 알겠다냥.'],
        gifted: ['오늘 건 이미 받았다냥. 내일 또 오라냥… 아니, 밤에 오라냥.'],
        reqFetch: ['…귀찮은 부탁 하나 해도 되냥? {item} {n}개가 필요하다냥. 내가 가긴 귀찮다냥…'],
        reqDeliver: ['이거, {to}한테 좀 전해 달라냥. 직접 가려면 이불 밖으로 나가야 한다냥…'],
        reqCable: ['골목 케이블이 내 통신선을 건드린다냥. 5개만 뽑아 주면 핑이 좋아진다냥…'],
        reqAccept: ['…믿는다냥. 느긋하게 기다리겠다냥.'],
        reqDecline: ['…그러냥. 그럼 내가… 아니다, 그냥 안 하겠다냥.'],
        reqRemind: ['부탁한 건… 아직이냥? 급하진 않다냥. 나는 느긋하다냥…'],
        reqDone: ['…해 왔냥. 제법이다냥. 수고비는 넉넉히 넣었다냥.'],
        parcel: ['…{from} 쪽에서 보낸 거냥? 흥, 귀찮게… 고맙다고 전하라냥.'],
        heart2: ['…너, 생각보다 괜찮은 이웃이다냥. 이건 용돈이다냥. 사양 말라냥.'],
        heart4: ['내가 만든 간판이다냥. 밤에 켜면 분홍색으로 빛난다냥… 잘 놓으라냥.'],
        heart5: ['이건 내 야시경이다냥. 밤눈이 밝아져서 버그들이 덜 놀란다냥… 너한테만 주는 거다냥.'],
        glow: ['가로등이 켜져서 좀 눈부시다냥… 뭐, 나쁘진 않다냥.']
      }
    },
    halmae: {
      id: 'halmae', name: '태엽 할매', title: '태엽 감는 거북 정원사', sprite: 'halmae', home: 'h_halmae', color: 'green', pitch: 300, speed: 26,
      hours: [5, 19], likeCats: ['crop'], likeIds: ['d_pot', 'fr_starapple'],
      likeHint: '작물과 화분을 좋아한다.',
      reqPool: [['fr_tangerine', 2, 3], ['fr_peach', 2, 3], ['m_cable', 2, 3], ['c_lettuce', 1, 2], ['fr_starapple', 1, 2]],
      gifts: { 2: { items: [['s_pepper', 3]] }, 4: { items: [['d_pot', 2]] }, 5: { key: 'k_can' } },
      lines: {
        hello: ['어이구, 새 이웃이 왔구먼. 나는 태엽 할매라네. 천천히, 천천히 지내게나.'],
        morning: ['아침 공기가 달구먼. 이럴 땐 잎사귀들도 기지개를 켠다네.'],
        day: ['천천히 하게나. 상추도 사람도 급하면 쓴맛이 나는구먼.', '등 태엽 좀 감아 주겠나? …드르륵. 고맙구먼, 허허.'],
        evening: ['해가 기우는구먼. 나는 일찍 자야 태엽이 오래 간다네.'],
        night: ['이 시간까지 깨어 있다니, 나도 아직 젊구먼. 허허.'],
        rain: ['비가 오는구먼. 옥상 작물들이 쑥쑥 크겠어. 비 오는 날은 하루치를 더 자란다네.'],
        chat: ['씨앗은 딸깍 사장한테서 사면 된다네. 자네 옥상 화분칸에 심어 보게나.', '홀로나무는 내가 젊을 적부터 저 자리에 있었구먼. 한 이백 년쯤 됐나, 허허.', '전구호박은 닷새나 걸리지만, 기다린 만큼 값을 하는구먼.', '화분칸이 모자라면 상점에서 더 사다 놓게나. 옥상은 넓을수록 좋구먼.'],
        like: ['아이고, 이 귀한 걸… 고맙구먼. 잘 키웠네, 잘 키웠어.'],
        ok: ['마음 써 줘서 고맙구먼. 허허.'],
        gifted: ['오늘은 이미 받았구먼. 욕심은 태엽을 녹슬게 한다네.'],
        reqFetch: ['부탁 하나 해도 되겠나? {item} {n}개가 있으면 좋겠구먼. 무릎 태엽이 영 시원찮아서 말이야.'],
        reqDeliver: ['이 보따리를 {to}에게 좀 가져다주겠나? 내 걸음으론 해가 지겠구먼.'],
        reqCable: ['골목에 엉킨 케이블이 꼭 잡초 같구먼. 5개만 뽑아 주겠나?'],
        reqAccept: ['고맙구먼. 서두를 것 없네, 천천히 하게나.'],
        reqDecline: ['괜찮네, 괜찮아. 바쁜 날도 있는 법이구먼.'],
        reqRemind: ['부탁한 건 천천히 해도 된다네. 해 지기 전이면 족하구먼.'],
        reqDone: ['어이구, 벌써 해 왔구먼! 고맙네. 이건 내 성의라네.'],
        parcel: ['{from} 쪽에서 보낸 거구먼? 고맙기도 하지. 자네도 수고했네.'],
        heart2: ['자네를 보면 새싹 보는 것 같구먼. 이 씨앗을 가져가게나. 매콤한 녀석이라네.'],
        heart4: ['내가 아끼던 화분이라네. 자네 옥상이 더 푸르러지면 좋겠구먼.'],
        heart5: ['이 물조리개는 평생 쓰던 거라네. 이걸로 물을 주면 작물이 하루 일찍 자란다네. 자네가 쓰게나.'],
        glow: ['가로등 불빛에 이끼가 반짝이는구먼. 오래 살고 볼 일이야, 허허.']
      }
    },
    jijik: {
      id: 'jijik', name: '지직', title: '거리 공연하는 꼬마 안드로이드', sprite: 'jijik', home: 'h_jijik', color: 'cyan', pitch: 880, speed: 36,
      hours: [10, 24], likeCats: ['scrap'], likeIds: ['d_radio'],
      likeHint: '고철 전리품과 라디오를 좋아한다. 오후엔 광장에서 연주한다.',
      reqPool: [['sc_scrap', 2, 3], ['sc_copper', 1, 2], ['p_gear', 1, 2], ['p_screw', 1, 2], ['m_cable', 2, 3]],
      gifts: { 2: { items: [['d_radio', 1]] }, 4: { items: [['d_mirrorball', 1]] }, 5: { key: 'k_song' } },
      lines: {
        hello: ['ㅈ-지직… 아, 안녕. 나는 지직이야. 노, 노래하는 게 꿈이야… 삐빅.'],
        morning: ['아, 아침이야… 목소리 예열 중이야. 아- 아- ㅈ-지직. 삐빅.'],
        day: ['ㅈ-지직… 오늘은 광장에서 연, 연습할 거야. 삐빅.', '오늘은 음정이 ㅈ-조금 맞았어. 삐빅!'],
        evening: ['해 질 무렵 광장에서 노, 노래해. 드, 들으러 와 줄래? 삐빅.'],
        night: ['밤에는 스피커 볼륨을 ㅈ-줄여야 해. 미유 누나가… 무, 무서워. 삐빅.'],
        rain: ['비, 비 오면 몸에서 ㅈ-지직 소리가 더 나… 고장은 아니야. 삐빅.'],
        chat: ['고철 더미를 두드리면 리, 리듬이 나와. 여섯 번 치면 제일 좋은 게 나온대. 삐빅.', '분수가 켜지면… 그 앞에서 고, 공연하는 게 소원이야. ㅈ-지직…', '관객은 아직 비둘기 드론 세 마리뿐이야. 그, 그래도 좋아. 삐빅.'],
        perform: ['♪ 라, 라라… ㅈ-지직… 아, 듣고 있었어?! 부, 부끄러워. 삐빅.', '♪ 반짝, 반짝… 다, 다음 소절은 아직 못 지었어. 삐빅.'],
        like: ['이, 이거 나 주는 거야?! ㅈ-지직… 회로가 따뜻해졌어. 삐빅!'],
        ok: ['고, 고마워. 소중히 할게. 삐빅.'],
        gifted: ['오늘은 이, 이미 받았어. 너무 받으면 부, 부끄러워… 삐빅.'],
        reqFetch: ['저, 저기… {item} {n}개만 구해 줄 수 있어? 악기 고치는 데 필요해. 삐빅.'],
        reqDeliver: ['이거… {to}한테 전해 줄래? 내가 가면 마, 말을 못 해서… ㅈ-지직.'],
        reqCable: ['케이블에 발이 걸려서 스피커를 떠, 떨어뜨렸어… 5개만 뽑아 줄래? 삐빅.'],
        reqAccept: ['저, 정말? 고마워! 기, 기다릴게. 삐빅!'],
        reqDecline: ['아, 아니야. 괜찮아… ㅈ-지직.'],
        reqRemind: ['부, 부탁한 거… 천천히 해도 돼. 삐빅.'],
        reqDone: ['우와… 진짜 해 줬구나! 이, 이건 답례야. 삐빅!'],
        parcel: ['{from} 쪽에서 나, 나한테? ㅈ-지직… 고마워. 삐빅.'],
        heart2: ['너는 내 첫 번째 패, 팬이야. 이 라디오… 줄게. 내 노래가 나올지도 몰라. 삐빅.'],
        heart4: ['공연용으로 모아 둔 미, 미러볼이야. 네 옥상에서 반짝이면 좋겠어. 삐빅!'],
        heart5: ['너를 위해 노, 노래를 만들었어. 이제 골목에 이 곡이 흐를 거야. ㅈ-지직… 삐빅!'],
        glow: ['가로등이 무대 조명 같아… 용기가 조금 나. 삐빅!']
      }
    },
    nut: {
      id: 'nut', name: '너트', title: '고물 수집 너구리', sprite: 'nut', home: 'h_nut', color: 'yellow', pitch: 400, speed: 40,
      hours: [8, 23], likeCats: ['part'], likeIds: ['sc_silver', 'sc_gold', 'sc_star'],
      likeHint: '부품과 은빛 기어를 좋아한다.',
      reqPool: [['p_gear', 1, 2], ['p_screw', 1, 2], ['p_lens', 1, 1], ['sc_scrap', 2, 3], ['sc_copper', 1, 2], ['f_crab', 1, 1]],
      gifts: { 2: { lumen: 500 }, 4: { items: [['d_vending', 1]] }, 5: { key: 'k_glove' } },
      lines: {
        hello: ['오, 새 얼굴이라구? 난 너트. 이 야적장의 주인… 은 아니고, 제일가는 단골이라구!'],
        morning: ['아침 야적장은 이슬 맞은 고철 냄새가 난다구. 이게 돈 냄새라구!'],
        day: ['이건 쓰레기가 아니라 보물이라구. 보는 눈이 있어야 한다구!', '고철 더미는 하루에 한 번만 털 수 있다구. 쉬지 않고 여섯 번 치는 게 요령이라구!'],
        evening: ['해 질 녘 물가에 가 보라구. 떠밀려온 부품이 반짝거린다구.'],
        night: ['밤의 야적장엔 크롬 풍뎅이가 나온다구. 그 녀석 등껍질, 비싸게 팔린다구!'],
        rain: ['비 온 다음 날엔 물가에 부품이 더 많이 떠밀려 온다구. 장사꾼의 상식이라구!'],
        chat: ['반쪽 배터리? 그거 나한테 넘기라구, 값은 잘 쳐줄 테니.', '무지개 칩을 주웠다면 운이 트인 거라구. 백 개 중에 세 개 나올까 말까라구.', '셈은 내가 골목에서 제일 빠르다구. 딸깍 사장보다 빠르다구!'],
        like: ['오호! 이건 물건이라구! 보는 눈이 있구만, 고맙다구!'],
        ok: ['흠, 나쁘지 않다구. 어디 쓸 데가 있겠지, 고맙다구.'],
        gifted: ['오늘 몫은 받았다구. 장사는 신용이라구, 내일 또 보자구.'],
        reqFetch: ['거래 하나 하자구. {item} {n}개만 구해다 주면 섭섭지 않게 쳐준다구.'],
        reqDeliver: ['이 물건, {to}한테 배달 좀 해 달라구. 배달비는 두둑하다구!'],
        reqCable: ['길에 널린 케이블, 그것도 다 돈이라구. 5개만 뽑아 달라구!'],
        reqAccept: ['좋아, 계약 성립이라구!'],
        reqDecline: ['쳇, 좋은 거래였는데. 마음 바뀌면 오라구.'],
        reqRemind: ['계약은 아직 유효하다구. 오늘 안에만 가져오라구!'],
        reqDone: ['오, 약속을 지키는 이웃이라구! 자, 약속한 값이라구.'],
        parcel: ['{from} 쪽에서 보낸 물건이라구? 흠흠, 상태 좋고. 수고했다구!'],
        heart2: ['단골한테는 덤을 주는 법이라구. 자, 용돈이라구!'],
        heart4: ['창고에서 자판기 하나 건졌다구. 고쳐 놨으니 가져가라구!'],
        heart5: ['이 자석 장갑은 내 영업 비밀이라구. 끼고 있으면 물가에 부품이 더 붙는다구. 너니까 주는 거라구!'],
        glow: ['가로등이 켜지니 밤에도 고물이 잘 보인다구. 장사할 맛 난다구!']
      }
    }
  };
  D.residentOrder = ['bori', 'miyu', 'halmae', 'jijik', 'nut'];

  // 고정 NPC
  D.keepers = {
    ddalkkak: {
      id: 'ddalkkak', name: '딸깍 사장', sprite: 'ddalkkak', pitch: 240, hours: [9, 21],
      lines: {
        first: ['삐-릭! 새 이웃이시군요? 딸깍 상점의 사장, 딸깍입니다요. 뭐든 사고, 뭐든 팝니다요!'],
        open: ['삐-릭! 어서 옵쇼~ 없는 것 빼고 다 있습니다요!', '삐-릭! 오늘도 좋은 물건 들어왔습니다요.', '삐-릭! 팔 물건이 있으시면 값은 넉넉히 쳐 드립니다요.'],
        sold: ['딸깍! 좋은 거래였습니다요.'],
        bought: ['딸깍! 탁월한 선택이십니다요.'],
        closed: ['(문에 쪽지가 붙어 있다) "영업시간: 아침 9시 ~ 밤 9시. 삐-릭! 내일 또 옵쇼~"'],
        bye: ['삐-릭! 또 옵쇼~']
      }
    },
    meokmul: {
      id: 'meokmul', name: '먹물 씨', sprite: 'meokmul', pitch: 200, hours: [17, 2],
      lines: {
        first: ['…어서 오게. 먹물이라 하네. 다시 불을 올리게 됐으니, 국물 맛은 내가 책임지지. 뿌욱.'],
        open: ['…어서 오게. 국물은 기다림이지. 뿌욱.', '비 오는 밤엔 면이 더 쫄깃하다네. 한 그릇 하겠나, 뿌욱.'],
        bought: ['…맛있게 들게. 뿌욱.'],
        closed: ['(포차 불이 꺼져 있다) "장사는 저녁 5시부터 새벽 2시까지."'],
        shut: ['셔터가 굳게 내려가 있다. 녹슨 간판에 "국수"라고 적혀 있다. …언젠가 다시 열리면 좋겠다.']
      }
    }
  };

  // 대사 팩 확장점: NG.addLines('bori', 'chat', ['…'])  /  D.residents[id].lines[pool]
  NG.addLines = function (who, pool, lines) {
    const r = D.residents[who] || D.keepers[who]; if (!r) return;
    r.lines[pool] = (r.lines[pool] || []).concat(lines);
  };

  // 랜드마크 기본 문구 (피처가 onAction 을 처리하기 전까지)
  D.landmarkLines = {
    mine: ['고철굴 입구다. 안쪽에서 서늘한 바람이 불어온다.', '"안전 점검 중 — 곧 개방합니다." 라는 팻말이 걸려 있다.'],
    shuttle: ['바깥 구역으로 가는 셔틀 정류장이다.', '매표기 화면에 "노선 준비 중… 곧 운행합니다"라고 떠 있다.'],
    market: ['반짝 장터 천막이다. 아직 좌판이 비어 있다.', '"개장 준비 중! 조금만 기다려 줍쇼" 라고 적힌 종이가 팔랑거린다.'],
    questboard: ['오늘의 의뢰판이다. 압정 자국만 가득하다.', '"의뢰 접수 곧 시작" 이라는 메모가 한 장 붙어 있다.'],
    rankboard: ['골목 랭킹 게시판이다. 화면에 "집계 준비 중…" 이라고 떠 있다.'],
    terminal: ['광장 단말기다. 화면이 까맣다.', '전원 버튼을 눌러 봐도 "…점검 중…" 이라는 글자만 깜빡인다.'],
    billboard: ['커다란 전광판이다. 지지직거리며 "방송 준비 중" 이라는 글자가 흐른다.']
  };
})();
