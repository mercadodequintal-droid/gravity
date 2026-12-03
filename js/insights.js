// Painel v2 (aprovado em 27/11, item 29): dados que o app manda para o painel do dono, calculados no celular.
// - train(): uso e treino (vai em stats/{uid} se "Compartilhar dados de treino" estiver ligado).
// - health(): saúde, corpo e pagamento (vai em health/{uid} só se a pessoa ligar "Compartilhar dados de saúde").
// Nunca vão: fotos, observações e textos escritos pela pessoa (desculpas próprias, notas).
// Os cruzamentos são feitos no painel, juntando estes resumos de todas as contas.
(function () {
  'use strict';
  const S = () => Store.state, D = 864e5;
  const safe = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch (e) { return d; } };
  const r1 = (v) => Math.round(v * 10) / 10;
  const work = (x) => x.done && !x.sub && !x.warm;
  const doneSessions = () => S().sessions.filter((x) => !x.demo && x.sets.some((y) => y.done)).sort((a, b) => a.start - b.start);
  const exName = (id) => safe(() => Store.exercise(id).nome, id);
  const top = (m, n) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n || 5);

  // Contadores que o app passou a guardar na v0.55 (cancelados, séries +/−, trocas, pulos, ressuscitados).
  function count(k, exId, n) {
    const s = S(); s.counters = s.counters || {};
    s.counters[k] = (s.counters[k] || 0) + (n || 1);
    if (exId) { const m = (s.counters[k + 'Ex'] = s.counters[k + 'Ex'] || {}); m[exId] = (m[exId] || 0) + 1; }
  }

  function train() {
    const s = S(), st = s.settings, ss = doneSessions(), now = Date.now();
    const c = s.counters || {};
    // semanas (12), dias da semana, horas
    const weeks = Store.weeksBack(12).map((w) => ss.filter((x) => x.date >= w.startISO && x.date <= w.endISO).length);
    const dow = [0, 0, 0, 0, 0, 0, 0], hours = new Array(24).fill(0);
    ss.slice(-150).forEach((x) => { dow[new Date(x.start).getDay()]++; hours[new Date(x.start).getHours()]++; });
    const fin = ss.filter((x) => x.end);
    const avgMin = fin.length ? Math.round(fin.reduce((a, x) => a + Store.sessionDuration(x), 0) / fin.length) : 0;
    const setsOf = (x) => x.sets.filter(work).length;
    const avgSets = ss.length ? r1(ss.reduce((a, x) => a + setsOf(x), 0) / ss.length) : 0;
    const avgVol = ss.length ? Math.round(ss.reduce((a, x) => a + Store.sessionVolume(x), 0) / ss.length) : 0;
    // exercícios mais feitos (sessões)
    const exc = {}; ss.forEach((x) => [...new Set(x.sets.filter(work).map((y) => y.exId))].forEach((id) => { exc[id] = (exc[id] || 0) + 1; }));
    // esforço (RIR): parte das séries com resposta que foram "no limite" (0–1 rep sobrando)
    const rirs = []; ss.slice(-40).forEach((x) => x.sets.forEach((y) => { if (work(y) && y.rir != null) rirs.push(y.rir); }));
    const limit = rirs.length ? r1(rirs.filter((v) => v <= 1).length / rirs.length * 100) : null;
    // progressão de carga em 4 semanas nos 3 exercícios mais feitos no período
    const from = Store.iso(Store.addDays(Store.today(), -28)), mid = Store.iso(Store.addDays(Store.today(), -14));
    const recent = ss.filter((x) => x.date >= from), rc = {};
    recent.forEach((x) => x.sets.filter(work).forEach((y) => { rc[y.exId] = (rc[y.exId] || 0) + 1; }));
    const prog = top(rc, 3).map(([id]) => {
      const kg = (a, b) => Math.max(0, ...recent.filter((x) => x.date >= a && x.date < b).flatMap((x) => x.sets.filter((y) => work(y) && y.exId === id).map((y) => Number(y.kg) || 0)));
      const a = kg(from, mid), b = kg(mid, '9999');
      return a > 0 && b > 0 ? (b - a) / a * 100 : null;
    }).filter((v) => v != null);
    const progression = prog.length ? r1(prog.reduce((a, b) => a + b, 0) / prog.length) : null;
    // recordes
    let lastRec = null;
    for (let i = ss.length - 1; i >= 0 && !lastRec; i--) { const r = safe(() => Store.sessionRecords(ss[i]), []); if (r.length) lastRec = { ex: exName(r[0].exId), kg: r[0].kg, date: ss[i].date }; }
    const str = safe(() => Analytics.strength(), {});
    const lifts = (str.lifts || []).filter((l) => l.e1rm).map((l) => ({ nome: l.nome || l.id, e1rm: Math.round(l.e1rm) }));
    const sk = safe(() => Store.weekStreak(), { cur: 0, best: 0 });
    const medals = safe(() => Analytics.earned().size, 0), medalsTotal = safe(() => Analytics.MEDALS.length, 0);
    // plano
    const p = Store.activePlan(), wk = p ? Store.planWeek(p) : null;
    const days = p ? new Set(p.workouts.flatMap((w) => w.days || [])).size : 0;
    // Extrato de desculpas (só categorias; texto escrito pela pessoa vira "Outra")
    const ex = s.excuse || { list: {} }, why = {}, byDow = {};
    Object.entries(ex.list || {}).forEach(([d, r]) => {
      if (!r || r.t !== 'exc') return;
      const k = r.c ? 'outra' : r.r || 'skip'; why[k] = (why[k] || 0) + 1;
      const w = new Date(d + 'T12:00:00').getDay(); byDow[w] = byDow[w] || {}; byDow[w][k] = (byDow[w][k] || 0) + 1;
    });
    const now0 = new Date(), mth = safe(() => Excuse.month(now0.getFullYear(), now0.getMonth()), null);
    const nec = safe(() => Necro.status(), null) || [];
    const weak = safe(() => Weak.analyze().slice(0, 3).map((w) => w.titulo), []);
    const hb = (h) => (h < 12 ? 'manha' : h < 18 ? 'tarde' : 'noite');
    const bucket = { manha: 0, tarde: 0, noite: 0 }; hours.forEach((n, h) => { bucket[hb(h)] += n; });
    return {
      v: 2, weeks, dow, hours, avgMin, avgSets, avgVol,
      streak: sk.cur, streakBest: sk.best, level: 1 + Math.floor(ss.length / 10), medals, medalsTotal,
      records: safe(() => Analytics.recordCount(), 0), lastRecord: lastRec,
      power: str.power != null ? str.power : null, strength: str.level || null, lifts,
      topEx: top(exc, 8).map(([id, n]) => [exName(id), n]),
      counters: { cancel: c.cancel || 0, setAdd: c.setAdd || 0, setDel: c.setDel || 0, swap: c.swap || 0, skip: c.skip || 0, revived: c.revived || 0 },
      topSwap: top(c.swapEx || {}, 5).map(([id, n]) => [exName(id), n]), topSkip: top(c.skipEx || {}, 5).map(([id, n]) => [exName(id), n]),
      effortLimit: limit, effortN: rirs.length, progression,
      planGoal: p ? p.goal || '' : '', planDays: days, planWorkouts: p ? p.workouts.length : 0, planStart: p ? p.startDate : null,
      sport: p && p.objetivo && p.objetivo.sport ? p.objetivo.sport : '',
      excuses: { why, byDow, faltas: Object.values(why).reduce((a, b) => a + b, 0), presence: mth && mth.total ? mth.pres : null },
      necro: { dead: nec.filter((x) => x.st === 'morto').length, grave: nec.filter((x) => x.st === 'atrof').length, weak: nec.filter((x) => x.st === 'fraco').length, revived: c.revived || 0 },
      weakPoints: weak,
      settings: { theme: st.theme || 'dourado', voice: safe(() => Voice.cfg().on, false), reminder: st.reminder ? st.reminderTime : '', splash: st.splash !== false, checkin: st.checkin !== false, askRir: st.askRir !== false, rangeMode: st.rangeMode || 'ask', weekStart: st.weekStart, rest: st.restDefault, inc: st.incKg, bar: st.bar, extrato: st.excAsk !== false, necro: st.necro !== false, askSets: st.askSets !== false, backupPhotos: !!st.backupPhotos },
      featuresX: {
        extrato: Object.keys(ex.list || {}).length > 0, necroAba: false, fotos: safe(() => Store.photos().length, 0),
        excluirSerie: (c.setDel || 0) > 0, adicionarSerie: (c.setAdd || 0) > 0, trocar: (c.swap || 0) > 0, pular: (c.skip || 0) > 0,
        testes: (s.tests || []).length, esporte: !!(p && p.objetivo && p.objetivo.sport), pagamentoInformado: !!(ex.pay),
      },
      hourBucket: Object.entries(bucket).sort((a, b) => b[1] - a[1])[0][1] ? Object.entries(bucket).sort((a, b) => b[1] - a[1])[0][0] : '',
      shareHealth: !!st.shareHealth, sinceFirst: ss.length ? Math.round((now - ss[0].start) / D) : 0,
    };
  }

  function health() {
    const s = S(), b = s.body || { entries: [] }, now = Date.now();
    const E = b.entries.slice().sort((x, y) => (x.date < y.date ? -1 : 1));
    const weight = E.filter((e) => e.peso != null).slice(-20).map((e) => [e.date, e.peso]);
    const meas = {};
    (Store.MEASURES || []).forEach(([k]) => { if (k === 'peso') return; const l = E.filter((e) => e[k] != null); if (l.length) meas[k] = [l[0][k], l[l.length - 1][k], l[0].date, l[l.length - 1].date]; });
    const since = Store.iso(Store.addDays(Store.today(), -90));
    const pains = {}; (s.pain || []).filter((p) => p.date >= since).forEach((p) => { const k = (p.where || 'Outro') + ' · ' + (p.exId ? exName(p.exId) : '—'); pains[k] = (pains[k] || 0) + 1; });
    const rehab = {}; Object.entries((s.rehab || {}).regions || {}).forEach(([r, v]) => { const sc = v.scores || []; rehab[r] = { phase: v.phase || 1, mode: v.mode, start: v.start, first: sc.length ? sc[0].v : null, last: sc.length ? sc[sc.length - 1].v : null }; });
    const ss = doneSessions().filter((x) => x.checkin);
    const avg = (k) => (ss.length ? r1(ss.reduce((a, x) => a + (Number(x.checkin[k]) || 0), 0) / ss.length) : null);
    const recs = (x) => safe(() => Store.sessionRecords(x).length, 0);
    const good = ss.filter((x) => x.checkin.sono === 2), bad = ss.filter((x) => x.checkin.sono === 0);
    const ex = s.excuse || {}, pay = ex.pay || null;
    const mth = safe(() => { const n = new Date(); return Excuse.month(n.getFullYear(), n.getMonth()); }, null);
    return {
      v: 2, updatedAt: now, weight, goal: b.goal || null, goalDate: b.goalDate || null, meas,
      pains: top(pains, 10), painTotal: Object.values(pains).reduce((a, x) => a + x, 0), rehab,
      checkin: { n: ss.length, sono: avg('sono'), energia: avg('energia'), dor: avg('dor'), badDays: ss.filter((x) => x.checkin.adj).length,
        good: [good.length, good.reduce((a, x) => a + recs(x), 0)], bad: [bad.length, bad.reduce((a, x) => a + recs(x), 0)] },
      pay: pay ? { v: pay.v, kind: pay.kind, cpt: mth && mth.feitos ? Math.round(pay.v / mth.feitos * 100) / 100 : null } : ex.noPay ? { none: true } : null,
    };
  }

  // ---------- v0.56 (painel v3, item 36): detalhe do treino ----------
  // Vai junto em stats/{uid} (campo "d") e, sem nome e e-mail, em anon/{uid} (nível "Sem nomes" dos sócios).
  // Tudo é calculado do que o app já guarda; nada novo é perguntado. Nunca vão fotos nem textos escritos.
  const e1 = (kg, reps) => (Number(kg) || 0) * (1 + (Number(reps) || 0) / 30);
  function detail() {
    const s = S(), st = s.settings, ss = doneSessions();
    const hm = (t) => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
    // cada treino (últimos 150): [data, minuto do dia, duração, letra, séries feitas, planejadas, volume, sensação, RIR médio, descanso real médio, descanso configurado médio, recordes, pulados]
    const sessions = ss.slice(-150).map((x) => {
      const fw = safe(() => Store.findWorkout(x.workoutId), null), items = fw ? fw.workout.items : [];
      const planned = items.reduce((a, it) => a + (Number(it.sets) || 0), 0);
      const ws = x.sets.filter(work), rir = ws.filter((y) => y.rir != null).map((y) => y.rir);
      const rest = ws.filter((y) => y.rest > 0).map((y) => y.rest);
      const cfg = items.filter((it) => it.rest > 0).map((it) => it.rest);
      return [x.date, hm(x.start), x.end ? Store.sessionDuration(x) : 0, fw ? fw.workout.letter : '', ws.length, planned, Math.round(Store.sessionVolume(x)), x.feel || 0,
        rir.length ? r1(rir.reduce((a, b) => a + b, 0) / rir.length) : null, rest.length ? Math.round(rest.reduce((a, b) => a + b, 0) / rest.length) : null,
        cfg.length ? Math.round(cfg.reduce((a, b) => a + b, 0) / cfg.length) : null, safe(() => Store.sessionRecords(x).length, 0), (x.skipped || []).length];
    });
    // calendário: dias treinados nos últimos 365 dias
    const since = Store.iso(Store.addDays(Store.today(), -365));
    const days = [...new Set(ss.filter((x) => x.date >= since).map((x) => x.date))];
    // evolução de carga: 8 exercícios mais feitos, melhor série por semana (16 semanas): [início da semana, kg, reps, 1RM]
    const wk = Store.weeksBack(16), cnt = {};
    ss.forEach((x) => x.sets.filter(work).forEach((y) => { cnt[y.exId] = (cnt[y.exId] || 0) + 1; }));
    const load = top(cnt, 8).map(([id]) => ({ ex: exName(id), w: wk.map((w) => {
      let best = null;
      ss.filter((x) => x.date >= w.startISO && x.date <= w.endISO).forEach((x) => x.sets.filter((y) => work(y) && y.exId === id && Number(y.kg) > 0).forEach((y) => { const v = e1(y.kg, y.reps); if (!best || v > best[3]) best = [w.startISO, Number(y.kg), Number(y.reps) || 0, Math.round(v)]; }));
      return best;
    }).filter(Boolean) })).filter((x) => x.w.length);
    // séries por músculo, por semana (8 semanas)
    const muscles = {};
    Store.weeksBack(8).forEach((w, i) => { const m = safe(() => Analytics.setsByRegion(w.startISO, w.endISO), {}); Object.keys(m).forEach((k) => { (muscles[k] = muscles[k] || new Array(8).fill(0))[i] = r1(m[k]); }); });
    // recordes com data (últimos 40)
    const records = [];
    ss.slice(-120).forEach((x) => safe(() => Store.sessionRecords(x), []).forEach((r) => records.push([x.date, exName(r.exId), r.kg, r.prev])));
    // plano ativo completo
    const p = Store.activePlan();
    const plan = p ? { name: p.name, goal: p.goal || '', weeks: p.weeks || 0, start: p.startDate, workouts: p.workouts.map((w) => ({ l: w.letter, n: w.name, days: w.days || [], items: w.items.map((it) => [exName(it.exId), it.sets, it.reps, it.kg, it.rest, it.tech ? it.tech.id || it.tech.type || 'tec' : '', it.group ? it.group.type : '']) })) } : null;
    // trocas e pulos por exercício, técnicas usadas
    const c = s.counters || {}, tech = {};
    ss.forEach((x) => x.sets.forEach((y) => { if (y.sub && y.done) { const k = y.label || 'extra'; tech[k] = (tech[k] || 0) + 1; } }));
    // testes físicos, conquistas, necrotério por músculo, desculpas por dia (90 dias; texto próprio vira "outra")
    const tests = (s.tests || []).slice(-60).map((t) => [t.date, t.test, t.v]);
    const medals = safe(() => [...Analytics.earned()], []);
    const necro = (safe(() => Necro.status(), null) || []).map((x) => [x.id, x.days, x.st]);
    const ex90 = Store.iso(Store.addDays(Store.today(), -90)), excuse = [];
    Object.entries((s.excuse || {}).list || {}).forEach(([d, r]) => { if (d >= ex90 && r) excuse.push([d, r.t === 'exc' ? (r.c ? 'outra' : r.r || 'skip') : r.t]); });
    const photos = {}; safe(() => Store.photos(), []).forEach((f) => { photos[f.pose] = (photos[f.pose] || 0) + 1; });
    const keep = ['askSets', 'necro', 'restDefault', 'restStep', 'incKg', 'weekStart', 'sound', 'vibrate', 'suggest', 'colorPhotos', 'splash', 'bar', 'askRir', 'reminder', 'reminderTime', 'checkin', 'autoBackup', 'restSwap', 'rangeMode', 'theme', 'bodyType', 'backupPhotos', 'photoBlur', 'photoHide', 'excAsk', 'excMonthly', 'shareTrain', 'shareHealth'];
    const settings = {}; keep.forEach((k) => { if (st[k] !== undefined) settings[k] = st[k]; });
    const weak = s.weak ? { at: s.weak.at, regions: s.weak.regions || [], seen: !!s.weak.seen } : null;
    return { v: 3, sessions, days, load, muscles, records: records.slice(-40), plan, swapEx: top(c.swapEx || {}, 10).map(([id, n]) => [exName(id), n]), skipEx: top(c.skipEx || {}, 10).map(([id, n]) => [exName(id), n]), tech, tests, medals, necro, excuse, photos, settings, weak };
  }
  // Saúde detalhada (vai junto em health/{uid}, só com a autorização de saúde).
  function healthDetail() {
    const s = S(), E = ((s.body || {}).entries || []).slice().sort((x, y) => (x.date < y.date ? -1 : 1));
    const keys = (Store.MEASURES || []).map(([k]) => k);
    const body = E.slice(-200).map((e) => { const o = { d: e.date }; keys.forEach((k) => { if (e[k] != null) o[k] = e[k]; }); return o; });
    const checkins = doneSessions().filter((x) => x.checkin).slice(-120).map((x) => [x.date, x.checkin.sono, x.checkin.energia, x.checkin.dor, x.checkin.adj || 0]);
    const y1 = Store.iso(Store.addDays(Store.today(), -365));
    const pains = (s.pain || []).filter((p) => p.date >= y1).slice(-150).map((p) => [p.date, p.where || 'Outro', p.exId ? exName(p.exId) : '', p.level != null ? p.level : null]);
    const rehab = {}; Object.entries((s.rehab || {}).regions || {}).forEach(([r, v]) => { rehab[r] = { start: v.start, mode: v.mode, phase: v.phase || 1, scores: (v.scores || []).map((x) => [x.date, x.v]) }; });
    return { body, checkins, pains, rehab };
  }

  // Pedido de consentimento (uma vez, para quem tem conta). Saúde vem desligada.
  function consentSheet(done) {
    const st = S().settings;
    let train = st.shareTrain !== false, hl = !!st.shareHealth;
    UI.sheet({
      render: () => `<h3>Ajude a melhorar o Gravity</h3><div class="desc">Para entender o que funciona, o responsável pelo Gravity e os sócios que ele autorizar podem ver os seus dados de treino, ligados à sua conta (alguns sócios veem só números, sem o seu nome). Escolha o que compartilhar:</div>
        <div class="switch-row" data-a="t"><div class="grow"><div>Compartilhar dados de treino</div><div class="small muted">Treinos, exercícios, recordes, funções que você usa, horários</div></div><div class="switch ${train ? 'on' : ''}"></div></div>
        <div class="switch-row" data-a="h"><div class="grow"><div>Compartilhar dados de saúde</div><div class="small muted">Peso, medidas e meta · dores e fisioterapia · sono e energia do check-in · quanto paga para treinar</div></div><div class="switch ${hl ? 'on' : ''}"></div></div>
        <div class="small muted" style="margin:10px 2px 0">Fotos e textos que você escreve nunca são enviados. Dá para mudar quando quiser em Configurações › Seus dados; ao desligar a saúde, o que já foi enviado é apagado.</div>
        <div class="fs-btns"><button class="btn ghost" data-a="pol">Ler política</button><button class="btn lime" data-a="ok">Salvar escolha</button></div>`,
      actions: {
        t: () => { train = !train; UI.sheetRefresh(); },
        h: () => { hl = !hl; UI.sheetRefresh(); },
        pol: () => { UI.closeSheet(); setTimeout(() => { try { UI.push(Screens.LegalDoc('privacidade')); } catch (e) { UI.toast('Abra em Configurações › App › Informações'); } }, 300); },
        ok: () => { setShare(train, hl); st.consentAt = Date.now(); st.consentV = '1.2'; Store.save(); UI.closeSheet(); UI.toast('Escolha salva'); done && done(); },
      },
    });
  }
  function setShare(train, hl) {
    const st = S().settings, wasH = !!st.shareHealth, wasT = st.shareTrain !== false;
    st.shareTrain = !!train; st.shareHealth = !!hl; Store.save();
    if (window.Cloud && Cloud.consentChanged && (wasH !== !!hl || wasT !== !!train)) Cloud.consentChanged();
  }
  // Mostra o pedido uma vez para quem tem conta (chamado na tela inicial).
  function maybeAsk() {
    const st = S().settings;
    // v0.56: a Política 1.2 trouxe os sócios e mais detalhes do treino; quem já respondeu antes vê o pedido mais uma vez.
    if ((st.consentAt && st.consentV === '1.2') || !window.Cloud || !Cloud.state().uid) return;
    setTimeout(() => { if (!document.querySelector('.sheet-wrap.open')) consentSheet(); }, 1200);
  }

  window.Insights = { train, health, detail, healthDetail, count, consentSheet, setShare, maybeAsk };
})();
