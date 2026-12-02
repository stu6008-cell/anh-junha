// 반짝골 일기 — feat-projects.js : 골목 프로젝트 — 광장 단말기 기부, 다음 날 아침 완공 장면(가로등·크레인·부두·포차), 반짝 축제, 내 옥상 증축, 밤 8시 분수 쇼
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
    R = NG.render,
    UI = NG.ui,
    A = NG.props.art;
  const $ = id => document.getElementById(id);
  const sfx = n => NG.audio && NG.audio.sfx(n);

  // ================================================================== 프로젝트 목록
  const PROJECTS = [
    {
      n: 1,
      id: 'lamps',
      icon: '💡',
      name: '가로등 다시 켜기',
      cost: 800,
      bonus: 10,
      effect: '밤길이 밝아지고 새 버그가 나타나요',
      toast: '가로등이 다시 켜졌다! 밤 골목이 한결 밝아졌어.'
    },
    {
      n: 2,
      id: 'crane',
      icon: '🏗️',
      name: '옥상 크레인 고치기',
      cost: 2000,
      bonus: 15,
      effect: '내 옥상이 넓어지고, 상점에 전구호박 씨앗이 들어와요',
      toast: '옥상이 넓어졌다! 새로 생긴 자리에도 마음껏 지을 수 있어.'
    },
    {
      n: 3,
      id: 'pier',
      icon: '⚓',
      name: '남쪽 부두 잇기',
      cost: 4000,
      bonus: 20,
      effect: '부두 끝 깊은 물에서 새 물고기를 낚을 수 있어요',
      toast: '남쪽 부두가 이어졌다! 깊은 물에 낯선 그림자가 보여…'
    },
    {
      n: 4,
      id: 'stall',
      icon: '🍜',
      name: '국수 포차 재개장',
      cost: 7000,
      bonus: 25,
      effect: '먹물 씨의 국수를 먹고 힘을 낼 수 있어요',
      toast: '국수 포차 재개장! 먹물 씨가 국물을 끓이고 있어.'
    },
    {
      n: 5,
      id: 'fountain',
      icon: '⛲',
      name: '홀로 분수 점등',
      cost: 12000,
      bonus: 40,
      effect: '분수와 온 골목의 네온이 켜지고, 반짝 축제가 열려요',
      toast: '반짝골의 불이 전부 켜졌어요! 매일 밤 8시에는 분수 쇼가 열려요.'
    }
  ];
  // 옥상 증축 (2·3단계는 단말기에서, 1단계는 프로젝트 2번)
  const LOT_STEPS = [
    null,
    { name: '아래쪽 마당' },
    { name: '가운데 데크', lumen: 5000, spark: 30 },
    { name: '동쪽 끝자리', lumen: 12000, spark: 80, need: 'pier' }
  ];
  const NEON = ['pink', 'cyan', 'yellow', 'violet'];

  NG.addItems([
    {
      id: 'd_trophy',
      name: '반짝골 트로피',
      icon: '🏆',
      cat: 'decor',
      sell: 0,
      nosell: true,
      score: 50,
      color: '#ffd84a',
      desc: '골목의 불을 전부 켠 이웃에게 주는 트로피. 밤에 제일 밝게 빛난다.',
      place: { type: 'neon', solid: true, art: 'trophy', glow: { c: 'yellow', r: 46 } }
    }
  ]);
  A.trophy = function (c, x, y, t) {
    px(c, '#3a3050', x + 3, y + 11, 10, 4);
    px(c, '#5a4a78', x + 3, y + 11, 10, 1);
    px(c, '#c8922a', x + 5, y + 9, 6, 2);
    px(c, '#c8922a', x + 7, y + 4, 2, 5);
    px(c, '#ffd84a', x + 4, y - 5, 8, 7);
    px(c, '#ffd84a', x + 5, y + 2, 6, 1);
    px(c, '#ffd84a', x + 6, y + 3, 4, 1);
    px(c, '#ffef9a', x + 4, y - 5, 8, 1);
    px(c, '#fff7c0', x + 5, y - 4, 1, 4);
    px(c, '#c8922a', x + 10, y - 3, 1, 5);
    px(c, '#ffd84a', x + 2, y - 4, 2, 1);
    px(c, '#ffd84a', x + 2, y - 4, 1, 4);
    px(c, '#ffd84a', x + 2, y - 1, 2, 1);
    px(c, '#ffd84a', x + 12, y - 4, 2, 1);
    px(c, '#ffd84a', x + 13, y - 4, 1, 4);
    px(c, '#ffd84a', x + 12, y - 1, 2, 1);
    px(c, P.pink, x + 6, y - 2, 4, 1);
    const k = Math.floor(t * 2.5) % 4;
    if (k === 0) px(c, '#ffffff', x + 10, y - 8, 1, 1);
    else if (k === 1) {
      px(c, '#ffffff', x + 9, y - 8, 3, 1);
      px(c, '#ffffff', x + 10, y - 9, 1, 3);
    } else if (k === 2) px(c, '#ffffff', x + 3, y - 7, 1, 1);
  };

  // ================================================================== 저장되는 상태
  function fresh() {
    return { donated: [0, 0, 0, 0, 0], done: 0, pendingScene: 0, festivalSeen: false, trophy: false, hello: false, peek: 0 };
  }
  let data = fresh();
  let scene = null; // 진행 중인 완공 장면
  let muted = {}; // 장면이 보여 주기 전까지 잠깐 꺼 둔 플래그 (조용히, 이벤트 없이)
  let nightK = 0; // 장면용 밤 조명 (0..1)
  let camLock = null; // 장면용 카메라 고정 {x, y} (왼쪽 위)
  let confirmLv = 0; // 증축 확인 중인 단계
  let lastPct = -1; // 모금 막대 애니메이션용
  let showOn = false; // 밤 8시 분수 쇼 진행 중

  const current = () => PROJECTS[data.done] || null;
  const given = p => data.donated[p.n - 1] || 0;
  const funded = p => given(p) >= p.cost;
  const inDistrict = () => !!Z.cur && Z.cur.id === 'district';
  const unlocked = () => !!NG.state && NG.state.day >= 2;

  // ------------------------------------------------------------------ 플래그
  function applyFlags(n, first) {
    if (n === 1) NG.flags.set('lamps', true);
    else if (n === 2) {
      const cur = NG.flags.get('lotLevel', 0) | 0;
      // 예전 저장에서 이미 안내판으로 넓혀 둔 옥상이라면 한 단계 더 넓혀 줌 (헛돈이 되지 않게)
      if (first) NG.flags.set('lotLevel', cur >= 1 ? Math.min(3, cur + 1) : 1);
      else if (cur < 1) NG.flags.set('lotLevel', 1);
      NG.flags.set('pumpkin', true);
      NG.flags.set('seed_pumpkin', true);
    } else if (n === 3) NG.flags.set('pier', true);
    else if (n === 4) NG.flags.set('stall', true);
    else if (n === 5) NG.flags.set('fountain', true);
  }
  function ensureFlags() {
    if (!NG.state) return;
    unmute();
    for (let n = 1; n <= data.done; n++) applyFlags(n, false);
    if (data.festivalSeen) NG.flags.set('festivalSeen', true);
    if (unlocked()) NG.flags.set('lm_terminal', true);
  }
  function mute(key) {
    const f = NG.state && NG.state.flags;
    if (f && f[key]) {
      f[key] = false;
      muted[key] = 1;
    }
  }
  function unmute(key) {
    const f = NG.state && NG.state.flags;
    Object.keys(muted).forEach(function (k) {
      if (key && k !== key) return;
      if (f) f[k] = true;
      delete muted[k];
    });
  }
  // 외벽 간판을 잠깐 꺼 두었다가(축제) 하나씩 켬. 간판·불빛 데이터는 구역을 만들 때마다 새로 생기므로 저장과 무관
  function signsOff(z) {
    (z.signs || []).forEach(function (s) {
      if (s._pj) return;
      s._pj = 1;
      s._f0 = s.flag;
      s.flag = 'pj_off';
      const lx = s.x + s.w / 2,
        ly = s.y + 5;
      for (let i = 0; i < z.lights.length; i++) {
        const l = z.lights[i];
        if (l.x === lx && l.y === ly && !l._pj) {
          l._pj = 1;
          l._f0 = l.flag;
          l.flag = 'pj_off';
          s._l = l;
          break;
        }
      }
    });
  }
  function signOn(s) {
    if (!s._pj) return;
    s.flag = s._f0;
    s._pj = 0;
    if (s._l) {
      s._l.flag = s._l._f0;
      s._l._pj = 0;
      s._l = null;
    }
  }
  function signsRestore() {
    const z = Z.inst && Z.inst.district;
    if (z && z.signs) z.signs.forEach(signOn);
  }
  function premute(n) {
    if (n === 1) mute('lamps');
    else if (n === 5) {
      mute('fountain');
      if (Z.cur && Z.cur.id === 'district') signsOff(Z.cur);
    }
  }

  // ------------------------------------------------------------------ 기부·완공
  function donate(amount) {
    const p = current();
    if (!p || funded(p)) return false;
    const amt = Math.min(Math.max(0, Math.floor(amount)), p.cost - given(p));
    if (amt <= 0 || !NG.wallet.spend('lumen', amt, 'donate')) {
      sfx('error');
      UI.toast('루멘이 모자라.', { icon: '💸' });
      return false;
    }
    data.donated[p.n - 1] = given(p) + amt;
    const full = funded(p);
    sfx('coin');
    NG.events.emit('donate', { n: p.n, id: p.id, amount: amt, total: given(p), cost: p.cost, funded: full });
    if (full) {
      sfx('fanfare');
      UI.toast("'" + p.name + "' 모금 완료! 내일 아침 완공 예정!", { icon: '🎉', ms: 4200 });
    }
    return true;
  }
  function complete(p) {
    applyFlags(p.n, true);
    data.done = p.n;
    data.pendingScene = p.n;
    NG.wallet.add('spark', p.bonus, 'project');
    NG.events.emit('project:done', { n: p.n, id: p.id });
    if (inDistrict()) premute(p.n);
    else UI.toast("밤사이 '" + p.name + "' 공사가 끝났대요. 골목으로 나가 봐요!", { icon: p.icon, ms: 6000 });
  }
  function giveTrophy(quiet) {
    if (data.trophy) return true;
    if (!NG.inv.canAdd('d_trophy', 1)) {
      if (!quiet) UI.toast('가방이 가득 찼어요. 자리를 비우고 다시 받아 가요.', { icon: '🎒' });
      return false;
    }
    NG.inv.add('d_trophy', 1, 'project');
    data.trophy = true;
    if (!quiet) {
      sfx('fanfare');
      UI.card({ icon: '🏆', title: '반짝골 트로피', sub: '건축 모드에서 놓을 수 있어요', badge: 'NEW' });
    }
    return true;
  }
  function expandLot(lv) {
    const st = LOT_STEPS[lv],
      cur = NG.flags.get('lotLevel', 0) | 0;
    if (!st || !st.lumen || cur !== lv - 1) return false;
    if (st.need && !NG.flags.has(st.need)) return false;
    if (!NG.wallet.can('lumen', st.lumen)) {
      sfx('error');
      UI.toast('루멘이 모자라.', { icon: '💸' });
      return false;
    }
    if (!NG.wallet.can('spark', st.spark)) {
      sfx('error');
      UI.toast('스파크가 모자라.', { icon: '⚡' });
      return false;
    }
    NG.wallet.spend('lumen', st.lumen, 'lot');
    NG.wallet.spend('spark', st.spark, 'lot');
    NG.flags.set('lotLevel', lv);
    sfx('fanfare');
    UI.toast('옥상이 한 뼘 더 넓어졌다!', { icon: '🏗️', ms: 3600 });
    return true;
  }

  // ================================================================== 패널
  const css = document.createElement('style');
  css.textContent = [
    '.pj-wal{display:flex;justify-content:flex-end;gap:12px;font-size:13px;margin:0 0 4px}',
    '.pj-card{border:1.5px solid rgba(255,229,107,.6);background:linear-gradient(160deg,rgba(255,229,107,.1),rgba(255,79,163,.07));border-radius:14px;padding:12px;margin:4px 0 6px;box-shadow:0 0 16px rgba(255,229,107,.12)}',
    '.pj-card.funded{border-color:var(--green);background:rgba(125,255,138,.08);box-shadow:0 0 16px rgba(125,255,138,.14)}',
    '.pj-top{display:flex;gap:10px;align-items:center}.pj-ico{font-size:34px;line-height:1;flex:0 0 auto}',
    '.pj-tt{min-width:0;flex:1}.pj-tt b{display:block;font-size:17px;color:#fff;word-break:keep-all}.pj-tt small{display:block;font-size:12.5px;opacity:.9;line-height:1.4;word-break:keep-all}',
    '.pj-no{font-size:11px;font-weight:800;color:#10142c;background:var(--yellow);border-radius:999px;padding:2px 8px;flex:0 0 auto;align-self:flex-start;white-space:nowrap}',
    '.pj-meter{height:14px;border-radius:999px;background:rgba(0,0,0,.4);border:1.5px solid rgba(255,255,255,.2);overflow:hidden;margin:11px 0 5px}',
    '.pj-meter i{display:block;height:100%;min-width:0;background:linear-gradient(90deg,var(--pink),var(--yellow));border-radius:999px;transition:width .4s ease;box-shadow:0 0 10px rgba(255,229,107,.55)}',
    '.pj-card.funded .pj-meter i{background:linear-gradient(90deg,var(--cyan),var(--green))}',
    '.pj-num{display:flex;justify-content:space-between;align-items:baseline;font-size:13px;gap:8px;flex-wrap:wrap}.pj-num b{font-size:17px;color:var(--yellow)}.pj-num span{color:var(--cyan);font-weight:700;font-size:12px;white-space:nowrap}',
    '.pj-acts{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}.pj-acts .btn{flex:1 1 0;padding:9px 4px;font-size:14px;min-width:84px}.pj-acts .btn.ghost{flex:1 1 136px}.pj-acts .btn small{font-size:11.5px;font-weight:700}',
    '.pj-ok{margin:10px 0 0;text-align:center;font-weight:800;color:var(--green);font-size:15px;word-break:keep-all}',
    '.pj-st{font-size:12.5px;font-weight:800;white-space:nowrap;flex:0 0 auto;text-align:right}.pj-st.ok{color:var(--green)}.pj-st.no{opacity:.75}',
    '.pj-dim{opacity:.55}',
    '.pj-conf{background:rgba(255,79,163,.14);border:1.5px solid var(--pink);border-radius:12px;padding:9px 10px;margin:4px 0 8px;font-size:13.5px;line-height:1.5;word-break:keep-all}',
    '.pj-conf .row{margin-top:7px}',
    /* 축제 카드 */
    '.pj-fest{text-align:center;padding:4px 4px 2px}.pj-fest-ico{font-size:62px;line-height:1.15;filter:drop-shadow(0 0 14px rgba(255,229,107,.75));animation:pjbob 1.6s ease-in-out infinite}',
    '.pj-fest h3{margin:6px 0 4px;font-size:19px;color:var(--yellow);word-break:keep-all}.pj-fest p{margin:0 0 10px;font-size:13.5px;line-height:1.55;word-break:keep-all}',
    '.pj-rew{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-bottom:12px}.pj-rew span{border:1.5px solid var(--cyan);border-radius:999px;padding:4px 12px;font-weight:800;font-size:13.5px;background:rgba(57,230,208,.1);white-space:nowrap}',
    '@keyframes pjbob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}',
    '@keyframes pjpop{from{opacity:0;transform:translateY(6px) scale(.92)}to{opacity:1;transform:none}}',
    /* 완공 장면 (화면 전체를 덮는 투명 패널: 입력을 막고 자막·말풍선만 올림) */
    '#panel-layer.pj-scene-layer{background:transparent;padding:0}',
    '.panel.pj-scene{position:absolute;inset:0;width:100%;max-width:none;max-height:none;background:transparent;border:0;border-radius:0;box-shadow:none;animation:none;overflow:hidden}',
    '.pj-scene .p-head,.pj-scene .p-foot{display:none}.pj-scene .p-body{position:relative;padding:0;overflow:hidden;flex:1 1 auto;touch-action:none}',
    '.pj-bar{position:absolute;left:0;right:0;height:clamp(24px,5.5vh,48px);background:#05060d;transition:transform .45s ease;display:flex;align-items:center;justify-content:center;box-sizing:content-box}',
    '.pj-bar.top{top:0;transform:translateY(-100%);padding-top:var(--sat);justify-content:flex-end}.pj-bar.bot{bottom:0;transform:translateY(100%);padding-bottom:var(--sab)}',
    '.pj-scene-in.on .pj-bar{transform:none}',
    '.pj-cap{font-weight:800;color:var(--yellow);font-size:15px;letter-spacing:.5px;text-shadow:0 0 10px rgba(255,229,107,.5);white-space:nowrap}',
    '.pj-skip{margin-right:calc(10px + var(--sar));background:transparent;border:1.5px solid rgba(244,227,200,.45);color:var(--cream);border-radius:999px;font-size:12px;font-weight:700;padding:4px 11px;cursor:pointer;opacity:.85}',
    '.pj-adv{position:absolute;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none;border:0;padding:0}',
    '.pj-bub{position:absolute;left:0;top:0;max-width:min(76vw,290px);pointer-events:none}',
    '.pj-bub-in{background:#fff7ea;color:#1a1c36;border:2px solid var(--nc,#ff4fa3);border-radius:14px;padding:7px 12px 8px;font-size:14.5px;line-height:1.45;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,.5);word-break:keep-all;animation:pjpop .18s ease-out}',
    '.pj-bub-in b{display:inline-block;font-size:11.5px;font-weight:800;background:var(--nc,#ff4fa3);color:#121530;border-radius:999px;padding:0 8px;margin:0 0 3px -2px}',
    '.pj-bub-in span{display:block}',
    '.pj-tail{position:absolute;bottom:-8px;left:50%;margin-left:-7px;width:0;height:0;border:7px solid transparent;border-top-color:var(--nc,#ff4fa3);border-bottom:0}',
    '@media (max-width:520px){.pj-cap{font-size:13.5px}.pj-tt b{font-size:16px}.pj-ico{font-size:30px}}'
  ].join('\n');
  document.head.appendChild(css);

  function walletRow(body) {
    const s = NG.state;
    body.appendChild(
      U.el('div', 'pj-wal', '<span>가진 돈 <b class="wal">' + U.lum(s.lumen) + '</b></span><span><b class="wal sp">⚡ ' + U.fmt(s.spark) + '</b></span>')
    );
  }
  function projectCard(p, api) {
    const got = given(p),
      full = funded(p),
      pct = Math.round(U.clamp(got / p.cost, 0, 1) * 100);
    const card = U.el(
      'div',
      'pj-card' + (full ? ' funded' : ''),
      '<div class="pj-top"><span class="pj-ico">' +
        p.icon +
        '</span><div class="pj-tt"><b>' +
        U.esc(p.name) +
        '</b><small>' +
        U.esc(p.effect) +
        '</small></div><span class="pj-no">' +
        p.n +
        ' / ' +
        PROJECTS.length +
        '</span></div><div class="pj-meter"><i></i></div><div class="pj-num"><div><b>' +
        U.fmt(got) +
        '</b> / ' +
        U.lum(p.cost) +
        '</div><span>완공 보너스 ⚡' +
        p.bonus +
        '</span></div>'
    );
    const bar = card.querySelector('.pj-meter i'),
      from = api && lastPct >= 0 ? lastPct : pct;
    bar.style.width = from + '%';
    if (from !== pct)
      requestAnimationFrame(function () {
        bar.style.width = pct + '%';
      });
    if (api) lastPct = pct;
    if (full) card.appendChild(U.el('div', 'pj-ok', '🎉 모금 완료! 내일 아침 완공 예정!'));
    else if (api) {
      const acts = U.el('div', 'pj-acts'),
        rest = p.cost - got,
        have = NG.state.lumen;
      const add = function (label, amt) {
        acts.appendChild(
          UI.button(label, '', function () {
            donate(amt);
            api.refresh();
          })
        );
      };
      add(U.lum(Math.min(100, rest)) + ' 기부', Math.min(100, rest));
      if (rest > 100) add(U.lum(Math.min(500, rest)) + ' 기부', Math.min(500, rest));
      const all = Math.min(rest, have);
      const b = UI.button('전부 기부' + (all > 0 ? ' <small>(' + U.lum(all) + ')</small>' : ''), 'ghost', function () {
        donate(Math.min(p.cost - given(p), NG.state.lumen));
        api.refresh();
      });
      acts.appendChild(b);
      card.appendChild(acts);
    }
    return card;
  }
  function projectList(body, api) {
    const cur = current();
    if (!cur) {
      body.appendChild(U.el('div', 'notice', '✨ 반짝골이 전부 켜졌어요. 고마워요!'));
      if (api && data.festivalSeen && !data.trophy) {
        const row = U.el('div', 'row');
        row.appendChild(
          UI.button('🏆 맡겨 둔 트로피 받기', '', function () {
            giveTrophy(false);
            api.refresh();
          })
        );
        body.appendChild(row);
      }
    } else {
      body.appendChild(projectCard(cur, api));
      if (api && !funded(cur)) body.appendChild(U.el('div', 'note', '다 모이면 다음 날 아침에 공사가 끝나요. 조금씩 여러 번 나눠 내도 괜찮아요.'));
    }
    body.appendChild(U.el('div', 'sec', '골목 프로젝트 목록'));
    PROJECTS.forEach(function (p) {
      const done = p.n <= data.done,
        isCur = p === cur;
      const st = done
        ? '<span class="pj-st ok">✔ 완공</span>'
        : isCur
          ? '<span class="pj-st">' + (funded(p) ? '🎉 내일 완공' : '모금 중') + '</span>'
          : '<span class="pj-st no">🔒 ' + U.lum(p.cost) + '</span>';
      body.appendChild(
        U.el(
          'div',
          'item-row' + (!done && !isCur ? ' pj-dim' : ''),
          '<span class="ico">' +
            p.icon +
            '</span><div class="it" style="flex:1;min-width:0"><b>' +
            U.esc(p.name) +
            '</b><small>' +
            U.esc(done || isCur ? p.effect : '앞 프로젝트가 끝나면 열려요') +
            '</small></div>' +
            st
        )
      );
    });
  }
  function areaTiles(lv) {
    const a = NG.lot && NG.lot.AREAS && NG.lot.AREAS[lv];
    return a ? (a[2] - a[0] + 1) * (a[3] - a[1] + 1) : 0;
  }
  function renderLot(body, api) {
    walletRow(body);
    const lv = NG.flags.get('lotLevel', 0) | 0;
    let total = 0;
    for (let i = 0; i <= lv; i++) total += areaTiles(i);
    body.appendChild(
      U.el(
        'div',
        'notice',
        lv >= 3 ? '🏗️ 옥상을 끝까지 넓혔어요! (' + total + '칸)' : '🏗️ 지금 내 옥상: ' + lv + '단계' + (total ? ' · 지을 수 있는 자리 ' + total + '칸' : '')
      )
    );
    for (let i = 1; i <= 3; i++) {
      const st = LOT_STEPS[i],
        tiles = areaTiles(i),
        own = lv >= i;
      const row = U.el('div', 'item-row' + (!own && lv < i - 1 ? ' pj-dim' : ''));
      let sub;
      if (i === 1) sub = "골목 프로젝트 '옥상 크레인 고치기'로 열려요";
      else sub = U.lum(st.lumen) + ' + ⚡' + st.spark;
      row.innerHTML =
        '<span class="ico">' +
        (own ? '✅' : i === 1 ? '🏗️' : '📐') +
        '</span><div class="it" style="flex:1;min-width:0"><b>' +
        i +
        '단계 · ' +
        st.name +
        (tiles ? ' <span class="dim">+' + tiles + '칸</span>' : '') +
        '</b><small>' +
        sub +
        '</small></div>';
      if (own) row.appendChild(U.el('span', 'pj-st ok', '✔ 완료'));
      else if (i === 1) row.appendChild(U.el('span', 'pj-st no', '프로젝트'));
      else if (lv === i - 1 && !(st.need && !NG.flags.has(st.need))) {
        const acts = U.el('div', 'acts');
        acts.appendChild(
          UI.button('증축하기', 'small', function () {
            if (!NG.wallet.can('lumen', st.lumen)) {
              sfx('error');
              UI.toast('루멘이 모자라.', { icon: '💸' });
              return;
            }
            if (!NG.wallet.can('spark', st.spark)) {
              sfx('error');
              UI.toast('스파크가 모자라.', { icon: '⚡' });
              return;
            }
            sfx('ui');
            confirmLv = i;
            api.refresh();
          })
        );
        row.appendChild(acts);
      } else row.appendChild(U.el('span', 'pj-st no', '🔒'));
      body.appendChild(row);
      if (confirmLv === i && lv === i - 1) {
        const box = U.el('div', 'pj-conf', '<b>' + U.lum(st.lumen) + '</b>과 <b>⚡' + st.spark + '</b>를 내고 옥상을 ' + i + '단계로 넓힐까요?'),
          r = U.el('div', 'row');
        r.appendChild(
          UI.button('증축한다!', 'small sel', function () {
            confirmLv = 0;
            expandLot(i);
            api.refresh();
          })
        );
        r.appendChild(
          UI.button('다음에', 'small ghost', function () {
            confirmLv = 0;
            api.refresh();
          })
        );
        box.appendChild(r);
        body.appendChild(box);
      }
    }
    if (lv < 1) body.appendChild(U.el('div', 'note', "먼저 '옥상 크레인 고치기'가 필요해요. 광장 단말기에서 골목 프로젝트에 힘을 보태 봐요."));
    else if (lv === 2 && !NG.flags.has('pier')) body.appendChild(U.el('div', 'note', '남쪽 부두가 이어져야 자재가 들어와요.'));
    else if (lv < 3) body.appendChild(U.el('div', 'note', '증축하면 그 자리에서 바로 옥상이 넓어져요.'));
  }
  function openTerminal(tab, signOnly) {
    confirmLv = 0;
    lastPct = -1;
    data.peek = NG.state.day;
    if (signOnly) return UI.openPanel({ id: 'projects', title: '내 옥상 증축', icon: '📐', render: renderLot });
    return UI.openPanel({
      id: 'projects',
      title: '골목 프로젝트 단말기',
      icon: '💡',
      tab: tab || 'proj',
      tabs: [
        {
          id: 'proj',
          label: '골목 프로젝트',
          render(body, api) {
            walletRow(body);
            projectList(body, api);
          }
        },
        { id: 'lot', label: '내 옥상 증축', render: renderLot }
      ]
    });
  }
  // 터치: 행동 버튼(pointerdown)으로 연 패널은 손을 뗄 때 생기는 click 이 패널 바깥(= 닫기)에 떨어져 곧바로 닫혀 버린다.
  // 그렇게 열린 내 패널에 한해, 바로 뒤따르는 click 한 번만 삼킨다.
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
      if (performance.now() >= ghostUntil) return;
      ghostUntil = 0;
      const layer = $('panel-layer');
      if (layer && layer.contains(e.target)) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true
  );
  NG.events.on('panel:open', function (e) {
    if (downTick && e.id === 'projects') ghostUntil = performance.now() + 700;
  });

  NG.notebook.addTab({
    id: 'projects',
    label: '💡 프로젝트',
    order: 60,
    render(body) {
      if (!unlocked()) {
        body.appendChild(U.el('div', 'empty note', '광장 단말기가 아직 부팅 중이에요. 내일 아침이면 골목 프로젝트가 올라와요.'));
        return;
      }
      projectList(body, null);
      body.appendChild(U.el('div', 'note', '기부는 광장 한가운데 있는 단말기에서 할 수 있어요.'));
    }
  });

  // ================================================================== 장면 공통 (카메라·조명·입력 잠금)
  const smooth = function (k) {
    k = U.clamp(k, 0, 1);
    return k * k * (3 - 2 * k);
  };
  const ramp = (t, a, b) => smooth((t - a) / (b - a));
  const lin = (t, a, b) => U.clamp((t - a) / (b - a), 0, 1);

  // 카메라: render.js 는 매 프레임 R.cam.x/y 를 읽고 쓰므로, 장면 동안에는 고정값을 돌려주는 접근자로 감쌈
  (function () {
    const cam = R.cam;
    let rx = cam.x,
      ry = cam.y;
    try {
      Object.defineProperty(cam, 'x', {
        configurable: true,
        enumerable: true,
        get() {
          return camLock ? camLock.x : rx;
        },
        set(v) {
          rx = v;
        }
      });
      Object.defineProperty(cam, 'y', {
        configurable: true,
        enumerable: true,
        get() {
          return camLock ? camLock.y : ry;
        },
        set(v) {
          ry = v;
        }
      });
    } catch (e) {
      /* 카메라 연출 없이도 장면은 동작 */
    }
    // 조명: 장면 동안 본 구역을 밤처럼 (알파 0.55)
    const amb0 = R.ambient;
    R.ambient = function (z) {
      const a = amb0.call(R, z);
      if (!(nightK > 0) || !z || z.id !== 'district') return a;
      return { color: G.mix(a.color, '#0b0d2a', nightK), alpha: U.lerp(a.alpha, Math.max(a.alpha, 0.55), nightK), nf: U.lerp(a.nf, 1, nightK) };
    };
  })();
  function releaseCam() {
    if (!camLock) return;
    const l = camLock;
    camLock = null;
    R.cam.x = l.x; // 풀린 자리에서 플레이어 쪽으로 부드럽게 돌아감
    R.cam.y = l.y;
  }
  function camFor(fx, fy) {
    const z = Z.cur,
      zw = z.w * T,
      zh = z.h * T;
    const x = zw <= R.vw ? (zw - R.vw) / 2 : U.clamp(fx - R.vw / 2, 0, zw - R.vw),
      y = zh <= R.vh ? (zh - R.vh) / 2 : U.clamp(fy - R.vh / 2, 0, zh - R.vh);
    return [x, y];
  }
  const camPlayer = () => camFor(NG.player.x, NG.player.y - 10);

  function openScenePanel(caption) {
    const sc = scene;
    UI.openPanel({
      id: 'pj-scene',
      title: '',
      cls: 'pj-scene',
      render(body) {
        const root = U.el(
          'div',
          'pj-scene-in',
          '<button type="button" class="nav pj-adv" tabindex="-1" aria-hidden="true"></button>' +
            '<div class="pj-bar top"><button type="button" class="pj-skip">' +
            (UI.isTouch ? '건너뛰기 ▸▸' : 'Esc 건너뛰기') +
            '</button></div><div class="pj-bar bot"><span class="pj-cap">' +
            U.esc(caption) +
            '</span></div>'
        );
        root.style.cssText = 'position:absolute;inset:0';
        root.querySelector('.pj-adv').addEventListener('click', function (e) {
          e.stopPropagation();
          advance();
        });
        root.querySelector('.pj-skip').addEventListener('click', function (e) {
          e.stopPropagation();
          skipScene();
        });
        root.addEventListener('click', advance);
        body.appendChild(root);
        sc.root = root;
        requestAnimationFrame(function () {
          root.classList.add('on');
        });
      },
      onClose() {
        $('panel-layer').classList.remove('pj-scene-layer');
        if (scene && scene === sc && !sc.closing) skipScene();
      }
    });
    $('panel-layer').classList.add('pj-scene-layer');
  }
  function closeScenePanel(sc) {
    sc.closing = true;
    if (UI.panelId() === 'pj-scene') UI.closePanel(true);
    $('panel-layer').classList.remove('pj-scene-layer');
    sc.closing = false;
    sc.root = null;
    sc.bub = null;
  }
  function showBubble(sc, npc, name, color, text) {
    hideBubble(sc);
    if (!sc.root) return;
    const b = U.el('div', 'pj-bub', '<div class="pj-bub-in"><b>' + U.esc(name) + '</b><span>' + U.esc(text) + '</span></div><i class="pj-tail"></i>');
    b.style.setProperty('--nc', G.col(color || 'pink'));
    sc.root.appendChild(b);
    sc.bub = { el: b, npc: npc, w: 0, h: 0 };
    placeBubble(sc);
  }
  function hideBubble(sc) {
    if (sc.bub && sc.bub.el.parentNode) sc.bub.el.parentNode.removeChild(sc.bub.el);
    sc.bub = null;
  }
  function placeBubble(sc) {
    const b = sc.bub;
    if (!b) return;
    if (!b.w) {
      b.w = b.el.offsetWidth;
      b.h = b.el.offsetHeight;
    }
    const p = R.toScreen(b.npc.x, b.npc.y - 27 - (G.charLift ? G.charLift(b.npc.sprite) : 0)),
      vw = window.innerWidth;
    const left = U.clamp(p[0] - b.w / 2, 8, Math.max(8, vw - b.w - 8)),
      top = Math.max(4, p[1] - b.h - 8);
    b.el.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)';
    b.el.lastChild.style.left = Math.round(U.clamp(p[0] - left, 16, b.w - 16)) + 'px';
  }
  function redrawPlayer(ctx) {
    const p = NG.player;
    G.shadow(ctx, p.x, p.y, 9);
    G.drawChar(ctx, p.sprite(), p.x, p.y, p.dir, p.frame);
  }

  function startScene(n) {
    const def = SCENES[n];
    if (!def || scene) return;
    if (NG.build.active) NG.build.exit();
    premute(n);
    const p = PROJECTS[n - 1];
    scene = { n: n, def: def, p: p, z: Z.cur, t: 0, last: performance.now(), hold: false, parts: [], flashes: [] };
    NG.hud.show(false);
    $('toasts').innerHTML = ''; // 남아 있던 알림이 장면을 가리지 않게
    openScenePanel(def.caption || p.icon + ' ' + p.name + ' · 완공!');
    try {
      if (def.start) def.start(scene);
    } catch (e) {
      console.error('[projects] 장면 시작', e);
      killScene();
    }
  }
  // 짧은 장면(1~4)의 끝. 축제는 toCard → endFestival 로 따로 끝남
  function finishScene(skipped) {
    const sc = scene;
    if (!sc || sc.ending) return;
    sc.ending = true;
    unmute();
    signsRestore();
    nightK = 0;
    releaseCam();
    closeScenePanel(sc);
    NG.hud.show(true);
    scene = null;
    data.pendingScene = 0;
    const p = sc.p;
    UI.toast(p.toast, { icon: p.icon, ms: 5600 });
    UI.card({ icon: '⚡', title: '스파크 +' + p.bonus, sub: "'" + p.name + "' 완공 보너스", ms: 4200 });
    if (p.n === 4) UI.toast('포차는 저녁 5시부터 새벽 2시까지 열어요.', { icon: '🕔', ms: 5600 });
    const nx = current();
    if (nx)
      setTimeout(function () {
        if (NG.game && NG.game.started) UI.toast("단말기에 다음 프로젝트가 올라왔어요: '" + nx.name + "'", { icon: '📡', ms: 4600 });
      }, 2600);
    if (skipped) sfx('fanfare');
    NG.save.write();
  }
  function skipScene() {
    const sc = scene;
    if (!sc) return;
    if (sc.n === 5) {
      if (sc.phase === 'pre') sc.skipWanted = true;
      else if (sc.phase === 'run') toCard(sc);
      return;
    }
    finishScene(true);
  }
  function advance() {
    const sc = scene;
    if (sc && sc.def.advance) sc.def.advance(sc);
  }
  // 무슨 일이 있어도 게임이 멈추지 않도록: 장면을 그 자리에서 정리
  function killScene() {
    const sc = scene;
    scene = null;
    unmute();
    signsRestore();
    nightK = 0;
    camLock = null;
    if (sc) {
      if (sc.n === 5) festTeardown(sc);
      closeScenePanel(sc);
      if (sc.n === 5 && !data.festivalSeen) {
        data.festivalSeen = true;
        NG.flags.set('festivalSeen', true);
        giveTrophy(true);
      }
      data.pendingScene = 0;
      if (NG.game && NG.game.started) NG.hud.show(true);
    }
  }
  function sceneFrame(ctx, view) {
    const sc = scene,
      def = sc.def,
      now = performance.now();
    const dt = Math.min(0.05, Math.max(0, (now - sc.last) / 1000));
    sc.last = now;
    if (Z.cur !== sc.z) {
      killScene();
      return;
    }
    if (!sc.hold) {
      sc.t += dt;
      if (def.tick) def.tick(sc, dt);
      if (scene !== sc) return;
    }
    if (def.night) nightK = def.night(sc, sc.t);
    const f = def.focus ? def.focus(sc, sc.t) : null;
    if (f) {
      const b = camFor(f[0], f[1]);
      if (def.inT) {
        const a = camPlayer(),
          w = ramp(sc.t, 0, def.inT) * (1 - ramp(sc.t, def.dur - def.outT, def.dur));
        camLock = { x: U.lerp(a[0], b[0], w), y: U.lerp(a[1], b[1], w) };
      } else camLock = { x: b[0], y: b[1] };
    }
    if (def.draw) def.draw(ctx, sc, view);
    placeBubble(sc);
    if (!sc.hold && def.dur && sc.t >= def.dur) finishScene(false);
  }

  // ================================================================== 장면 1~4
  const SCENES = {};

  // ---- 1. 가로등: 왼쪽부터 차례로, 세 번 깜빡이며 켜짐
  SCENES[1] = {
    dur: 5.1,
    inT: 0.8,
    outT: 0.7,
    start(sc) {
      const sp = (sc.z.lampSpots || []).slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      sc.x0 = sp.length ? sp[0][0] : 7;
      sc.x1 = sp.length ? sp[sp.length - 1][0] : 43;
      sc.lamps = sp.map(q => ({ tx: q[0], ty: q[1], at: 1.0 + ((q[0] - sc.x0) / Math.max(1, sc.x1 - sc.x0)) * 2.5, snd: false }));
    },
    focus(sc, t) {
      return [U.lerp(sc.x0, sc.x1, lin(t, 1.0, 3.5)) * T + 8, 10.5 * T];
    },
    night(sc, t) {
      return ramp(t, 0, 0.8) * (1 - ramp(t, 4.3, 5.0));
    },
    tick(sc) {
      sc.lamps.forEach(function (l, i) {
        if (!l.snd && sc.t >= l.at) {
          l.snd = true;
          NG.audio.tone(620 + i * 45, 0.07, 'square', 0.035);
          NG.audio.tone(1240 + i * 90, 0.12, 'triangle', 0.03, 0.26);
        }
      });
      if (!sc.fan && sc.t >= 3.75) {
        sc.fan = true;
        sfx('fanfare');
      }
    },
    draw(ctx, sc) {
      sc.lamps.forEach(function (l) {
        const e = sc.t - l.at;
        if (e < 0) return;
        if (!(e >= 0.27 || e < 0.06 || (e >= 0.12 && e < 0.19))) return;
        const x = l.tx * T,
          y = l.ty * T;
        px(ctx, '#fff2c0', x + 2, y - 12, 4, 3);
        px(ctx, '#fff2c0', x + 10, y - 12, 4, 3);
        px(ctx, '#ffd27a', x + 3, y - 9, 2, 1);
        px(ctx, '#ffd27a', x + 11, y - 9, 2, 1);
        R.addLight(x + 8, y - 10, 'amber', 52, 0.95, true);
      });
    }
  };

  // ---- 2. 크레인: 캡슐 하우스 옆에 솟아올라, 팔을 빙 돌려 지붕 위에 데크 판을 내려놓음
  function pline(ctx, col, x0, y0, x1, y1, w) {
    const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) px(ctx, col, Math.round(U.lerp(x0, x1, i / n)), Math.round(U.lerp(y0, y1, i / n)), w || 1, w || 1);
  }
  function plate(ctx, x, y) {
    px(ctx, '#7a6650', x - 9, y, 19, 4);
    px(ctx, '#a08460', x - 9, y, 19, 1);
    px(ctx, '#5a4a38', x - 9, y + 3, 19, 1);
    px(ctx, '#5a4a38', x - 3, y + 1, 1, 2);
    px(ctx, '#5a4a38', x + 4, y + 1, 1, 2);
  }
  SCENES[2] = {
    dur: 5.5,
    inT: 0.8,
    outT: 0.7,
    start(sc) {
      const b = (sc.z.buildings || []).filter(q => q.id === 'home')[0] || { x: 15, y: 4, w: 3 };
      sc.hx = b.x * T;
      sc.hy = b.y * T;
      sc.hw = b.w * T;
    },
    focus(sc) {
      return [sc.hx + sc.hw / 2 + 6, sc.hy + 12];
    },
    tick(sc) {
      const t = sc.t,
        once = function (k, at, fn) {
          if (!sc[k] && t >= at) {
            sc[k] = true;
            fn();
          }
        };
      once('s1', 0.8, () => NG.audio.tone(98, 0.6, 'sawtooth', 0.035, 0, 196));
      once('s2', 1.45, () => NG.audio.tone(196, 1.0, 'triangle', 0.04, 0, 147));
      once('s3', 2.5, () => NG.audio.tone(330, 0.8, 'sine', 0.035, 0, 165));
      once('s4', 3.3, function () {
        sfx('place');
        NG.audio.noise(0.18, 0.06, 0, 240, 0.8, 'lowpass');
      });
      once('s5', 3.55, () => sfx('fanfare'));
    },
    draw(ctx, sc) {
      const t = sc.t,
        mx = sc.hx + sc.hw + 3,
        base = sc.hy + 46,
        topY = sc.hy - 34;
      const g = ramp(t, 0.8, 1.4) * (1 - ramp(t, 4.7, 5.3));
      if (g <= 0) return;
      const mh = Math.round(g * (base - topY)),
        top = base - mh;
      px(ctx, '#3a3f5c', mx - 3, base - 3, 10, 4);
      px(ctx, '#5a5f78', mx - 3, base - 3, 10, 1);
      px(ctx, '#c8922a', mx, top, 4, mh - 3);
      px(ctx, '#ffd84a', mx, top, 1, mh - 3);
      for (let y = base - 7; y > top + 1; y -= 4) px(ctx, '#8a6a1a', mx + 1, y, 2, 1);
      if (g < 0.98) return;
      // 팔: 오른쪽에서 시작해 앞쪽으로 반 바퀴 돌아 지붕 위(왼쪽)로
      const a = Math.PI * (ramp(t, 1.4, 2.5) - ramp(t, 4.05, 4.7)),
        pvx = mx + 2,
        pvy = top + 4,
        ca = Math.cos(a),
        sa = Math.sin(a);
      const tipx = pvx + ca * 30,
        tipy = pvy + sa * 9,
        cwx = pvx - ca * 11,
        cwy = pvy - sa * 3.3,
        lx = pvx - 28,
        land = sc.hy - 4,
        landed = t >= 3.3;
      // 지붕에 내려놓은 판 (팔보다 먼저 그려서 팔 아래에 깔리게)
      if (landed && t < 4.95) {
        ctx.globalAlpha = 1 - ramp(t, 4.4, 4.95);
        plate(ctx, lx, land);
        ctx.globalAlpha = 1;
      }
      px(ctx, '#c8922a', mx + 1, top - 7, 2, 8);
      px(ctx, Math.floor(t * 4) % 2 ? '#ff5a5a' : '#7a2a2a', mx + 1, top - 9, 2, 2);
      pline(ctx, '#8a8fa8', pvx, top - 6, tipx, tipy);
      pline(ctx, '#8a8fa8', pvx, top - 6, cwx, cwy);
      pline(ctx, '#c8922a', pvx, pvy + 2, tipx, tipy + 2);
      pline(ctx, '#ffd84a', pvx, pvy, tipx, tipy, 2);
      pline(ctx, '#ffd84a', pvx, pvy, cwx, cwy, 2);
      px(ctx, '#5a5f78', Math.round(cwx) - 3, Math.round(cwy) + 2, 6, 5);
      px(ctx, '#8a8fa8', Math.round(cwx) - 3, Math.round(cwy) + 2, 6, 1);
      px(ctx, '#3b6fd6', mx - 1, pvy + 2, 6, 6);
      px(ctx, '#9fe8ff', mx, pvy + 3, 3, 3);
      // 도르래·줄·갈고리, 매달린 판
      const hx = Math.round(pvx + ca * 28),
        hy0 = Math.round(pvy + sa * 8.4) + 2;
      px(ctx, '#23233a', hx - 1, hy0, 4, 2);
      const py = Math.round(U.lerp(hy0 + 9, land, ramp(t, 2.5, 3.3))),
        hook = landed ? Math.round(U.lerp(land - 5, hy0 + 4, ramp(t, 3.4, 3.9))) : py - 5;
      px(ctx, '#c8d0e0', hx, hy0 + 2, 1, Math.max(0, hook - hy0 - 2));
      px(ctx, '#8a8fa8', hx - 1, hook, 3, 2);
      if (!landed && t >= 1.4) {
        for (let i = 1; i <= 4; i++) {
          px(ctx, '#c8d0e0', hx - i * 2, hook + 1 + i, 1, 1);
          px(ctx, '#c8d0e0', hx + i * 2, hook + 1 + i, 1, 1);
        }
        plate(ctx, hx, py);
      }
      if (landed && t < 4.1) {
        const e = t - 3.3;
        ctx.globalAlpha = 1 - e / 0.8;
        for (let i = 0; i < 8; i++) {
          const q = i * 0.785 + 0.3,
            r = 6 + e * 26;
          px(ctx, i % 2 ? P.yellow : '#ffffff', lx + Math.cos(q) * r * 1.3, land + 2 + Math.sin(q) * r * 0.6, i % 3 ? 1 : 2, i % 3 ? 1 : 2);
        }
        ctx.globalAlpha = 1;
        R.addLight(lx, land, 'yellow', 30, 0.7 * (1 - e / 0.8));
      }
    }
  };

  // ---- 3. 부두: 차단봉이 가라앉고 깊은 물이 반짝임
  SCENES[3] = {
    dur: 5.1,
    inT: 0.8,
    outT: 0.7,
    start(sc) {
      sc.spots = [];
      for (let ty = 29; ty <= 34; ty++)
        for (let tx = 43; tx <= 46; tx++) {
          const d = W.tdef(sc.z, tx, ty);
          if (d && d.water) sc.spots.push([tx, ty]);
        }
      if (!sc.spots.length) sc.spots.push([43, 30]);
    },
    focus() {
      return [43.5 * T, 30 * T];
    },
    night(sc, t) {
      return 0.55 * ramp(t, 0, 0.8) * (1 - ramp(t, 4.3, 5.0));
    },
    tick(sc) {
      const t = sc.t,
        once = function (k, at, fn) {
          if (!sc[k] && t >= at) {
            sc[k] = true;
            fn();
          }
        };
      once('s1', 1.0, function () {
        NG.audio.noise(1.1, 0.07, 0, 170, 0.7, 'lowpass');
        NG.audio.tone(140, 1.0, 'sawtooth', 0.03, 0, 70);
      });
      once('s2', 2.1, () => sfx('plop'));
      once('s3', 2.45, () => sfx('fanfare'));
      once('s4', 3.3, () => sfx('spark'));
    },
    draw(ctx, sc) {
      const t = sc.t,
        bx = 42 * T,
        by = 28 * T;
      if (t < 2.1) {
        const k = lin(t, 1.0, 2.1);
        drawSinking(ctx, bx, by, k, t);
        if (k > 0) {
          ctx.globalAlpha = 0.7;
          for (let i = 0; i < 5; i++) {
            const ph = (t * 3 + i * 0.2) % 1;
            px(ctx, '#c8d0e0', bx + 1 + i * 3 + Math.sin(i * 9 + t * 20), by + 15 - ph * 5, 1, 1);
          }
          ctx.globalAlpha = 1;
        }
        R.addLight(bx + 8, by + 1 + k * 16, 'red', 10, 0.5 * (1 - k));
      }
      // 낯선 그림자: 깊은 물 바닥을 ㄴ자로 스르륵
      const s = lin(t, 2.3, 4.6);
      if (s > 0 && s < 1) {
        const hz = s < 0.6,
          fx = hz ? U.lerp(46.6 * T, 43.5 * T, s / 0.6) : 43.5 * T,
          fy = hz ? 34.5 * T : U.lerp(34.5 * T, 30 * T, (s - 0.6) / 0.4),
          wob = Math.sin(t * 7) * 1.2;
        ctx.globalAlpha = 0.5 * Math.min(1, s * 6, (1 - s) * 6);
        ctx.fillStyle = '#050c20';
        if (hz) {
          ctx.fillRect(Math.round(fx - 8), Math.round(fy - 2 + wob * 0.4), 16, 5);
          ctx.fillRect(Math.round(fx - 5), Math.round(fy - 3 + wob * 0.4), 10, 7);
          ctx.fillRect(Math.round(fx + 8), Math.round(fy - 3 + wob), 3, 7);
        } else {
          ctx.fillRect(Math.round(fx - 2 + wob * 0.4), Math.round(fy - 8), 5, 16);
          ctx.fillRect(Math.round(fx - 3 + wob * 0.4), Math.round(fy - 5), 7, 10);
          ctx.fillRect(Math.round(fx - 3 + wob), Math.round(fy + 8), 7, 3);
        }
        ctx.globalAlpha = 1;
      }
      R.addLight(44.5 * T, 32 * T, 'cyan', 64, 0.5 * ramp(t, 2.1, 2.7) * (1 - ramp(t, 4.4, 5.0)));
    },
    over(ctx, sc) {
      const t = sc.t,
        k = ramp(t, 2.1, 2.6) * (1 - ramp(t, 4.4, 5.0));
      if (k <= 0) return;
      for (let i = 0; i < 16; i++) {
        const cyc = t * 1.6 + i * 0.37,
          ph = cyc % 1,
          sp = sc.spots[(i * 7 + Math.floor(cyc) * 5) % sc.spots.length];
        const x = Math.round(sp[0] * T + 2 + U.hash(i, Math.floor(cyc), 1) * 12),
          y = Math.round(sp[1] * T + 2 + U.hash(i, Math.floor(cyc), 2) * 12);
        ctx.globalAlpha = k * Math.sin(ph * Math.PI);
        px(ctx, i % 3 ? '#c8f4ff' : '#ffffff', x, y, 1, 1);
        if (ph > 0.3 && ph < 0.7) {
          px(ctx, '#c8f4ff', x - 1, y, 3, 1);
          px(ctx, '#c8f4ff', x, y - 1, 1, 3);
        }
      }
      ctx.globalAlpha = 1;
    }
  };
  function drawSinking(ctx, bx, by, k, t) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx - 2, by - 6, 20, 22);
    ctx.clip();
    A.barrier(ctx, bx + (k > 0 && k < 1 && Math.floor(t * 28) % 2 ? 1 : 0), by + Math.round(k * 18), t);
    ctx.restore();
  }

  // ---- 4. 포차: 셔터가 올라가고 먹물 씨가 두 팔을 흔듦
  SCENES[4] = {
    dur: 5.2,
    inT: 0.8,
    outT: 0.7,
    focus() {
      return [40.5 * T, 15.5 * T];
    },
    night(sc, t) {
      return 0.85 * ramp(t, 0, 0.8) * (1 - ramp(t, 4.4, 5.1));
    },
    tick(sc, dt) {
      const t = sc.t;
      if (t >= 1.0 && t < 2.1) {
        sc.rat = (sc.rat || 0) - dt;
        if (sc.rat <= 0) {
          sc.rat = 0.11;
          NG.audio.noise(0.05, 0.045, 0, 700 + Math.random() * 500, 2);
        }
      }
      if (!sc.s1 && t >= 2.1) {
        sc.s1 = true;
        sfx('door');
      }
      if (!sc.s2 && t >= 2.45) {
        sc.s2 = true;
        sfx('fanfare');
      }
    },
    draw(ctx, sc) {
      const t = sc.t,
        x = 39 * T,
        y = 15 * T,
        s = NG.state,
        k = ramp(t, 1.0, 2.1);
      if (t < 1.0) return;
      // 영업 중 모습을 그 위에 그리고 (시계를 잠깐 저녁으로), 아직 덜 올라간 셔터로 덮음
      const t0 = s.time;
      s.time = 18 * 60;
      try {
        A.stall(ctx, x, y, NG.env.t);
      } finally {
        s.time = t0;
      }
      const h = Math.round(20 * (1 - k));
      if (h > 0) {
        px(ctx, '#5a5f78', x + 5, y - 4, 38, h);
        for (let i = (40 - Math.floor(k * 20)) % 4; i < h; i += 4) px(ctx, '#454a62', x + 5, y - 4 + i, 38, 1);
        if (h > 3) px(ctx, '#8a8fa8', x + 22, y - 4 + h - 3, 4, 2);
        if (h < 20) px(ctx, '#23233a', x + 5, y - 4 + h, 38, 1);
      }
      if (t >= 2.1) {
        const up = Math.sin(t * 11) > 0 ? -2 : 0;
        px(ctx, '#b07ad8', x + 16, y + 5 + up, 2, 6);
        px(ctx, '#b07ad8', x + 15, y + 3 + up, 2, 3);
        px(ctx, '#8a5ab8', x + 15, y + 3 + up, 1, 1);
        px(ctx, '#b07ad8', x + 30, y + 5 - up - 2, 2, 6);
        px(ctx, '#b07ad8', x + 31, y + 3 - up - 2, 2, 3);
        px(ctx, '#8a5ab8', x + 32, y + 3 - up - 2, 1, 1);
        px(ctx, '#c8a070', x, y + 14, 48, 4);
        px(ctx, '#e0bc8a', x, y + 14, 48, 1);
        px(ctx, '#8a6a44', x, y + 17, 48, 1);
        for (let i = 0; i < 7; i++) {
          const ph = (t * 0.7 + i / 7) % 1;
          ctx.globalAlpha = (1 - ph) * 0.6 * lin(t, 2.1, 2.5);
          px(ctx, '#ffffff', x + 9 + i * 1.5 + Math.sin(ph * 6 + i) * 3, y + 4 - ph * 34, 2, 2);
        }
        ctx.globalAlpha = 1;
      }
      const lk = k * (1 - ramp(t, 4.6, 5.2));
      R.addLight(x + 24, y - 6, 'amber', 56, 0.95 * lk, true);
      R.addLight(x + 8, y - 2, 'pink', 16, 0.6 * lk);
      R.addLight(x + 41, y - 2, 'yellow', 16, 0.6 * lk);
      const p = NG.player;
      if (p.y > y + 30 && p.y < y + 60 && Math.abs(p.x - (x + 24)) < 34) redrawPlayer(ctx);
    }
  };

  // ================================================================== 반짝 축제 (장면 5)
  const CAST = [
    { id: 'bori', tx: 21, ty: 16, dir: 2, line: '온 골목이 반짝반짝하다멍! 꼬리가 프로펠러가 됐다멍!' },
    { id: 'miyu', tx: 26, ty: 16, dir: 1, line: '…눈부시다냥. 그래도 오늘 밤은 봐줄 만하다냥.' },
    { id: 'halmae', tx: 22, ty: 18, dir: 2, line: '이 불빛을 다시 보다니… 오래 살고 볼 일이구먼.' },
    { id: 'jijik', tx: 23, ty: 19, dir: 0, perform: true, line: 'ㅊ-축하 연주… 시, 시작할게. 삐빅!' },
    { id: 'nut', tx: 25, ty: 17, dir: 1, line: '이 풍경은 얼마를 줘도 못 산다구!' },
    { id: 'ddalkkak', tx: 22, ty: 14, dir: 0, color: 'yellow', line: '삐-릭! 축제 기념 세일은… 없습니다요. 딸깍!' },
    { id: 'meokmul', tx: 25, ty: 19, dir: 3, color: 'violet', line: '오늘 국수는 내가 쏜다, 후루룩!' }
  ];
  const FEST = { jets: 1.0, wave: 2.0, up0: 2.0, up1: 2.8, fw: 4.0, down0: 5.0, down1: 5.9, talk: 6.0, beat: 1.9 };
  const PLAZA = [24 * T, 17 * T + 4],
    SKY = [24 * T, 5 * T];

  function drawPuppet(ctx, n, t) {
    const hop = scene && scene.speaker === n ? -Math.round(Math.abs(Math.sin(t * 9)) * 2) : 0;
    G.shadow(ctx, n.x, n.y, 9);
    G.drawChar(ctx, n.sprite, n.x, n.y + hop, n.dir, hop ? 1 : n.perform ? Math.floor(t * 3) % 2 : 0);
    if (NG.env.rain) {
      const c = G.col(n.def.color || 'pink'),
        x = Math.round(n.x),
        y = Math.round(n.y) - 24 - (G.charLift ? G.charLift(n.sprite) : 0) + hop;
      px(ctx, c, x - 6, y + 1, 13, 2);
      px(ctx, c, x - 4, y, 9, 1);
      px(ctx, G.shade(c, 0.7), x - 6, y + 3, 13, 1);
      px(ctx, '#c8d0e0', x + 5, y + 3, 1, 9);
    }
  }
  function festSetup(sc) {
    const p = NG.player,
      z = sc.z;
    sc.saved = { x: p.x, y: p.y, dir: p.dir };
    p.x = 24 * T + 8;
    p.y = 19 * T + 12;
    p.dir = 3;
    p.moving = false;
    p.frame = 0;
    sc.hid = NG.npcs.map(n => [n, n.hidden]);
    NG.npcs.forEach(function (n) {
      n.hidden = true;
    });
    sc.puppets = CAST.map(function (c) {
      const d = NG.data.residents[c.id] || NG.data.keepers[c.id] || {};
      const n = {
        id: 'pj_' + c.id,
        kind: 'festival',
        name: d.name || c.id,
        zone: 'district',
        x: c.tx * T + 8,
        y: c.ty * T + 12,
        dir: c.dir,
        frame: 0,
        sprite: d.sprite || c.id,
        hidden: false,
        def: { color: d.color || c.color || 'pink' },
        pitch: d.pitch || 440,
        line: c.line,
        emote: null,
        perform: !!c.perform,
        update() {},
        draw: drawPuppet
      };
      NG.npcs.push(n);
      return n;
    });
    (z.buildings || []).forEach(function (b) {
      b.lit = true;
    });
    mute('fountain');
    signsOff(z);
    nightK = 1;
    sc.bulbs = [];
    for (let x = 6, i = 0; x < z.w * T - 4; x += 10, i++) sc.bulbs.push({ x: x, y: 30 + (i % 2), c: NEON[i % 4] });
    sc.phase = 'run';
    sc.hold = false;
    sc.t = 0;
    sc.fw = 0;
    sc.beat = -1;
    sc.beatAt = 0;
    sc.extra = 0;
    camLock = null;
    const c = camFor(PLAZA[0], PLAZA[1]);
    camLock = { x: c[0], y: c[1] };
    if (sc.skipWanted) toCard(sc);
  }
  function festTeardown(sc) {
    if (!sc.puppets) return;
    const p = NG.player;
    for (let i = NG.npcs.length - 1; i >= 0; i--) if (NG.npcs[i].kind === 'festival') NG.npcs.splice(i, 1);
    (sc.hid || []).forEach(function (q) {
      q[0].hidden = q[1];
    });
    if (sc.saved) {
      p.x = sc.saved.x;
      p.y = sc.saved.y;
      p.dir = sc.saved.dir;
    }
    sc.puppets = null;
  }
  function burst(sc, small) {
    const v = R.view(),
      x = v.x + v.w * (0.14 + Math.random() * 0.72),
      y = v.y + v.h * (0.1 + Math.random() * 0.28),
      col = NEON[sc.fw % 4],
      n = 24;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + Math.random() * 0.25,
        sp = (small ? 20 : 26) + Math.random() * 34;
      sc.parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.85 - 8, life: 0.9 + Math.random() * 0.55, c: col });
    }
    sc.flashes.push({ x: x, y: y, c: col, life: 0.5 });
    const b = [523.25, 587.33, 659.25, 783.99, 880][sc.fw % 5];
    NG.audio.noise(0.22, small ? 0.03 : 0.05, 0, 420, 0.6);
    NG.audio.tone(b, 0.16, 'triangle', 0.05, 0.02);
    NG.audio.tone(b * 1.26, 0.16, 'triangle', 0.05, 0.1);
    NG.audio.tone(b * 1.5, 0.3, 'triangle', 0.05, 0.18);
    sc.fw++;
  }
  function nextBeat(sc) {
    sc.beat++;
    sc.beatAt = sc.t;
    const n = sc.puppets && sc.puppets[sc.beat];
    if (!n) {
      sc.speaker = null;
      hideBubble(sc);
      sc.cardAt = sc.t + 0.45;
      return;
    }
    sc.speaker = n;
    showBubble(sc, n, n.name, n.def.color, n.line);
    for (let i = 0; i < 6; i++) NG.audio.tone(n.pitch * (0.94 + Math.random() * 0.12), 0.04, 'square', 0.03, i * 0.07);
  }
  function toCard(sc) {
    if (sc.phase === 'card' || sc.phase === 'out') return;
    sc.phase = 'card';
    sc.speaker = null;
    hideBubble(sc);
    unmute();
    signsRestore();
    sc.waveDone = true;
    data.festivalSeen = true;
    data.pendingScene = 0;
    NG.flags.set('festivalSeen', true);
    const got = giveTrophy(true);
    closeScenePanel(sc);
    sfx('fanfare');
    sc.cardT = performance.now();
    UI.openPanel({
      id: 'festival',
      title: '반짝 축제',
      icon: '🎆',
      render(body) {
        const box = U.el(
          'div',
          'pj-fest',
          '<div class="pj-fest-ico">🏆</div><h3>반짝골의 불이 전부 켜졌습니다!</h3><p>가로등도, 부두도, 포차도, 분수도 다시 반짝여요.<br>전부 ' +
            U.esc(NG.state.name || '새내기') +
            ' 덕분이에요.</p><div class="pj-rew"><span>🏆 반짝골 트로피</span><span>⚡ 스파크 ' +
            PROJECTS[4].bonus +
            '</span></div>' +
            (got ? '' : '<div class="note">가방이 가득 차서 트로피는 단말기에 맡겨 뒀어요. 자리를 비우고 받아 가요.</div>')
        );
        const b = UI.button('고마워, 모두!', 'big', function () {
          if (performance.now() - sc.cardT < 1100) return; // 말풍선을 넘기던 연타로 바로 닫히지 않게
          UI.closePanel();
        });
        box.appendChild(b);
        body.appendChild(box);
      },
      onClose() {
        endFestival(sc);
      }
    });
    NG.save.write();
  }
  function endFestival(sc) {
    if (scene !== sc || sc.phase === 'out') return;
    sc.phase = 'out';
    NG.player.lock = Math.max(NG.player.lock || 0, 0.4);
    const mid = function () {
        festTeardown(sc);
        nightK = 0;
        camLock = null;
        scene = null;
        NG.hud.show(true);
        R.snap();
      },
      done = function () {
        UI.toast(PROJECTS[4].toast, { icon: '🎆', ms: 6000 });
        NG.save.write();
      };
    if (!Z.fadeDo(mid, done, 0.45)) {
      mid();
      done();
    }
  }
  SCENES[5] = {
    caption: '🎆 반짝 축제',
    start(sc) {
      sc.phase = 'pre';
      sc.hold = true;
      NG.player.lock = Math.max(NG.player.lock || 0, 1);
      const go = function () {
        if (scene === sc) festSetup(sc);
      };
      if (!Z.fadeDo(go, null, 0.45)) go();
    },
    focus(sc, t) {
      if (sc.phase === 'pre') return null;
      const k = ramp(t, FEST.up0, FEST.up1) - ramp(t, FEST.down0, FEST.down1);
      return [PLAZA[0], U.lerp(PLAZA[1], SKY[1], k)];
    },
    advance(sc) {
      if (sc.phase === 'run' && sc.beat >= 0 && sc.puppets && sc.beat < sc.puppets.length && sc.t - sc.beatAt > 0.35) nextBeat(sc);
    },
    tick(sc, dt) {
      const t = sc.t;
      if (!sc.jet && t >= FEST.jets) {
        sc.jet = true;
        unmute('fountain');
        sfx('spark');
        NG.audio.tone(392, 0.7, 'sine', 0.05, 0, 1568);
      }
      if (!sc.waveDone && t >= FEST.wave) {
        const wx = ((t - FEST.wave) / 0.05) * T;
        let left = 0;
        sc.z.signs.forEach(function (s, i) {
          if (!s._pj) return;
          if (s.x <= wx) {
            signOn(s);
            NG.audio.tone(660 + i * 55, 0.07, 'square', 0.03);
          } else left++;
        });
        sc.waveX = wx;
        if (!left && wx > sc.z.w * T) sc.waveDone = true;
      }
      if (sc.phase === 'run') {
        while (sc.fw < 10 && t >= FEST.fw + sc.fw * 0.5) burst(sc);
        if (sc.fw >= 10) {
          sc.extra -= dt;
          if (sc.extra <= 0) {
            sc.extra = 1.5;
            if (t > FEST.fw + 5.6) burst(sc, true);
          }
        }
        if (sc.beat < 0 && t >= FEST.talk) nextBeat(sc);
        else if (sc.beat >= 0 && !sc.cardAt && t - sc.beatAt >= FEST.beat) nextBeat(sc);
        if (sc.cardAt && t >= sc.cardAt) toCard(sc);
      } else if (sc.phase === 'card') {
        sc.extra -= dt;
        if (sc.extra <= 0) {
          sc.extra = 1.1;
          burst(sc, true);
        }
      }
      for (let i = sc.parts.length - 1; i >= 0; i--) {
        const q = sc.parts[i];
        q.life -= dt;
        if (q.life <= 0) {
          sc.parts.splice(i, 1);
          continue;
        }
        q.vx *= 1 - 1.5 * dt;
        q.vy = q.vy * (1 - 1.5 * dt) + 36 * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
      }
      for (let i = sc.flashes.length - 1; i >= 0; i--) {
        sc.flashes[i].life -= dt;
        if (sc.flashes[i].life <= 0) sc.flashes.splice(i, 1);
      }
    },
    draw(ctx, sc, view) {
      if (sc.phase === 'pre') return;
      const t = sc.t,
        wx = sc.waveDone ? 1e9 : sc.waveX == null ? -1 : sc.waveX;
      // 축제 꼬마전구 줄 (외벽 아래)
      if (view.y < 40) {
        px(ctx, '#23233a', view.x, 29, view.w, 1);
        sc.bulbs.forEach(function (b, i) {
          if (b.x < view.x - 4 || b.x > view.x + view.w + 4) return;
          const on = b.x <= wx,
            tw = on && Math.floor(t * 3 + i * 0.7) % 5 !== 0;
          px(ctx, '#23233a', b.x, b.y - 1, 1, 1);
          px(ctx, tw ? G.col(b.c) : on ? G.mix(G.col(b.c), '#1c1a33', 0.4) : '#3a3856', b.x - 1, b.y, 3, 3);
          if (tw) px(ctx, '#ffffff', b.x - 1, b.y, 1, 1);
          if (on && i % 3 === 0) R.addLight(b.x, b.y + 1, b.c, 12, 0.55);
        });
      }
      const jk = ramp(t, FEST.jets, FEST.jets + 0.7);
      if (jk > 0) drawJets(ctx, jk, NG.env.t);
      sc.flashes.forEach(function (f) {
        R.addLight(f.x, f.y, f.c, 76, Math.min(1, f.life * 2.2));
      });
    },
    over(ctx, sc, view) {
      sc.parts.forEach(function (q) {
        if (q.life < 0.35 && Math.random() < 0.3) return;
        ctx.globalAlpha = U.clamp(q.life / 0.45, 0, 1);
        const big = q.life > 0.45;
        px(ctx, G.col(q.c), q.x, q.y, big ? 2 : 1, big ? 2 : 1);
        if (q.life > 1.05) px(ctx, '#ffffff', q.x, q.y, 1, 1);
      });
      ctx.globalAlpha = 1;
      if (sc.phase !== 'pre' && sc.t < 1.0) {
        ctx.fillStyle = 'rgba(5,6,13,' + (1 - sc.t / 1.0).toFixed(3) + ')';
        ctx.fillRect(view.x - 2, view.y - 2, view.w + 4, view.h + 4);
      }
    }
  };

  // 분수 물줄기 (축제 + 매일 밤 8시 쇼). k = 세기 0..1
  function drawJets(ctx, k, t) {
    const fx = 23 * T,
      fy = 16 * T,
      cx = fx + 16,
      base = fy + 3;
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 7; i++) {
      const ph = (t * 1.6 + i * 0.143) % 1,
        h = Math.round((36 - Math.abs(i - 3) * 8) * k * (0.78 + 0.22 * Math.sin(ph * Math.PI * 2))),
        hx = cx + (i - 3) * 4;
      if (h <= 0) continue;
      px(ctx, i % 2 ? P.pink : P.cyan, hx, base - h, 1, h);
      px(ctx, '#ffffff', hx, base - h, 1, 1);
    }
    for (let i = 0; i < 20; i++) {
      const ph = (t * 0.9 + i * 0.05) % 1,
        a = i * 2.4,
        x = cx + Math.sin(a) * (2 + ph * 15),
        y = base - 4 - ph * (1 - ph) * 4 * 42 * k;
      ctx.globalAlpha = (1 - ph) * 0.9;
      px(ctx, i % 4 === 0 ? '#ffffff' : '#8ff0ff', x, y, 1, i % 3 ? 1 : 2);
    }
    ctx.globalAlpha = 1;
    R.addLight(cx, fy - 14, 'cyan', 34 + 30 * k, 0.6 * k);
    R.addLight(cx, fy - 30, 'pink', 26, 0.35 * k);
  }
  // 밤 8시부터 게임 시간 10분(= 5초) 동안
  function showPower() {
    const s = NG.state;
    if (!s || !data.festivalSeen || !NG.flags.has('fountain')) return 0;
    const p = (s.time - 1200) / 10;
    return p >= 0 && p < 1 ? Math.min(1, p * 6, (1 - p) * 6) : 0;
  }

  // ================================================================== 피처 등록
  NG.features.register({
    id: 'projects',
    reset() {
      if (scene) {
        const sc = scene;
        scene = null;
        sc.closing = true;
      }
      $('panel-layer').classList.remove('pj-scene-layer');
      data = fresh();
      muted = {};
      nightK = 0;
      camLock = null;
      confirmLv = 0;
      showOn = false;
    },
    load(saved) {
      const d = fresh();
      if (saved && typeof saved === 'object') {
        if (Array.isArray(saved.donated)) for (let i = 0; i < 5; i++) d.donated[i] = Math.max(0, Math.floor(+saved.donated[i] || 0));
        d.done = U.clamp(saved.done | 0, 0, PROJECTS.length);
        d.pendingScene = U.clamp(saved.pendingScene | 0, 0, d.done);
        d.festivalSeen = !!saved.festivalSeen;
        d.trophy = !!saved.trophy;
        d.hello = !!saved.hello;
        d.peek = saved.peek | 0;
      }
      for (let i = 0; i < d.done; i++) d.donated[i] = Math.max(d.donated[i], PROJECTS[i].cost);
      if (d.festivalSeen && d.pendingScene === 5) d.pendingScene = 0;
      data = d;
      ensureFlags();
    },
    save() {
      // 장면 때문에 잠깐 꺼 둔 플래그가 꺼진 채로 저장되지 않도록, 저장하는 동안만 되돌려 둠
      const ks = Object.keys(muted);
      if (ks.length && NG.state) {
        const f = NG.state.flags;
        ks.forEach(function (k) {
          f[k] = true;
        });
        Promise.resolve().then(function () {
          ks.forEach(function (k) {
            if (muted[k] && NG.state && NG.state.flags === f) f[k] = false;
          });
        });
      }
      return data;
    },
    newDay(day) {
      const p = current();
      if (p && funded(p)) complete(p);
      if (day >= 2) {
        NG.flags.set('lm_terminal', true);
        if (!data.hello) {
          data.hello = true;
          UI.toast('광장 단말기가 켜졌어요. 골목 프로젝트에 루멘을 보태 봐요!', { icon: '💡', ms: 5200 });
        }
      }
    },
    update() {
      if (data.pendingScene && !scene && inDistrict() && !NG.fishing.active && !NG.player.anim) startScene(data.pendingScene);
      const on = showPower() > 0 && inDistrict() && !scene;
      if (on && !showOn) {
        UI.toast('밤 8시! 분수 쇼가 시작됐어요.', { icon: '⛲', ms: 3200 });
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
          NG.audio.tone(f, 0.28, 'triangle', 0.045, i * 0.13);
        });
      }
      showOn = on;
    },
    drawWorld(ctx, view) {
      if (scene) {
        try {
          sceneFrame(ctx, view);
        } catch (e) {
          console.error('[projects] 장면 오류', e);
          killScene();
        }
        return;
      }
      if (!inDistrict()) return;
      if (data.pendingScene === 3) drawSinking(ctx, 42 * T, 28 * T, 0, NG.env.t);
      const k = showPower();
      if (k > 0) drawJets(ctx, k, NG.env.t);
    },
    drawOverlay(ctx, view) {
      if (scene) {
        if (scene.def.over) {
          try {
            scene.def.over(ctx, scene, view);
          } catch (e) {
            console.error('[projects] 장면 오류', e);
            killScene();
          }
        }
        return;
      }
      // 기부할 수 있을 때 단말기 위에 뜨는 작은 전구 말풍선
      if (!inDistrict() || UI.isBlocking() || !unlocked() || data.peek === NG.state.day) return;
      const p = current();
      if (!p || funded(p) || NG.state.lumen < 100) return;
      const m = NG.landmarks && NG.landmarks.terminal;
      if (!m) return;
      const x = m.tx * T + 8,
        y = Math.round(m.ty * T - 13 + Math.sin(NG.env.t * 4) * 1.2);
      px(ctx, '#0b0d1a', x - 5, y - 11, 11, 11);
      px(ctx, '#ffffff', x - 4, y - 12, 9, 13);
      px(ctx, '#ffffff', x - 5, y - 11, 11, 10);
      px(ctx, '#ffffff', x - 1, y + 1, 3, 1);
      px(ctx, '#ffffff', x, y + 2, 1, 1);
      px(ctx, '#ffb347', x - 2, y - 10, 5, 5);
      px(ctx, '#ffe56b', x - 1, y - 10, 3, 4);
      px(ctx, '#fff7d0', x - 1, y - 9, 1, 2);
      px(ctx, '#5a5f78', x - 1, y - 5, 3, 2);
      px(ctx, '#8a8fa8', x - 1, y - 4, 3, 1);
    },
    onAction(t) {
      if (scene) return true;
      if (t.type === 'landmark' && t.id === 'terminal') {
        if (!unlocked()) {
          UI.say(null, '단말기가 부팅 중이야… 내일 아침엔 켜질 것 같아.');
          return true;
        }
        openTerminal('proj');
        return true;
      }
      if (t.type === 'obj' && t.kind === 'lotsign') {
        openTerminal('lot', true);
        return true;
      }
      return false;
    }
  });

  NG.events.on('zone:enter', function (e) {
    if (scene) return;
    unmute();
    signsRestore();
    if (e.id === 'district' && data.pendingScene) premute(data.pendingScene);
  });
  NG.events.on('game:start', function () {
    ensureFlags();
    if (inDistrict() && data.pendingScene) premute(data.pendingScene);
    if (unlocked() && !data.hello) {
      data.hello = true;
      setTimeout(function () {
        if (NG.game && NG.game.started && current()) UI.toast('광장 단말기가 켜졌어요. 골목 프로젝트에 루멘을 보태 봐요!', { icon: '💡', ms: 5200 });
      }, 3400);
    }
  });

  // 다른 피처·테스트용 창구
  NG.projects = {
    list: PROJECTS,
    get data() {
      return data;
    },
    get scene() {
      return scene;
    },
    current: current,
    donate: donate,
    open: openTerminal,
    skip: skipScene,
    advance: advance
  };
})();
