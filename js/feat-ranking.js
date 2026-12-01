// 반짝골 일기 — feat-ranking.js : 골목 랭킹 (광장 랭킹판 · 네 개의 리그 · 이웃 골목 라이벌 여덟 · 칭호와 보상)
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    G = NG.gfx,
    px = G.px,
    P = NG.PAL,
    T = NG.T;

  // ================================================================== 리그
  const CATS = [
    {
      id: 'wealth',
      label: '재산',
      king: '루멘 왕',
      icon: '💰',
      color: '#ffe56b',
      top: '루멘 큰손',
      trophy: 'tr_piggy',
      fmt: v => U.fmt(v) + 'ℓ',
      how: '물건을 팔거나 부탁·의뢰 보상으로 번 루멘을 전부 더해요. 써도 줄지 않아요.'
    },
    {
      id: 'dex',
      label: '도감',
      king: '수집 왕',
      icon: '📖',
      color: '#39e6d0',
      top: '걸어 다니는 도감',
      trophy: 'tr_dextower',
      fmt: v => v + '종',
      how: '도감에 새로 적어 넣은 종류의 수예요. 처음 보는 건 일단 주워 봐요.'
    },
    {
      id: 'pop',
      label: '인기',
      king: '단짝 왕',
      icon: '💞',
      color: '#ff4fa3',
      top: '골목의 단짝',
      trophy: 'tr_heartlamp',
      fmt: v => v + '점',
      how: '반짝골 이웃 다섯 명과 쌓은 친밀도를 모두 더해요. 인사·선물·부탁이 지름길!'
    },
    {
      id: 'lot',
      label: '옥상',
      king: '건축 왕',
      icon: '🔨',
      color: '#ffb347',
      top: '옥상 건축왕',
      trophy: 'tr_hammer',
      fmt: v => v + '점',
      how: '내 옥상에 놓은 바닥·벽·가구·네온과 자라는 작물로 점수를 매겨요.'
    }
  ];
  const CAT = {};
  CATS.forEach(function (c) {
    CAT[c.id] = c;
    c.dim = G.shade(c.color, 0.45); // 전광판의 꺼진 순위등 색
  });
  const CAP = { dex: 64, pop: 240 };
  // 순위 보상 (리그마다 한 번씩)
  const REWARDS = [
    { rank: 6, spark: 15 },
    { rank: 3, spark: 30, lumen: 300 },
    { rank: 1, spark: 60, trophy: true }
  ];

  // ================================================================== 라이벌 (이웃 골목 사람들 — 직접 만날 수는 없다)
  // s = 시작 점수 [재산, 도감, 인기, 옥상], g = 하루 성장
  const RIVALS = [
    {
      id: 'bling',
      name: '번쩍 형님',
      who: '금니가 번쩍이는 두꺼비 전당포 주인',
      s: [14000, 10, 2, 110],
      g: [2500, 1.0, 2, 20],
      board: '돈은 번쩍번쩍해야 제맛이지, 음하하!',
      extra: '내 금니 하나가 네 가방보다 무겁다고, 음하하!',
      over: '음하… 하? 내 위에 이름이 있잖아! 충격으로 금니가 다 시리다!'
    },
    {
      id: 'gugu',
      name: '구구 선장',
      who: '시간 약속에 목숨 거는 비둘기 택배 선장',
      s: [9000, 15, 22, 30],
      g: [2300, 1.6, 5.5, 9],
      board: '구구! 정시 배달, 정시 저축!',
      extra: '구구! 지각은 없다, 2등도 없다! …방금 건 희망 사항이다, 구구!',
      over: '구구?! 추월 시각 기록 완료! 내일 정시에 되찾으러 간다, 구구!'
    },
    {
      id: 'gak',
      name: '각설',
      who: '직각을 사랑하는 비버 건축 로봇',
      s: [6500, 7, 6, 150],
      g: [2000, 0.9, 3, 26],
      board: '직각이 아니면 집이 아니다. 삐.',
      extra: '오늘의 기울기 0도. 완벽하다. 삐.',
      over: '순위 계산 오차 없음. 너의 승리다. …옥상 견학을 요청한다. 삐.'
    },
    {
      id: 'pingpong',
      name: '핑퐁 쌍둥이',
      who: '서로 말을 이어받는 탁구공 드론 둘',
      s: [5000, 12, 30, 18],
      g: [1700, 1.4, 6.5, 7],
      board: '핑! …퐁! 우린 둘이라 두 배야!',
      extra: '핑! 친구도 …퐁! 두 배로 사귀지!',
      over: '핑! 졌다… …퐁! 그래도 박수는 두 배로 쳐 줄게!'
    },
    {
      id: 'dalgo',
      name: '달고',
      who: '달고나를 파는 판다 사이보그',
      s: [3500, 5, 45, 50],
      g: [1500, 0.8, 7.5, 12],
      board: '하나 먹고 갈래? 달고나는 우정의 맛이야.',
      extra: '달고나는 살살 떼야 해. 순위도 살살 올라가는 거야.',
      over: '와, 나를 넘었네! 축하 기념으로 달고나 하나 더 얹어 줄게!'
    },
    {
      id: 'som',
      name: '솜솜',
      who: '털 스웨터를 입은 양 바리스타, 모두의 친구',
      s: [2500, 3, 60, 70],
      g: [1200, 0.6, 8, 16],
      board: '오늘도 포근한 하루 보내~',
      extra: '따뜻한 라테 한 잔이면 누구든 친구가 돼~',
      over: '어머, 나보다 인기쟁이네~ 비결 좀 알려 줘, 커피는 내가 살게~'
    },
    {
      id: 'morae',
      name: '모래',
      who: '사막여우 탐험가 안드로이드',
      s: [1500, 24, 15, 8],
      g: [1000, 2.0, 4.5, 5],
      board: '아직 못 본 생물이 있다니, 가슴이 뛰어!',
      extra: '발자국이 없는 길이 제일 좋은 길이야. 도감이 그렇게 말해 줬어!',
      over: '나보다 많이 찾았다고? 대단해! 어디서 봤는지 지도에 표시 좀 해 줘!'
    },
    {
      id: 'slow',
      name: '느릿',
      who: '도감 말고는 전부 느린 나무늘보 프로그래머',
      s: [600, 18, 10, 3],
      g: [500, 2.0, 3.5, 2],
      board: '…도감… 한 쪽만… 더…',
      extra: '…서두르면… 버그가… 놀라니까…',
      over: '…어… 추월… 당했네… 축하는… 내일쯤… 도착할 거야…'
    }
  ];

  // ================================================================== 저장 데이터
  let data = fresh();
  let cur = null; // 마지막으로 계산한 순위표 { cat: rows }
  let dirty = false,
    acc = 0;
  function fresh() {
    const rivals = {};
    RIVALS.forEach(r => (rivals[r.id] = startOf(r)));
    return { v: 1, day: 1, rivals: rivals, earned: 0, best: {}, claimed: {}, lastRank: {}, prev: {}, passed: {}, seen: false, hello: false, tier: 1 };
  }
  function startOf(r) {
    const o = {};
    CATS.forEach((c, i) => (o[c.id] = r.s[i]));
    return o;
  }
  // 하루치 성장: 날짜와 (라이벌, 리그)로 정해지는 값이라 다시 불러와도 같은 숫자가 나온다
  function grow(r, ci, v, day) {
    const cat = CATS[ci].id,
      h = U.hash(NG.SEED, day, U.hashStr(r.id + ':' + cat));
    let n = v + r.g[ci] * (0.8 + 0.4 * h);
    n = cat === 'wealth' ? Math.round(n / 10) * 10 : Math.round(n * 100) / 100;
    if (CAP[cat]) n = Math.min(CAP[cat], n);
    return n;
  }
  function scoreAt(r, ci, day) {
    let v = r.s[ci];
    for (let d = 2; d <= day; d++) v = grow(r, ci, v, d);
    return v;
  }
  function catchUp(day) {
    if (!(data.day >= 1)) data.day = 1;
    while (data.day < day) {
      data.day++;
      RIVALS.forEach(function (r) {
        const sc = data.rivals[r.id];
        CATS.forEach((c, ci) => (sc[c.id] = grow(r, ci, sc[c.id], data.day)));
      });
    }
  }
  const started = () => !!(NG.game && NG.game.started && NG.state);
  const isOpen = () => !!NG.state && NG.state.day >= 2;
  const playerName = () => (NG.state && NG.state.name) || '나';

  // ================================================================== 내 점수
  // 옥상 점수: 조각 점수의 합 (바닥은 150점, 벽은 100점까지) + 놓은 종류마다 3점 + 작물이 자라는 화분칸마다 3점
  function pieceScore(it) {
    if (typeof it.score === 'number') return it.score;
    const pl = it.place || {};
    if (pl.type === 'floor') return pl.glow ? 2 : 1;
    if (pl.type === 'soil') return 5;
    if (pl.type === 'wall') return 2;
    const buy = it.buy || (it.sell | 0) * 2;
    return Math.max(1, Math.round(buy / 20));
  }
  function lotDetail() {
    const d = { floor: 0, wall: 0, deco: 0, planter: 0, kinds: 0, crops: 0, total: 0 };
    let z = null;
    try {
      z = NG.zones.inst.lot || NG.zones.get('lot');
    } catch (e) {
      z = null;
    }
    if (!z) return d;
    const seen = {};
    const count = function (id) {
      const it = NG.items[id];
      if (!it || !it.place) return;
      seen[id] = 1;
      const s = pieceScore(it),
        ty = it.place.type;
      if (ty === 'floor') d.floor += s;
      else if (ty === 'soil') d.planter += s;
      else if (ty === 'wall') d.wall += s;
      else d.deco += s;
    };
    z.floors.forEach(id => count(id));
    z.objs.forEach(function (o) {
      if (!o) return;
      if (o.k === 'piece') count(o.id);
      else if (o.k === 'crop') d.crops += 3;
    });
    d.floor = Math.min(150, d.floor);
    d.wall = Math.min(100, d.wall);
    d.kinds = Object.keys(seen).length * 3;
    d.total = Math.round(d.floor + d.wall + d.deco + d.planter + d.kinds + d.crops);
    return d;
  }
  function myScore(cat) {
    const s = NG.state;
    if (!s) return 0;
    if (cat === 'wealth') return Math.floor(Math.max(data.earned || 0, (s.stats && s.stats.earned) || 0));
    if (cat === 'dex') return NG.dex.found();
    if (cat === 'pop')
      return Math.floor(
        Object.keys(NG.data.residents).reduce(function (a, id) {
          return a + ((s.res[id] || {}).pts || 0);
        }, 0)
      );
    return lotDetail().total;
  }

  // ================================================================== 순위표
  function boardOf(cat) {
    const rows = RIVALS.map(function (r, i) {
      return { id: r.id, name: r.name, score: Math.floor(data.rivals[r.id][cat]), r: r, i: i, me: false };
    });
    rows.push({ id: 'me', name: playerName(), score: myScore(cat), r: null, i: 99, me: true });
    // 동점이면 라이벌이 앞 — 확실히 넘어서야 추월
    rows.sort((a, b) => b.score - a.score || a.i - b.i);
    rows.forEach((x, k) => (x.rank = k + 1));
    return rows;
  }
  const meOf = rows => rows.filter(x => x.me)[0];
  function titleOf(st) {
    if (!isOpen()) return { t: '골목 새내기', tier: 1 };
    const ranks = CATS.map(c => meOf(st[c.id]).rank),
      best = Math.min.apply(null, ranks);
    if (ranks.every(r => r === 1)) return { t: '반짝골의 전설', tier: 5 };
    if (best === 1) return { t: CATS[ranks.indexOf(1)].top, tier: 4 };
    if (best <= 3) return { t: '네온 스타', tier: 3 };
    if (best <= 6) return { t: '반짝 유망주', tier: 2 };
    return { t: '골목 새내기', tier: 1 };
  }
  const ready = (cat, rw) => (data.best[cat] || 9) <= rw.rank && (data.claimed[cat] || []).indexOf(rw.rank) < 0;
  const claimableIn = cat => REWARDS.filter(rw => ready(cat, rw)).length;
  const claimable = () => (isOpen() ? CATS.reduce((a, c) => a + claimableIn(c.id), 0) : 0);

  // 순위를 다시 계산. mode: 'silent' (조용히) | 'live' (놀이 중) | 'morning' (아침 집계)
  function refresh(mode) {
    if (!NG.state) return null;
    const st = {},
      ups = [],
      downs = [],
      open = isOpen(),
      before = claimable();
    CATS.forEach(function (c) {
      const rows = (st[c.id] = boardOf(c.id)),
        rank = meOf(rows).rank,
        last = data.lastRank[c.id];
      if (last && rank < last) {
        const passed = rows.filter(x => !x.me && x.rank > rank && x.rank <= last);
        ups.push({ c: c, rank: rank, passed: passed });
        const list = data.passed[c.id] || (data.passed[c.id] = []);
        passed.forEach(function (x) {
          if (list.indexOf(x.id) < 0) list.push(x.id);
        });
      } else if (last && rank > last) {
        downs.push({ c: c, rank: rank });
        // 다시 앞질러 간 이웃은 '추월당함' 목록에서 뺀다
        if (data.passed[c.id]) data.passed[c.id] = data.passed[c.id].filter(id => rows.filter(x => x.id === id)[0].rank > rank);
      }
      data.lastRank[c.id] = rank;
      if (!data.best[c.id] || rank < data.best[c.id]) data.best[c.id] = rank;
    });
    cur = st;
    const ti = titleOf(st),
      prevTier = data.tier || 1;
    data.tier = ti.tier;
    NG.flags.set('title', ti.t);
    if (mode !== 'silent' && open) {
      ups.slice(0, 4).forEach(function (u, i) {
        NG.ui.toast("골목 랭킹 '" + u.c.label + "' " + u.rank + '위로 올라섰어요!', { icon: '🏆', ms: 3600 });
        NG.events.emit('rank:up', { cat: u.c.id, rank: u.rank });
        if (i === 0 && u.passed.length && mode === 'live') {
          const x = u.passed[0];
          NG.ui.toast(x.name + ': “' + x.r.over + '”', { icon: '💬', ms: 5200 });
        }
      });
      if (ups.length) NG.audio.sfx(ups.some(u => u.rank === 1) ? 'fanfare' : 'spark');
      if (mode === 'morning' && downs.length)
        NG.ui.toast('밤사이 이웃들이 분발했어요. ' + downs.map(d => d.c.label + ' ' + d.rank + '위').join(' · ') + '로 밀려났어요.', {
          icon: '🌙',
          ms: 4600
        });
      if (ti.tier > prevTier)
        NG.ui.card({ icon: '🎖️', title: '새 칭호 · ' + ti.t, sub: '골목 랭킹판에 이름이 반짝여요', badge: '칭호', ms: 4200 });
    }
    if (claimable() !== before && NG.hud) NG.hud.renderButtons();
    return st;
  }
  const standings = () => cur || refresh('silent');
  const markDirty = () => {
    dirty = true;
  };
  // 밀린 변화가 있으면 알림과 함께, 없으면 조용히 다시 계산
  function sync() {
    const m = dirty ? 'live' : 'silent';
    dirty = false;
    return refresh(m);
  }

  // ================================================================== 초상화 (12×12 픽셀) — 패널과 광장 전광판이 함께 쓴다
  const FACES = {
    bling: {
      pal: { G: '#58b85a', g: '#3a8a48', W: '#ffffff', K: '#16182a', Y: '#ffd84a', L: '#c4f2a8' },
      rows: [
        '............',
        '.GGG....GGG.',
        'GWWKG..GWWKG',
        'GWWKGGGGWWKG',
        'GGGGGGGGGGGG',
        'GgGGGGGGGGgG',
        'GGGGGGGGGGGG',
        'GKKKKKKKKKKG',
        'GLLLYYLLLLLG',
        '.GLLLLLLLLG.',
        '..GGGGGGGG..',
        '............'
      ]
    },
    gugu: {
      pal: { N: '#2f4a9a', Y: '#ffd84a', D: '#1a2450', S: '#a4acc6', W: '#ffffff', K: '#16182a', O: '#ffa23a', V: '#7ad8b0', P: '#b48cff' },
      rows: [
        '...NNNNNN...',
        '..NNNYYNNN..',
        '..NNNYYNNN..',
        '.DDDDDDDDDD.',
        '..SSSSSSSS..',
        '..SWKSSKWS..',
        '..SSSOOSSS..',
        '..SSSOOSSS..',
        '..SSSSSSSS..',
        '...VPVVPV...',
        '...SSSSSS...',
        '............'
      ]
    },
    gak: {
      pal: { B: '#b07a4c', b: '#7a5234', C: '#39e6d0', K: '#16182a', W: '#ffffff', N: '#3a2a20', M: '#a8aec4', A: '#ff5a5a' },
      rows: [
        '.....A......',
        '.bb..M...bb.',
        '.bBBBBBBBBb.',
        '.BBBBBBBBBB.',
        '.BCCCCCCCCB.',
        '.BCKCCCCKCB.',
        '.BBBBBBBBBB.',
        '.BBBNNNNBBB.',
        '.BBBWWWWBBB.',
        '.MBBWKWWBBM.',
        '..BBBBBBBB..',
        '............'
      ]
    },
    pingpong: {
      pal: { W: '#ffffff', w: '#c8d0e0', O: '#ffa23a', o: '#d97a1a', K: '#16182a', r: '#8a8fa8' },
      rows: [
        '............',
        '.rrrr..rrrr.',
        '..r......r..',
        '.WWWW..OOOO.',
        'WWWWWWOOOOOO',
        'WWKKWWOOKKOO',
        'WWKKWWOOKKOO',
        'WWWWwwOOOOoo',
        '.wwww..oooo.',
        '............',
        '............',
        '............'
      ]
    },
    dalgo: {
      pal: { W: '#f6f2ea', K: '#23233a', M: '#8a8fa8', R: '#ff5a5a', n: '#3a3050' },
      rows: [
        '.KK......KK.',
        'KKKK....KKKK',
        '.KWWWWWWWWK.',
        '.WWWWWWWWWW.',
        '.WKKWWWWMMW.',
        '.WKWKWWMRMW.',
        '.WKKWWWWMMW.',
        '.WWWWnnWWWW.',
        '.WWWnWWnWWW.',
        '..WWWWWWWW..',
        '............',
        '............'
      ]
    },
    som: {
      pal: { W: '#fff6e6', w: '#e2d2ba', F: '#5a4a66', K: '#16182a', P: '#ff9fc0', R: '#ff7fa8' },
      rows: [
        '..WW.WW.WW..',
        '.WWWWWWWWWW.',
        'WWWWWWWWWWWW',
        'WWwFFFFFFwWW',
        'FFwFFFFFFwFF',
        '..FWKFFKWF..',
        '..FFFFFFFF..',
        '..FFFPPFFF..',
        '...FFFFFF...',
        '..RRRRRRRR..',
        '.RRRWRRWRRR.',
        '............'
      ]
    },
    morae: {
      pal: { S: '#ecbc7c', P: '#ffb0b8', C: '#39e6d0', K: '#16182a', W: '#ffffff', G: '#5a5f78' },
      rows: [
        'SS........SS',
        'SPS......SPS',
        'SPPS....SPPS',
        'SSSSSSSSSSSS',
        '.GGGGGGGGGG.',
        '.GCCGSSGCCG.',
        '.GCCGSSGCCG.',
        '.SSWWWWWWSS.',
        '..SWWKKWWS..',
        '...WWWWWW...',
        '....WWWW....',
        '............'
      ]
    },
    slow: {
      pal: { T: '#8f785a', L: '#ecdcbc', D: '#5a4a38', K: '#16182a', N: '#3a2a20', C: '#39e6d0', s: '#7a6248' },
      rows: [
        '............',
        '..TTTTTTTT..',
        '.TTTTTTTTTT.',
        'CTLLLLLLLLTC',
        'CTDDLLLLDDTC',
        'CDDKLLLLKDDC',
        '.DLLLNNLLLD.',
        '.TLLLLLLLLT.',
        '.TLLssssLLT.',
        '..TTLLLLTT..',
        '...TTTTTT...',
        '............'
      ]
    }
  };
  const ME_ROWS = [
    '............',
    '...HHHHHH...',
    '..HHHHHHHH..',
    '.HHhhhhhhHH.',
    '.HhFFFFFFhH.',
    '.HFKFFFFKFH.',
    '.HFFFFFFFFH.',
    '.HhFFppFFhH.',
    '..HhFFFFhH..',
    '..HHhhhhHH..',
    '.HHHHHHHHHH.',
    '............'
  ];
  const HOODS = ['#39e6d0', '#ff4fa3', '#ffe56b'];
  // 리그 그림 (7×7) 과 왕관
  const PICTO = {
    wealth: { pal: { Y: '#ffe56b', K: '#8a6a10' }, rows: ['..YYY..', '.YYYYY.', 'YYKYYYY', 'YYKYYYY', 'YYKKYYY', '.YYYYY.', '..YYY..'] },
    dex: { pal: { C: '#39e6d0', W: '#e8fffb', c: '#1f9a8c' }, rows: ['.CCCCC.', '.CWWWC.', '.CCCCC.', '.CWWCC.', '.CCCCC.', '.CCCCC.', '.ccccc.'] },
    pop: { pal: { P: '#ff4fa3', W: '#ffd0e6' }, rows: ['.PP.PP.', 'PPPPPPP', 'PWPPPPP', 'PPPPPPP', '.PPPPP.', '..PPP..', '...P...'] },
    lot: { pal: { A: '#ffb347', K: '#3a2a20', W: '#fff2c0' }, rows: ['...A...', '..AAA..', '.AAAAA.', 'AAAAAAA', '.AKAWA.', '.AKAAA.', '.AKAAA.'] }
  };
  const cache = {};
  function sprite(key, def) {
    if (cache[key]) return cache[key];
    const w = def.rows[0].length,
      cv = G.canvas(w, def.rows.length);
    def.rows.forEach(function (row, y) {
      for (let x = 0; x < row.length; x++) {
        const col = def.pal[row.charAt(x)];
        if (col) px(cv.g, col, x, y, 1, 1);
      }
    });
    return (cache[key] = cv.c);
  }
  function face(id) {
    if (id !== 'me') return sprite('f_' + id, FACES[id]);
    const hood = HOODS[(NG.state && NG.state.hood) | 0] || HOODS[0];
    return sprite('f_me' + hood, { pal: { H: hood, h: G.shade(hood, 0.62), F: '#f4d8b8', K: '#16182a', p: '#e88a8a' }, rows: ME_ROWS });
  }
  const urls = {};
  function faceURL(id) {
    const cv = face(id),
      key = id === 'me' ? 'me' + ((NG.state && NG.state.hood) | 0) : id;
    if (!urls[key]) {
      try {
        urls[key] = cv.toDataURL();
      } catch (e) {
        urls[key] = '';
      }
    }
    return urls[key];
  }

  // ================================================================== 트로피 조각 (1위 보상)
  const A = NG.props.art;
  function post(c, x, y) {
    px(c, '#3a3050', x + 7, y + 3, 2, 12);
    px(c, '#3a3050', x + 4, y + 13, 8, 2);
  }
  A.tr_piggy = function (c, x, y, t) {
    const gold = '#ffd84a',
      gd = '#c9962a';
    px(c, '#3a3050', x + 3, y + 12, 10, 3);
    px(c, '#5a4f78', x + 3, y + 12, 10, 1);
    px(c, gd, x + 4, y + 9, 2, 3);
    px(c, gd, x + 10, y + 9, 2, 3);
    px(c, gold, x + 3, y + 2, 10, 8);
    px(c, gold, x + 2, y + 4, 12, 4);
    px(c, gd, x + 3, y + 9, 10, 1);
    px(c, gold, x + 4, y, 2, 2);
    px(c, gold, x + 10, y, 2, 2);
    px(c, gd, x + 6, y + 2, 4, 1);
    px(c, '#23233a', x + 5, y + 4, 1, 2);
    px(c, '#23233a', x + 10, y + 4, 1, 2);
    px(c, '#ffb86b', x + 6, y + 6, 4, 3);
    px(c, gd, x + 7, y + 7, 1, 1);
    px(c, gd, x + 9, y + 7, 1, 1);
    px(c, '#fff2a8', x + 3, y + 3, 2, 1);
    // 저금통 위로 톡 튀는 동전
    const k = (t * 0.8 + x * 0.13) % 1,
      cy = y - 2 - Math.round(Math.sin(k * Math.PI) * 6);
    px(c, '#fff2a8', x + 7, cy, 2, 2);
    px(c, gold, x + 7, cy + 1, 2, 1);
    if (Math.sin(t * 3 + x) > 0.4) {
      px(c, '#ffffff', x + 13, y + 1, 1, 3);
      px(c, '#ffffff', x + 12, y + 2, 3, 1);
    }
  };
  A.tr_dextower = function (c, x, y, t) {
    px(c, '#3a3f5c', x + 3, y + 11, 10, 4);
    px(c, '#5a5f78', x + 3, y + 11, 10, 1);
    px(c, P.cyan, x + 6, y + 10, 4, 1);
    c.globalAlpha = 0.16 + 0.05 * Math.sin(t * 3);
    px(c, P.cyan, x + 5, y - 14, 6, 24);
    px(c, P.cyan, x + 4, y - 4, 8, 14);
    c.globalAlpha = 1;
    ['#39e6d0', '#b48cff', '#ff4fa3'].forEach(function (col, i) {
      const by = y + 3 - i * 7 + Math.round(Math.sin(t * 2 + i * 1.7));
      c.globalAlpha = 0.92;
      px(c, col, x + 3, by, 10, 5);
      px(c, '#0e1226', x + 4, by + 1, 3, 1);
      px(c, '#0e1226', x + 4, by + 3, 3, 1);
      px(c, '#0e1226', x + 9, by + 1, 3, 1);
      px(c, '#0e1226', x + 9, by + 3, 2, 1);
      px(c, '#ffffff', x + 7, by, 2, 5);
      c.globalAlpha = 1;
    });
  };
  A.tr_heartlamp = function (c, x, y, t) {
    post(c, x, y);
    const beat = Math.sin(t * 3.2 + x) > 0.55,
      k = beat ? '#ff7fbd' : P.pink;
    px(c, k, x + 2, y - 10, 5, 5);
    px(c, k, x + 9, y - 10, 5, 5);
    px(c, k, x + 1, y - 8, 14, 5);
    px(c, k, x + 2, y - 3, 12, 2);
    px(c, k, x + 4, y - 1, 8, 2);
    px(c, k, x + 6, y + 1, 4, 2);
    px(c, '#ffd0e6', x + 5, y - 6, 2, 2);
    px(c, '#ffd0e6', x + 9, y - 6, 2, 2);
    px(c, '#ffd0e6', x + 5, y - 5, 6, 3);
    px(c, '#ffd0e6', x + 7, y - 2, 2, 1);
    px(c, '#ffffff', x + 3, y - 9, 2, 2);
  };
  A.tr_hammer = function (c, x, y, t) {
    post(c, x, y);
    px(c, '#23233a', x + 1, y - 13, 14, 16);
    const k = Math.sin(t * 4 + x) > -0.9 ? P.amber : '#8a6230';
    px(c, k, x + 1, y - 13, 14, 1);
    px(c, k, x + 1, y + 2, 14, 1);
    px(c, k, x + 1, y - 13, 1, 16);
    px(c, k, x + 14, y - 13, 1, 16);
    px(c, '#ffd84a', x + 4, y - 10, 9, 4);
    px(c, '#fff2a8', x + 4, y - 10, 9, 1);
    px(c, '#c9962a', x + 4, y - 7, 9, 1);
    px(c, '#c9962a', x + 3, y - 9, 1, 2);
    px(c, '#d9a85a', x + 7, y - 6, 2, 7);
    px(c, '#a8744a', x + 8, y - 6, 1, 7);
  };
  NG.addItems([
    {
      id: 'tr_piggy',
      name: '황금 저금통',
      icon: '🐷',
      cat: 'decor',
      sell: 0,
      nosell: true,
      score: 40,
      color: '#ffd84a',
      desc: "골목 랭킹 '재산' 1위 기념 트로피. 동전이 혼자 톡톡 튀어 오른다.",
      place: { type: 'furn', solid: true, art: 'tr_piggy', glow: { c: 'yellow', r: 36 } }
    },
    {
      id: 'tr_dextower',
      name: '홀로 도감탑',
      icon: '📖',
      cat: 'decor',
      sell: 0,
      nosell: true,
      score: 40,
      color: '#39e6d0',
      desc: "골목 랭킹 '도감' 1위 기념 트로피. 빛으로 된 도감이 층층이 떠 있다.",
      place: { type: 'furn', solid: true, art: 'tr_dextower', glow: { c: 'cyan', r: 38 } }
    },
    {
      id: 'tr_heartlamp',
      name: '단짝 하트등',
      icon: '💞',
      cat: 'decor',
      sell: 0,
      nosell: true,
      score: 40,
      color: '#ff4fa3',
      desc: "골목 랭킹 '인기' 1위 기념 트로피. 두근두근, 심장처럼 깜빡인다.",
      place: { type: 'neon', solid: true, art: 'tr_heartlamp', glow: { c: 'pink', r: 38 } }
    },
    {
      id: 'tr_hammer',
      name: '황금 망치 간판',
      icon: '🔨',
      cat: 'decor',
      sell: 0,
      nosell: true,
      score: 40,
      color: '#ffb347',
      desc: "골목 랭킹 '옥상' 1위 기념 트로피. 이 옥상의 주인이 건축왕이라는 표시.",
      place: { type: 'neon', solid: true, art: 'tr_hammer', glow: { c: 'amber', r: 36 } }
    }
  ]);

  // ================================================================== 패널
  function css() {
    if (document.getElementById('ranking-css')) return;
    const st = document.createElement('style');
    st.id = 'ranking-css';
    st.textContent = [
      '.rk-lead{font-size:12.5px;line-height:1.45;margin:2px 0 6px;word-break:keep-all;opacity:.9}',
      '.rk-lead b{color:var(--yellow);font-size:14px;margin-right:6px;white-space:nowrap}',
      '.panel.rk{max-height:min(94vh,720px)}',
      '.rk-row{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;padding:3px 8px;margin:2px 0;border-radius:10px;border:1.5px solid rgba(255,255,255,.09);background:rgba(255,255,255,.035);color:var(--cream);font:inherit;text-align:left;cursor:pointer}',
      '.rk-row.me{border-color:var(--cyan);background:rgba(57,230,208,.15);box-shadow:0 0 10px rgba(57,230,208,.22)}',
      '.rk-row.sel{border-color:var(--pink);background:rgba(255,79,163,.13)}',
      '.rk-row.me.sel{border-color:var(--cyan);background:rgba(57,230,208,.2)}',
      '.rk-no{flex:0 0 24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:13px;background:rgba(255,255,255,.1)}',
      '.rk-row.r1 .rk-no{background:#ffd84a;color:#3a2a00;box-shadow:0 0 8px rgba(255,216,74,.6)}',
      '.rk-row.r2 .rk-no{background:#dfe6f4;color:#23233a}',
      '.rk-row.r3 .rk-no{background:#d98a4a;color:#2a1608}',
      '.rk-face{flex:0 0 auto;width:26px;height:26px;padding:1px;box-sizing:border-box;image-rendering:pixelated;image-rendering:crisp-edges;border-radius:7px;background:#0e1226;border:1px solid rgba(255,255,255,.16)}',
      '.rk-nm{flex:1 1 auto;min-width:0;display:flex;align-items:baseline;gap:8px}',
      '.rk-nm b{flex:0 1 auto;min-width:0;font-size:14.5px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.rk-nm small{flex:1 1 0;min-width:0;font-size:11.5px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.rk-row.me .rk-nm small{color:var(--pink);opacity:1;font-weight:800}',
      '.rk-pass{flex:0 0 auto;font-style:normal;font-size:10.5px;font-weight:900;color:var(--green);border:1.5px solid var(--green);border-radius:6px;padding:0 5px;align-self:center}',
      '.rk-tag{display:inline-block;font-style:normal;font-size:10.5px;font-weight:900;background:var(--cyan);color:#10142c;border-radius:6px;padding:0 6px;margin-right:5px;vertical-align:1px}',
      '.rk-sc{flex:0 0 auto;text-align:right;font-weight:800;font-size:14px;color:var(--yellow);white-space:nowrap}',
      '.rk-ch{flex:0 0 26px;text-align:right;font-style:normal;font-size:11px;font-weight:800;white-space:nowrap}',
      '.rk-up{color:var(--green)}.rk-dn{color:#ff9a9a}.rk-eq{color:var(--cream);opacity:.35}',
      '.rk-foot{padding:8px 14px 12px;border-top:1px dashed rgba(57,230,208,.35)}',
      '.p-body .rk-foot{padding:8px 0 2px;margin-top:8px}',
      '.rk-sum{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 12px;font-size:13px;word-break:keep-all}',
      '.rk-sum b{color:var(--yellow)}.rk-sum .t b{color:var(--pink)}',
      '.rk-say{display:flex;gap:9px;align-items:flex-start;margin:7px 0;padding:7px 9px;border-radius:12px;background:rgba(180,140,255,.13);border:1.5px solid rgba(180,140,255,.45)}',
      '.rk-say .rk-face{width:38px;height:38px;border-radius:9px}',
      '.rk-say div{flex:1 1 auto;min-width:0;font-size:12.5px;line-height:1.45;word-break:keep-all}',
      '.rk-say b{font-size:13.5px;margin-right:6px}.rk-say small{opacity:.72;font-size:11.5px}',
      '.rk-say p{margin:1px 0 0;font-size:13px}',
      '.rk-rw{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0 8px}',
      '.rk-chip{font-size:11.5px;font-weight:800;border-radius:999px;padding:2px 9px;border:1.5px solid rgba(255,255,255,.2);opacity:.6;white-space:nowrap}',
      '.rk-chip.ready{opacity:1;border-color:var(--yellow);color:var(--yellow);background:rgba(255,229,107,.12);box-shadow:0 0 8px rgba(255,229,107,.3)}',
      '.rk-chip.done{opacity:.8;border-color:var(--green);color:var(--green);border-style:dashed}',
      '.rk-msg{margin:6px 0 2px;font-size:12.5px;line-height:1.4;word-break:keep-all}',
      '.rk-btns{display:flex;gap:8px;justify-content:flex-end}',
      '.rk-btns .btn{flex:0 1 auto}',
      '#rk-title{font-size:13.5px;font-weight:800;color:var(--yellow);text-shadow:0 0 10px rgba(255,229,107,.5);margin-bottom:-2px;text-align:center}',
      '@media (max-width:460px){.rk-row{gap:6px;padding:3px 6px}.rk-nm{gap:5px}.rk-nm b{font-size:13.5px}.rk-row:not(.me) .rk-nm small{display:none}.rk-sc{font-size:13px}.rk-ch{flex-basis:22px}.rk-foot{padding:7px 10px 10px}}'
    ].join('\n');
    document.head.appendChild(st);
  }
  let selId = null, // 말풍선에 띄울 상대 (null = 바로 위 순위)
    shownTab = null,
    lastMsg = null; // 방금 받은 보상 안내 { cat, text, warn } — 알림이 패널 뒤에 가려지므로 패널 안에도 적는다
  function rewardText(c, rw) {
    let s = '⚡' + rw.spark;
    if (rw.lumen) s += ' + ' + U.fmt(rw.lumen) + 'ℓ';
    if (rw.trophy) s += ' + ' + NG.item(c.trophy).icon + ' ' + NG.item(c.trophy).name;
    return s;
  }
  function claim(cat) {
    const c = CAT[cat];
    let spark = 0,
      lumen = 0,
      trophy = null,
      full = false;
    REWARDS.forEach(function (rw) {
      if (!ready(cat, rw)) return;
      if (rw.trophy) {
        if (!NG.inv.canAdd(c.trophy, 1)) {
          full = true;
          return;
        }
        NG.inv.add(c.trophy, 1, 'rank');
        trophy = NG.item(c.trophy);
      }
      (data.claimed[cat] || (data.claimed[cat] = [])).push(rw.rank);
      spark += rw.spark || 0;
      lumen += rw.lumen || 0;
    });
    if (spark) NG.wallet.add('spark', spark, 'rank');
    if (lumen) NG.wallet.add('lumen', lumen, 'rank');
    if (spark || lumen || trophy) {
      NG.audio.sfx(trophy ? 'fanfare' : 'coin');
      const parts = [];
      if (spark) parts.push('스파크 +' + spark);
      if (lumen) parts.push(U.fmt(lumen) + 'ℓ');
      if (trophy) parts.push(trophy.name);
      NG.ui.card({ icon: trophy ? trophy.icon : '🎁', title: "'" + c.label + "' 리그 보상", sub: parts.join(' · '), badge: '보상', ms: 3800 });
      if (trophy) NG.ui.toast(U.josa(trophy.name, '은', '는') + ' 가방에 넣었어요. 짓기 모드에서 옥상에 세워 봐요!', { icon: trophy.icon, ms: 4600 });
      lastMsg = { cat: cat, text: '🎁 받았어요! ' + parts.join(' · ') + (trophy ? ' — 짓기 모드에서 옥상에 세워 봐요.' : '') };
    }
    if (full) {
      NG.ui.toast('가방이 가득 차서 트로피를 못 받았어요. 한 칸 비우고 다시 눌러 주세요.', { icon: '🎒', ms: 3600 });
      NG.audio.sfx('error');
      lastMsg = { cat: cat, warn: true, text: (lastMsg && lastMsg.cat === cat && spark ? lastMsg.text + ' ' : '') + '🎒 가방이 가득 차서 트로피는 아직 못 받았어요. 한 칸 비우고 다시 눌러 주세요.' };
    }
    sync();
    NG.hud.renderButtons();
  }
  function renderCat(c, body, api) {
    const st = sync(),
      rows = st[c.id],
      me = meOf(rows),
      prev = data.prev[c.id] || null,
      passed = data.passed[c.id] || [];
    const title = NG.flags.get('title', '골목 새내기');
    api.extra.textContent = NG.state.day + '일차 집계';
    body.appendChild(U.el('div', 'rk-lead', '<b>' + c.icon + ' ' + c.king + '</b>' + U.esc(c.how)));
    // 말풍선의 주인: 고른 상대, 없으면 바로 위(1위라면 바로 아래) 이웃
    let pick = selId && rows.filter(x => x.id === selId)[0];
    if (!pick) pick = rows[me.rank >= 2 ? me.rank - 2 : 1];
    let meRow = null;
    rows.forEach(function (x) {
      const b = U.el('button', 'rk-row nav r' + x.rank + (x.me ? ' me' : '') + (x.id === pick.id ? ' sel' : ''));
      b.type = 'button';
      let ch = '<i class="rk-ch rk-eq">–</i>';
      if (prev) {
        const was = prev.indexOf(x.id) + 1;
        if (was && was > x.rank) ch = '<i class="rk-ch rk-up">▲' + (was - x.rank) + '</i>';
        else if (was && was < x.rank) ch = '<i class="rk-ch rk-dn">▼' + (x.rank - was) + '</i>';
      }
      const sub = x.me ? title : x.r.who,
        pass = !x.me && passed.indexOf(x.id) >= 0;
      b.innerHTML =
        '<span class="rk-no">' +
        x.rank +
        '</span><img class="rk-face" alt="" src="' +
        faceURL(x.id) +
        '"><span class="rk-nm"><b>' +
        (x.me ? '<i class="rk-tag">나</i>' : '') +
        U.esc(x.name) +
        (x.rank === 1 ? ' 👑' : '') +
        '</b>' +
        (pass ? '<i class="rk-pass">추월!</i>' : '') +
        '<small>' +
        U.esc(sub) +
        '</small></span><span class="rk-sc">' +
        c.fmt(x.score) +
        '</span>' +
        ch;
      if (x.me) meRow = b;
      b.addEventListener('click', function () {
        NG.audio.sfx('ui');
        selId = x.id;
        api.refresh();
      });
      body.appendChild(b);
    });

    // ---- 아래쪽: 다음 순위, 칭호, 한마디, 보상
    const foot = U.el('div', 'rk-foot');
    let next;
    if (me.rank === 1) {
      const gap = me.score - rows[1].score;
      next = '👑 지금 1위! 2위와 <b>' + c.fmt(gap) + '</b> 차이';
    } else {
      const need = rows[me.rank - 2].score - me.score + 1;
      next = '다음 순위까지 <b>' + c.fmt(need) + '</b>';
    }
    foot.appendChild(U.el('div', 'rk-sum', '<span>' + next + '</span><span class="t">내 칭호: <b>' + U.esc(title) + '</b></span>'));
    let say;
    if (pick.me) {
      let tip = c.how;
      if (c.id === 'lot') {
        const d = lotDetail();
        tip =
          '바닥 ' + d.floor + '/150 · 벽 ' + d.wall + '/100 · 가구·네온 ' + d.deco + ' · 화분칸 ' + d.planter + ' · 종류 ' + d.kinds + ' · 작물 ' + d.crops;
      } else if (c.id === 'dex') tip = '도감 ' + NG.dex.found() + ' / ' + NG.dex.total() + '종을 찾았어요.';
      else if (c.id === 'wealth') tip = '지금까지 번 루멘은 모두 ' + U.fmt(me.score) + 'ℓ. 쓴 돈은 순위에 영향이 없어요.';
      else tip = '이웃 다섯 명의 친밀도 합계예요. 매일 인사만 해도 조금씩 올라요.';
      say = '<b>' + U.esc(me.name) + '</b><small>' + c.label + ' ' + me.rank + '위 · 최고 ' + (data.best[c.id] || me.rank) + '위</small><p>' + U.esc(tip) + '</p>';
    } else {
      const r = pick.r,
        line = passed.indexOf(r.id) >= 0 ? r.over : (NG.state.day + pick.i) % 2 ? r.extra : r.board;
      say = '<b>' + U.esc(r.name) + '</b><small>' + U.esc(r.who) + '</small><p>“' + U.esc(line) + '”</p>';
    }
    foot.appendChild(U.el('div', 'rk-say', '<img class="rk-face" alt="" src="' + faceURL(pick.id) + '"><div>' + say + '</div>'));
    if (lastMsg && lastMsg.cat === c.id) foot.appendChild(U.el('div', 'notice rk-msg', U.esc(lastMsg.text)));
    const chips = U.el('div', 'rk-rw');
    REWARDS.forEach(function (rw) {
      const done = (data.claimed[c.id] || []).indexOf(rw.rank) >= 0,
        ok = ready(c.id, rw);
      chips.appendChild(U.el('span', 'rk-chip' + (done ? ' done' : ok ? ' ready' : ''), (done ? '✔ ' : '') + rw.rank + '위 · ' + U.esc(rewardText(c, rw))));
    });
    foot.appendChild(chips);
    const btns = U.el('div', 'rk-btns'),
      n = claimableIn(c.id),
      b1 = NG.ui.button(n ? '🎁 보상 받기' : '보상 받기', n ? '' : 'ghost', function () {
        claim(c.id);
        api.refresh();
      });
    b1.disabled = !n;
    btns.appendChild(b1);
    btns.appendChild(
      NG.ui.button('닫기', 'ghost', function () {
        api.close();
      })
    );
    foot.appendChild(btns);
    // 키가 낮은 화면(가로로 든 휴대폰)에서는 목록과 함께 스크롤되도록 본문 안에 넣는다
    (window.innerHeight < 620 ? body : api.foot).appendChild(foot);
    // 처음 열거나 탭을 바꿨을 때는 내 줄이 보이게
    if (shownTab !== c.id) {
      shownTab = c.id;
      setTimeout(function () {
        if (meRow && meRow.isConnected) meRow.scrollIntoView({ block: 'nearest' });
      }, 0);
    }
  }
  function openPanel(tab) {
    if (!started()) return;
    css();
    selId = null;
    shownTab = null;
    lastMsg = null;
    sync();
    // 받을 보상이 있는 리그를 먼저 보여 준다
    const first = tab || (CATS.filter(c => claimableIn(c.id))[0] || CATS[0]).id;
    NG.ui.openPanel({
      id: 'ranking',
      title: '골목 랭킹',
      icon: '🏆',
      cls: 'rk',
      tab: first,
      tabs: CATS.map(function (c) {
        return {
          id: c.id,
          label: c.icon + ' ' + c.label + (claimableIn(c.id) ? ' 🎁' : ''),
          render(body, api) {
            // 탭 이름의 선물 표시는 받을 때마다 달라지므로 그릴 때 새로 맞춘다
            api.def.tabs.forEach(function (t) {
              t.label = CAT[t.id].icon + ' ' + CAT[t.id].label + (claimableIn(t.id) ? ' 🎁' : '');
            });
            const bs = api.root.querySelectorAll('.p-tabs .tab');
            api.def.tabs.forEach(function (t, i) {
              if (bs[i]) bs[i].textContent = t.label;
            });
            renderCat(c, body, api);
          }
        };
      }),
      onClose() {
        selId = null;
      }
    });
    NG.events.emit('rank:view', {});
  }
  async function visit() {
    if (!data.seen) {
      data.seen = true;
      NG.hud.renderButtons();
      await NG.ui.say(null, [
        '골목 랭킹판에 불이 들어와 있다.',
        '이웃 골목 여덟 명과 나, 아홉 명의 기록이 매일 아침 새로 올라온다고 한다.'
      ]);
    }
    openPanel();
  }

  // ================================================================== 광장 전광판 (2줄 LED: 리그 1위의 얼굴 + 아홉 칸 순위등)
  function drawBoard(c, view) {
    const z = NG.zones.cur;
    if (!z || z.id !== 'district' || !started() || !NG.flags.get('lm_rankboard')) return;
    const lm = (NG.landmarks && NG.landmarks.rankboard) || { tx: 26, ty: 19 },
      x = lm.tx * T,
      y = lm.ty * T;
    if (x + 32 < view.x || x > view.x + view.w || y + 4 < view.y || y - 24 > view.y + view.h) return;
    const st = standings();
    if (!st) return;
    const t = NG.env.t,
      span = 3.4,
      i = Math.floor(t / span) % CATS.length,
      ph = (t % span) / span,
      cat = CATS[i],
      rows = st[cat.id],
      my = meOf(rows).rank,
      bx = x + 3,
      by = y - 19;
    px(c, '#0e1226', bx, by, 26, 20);
    // 윗줄: 1위의 얼굴, 왕관, 리그 그림
    c.drawImage(face(rows[0].id), bx + 1, by + 1);
    const cr = Math.floor(t * 2) % 2 ? '#ffe56b' : '#fff2a8';
    px(c, cr, bx + 17, by + 1, 1, 3);
    px(c, cr, bx + 19, by + 1, 1, 3);
    px(c, cr, bx + 21, by + 1, 1, 3);
    px(c, '#ffd84a', bx + 17, by + 2, 5, 2);
    c.drawImage(sprite('p_' + cat.id, PICTO[cat.id]), bx + 16, by + 5);
    // 아랫줄: 순위등 아홉 칸 (1위 금색, 내 자리는 깜빡이는 청록)
    px(c, '#2a3050', bx, by + 14, 26, 1);
    for (let k = 0; k < 9; k++) {
      const mine = k + 1 === my;
      if (mine) px(c, Math.floor(t * 3) % 2 ? '#39e6d0' : '#c8fff6', bx + k * 3, by + 15, 2, 4);
      else px(c, k === 0 ? '#ffd84a' : cat.dim, bx + k * 3, by + 16, 2, 3);
    }
    // 리그가 바뀔 때 스윽 지나가는 주사선
    if (ph < 0.09) {
      const sy = by + Math.floor((ph / 0.09) * 20);
      c.globalAlpha = 0.7;
      px(c, cat.color, bx, sy, 26, 1);
      c.globalAlpha = 1;
    }
  }

  // ================================================================== 타이틀 화면의 칭호
  function paintTitle() {
    const menu = document.getElementById('title-menu');
    if (!menu) return;
    let box = document.getElementById('rk-title');
    const info = NG.save.exists() && NG.save.peek(),
      t = info && info.core && info.core.flags && info.core.flags.title;
    if (!t) {
      if (box) box.remove();
      return;
    }
    css();
    if (!box) {
      box = U.el('div', '');
      box.id = 'rk-title';
      menu.insertBefore(box, menu.firstChild);
    }
    box.textContent = '🏆 ' + t;
  }

  // ================================================================== 이벤트
  const on = NG.events.on;
  on('wallet', function (e) {
    if (!started() || e.cur !== 'lumen' || !(e.delta > 0)) return;
    data.earned = (data.earned || 0) + e.delta;
    markDirty();
  });
  ['sell', 'request:done', 'dex:new', 'affinity', 'place', 'remove', 'plant', 'harvest'].forEach(function (n) {
    on(n, function () {
      if (started()) markDirty();
    });
  });
  on('game:start', function () {
    const s = NG.state;
    // 예전 저장(랭킹이 없던 때)도 지금 날짜까지 같은 숫자로 따라잡는다
    catchUp(s.day);
    data.earned = Math.max(data.earned || 0, (s.stats && s.stats.earned) || 0);
    if (isOpen()) {
      data.hello = true;
      NG.flags.set('lm_rankboard', true);
    }
    cur = null;
    refresh('silent');
    dirty = false;
    NG.hud.renderButtons();
  });

  // ================================================================== 피처 등록
  NG.features.register({
    id: 'ranking',
    init() {
      css();
      NG.hud.addButton({
        id: 'ranking',
        icon: '🏆',
        label: '골목 랭킹',
        key: 'KeyR',
        order: 60,
        show: () => started() && !!data.seen && isOpen(),
        active: () => claimable() > 0,
        onClick() {
          if (NG.ui.panelId() === 'ranking') NG.ui.closePanel();
          else openPanel();
        }
      });
      // 타이틀의 '이어하기' 위에 저장된 칭호를 보여 준다
      const show = NG.ui.showTitle;
      NG.ui.showTitle = function () {
        const r = show.apply(this, arguments);
        try {
          paintTitle();
        } catch (e) {
          /* 칭호 표시는 없어도 그만 */
        }
        return r;
      };
    },
    reset() {
      data = fresh();
      cur = null;
      dirty = false;
      acc = 0;
      selId = null;
    },
    load(saved) {
      if (!saved || typeof saved !== 'object') return;
      const d = fresh();
      d.day = saved.day >= 1 ? Math.floor(saved.day) : 1;
      RIVALS.forEach(function (r) {
        const sv = (saved.rivals && saved.rivals[r.id]) || {};
        CATS.forEach(function (c, ci) {
          d.rivals[r.id][c.id] = typeof sv[c.id] === 'number' && isFinite(sv[c.id]) ? sv[c.id] : scoreAt(r, ci, d.day);
        });
      });
      d.earned = +saved.earned || 0;
      ['best', 'claimed', 'lastRank', 'prev', 'passed'].forEach(function (k) {
        if (saved[k] && typeof saved[k] === 'object') d[k] = saved[k];
      });
      d.seen = !!saved.seen;
      d.hello = !!saved.hello;
      d.tier = saved.tier | 0 || 1;
      data = d;
      cur = null;
    },
    save() {
      return data;
    },
    newDay(day) {
      if (!started()) return;
      // 어제 마감 순위를 적어 두고(▲▼ 표시용) 이웃들의 하루치 기록을 더한다
      const prev = {};
      CATS.forEach(function (c) {
        prev[c.id] = boardOf(c.id).map(x => x.id);
      });
      data.prev = prev;
      data.passed = {};
      catchUp(day);
      if (isOpen()) NG.flags.set('lm_rankboard', true);
      if (isOpen() && !data.hello) {
        data.hello = true;
        refresh('silent');
        NG.ui.toast('광장의 골목 랭킹판에 불이 들어왔어요. 구경하러 가 볼까요?', { icon: '🏆', ms: 4600 });
      } else refresh('morning');
      dirty = false;
      NG.hud.renderButtons();
    },
    update(dt) {
      acc += dt;
      if (dirty && acc >= 0.6) {
        acc = 0;
        dirty = false;
        refresh('live');
      }
    },
    drawWorld(ctx, view) {
      drawBoard(ctx, view);
    },
    onAction(t) {
      if (t.type !== 'landmark' || t.id !== 'rankboard') return false;
      if (!isOpen()) {
        NG.ui.say(null, "전광판에 '집계 중…'이라고만 떠 있어.");
        return true;
      }
      visit();
      return true;
    }
  });

  // 다른 피처와 테스트가 읽을 수 있는 작은 창구
  NG.ranking = {
    cats: CATS.map(c => c.id),
    open: openPanel,
    standings: () => refresh('silent'),
    rank: cat => (CAT[cat] && NG.state ? meOf(boardOf(cat)).rank : 0),
    score: cat => (CAT[cat] ? myScore(cat) : 0),
    title: () => NG.flags.get('title', '골목 새내기'),
    lotDetail: lotDetail,
    claimable: claimable
  };
})();
