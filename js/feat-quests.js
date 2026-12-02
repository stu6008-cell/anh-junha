// 반짝골 일기 — feat-quests.js : 오늘의 의뢰판(일일 의뢰 · 스파크 보상 · 개근)과 길잡이 수첩(12단계 안내)
// 다른 피처(고철굴·셔틀·장터·랭킹·프로젝트)와는 NG.events 로만 이어지고, 그 피처가 없으면 해당 의뢰/길잡이 단계는 건너뜁니다.
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    G = NG.gfx,
    px = G.px,
    P = NG.PAL,
    T = NG.T,
    el = U.el,
    esc = U.esc;

  // ================================================================== 보상 조각: 개근 네온
  NG.props.art.nstreak = function (c, x, y, t) {
    px(c, '#3a3050', x + 7, y + 3, 2, 12);
    px(c, '#3a3050', x + 4, y + 13, 8, 2);
    const on = Math.sin(t * 4.2 + x) > -0.92,
      gold = on ? P.yellow : '#8a7a3a',
      rib = on ? P.pink : '#7a2a55',
      rib2 = on ? P.cyan : '#1f6a62';
    px(c, '#23233a', x + 1, y - 14, 14, 17);
    px(c, rib, x + 4, y - 13, 2, 5);
    px(c, rib2, x + 10, y - 13, 2, 5);
    px(c, rib, x + 5, y - 9, 2, 2);
    px(c, rib2, x + 9, y - 9, 2, 2);
    px(c, gold, x + 5, y - 7, 6, 8);
    px(c, gold, x + 4, y - 6, 8, 6);
    px(c, '#23233a', x + 6, y - 5, 4, 4);
    px(c, on ? '#ffffff' : '#b8b090', x + 7, y - 4, 2, 2);
  };
  NG.addItems([
    {
      id: 'd_streak',
      name: '개근 네온',
      icon: '🎖️',
      cat: 'decor',
      sell: 0,
      nosell: true,
      score: 30,
      desc: '의뢰판을 7일 내리 비운 이웃에게만 주는 메달 모양 네온 사인.',
      place: { type: 'neon', solid: true, art: 'nstreak', glow: { c: 'amber', r: 34 } }
    }
  ]);

  // ================================================================== 일일 의뢰 템플릿
  const TIER = ['쉬움', '보통', '도전'];
  const TPL = {
    q_fruit: { tier: 0, icon: '🍊', n: 6, text: '빛열매 {n}개 줍기', tip: '공원의 홀로나무를 흔들면 떨어져요.', spark: 8, lum: 80 },
    q_part: { tier: 0, icon: '⚙️', n: 4, text: '떠밀려온 부품 {n}개 줍기', tip: '운하 남쪽 자갈 물가를 살펴봐요.', spark: 8, lum: 80 },
    q_cable: { tier: 0, icon: '🪢', n: 5, text: '엉킨 케이블 {n}개 뽑기', tip: '길에 돋아난 케이블 앞에서 행동!', spark: 8, lum: 60 },
    q_talk: { tier: 0, icon: '💬', n: 4, text: '이웃 {n}명과 이야기하기', tip: '이웃마다 깨어 있는 시간이 달라요.', spark: 8, lum: 60 },
    q_plant: { tier: 0, icon: '🌱', n: 4, text: '씨앗 {n}개 심기', tip: '내 옥상 화분칸에 심어요. 씨앗은 딸깍 상점에서 팔아요.', spark: 8, lum: 60 },
    q_build: { tier: 0, icon: '🔨', n: 5, text: '내 옥상에 조각 {n}개 놓기', tip: '옥상에서 짓기 모드(B 또는 🔨)를 열어요.', spark: 8, lum: 80 },
    q_fish: { tier: 1, icon: '🎣', n: [3, 5], text: '물고기 {n}마리 낚기', tip: '❗가 뜨며 찌가 쑥 들어갈 때 눌러요.', spark: 12, lum: 120 },
    q_bug: { tier: 1, icon: '🦋', n: [2, 4], text: '버그 {n}마리 잡기', tip: '살금살금 다가가서 뜰채를 휘둘러요.', spark: 12, lum: 120 },
    q_scrap: { tier: 1, icon: '🔧', n: 2, text: '고철 더미 {n}곳을 끝까지 두드리기', tip: '야적장 고철 더미를 8초 안에 여섯 번!', spark: 12, lum: 100 },
    q_harvest: { tier: 1, icon: '🥬', n: 3, text: '작물 {n}개 수확하기', tip: '옥상에 다 자란 작물이 기다리고 있어요.', spark: 12, lum: 120 },
    q_request: { tier: 1, icon: '❗', n: 1, text: '이웃 부탁 {n}건 들어주기', tip: '머리 위에 ❗가 뜬 이웃에게 말을 걸어요.', spark: 12, lum: 100 },
    q_gift: { tier: 1, icon: '🎁', n: 2, text: '선물 {n}번 하기', tip: '이웃에게 말을 걸고 선물하기를 골라요.', spark: 12, lum: 80 },
    q_sell: { tier: 1, icon: '💰', n: 800, unit: 'ℓ', text: '하루 동안 {n}ℓ어치 팔기', tip: '모은 것을 상점이나 장터에 팔아요.', spark: 12, lum: 100 },
    q_ore: { tier: 1, icon: '⛏️', n: 6, text: '광석 {n}개 캐기', tip: '고철굴에서 광맥을 두드려요.', spark: 12, lum: 120 },
    q_hot: { tier: 1, icon: '🔥', n: 3, text: '장터에서 인기 품목 {n}개 팔기', tip: '장터 시세판에서 오늘 값이 오른 것을 찾아봐요.', spark: 12, lum: 100 },
    q_rare: { tier: 2, icon: '🐟', n: 1, text: '드묾 이상 물고기 {n}마리 낚기', tip: '반짝이는 물결에 찌를 던져 봐요.', spark: 15, lum: 150 },
    q_night: { tier: 2, icon: '🌙', n: 2, text: '밤(20~05시)에 버그 {n}마리 잡기', tip: '밤에만 나오는 버그도 있어요.', spark: 15, lum: 150 },
    q_dex: { tier: 2, icon: '📖', n: 1, text: '도감에 새 항목 {n}개 올리기', tip: '시간과 날씨, 장소를 바꿔 가며 찾아봐요.', spark: 15, lum: 150 },
    q_sector: { tier: 2, icon: '🚌', n: 1, text: '셔틀 타고 바깥 구역 다녀오기', tip: '정류장 매표기에서 셔틀을 타요.', spark: 15, lum: 150 },
    q_deliver: { tier: 2, icon: '📦', n: 1, text: '납품: {item} {n}개 의뢰판에 넣기', tip: '가방에 모아서 여기서 바로 넣을 수 있어요.', spark: 15, lum: 0 }
  };
  const TPL_IDS = Object.keys(TPL);
  // 줍거나 캔 것만 세도록, 산 것·받은 것은 뺌
  const NOT_FOUND_SRC = { buy: 1, gift: 1, request: 1, start: 1, debug: 1, quest: 1, guide: 1, heartgift: 1, craft: 1, trade: 1, market: 1 };

  // ================================================================== 길잡이 12단계
  // goals: k = 진행 키, need = 필요 횟수, feat = 이 목표가 기대는 피처 (없으면 목표가 빠짐)
  const STEPS = [
    {
      title: '첫인사', icon: '👋', desc: '집 앞의 보리와 대화하기',
      goals: [{ k: 'bori', label: '보리와 대화하기', short: '보리와 대화', need: 1 }],
      reward: { lum: 200 },
      tips: ['방향키나 WASD로 걸어요. 터치는 왼쪽 아래 조이스틱!', '보리 앞에 서서 Space(터치는 오른쪽 아래 행동 버튼)를 누르면 말을 걸어요.']
    },
    {
      title: '골목 한 바퀴', icon: '🗺️', desc: '이웃 3명에게 인사하기',
      goals: [{ k: 'met', label: '이웃에게 인사하기', short: '인사', need: 3 }],
      reward: { spark: 5, items: [['fr_tangerine', 3]] },
      tips: ['골목을 돌며 이웃에게 말을 걸어요. 이웃마다 깨어 있는 시간이 달라요.', '매일 첫 대화는 하트를 조금 채워 줘요. 수첩(Q)의 이웃 탭에서 볼 수 있어요.']
    },
    {
      title: '채집 입문', icon: '🦋', desc: '버그 1마리 잡고 빛열매 4개 줍기',
      goals: [
        { k: 'bug', label: '버그 잡기', short: '버그', need: 1 },
        { k: 'fruit', label: '빛열매 줍기', short: '빛열매', need: 4 }
      ],
      reward: { spark: 10 },
      tips: ['버그는 Shift를 누른 채(터치는 조이스틱을 살짝만) 살금살금 다가가 행동 버튼으로 잡아요.', '공원의 홀로나무 앞에서 행동 버튼을 누르면 빛열매가 떨어져요. 주운 것은 도감(C)에 기록돼요.']
    },
    {
      title: '첫 거래', icon: '💰', desc: '딸깍 상점에서 뭐든 팔기',
      goals: [{ k: 'sell', label: '물건 팔기', short: '상점에서 팔기', need: 1 }],
      reward: { lum: 100, spark: 10 },
      tips: ['딸깍 상점은 시장 골목에 있고 09~21시에 열어요.', '문 앞에서 행동 버튼을 누르고 팔기 탭에서 주운 것을 팔아요.']
    },
    {
      title: '손맛', icon: '🎣', desc: '물고기 1마리 낚기',
      goals: [{ k: 'fish', label: '물고기 낚기', short: '물고기 낚기', need: 1 }],
      reward: { lum: 150, spark: 10 },
      tips: ['운하나 부두에서 물을 보고 행동 버튼을 누르면 찌를 던져요.', '살짝 흔들릴 때는 참고, ❗가 뜨며 쑥 들어갈 때 눌러요.']
    },
    {
      title: '내 옥상', icon: '🌱', desc: '고철 더미를 두드리고, 옥상 화분칸에 씨앗 심기',
      goals: [
        { k: 'scrap', label: '고철 더미 두드리기', short: '고철 더미', need: 1 },
        { k: 'plant', label: '씨앗 심기', short: '씨앗 심기', need: 1 }
      ],
      reward: { spark: 10, items: [['s_lettuce', 3]] },
      tips: ['야적장의 고철 더미를 연달아 두드리면 쓸 만한 것이 튀어나와요.', '내 캡슐 하우스 문으로 들어가면 옥상이에요. 화분칸 앞에서 행동 버튼으로 씨앗을 심어요.']
    },
    {
      title: '뚝딱뚝딱', icon: '🔨', desc: '옥상에 조각 3개 놓고 침대에서 자기',
      goals: [
        { k: 'place', label: '옥상에 조각 놓기', short: '조각', need: 3 },
        { k: 'sleep', label: '침대에서 자기', short: '잠자기', need: 1 }
      ],
      reward: { spark: 15, items: [['bf_wood', 10]] },
      tips: ['옥상에서 B(터치는 🔨)를 누르면 짓기 모드예요. 바닥이나 가구를 3개 놓아 보세요.', '저녁 6시가 지나면 캡슐 침대에서 잘 수 있어요. 자면 일기가 저장되고 새 날이 밝아요.']
    },
    {
      title: '의뢰판', icon: '📋', desc: '오늘의 의뢰 1개 완료하고 보상 받기',
      goals: [{ k: 'claim', label: '의뢰 보상 받기', short: '의뢰 보상 받기', need: 1 }],
      reward: { spark: 20 },
      gate: () => (NG.state.day < 2 ? '내일 열려요' : null),
      tips: ['광장 아래쪽 의뢰판이나 📋 버튼(G)으로 오늘의 의뢰를 봐요.', '의뢰는 따로 맡지 않아도 저절로 세어져요. 다 채우면 보상 받기를 눌러 스파크(⚡)를 받아요.']
    },
    {
      title: '반짝 장터', icon: '🏮', desc: '시세판을 보고 장터에서 뭐든 팔기',
      goals: [
        { k: 'mview', label: '장터 시세판 보기', short: '시세판 보기', need: 1, feat: 'market' },
        { k: 'msell', label: '장터에서 팔기', short: '장터에서 팔기', need: 1, feat: 'market' }
      ],
      reward: { lum: 200, spark: 15 },
      gate: () => (NG.state.day < 2 ? '내일 열려요' : NG.time.within(10, 22) ? null : '아침 10시에 열어요'),
      tips: ['시장 골목 끝 장터 천막은 10~22시에 열어요.', '시세는 날마다 달라요. 값이 오른 것을 골라 팔면 이득이에요.']
    },
    {
      title: '고철굴', icon: '⛏️', desc: '고철굴에서 광석 5개 캐기',
      goals: [{ k: 'ore', label: '광석 캐기', short: '광석', need: 5, feat: 'mine' }],
      reward: { spark: 20, items: [['gem_quartz', 2]], altLum: 120 },
      gate: () => (NG.state.day < 3 ? '내일 열려요' : null),
      tips: ['야적장 북동쪽 끝이 고철굴 입구예요.', '광맥 앞에서 행동 버튼을 여러 번 눌러 캐요.']
    },
    {
      title: '불 켜기', icon: '💡', desc: "골목 프로젝트 '가로등 다시 켜기' 완공하기",
      goals: [{ k: 'lamps', label: '가로등 다시 켜기 완공', short: '가로등 켜기', need: 1, feat: 'projects' }],
      reward: { spark: 25 },
      gate: () => (NG.state.day < 2 ? '내일 열려요' : null),
      tips: ['광장 단말기에서 골목 프로젝트에 루멘을 기부할 수 있어요.', '다 모이면 다음 날 아침, 골목 가로등에 불이 들어와요.']
    },
    {
      title: '바깥 구경', icon: '🚌', desc: '셔틀로 바깥 구역에 다녀오고 랭킹판 확인하기',
      goals: [
        { k: 'sector', label: '셔틀로 바깥 구역 다녀오기', short: '셔틀 타기', need: 1, feat: 'sectors' },
        { k: 'rank', label: '골목 랭킹판 확인하기', short: '랭킹판 보기', need: 1, feat: 'ranking' }
      ],
      reward: { lum: 300, spark: 40 },
      gate: () => (hasFeat('sectors') && !NG.flags.get('lamps') && !gdone('sector') ? '가로등이 켜지면 셔틀이 다녀요' : null),
      tips: ['정류장의 셔틀 매표기에서 티켓을 쓰면 바깥 구역으로 떠나요. 티켓 한 장을 넣어 뒀어요!', '광장의 골목 랭킹판에서 이웃들과 내 순위를 볼 수 있어요.']
    }
  ];
  const NSTEP = STEPS.length;
  const GUIDE_TITLE = '반짝골 새 이웃';

  // ================================================================== 상태
  let data = fresh(),
    gen = 0, // 새 게임/이어하기마다 올려서 늦게 도는 타이머를 무효화
    mktPanel = false,
    sawMineBreak = false,
    lastTrack = null,
    trackT = 0,
    lastBtn = null;

  function fresh() {
    return {
      v: 1,
      day: 0, // 지금 붙어 있는 의뢰의 날짜
      quests: [], // [{ tpl, n, item, prog, done, claimed }]
      lastTpls: [],
      talked: [],
      streak: 0,
      lastClear: 0,
      best: 0,
      neon: false,
      seenDay: 0,
      cleared: 0,
      guide: { done: {}, skipped: [], prog: {}, ticket: false, fin: false }
    };
  }
  const started = () => !!(NG.game && NG.game.started && NG.state);
  const hasFeat = id => !!NG.features.get(id);
  const boardOpen = () => NG.state.day >= 2;
  const tplOf = q => TPL[q.tpl] || { tier: 0, icon: '📋', text: '의뢰', spark: 0, lum: 0 };
  const sfx = n => NG.audio && NG.audio.sfx(n);

  // ================================================================== 보상 지급
  function giveItem(id, n) {
    if (!NG.items[id]) return false;
    const got = NG.inv.add(id, n, 'quest');
    let rest = n - got;
    const z = NG.zones.cur;
    while (rest > 0 && z) {
      const me = NG.world.tileOf(NG.player.x, NG.player.y);
      if (!NG.world.drop(z, me[0], me[1], id, 3)) break;
      rest--;
    }
    if (rest > 0) NG.wallet.add('lumen', Math.max(10, NG.item(id).sell | 0) * rest, 'quest');
    if (got < n) NG.ui.toast('가방이 꽉 차서 ' + NG.item(id).name + ' 일부는 발밑에 내려놨어요.', { icon: '🎒', ms: 3000 });
    return true;
  }
  // 셔틀 티켓은 바깥 구역 피처의 것 — 찾을 수 있으면 건네고, 없으면 스파크 25로 대신함
  function giveTicket() {
    if (hasFeat('sectors')) {
      try {
        const S = NG.sectors || NG.shuttle;
        if (S && typeof S.addTicket === 'function') {
          S.addTicket(1, 'quests');
          return '셔틀 티켓 ×1';
        }
        const id =
          ['t_shuttle', 'tk_shuttle', 'it_ticket', 'k_ticket', 'ticket', 'shuttle_ticket'].filter(k => NG.items[k])[0] ||
          Object.keys(NG.items).filter(k => NG.items[k].name === '셔틀 티켓')[0];
        if (id) {
          const it = NG.items[id];
          if (typeof it.onBuy === 'function') it.onBuy(it, 1);
          else giveItem(id, 1);
          return '셔틀 티켓 ×1';
        }
      } catch (e) {
        console.error('[quests] 티켓 지급', e);
      }
    }
    NG.wallet.add('spark', 25, 'quest');
    return '25⚡';
  }
  function rewardText(r) {
    const a = [];
    if (r.lum) a.push(U.lum(r.lum));
    if (r.spark) a.push(r.spark + '⚡');
    (r.items || []).forEach(function (e) {
      if (NG.items[e[0]]) a.push(NG.item(e[0]).name + ' ×' + e[1]);
      else if (r.altLum) a.push(U.lum(r.altLum));
    });
    return a.join(' · ');
  }
  function payReward(r, reason) {
    if (r.lum) NG.wallet.add('lumen', r.lum, reason);
    if (r.spark) NG.wallet.add('spark', r.spark, reason);
    (r.items || []).forEach(function (e) {
      if (!giveItem(e[0], e[1]) && r.altLum) NG.wallet.add('lumen', r.altLum, reason);
    });
  }

  // ================================================================== 일일 의뢰: 뽑기
  function lotCrops() {
    const z = NG.zones.get('lot');
    let ripe = 0,
      empty = 0;
    if (!z) return { ripe: 0, empty: 0 };
    for (let ty = 0; ty < z.h; ty++)
      for (let tx = 0; tx < z.w; tx++) {
        const o = NG.world.raw(z, tx, ty);
        if (o && o.k === 'crop') {
          if ((o.g || 0) >= (o.need || 1)) ripe++;
        } else if (!o && NG.act.isSoil(z, tx, ty)) empty++;
      }
    return { ripe: ripe, empty: empty };
  }
  function tplOk(id) {
    const s = NG.state;
    switch (id) {
      case 'q_cable': {
        const dz = NG.zones.get('district');
        return !!(dz && dz.def.cableCount && dz.def.cableCount(dz) >= TPL.q_cable.n);
      }
      case 'q_plant': {
        const c = lotCrops();
        return c.empty + c.ripe >= TPL.q_plant.n;
      }
      case 'q_harvest':
        return lotCrops().ripe >= TPL.q_harvest.n;
      case 'q_request':
        return Object.keys(s.reqs.offers || {}).some(k => !!s.reqs.offers[k]);
      case 'q_ore':
        return hasFeat('mine') && s.day >= 3;
      case 'q_hot':
        return hasFeat('market') && (!NG.market || !NG.market.data || NG.market.data.hot !== null);
      case 'q_dex':
        return NG.dex.found() < NG.dex.total();
      case 'q_sector':
        return hasFeat('sectors') && !!NG.flags.get('lamps');
      default:
        return true;
    }
  }
  // 납품 품목: 도감에 올린 적 있고, 오늘 구할 수 있는 것
  function deliverPick(rnd) {
    const s = NG.state,
      cats = { fish: 1, bug: 1, part: 1, fruit: 1, scrap: 1, crop: 1 };
    const list = NG.dex.entries().filter(function (it) {
      if (!NG.dex.has(it.id) || !cats[it.cat] || it.nosell) return false;
      const p = NG.economy.basePrice(it.id, 'sell');
      if (!(p >= 25 && p <= 400)) return false;
      if (it.rar === 'r' || it.flag || it.chance) return false;
      if (it.rain && !s.rain) return false;
      if (it.loc === 'deep' && !NG.flags.get('pier')) return false;
      if (it.cat === 'crop' && NG.inv.count(it.id) < 1) return false;
      return true;
    });
    if (!list.length) return null;
    const it = U.pick(list, rnd),
      p = NG.economy.basePrice(it.id, 'sell');
    let n = U.clamp(Math.round(U.rf(150, 400, rnd) / p), 1, 6);
    if (it.cat === 'crop') n = Math.min(n, NG.inv.count(it.id));
    if (it.cat === 'scrap') n = Math.min(n, 3);
    return { item: it.id, n: Math.max(1, n) };
  }
  function makeQuest(id, rnd) {
    const t = TPL[id],
      q = { tpl: id, n: Array.isArray(t.n) ? U.ri(t.n[0], t.n[1], rnd) : t.n, item: null, prog: 0, done: false, claimed: false };
    if (id === 'q_deliver') {
      const d = deliverPick(rnd);
      if (!d) return null;
      q.item = d.item;
      q.n = d.n;
    }
    return q;
  }
  function rollDay(day) {
    const rnd = U.rng((U.hash(NG.SEED, day, 4117) * 4294967296) >>> 0),
      out = [];
    for (let tier = 0; tier < 3; tier++) {
      const ok = TPL_IDS.filter(id => TPL[id].tier === tier && tplOk(id));
      let pool = ok.filter(id => data.lastTpls.indexOf(id) < 0);
      if (!pool.length) pool = ok;
      pool = U.shuffle(pool.slice(), rnd);
      for (let i = 0; i < pool.length; i++) {
        const q = makeQuest(pool[i], rnd);
        if (q) {
          out.push(q);
          break;
        }
      }
    }
    data.quests = out;
    data.lastTpls = out.map(q => q.tpl);
    data.day = day;
    data.talked = [];
  }
  // 날짜가 바뀌었으면 어제 것을 정리하고 새로 붙임
  function ensureDay(announce) {
    const s = NG.state;
    if (s.day >= 2) NG.flags.set('lm_questboard', true);
    if (!boardOpen() || data.day === s.day) return;
    if (data.day > 0 && data.quests.length && data.lastClear !== data.day && data.streak > 0) {
      const before = data.streak;
      data.streak = Math.floor(data.streak / 2);
      if (announce) NG.ui.toast('어제 의뢰를 다 못 끝내서 개근이 ' + before + '일 → ' + data.streak + '일로 줄었어요.', { icon: '📋', ms: 3600 });
    }
    rollDay(s.day);
    if (announce && data.quests.length) NG.ui.toast('의뢰판에 오늘의 의뢰 ' + data.quests.length + '개가 붙었어요.', { icon: '📋', ms: 3000 });
  }

  // ================================================================== 일일 의뢰: 진행 · 보상
  const todays = () => (started() && data.day === NG.state.day ? data.quests : []);
  const claimable = () => todays().filter(q => (q.done || deliverReady(q)) && !q.claimed).length;
  const deliverReady = q => q.tpl === 'q_deliver' && !q.done && !!q.item && NG.inv.count(q.item) >= q.n;
  function qText(q) {
    const t = tplOf(q);
    return t.text.replace('{n}', U.fmt(q.n)).replace('{item}', q.item ? NG.item(q.item).name : '');
  }
  function qLum(q) {
    if (q.tpl === 'q_deliver') return Math.round((NG.economy.basePrice(q.item, 'sell') * q.n * 1.3) / 10) * 10;
    return tplOf(q).lum;
  }
  function bump(tpl, inc, absolute) {
    const qs = todays();
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i];
      if (q.tpl !== tpl || q.done) continue;
      q.prog = Math.min(q.n, absolute ? inc : q.prog + (inc == null ? 1 : inc));
      if (q.prog >= q.n) {
        q.done = true;
        sfx('spark');
        NG.ui.card({ icon: tplOf(q).icon, title: '의뢰 달성!', sub: qText(q) + ' · 📋에서 보상 받기', badge: tplOf(q).spark + '⚡', ms: 3600 });
      }
      changed();
    }
  }
  function streakBonus(k) {
    if (k === 2) return 5;
    if (k === 3) return 10;
    if (k === 5) return 15;
    if (k >= 7 && k % 7 === 0) return 25;
    return 0;
  }
  function claim(q) {
    if (q.claimed) return;
    if (q.tpl === 'q_deliver' && !q.done) {
      if (!deliverReady(q) || !NG.inv.remove(q.item, q.n)) {
        sfx('error');
        NG.ui.toast(U.josa(NG.item(q.item).name, '이', '가') + ' ' + (q.n - NG.inv.count(q.item)) + '개 더 필요해요.', { icon: '📦' });
        return;
      }
      q.prog = q.n;
      q.done = true;
    }
    if (!q.done) return;
    q.claimed = true;
    const t = tplOf(q),
      lum = qLum(q);
    NG.wallet.add('spark', t.spark, 'quest');
    if (lum) NG.wallet.add('lumen', lum, 'quest');
    sfx('coin');
    NG.ui.toast('의뢰 보상을 받았어요! +' + t.spark + '⚡' + (lum ? ' +' + U.lum(lum) : ''), { icon: '📋', ms: 2600 });
    NG.events.emit('quest:claim', { tpl: q.tpl, spark: t.spark, lumen: lum, day: data.day });
    gprog('claim', 1);
    if (data.quests.length && data.quests.every(x => x.claimed) && data.lastClear !== data.day) allClear();
    changed();
  }
  function allClear() {
    data.lastClear = data.day;
    data.streak++;
    data.cleared++;
    data.best = Math.max(data.best, data.streak);
    let spark = 10;
    const k = data.streak,
      extra = [],
      b = streakBonus(k);
    spark += b;
    NG.wallet.add('spark', spark, 'quest');
    if (k === 5) extra.push(giveTicket());
    if (k === 7 && !data.neon) {
      data.neon = true;
      giveItem('d_streak', 1);
      extra.push('개근 네온 🎖️');
    }
    sfx('fanfare');
    NG.ui.card({
      icon: '🎉',
      title: '오늘의 의뢰 완료!',
      sub: '+10⚡' + (b ? ' · 개근 ' + k + '일째 보너스 +' + b + '⚡' : ' · 개근 ' + k + '일째') + (extra.length ? ' · ' + extra.join(' · ') : ''),
      badge: '올클리어',
      ms: 4400
    });
    NG.events.emit('quest:allclear', { day: data.day, streak: k, spark: spark });
  }

  // ================================================================== 길잡이: 진행
  const gd = () => data.guide;
  function curStep() {
    const g = gd();
    for (let n = 1; n <= NSTEP; n++) if (!g.done[n]) return n;
    return NSTEP + 1;
  }
  function goalActive(goal) {
    if (!goal.feat) return true;
    if (!hasFeat(goal.feat)) return false;
    // 셔틀은 가로등이 켜져야 다니므로, 프로젝트 피처가 없고 가로등도 꺼져 있으면 갈 방법이 없음
    if (goal.k === 'sector' && !NG.flags.get('lamps') && !hasFeat('projects')) return false;
    return true;
  }
  const goalsOf = n => STEPS[n - 1].goals.filter(goalActive);
  const gval = goal => Math.min(goal.need, gd().prog[goal.k] | 0);
  function gdone(k) {
    const n = curStep();
    if (n > NSTEP) return true;
    const goal = STEPS[n - 1].goals.filter(x => x.k === k)[0];
    return !goal || gval(goal) >= goal.need;
  }
  const gateOf = n => (STEPS[n - 1].gate ? STEPS[n - 1].gate() : null);
  function metCount() {
    const res = NG.state.res || {};
    return Object.keys(res).filter(id => NG.data.residents[id] && res[id] && res[id].met).length;
  }
  // 지금 단계에 k 목표가 있으면 진행도를 올림 (set 이 true 면 inc 를 그대로 값으로)
  function gprog(k, inc, set) {
    if (!started()) return;
    const n = curStep();
    if (n > NSTEP) return;
    const goal = goalsOf(n).filter(x => x.k === k)[0];
    if (!goal) return;
    const g = gd(),
      before = g.prog[k] | 0,
      after = Math.min(goal.need, set ? inc : before + (inc == null ? 1 : inc));
    if (after <= before) return;
    g.prog[k] = after;
    if (!checkStep()) {
      if (after >= goal.need) sfx('pickup');
      changed();
    }
  }
  function checkStep() {
    const n = curStep();
    if (n > NSTEP) return false;
    const goals = goalsOf(n);
    if (!goals.length || !goals.every(x => gval(x) >= x.need)) return false;
    completeStep(n);
    return true;
  }
  function completeStep(n) {
    const g = gd(),
      st = STEPS[n - 1];
    g.done[n] = true;
    g.prog = {};
    payReward(st.reward, 'guide');
    sfx('pickup');
    NG.ui.card({ icon: '🧭', title: '길잡이 완료! 보상을 받았어요.', sub: st.title + ' · ' + rewardText(st.reward), badge: n + '/' + NSTEP, ms: 3800 });
    NG.events.emit('guide:step', { n: n });
    enterStep(true);
  }
  // 지금 단계로 들어갈 때: 할 수 없는 단계는 건너뛰고, 이미 채워진 조건을 반영
  function enterStep(announce) {
    const g = gd();
    let n = curStep();
    while (n <= NSTEP && !goalsOf(n).length) {
      g.done[n] = true;
      if (g.skipped.indexOf(n) < 0) g.skipped.push(n);
      g.prog = {};
      n = curStep();
    }
    if (n > NSTEP) {
      if (!g.fin) {
        g.fin = true;
        NG.flags.set('title_guide', GUIDE_TITLE);
        const my = gen;
        setTimeout(function () {
          if (my !== gen || !started()) return;
          sfx('fanfare');
          NG.ui.card({ icon: '🎓', title: '길잡이 수첩 완성!', sub: "칭호 '" + GUIDE_TITLE + "'을 얻었어요.", badge: '칭호', ms: 5000 });
        }, 1500);
        NG.events.emit('guide:done', { title: GUIDE_TITLE });
      }
      changed();
      return;
    }
    const st = STEPS[n - 1];
    if (n === NSTEP && !g.ticket && goalsOf(n).some(x => x.k === 'sector')) {
      g.ticket = true;
      const what = giveTicket();
      NG.ui.toast('길잡이 선물: ' + what + '! 셔틀을 타 보세요.', { icon: '🎫', ms: 3600 });
    }
    if (announce) {
      const my = gen;
      setTimeout(function () {
        if (my !== gen || !started() || curStep() !== n) return;
        NG.ui.toast('다음 길잡이 ' + n + '/' + NSTEP + ' · ' + st.title + ': ' + st.desc, { icon: '🧭', ms: 4200 });
      }, 1300);
    }
    // 이미 해 본 일은 다시 시키지 않음
    goalsOf(n).forEach(function (goal) {
      const v = already(goal.k);
      if (v > 0) g.prog[goal.k] = Math.max(g.prog[goal.k] | 0, Math.min(goal.need, v));
    });
    if (!checkStep()) changed();
  }
  // 이 단계에 오기 전에 벌써 해 둔 만큼 (없으면 0)
  function already(k) {
    const s = NG.state,
      st = s.stats || {};
    switch (k) {
      case 'bori':
        return s.res && s.res.bori && s.res.bori.met ? 1 : 0;
      case 'met':
        return metCount();
      case 'bug':
        return st.bugs > 0 ? 1 : 0;
      case 'sell':
        return st.sold > 0 ? 1 : 0;
      case 'fish':
        return st.fish > 0 ? 1 : 0;
      case 'scrap':
        return st.scrapHits > 0 ? 1 : 0;
      case 'plant': {
        if (st.harvest > 0) return 1;
        const z = NG.zones.get('lot');
        let any = 0;
        if (z) z.objs.forEach(o => (any = any || (o && o.k === 'crop' ? 1 : 0)));
        return any;
      }
      case 'place':
        return st.placed | 0;
      case 'sleep':
        return s.day >= 2 ? 1 : 0;
      case 'claim':
        return data.cleared > 0 || data.quests.some(q => q.claimed) ? 1 : 0;
      case 'lamps':
        return NG.flags.get('lamps') ? 1 : 0;
      default:
        return 0;
    }
  }
  // 전에는 없던 피처가 생겼으면, 건너뛴 단계를 되살림
  function reviveSkipped() {
    const g = gd();
    g.skipped = g.skipped.filter(function (n) {
      if (STEPS[n - 1] && goalsOf(n).length) {
        delete g.done[n];
        return false;
      }
      return true;
    });
  }

  // ================================================================== HUD: 길잡이 칩 / 의뢰 칩 / 버튼 강조
  function goalChip(goal) {
    const v = gval(goal);
    if (v >= goal.need) return '✔' + goal.short;
    return goal.need > 1 ? goal.short + ' ' + v + '/' + goal.need : goal.short;
  }
  function trackerText() {
    const n = curStep();
    if (n > NSTEP) return null;
    const st = STEPS[n - 1],
      gate = gateOf(n);
    return '길잡이 ' + n + '/' + NSTEP + ' · ' + (gate ? st.title + ' (' + gate + ')' : goalsOf(n).map(goalChip).join(', '));
  }
  function dailyText() {
    const qs = todays();
    if (!qs.length) return null;
    const c = claimable(),
      got = qs.filter(q => q.claimed).length;
    if (got >= qs.length) return null;
    return '오늘의 의뢰 ' + got + '/' + qs.length + (c ? ' · 보상 ' + c + '개 받기!' : '');
  }
  function changed() {
    if (!started()) return;
    const g = trackerText(),
      d = g ? null : dailyText(),
      key = (g || '') + '|' + (d || '');
    if (key !== lastTrack) {
      lastTrack = key;
      NG.hud.setTracker('guide', g ? { icon: '🧭', text: g, onClick: () => openPanel('guide') } : null);
      NG.hud.setTracker('daily', d ? { icon: '📋', text: d, onClick: () => openPanel('board') } : null);
    }
    const b = claimable() > 0;
    if (b !== lastBtn) {
      lastBtn = b;
      NG.hud.renderButtons();
    }
    placeTrackers();
    if (NG.ui.panelId() === 'quests' && !refreshing) {
      refreshing = true;
      try {
        NG.ui.refreshPanel();
      } finally {
        refreshing = false;
      }
    }
  }
  let refreshing = false;
  // 좁은 화면에서는 왼쪽 위 칩과 오른쪽 위 버튼 줄이 같은 높이에서 겹치므로, 겹칠 때만 칩을 버튼 줄 아래로 내림
  function placeTrackers() {
    const box = document.getElementById('hud-trackers'),
      btn = document.getElementById('hud-buttons');
    if (!box || !btn) return;
    if (!box.children.length) {
      if (box.style.marginTop) box.style.marginTop = '';
      return;
    }
    const cur = parseFloat(box.style.marginTop) || 0,
      a = box.getBoundingClientRect();
    if (!a.width) return;
    const top = a.top - cur; // 밀지 않았을 때의 윗선
    let need = 0;
    for (let i = 0; i < btn.children.length; i++) {
      const r = btn.children[i].getBoundingClientRect();
      if (r.width && r.left < a.right + 4 && r.bottom + 4 > top) need = Math.max(need, Math.ceil(r.bottom + 5 - top));
    }
    if (Math.abs(need - cur) >= 1) box.style.marginTop = need ? need + 'px' : '';
  }
  window.addEventListener('resize', function () {
    if (started()) setTimeout(placeTrackers, 60);
  });

  // ================================================================== 패널
  function css() {
    if (document.getElementById('quests-css')) return;
    const st = document.createElement('style');
    st.id = 'quests-css';
    st.textContent = [
      '.q-card{border:1.5px solid rgba(57,230,208,.42);border-radius:12px;padding:9px 10px 8px;margin:8px 0;background:rgba(255,255,255,.04)}',
      '.q-card.ready{border-color:var(--yellow);box-shadow:0 0 12px rgba(255,229,107,.28);background:rgba(255,229,107,.07)}',
      '.q-card.claimed{opacity:.6;border-style:dashed}',
      '.q-top{display:flex;align-items:flex-start;gap:8px}',
      '.q-ico{font-size:24px;line-height:1.15;width:30px;text-align:center;flex:0 0 auto}',
      '.q-txt{flex:1 1 auto;min-width:0;font-weight:700;font-size:14.5px;line-height:1.4;word-break:keep-all}',
      '.q-txt small{display:block;font-weight:400;font-size:12px;opacity:.78;margin-top:1px}',
      '.q-tier{display:inline-block;font-style:normal;font-size:11px;font-weight:800;border-radius:6px;padding:0 7px;margin-right:6px;vertical-align:1px}',
      '.q-tier.t0{background:rgba(125,255,138,.22);color:#b9ffc0}.q-tier.t1{background:rgba(255,179,71,.25);color:#ffd9a0}.q-tier.t2{background:rgba(255,79,163,.28);color:#ffc0df}',
      '.q-bar{height:8px;border-radius:6px;background:rgba(255,255,255,.12);overflow:hidden;margin:7px 0 6px}',
      '.q-bar i{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,var(--cyan),var(--green))}',
      '.q-bot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;min-height:30px}',
      '.q-rw{font-size:13px;font-weight:800;color:var(--yellow)}.q-rw b{color:#fff;font-weight:800;margin-right:6px}',
      '.q-stamp{font-weight:900;color:var(--green);border:2px solid var(--green);border-radius:8px;padding:1px 9px;transform:rotate(-5deg);font-size:13px;letter-spacing:1px}',
      '.q-all{display:flex;align-items:center;gap:8px;border-radius:12px;padding:8px 10px;margin:10px 0 4px;background:rgba(180,140,255,.14);border:1.5px dashed rgba(180,140,255,.6);font-size:13px;font-weight:700;word-break:keep-all}',
      '.q-all.ok{background:rgba(125,255,138,.13);border-color:var(--green);color:#c9ffd0}',
      '.q-streak{font-size:12.5px;text-align:center;opacity:.9;margin:8px 0 2px;word-break:keep-all}',
      '.q-sp{font-weight:800;color:var(--yellow);font-size:13px;white-space:nowrap}',
      '.g-head{font-size:13px;margin:2px 0 4px;word-break:keep-all}',
      '.g-step{display:flex;gap:9px;padding:7px 6px;border-bottom:1px solid rgba(255,255,255,.07);align-items:flex-start}',
      '.g-num{flex:0 0 auto;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;background:rgba(255,255,255,.1);margin-top:1px}',
      '.g-main{flex:1 1 auto;min-width:0;font-size:13.5px;line-height:1.45;word-break:keep-all}',
      '.g-main b{font-size:14.5px}.g-main small{display:block;font-size:12px;opacity:.8}',
      '.g-step.done{opacity:.62}.g-step.done .g-num{background:rgba(125,255,138,.3);color:#c9ffd0}',
      '.g-step.todo{opacity:.5}',
      '.g-step.cur{border:1.5px solid rgba(255,229,107,.7);border-radius:12px;background:rgba(255,229,107,.08);margin:6px 0;padding:9px 8px}',
      '.g-step.cur .g-num{background:var(--yellow);color:#23233a}',
      '.g-goal{display:block;font-size:13px;font-weight:700;margin-top:3px}.g-goal.ok{color:var(--green)}',
      '.g-tip{display:block;font-size:12.5px;opacity:.88;margin-top:4px;padding-left:1.25em;text-indent:-1.25em}',
      '.g-gate{display:inline-block;margin-top:5px;font-size:12px;font-weight:800;color:var(--yellow);border:1px dashed var(--yellow);border-radius:8px;padding:1px 8px}',
      '.g-rw{display:block;margin-top:5px;font-size:12.5px;font-weight:800;color:var(--yellow)}'
    ].join('\n');
    document.head.appendChild(st);
  }
  function setExtra(api) {
    if (api.extra) api.extra.innerHTML = '<span class="q-sp">⚡ ' + U.fmt(NG.wallet.get('spark')) + '</span>';
  }
  function streakLine() {
    const today = data.lastClear === data.day && data.day === NG.state.day,
      k = data.streak,
      next = k + 1;
    let m = next;
    while (!streakBonus(m)) m++;
    const b = streakBonus(m),
      plus = '+' + b + '⚡' + (m === 5 ? ' · 셔틀 티켓' : m === 7 && !data.neon ? ' · 개근 네온 🎖️' : ''),
      when = m === next ? (today ? '내일 보너스 ' : '오늘 보너스 ') + plus : '개근 ' + m + '일째에 ' + plus;
    if (today) return '🎖️ 개근 ' + k + '일째 · ' + when;
    if (k > 0) return '🎖️ 개근 ' + k + '일 이어가는 중 · ' + when;
    return '🎖️ 의뢰 세 개를 모두 끝내면 개근이 시작돼요.';
  }
  function questCard(q, api) {
    const t = tplOf(q),
      deliver = q.tpl === 'q_deliver',
      have = deliver && !q.done ? Math.min(q.n, NG.inv.count(q.item)) : Math.min(q.n, q.prog),
      ready = !q.claimed && (q.done || deliverReady(q)),
      lum = qLum(q),
      card = el('div', 'q-card' + (q.claimed ? ' claimed' : ready ? ' ready' : ''));
    card.appendChild(
      el(
        'div',
        'q-top',
        '<span class="q-ico">' +
          (deliver && q.item ? NG.item(q.item).icon : t.icon) +
          '</span><span class="q-txt"><i class="q-tier t' +
          t.tier +
          '">' +
          TIER[t.tier] +
          '</i>' +
          esc(qText(q)) +
          (q.claimed ? '' : '<small>' + esc(t.tip) + '</small>') +
          '</span>'
      )
    );
    card.appendChild(el('div', 'q-bar', '<i style="width:' + Math.round((have / q.n) * 100) + '%"></i>'));
    const bot = el(
      'div',
      'q-bot',
      '<span class="q-rw"><b>' +
        (deliver && !q.done ? '가방에 ' : '') +
        U.fmt(have) +
        '/' +
        U.fmt(q.n) +
        (t.unit || '') +
        '</b>' +
        t.spark +
        '⚡' +
        (lum ? ' ' + U.lum(lum) : '') +
        '</span>'
    );
    if (q.claimed) bot.appendChild(el('span', 'q-stamp', '완료!'));
    else if (ready)
      bot.appendChild(
        NG.ui.button(deliver && !q.done ? '납품하고 보상 받기' : '보상 받기', 'small', function () {
          claim(q);
          api.refresh();
        })
      );
    else bot.appendChild(el('span', 'dim', deliver ? '모으는 중' : '진행 중'));
    card.appendChild(bot);
    return card;
  }
  function renderBoard(body, api) {
    setExtra(api);
    const s = NG.state;
    if (!boardOpen()) {
      body.appendChild(el('p', 'empty', '의뢰판이 아직 텅 비어 있어요.<br>내일 아침에 새 의뢰가 붙어요.'));
      body.appendChild(el('p', 'note', '의뢰를 끝내면 스파크(⚡)를 받아요. 스파크는 셔틀 티켓 같은 특별한 것에 써요.'));
      return;
    }
    ensureDay(false);
    const qs = todays();
    if (!qs.length) {
      body.appendChild(el('p', 'empty', '내일 아침에 새 의뢰가 붙어요.'));
      return;
    }
    data.seenDay = s.day;
    body.appendChild(el('p', 'note', '의뢰는 따로 맡지 않아도 저절로 세어져요. 보상은 오늘 안에 받아야 해요!'));
    qs.forEach(q => body.appendChild(questCard(q, api)));
    const all = data.lastClear === data.day;
    body.appendChild(
      el('div', 'q-all' + (all ? ' ok' : ''), all ? '<span>🎉</span><span>오늘의 의뢰 완료! 내일 아침에 새 의뢰가 붙어요.</span>' : '<span>🎁</span><span>세 개 모두 보상을 받으면 +10⚡</span>')
    );
    body.appendChild(el('p', 'q-streak', esc(streakLine())));
  }
  function renderGuide(body, api) {
    setExtra(api);
    const g = gd(),
      cur = curStep(),
      doneN = Object.keys(g.done).length - g.skipped.length;
    if (cur > NSTEP)
      body.appendChild(el('div', 'notice', '🎓 길잡이 수첩을 모두 마쳤어요! 칭호: ' + esc(GUIDE_TITLE)));
    else body.appendChild(el('p', 'g-head', '반짝골 생활을 차근차근 알려 주는 수첩이에요. 지금 할 일은 노란 칸에 있어요. <span class="dim">(' + doneN + '/' + NSTEP + ' 완료)</span>'));
    let curEl = null;
    STEPS.forEach(function (st, i) {
      const n = i + 1,
        isCur = n === cur,
        done = !!g.done[n],
        skipped = g.skipped.indexOf(n) >= 0;
      let html = '<b>' + st.icon + ' ' + esc(st.title) + '</b>';
      if (isCur) {
        const gate = gateOf(n);
        html += '<small>' + esc(st.desc) + '</small>';
        goalsOf(n).forEach(function (goal) {
          const v = gval(goal),
            ok = v >= goal.need;
          html += '<span class="g-goal' + (ok ? ' ok' : '') + '">' + (ok ? '✔ ' : '☐ ') + esc(goal.label) + (goal.need > 1 ? ' (' + v + '/' + goal.need + ')' : '') + '</span>';
        });
        if (gate) html += '<span class="g-gate">⏳ ' + esc(gate) + '</span>';
        st.tips.forEach(function (tip) {
          html += '<span class="g-tip">💡 ' + esc(tip) + '</span>';
        });
        html += '<span class="g-rw">🎁 보상: ' + esc(rewardText(st.reward)) + '</span>';
      } else if (skipped) html += '<small>아직 준비 중인 곳이라 건너뛰었어요.</small>';
      else if (done) html += '<small>' + esc(st.desc) + '</small>';
      else html += '<small>' + esc(st.desc) + ' · 보상 ' + esc(rewardText(st.reward)) + '</small>';
      const row = el(
        'div',
        'g-step ' + (isCur ? 'cur' : done ? 'done' : 'todo'),
        '<span class="g-num">' + (done ? (skipped ? '–' : '✔') : n) + '</span><span class="g-main">' + html + '</span>'
      );
      if (isCur) curEl = row;
      body.appendChild(row);
    });
    body.appendChild(el('p', 'note', '길잡이는 순서대로 하나씩 열려요. 서두르지 않아도 괜찮아요.'));
    if (curEl && api._gScroll !== cur) {
      api._gScroll = cur;
      setTimeout(function () {
        if (curEl.parentNode === body) body.scrollTop = Math.max(0, curEl.offsetTop - body.offsetTop - 44);
      }, 0);
    }
  }
  function openPanel(tab) {
    if (!started()) return;
    if (!tab) tab = curStep() <= NSTEP && !claimable() && (!boardOpen() || curStep() !== 8) ? 'guide' : 'board';
    NG.ui.openPanel({
      id: 'quests',
      title: '오늘의 의뢰판',
      icon: '📋',
      cls: 'wide',
      tab: tab,
      tabs: [
        { id: 'board', label: '📋 오늘의 의뢰', render: renderBoard },
        { id: 'guide', label: '🧭 길잡이 수첩', render: renderGuide }
      ]
    });
    changed();
  }

  // ================================================================== 이벤트
  const on = (name, fn) =>
    NG.events.on(name, function (e) {
      if (started()) fn(e || {});
    });
  const inMarketNow = function () {
    if (mktPanel) return true;
    const z = NG.zones.cur;
    return !!(z && /market/i.test(z.id));
  };
  // 장터 피처가 알려 주는 '오늘의 인기' 분류 (없으면 값이 1.4배 넘게 오른 것으로 판단)
  const hotCat = function (id) {
    try {
      const M = NG.market;
      return !!(M && M.data && M.data.hot && typeof M.catOf === 'function' && M.catOf(id) === M.data.hot);
    } catch (e) {
      return false;
    }
  };
  const facingMarket = function () {
    try {
      const t = NG.act.target();
      return !!(t && t.type === 'landmark' && t.id === 'market');
    } catch (e) {
      return false;
    }
  };

  on('gain', function (e) {
    const it = NG.item(e.id),
      n = e.n || 1;
    if (NOT_FOUND_SRC[e.source]) return;
    if (it.cat === 'fruit') {
      bump('q_fruit', n);
      gprog('fruit', n);
    } else if (it.cat === 'part') bump('q_part', n);
    if (e.source === 'mine' && !sawMineBreak) {
      // 고철굴이 mine:break 를 따로 알리면 그쪽으로만 셈 (같은 광석을 두 번 세지 않게 한 박자 늦게 확인)
      const my = gen;
      setTimeout(function () {
        if (my !== gen || sawMineBreak || !started()) return;
        bump('q_ore', n);
        gprog('ore', n);
      }, 0);
    }
  });
  on('mine:break', function () {
    sawMineBreak = true;
    bump('q_ore', 1);
    gprog('ore', 1);
  });
  on('pull', () => bump('q_cable', 1));
  on('talk', function (e) {
    if (e.resident === 'bori') gprog('bori', 1);
    gprog('met', Math.min(3, metCount()), true);
    if (e.resident && data.day === NG.state.day && data.talked.indexOf(e.resident) < 0) {
      data.talked.push(e.resident);
      bump('q_talk', data.talked.length, true);
    }
  });
  on('plant', function () {
    bump('q_plant', 1);
    gprog('plant', 1);
  });
  on('place', function (e) {
    if (e.zone !== 'lot') return;
    bump('q_build', 1);
    gprog('place', 1);
  });
  on('fish', function (e) {
    bump('q_fish', 1);
    gprog('fish', 1);
    const it = e.item || NG.item(e.id);
    if (it && (it.rar === 'u' || it.rar === 'r')) bump('q_rare', 1);
  });
  on('catch', function () {
    bump('q_bug', 1);
    gprog('bug', 1);
    if (NG.time.within(20, 5)) bump('q_night', 1);
  });
  on('scrap', function (e) {
    gprog('scrap', 1);
    if (e.last) bump('q_scrap', 1);
  });
  on('harvest', () => bump('q_harvest', 1));
  on('request:done', () => bump('q_request', 1));
  on('gift', () => bump('q_gift', 1));
  on('sell', function (e) {
    const n = e.n || 1,
      total = e.total || 0,
      market = e.source === 'market' || e.source === 'consign' || inMarketNow();
    bump('q_sell', total);
    gprog('sell', 1);
    if (market) {
      gprog('msell', 1);
      const base = NG.economy.basePrice(e.id, 'sell'),
        unit = e.unit || (n ? total / n : 0);
      if (e.hot || (base > 0 && unit >= base * 1.4) || hotCat(e.id)) bump('q_hot', n);
    }
  });
  on('dex:new', () => bump('q_dex', 1));
  on('sector:visit', function () {
    bump('q_sector', 1);
    gprog('sector', 1);
  });
  on('zone:enter', function (e) {
    // 바깥 구역 피처가 sector:visit 를 내지 않더라도 놓치지 않게
    if (e.id && /^sec/i.test(e.id) && hasFeat('sectors')) {
      bump('q_sector', 1);
      gprog('sector', 1);
    }
    changed();
  });
  on('rank:view', () => gprog('rank', 1));
  on('project:done', function () {
    if (NG.flags.get('lamps')) gprog('lamps', 1);
  });
  on('flag', function (e) {
    if (e.key === 'lamps' && e.value) {
      gprog('lamps', 1);
      changed();
    }
  });
  on('sleep', () => gprog('sleep', 1));
  on('shop:open', function (e) {
    if (e.shop && /market/i.test(e.shop)) {
      mktPanel = true;
      gprog('mview', 1);
    }
  });
  on('panel:open', function (e) {
    const id = e.id || '';
    if (/rank/i.test(id)) gprog('rank', 1);
    if (/market/i.test(id) || (hasFeat('market') && !{ quests: 1, bag: 1, dex: 1, notebook: 1, help: 1 }[id] && facingMarket())) {
      mktPanel = true;
      gprog('mview', 1);
    }
  });
  on('panel:close', function () {
    mktPanel = false;
    changed();
  });
  on('inv', () => changed());
  on('game:start', function () {
    gen++;
    lastTrack = null;
    lastBtn = null;
    mktPanel = false;
    sawMineBreak = false;
    ensureDay(false);
    reviveSkipped();
    enterStep(false);
    changed();
  });

  // 터치 행동 버튼으로 패널을 바로 열면, 손을 뗄 때 생기는 click 이 패널 바깥(어두운 배경)에 떨어져 곧바로 닫혀 버림 → 그 한 번만 삼킴
  let actDownT = 0,
    swallow = false;
  document.addEventListener(
    'pointerdown',
    function (e) {
      swallow = false;
      const t = e.target;
      actDownT = t && t.closest && t.closest('#btn-act') ? performance.now() : 0;
    },
    true
  );
  document.addEventListener(
    'click',
    function (e) {
      if (!swallow) return;
      swallow = false;
      if (e.target && e.target.id === 'panel-layer') e.stopPropagation();
    },
    true
  );

  // ================================================================== 화면 위 표시 (길잡이 화살표 / 의뢰판 느낌표)
  function lmTop(id) {
    const m = NG.landmarks && NG.landmarks[id];
    return m ? { x: (m.tx + m.w / 2) * T, y: m.ty * T - 24 } : null;
  }
  const tileTop = (tx, ty, up) => ({ x: tx * T + 8, y: ty * T - (up || 6) });
  function guideTarget(zid) {
    const n = curStep();
    if (n > NSTEP) return null;
    let t = null;
    switch (n) {
      case 1: {
        const b = NG.ents && NG.ents.get && NG.ents.get('bori');
        if (b && b.zone === zid && !b.hidden) return { x: b.x, y: b.y - 28 - (G.charLift ? G.charLift(b.sprite) : 0) };
        t = tileTop(22, 6, 4);
        break;
      }
      case 4:
        t = tileTop(34, 16, 4);
        break;
      case 6:
        if (!gdone('scrap')) t = tileTop(35, 4, 10);
        else if (zid === 'district') t = tileTop(16, 6, 4);
        else return null;
        break;
      case 7:
        if (zid === 'lot') return gdone('place') && !gdone('sleep') ? { x: 6 * T, y: 3 * T - 10 } : null;
        t = tileTop(16, 6, 4);
        break;
      case 8:
        t = boardOpen() ? lmTop('questboard') : null;
        break;
      case 9:
        t = lmTop('market');
        break;
      case 10:
        t = lmTop('mine');
        break;
      case 11:
        t = lmTop('terminal');
        break;
      case 12:
        t = gdone('sector') ? lmTop('rankboard') : goalsOf(12).some(x => x.k === 'sector') ? lmTop('shuttle') : lmTop('rankboard');
        break;
      default:
        return null;
    }
    if (!t) return null;
    if (zid === 'district') return t;
    if (zid === 'lot') return { x: 2 * T + 8, y: 2 * T + 2 }; // 골목으로 내려가는 문
    return null;
  }
  // dir: 0 아래, 1 왼쪽, 2 오른쪽, 3 위 — (x, y) 가 화살촉 끝
  function arrow(c, x, y, dir, col) {
    const v = dir === 0 || dir === 3,
      s = dir === 0 || dir === 2 ? -1 : 1; // 촉에서 꼬리 쪽으로 가는 방향
    const row = function (color, i, w) {
      if (w < 0) return;
      if (v) px(c, color, x - w, y + s * i, w * 2 + 1, 1);
      else px(c, color, x + s * i, y - w, 1, w * 2 + 1);
    };
    for (let i = -1; i <= 4; i++) row('#0b0d1a', i, Math.min(4, i + 1));
    for (let i = 5; i <= 9; i++) row('#0b0d1a', i, 2);
    for (let i = 0; i <= 3; i++) row(col, i, i);
    for (let i = 4; i <= 8; i++) row(col, i, 1);
  }
  function drawGuide(c, view, zid) {
    const t = guideTarget(zid);
    if (!t) return false;
    const bob = Math.round(Math.sin(NG.env.t * 5) * 2),
      mx = 12,
      top = 40,
      bot = 14;
    if (t.x >= view.x + mx && t.x <= view.x + view.w - mx && t.y >= view.y + top - 16 && t.y <= view.y + view.h - bot) {
      arrow(c, Math.round(t.x), Math.round(t.y) + bob, 0, P.yellow);
      return true;
    }
    const cx = U.clamp(t.x, view.x + mx, view.x + view.w - mx),
      cy = U.clamp(t.y, view.y + top, view.y + view.h - bot),
      dx = t.x - (view.x + view.w / 2),
      dy = t.y - (view.y + view.h / 2);
    let dir;
    if (Math.abs(dx) * view.h > Math.abs(dy) * view.w) dir = dx < 0 ? 1 : 2;
    else dir = dy < 0 ? 3 : 0;
    const ox = dir === 1 ? -bob : dir === 2 ? bob : 0,
      oy = dir === 3 ? -bob : dir === 0 ? bob : 0;
    c.globalAlpha = 0.9;
    arrow(c, Math.round(cx) + ox, Math.round(cy) + oy, dir, P.yellow);
    c.globalAlpha = 1;
    return true;
  }
  function drawBoardMark(c, view) {
    if (!boardOpen() || NG.ui.isBlocking()) return;
    const qs = todays();
    if (!qs.length) return;
    const ready = claimable() > 0;
    if (!ready && data.seenDay === NG.state.day) return;
    const p = lmTop('questboard');
    if (!p || p.x < view.x - 8 || p.x > view.x + view.w + 8 || p.y < view.y - 8 || p.y > view.y + view.h + 16) return;
    const x = Math.round(p.x) - 4,
      y = Math.round(p.y) - 6 + Math.round(Math.sin(NG.env.t * 4) * 1.5),
      col = ready ? P.yellow : P.cream;
    px(c, '#0b0d1a', x - 1, y, 9, 10);
    px(c, '#0b0d1a', x, y - 1, 7, 12);
    px(c, col, x, y, 7, 10);
    px(c, '#0b0d1a', x + 2, y + 10, 3, 2);
    px(c, col, x + 3, y + 10, 1, 1);
    px(c, P.pink, x + 3, y + 1, 1, 5);
    px(c, P.pink, x + 3, y + 7, 1, 2);
  }

  // ================================================================== 피처 등록
  NG.features.register({
    id: 'quests',
    init() {
      css();
      NG.hud.addButton({
        id: 'quests',
        icon: '📋',
        label: '의뢰판 · 길잡이',
        key: 'KeyG',
        order: 35,
        onClick() {
          if (NG.ui.panelId() === 'quests') NG.ui.closePanel();
          else openPanel();
        },
        active: () => claimable() > 0
      });
      NG.notebook.addTab({ id: 'q_board', label: '⚡ 의뢰', order: 22, render: renderBoard });
      NG.notebook.addTab({ id: 'q_guide', label: '🧭 길잡이', order: 24, render: renderGuide });
    },
    reset() {
      data = fresh();
      gen++;
      lastTrack = null;
      lastBtn = null;
      mktPanel = false;
      sawMineBreak = false;
      NG.hud.setTracker('guide', null);
      NG.hud.setTracker('daily', null);
    },
    load(saved) {
      if (!saved || typeof saved !== 'object') return;
      const base = fresh(),
        g = Object.assign(base.guide, saved.guide || {});
      data = Object.assign(base, saved);
      data.guide = g;
      if (!g.done || typeof g.done !== 'object') g.done = {};
      if (!g.prog || typeof g.prog !== 'object') g.prog = {};
      if (!Array.isArray(g.skipped)) g.skipped = [];
      if (!Array.isArray(data.lastTpls)) data.lastTpls = [];
      if (!Array.isArray(data.talked)) data.talked = [];
      data.quests = (Array.isArray(data.quests) ? data.quests : []).filter(q => q && TPL[q.tpl] && (q.tpl !== 'q_deliver' || NG.items[q.item]));
    },
    save() {
      return data;
    },
    newDay() {
      if (!started()) return;
      ensureDay(true);
      changed();
    },
    update(dt) {
      trackT += dt;
      if (trackT < 0.5) return;
      trackT = 0;
      changed();
    },
    drawOverlay(ctx, view) {
      if (!started()) return;
      const z = NG.zones.cur;
      if (!z) return;
      const guided = !NG.ui.isBlocking() && drawGuide(ctx, view, z.id);
      if (z.id === 'district' && !(guided && curStep() === 8)) drawBoardMark(ctx, view);
    },
    onAction(t) {
      if (t.type !== 'landmark' || t.id !== 'questboard') return false;
      if (!boardOpen()) {
        NG.ui.say(null, ['의뢰판이 텅 비어 있어. 내일부터 붙는대.']);
        return true;
      }
      if (performance.now() - actDownT < 200) swallow = true;
      openPanel('board');
      return true;
    }
  });

  NG.quests = {
    open: openPanel,
    get data() {
      return data;
    },
    step: curStep,
    streak: () => data.streak,
    claimable: claimable
  };
})();
