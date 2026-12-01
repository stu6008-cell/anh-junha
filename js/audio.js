// 반짝골 일기 — audio.js : WebAudio 효과음(첫 입력 뒤에 깨어남), 잔잔한 생성형 배경음악, 빗소리, 음소거
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util;
  const A = (NG.audio = { ctx: null, muted: false, musicOn: true, ready: false });
  let master,
    sfxBus,
    musicBus,
    rainGain,
    delay,
    padOsc = [],
    padGain,
    padFilter;
  let nextPluck = 2,
    rootT = 0,
    rootI = 0,
    motifI = 0,
    noiseBuf = null,
    rainTarget = 0;

  const ROOTS = [110, 87.31, 130.81, 98]; // A - F - C - G
  const PENTA = [220, 261.63, 293.66, 329.63, 392, 440]; // A 단조 5음계
  const MOTIF = [392, 440, 523.25, 440, 392, 329.63, 392, 293.66, 329.63, 392, 440, 523.25, 587.33, 523.25, 440, 392]; // 지직의 노래

  A.unlock = function () {
    // 첫 키/터치 입력에서 호출
    if (A.ctx) {
      if (A.ctx.state === 'suspended') A.ctx.resume().catch(function () {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const ctx = (A.ctx = new AC());
      master = ctx.createGain();
      master.gain.value = A.muted ? 0 : 1;
      master.connect(ctx.destination);
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.9;
      sfxBus.connect(master);
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.9;
      musicBus.connect(master);
      // 플럭용 딜레이
      delay = ctx.createDelay(1);
      delay.delayTime.value = 0.33;
      const fb = ctx.createGain();
      fb.gain.value = 0.3;
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(musicBus);
      // 패드
      padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 600;
      padGain = ctx.createGain();
      padGain.gain.value = 0;
      padFilter.connect(padGain);
      padGain.connect(musicBus);
      [1, 1.0055, 1.5].forEach(function (mul, i) {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = ROOTS[0] * mul;
        const g = ctx.createGain();
        g.gain.value = i === 2 ? 0.5 : 1;
        o.connect(g);
        g.connect(padFilter);
        o.start();
        padOsc.push({ o: o, mul: mul });
      });
      padGain.gain.setTargetAtTime(0.05, ctx.currentTime, 3);
      // 빗소리
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800;
      bp.Q.value = 0.6;
      rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      src.connect(bp);
      bp.connect(rainGain);
      rainGain.connect(master);
      src.start();
      A.ready = true;
    } catch (e) {
      A.ctx = null;
    }
  };

  A.setMute = function (m) {
    A.muted = !!m;
    if (master) master.gain.setTargetAtTime(A.muted ? 0 : 1, A.ctx.currentTime, 0.03);
    if (NG.state) NG.state.settings.mute = A.muted;
    NG.events.emit('mute', A.muted);
  };
  A.toggleMute = function () {
    A.setMute(!A.muted);
    return A.muted;
  };

  // ---- 기본 소리 조각
  function tone(freq, dur, type, vol, when, slide, bus) {
    if (!A.ready || A.muted) return;
    const ctx = A.ctx,
      t0 = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol || 0.08, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(bus || sfxBus);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, when, freq, q, type) {
    if (!A.ready || A.muted || !noiseBuf) return;
    const ctx = A.ctx,
      t0 = ctx.currentTime + (when || 0);
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.loopStart = Math.random();
    const f = ctx.createBiquadFilter();
    f.type = type || 'bandpass';
    f.frequency.value = freq || 1000;
    f.Q.value = q || 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f);
    f.connect(g);
    g.connect(sfxBus);
    s.start(t0, Math.random() * 1.5);
    s.stop(t0 + dur + 0.02);
  }
  A.tone = tone;
  A.noise = noise;
  const seq = (notes, step, dur, type, vol) => notes.forEach((f, i) => tone(f, dur, type, vol, i * step));

  const SFX = {
    ui() {
      tone(660, 0.05, 'square', 0.04);
    },
    open() {
      tone(520, 0.06, 'triangle', 0.07);
      tone(780, 0.08, 'triangle', 0.06, 0.05);
    },
    close() {
      tone(620, 0.05, 'triangle', 0.06);
      tone(410, 0.07, 'triangle', 0.05, 0.04);
    },
    pickup() {
      tone(880, 0.1, 'triangle', 0.09, 0, 1320);
    },
    shake() {
      noise(0.28, 0.1, 0, 900, 0.8);
      noise(0.2, 0.07, 0.12, 1500, 1);
    },
    drop() {
      tone(220, 0.1, 'sine', 0.1, 0, 110);
    },
    cast() {
      tone(720, 0.26, 'sine', 0.08, 0, 280);
    },
    plop() {
      tone(320, 0.12, 'sine', 0.1, 0, 140);
      noise(0.1, 0.05, 0, 2400, 1);
    },
    fake() {
      tone(196, 0.12, 'triangle', 0.09);
    },
    bite() {
      tone(990, 0.07, 'square', 0.07);
      tone(990, 0.09, 'square', 0.07, 0.1);
    },
    catch() {
      seq([523.25, 659.25, 783.99], 0.08, 0.16, 'triangle', 0.1);
    },
    rare() {
      seq([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.08, 0.2, 'triangle', 0.1);
    },
    fail() {
      tone(400, 0.25, 'triangle', 0.08, 0, 180);
    },
    coin() {
      tone(1320, 0.07, 'square', 0.05);
      tone(1760, 0.14, 'square', 0.05, 0.07);
    },
    newday() {
      seq([523.25, 659.25, 783.99, 659.25, 1046.5], 0.14, 0.3, 'triangle', 0.09);
    },
    place() {
      tone(220, 0.09, 'triangle', 0.1, 0, 330);
    },
    remove() {
      tone(330, 0.09, 'triangle', 0.09, 0, 200);
    },
    error() {
      tone(150, 0.14, 'square', 0.05);
    },
    hit() {
      tone(310, 0.09, 'square', 0.06, 0, 180);
      noise(0.12, 0.09, 0, 3200, 2);
    },
    swing() {
      noise(0.16, 0.06, 0, 2600, 0.7, 'highpass');
    },
    pull() {
      tone(300, 0.12, 'triangle', 0.08, 0, 640);
    },
    heart() {
      seq([783.99, 987.77, 1174.66], 0.09, 0.2, 'sine', 0.1);
    },
    door() {
      tone(392, 0.09, 'triangle', 0.07);
      tone(523.25, 0.12, 'triangle', 0.07, 0.08);
    },
    sleep() {
      seq([659.25, 587.33, 523.25, 392], 0.22, 0.4, 'sine', 0.08);
    },
    fanfare() {
      seq([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.12, 0.35, 'square', 0.06);
    },
    eat() {
      noise(0.08, 0.06, 0, 800, 1);
      noise(0.08, 0.06, 0.12, 900, 1);
      tone(660, 0.1, 'triangle', 0.06, 0.26);
    },
    plant() {
      tone(260, 0.08, 'sine', 0.09, 0, 390);
      noise(0.06, 0.04, 0, 600, 1);
    },
    spark() {
      tone(1568, 0.06, 'square', 0.04);
      tone(2093, 0.1, 'square', 0.04, 0.05);
    }
  };
  A.sfx = function (name) {
    if (!A.ready || A.muted) return;
    const f = SFX[name];
    if (f) f();
  };
  A.addSfx = function (name, fn) {
    SFX[name] = fn;
  }; // 피처용: fn 안에서 NG.audio.tone / noise 사용
  A.blip = function (pitch) {
    tone((pitch || 440) * (0.94 + Math.random() * 0.12), 0.035, 'square', 0.03);
  };

  // ---- 배경음악 (프레임마다 호출)
  A.update = function (dt) {
    if (!A.ready) return;
    const ctx = A.ctx,
      s = NG.state;
    const on = A.musicOn && !A.muted;
    const night = s ? NG.time.h() >= 22 || NG.time.h() < 5 : false;
    padGain.gain.setTargetAtTime(on ? 0.05 : 0, ctx.currentTime, 1.5);
    rootT += dt;
    if (rootT > 16) {
      rootT = 0;
      rootI = (rootI + 1) % ROOTS.length;
      padOsc.forEach(p => p.o.frequency.setTargetAtTime(ROOTS[rootI] * p.mul * (night ? 0.5 : 1), ctx.currentTime, 2));
    }
    nextPluck -= dt;
    if (nextPluck <= 0) {
      nextPluck = U.rf(0.9, 2.4) * (night ? 1.6 : 1);
      if (on) {
        let f;
        if (s && NG.perk('k_song') && Math.random() < 0.45) {
          f = MOTIF[motifI % MOTIF.length];
          motifI++;
          nextPluck = 0.42;
        } else f = U.pick(PENTA);
        if (night) f *= 0.5;
        tone(f, 0.5, Math.random() < 0.5 ? 'sine' : 'triangle', 0.045, 0, null, musicBus);
        tone(f, 0.4, 'sine', 0.02, 0, null, delay);
      }
    }
    // 빗소리
    const zone = NG.zones && NG.zones.cur;
    const indoor = zone && zone.def.ambient && zone.def.ambient.rain === false;
    rainTarget = s && s.rain && !indoor ? 0.055 : 0;
    rainGain.gain.setTargetAtTime(rainTarget, ctx.currentTime, 0.8);
  };

  document.addEventListener('visibilitychange', function () {
    if (!A.ctx) return;
    if (document.hidden) A.ctx.suspend().catch(function () {});
    else A.ctx.resume().catch(function () {});
  });
})();
