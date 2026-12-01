// 반짝골 일기 — build.js : 짓기 모드. 가방의 조각(바닥·벽·가구·네온·화분칸)을 앞 타일에 놓고 치우기, 가두기 방지, 짓기 막대 UI
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    W = NG.world,
    Z = NG.zones,
    UI = NG.ui,
    P = NG.player;
  const B = (NG.build = { active: false, sel: '#remove' });
  const sfx = n => NG.audio.sfx(n);
  const $ = id => document.getElementById(id);

  B.zoneOk = z => !!(z && z.def.canBuild);
  B.canUseHere = function (it) {
    // 이 구역에서 이 조각을 쓸 수 있나 (자세한 자리 검사는 check)
    const z = Z.cur;
    if (!B.zoneOk(z) || !it.place) return false;
    return !(it.place.lot && !z.def.lotRules);
  };
  B.list = function () {
    return NG.inv.list(it => !!it.place && B.canUseHere(it)).map(s => s.id);
  };
  B.isFloor = it => !!it.place && (it.place.type === 'floor' || it.place.type === 'soil');

  // 놓을 수 있으면 true, 아니면 이유(문자열)
  B.check = function (z, tx, ty, it) {
    if (!B.zoneOk(z)) return '여기서는 지을 수 없어요.';
    if (!W.inb(z, tx, ty)) return '여긴 놓을 수 없어요.';
    const td = W.tdef(z, tx, ty),
      i = ty * z.w + tx;
    if (!td.walk || z.solid[i]) return '여긴 놓을 수 없어요.';
    const zr = z.def.canBuild(z, tx, ty, it);
    if (zr !== true) return zr || '여긴 놓을 수 없어요.';
    const o = W.raw(z, tx, ty);
    if (B.isFloor(it)) {
      if (z.floors.get(i) === it.id) return '이미 같은 바닥이 깔려 있어요.';
      if (o && o.k !== 'piece') return '여긴 비워 둬야 해요.';
      if (it.place.type === 'soil' && o) return '물건이 놓인 자리엔 화분칸을 둘 수 없어요.';
      if (z.floors.has(i) && !NG.inv.canAdd(z.floors.get(i), 1)) return '가방이 가득 차서 바닥을 바꿀 수 없어요.';
      const of = z.floors.get(i);
      if (of && NG.item(of).place.type === 'soil' && o) return '작물을 먼저 수확해 주세요.';
      return true;
    }
    if (o) return '이미 무언가 놓여 있어요.';
    if (W.entityOn(z, tx, ty)) return '누가 서 있는 자리예요.';
    if (A_isSoil(z, tx, ty)) return '화분칸 위에는 놓을 수 없어요.';
    for (let k = 0; k < z.keyTiles.length; k++) if (z.keyTiles[k][0] === tx && z.keyTiles[k][1] === ty) return '여긴 길목이라 안 되겠어.';
    if (it.place.solid && W.wouldTrap(z, tx, ty)) return '여길 막으면 길이 끊겨요.';
    return true;
  };
  function A_isSoil(z, tx, ty) {
    return NG.act.isSoil(z, tx, ty);
  }
  B.removable = function (z, tx, ty) {
    if (!W.inb(z, tx, ty)) return null;
    const o = W.raw(z, tx, ty),
      i = ty * z.w + tx;
    if (o) return o.k === 'piece' ? { kind: 'obj', id: o.id } : null;
    const f = z.floors.get(i);
    return f ? { kind: 'floor', id: f } : null;
  };
  B.target = function () {
    const z = Z.cur,
      f = W.frontOf(P),
      tx = f[0],
      ty = f[1];
    if (B.sel === '#remove' || !NG.inv.has(B.sel)) {
      const what = B.removable(z, tx, ty);
      return { type: 'build', mode: 'remove', tx: tx, ty: ty, zone: z, ok: !!what, what: what, label: '치우기', icon: '🧹' };
    }
    const it = NG.item(B.sel),
      res = B.check(z, tx, ty, it);
    return {
      type: 'build',
      mode: 'place',
      tx: tx,
      ty: ty,
      zone: z,
      ok: res === true,
      reason: res === true ? '' : res,
      item: it,
      label: '놓기',
      icon: it.icon
    };
  };
  B.act = function (t) {
    const z = t.zone,
      i = t.ty * z.w + t.tx;
    if (t.mode === 'remove') {
      if (!t.ok) {
        UI.toast(W.raw(z, t.tx, t.ty) ? '이건 치울 수 없어요.' : '여긴 치울 것이 없어요.', { icon: '🧹', ms: 1300 });
        sfx('error');
        return;
      }
      if (!NG.inv.canAdd(t.what.id, 1)) {
        UI.toast('가방이 가득 찼어요.', { icon: '🎒' });
        sfx('error');
        return;
      }
      if (t.what.kind === 'obj') W.remove(z, t.tx, t.ty);
      else z.floors.delete(i);
      NG.inv.add(t.what.id, 1, 'pickup');
      sfx('remove');
      NG.events.emit('remove', { id: t.what.id, zone: z.id, tx: t.tx, ty: t.ty });
      B.renderBar();
      return;
    }
    if (!t.ok) {
      UI.toast(t.reason, { icon: '🚧', ms: 1500 });
      sfx('error');
      return;
    }
    const it = t.item;
    if (!NG.inv.remove(it.id, 1)) return;
    if (B.isFloor(it)) {
      const old = z.floors.get(i);
      if (old) NG.inv.add(old, 1, 'pickup');
      z.floors.set(i, it.id);
    } else W.add(z, t.tx, t.ty, { k: 'piece', id: it.id, dyn: 1 });
    sfx('place');
    NG.state.stats.placed++;
    NG.events.emit('place', { id: it.id, zone: z.id, tx: t.tx, ty: t.ty, type: it.place.type });
    if (!NG.inv.has(B.sel)) {
      const l = B.list();
      B.sel = l[0] || '#remove';
    }
    B.renderBar();
  };

  B.enter = function (itemId) {
    const z = Z.cur;
    if (!B.zoneOk(z)) {
      UI.toast('여기서는 지을 수 없어요.', { icon: '🔨' });
      sfx('error');
      return false;
    }
    if (NG.fishing.active) NG.fishing.cancel();
    const l = B.list();
    B.active = true;
    B.sel = itemId && l.indexOf(itemId) >= 0 ? itemId : l[0] || '#remove';
    B.renderBar();
    NG.hud.renderButtons();
    sfx('open');
    if (!B._hinted) {
      B._hinted = true;
      UI.toast(UI.isTouch ? '조각을 고르고 행동 버튼으로 앞 칸에 놓아요.' : '조각을 고르고 Space로 앞 칸에 놓아요. Z/X로 바꾸고 B로 끝내요.', {
        icon: '🔨',
        ms: 4200
      });
    }
    NG.events.emit('build:enter', {});
    return true;
  };
  B.exit = function () {
    if (!B.active) return;
    B.active = false;
    $('buildbar').classList.add('hidden');
    NG.hud.renderButtons();
    NG.events.emit('build:exit', {});
  };
  B.toggle = function () {
    if (B.active) {
      B.exit();
      sfx('close');
    } else B.enter();
  };
  B.cycle = function (dir) {
    if (!B.active) return;
    const l = ['#remove'].concat(B.list()),
      i = Math.max(0, l.indexOf(B.sel));
    B.sel = l[(i + dir + l.length) % l.length];
    sfx('ui');
    B.renderBar();
  };
  B.renderBar = function () {
    const bar = $('buildbar');
    if (!B.active) {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    bar.innerHTML = '';
    const l = B.list();
    if (B.sel !== '#remove' && l.indexOf(B.sel) < 0) B.sel = l[0] || '#remove';
    const mk = function (id, icon, label, n) {
      const b = U.el(
        'button',
        'bb' + (B.sel === id ? ' sel' : ''),
        '<span class="ico">' +
          icon +
          '</span>' +
          (n != null ? '<span class="cnt">' + n + '</span>' : '') +
          '<span class="nm">' +
          U.esc(label) +
          '</span>'
      );
      b.type = 'button';
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        B.sel = id;
        sfx('ui');
        B.renderBar();
      });
      bar.appendChild(b);
      return b;
    };
    mk('#remove', '🧹', '치우기');
    l.forEach(function (id) {
      const it = NG.item(id);
      mk(id, it.icon, it.name, NG.inv.count(id));
    });
    if (!l.length) bar.appendChild(U.el('span', 'bb-note', '놓을 조각이 없어요. 상점에서 건축 자재나 장식을 사 오세요!'));
    const x = U.el('button', 'bb close', '<span class="ico">✕</span><span class="nm">끝내기</span>');
    x.type = 'button';
    x.addEventListener('click', function (e) {
      e.stopPropagation();
      B.exit();
      sfx('close');
    });
    bar.appendChild(x);
    const cur = bar.querySelector('.sel');
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  NG.events.on('zone:enter', function () {
    B.exit();
  });
  NG.events.on('gain', function () {
    if (B.active) B.renderBar();
  });
})();
