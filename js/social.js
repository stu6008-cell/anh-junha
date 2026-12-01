// 반짝골 일기 — social.js : 우정(하트), 주민 대화 흐름, 선물, 하루 부탁(가져다주기·배달·케이블), 하트 답례품
(function () {
  'use strict';
  const NG = window.NG,
    U = NG.util,
    D = NG.data,
    UI = NG.ui;
  const S = (NG.social = {});
  const pick = arr => U.pick(arr || ['…']);

  S.rs = function (id) {
    const s = NG.state;
    return s.res[id] || (s.res[id] = { pts: 0, talk: 0, gift: 0, got: {}, met: false });
  };
  S.points = id => S.rs(id).pts;
  S.hearts = function (id) {
    const p = (NG.state.res[id] || {}).pts || 0;
    let h = 0;
    for (let i = 0; i < D.heartAt.length; i++) if (p >= D.heartAt[i]) h = i + 1;
    return h;
  };
  S.add = function (id, n) {
    const st = S.rs(id),
      before = S.hearts(id);
    st.pts = Math.max(0, st.pts + n);
    const after = S.hearts(id);
    NG.events.emit('affinity', { resident: id, pts: st.pts, hearts: after, delta: n });
    if (after > before) {
      NG.audio.sfx('heart');
      UI.toast(U.josa(D.residents[id].name, '과', '와') + ' 더 친해졌어요! ' + '♥'.repeat(after) + '♡'.repeat(5 - after), { icon: '💞', ms: 3000 });
    }
    return st.pts;
  };
  S.line = function (id, pool, vars) {
    const r = D.residents[id] || D.keepers[id];
    return U.fill(pick(r.lines[pool] || r.lines.chat), Object.assign({ name: NG.state.name }, vars || {}));
  };
  S.likes = function (id, it) {
    const r = D.residents[id];
    return !!it.lovedByAll || r.likeCats.indexOf(it.cat) >= 0 || r.likeIds.indexOf(it.id) >= 0;
  };

  function contextPool(npc) {
    const r = npc.def,
      h = NG.time.h();
    if (npc.perform && r.lines.perform) return 'perform';
    if (NG.flags.has('lamps') && NG.time.isNight() && r.lines.glow && Math.random() < 0.3) return 'glow';
    if (NG.state.rain && r.lines.rain && Math.random() < 0.5) return 'rain';
    if (Math.random() < 0.3) return 'chat';
    if (h >= 5 && h < 10) return r.lines.morning ? 'morning' : 'chat';
    if (h >= 10 && h < 17) return r.lines.day ? 'day' : 'chat';
    if (h >= 17 && h < 20) return r.lines.evening ? 'evening' : 'chat';
    return r.lines.night ? 'night' : 'chat';
  }

  // ------------------------------------------------------------------ 하루 부탁
  S.availableToday = function (itemId) {
    const it = NG.item(itemId),
      s = NG.state;
    if (it.cat === 'bug') {
      if (it.rain === true && !s.rain) return false;
      if (it.rain === false && s.rain) return false;
      if (it.when === 'night') return false;
      return true;
    }
    if (it.cat === 'fish') {
      if (it.rain && !s.rain) return false;
      if (it.loc === 'deep' && !NG.flags.has('pier')) return false;
      return it.rar === 'c';
    }
    if (it.cat === 'crop') {
      if (NG.inv.has(itemId)) return true;
      const lot = NG.zones.inst.lot;
      let ok = false;
      if (lot)
        lot.objs.forEach(function (o) {
          if (o.k === 'crop' && o.id === itemId && (o.g || 0) >= (o.need || 1)) ok = true;
        });
      return ok;
    }
    return true;
  };
  S.rollDay = function (day) {
    const s = NG.state,
      order = D.residentOrder;
    // 어제 맡은 부탁은 사라짐 (배달 꾸러미 회수)
    const parcels = NG.inv.count('q_parcel');
    if (parcels) NG.inv.remove('q_parcel', parcels);
    s.reqs = { day: day, offers: {}, active: [] };
    const district = NG.zones.inst.district;
    let cables = 0;
    if (district)
      district.objs.forEach(function (o) {
        if (o.k === 'cable') cables++;
      });
    order.forEach(function (id, i) {
      const rnd = U.rng((U.hash(NG.SEED, day, i + 11) * 4294967296) >>> 0),
        r = D.residents[id];
      if (rnd() >= 0.65) {
        s.reqs.offers[id] = null;
        return;
      }
      const roll = rnd();
      let q = null;
      if (roll < 0.2) {
        const others = order.filter(o => o !== id);
        q = { type: 'deliver', to: others[Math.floor(rnd() * others.length)], reward: 150 };
      } else if (roll < 0.4 && cables >= 6) q = { type: 'cable', n: 5, got: 0, reward: 120 };
      if (!q) {
        const pool = r.reqPool.filter(p => S.availableToday(p[0]));
        if (!pool.length) {
          s.reqs.offers[id] = null;
          return;
        }
        const p = pool[Math.floor(rnd() * pool.length)],
          n = p[1] + Math.floor(rnd() * (p[2] - p[1] + 1));
        q = { type: 'fetch', item: p[0], n: n, reward: Math.max(100, Math.round(NG.item(p[0]).sell * n * 1.5)) };
      }
      q.from = id;
      q.key = day + ':' + id;
      q.taken = false;
      s.reqs.offers[id] = q;
    });
  };
  S.canComplete = function (q) {
    if (q.type === 'fetch') return NG.inv.count(q.item) >= q.n;
    if (q.type === 'cable') return (q.got || 0) >= q.n;
    return false;
  };
  S.describe = function (q) {
    if (q.type === 'fetch') {
      const it = NG.item(q.item);
      return {
        text: it.icon + ' ' + it.name + ' ' + q.n + '개 가져다주기',
        progress: '가방에 ' + Math.min(NG.inv.count(q.item), q.n) + ' / ' + q.n + (S.canComplete(q) ? ' — 이제 전해 주러 가요!' : '')
      };
    }
    if (q.type === 'cable')
      return {
        text: '🪢 골목의 엉킨 케이블 ' + q.n + '개 뽑기',
        progress: (q.got || 0) + ' / ' + q.n + (S.canComplete(q) ? ' — 다 했어요! 돌아가서 알려 주세요.' : '')
      };
    const to = D.residents[q.to];
    return {
      text: '📦 ' + to.name + '에게 꾸러미 전하기',
      progress: to.name + '의 활동 시간: ' + to.hours[0] + '시 ~ ' + (to.hours[1] === 24 ? '자정' : to.hours[1] + '시')
    };
  };
  S.marker = function (id) {
    const s = NG.state,
      act = s.reqs.active;
    for (let i = 0; i < act.length; i++) {
      const q = act[i];
      if ((q.from === id && q.type !== 'deliver' && S.canComplete(q)) || (q.type === 'deliver' && q.to === id)) return '✔';
    }
    const off = s.reqs.offers[id];
    if (off && !off.taken) return '!';
    const st = s.res[id],
      h = S.hearts(id);
    if (st && ((h >= 2 && !st.got[2]) || (h >= 4 && !st.got[4]) || (h >= 5 && !st.got[5]))) return '♥';
    return null;
  };
  function reqText(q) {
    const from = q.from;
    if (q.type === 'fetch') return S.line(from, 'reqFetch', { item: NG.item(q.item).name, n: q.n });
    if (q.type === 'cable') return S.line(from, 'reqCable');
    return S.line(from, 'reqDeliver', { to: D.residents[q.to].name });
  }
  async function finish(q, viaId) {
    const s = NG.state,
      i = s.reqs.active.indexOf(q);
    if (i >= 0) s.reqs.active.splice(i, 1);
    NG.wallet.add('lumen', q.reward, 'request');
    NG.audio.sfx('coin');
    s.stats.requests++;
    UI.toast('부탁 완료! +' + U.lum(q.reward), { icon: '📋' });
    S.add(q.from, 3);
    NG.events.emit('request:done', { resident: q.from, req: q, reward: q.reward, via: viaId || q.from });
  }
  async function offerFlow(id) {
    const s = NG.state,
      q = s.reqs.offers[id];
    if (!q || q.taken) return;
    const ok = await UI.choice(
      id,
      reqText(q),
      [
        { label: '들어줄게!', sub: '보상 ' + U.lum(q.reward) + ' · ♥+3', value: true },
        { label: '다음에…', value: false }
      ],
      { cancel: 1 }
    );
    if (!ok) {
      await UI.say(id, S.line(id, 'reqDecline'));
      return;
    }
    if (s.reqs.active.length >= 3) {
      await UI.say(null, '부탁은 한 번에 3개까지만 맡을 수 있어요. 맡은 일부터 끝내고 다시 와요.');
      return;
    }
    if (q.type === 'deliver') {
      if (!NG.inv.canAdd('q_parcel', 1)) {
        await UI.say(null, '가방이 가득 차서 꾸러미를 받을 수 없어요.');
        return;
      }
      NG.inv.add('q_parcel', 1, 'request');
    }
    q.taken = true;
    q.got = 0;
    s.reqs.active.push(q);
    NG.audio.sfx('pickup');
    NG.events.emit('request:accept', { resident: id, req: q });
    await UI.say(id, S.line(id, 'reqAccept'));
    if (q.type === 'fetch' && S.canComplete(q)) {
      await UI.say(null, '어라, 마침 가방에 있다! 다시 말을 걸어 건네주자.');
    }
  }
  async function heartGifts(id) {
    const st = S.rs(id),
      r = D.residents[id],
      h = S.hearts(id);
    for (const lv of [2, 4, 5]) {
      if (h < lv || st.got[lv]) continue;
      const g = r.gifts[lv];
      if (!g) {
        st.got[lv] = true;
        continue;
      }
      if (g.items && !g.items.every(e => NG.inv.canAdd(e[0], e[1]))) {
        await UI.say(null, '(' + r.name + '의 답례품을 받으려는데 가방이 가득 찼다. 가방을 비우고 다시 말을 걸자.)');
        return;
      }
      await UI.say(id, S.line(id, 'heart' + lv));
      st.got[lv] = true;
      NG.audio.sfx('heart');
      if (g.items)
        g.items.forEach(function (e) {
          NG.inv.add(e[0], e[1], 'gift');
          const it = NG.item(e[0]);
          UI.card({ icon: it.icon, title: it.name + (e[1] > 1 ? ' ×' + e[1] : ''), sub: r.name + '의 답례품', badge: '선물' });
        });
      if (g.lumen) {
        NG.wallet.add('lumen', g.lumen, 'gift');
        UI.card({ icon: '💰', title: U.lum(g.lumen), sub: r.name + '의 답례', badge: '선물' });
      }
      if (g.key) {
        NG.inv.add(g.key, 1, 'gift');
        const it = NG.item(g.key);
        UI.card({ icon: it.icon, title: it.name, sub: it.desc, badge: '특전', ms: 4200 });
      }
      NG.events.emit('heartgift', { resident: id, level: lv });
    }
  }
  async function giftFlow(id) {
    const st = S.rs(id),
      s = NG.state,
      r = D.residents[id];
    if (st.gift === s.day) {
      await UI.say(id, S.line(id, 'gifted'));
      return;
    }
    const itemId = await UI.pickItem({
      title: r.name + '에게 줄 선물',
      icon: '🎁',
      filter: it => it.cat !== 'quest' && !it.key,
      empty: '선물할 물건이 없어요.',
      note: '하루에 한 번 선물할 수 있어요.' + (S.hearts(id) >= 1 ? ' 💡 ' + r.likeHint : '')
    });
    if (!itemId) return;
    const it = NG.item(itemId),
      liked = S.likes(id, it);
    NG.inv.remove(itemId, 1);
    st.gift = s.day;
    s.stats.gifts++;
    await UI.say(id, S.line(id, liked ? 'like' : 'ok'));
    S.add(id, it.giftBonus || (liked ? 2 : 1));
    NG.events.emit('gift', { resident: id, item: itemId, liked: liked });
  }

  // ------------------------------------------------------------------ 대화 본체
  S.talk = async function (npc) {
    const id = npc.id,
      r = D.residents[id];
    if (!r) return;
    const s = NG.state,
      st = S.rs(id);
    let first = false;
    if (!st.met) {
      st.met = true;
      first = true;
      await UI.say(id, S.line(id, 'hello'));
    } else if (st.talk !== s.day) {
      first = true;
      await UI.say(id, S.line(id, contextPool(npc)));
    }
    if (first) {
      st.talk = s.day;
      s.stats.talks++;
      S.add(id, 1);
    }
    NG.events.emit('talk', { resident: id, first: first });
    await heartGifts(id);
    // 나에게 온 배달
    const del = s.reqs.active.filter(q => q.type === 'deliver' && q.to === id)[0];
    if (del && NG.inv.has('q_parcel')) {
      NG.inv.remove('q_parcel', 1);
      await UI.say(id, S.line(id, 'parcel', { from: D.residents[del.from].name }));
      await finish(del, id);
      S.add(id, 1);
      await heartGifts(id);
      return;
    }
    // 내가 맡긴 부탁 완료
    const mine = s.reqs.active.filter(q => q.from === id && q.type !== 'deliver')[0];
    if (mine && S.canComplete(mine)) {
      if (mine.type === 'fetch') NG.inv.remove(mine.item, mine.n);
      await UI.say(id, S.line(id, 'reqDone'));
      await finish(mine, id);
      await heartGifts(id);
      return;
    }
    const offer = s.reqs.offers[id],
      opts = [];
    if (offer && !offer.taken) opts.push({ label: '📋 부탁 들어 보기', value: 'req' });
    if (mine || s.reqs.active.some(q => q.from === id)) opts.push({ label: '📋 맡은 부탁 확인', value: 'remind' });
    opts.push({ label: '💬 이야기하기', value: 'chat' }, { label: '🎁 선물하기', value: 'gift' }, { label: '👋 또 봐!', value: 'bye' });
    const v = await UI.choice(null, U.josa(r.name, '과', '와') + ' 무엇을 할까?', opts, { cancel: opts.length - 1 });
    if (v === 'req') await offerFlow(id);
    else if (v === 'remind') {
      const q = s.reqs.active.filter(x => x.from === id)[0],
        d = S.describe(q);
      await UI.say(id, S.line(id, 'reqRemind'));
      await UI.say(null, d.text + ' (' + d.progress + ')');
    } else if (v === 'chat') await UI.say(id, S.line(id, npc.perform ? 'perform' : Math.random() < 0.6 ? 'chat' : contextPool(npc)));
    else if (v === 'gift') {
      await giftFlow(id);
      await heartGifts(id);
    }
  };

  // 케이블 부탁 진행
  NG.events.on('gain', function (e) {
    if (e.id !== 'm_cable' || e.source !== 'pull' || !NG.state) return;
    NG.state.reqs.active.forEach(function (q) {
      if (q.type !== 'cable' || q.got >= q.n) return;
      q.got += e.n;
      if (q.got >= q.n) UI.toast('케이블 ' + q.n + '개 완료! ' + D.residents[q.from].name + '에게 알려 주자.', { icon: '🪢', ms: 3000 });
    });
  });
})();
