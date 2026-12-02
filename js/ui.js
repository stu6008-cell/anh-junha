// 반짝골 일기 — ui.js : DOM UI. 대화창(타자 효과·선택지), 토스트, 패널 틀, HUD, 가방·상점·도감·수첩·도움말·타이틀
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    el = U.el,
    esc = U.esc;
  const $ = id => document.getElementById(id);
  const UI = (NG.ui = {});
  const sfx = n => NG.audio && NG.audio.sfx(n);

  UI.CAT = {
    fish: '물고기',
    bug: '버그',
    part: '부품',
    fruit: '빛열매',
    crop: '작물',
    scrap: '고철',
    seed: '씨앗',
    decor: '장식',
    build: '건축 자재',
    food: '음식',
    misc: '잡동사니',
    quest: '맡은 물건',
    key: '특전',
    upgrade: '특별 상품'
  };
  // 터치 조작을 처음부터 보여 줄지: 손가락이 주 입력인 기기(휴대폰·태블릿)만. 터치 노트북은 실제로 화면을 만지면 그때 전환(main.js)
  UI.isTouch = (function () {
    const touchable = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
    if (!touchable) return false;
    try {
      return window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : true;
    } catch (e) {
      return true;
    }
  })();

  // ================================================================== 토스트 / 카드
  UI.toast = function (text, opts) {
    opts = opts || {};
    const box = $('toasts'),
      t = el(
        'div',
        'toast' + (opts.cls ? ' ' + opts.cls : ''),
        (opts.icon ? '<span class="ti">' + opts.icon + '</span>' : '') + '<span>' + esc(text) + '</span>'
      );
    box.appendChild(t);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () {
      t.classList.add('out');
      setTimeout(function () {
        if (t.parentNode) t.parentNode.removeChild(t);
      }, 320);
    }, opts.ms || 2300);
    return t;
  };
  UI.card = function (o) {
    // 획득 카드: { icon, title, sub, badge }
    const box = $('toasts'),
      t = el(
        'div',
        'toast card',
        '<span class="ci">' +
          (o.icon || '') +
          '</span><span class="cb"><b>' +
          esc(o.title || '') +
          '</b>' +
          (o.badge ? '<i class="badge">' + esc(o.badge) + '</i>' : '') +
          (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') +
          '</span>'
      );
    box.appendChild(t);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () {
      t.classList.add('out');
      setTimeout(function () {
        if (t.parentNode) t.parentNode.removeChild(t);
      }, 320);
    }, o.ms || 2600);
  };

  // ================================================================== 대화창
  const dlg = { queue: [], cur: null, shown: 0, typing: false, sel: 0, openedAt: 0, acc: 0, choicesAt: 0 };
  const CHOICE_GUARD = 320; // ms
  const PANEL_GUARD = 450; // ms
  const CLICK_GUARD = 300; // ms
  function speakerInfo(sp) {
    if (!sp) return { name: '', pitch: 440 };
    if (typeof sp === 'string') {
      const r = NG.data.residents[sp] || NG.data.keepers[sp];
      return r ? { name: r.name, pitch: r.pitch, color: r.color } : { name: sp, pitch: 440 };
    }
    return sp;
  }
  function dlgNext() {
    const e = dlg.queue.shift();
    NG.events.emit('dlg:speaker', { sp: e ? e.sp : null }); // 말하는 이가 바뀜 → 초상화 (js/art-chars.js)
    if (!e) {
      dlg.cur = null;
      $('dialogue').classList.add('hidden');
      return;
    }
    dlg.cur = e;
    dlg.shown = 0;
    dlg.typing = true;
    dlg.sel = 0;
    dlg.acc = 0;
    dlg.openedAt = performance.now();
    const box = $('dialogue');
    box.classList.remove('hidden');
    const nm = $('dlg-name');
    nm.textContent = e.sp.name || '';
    nm.style.display = e.sp.name ? '' : 'none';
    nm.style.setProperty('--nc', e.sp.color ? NG.gfx.col(e.sp.color) : '#ff4fa3');
    $('dlg-text').textContent = '';
    $('dlg-choices').innerHTML = '';
    $('dlg-next').style.visibility = 'hidden';
  }
  function dlgFinishTyping() {
    const e = dlg.cur;
    if (!e) return;
    dlg.typing = false;
    dlg.shown = e.text.length;
    $('dlg-text').textContent = e.text;
    if (e.choices) {
      const box = $('dlg-choices');
      box.innerHTML = '';
      dlg.choicesAt = performance.now();
      e.choices.forEach(function (c, i) {
        const b = el('button', 'choice' + (i === dlg.sel ? ' sel' : ''), esc(c.label) + (c.sub ? '<small>' + esc(c.sub) + '</small>' : ''));
        b.type = 'button';
        b.addEventListener('click', function (ev) {
          ev.stopPropagation();
          if (performance.now() - dlg.choicesAt < CHOICE_GUARD) return;
          dlg.sel = i;
          dlgPick();
        });
        box.appendChild(b);
      });
    } else $('dlg-next').style.visibility = 'visible';
  }
  function dlgPick() {
    const e = dlg.cur;
    if (!e || !e.choices) return;
    const c = e.choices[dlg.sel];
    sfx('ui');
    dlgNext();
    e.resolve(c ? c.value : null);
  }
  function dlgAdvance() {
    const e = dlg.cur;
    if (!e) return;
    if (performance.now() - dlg.openedAt < 110) return;
    if (dlg.typing) {
      dlgFinishTyping();
      return;
    }
    if (e.choices) {
      // 대사를 빠르게 넘기다가 방금 뜬 선택지를 실수로 고르지 않도록 잠깐 기다림
      if (performance.now() - dlg.choicesAt >= CHOICE_GUARD) dlgPick();
      return;
    }
    sfx('ui');
    dlgNext();
    e.resolve();
  }
  UI.updateDialogue = function (dt) {
    // main 루프가 매 프레임 호출 (타자 효과)
    const e = dlg.cur;
    if (!e || !dlg.typing) return;
    dlg.acc += dt * 42;
    let n = Math.floor(dlg.acc);
    if (n <= 0) return;
    dlg.acc -= n;
    const before = dlg.shown;
    dlg.shown = Math.min(e.text.length, dlg.shown + n);
    $('dlg-text').textContent = e.text.slice(0, dlg.shown);
    if (Math.floor(before / 3) !== Math.floor(dlg.shown / 3) && e.text[dlg.shown - 1] !== ' ') NG.audio && NG.audio.blip(e.sp.pitch);
    if (dlg.shown >= e.text.length) dlgFinishTyping();
  };
  // say('bori', '안녕이다멍!') / say({name:'안내'}, ['첫 줄', '둘째 줄']) → 다 넘기면 끝나는 Promise
  UI.say = function (speaker, lines) {
    const sp = speakerInfo(speaker),
      arr = Array.isArray(lines) ? lines : [lines];
    return new Promise(function (resolve) {
      arr.forEach(function (text, i) {
        dlg.queue.push({ sp: sp, text: String(text), resolve: i === arr.length - 1 ? resolve : function () {} });
      });
      if (!dlg.cur) dlgNext();
    });
  };
  // choice('bori', '도와줄래멍?', [{label:'좋아', value:true}, {label:'다음에', value:false}]) → Promise<value>
  UI.choice = function (speaker, text, options, opts) {
    const sp = speakerInfo(speaker);
    return new Promise(function (resolve) {
      dlg.queue.push({ sp: sp, text: String(text), choices: options, cancel: opts && opts.cancel, resolve: resolve });
      if (!dlg.cur) dlgNext();
    });
  };
  UI.confirm = (text, yes, no) =>
    UI.choice(
      null,
      text,
      [
        { label: yes || '네', value: true },
        { label: no || '아니요', value: false }
      ],
      { cancel: 1 }
    );
  UI.dialogueOpen = () => !!dlg.cur;
  // 열려 있는 대화를 모두 닫음 (선택지는 취소값 또는 마지막 항목으로 응답). 구역 이동 전·자동 테스트용
  UI.closeDialogue = function () {
    let guard = 0;
    while (dlg.cur && guard++ < 200) {
      const e = dlg.cur;
      dlgNext();
      if (e.choices) {
        const c = e.choices[e.cancel != null ? e.cancel : e.choices.length - 1];
        e.resolve(c ? c.value : null);
      } else e.resolve();
    }
  };
  $('dialogue').addEventListener('click', function () {
    dlgAdvance();
  });

  // ================================================================== 패널 틀
  let panel = null;
  // openPanel({ id, title, icon, tabs:[{id,label,render(body, api)}] 또는 render(body, api), tab, onClose, cls }) → api
  UI.openPanel = function (def) {
    if (panel) UI.closePanel(true);
    const layer = $('panel-layer');
    layer.innerHTML = '';
    layer.classList.remove('hidden');
    const root = el('div', 'panel' + (def.cls ? ' ' + def.cls : ''));
    const head = el(
      'div',
      'p-head',
      '<span class="p-title">' + (def.icon ? def.icon + ' ' : '') + esc(def.title || '') + '</span><span class="p-extra"></span>'
    );
    const x = el('button', 'p-close', '✕');
    x.type = 'button';
    x.setAttribute('aria-label', '닫기');
    x.addEventListener('click', function () {
      UI.closePanel();
    });
    head.appendChild(x);
    root.appendChild(head);
    const tabsEl = el('div', 'p-tabs'),
      body = el('div', 'p-body'),
      foot = el('div', 'p-foot');
    if (def.tabs && def.tabs.length) root.appendChild(tabsEl);
    root.appendChild(body);
    root.appendChild(foot);
    layer.appendChild(root);
    const api = {
      def: def,
      root: root,
      body: body,
      foot: foot,
      extra: head.querySelector('.p-extra'),
      tab: def.tab || (def.tabs && def.tabs[0] && def.tabs[0].id),
      nav: 0,
      close() {
        UI.closePanel();
      },
      setTab(id) {
        api.tab = id;
        api.nav = 0;
        api.refresh();
      },
      refresh(keepScroll) {
        const sc = body.scrollTop;
        if (def.tabs && def.tabs.length) {
          tabsEl.innerHTML = '';
          def.tabs.forEach(function (t) {
            const b = el('button', 'tab' + (t.id === api.tab ? ' on' : ''), esc(t.label));
            b.type = 'button';
            b.addEventListener('click', function () {
              sfx('ui');
              api.setTab(t.id);
            });
            tabsEl.appendChild(b);
          });
          const cur = def.tabs.filter(t => t.id === api.tab)[0] || def.tabs[0];
          body.innerHTML = '';
          foot.innerHTML = '';
          try {
            cur.render(body, api);
          } catch (e) {
            console.error('[NG.ui] 패널 그리기', e);
          }
        } else {
          body.innerHTML = '';
          foot.innerHTML = '';
          try {
            def.render(body, api);
          } catch (e) {
            console.error('[NG.ui] 패널 그리기', e);
          }
        }
        if (keepScroll !== false) body.scrollTop = sc;
        const navs = root.querySelectorAll('.nav:not(:disabled)');
        if (navs.length) {
          let i = -1;
          navs.forEach(function (n, k) {
            if (n.classList.contains('sel') && i < 0) i = k;
          });
          api.nav = i >= 0 ? i : Math.min(api.nav, navs.length - 1);
          markNav(navs, api.nav);
        }
      }
    };
    panel = api;
    api.openedAt = performance.now();
    api.refresh(false);
    sfx('open');
    NG.events.emit('panel:open', { id: def.id });
    return api;
  };
  function markNav(navs, i) {
    navs.forEach(function (n, k) {
      n.classList.toggle('kfocus', k === i);
    });
  }
  UI.closePanel = function (silent) {
    if (!panel) return;
    const p = panel;
    panel = null;
    $('panel-layer').classList.add('hidden');
    $('panel-layer').innerHTML = '';
    if (!silent) sfx('close');
    if (p.def.onClose) {
      try {
        p.def.onClose();
      } catch (e) {
        console.error(e);
      }
    }
    NG.events.emit('panel:close', { id: p.def.id });
  };
  UI.panelOpen = () => !!panel;
  UI.panelId = () => (panel ? panel.def.id : null);
  UI.refreshPanel = function () {
    if (panel) panel.refresh();
  };
  // 터치 행동 버튼(pointerdown)으로 연 패널에 같은 탭의 click 이 뒤따라 들어와
  // 바깥을 눌러 닫히거나 버튼이 눌리는 것을 막는다 (연 직후의 클릭은 버림)
  $('panel-layer').addEventListener(
    'click',
    function (e) {
      if (panel && performance.now() - (panel.openedAt || 0) < CLICK_GUARD) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true
  );
  $('panel-layer').addEventListener('click', function (e) {
    if (e.target === $('panel-layer')) UI.closePanel();
  });
  UI.button = function (label, cls, onClick) {
    const b = el('button', 'btn nav ' + (cls || ''), label);
    b.type = 'button';
    b.addEventListener('click', function (e) {
      onClick(e);
    });
    return b;
  };

  function panelNavKey(code) {
    if (!panel) return false;
    const navs = Array.prototype.slice.call(panel.root.querySelectorAll('.nav:not(:disabled)'));
    if (code === 'Escape') {
      UI.closePanel();
      return true;
    }
    if ((code === 'BracketLeft' || code === 'BracketRight' || code === 'Tab') && panel.def.tabs && panel.def.tabs.length > 1) {
      const ids = panel.def.tabs.map(t => t.id),
        i = ids.indexOf(panel.tab);
      sfx('ui');
      panel.setTab(ids[(i + (code === 'BracketLeft' ? ids.length - 1 : 1)) % ids.length]);
      return true;
    }
    if (!navs.length) return true;
    const cur = navs[U.clamp(panel.nav, 0, navs.length - 1)];
    if (code === 'Enter' || code === 'Space' || code === 'KeyE') {
      // 대화를 넘기던 연타가 방금 열린 패널의 첫 버튼(사기 등)을 누르지 않도록 잠깐 막는다
      if (performance.now() - (panel.openedAt || 0) < PANEL_GUARD) return true;
      cur.click();
      return true;
    }
    const dir = {
      ArrowLeft: [-1, 0],
      KeyA: [-1, 0],
      ArrowRight: [1, 0],
      KeyD: [1, 0],
      ArrowUp: [0, -1],
      KeyW: [0, -1],
      ArrowDown: [0, 1],
      KeyS: [0, 1]
    }[code];
    if (!dir) return true;
    const r = cur.getBoundingClientRect(),
      cx = r.left + r.width / 2,
      cy = r.top + r.height / 2;
    let best = -1,
      bd = 1e9;
    navs.forEach(function (n, k) {
      if (n === cur) return;
      const q = n.getBoundingClientRect(),
        dx = q.left + q.width / 2 - cx,
        dy = q.top + q.height / 2 - cy;
      const along = dx * dir[0] + dy * dir[1],
        across = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);
      if (along < 4) return;
      const d = along + across * 2.5;
      if (d < bd) {
        bd = d;
        best = k;
      }
    });
    if (best >= 0) {
      panel.nav = best;
      markNav(navs, best);
      navs[best].scrollIntoView({ block: 'nearest' });
    }
    return true;
  }

  // 키 입력 (main.js 가 먼저 여기로 보냄). true = UI가 처리함
  UI.handleKey = function (code) {
    if (dlg.cur) {
      const e = dlg.cur;
      if (code === 'Space' || code === 'Enter' || code === 'KeyE') {
        dlgAdvance();
        return true;
      }
      if (e.choices && !dlg.typing) {
        if (code === 'ArrowUp' || code === 'KeyW' || code === 'ArrowLeft' || code === 'KeyA')
          dlg.sel = (dlg.sel + e.choices.length - 1) % e.choices.length;
        else if (code === 'ArrowDown' || code === 'KeyS' || code === 'ArrowRight' || code === 'KeyD') dlg.sel = (dlg.sel + 1) % e.choices.length;
        else if (code === 'Escape' && e.cancel != null) {
          dlg.sel = e.cancel;
          dlgPick();
          return true;
        }
        const bs = $('dlg-choices').children;
        for (let i = 0; i < bs.length; i++) bs[i].classList.toggle('sel', i === dlg.sel);
      } else if (code === 'Escape') dlgAdvance();
      return true;
    }
    if (panel) {
      const own = { KeyI: 'bag', KeyC: 'dex', KeyQ: 'notebook', KeyH: 'help' }[code];
      if (own && panel.def.id === own) {
        UI.closePanel();
        return true;
      }
      return panelNavKey(code);
    }
    return false;
  };
  UI.isBlocking = () => !!dlg.cur || !!panel || UI.titleOpen;

  // 가방에서 고르기 → Promise<아이템 id | null>
  UI.pickItem = function (o) {
    return new Promise(function (resolve) {
      let done = false;
      UI.openPanel({
        id: 'pick',
        title: o.title || '무엇을 고를까요?',
        icon: o.icon || '🎒',
        onClose() {
          if (!done) {
            done = true;
            resolve(null);
          }
        },
        render(body, api) {
          const list = NG.inv.list(o.filter);
          if (!list.length) {
            body.appendChild(el('p', 'empty', esc(o.empty || '고를 수 있는 물건이 없어요.')));
            return;
          }
          if (o.note) body.appendChild(el('p', 'note', esc(o.note)));
          const grid = el('div', 'grid');
          list.forEach(function (s) {
            const it = NG.item(s.id),
              b = el(
                'button',
                'slot nav',
                '<span class="ico">' +
                  it.icon +
                  '</span><span class="cnt">' +
                  (s.n > 1 ? s.n : '') +
                  '</span><span class="nm">' +
                  esc(it.name) +
                  '</span>'
              );
            b.type = 'button';
            b.addEventListener('click', function () {
              done = true;
              UI.closePanel(true);
              resolve(s.id);
            });
            grid.appendChild(b);
          });
          body.appendChild(grid);
        }
      });
    });
  };

  // ================================================================== HUD
  const HUD = (NG.hud = { buttons: [], trackers: {} });
  // addButton({ id, icon, label, key:'KeyI'(선택), order, onClick, show() })
  HUD.addButton = function (def) {
    HUD.buttons = HUD.buttons.filter(b => b.id !== def.id);
    HUD.buttons.push(def);
    HUD.buttons.sort((a, b) => (a.order || 50) - (b.order || 50));
    HUD.renderButtons();
    return def;
  };
  HUD.removeButton = function (id) {
    HUD.buttons = HUD.buttons.filter(b => b.id !== id);
    HUD.renderButtons();
  };
  HUD.renderButtons = function () {
    const box = $('hud-buttons');
    if (!box) return;
    box.innerHTML = '';
    HUD.buttons.forEach(function (d) {
      if (d.show && !d.show()) return;
      const b = el(
        'button',
        'hbtn' + (d.active && d.active() ? ' on' : ''),
        '<span>' + (typeof d.icon === 'function' ? d.icon() : d.icon) + '</span>'
      );
      b.type = 'button';
      b.title = d.label + (d.key ? ' (' + d.key.replace('Key', '') + ')' : '');
      b.setAttribute('aria-label', d.label);
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        NG.audio && NG.audio.unlock();
        if (UI.dialogueOpen()) return;
        d.onClick();
        HUD.renderButtons();
      });
      box.appendChild(b);
    });
  };
  HUD.keyFor = function (code) {
    for (let i = 0; i < HUD.buttons.length; i++)
      if (HUD.buttons[i].key === code && (!HUD.buttons[i].show || HUD.buttons[i].show())) return HUD.buttons[i];
    return null;
  };
  // setTracker('guide', { icon:'🧭', text:'이웃 3명에게 인사하기 (1/3)', onClick }) / setTracker('guide', null)
  HUD.setTracker = function (id, def) {
    if (def) HUD.trackers[id] = def;
    else delete HUD.trackers[id];
    const box = $('hud-trackers');
    box.innerHTML = '';
    Object.keys(HUD.trackers).forEach(function (k) {
      const d = HUD.trackers[k],
        c = el('button', 'chip tracker', (d.icon ? d.icon + ' ' : '') + esc(d.text));
      c.type = 'button';
      if (d.onClick)
        c.addEventListener('click', function () {
          if (!UI.isBlocking()) d.onClick();
        });
      box.appendChild(c);
    });
  };
  let lastClock = '',
    lastHint = null;
  HUD.refresh = function () {
    const s = NG.state;
    if (!s) return;
    const zone = NG.zones.cur;
    const wx = s.rain ? '☔' : NG.time.isNight() ? '🌙' : '⛅';
    const txt = s.day + '일차 ' + NG.time.str() + ' ' + wx;
    if (txt !== lastClock) {
      lastClock = txt;
      $('hud-clock').textContent = txt;
    }
    $('hud-lumen').textContent = U.lum(s.lumen);
    $('hud-spark').textContent = '⚡ ' + U.fmt(s.spark);
    const zn = $('hud-zone');
    if (zone && zone.id !== 'district' && zone.def.name) {
      zn.textContent = '📍 ' + zone.def.name;
      zn.classList.remove('hidden');
    } else zn.classList.add('hidden');
    let bh = '';
    if (NG.buff.on('speed')) bh += '<span class="chip sub">🍜 발걸음↑</span>';
    if (NG.buff.on('focus')) bh += '<span class="chip sub">🧋 집중↑</span>';
    if ($('hud-buffs').innerHTML !== bh) $('hud-buffs').innerHTML = bh;
  };
  HUD.setHint = function (label, icon, quiet) {
    // quiet = 화면 아래 안내 칩은 숨기고 행동 버튼 글자만 바꿈
    const key = (label || '') + '|' + (icon || '') + (quiet ? '|q' : '');
    if (key === lastHint) return;
    lastHint = key;
    const h = $('hud-hint');
    if (label && !UI.isTouch && !quiet) {
      h.innerHTML = '<kbd>Space</kbd> ' + esc(label);
      h.classList.remove('hidden');
    } else h.classList.add('hidden');
    $('btn-act-icon').textContent = icon || '✋';
    $('btn-act-label').textContent = label || '';
  };
  HUD.show = function (on) {
    $('hud').classList.toggle('hidden', !on);
    $('touch').classList.toggle('hidden', !(on && UI.isTouch));
  };

  // ================================================================== 가방
  let bagSel = null;
  function renderBag(body, api) {
    const s = NG.state;
    api.extra.textContent = s.inv.length + ' / ' + s.bagSize + '칸';
    const grid = el('div', 'grid');
    if (bagSel && !NG.inv.has(bagSel)) bagSel = null;
    if (!bagSel && s.inv.length) bagSel = s.inv[0].id;
    for (let i = 0; i < s.bagSize; i++) {
      const slot = s.inv[i],
        b = el('button', 'slot' + (slot ? ' nav' : ' empty') + (slot && slot.id === bagSel ? ' sel' : ''));
      b.type = 'button';
      if (slot) {
        const it = NG.item(slot.id);
        b.innerHTML = '<span class="ico">' + it.icon + '</span><span class="cnt">' + (slot.n > 1 ? slot.n : '') + '</span>';
        b.title = it.name;
        b.addEventListener('click', function () {
          bagSel = slot.id;
          sfx('ui');
          api.refresh();
        });
      } else b.disabled = true;
      grid.appendChild(b);
    }
    body.appendChild(grid);
    const keys = Object.keys(s.keys);
    if (keys.length) {
      const kr = el('div', 'keyrow', '<span class="lbl">특전</span>');
      keys.forEach(function (k) {
        const it = NG.item(k),
          c = el('span', 'chip sub', it.icon + ' ' + esc(it.name));
        c.title = it.desc || '';
        kr.appendChild(c);
      });
      body.appendChild(kr);
    }
    const det = el('div', 'detail');
    if (!bagSel) {
      det.innerHTML = '<p class="empty">가방이 비어 있어요. 골목을 돌아다니며 이것저것 모아 보세요!</p>';
      body.appendChild(det);
      return;
    }
    const it = NG.item(bagSel),
      n = NG.inv.count(bagSel),
      price = NG.economy.priceOf(bagSel, 'sell');
    det.innerHTML =
      '<div class="d-ico">' +
      it.icon +
      '</div><div class="d-txt"><b>' +
      esc(it.name) +
      '</b> <i class="tag">' +
      (UI.CAT[it.cat] || '') +
      '</i> <span class="dim">×' +
      n +
      '</span><p>' +
      esc(it.desc || '') +
      '</p>' +
      (price > 0 && !it.nosell ? '<small>상점에 팔면 ' + U.lum(price) + '</small>' : '') +
      '</div>';
    body.appendChild(det);
    const row = el('div', 'row');
    if (it.place) {
      const canHere = NG.build.canUseHere(it);
      const b = UI.button('🔨 놓기', canHere ? '' : 'ghost', function () {
        if (!NG.build.canUseHere(it)) {
          UI.toast(it.place.lot ? '건축 자재는 내 옥상에서만 쓸 수 있어요.' : '여기에는 놓을 수 없어요.', { icon: '🏠' });
          sfx('error');
          return;
        }
        UI.closePanel(true);
        NG.build.enter(it.id);
      });
      row.appendChild(b);
    }
    if (it.food)
      row.appendChild(
        UI.button('😋 먹기', '', function () {
          NG.act.eat(it.id);
          api.refresh();
        })
      );
    if (it.seed) row.appendChild(el('span', 'note', '🌱 화분칸 앞에서 행동 키를 누르면 심을 수 있어요.'));
    if (it.cat !== 'quest')
      row.appendChild(
        UI.button('버리기', 'ghost small', function () {
          UI.closePanel(true);
          UI.confirm(it.name + ' ' + n + '개를 전부 버릴까요?', '버린다', '그만둔다').then(function (ok) {
            if (ok) {
              NG.inv.remove(it.id, n);
              UI.toast(U.josa(it.name, '을', '를') + ' 버렸어요.', { icon: '🗑️' });
            }
            openBag();
          });
        })
      );
    body.appendChild(row);
  }
  function openBag() {
    UI.openPanel({ id: 'bag', title: '가방', icon: '🎒', render: renderBag });
  }
  UI.openBag = openBag;

  // ================================================================== 상점
  const SHOP = (NG.shop = { defs: {}, extra: {}, notices: [] });
  // register('id', { name, icon, keeper, sells:true, stock(day) → [{id, price?, cur?, section?}] })
  SHOP.register = function (id, def) {
    def.id = id;
    SHOP.defs[id] = def;
    return def;
  };
  SHOP.addStock = function (id, fn) {
    (SHOP.extra[id] = SHOP.extra[id] || []).push(fn);
  }; // fn(day) → [{id, price?, cur?, section?}]
  SHOP.addNotice = function (fn) {
    SHOP.notices.push(fn);
  }; // fn(shopId) → 문자열 | null
  SHOP.stockOf = function (id) {
    const def = SHOP.defs[id],
      day = NG.state.day;
    let list = def.stock ? def.stock(day) : [];
    (SHOP.extra[id] || []).forEach(function (fn) {
      try {
        list = list.concat(fn(day) || []);
      } catch (e) {
        console.error('[NG.shop] addStock', e);
      }
    });
    return list.filter(e => {
      const it = NG.items[e.id];
      return it && !(it.soldOut && it.soldOut());
    });
  };
  const LOOT = { fish: 1, bug: 1, part: 1, fruit: 1, crop: 1, scrap: 1, misc: 1 };
  SHOP.isLoot = it => !!LOOT[it.cat] || !!it.loot;
  function renderShopHead(api, def) {
    api.extra.innerHTML =
      '<span class="wal">' +
      U.lum(NG.state.lumen) +
      '</span>' +
      (NG.state.spark > 0 ? ' <span class="wal sp">⚡ ' + U.fmt(NG.state.spark) + '</span>' : '');
  }
  function shopNotices(body, def) {
    SHOP.notices.forEach(function (fn) {
      let t = null;
      try {
        t = fn(def.id);
      } catch (e) {
        console.error(e);
      }
      if (t) body.appendChild(el('div', 'notice', esc(t)));
    });
  }
  function renderBuy(def) {
    return function (body, api) {
      renderShopHead(api, def);
      shopNotices(body, def);
      const list = SHOP.stockOf(def.id);
      let sec = null;
      if (!list.length) body.appendChild(el('p', 'empty', '오늘은 진열된 물건이 없어요.'));
      list.forEach(function (e) {
        const it = NG.item(e.id),
          cur = e.cur || 'lumen',
          price = e.price != null ? e.price : NG.economy.priceOf(e.id, 'buy');
        if ((e.section || '') !== sec) {
          sec = e.section || '';
          if (sec) body.appendChild(el('div', 'sec', esc(sec)));
        }
        const row = el(
          'div',
          'item-row',
          '<span class="ico">' +
            it.icon +
            '</span><span class="it"><b>' +
            esc(it.name) +
            '</b><small>' +
            esc(it.desc || '') +
            '</small></span><span class="pr' +
            (NG.wallet.can(cur, price) ? '' : ' no') +
            '">' +
            (cur === 'spark' ? '⚡ ' + U.fmt(price) : U.lum(price)) +
            '</span>'
        );
        const buy = function (n) {
          if (!NG.wallet.can(cur, price * n)) {
            UI.toast(cur === 'spark' ? '스파크가 모자라요.' : '루멘이 모자라요.', { icon: '💸' });
            sfx('error');
            return;
          }
          if (!it.onBuy && !NG.inv.canAdd(e.id, n)) {
            UI.toast('가방이 가득 찼어요.', { icon: '🎒' });
            sfx('error');
            return;
          }
          if (NG.economy.buy(e.id, n, { price: price, cur: cur, shop: def.id })) {
            sfx('coin');
            UI.toast(it.name + (n > 1 ? ' ' + n + '개' : '') + ' 구매!', { icon: it.icon });
            api.refresh();
          }
        };
        const bx = el('span', 'acts');
        bx.appendChild(
          UI.button('사기', 'small', function () {
            buy(1);
          })
        );
        if (!it.onBuy && !it.key && (it.cat === 'seed' || it.cat === 'build'))
          bx.appendChild(
            UI.button('×5', 'small ghost', function () {
              buy(5);
            })
          );
        row.appendChild(bx);
        body.appendChild(row);
      });
    };
  }
  function renderSell(def) {
    return function (body, api) {
      renderShopHead(api, def);
      shopNotices(body, def);
      const stacks = NG.inv.list(it => !it.nosell && NG.economy.priceOf(it.id, 'sell') > 0);
      if (!stacks.length) {
        body.appendChild(el('p', 'empty', '팔 수 있는 물건이 없어요. 낚시나 버그 잡기로 가방을 채워 오세요!'));
        return;
      }
      let lootTotal = 0;
      stacks.forEach(function (s) {
        if (SHOP.isLoot(NG.item(s.id))) lootTotal += NG.economy.priceOf(s.id, 'sell') * s.n;
      });
      const top = el('div', 'row between');
      top.appendChild(el('span', 'note', '모은 것(물고기·버그·부품·열매·작물·고철)만 한꺼번에 팔 수 있어요.'));
      const all = UI.button('몽땅 팔기 +' + U.lum(lootTotal), lootTotal > 0 ? '' : 'ghost', function () {
        let total = 0;
        NG.inv
          .list(it => SHOP.isLoot(it) && !it.nosell)
          .map(s => [s.id, s.n])
          .forEach(function (p) {
            total += NG.economy.sell(p[0], p[1]);
          });
        if (total > 0) {
          sfx('coin');
          UI.toast('몽땅 팔아서 ' + U.lum(total) + ' 벌었어요!', { icon: '💰' });
          NG.events.emit('shop:sold', { shop: def.id, total: total });
        } else sfx('error');
        api.refresh();
      });
      if (lootTotal <= 0) all.disabled = true;
      top.appendChild(all);
      body.appendChild(top);
      stacks.forEach(function (s) {
        const it = NG.item(s.id),
          price = NG.economy.priceOf(s.id, 'sell'),
          base = NG.economy.basePrice(s.id, 'sell');
        const row = el(
          'div',
          'item-row',
          '<span class="ico">' +
            it.icon +
            '</span><span class="it"><b>' +
            esc(it.name) +
            ' <i class="dim">×' +
            s.n +
            '</i></b><small>' +
            (UI.CAT[it.cat] || '') +
            '</small></span><span class="pr' +
            (price > base ? ' up' : price < base ? ' down' : '') +
            '">' +
            U.lum(price) +
            (price > base ? ' ▲' : price < base ? ' ▼' : '') +
            '</span>'
        );
        const bx = el('span', 'acts');
        bx.appendChild(
          UI.button('1개', 'small', function () {
            const t = NG.economy.sell(s.id, 1);
            if (t) {
              sfx('coin');
              NG.events.emit('shop:sold', { shop: def.id, total: t });
            }
            api.refresh();
          })
        );
        if (s.n > 1)
          bx.appendChild(
            UI.button('전부', 'small ghost', function () {
              const t = NG.economy.sell(s.id, s.n);
              if (t) {
                sfx('coin');
                UI.toast('+' + U.lum(t), { icon: '💰' });
                NG.events.emit('shop:sold', { shop: def.id, total: t });
              }
              api.refresh();
            })
          );
        row.appendChild(bx);
        body.appendChild(row);
      });
    };
  }
  SHOP.open = function (id, tab) {
    const def = SHOP.defs[id];
    if (!def) return;
    const tabs = [{ id: 'buy', label: '사기', render: renderBuy(def) }];
    if (def.sells !== false) tabs.push({ id: 'sell', label: '팔기', render: renderSell(def) });
    NG.events.emit('shop:open', { shop: id });
    return UI.openPanel({ id: 'shop', title: def.name, icon: def.icon || '🛒', tabs: tabs, tab: tab || 'buy', onClose: def.onClose, cls: 'wide' });
  };

  // ================================================================== 도감
  let dexSel = null;
  function dexHint(it) {
    if (it.cat === 'fish')
      return [
        NG.data.locName[it.loc] || it.hint,
        it.when === 'day' ? '낮' : it.when === 'night' ? '밤' : '하루 종일',
        it.rain ? '비 오는 날' : null,
        NG.data.rarName[it.rar]
      ]
        .filter(Boolean)
        .join(' · ');
    if (it.cat === 'bug') {
      const an = {
        road: '네온로',
        park: '공원',
        plaza: '광장',
        station: '정류장',
        alley: '주택 골목',
        yard: '야적장',
        market: '시장 골목',
        bank: '운하 둑',
        lamp: '켜진 가로등 아래'
      };
      return [
        (it.area || [])
          .map(a => an[a] || a)
          .slice(0, 2)
          .join('·') + (it.area && it.area.length > 2 ? ' 등' : ''),
        it.when === 'day' ? '낮' : it.when === 'night' ? '밤' : '하루 종일',
        it.rain === true ? '비 오는 날' : it.rain === false ? '맑은 날' : null
      ]
        .filter(Boolean)
        .join(' · ');
    }
    if (it.cat === 'part') return '물가에 떠밀려 온다';
    if (it.cat === 'fruit') return '홀로나무를 흔들면 떨어진다';
    if (it.cat === 'crop') return '옥상 화분칸에서 키운다';
    if (it.cat === 'scrap') return it.rare ? '고철 더미를 쉬지 않고 여섯 번 두드리면…' : '고철 더미를 두드리면 나온다';
    return it.hint || '';
  }
  function renderDexTab(cat) {
    return function (body, api) {
      api.extra.textContent = '수집 ' + NG.dex.found() + ' / ' + NG.dex.total();
      const list = NG.dex.entries(cat.id);
      body.appendChild(
        el(
          'div',
          'sec',
          esc(cat.name) + ' ' + NG.dex.found(cat.id) + ' / ' + list.length + (NG.dex.found(cat.id) === list.length && list.length ? ' ✨ 완성!' : '')
        )
      );
      const grid = el('div', 'grid dex');
      if (!dexSel || list.every(it => it.id !== dexSel)) dexSel = list[0] ? list[0].id : null;
      list.forEach(function (it) {
        const have = NG.dex.has(it.id),
          b = el(
            'button',
            'slot nav' + (have ? '' : ' unknown') + (it.id === dexSel ? ' sel' : ''),
            '<span class="ico">' + (have ? it.icon : '❔') + '</span><span class="nm">' + (have ? esc(it.name) : '???') + '</span>'
          );
        b.type = 'button';
        b.addEventListener('click', function () {
          dexSel = it.id;
          sfx('ui');
          api.refresh();
        });
        grid.appendChild(b);
      });
      body.appendChild(grid);
      const it = dexSel && NG.item(dexSel),
        det = el('div', 'detail');
      if (it) {
        const have = NG.dex.has(it.id);
        det.innerHTML =
          '<div class="d-ico">' +
          (have ? it.icon : '❔') +
          '</div><div class="d-txt"><b>' +
          (have ? esc(it.name) : '???') +
          '</b>' +
          (have ? ' <span class="dim">' + U.lum(it.sell) + ' · 지금까지 ' + NG.state.dex[it.id] + '개</span>' : '') +
          '<p>' +
          (have ? esc(it.desc || '') : '아직 만나지 못했어요.') +
          '</p><small>' +
          (have ? '' : '힌트: ') +
          esc(dexHint(it)) +
          '</small></div>';
      }
      body.appendChild(det);
    };
  }
  function openDex() {
    UI.openPanel({
      id: 'dex',
      title: '도감',
      icon: '📖',
      cls: 'wide',
      tabs: NG.dex.cats.map(c => ({ id: c.id, label: c.icon + ' ' + c.name, render: renderDexTab(c) }))
    });
  }
  UI.openDex = openDex;

  // ================================================================== 수첩 (이웃 / 부탁 + 피처 탭)
  const NB = (NG.notebook = { tabs: [] });
  NB.addTab = function (def) {
    NB.tabs = NB.tabs.filter(t => t.id !== def.id);
    NB.tabs.push(def);
    NB.tabs.sort((a, b) => (a.order || 50) - (b.order || 50));
  }; // { id, label, order, render(body, api) }
  NB.open = function (tab) {
    UI.openPanel({ id: 'notebook', title: '수첩', icon: '📒', cls: 'wide', tabs: NB.tabs, tab: tab });
  };
  NB.addTab({
    id: 'friends',
    label: '👋 이웃',
    order: 10,
    render(body) {
      const s = NG.state;
      NG.data.residentOrder.forEach(function (id) {
        const r = NG.data.residents[id],
          st = s.res[id] || {},
          met = !!st.met,
          h = NG.social.hearts(id);
        let hearts = '';
        for (let i = 0; i < 5; i++) hearts += i < h ? '♥' : '♡';
        const next = NG.data.heartAt[h],
          hrs = r.hours[0] + '시~' + (r.hours[1] === 24 ? '자정' : r.hours[1] + '시');
        const row = el(
          'div',
          'res-row' + (met ? '' : ' unknown'),
          '<span class="ico">' +
            (met ? resIcon(id) : '❔') +
            '</span><span class="it"><b>' +
            (met ? esc(r.name) : '???') +
            '</b> <span class="hearts">' +
            hearts +
            '</span>' +
            '<small>' +
            (met ? esc(r.title) + ' · 활동 ' + hrs : '아직 인사하지 못한 이웃') +
            '</small>' +
            (met
              ? '<small class="dim">' +
                (h >= 1 ? '💡 ' + esc(r.likeHint) : '💡 좀 더 친해지면 취향을 알 수 있어요.') +
                (next ? ' · 다음 하트까지 ' + Math.max(0, next - (st.pts || 0)) + '점' : ' · 단짝!') +
                '</small>'
              : '') +
            '</span>' +
            (met ? '<span class="stat">' + (st.talk === s.day ? '💬✔' : '💬—') + ' ' + (st.gift === s.day ? '🎁✔' : '🎁—') + '</span>' : '')
        );
        body.appendChild(row);
      });
      body.appendChild(el('p', 'note', '하루 첫 대화 +1 · 부탁 들어주기 +3 · 선물(하루 한 번) 좋아하는 것 +2, 그 외 +1'));
    }
  });
  function resIcon(id) {
    return { bori: '🐕', miyu: '🐈', halmae: '🐢', jijik: '🤖', nut: '🦝' }[id] || '🙂';
  }
  UI.resIcon = resIcon;
  NB.addTab({
    id: 'requests',
    label: '📋 부탁',
    order: 20,
    render(body) {
      const act = NG.state.reqs.active;
      if (!act.length) {
        body.appendChild(el('p', 'empty', '지금 맡은 부탁이 없어요. 머리 위에 ❗가 뜬 이웃에게 말을 걸어 보세요.'));
      }
      act.forEach(function (q) {
        const r = NG.data.residents[q.from],
          d = NG.social.describe(q);
        body.appendChild(
          el(
            'div',
            'res-row',
            '<span class="ico">' +
              resIcon(q.from) +
              '</span><span class="it"><b>' +
              esc(r.name) +
              '의 부탁</b><small>' +
              esc(d.text) +
              '</small><small class="dim">' +
              esc(d.progress) +
              '</small></span><span class="stat">' +
              U.lum(q.reward) +
              '<br>♥+3</span>'
          )
        );
      });
      body.appendChild(el('p', 'note', '부탁은 동시에 3개까지. 새 날이 밝으면 사라져요.'));
    }
  });

  // ================================================================== 도움말
  function openHelp() {
    UI.openPanel({
      id: 'help',
      title: '도움말',
      icon: '❓',
      cls: 'wide',
      tabs: [
        {
          id: 'ctl',
          label: '조작',
          render(body) {
            body.innerHTML =
              '<div class="help"><h4>키보드</h4><table>' +
              [
                ['WASD / 방향키', '이동'],
                ['Space / E', '행동 (대화·줍기·낚시·뜰채…)'],
                ['Shift + 이동', '살금살금 (버그에게 다가갈 때)'],
                ['I', '가방'],
                ['C', '도감'],
                ['Q', '수첩 (이웃·부탁)'],
                ['B', '짓기 모드 (Z / X 로 조각 바꾸기)'],
                ['H', '도움말'],
                ['M', '소리 켜기/끄기'],
                ['Esc', '닫기']
              ]
                .map(r => '<tr><td><kbd>' + r[0] + '</kbd></td><td>' + r[1] + '</td></tr>')
                .join('') +
              '</table><h4>휴대폰·태블릿</h4><p>왼쪽 아래 <b>조이스틱</b>으로 이동해요. 조이스틱을 <b>반만</b> 기울이면 살금살금 걷습니다. 오른쪽 아래 <b>행동 버튼</b>은 눈앞에 있는 것에 따라 알아서 바뀌어요. 위쪽 작은 버튼으로 가방·도감·수첩을 엽니다.</p></div>';
          }
        },
        {
          id: 'life',
          label: '골목 생활',
          render(body) {
            body.innerHTML =
              '<div class="help">' +
              [
                ['🌳 홀로나무', '공원의 홀로나무를 흔들면 빛열매가 2개씩 떨어져요. 하루가 지나면 다시 열립니다.'],
                [
                  '🎣 데이터 낚시',
                  '물을 보고 행동 키! 찌가 살짝 흔들리는 건 가짜 입질이에요. <b>❗</b>가 뜨고 찌가 쑥 들어갈 때 눌러야 합니다. 반짝이는 물결에 던지면 귀한 물고기가 나와요.'
                ],
                ['🦋 버그 잡기', '골목을 떠도는 작은 오류 생물이에요. 그냥 걸어가면 도망치니, 살금살금 다가가서 행동 키로 뜰채를 휘두르세요.'],
                ['⚙️ 떠밀려온 부품', '운하 남쪽 자갈 물가에 매일 부품이 떠밀려 와요. 비 온 다음 날엔 더 많습니다.'],
                ['🔧 고철 더미', '야적장의 고철 더미는 하루 한 번. 처음 치고 8초 안에 여섯 번을 다 치면 값진 것이 튀어나와요.'],
                ['🪢 엉킨 케이블', '길에 돋아난 케이블을 뽑으면 골목이 깨끗해져요. 5개 이하로 줄이고 자면 보너스 80ℓ!'],
                [
                  '🏠 내 옥상',
                  '내 캡슐 하우스 문으로 들어가면 나만의 옥상이에요. <b>B</b> 키(🔨)로 바닥·벽·가구·네온을 한 칸씩 자유롭게 놓고, 화분칸에 씨앗을 심고, 캡슐 침대에서 자면 저장돼요.'
                ],
                [
                  '👋 이웃',
                  '매일 말을 걸고, 부탁을 들어주고, 선물을 하면 하트가 올라요. 하트 2·4·5칸에서 답례품을 받습니다. 미유는 밤에만 만날 수 있어요.'
                ],
                ['🛒 딸깍 상점', '시장 골목의 상점은 아침 9시부터 밤 9시까지. 모은 것을 팔아 루멘(ℓ)을 벌고, 씨앗과 건축 자재, 장식을 사세요.'],
                [
                  '🕰️ 하루',
                  '하루는 실제 12분. 침대에서 자면 다음 날 아침으로 넘어가고, 밤을 새워도 아침 6시에 새 날이 밝아요. 비 오는 날에만 만나는 친구들도 있답니다.'
                ]
              ]
                .map(r => '<h4>' + r[0] + '</h4><p>' + r[1] + '</p>')
                .join('') +
              '</div>';
          }
        }
      ]
    });
  }
  UI.openHelp = openHelp;

  // ================================================================== 타이틀
  UI.titleOpen = false;
  UI.showTitle = function () {
    UI.titleOpen = true;
    $('title').classList.remove('hidden');
    $('title-menu').classList.remove('hidden');
    $('title-new').classList.add('hidden');
    $('t-continue').classList.toggle('hidden', !NG.save.exists());
    const info = NG.save.exists() && NG.save.peek();
    if (info && info.core) $('t-continue').textContent = '이어하기 · ' + (info.core.name || '') + ' ' + info.core.day + '일차';
    HUD.show(false);
  };
  UI.hideTitle = function () {
    UI.titleOpen = false;
    $('title').classList.add('hidden');
    HUD.show(true);
  };
  let hood = 0;
  function wireTitle() {
    $('t-continue').addEventListener('click', function () {
      NG.audio.unlock();
      sfx('open');
      NG.game.continueGame();
    });
    $('t-new').addEventListener('click', function () {
      NG.audio.unlock();
      sfx('ui');
      $('title-menu').classList.add('hidden');
      $('title-new').classList.remove('hidden');
      $('t-warn').classList.toggle('hidden', !NG.save.exists());
      if (!UI.isTouch) $('t-name').focus();
    });
    $('t-back').addEventListener('click', function () {
      sfx('ui');
      $('title-menu').classList.remove('hidden');
      $('title-new').classList.add('hidden');
    });
    $('t-help').addEventListener('click', function () {
      NG.audio.unlock();
      openHelp();
    });
    $('t-start').addEventListener('click', function () {
      NG.audio.unlock();
      sfx('newday');
      NG.game.newGame($('t-name').value, hood);
    });
    $('t-name').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        $('t-start').click();
      }
    });
    Array.prototype.forEach.call(document.querySelectorAll('#title .hood'), function (b) {
      b.addEventListener('click', function () {
        hood = +b.getAttribute('data-hood');
        sfx('ui');
        Array.prototype.forEach.call(document.querySelectorAll('#title .hood'), x => x.classList.toggle('sel', x === b));
      });
    });
  }

  // ================================================================== 기본 HUD 버튼
  UI.init = function () {
    document.body.classList.toggle('touch', UI.isTouch);
    wireTitle();
    HUD.addButton({ id: 'bag', icon: '🎒', label: '가방', key: 'KeyI', order: 10, onClick: openBag });
    HUD.addButton({ id: 'dex', icon: '📖', label: '도감', key: 'KeyC', order: 20, onClick: openDex });
    HUD.addButton({
      id: 'notebook',
      icon: '📒',
      label: '수첩',
      key: 'KeyQ',
      order: 30,
      onClick() {
        NB.open();
      }
    });
    HUD.addButton({
      id: 'build',
      icon: '🔨',
      label: '짓기',
      key: 'KeyB',
      order: 40,
      onClick() {
        NG.build.toggle();
      },
      active: () => NG.build.active
    });
    HUD.addButton({ id: 'help', icon: '❓', label: '도움말', key: 'KeyH', order: 90, onClick: openHelp });
    HUD.addButton({
      id: 'mute',
      icon: () => (NG.audio.muted ? '🔇' : '🔈'),
      label: '소리',
      key: 'KeyM',
      order: 95,
      onClick() {
        NG.audio.unlock();
        const m = NG.audio.toggleMute();
        UI.toast(m ? '소리를 껐어요.' : '소리를 켰어요.', { icon: m ? '🔇' : '🔈', ms: 1200 });
      }
    });
  };
})();
