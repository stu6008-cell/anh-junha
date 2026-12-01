// 반짝골 일기 — main.js : 입력(키보드·조이스틱·행동 버튼), 게임 루프, 시계와 새 날, 새 게임/이어하기, 자동 저장, 디버그 핸들 (항상 마지막에 로드)
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    T = NG.T,
    Z = NG.zones,
    UI = NG.ui,
    P = NG.player;
  const GM = (NG.game = { started: false });
  const $ = id => document.getElementById(id);

  // ================================================================== 입력
  const keys = {},
    joy = { on: false, id: null, x: 0, y: 0 };
  const inp = (NG.input = { mx: 0, my: 0, sneak: false, analog: false });
  const MOVE = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, ShiftLeft: 1, ShiftRight: 1 };
  function readInput() {
    if (joy.on) {
      inp.mx = joy.x;
      inp.my = joy.y;
      inp.analog = true;
      inp.sneak = !!(keys.ShiftLeft || keys.ShiftRight);
      return inp;
    }
    inp.mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    inp.my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    inp.analog = false;
    inp.sneak = !!(keys.ShiftLeft || keys.ShiftRight);
    return inp;
  }
  window.addEventListener('keydown', function (e) {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    NG.audio.unlock();
    const code = e.code;
    if (code === 'Space' || code === 'Enter' || code.indexOf('Arrow') === 0 || code === 'Tab') e.preventDefault();
    if (MOVE[code]) keys[code] = true;
    if (UI.titleOpen && !UI.panelOpen()) return;
    if (UI.dialogueOpen() || UI.panelOpen()) {
      if (e.repeat && (code === 'Space' || code === 'Enter' || code === 'KeyE' || code === 'Escape')) return;
      UI.handleKey(code);
      return;
    }
    if (e.repeat || !GM.started) return;
    if (code === 'Space' || code === 'KeyE' || code === 'Enter') {
      NG.act.do();
      return;
    }
    if (code === 'Escape') {
      if (NG.build.active) {
        NG.build.exit();
        NG.audio.sfx('close');
      }
      return;
    }
    if (code === 'KeyZ') {
      NG.build.cycle(-1);
      return;
    }
    if (code === 'KeyX') {
      NG.build.cycle(1);
      return;
    }
    const hb = NG.hud.keyFor(code);
    if (hb && !Z.fade) {
      hb.onClick();
      NG.hud.renderButtons();
    }
  });
  window.addEventListener('keyup', function (e) {
    keys[e.code] = false;
  });
  window.addEventListener('blur', function () {
    Object.keys(keys).forEach(k => {
      keys[k] = false;
    });
    joyEnd();
  });

  // ---- 가상 조이스틱 (왼쪽 아래) + 행동 버튼
  const joyEl = $('joy'),
    knob = $('joy-knob');
  function joyMove(e) {
    const r = joyEl.getBoundingClientRect(),
      R0 = r.width / 2,
      cx = r.left + R0,
      cy = r.top + R0;
    let dx = (e.clientX - cx) / (R0 * 0.72),
      dy = (e.clientY - cy) / (R0 * 0.72);
    const m = Math.hypot(dx, dy);
    if (m > 1) {
      dx /= m;
      dy /= m;
    }
    joy.x = dx;
    joy.y = dy;
    knob.style.transform = 'translate(' + dx * R0 * 0.5 + 'px,' + dy * R0 * 0.5 + 'px)';
    joyEl.classList.toggle('half', Math.hypot(dx, dy) < 0.62 && Math.hypot(dx, dy) > 0.18);
  }
  function joyEnd() {
    joy.on = false;
    joy.id = null;
    joy.x = 0;
    joy.y = 0;
    knob.style.transform = '';
    joyEl.classList.remove('half', 'on');
  }
  joyEl.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    NG.audio.unlock();
    joy.on = true;
    joy.id = e.pointerId;
    joyEl.classList.add('on');
    try {
      joyEl.setPointerCapture(e.pointerId);
    } catch (err) {
      /* 무시 */
    }
    joyMove(e);
  });
  joyEl.addEventListener('pointermove', function (e) {
    if (joy.on && e.pointerId === joy.id) {
      e.preventDefault();
      joyMove(e);
    }
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev =>
    joyEl.addEventListener(ev, function (e) {
      if (e.pointerId === joy.id) joyEnd();
    })
  );
  $('btn-act').addEventListener('pointerdown', function (e) {
    e.preventDefault();
    NG.audio.unlock();
    if (UI.dialogueOpen() || UI.panelOpen()) UI.handleKey('Space');
    else NG.act.do();
  });
  $('cv').addEventListener('pointerdown', function () {
    NG.audio.unlock();
    if (UI.dialogueOpen()) UI.handleKey('Space');
  });
  window.addEventListener(
    'pointerdown',
    function () {
      NG.audio.unlock();
    },
    { passive: true }
  );
  window.addEventListener(
    'touchstart',
    function () {
      if (!UI.isTouch) {
        UI.isTouch = true;
        document.body.classList.add('touch');
        if (GM.started) NG.hud.show(true);
      }
    },
    { passive: true }
  );
  // 버튼에 포커스가 남아 있으면 Space/Enter 가 그 버튼을 다시 눌러 버리므로 클릭 뒤에는 포커스를 풀어 줌
  document.addEventListener(
    'click',
    function () {
      const a = document.activeElement;
      if (a && a.tagName === 'BUTTON') a.blur();
    },
    true
  );
  document.addEventListener('contextmenu', function (e) {
    if (e.target && e.target.tagName !== 'INPUT') e.preventDefault();
  });

  // ================================================================== 날씨·새 날
  GM.rainOn = function (day) {
    if (day <= 1) return false;
    if (day === 3) return true;
    return U.hash(NG.SEED, day, 3) < 0.3;
  };
  // 새 날 처리. opts.sleep = 침대에서 잤는가. 반환: info { rainPrev, slept, clean }
  GM.newDay = function (opts) {
    opts = opts || {};
    const s = NG.state,
      info = { rainPrev: s.rain, slept: !!opts.sleep, clean: false };
    if (opts.sleep) {
      const dz = Z.inst.district;
      if (dz && dz.def.cableCount(dz) <= 5) {
        info.clean = true;
        NG.wallet.add('lumen', 80, 'clean');
      }
    }
    s.day++;
    s.rainPrev = s.rain;
    s.rain = GM.rainOn(s.day);
    s.daily = {};
    Z.newDay(s.day, info);
    NG.social.rollDay(s.day);
    NG.features.call('newDay', s.day, info);
    NG.events.emit('newDay', { day: s.day, rain: s.rain, info: info });
    return info;
  };
  GM.sleep = function () {
    const s = NG.state;
    let info = null;
    NG.audio.sfx('sleep');
    Z.fadeDo(
      function () {
        NG.events.emit('sleep', { day: s.day, time: s.time });
        let dm = 360 - s.time;
        if (dm <= 0) dm += 1440;
        s.clock += dm;
        s.time = 360;
        info = GM.newDay({ sleep: true });
        if (Z.cur.id === 'lot') {
          const sp = Z.cur.spawns.bed;
          P.x = sp.tx * T + 8;
          P.y = sp.ty * T + 12;
          P.dir = 0;
          NG.render.snap();
        }
        NG.save.write();
      },
      function () {
        NG.audio.sfx('newday');
        const lines = [s.day + '일차 아침. ' + (s.rain ? '창밖으로 빗소리가 들린다. 오늘은 비가 와요. ☔' : '반짝골에 불빛이 하나둘 깨어납니다.')];
        if (info && info.clean) lines.push('골목이 깨끗해서 기분이 좋다! 깨끗한 골목 보너스 +80ℓ');
        UI.say(null, lines);
      },
      0.7
    );
  };

  // ================================================================== 한 틱
  let hudT = 0,
    saveT = 0;
  function sim(dt) {
    const s = NG.state,
      z = Z.cur;
    s.playSec += dt;
    const dm = dt * NG.time.MIN_PER_SEC,
      before = s.time;
    s.time += dm;
    s.clock += dm;
    if (before < 360 && s.time >= 360) {
      // 밤을 새워도 06:00에는 새 날
      GM.newDay({ sleep: false });
      NG.audio.sfx('newday');
      UI.toast('밤을 꼬박 새웠다… ' + s.day + '일차 아침이 밝았어요.' + (s.rain ? ' ☔' : ''), { icon: '🌅', ms: 4000 });
      NG.save.write();
    }
    if (s.time >= 1440) s.time -= 1440;
    NG.ents.update(dt, readInput());
    NG.act.update(dt);
    if (z.def.update) z.def.update(z, dt);
    NG.features.call('update', dt);
    saveT += dt;
    if (saveT > 45) {
      saveT = 0;
      NG.save.write();
    }
  }
  GM.sim = sim;
  function step(dt) {
    NG.audio.update(dt);
    UI.updateDialogue(dt);
    Z.update(dt);
    if (!NG.state || !Z.cur) return;
    if (UI.titleOpen) {
      const z = Z.cur;
      for (let i = 0; i < NG.npcs.length; i++) if (NG.npcs[i].update) NG.npcs[i].update(dt);
      if (z.def.update) z.def.update(z, dt);
      NG.bugs.update(dt);
      return;
    }
    if (!GM.started) return;
    if (!UI.isBlocking() && !Z.fade) sim(dt);
    else {
      P.moving = false;
      P.frame = 0;
      if (NG.fishing.active && UI.isBlocking()) NG.fishing.cancel();
    }
    hudT -= dt;
    if (hudT <= 0) {
      hudT = 0.2;
      NG.hud.refresh();
    }
  }
  let last = 0;
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000));
    last = ts;
    try {
      step(dt);
      NG.render.draw(dt);
    } catch (e) {
      console.error('[NG] 프레임 오류', e);
    }
    requestAnimationFrame(frame);
  }

  // ================================================================== 게임 시작
  function setup(data) {
    Z.reset();
    NG.build.active = false;
    $('buildbar').classList.add('hidden');
    NG.fishing.spots = [];
    NG.fishing.pending = [];
    NG.fishing.end();
    P.lock = 0;
    P.anim = null;
    Z.get('district');
    Z.get('lot');
    if (data) Z.loadAll(data.zones);
    NG.ents.reset();
    NG.features.call('reset');
    if (data && data.features)
      NG.features.list.forEach(function (f) {
        if (typeof f.load === 'function' && data.features[f.id] !== undefined) {
          try {
            f.load(data.features[f.id]);
          } catch (e) {
            console.error('[NG.save] ' + f.id + '.load', e);
          }
        }
      });
    NG.audio.setMute(!!NG.state.settings.mute);
  }
  GM.newGame = function (name, hood) {
    NG.save.clear();
    NG.state = NG.newState(name, hood);
    setup(null);
    NG.inv.add('s_lettuce', 3, 'start');
    NG.inv.add('bf_wood', 6, 'start');
    NG.inv.add('bt_stool', 1, 'start');
    NG.social.rollDay(1);
    GM.started = true;
    UI.hideTitle();
    Z.enter('district', 'start');
    NG.events.emit('game:new', {});
    NG.events.emit('game:start', { fresh: true });
    NG.hud.refresh();
    NG.hud.renderButtons();
    NG.save.write();
    UI.say(null, [
      '비가 자주 내리는 네온 골목, 반짝골.',
      '오늘부터 이곳 캡슐 하우스 한 칸이 내 집이다.',
      '먼저 이웃들에게 인사하고, 골목을 천천히 둘러보자. 집 문으로 들어가면 내 옥상이 나온다.'
    ]).then(function () {
      NG.state.intro = true;
      UI.toast(
        UI.isTouch
          ? '조이스틱으로 이동, 오른쪽 버튼으로 행동해요. ❓ 버튼에 도움말이 있어요.'
          : 'WASD/방향키로 이동, Space로 행동해요. H 키를 누르면 도움말!',
        { icon: '🎮', ms: 6000 }
      );
    });
  };
  GM.continueGame = function () {
    const data = NG.save.read();
    if (!data) {
      GM.newGame('', 0);
      return;
    }
    NG.state = NG.save.mergeCore(data.core);
    setup(data);
    const s = NG.state,
      zid = Z.defs[s.zone] ? s.zone : 'district',
      px = s.x,
      py = s.y,
      dir = s.dir;
    if (s.reqs.day !== s.day) NG.social.rollDay(s.day);
    GM.started = true;
    UI.hideTitle();
    Z.enter(zid, 'default');
    if (zid === s.zone && px && py) {
      P.x = px;
      P.y = py;
      P.dir = dir | 0;
    }
    P.unstick();
    NG.render.snap();
    NG.events.emit('game:load', {});
    NG.events.emit('game:start', { fresh: false });
    NG.hud.refresh();
    NG.hud.renderButtons();
    UI.toast('어서 와요, ' + s.name + '! ' + s.day + '일차 ' + NG.time.str(), { icon: '🏮', ms: 3000 });
  };
  GM.toTitle = function () {
    // 타이틀 배경용 데모 상태 (밤 + 비 + 켜진 가로등)
    GM.started = false;
    NG.state = NG.newState('', 0);
    NG.state.time = 21.5 * 60;
    NG.state.rain = true;
    NG.state.flags.lamps = true;
    const saved = NG.save.peek();
    if (saved && saved.core && saved.core.flags) {
      ['stall', 'fountain', 'pier'].forEach(k => {
        if (saved.core.flags[k]) NG.state.flags[k] = true;
      });
    }
    if (saved && saved.core && saved.core.settings) NG.audio.muted = !!saved.core.settings.mute;
    Z.reset();
    Z.cur = Z.get('district');
    Z.get('district').def.sync(Z.cur);
    NG.ents.reset();
    NG.fishing.spots = [];
    NG.fishing.pending = [];
    NG.fishing.fillSpots(Z.cur);
    P.x = -999;
    P.y = -999;
    NG.bugs.list.length = 0;
    NG.bugs.seed(4);
    UI.showTitle();
    NG.render.snap();
  };

  // 자동 저장
  NG.events.on('zone:enter', function () {
    if (GM.started)
      setTimeout(function () {
        NG.save.write();
      }, 0);
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && GM.started) NG.save.write();
  });
  window.addEventListener('pagehide', function () {
    if (GM.started) NG.save.write();
  });

  // ================================================================== 디버그 핸들 (자동 테스트용)
  window.__game = {
    NG: NG,
    get state() {
      return NG.state;
    },
    get player() {
      return P;
    },
    get zone() {
      return Z.cur;
    },
    action() {
      NG.act.do();
    },
    target() {
      return NG.act.target();
    },
    newDay() {
      return GM.newDay({ sleep: false });
    },
    sleep() {
      GM.sleep();
    },
    give(id, n) {
      return NG.inv.add(id, n == null ? 1 : n, 'debug');
    },
    money(n) {
      NG.wallet.add('lumen', n, 'debug');
      return NG.state.lumen;
    },
    teleport(tx, ty, dir) {
      P.x = tx * T + 8;
      P.y = ty * T + 12;
      if (dir != null) P.dir = dir;
      P.moving = false;
      NG.render.snap();
    },
    face(dir) {
      P.dir = dir;
    },
    travel(zone, spawn) {
      return Z.travel(zone, spawn || 'default', { instant: true });
    },
    setTime(h) {
      NG.state.time = h * 60;
    },
    setRain(on) {
      NG.state.rain = !!on;
    },
    flag(k, v) {
      NG.flags.set(k, v === undefined ? true : v);
      return NG.state.flags;
    },
    spawnBug(id, tx, ty) {
      return NG.bugs.spawn(id, tx, ty);
    },
    step(sec) {
      let n = Math.round((sec || 1) * 30);
      while (n-- > 0 && !UI.isBlocking()) {
        Z.update(1 / 30);
        if (!Z.fade) sim(1 / 30);
      }
      return NG.time.str();
    },
    save() {
      return NG.save.write();
    },
    blocking() {
      return UI.isBlocking();
    },
    closeAll() {
      UI.closeDialogue();
      UI.closePanel(true);
    },
    key(code) {
      return UI.handleKey(code);
    }
  };

  // ================================================================== 부팅
  function boot() {
    UI.init();
    NG.render.resize();
    NG.features.call('init');
    NG.events.emit('boot', {});
    GM.toTitle();
    requestAnimationFrame(function (ts) {
      last = ts;
      requestAnimationFrame(frame);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
