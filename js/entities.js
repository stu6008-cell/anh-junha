// 반짝골 일기 — entities.js : 플레이어(발 상자 충돌·모서리 미끄러짐), 주민/상인 NPC(일과·길찾기 산책), 버그(출현·경계·도주)
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    T = NG.T,
    W = NG.world,
    Z = NG.zones;
  const WALK = [1, 2, 3, 4]; // 걷기 4프레임 (G.drawChar 가 예전 3프레임 시트에는 1·0·2·0 으로 바꿔 그림)

  // ================================================================== 플레이어  (x, y = 발 중심)
  const P = (NG.player = { x: 0, y: 0, dir: 0, frame: 0, walkT: 0, moving: false, sneak: false, lock: 0, anim: null, animT: 0, stuckT: 0 });
  P.sprite = () => 'player' + ((NG.state && NG.state.hood) | 0);
  P.speed = function () {
    let s = 62;
    if (NG.buff.on('speed')) s *= 1.15;
    if (NG.perk('k_neck')) s *= 1.1;
    return s;
  };
  P.play = function (type, dur, done, data) {
    P.anim = { type: type, dur: dur, done: done, data: data };
    P.animT = 0;
    P.lock = Math.max(P.lock, dur);
    P.moving = false;
    P.frame = 0;
  };
  P.face = function (x, y) {
    const dx = x - P.x,
      dy = y - (P.y - 3);
    P.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
  };
  function slide(z, axis, amt) {
    // 모서리에 걸렸을 때 옆으로 살짝 비켜 주기
    for (let s = -1; s <= 1; s += 2)
      for (let k = 2; k <= 7; k++) {
        const ox = axis === 'x' ? s * k : 0,
          oy = axis === 'y' ? s * k : 0;
        const fx = P.x + ox + (axis === 'y' ? Math.sign(P._dx) * 2 : 0),
          fy = P.y + oy + (axis === 'x' ? Math.sign(P._dy) * 2 : 0);
        if (!W.boxHits(z, fx, fy)) {
          const nx = P.x + (axis === 'x' ? s * amt : 0),
            ny = P.y + (axis === 'y' ? s * amt : 0);
          if (!W.boxHits(z, nx, ny)) {
            P.x = nx;
            P.y = ny;
            return true;
          }
          return false;
        }
      }
    return false;
  }
  P.unstick = function () {
    const z = Z.cur;
    if (!z || !W.boxHits(z, P.x, P.y)) return;
    const t = W.tileOf(P.x, P.y);
    if (!W.solid(z, t[0], t[1])) {
      P.x = t[0] * T + 8;
      P.y = t[1] * T + 12;
      if (!W.boxHits(z, P.x, P.y)) return;
    }
    const f = W.findFree(z, t[0], t[1], 8);
    if (f) {
      P.x = f[0] * T + 8;
      P.y = f[1] * T + 12;
    }
  };
  P.update = function (dt, inp) {
    const z = Z.cur;
    if (!z) return;
    if (P.anim) {
      P.animT += dt;
      if (P.animT >= P.anim.dur) {
        const a = P.anim;
        P.anim = null;
        if (a.done) a.done();
      }
    }
    if (P.lock > 0) {
      P.lock -= dt;
      P.moving = false;
      return;
    }
    if (NG.fishing && NG.fishing.active) {
      P.moving = false;
      P.frame = 0;
      if ((Math.abs(inp.mx) > 0.3 || Math.abs(inp.my) > 0.3) && NG.fishing.t > 0.6) NG.fishing.cancel();
      return;
    }
    let mx = inp.mx,
      my = inp.my;
    const mag = Math.hypot(mx, my);
    if (mag < 0.18) {
      P.moving = false;
      P.frame = 0;
      P.sneak = !!inp.sneak;
      return;
    }
    P.sneak = !!inp.sneak || (inp.analog && mag < 0.62);
    mx /= mag;
    my /= mag;
    const sp = P.speed() * (P.sneak ? 0.5 : 1);
    const hd = mx < 0 ? 1 : 2,
      vd = my < 0 ? 3 : 0;
    if (Math.abs(mx) > Math.abs(my) + 0.25) P.dir = hd;
    else if (Math.abs(my) > Math.abs(mx) + 0.25) P.dir = vd;
    else if (P.dir !== hd && P.dir !== vd) P.dir = vd;
    const dx = mx * sp * dt,
      dy = my * sp * dt;
    P._dx = dx;
    P._dy = dy;
    let moved = false;
    if (dx) {
      if (!W.boxHits(z, P.x + dx, P.y)) {
        P.x += dx;
        moved = true;
      } else if (Math.abs(my) < 0.3) moved = slide(z, 'y', Math.abs(dx)) || moved;
    }
    if (dy) {
      if (!W.boxHits(z, P.x, P.y + dy)) {
        P.y += dy;
        moved = true;
      } else if (Math.abs(mx) < 0.3) moved = slide(z, 'x', Math.abs(dy)) || moved;
    }
    P.moving = true;
    P.walkT += dt * (P.sneak ? 5 : 9);
    P.frame = WALK[Math.floor(P.walkT) % 4];
    if (!moved) {
      P.stuckT += dt;
      if (P.stuckT > 0.5) {
        P.stuckT = 0;
        P.unstick();
      }
    } else P.stuckT = 0;
  };

  // ================================================================== NPC
  // NG.npcs 항목 인터페이스: { id, name, zone, x, y, dir, frame, sprite, hidden, update(dt), onTalk()?, emote? }
  NG.npcs = [];
  function Resident(def) {
    this.id = def.id;
    this.def = def;
    this.name = def.name;
    this.kind = 'resident';
    this.sprite = def.sprite;
    this.zone = 'district';
    this.x = 0;
    this.y = 0;
    this.dir = 0;
    this.frame = 0;
    this.walkT = 0;
    this.state = 'home';
    this.hidden = true;
    this.path = null;
    this.wait = 0;
    this.t = 0;
    this.emote = null;
    this.perform = false;
  }
  Resident.prototype.building = function (z) {
    return z.buildings.filter(b => b.id === this.def.id)[0];
  };
  Resident.prototype.front = function (z) {
    const b = this.building(z);
    return b ? [b.door[0], b.door[1] + 1] : [24, 11];
  };
  Resident.prototype.awake = function () {
    return NG.time.within(this.def.hours[0], this.def.hours[1] === 24 ? 24 : this.def.hours[1]);
  };
  Resident.prototype.place = function (z, tx, ty) {
    if (W.solid(z, tx, ty)) {
      const f = W.findFree(z, tx, ty, 5);
      if (f) {
        tx = f[0];
        ty = f[1];
      }
    }
    this.x = tx * T + 8;
    this.y = ty * T + 12;
  };
  Resident.prototype.wake = function (z, scatter) {
    const f = this.front(z);
    let tx = f[0],
      ty = f[1];
    if (scatter) {
      const s = this.randomSpot(z);
      if (s) {
        tx = s[0];
        ty = s[1];
      }
    }
    this.place(z, tx, ty);
    this.hidden = false;
    this.state = 'idle';
    this.wait = U.rf(0.5, 2);
    this.dir = 0;
    this.path = null;
  };
  Resident.prototype.randomSpot = function (z) {
    const f = this.front(z);
    for (let i = 0; i < 14; i++) {
      const tx = f[0] + U.ri(-6, 6),
        ty = f[1] + U.ri(-2, 5);
      if (!W.inb(z, tx, ty) || W.solid(z, tx, ty)) continue;
      const td = W.tdef(z, tx, ty);
      if (!td || td.name === 'BRIDGE_L' || td.name === 'BRIDGE_R' || td.name === 'PLANK') continue;
      return [tx, ty];
    }
    return null;
  };
  Resident.prototype.goTo = function (z, tx, ty, state) {
    const s = W.tileOf(this.x, this.y),
      p = W.path(z, s[0], s[1], tx, ty, 160);
    if (p) {
      this.path = p;
      this.state = state || 'walk';
      this.t = 0;
      return true;
    }
    return false;
  };
  Resident.prototype.follow = function (dt, z) {
    if (!this.path || !this.path.length) return true;
    const n = this.path[0];
    if (W.solid(z, n[0], n[1])) {
      this.path = null;
      return true;
    }
    const tx = n[0] * T + 8,
      ty = n[1] * T + 12,
      dx = tx - this.x,
      dy = ty - this.y,
      d = Math.hypot(dx, dy),
      sp = this.def.speed * dt;
    if (d <= sp) {
      this.x = tx;
      this.y = ty;
      this.path.shift();
    } else {
      this.x += (dx / d) * sp;
      this.y += (dy / d) * sp;
      this.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
    }
    this.walkT += dt * 7;
    this.frame = WALK[Math.floor(this.walkT) % 4];
    return this.path.length === 0;
  };
  Resident.prototype.update = function (dt) {
    const z = Z.inst.district;
    if (!z) return;
    const awake = this.awake();
    this.t += dt;
    this.perform = false;
    if (this.state === 'home') {
      this.hidden = true;
      if (awake) this.wake(z);
      return;
    }
    if (!awake && this.state !== 'gohome') {
      const f = this.front(z);
      if (!this.goTo(z, f[0], f[1], 'gohome')) {
        this.state = 'home';
        this.hidden = true;
        return;
      }
    }
    // 플레이어가 바로 곁에 오면 잠깐 멈춰서 바라봄 (말 걸기 쉽게)
    const p = NG.player,
      near = U.dist(p.x, p.y, this.x, this.y) < 20;
    if (near && this.state !== 'gohome') {
      this.frame = 0;
      const dx = p.x - this.x,
        dy = p.y - this.y;
      this.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
      if (this.state === 'perform') this.perform = true;
      return;
    }
    switch (this.state) {
      case 'idle':
        this.frame = 0;
        this.wait -= dt;
        if (this.wait <= 0) {
          if (this.id === 'jijik' && NG.time.within(14, 20) && z.spawns.stage) {
            const s = z.spawns.stage;
            if (this.goTo(z, s.tx, s.ty, 'toStage')) break;
          }
          const s = this.randomSpot(z);
          if (!s || !this.goTo(z, s[0], s[1], 'walk')) this.wait = U.rf(1, 3);
        }
        break;
      case 'walk':
        if (this.follow(dt, z)) {
          this.state = 'idle';
          this.wait = U.rf(1.5, 5);
          this.frame = 0;
        }
        break;
      case 'toStage':
        if (this.follow(dt, z)) {
          this.state = this.path ? 'perform' : 'idle';
          this.wait = 2;
          this.dir = 0;
          this.frame = 0;
        }
        break;
      case 'perform':
        this.dir = 0;
        this.frame = 0;
        this.perform = true;
        if (!NG.time.within(14, 20)) {
          this.state = 'idle';
          this.wait = 1;
        }
        break;
      case 'gohome':
        if (this.follow(dt, z) || this.t > 40) {
          this.state = 'home';
          this.hidden = true;
        }
        break;
    }
  };
  function Keeper(def, spot) {
    this.id = def.id;
    this.def = def;
    this.name = def.name;
    this.kind = 'keeper';
    this.sprite = def.sprite;
    this.zone = 'district';
    this.x = spot[0] * T + 8;
    this.y = spot[1] * T + 12;
    this.dir = 0;
    this.frame = 0;
    this.hidden = true;
    this.t = 0;
  }
  Keeper.prototype.update = function (dt) {
    this.t += dt;
    this.hidden = !NG.time.within(this.def.hours[0], this.def.hours[1]);
    this.frame = 0;
    this.dir = 0;
  };
  Keeper.prototype.onTalk = function () {
    NG.act.openShop(this.id === 'ddalkkak' ? 'ddalkkak' : this.id);
  };

  NG.ents = {
    Resident: Resident,
    Keeper: Keeper,
    reset() {
      NG.npcs.length = 0;
      NG.bugs.list.length = 0;
      NG.data.residentOrder.forEach(id => NG.npcs.push(new Resident(NG.data.residents[id])));
      const z = Z.get('district'),
        ks = z.spawns.keeper || { tx: 36, ty: 17 };
      NG.npcs.push(new Keeper(NG.data.keepers.ddalkkak, [ks.tx, ks.ty]));
      NG.ents.sync(true);
    },
    sync(scatter) {
      // 지금 시각에 맞춰 주민들을 깨우거나 재움 (게임 시작·불러오기·구역 복귀)
      const z = Z.get('district');
      NG.npcs.forEach(function (n) {
        if (n.kind === 'resident') {
          if (n.awake()) {
            if (n.hidden || scatter) n.wake(z, scatter);
          } else {
            n.state = 'home';
            n.hidden = true;
          }
        } else if (n.update) n.update(0);
      });
    },
    get(id) {
      return NG.npcs.filter(n => n.id === id)[0];
    },
    update(dt, inp) {
      P.update(dt, inp);
      const zid = Z.cur.id;
      for (let i = 0; i < NG.npcs.length; i++) {
        const n = NG.npcs[i];
        if (n.zone === zid && n.update) n.update(dt);
      }
      if (Z.cur.def.bugs) NG.bugs.update(dt);
    }
  };

  // ================================================================== 버그
  // 버그는 def.bugs = true 인 구역에서만 나옴 (본 구역이 그렇다). 목록은 지금 있는 구역의 것만 들고 있고, 구역을 옮기면 비움.
  // 구역 def 선택 항목: bugTypes(나올 종 id 목록), bugCap(zone) → 상한, areas.any(구역 이름이 안 맞는 종이 대신 쓸 범위)
  const B = (NG.bugs = { list: [], timer: 6 });
  B.zone = () => (Z.cur && Z.cur.def.bugs ? Z.cur : null);
  B.cap = function () {
    const z = B.zone();
    if (z && z.def.bugCap) return z.def.bugCap(z);
    return NG.time.isNight() ? (NG.flags.has('lamps') ? 6 : 4) : 5;
  };
  B.okNow = function (it) {
    const night = NG.time.isNight(),
      rain = NG.state.rain;
    if (it.when === 'day' && night) return false;
    if (it.when === 'night' && !night) return false;
    if (it.rain === true && !rain) return false;
    if (it.rain === false && rain) return false;
    if (it.hours && !NG.time.within(it.hours[0], it.hours[1])) return false;
    if (it.flag && !NG.flags.has(it.flag)) return false;
    return true;
  };
  B.types = function () {
    const z = B.zone(),
      ids = z && z.def.bugTypes;
    return Object.keys(NG.items)
      .map(k => NG.items[k])
      .filter(it => it.cat === 'bug' && it.alert && (!ids || ids.indexOf(it.id) >= 0));
  };
  function pickSpot(z, it, anywhere) {
    const cam = NG.render ? NG.render.view() : null,
      p = NG.player;
    let names = (it.area || []).filter(a => (a === 'lamp' ? z.lampSpots && z.lampSpots.length : z.areas[a]));
    if (!names.length) {
      if (z.areas.any) names = ['any'];
      else return null;
    }
    for (let i = 0; i < 30; i++) {
      let tx, ty, rect;
      const nm = U.pick(names);
      if (nm === 'lamp') {
        const l = U.pick(z.lampSpots);
        tx = l[0] + U.ri(-1, 1);
        ty = l[1] + U.ri(0, 1);
        rect = [l[0] - 2, l[1] - 1, l[0] + 2, l[1] + 2];
      } else {
        rect = z.areas[nm];
        tx = U.ri(rect[0], rect[2]);
        ty = U.ri(rect[1], rect[3]);
      }
      if (!W.inb(z, tx, ty) || W.solid(z, tx, ty)) continue;
      const x = tx * T + 8,
        y = ty * T + 10;
      if (!anywhere && cam && x > cam.x - 12 && x < cam.x + cam.w + 12 && y > cam.y - 12 && y < cam.y + cam.h + 12) continue;
      if (U.dist(x, y, p.x, p.y) < 70) continue;
      return { x: x, y: y, rect: rect };
    }
    return null;
  }
  B.spawn = function (id, tx, ty) {
    // id 생략 시 지금 조건에 맞는 종을 가중치 추첨. (tx,ty) 주면 그 자리에
    const z = B.zone();
    if (!z) return null;
    let it = id ? NG.items[id] : null;
    if (!it) {
      const ok = B.types().filter(B.okNow);
      const moth = ok.filter(t => t.chance)[0];
      if (moth && Math.random() < moth.chance) it = moth;
      else
        it = U.wpick(
          ok.filter(t => !t.chance),
          t => t.w || 10
        );
    }
    if (!it) return null;
    let s;
    if (tx != null) s = { x: tx * T + 8, y: ty * T + 10, rect: [tx - 4, ty - 3, tx + 4, ty + 3] };
    else s = pickSpot(z, it, false);
    return s ? make(it, s) : null;
  };
  function make(it, s) {
    const b = {
      id: it.id,
      it: it,
      x: s.x,
      y: s.y,
      hx: s.x,
      hy: s.y,
      tx: s.x,
      ty: s.y,
      rect: s.rect,
      st: 'idle',
      timer: U.rf(0.5, 2),
      t: Math.random() * 10,
      face: 1,
      life: 0
    };
    B.list.push(b);
    return b;
  }
  B.alertR = function (b) {
    let r = b.it.alert;
    const p = NG.player;
    if (p.sneak) r *= 0.5;
    if (NG.perk('k_visor') && NG.time.isNight()) r *= 0.8;
    return r;
  };
  B.scare = function (b) {
    const p = NG.player;
    let a = Math.atan2(b.y - p.y, b.x - p.x) + U.rf(-0.5, 0.5);
    b.st = 'flee';
    b.timer = 2.2;
    b.vx = Math.cos(a) * b.it.flee;
    b.vy = Math.sin(a) * b.it.flee;
    b.face = b.vx < 0 ? -1 : 1;
  };
  B.update = function (dt) {
    const z = B.zone(),
      p = NG.player,
      cam = NG.render.view();
    if (!z) return;
    B.timer -= dt;
    if (B.timer <= 0) {
      B.timer = 20;
      if (B.list.length < B.cap()) B.spawn();
    }
    for (let i = B.list.length - 1; i >= 0; i--) {
      const b = B.list[i];
      b.t += dt;
      b.life += dt;
      const d = U.dist(b.x, b.y, p.x, p.y - 3);
      const off = b.x < cam.x - 16 || b.x > cam.x + cam.w + 16 || b.y < cam.y - 16 || b.y > cam.y + cam.h + 16;
      if (b.st !== 'flee' && p.moving && d < B.alertR(b)) B.scare(b);
      if (b.st === 'flee') {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.timer -= dt;
        if (off || b.x < 4 || b.y < 20 || b.x > z.w * T - 4 || b.y > z.h * T - 4) {
          B.list.splice(i, 1);
          continue;
        }
        if (b.timer <= 0) {
          if (d > b.it.alert * 2.2) {
            b.st = 'idle';
            b.timer = 1;
            b.hx = b.x;
            b.hy = b.y;
            b.rect = [Math.floor(b.x / T) - 3, Math.floor(b.y / T) - 3, Math.floor(b.x / T) + 3, Math.floor(b.y / T) + 3];
          } else B.scare(b);
        }
        continue;
      }
      if (off && (!B.okNow(b.it) || b.life > 240)) {
        B.list.splice(i, 1);
        continue;
      }
      b.timer -= dt;
      if (b.st === 'idle') {
        if (b.timer <= 0) {
          for (let k = 0; k < 6; k++) {
            const nx = b.x + U.rf(-26, 26),
              ny = b.y + U.rf(-20, 20),
              tx = Math.floor(nx / T),
              ty = Math.floor(ny / T);
            if (tx < b.rect[0] || tx > b.rect[2] || ty < b.rect[1] || ty > b.rect[3]) continue;
            if (!W.inb(z, tx, ty)) continue;
            if (!b.it.fly && W.solid(z, tx, ty)) continue;
            const td = W.tdef(z, tx, ty);
            if (!td.walk && !td.water) continue;
            b.tx = nx;
            b.ty = ny;
            b.st = 'move';
            b.face = nx < b.x ? -1 : 1;
            break;
          }
          if (b.st === 'idle') b.timer = 1;
        }
      } else if (b.st === 'move') {
        const dx = b.tx - b.x,
          dy = b.ty - b.y,
          dd = Math.hypot(dx, dy),
          sp = Math.max(8, b.it.flee * 0.3) * dt;
        if (dd <= sp) {
          b.x = b.tx;
          b.y = b.ty;
          b.st = 'idle';
          b.timer = U.rf(0.6, 2.6);
        } else {
          b.x += (dx / dd) * sp;
          b.y += (dy / dd) * sp;
        }
      }
    }
  };
  B.inSwing = function (cx, cy, r) {
    return B.list.filter(b => U.dist(b.x, b.y, cx, cy) <= r);
  };
  B.remove = function (b) {
    const i = B.list.indexOf(b);
    if (i >= 0) B.list.splice(i, 1);
  };
  B.seed = function (n) {
    // 게임을 켰을 때 골목이 비어 보이지 않도록 미리 몇 마리 (화면 안이어도 됨)
    const z = B.zone();
    if (!z) return;
    for (let i = 0; i < (n || 3); i++) {
      const it = U.wpick(
        B.types().filter(t => B.okNow(t) && !t.chance),
        t => t.w || 10
      );
      if (!it) return;
      const s = pickSpot(z, it, true);
      if (s) make(it, s);
    }
  };
  NG.events.on('zone:enter', function () {
    B.list.length = 0;
    B.timer = 8;
    if (B.zone()) B.seed(3);
  });
})();
