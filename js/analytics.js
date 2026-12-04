// Cálculos derivados do histórico: músculos e volume ideal, recuperação, recordes,
// conquistas, calendário, anilhas e aquecimento. Nada aqui pede dados ao usuário.
(function () {
  'use strict';
  const S = () => Store.state;
  const HOUR = 3600000;

  // ---------- músculos ----------
  // Regiões do mapa muscular, com a faixa de séries semanais recomendada.
  const REGIONS = [
    { id: 'peitoral', nome: 'Peitoral', alvo: [10, 20] },
    { id: 'ombros', nome: 'Ombros', alvo: [10, 20] },
    { id: 'biceps', nome: 'Bíceps', alvo: [8, 16] },
    { id: 'triceps', nome: 'Tríceps', alvo: [8, 16] },
    { id: 'antebracos', nome: 'Antebraços', alvo: [4, 12] },
    { id: 'abdomen', nome: 'Abdômen', alvo: [6, 16] },
    { id: 'trapezio', nome: 'Trapézio', alvo: [6, 16] },
    { id: 'dorsais', nome: 'Dorsais', alvo: [10, 20] },
    { id: 'meio', nome: 'Meio das costas', alvo: [8, 16] },
    { id: 'lombar', nome: 'Lombar', alvo: [3, 10] },
    { id: 'gluteos', nome: 'Glúteos', alvo: [8, 16] },
    { id: 'quadriceps', nome: 'Quadríceps', alvo: [10, 20] },
    { id: 'posteriores', nome: 'Posteriores', alvo: [8, 16] },
    { id: 'panturrilhas', nome: 'Panturrilhas', alvo: [8, 16] },
  ];
  const BY_NAME = { 'peitoral': 'peitoral', 'ombros': 'ombros', 'bíceps': 'biceps', 'tríceps': 'triceps', 'antebraços': 'antebracos', 'abdômen': 'abdomen', 'trapézio': 'trapezio',
    'dorsais': 'dorsais', 'meio das costas': 'meio', 'lombar': 'lombar', 'glúteos': 'gluteos', 'quadríceps': 'quadriceps', 'posteriores de coxa': 'posteriores', 'panturrilhas': 'panturrilhas',
    'adutores': 'quadriceps', 'abdutores': 'gluteos', 'pescoço': 'trapezio' };
  const BY_GROUP = { 'Peito': 'peitoral', 'Costas': 'dorsais', 'Ombros': 'ombros', 'Bíceps': 'biceps', 'Tríceps': 'triceps', 'Pernas': 'quadriceps', 'Posterior': 'posteriores',
    'Glúteos': 'gluteos', 'Panturrilha': 'panturrilhas', 'Trapézio': 'trapezio', 'Abdômen': 'abdomen', 'Cardio': null, 'Outro': null };

  // Peso de cada região para um exercício: principal = 1 série, auxiliar = 0,5.
  function musclesOf(ex) {
    const out = {};
    (ex.musculos || []).forEach((m) => { const r = BY_NAME[m]; if (r) out[r] = 1; });
    (ex.secundarios || []).forEach((m) => { const r = BY_NAME[m]; if (r && !out[r]) out[r] = 0.5; });
    if (!Object.keys(out).length && BY_GROUP[ex.grupo]) out[BY_GROUP[ex.grupo]] = 1;
    return out;
  }
  const workSet = (x) => x.done && !x.sub && !x.warm;

  // Séries por região num período (padrão: semana atual).
  function setsByRegion(fromISO, toISO) {
    const r = Store.weekRange();
    fromISO = fromISO || r.startISO; toISO = toISO || r.endISO;
    const out = {}; REGIONS.forEach((g) => { out[g.id] = 0; });
    S().sessions.filter((s) => s.date >= fromISO && s.date <= toISO).forEach((s) => s.sets.filter(workSet).forEach((x) => {
      const m = musclesOf(Store.exercise(x.exId));
      Object.keys(m).forEach((k) => { out[k] += m[k]; });
    }));
    return out;
  }
  // Meta semanal de séries de cada região: a da pessoa (settings.muscleTargets) ou a faixa padrão.
  function target(id) {
    const t = (S().settings.muscleTargets || {})[id];
    const g = REGIONS.find((x) => x.id === id);
    return t && t.length === 2 ? t : g.alvo;
  }
  const customTarget = (id) => !!(S().settings.muscleTargets || {})[id];
  // Situação de cada região em relação à meta.
  function volumeStatus(sets) {
    return REGIONS.map((g) => {
      const n = Math.round(sets[g.id] * 2) / 2, alvo = target(g.id);
      const st = n === 0 ? 'zero' : n < alvo[0] ? 'pouco' : n > alvo[1] ? 'alto' : 'ideal';
      return { id: g.id, nome: g.nome, n, alvo, st, custom: customTarget(g.id) };
    });
  }
  // Séries por semana que o plano ativo prevê para cada região (cada treino conta uma vez por dia marcado).
  function plannedByRegion(plan) {
    const out = {}; REGIONS.forEach((g) => { out[g.id] = 0; });
    if (!plan) return out;
    plan.workouts.forEach((w) => {
      const times = Math.max(1, (w.days || []).length);
      w.items.forEach((it) => {
        const ex = Store.exercise(it.exId); if (!ex || ex.tipo === 'tempo') return;
        const m = musclesOf(ex);
        Object.keys(m).forEach((k) => { out[k] += m[k] * (Number(it.sets) || 0) * times; });
      });
    });
    return out;
  }
  // Alertas diretos ("Posterior: 4 de 10 séries"): só músculos que o plano treina ou com meta escolhida
  // pela pessoa. Abaixo da meta mínima ou acima da máxima, do maior desvio para o menor.
  function volumeAlerts() {
    const plan = Store.activePlan(), planned = plannedByRegion(plan);
    return volumeStatus(setsByRegion())
      .filter((r) => planned[r.id] > 0 || r.custom)
      .filter((r) => r.n < r.alvo[0] || r.n > r.alvo[1])
      .map((r) => Object.assign(r, { gap: r.n < r.alvo[0] ? (r.alvo[0] - r.n) / r.alvo[0] : (r.n - r.alvo[1]) / r.alvo[1], low: r.n < r.alvo[0] }))
      .sort((a, b) => b.gap - a.gap);
  }

  // Equilíbrio entre lados opostos, contado por tipo de movimento (séries de trabalho):
  // empurrar = músculo principal peitoral, ou ombros + tríceps (desenvolvimentos, paralelas);
  // puxar = principal dorsais ou meio das costas; quadríceps × posterior pelo músculo principal.
  const PAIRS = [
    { id: 'pp', a: 'Empurrar', b: 'Puxar', max: 1.5,
      fixA: 'inclua mais remadas e puxadas', fixB: 'inclua mais supinos e flexões', why: 'Empurrar muito mais do que puxar é uma causa comum de ombro projetado para frente e dor no ombro.' },
    { id: 'qp', a: 'Quadríceps', b: 'Posterior', max: 2,
      fixA: 'inclua mais stiff, mesa flexora ou nórdico', fixB: 'inclua mais agachamento, leg press ou extensora', why: 'Posterior de coxa fraco em relação ao quadríceps aumenta o risco de lesão no posterior e no joelho.' },
  ];
  // Lado de cada exercício em cada par: { pp: 'a'|'b', qp: 'a'|'b' }.
  function sidesOf(ex) {
    const m = ex.musculos || [], sec = ex.secundarios || [], o = {};
    // Exercícios de potência (saltos, tiros, arremessos, olímpicos) não contam: são treino de potência, não de volume.
    if (ex.tipo === 'tempo' || /salto|tiro|sprint|pulo|corrida|corda|medicine|landmine|pliom|burpee|clean|snatch|arranco|arremesso|escalador/i.test(ex.nome)) return o;
    const pull = m.includes('dorsais') || m.includes('meio das costas');
    const push = m.includes('peitoral') || (m.includes('ombros') && (m.includes('tríceps') || sec.includes('tríceps')));
    if (push && !pull) o.pp = 'a'; else if (pull && !push) o.pp = 'b';
    // Pernas: dominante de joelho (agachamento, leg press, extensora) × de quadril (terra, stiff, flexora,
    // elevação pélvica, nórdico).
    {
      const q = m.includes('quadríceps'), h = m.includes('posteriores de coxa') || ((m.includes('glúteos') || m.includes('lombar')) && !q);
      if (q && !h) o.qp = 'a'; else if (h && !q) o.qp = 'b';
    }
    return o;
  }
  function count(list) { // list = [{ex, n}]
    const t = { pp: { a: 0, b: 0 }, qp: { a: 0, b: 0 } };
    list.forEach(({ ex, n }) => { const sd = sidesOf(ex); Object.keys(sd).forEach((k) => { t[k][sd[k]] += n; }); });
    return t;
  }
  function judge(t) {
    return PAIRS.map((p) => {
      const A = t[p.id].a, B = t[p.id].b;
      let off = null;
      if (A + B >= 6) { if (A > B * p.max) off = 'a'; else if (B > A * 3) off = 'b'; }
      return Object.assign({}, p, { A, B, off, fix: off === 'a' ? p.fixA : off === 'b' ? p.fixB : '' });
    });
  }
  function balanceDone(fromISO, toISO) {
    const r = Store.weekRange(); fromISO = fromISO || r.startISO; toISO = toISO || r.endISO;
    const list = [];
    S().sessions.filter((s) => s.date >= fromISO && s.date <= toISO).forEach((s) => s.sets.filter(workSet).forEach((x) => list.push({ ex: Store.exercise(x.exId), n: 1 })));
    return judge(count(list));
  }
  function balancePlan(plan) {
    const list = [];
    (plan ? plan.workouts : []).forEach((w) => { const times = Math.max(1, (w.days || []).length); w.items.forEach((it) => list.push({ ex: Store.exercise(it.exId), n: (Number(it.sets) || 0) * times })); });
    return judge(count(list));
  }
  // Equilíbrio da semana; no começo da semana (poucas séries) usa o que o plano ativo prevê.
  function balanceNow() {
    const b = balanceDone();
    if (b.every((x) => x.A + x.B >= 10)) return { src: 'semana', list: b };
    return { src: 'plano', list: balancePlan(Store.activePlan()) };
  }

  // Recuperação estimada de cada região (0 = acabou de treinar, 1 = recuperado).
  // Precisa de 48 h + 4 h por série feita, até 96 h.
  function recovery() {
    const now = Date.now(), out = {};
    REGIONS.forEach((g) => { out[g.id] = 1; });
    const recent = S().sessions.filter((s) => now - (s.end || s.start) < 5 * 24 * HOUR);
    REGIONS.forEach((g) => {
      let worst = 1;
      recent.forEach((s) => {
        let sets = 0;
        s.sets.filter(workSet).forEach((x) => { sets += musclesOf(Store.exercise(x.exId))[g.id] || 0; });
        if (!sets) return;
        const need = Math.min(96, 48 + 4 * sets) * HOUR;
        worst = Math.min(worst, Math.min(1, (now - (s.end || s.start)) / need));
      });
      out[g.id] = worst;
    });
    return out;
  }

  // ---------- recordes ----------
  const REPS = [1, 3, 5, 10];
  const e1rm = (kg, reps) => (reps > 0 ? kg * (1 + reps / 30) : 0);
  // Melhores marcas de um exercício, ignorando uma série específica (para comparar a nova).
  function bestOf(exId, ignoreSetId) {
    const b = { rm: {}, e1rm: 0, setVol: 0, secs: 0, sessions: 0 };
    REPS.forEach((n) => { b.rm[n] = 0; });
    S().sessions.forEach((s) => {
      let any = false;
      s.sets.forEach((x) => {
        if (x.exId !== exId || !x.done || x.warm || x.id === ignoreSetId) return;
        any = true;
        const kg = Store.loadOf(x), reps = Number(x.reps) || 0;
        if (x.time) { b.secs = Math.max(b.secs, reps); return; }
        REPS.forEach((n) => { if (reps >= n) b.rm[n] = Math.max(b.rm[n], kg); });
        b.e1rm = Math.max(b.e1rm, e1rm(kg, reps));
        b.setVol = Math.max(b.setVol, kg * reps);
      });
      if (any) b.sessions++;
    });
    return b;
  }
  // A série acabou de bater algum recorde? Só conta se já havia histórico do exercício.
  function newRecord(x) {
    if (!x.done || x.warm) return null;
    const b = bestOf(x.exId, x.id);
    if (!b.sessions) return null;
    const kg = Store.loadOf(x), reps = Number(x.reps) || 0;
    if (x.time) return reps > b.secs && b.secs > 0 ? { tipo: 'Tempo', txt: reps + ' s' } : null;
    if (!kg) return null;
    for (let i = REPS.length - 1; i >= 0; i--) {
      const n = REPS[i];
      if (reps >= n && kg > b.rm[n] && b.rm[n] > 0) return { tipo: n === 1 ? 'Carga máxima' : 'Melhor ' + n + ' reps', txt: kg + ' kg × ' + reps };
    }
    if (e1rm(kg, reps) > b.e1rm + 0.5 && b.e1rm > 0) return { tipo: '1RM estimado', txt: Math.round(e1rm(kg, reps)) + ' kg' };
    return null;
  }
  // Tabela de recordes de todos os exercícios já feitos.
  function allRecords() {
    const ids = [...new Set(S().sessions.flatMap((s) => s.sets.filter((x) => x.done && !x.warm).map((x) => x.exId)))];
    return ids.map((id) => ({ exId: id, ex: Store.exercise(id), b: bestOf(id) })).sort((a, b) => b.b.e1rm - a.b.e1rm);
  }
  // Quantas vezes a carga máxima de algum exercício subiu (para conquistas).
  function recordCount() {
    const best = {}; let n = 0;
    S().sessions.slice().sort((a, b) => a.start - b.start).forEach((s) => {
      const m = {};
      s.sets.filter((x) => x.done && !x.warm && !x.time).forEach((x) => { m[x.exId] = Math.max(m[x.exId] || 0, Store.loadOf(x)); });
      Object.keys(m).forEach((id) => { if (best[id] != null && m[id] > best[id]) n++; best[id] = Math.max(best[id] || 0, m[id]); });
    });
    return n;
  }

  // ---------- conquistas ----------
  const MEDALS = [
    { id: 'primeiro', nome: 'Primeiro passo', desc: 'Concluir o primeiro treino' },
    { id: 't10', nome: 'Dez treinos', desc: 'Concluir 10 treinos' },
    { id: 't50', nome: 'Cinquenta', desc: 'Concluir 50 treinos' },
    { id: 't100', nome: 'Centenário', desc: 'Concluir 100 treinos' },
    { id: 'semana', nome: 'Semana fechada', desc: 'Fazer todos os treinos de uma semana' },
    { id: 'seq4', nome: 'Um mês sem falhar', desc: '4 semanas completas seguidas' },
    { id: 'tres', nome: 'Três seguidos', desc: 'Treinar 3 dias seguidos' },
    { id: 'pr1', nome: 'Primeiro recorde', desc: 'Bater uma marca pessoal' },
    { id: 'pr25', nome: 'Colecionador', desc: 'Bater 25 recordes' },
    { id: 'oitomil', nome: 'É mais de 8 mil!', desc: 'Levantar mais de 8.000 kg num só treino' },
    { id: 'ton10', nome: '10 toneladas', desc: 'Somar 10.000 kg levantados' },
    { id: 'ton100', nome: '100 toneladas', desc: 'Somar 100.000 kg levantados' },
    { id: 'cedo', nome: 'Madrugador', desc: 'Começar um treino antes das 7h' },
    { id: 'noite', nome: 'Coruja', desc: 'Começar um treino depois das 21h' },
    { id: 'tecnicas', nome: 'Arsenal', desc: 'Usar 5 técnicas avançadas diferentes' },
    { id: 'fst7', nome: 'Sete de sete', desc: 'Completar as 7 séries de um FST-7' },
    { id: 'corpo', nome: 'No espelho', desc: 'Registrar peso ou medidas' },
    { id: 'foto', nome: 'Antes e depois', desc: 'Salvar a primeira foto de progresso' },
    { id: 'teste', nome: 'Ponto de partida', desc: 'Registrar o primeiro teste de desempenho' },
    { id: 'melhorou', nome: 'Evoluiu', desc: 'Melhorar o resultado de um teste' },
  ];
  function earned() {
    const st = S(), out = new Set();
    const done = st.sessions.filter((s) => { const p = Store.sessionProgress(s); return p.total && p.complete >= p.total; });
    const withSets = st.sessions.filter((s) => s.sets.some((x) => x.done));
    if (done.length >= 1) out.add('primeiro');
    if (done.length >= 10) out.add('t10');
    if (done.length >= 50) out.add('t50');
    if (done.length >= 100) out.add('t100');
    const p = Store.activePlan();
    if (p && p.workouts.length) {
      const weeks = Store.weeksBack(52).map((w) => p.workouts.every((wo) => Store.workoutStatus(wo, w).status === 'done'));
      if (weeks.some(Boolean)) out.add('semana');
      let run = 0; weeks.forEach((f) => { run = f ? run + 1 : 0; if (run >= 4) out.add('seq4'); });
    }
    const days = [...new Set(withSets.map((s) => s.date))].sort();
    for (let i = 2; i < days.length; i++) {
      const a = Store.parseISO(days[i - 2]), c = Store.parseISO(days[i]);
      if ((c - a) / 864e5 === 2 && days[i - 1] === Store.iso(Store.addDays(a, 1))) { out.add('tres'); break; }
    }
    const prs = recordCount();
    if (prs >= 1) out.add('pr1');
    if (prs >= 25) out.add('pr25');
    const vols = withSets.map((s) => Store.sessionVolume(s));
    if (vols.some((v) => v > 8000)) out.add('oitomil');
    const total = vols.reduce((a, v) => a + v, 0);
    if (total >= 10000) out.add('ton10');
    if (total >= 100000) out.add('ton100');
    withSets.forEach((s) => { const h = new Date(s.start).getHours(); if (h < 7) out.add('cedo'); if (h >= 21) out.add('noite'); });
    const techs = new Set();
    withSets.forEach((s) => {
      const fw = Store.findWorkout(s.workoutId); if (!fw) return;
      fw.workout.items.forEach((it) => {
        if (!s.sets.some((x) => x.itemId === it.id && x.done)) return;
        if (it.tech) techs.add(it.tech.id);
        if (it.group) techs.add(it.group.type);
        if (it.tech && it.tech.id === 'fst7' && s.sets.filter((x) => x.itemId === it.id && x.done && !x.sub).length >= 7) out.add('fst7');
      });
    });
    if (techs.size >= 5) out.add('tecnicas');
    if ((st.body && st.body.entries || []).length) out.add('corpo');
    if (Store.photos().length) out.add('foto');
    if ((st.tests || []).length) out.add('teste');
    if (window.Goals && Goals.TESTS.some((t) => { const r = Goals.results(t.id); return r.length >= 2 && (t.up ? Math.max(...r.slice(1).map((x) => x.v)) > r[0].v : Math.min(...r.slice(1).map((x) => x.v)) < r[0].v); })) out.add('melhorou');
    return out;
  }
  // Conquistas novas desde a última verificação (para avisar ao terminar o treino).
  function newMedals() {
    const st = S(); st.medals = st.medals || [];
    const now = earned();
    const fresh = MEDALS.filter((m) => now.has(m.id) && !st.medals.includes(m.id));
    if (fresh.length) { st.medals = [...now]; Store.save(); }
    return fresh;
  }

  // ---------- calendário ----------
  // Volume por dia nos últimos ~12 meses.
  function calendar() {
    const out = {};
    S().sessions.forEach((s) => { const v = Store.sessionVolume(s); if (s.sets.some((x) => x.done)) out[s.date] = (out[s.date] || 0) + Math.max(1, v); });
    return out;
  }

  // ---------- anilhas e aquecimento ----------
  const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
  // Anilhas por lado para chegar no total, com a barra informada.
  function plates(total, bar) {
    bar = bar == null ? 20 : bar;
    let side = (total - bar) / 2;
    if (side <= 0) return { side: [], resto: 0, bar };
    const out = [];
    PLATES.forEach((p) => { while (side >= p - 1e-9) { out.push(p); side -= p; } });
    return { side: out, resto: Math.round(side * 2 * 100) / 100, bar };
  }
  const r25 = (v) => Math.max(0, Math.round(v / 2.5) * 2.5);
  // Séries de aquecimento sugeridas para a carga de trabalho.
  function warmup(kg, equip, bar) {
    const isBar = /barra/i.test(equip || '');
    bar = bar == null ? 20 : bar;
    if (!kg || kg <= (isBar ? bar : 5)) return [];
    const steps = kg >= 60 ? [[0.4, 8], [0.6, 5], [0.8, 3]] : [[0.5, 10], [0.75, 5]];
    const out = [];
    if (isBar) out.push({ kg: bar, reps: 10 });
    steps.forEach(([p, r]) => {
      const k = r25(kg * p);
      if (k >= (out.length ? out[out.length - 1].kg + 5 : 0) && k <= kg - 5) out.push({ kg: k, reps: r });
    });
    return out;
  }

  // ====================== RESUMO DO MÊS ======================
  // y = ano, m = mês (0–11). Treinos com pelo menos uma série feita.
  const MONTHS_PT = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  function month(y, m) {
    const pad = (n) => String(n).padStart(2, '0');
    const from = `${y}-${pad(m + 1)}-01`, last = new Date(y, m + 1, 0).getDate(), to = `${y}-${pad(m + 1)}-${pad(last)}`;
    const ss = S().sessions.filter((s) => s.date >= from && s.date <= to && s.sets.some((x) => x.done)).sort((a, b) => a.start - b.start);
    const vol = ss.reduce((a, s) => a + Store.sessionVolume(s), 0);
    const mins = ss.reduce((a, s) => a + (s.end ? Store.sessionDuration(s) : 0), 0);
    const sets = ss.reduce((a, s) => a + s.sets.filter((x) => x.done && !x.warm).length, 0);
    const days = [...new Set(ss.map((s) => Number(s.date.slice(8))))];
    // Recordes: maior carga do exercício superada no mês (o melhor de cada exercício).
    const rec = {};
    ss.forEach((s) => Store.sessionRecords(s).forEach((r) => { if (!rec[r.exId] || r.kg > rec[r.exId].kg) rec[r.exId] = { exId: r.exId, kg: r.kg, prev: rec[r.exId] ? rec[r.exId].prev : r.prev }; }));
    const records = Object.values(rec).sort((a, b) => (b.kg - b.prev) / b.prev - (a.kg - a.prev) / a.prev);
    const reg = setsByRegion(from, to);
    const muscles = REGIONS.map((g) => ({ id: g.id, nome: g.nome, sets: Math.round(reg[g.id] * 2) / 2 })).sort((a, b) => b.sets - a.sets);
    // Semanas do mês com treino (contando semanas que começam no mês).
    const weeks = new Set(ss.map((s) => Store.weekRange(Store.parseISO(s.date)).startISO)).size;
    const totalWeeks = Math.ceil((last + new Date(y, m, 1).getDay()) / 7);
    return { y, m, nome: MONTHS_PT[m], from, to, sessions: ss, count: ss.length, vol, mins, sets, days, last, records, muscles, weeks, totalWeeks };
  }

  // ====================== NÍVEL DE FORÇA ("nível de poder" de verdade) ======================
  // 1RM estimado dividido pelo peso do corpo, comparado com faixas de referência por sexo
  // (aproximação das tabelas de força mais usadas). Cada levantamento vira um índice de 0 a 5
  // (iniciante → elite); a média vira o nível de poder: 8.001 = elite em tudo (o topo é 8.001, como na abertura).
  const LEVELS = ['Iniciante', 'Novato', 'Intermediário', 'Avançado', 'Elite'];
  const LIFTS = [
    { key: 'supino', nome: 'Supino', ex: ['Supino reto com barra', 'Supino reto no Smith'], m: [0.5, 0.75, 1, 1.5, 2], f: [0.25, 0.5, 0.75, 1, 1.4] },
    { key: 'agachamento', nome: 'Agachamento', ex: ['Agachamento livre', 'Agachamento no Smith'], m: [0.75, 1, 1.5, 2, 2.5], f: [0.5, 0.75, 1.25, 1.5, 2] },
    { key: 'terra', nome: 'Terra', ex: ['Levantamento terra', 'Levantamento terra sumô'], m: [1, 1.25, 1.75, 2.5, 3], f: [0.5, 1, 1.25, 1.75, 2.25] },
    { key: 'desenvolvimento', nome: 'Desenvolvimento', ex: ['Desenvolvimento com barra', 'Desenvolvimento no Smith'], m: [0.35, 0.55, 0.75, 1, 1.35], f: [0.2, 0.35, 0.5, 0.75, 1] },
    { key: 'barra', nome: 'Barra fixa', ex: ['Barra fixa', 'Barra fixa supinada'], m: [0.8, 1, 1.2, 1.5, 1.8], f: [0.6, 0.8, 1, 1.25, 1.5] },
  ];
  // Índice contínuo: 0 abaixo de iniciante, 1 = iniciante … 5 = elite (com fração entre as faixas).
  function levelIdx(r, t) {
    if (r < t[0]) return Math.max(0, r / t[0]);
    for (let i = 0; i < t.length - 1; i++) if (r < t[i + 1]) return i + 1 + (r - t[i]) / (t[i + 1] - t[i]);
    return 5;
  }
  function strength() {
    const bw = Store.bodyWeight(), sex = (S().settings.bodyType || 'm') === 'f' ? 'f' : 'm';
    const all = Store.allExercises ? Store.allExercises() : [];
    const lifts = LIFTS.map((L) => {
      const ids = all.filter((e) => L.ex.includes(e.nome)).map((e) => e.id);
      let best = 0, exId = null;
      ids.forEach((id) => { const b = bestOf(id); if (b.e1rm > best) { best = b.e1rm; exId = id; } });
      if (!best || !bw) return Object.assign({}, L, { e1rm: best, exId, ratio: 0, idx: null });
      const t = L[sex], ratio = best / bw, idx = levelIdx(ratio, t), lv = Math.max(0, Math.min(4, Math.floor(idx) - 1));
      const nextKg = idx >= 5 ? null : Math.ceil(t[Math.min(4, Math.floor(idx))] * bw);
      return Object.assign({}, L, { e1rm: best, exId, ratio, idx, level: idx < 1 ? 'Abaixo de iniciante' : LEVELS[lv], next: idx >= 5 ? null : LEVELS[Math.min(4, Math.floor(idx))], nextKg });
    });
    const have = lifts.filter((l) => l.idx != null);
    const idx = have.length ? have.reduce((a, l) => a + l.idx, 0) / have.length : null;
    const power = idx == null ? null : Math.round(8001 * Math.pow(Math.min(5, idx) / 5, 1.5));
    return { bw, sex, lifts, idx, power, level: idx == null ? null : idx < 1 ? 'Abaixo de iniciante' : LEVELS[Math.max(0, Math.min(4, Math.floor(idx) - 1))], count: have.length };
  }

  window.Analytics = { PAIRS, sidesOf, balanceDone, balancePlan, balanceNow, target, plannedByRegion, volumeAlerts, month, MONTHS_PT, strength, STR_LEVELS: LEVELS, REGIONS, musclesOf, setsByRegion, volumeStatus, recovery, bestOf, newRecord, allRecords, recordCount, MEDALS, earned, newMedals, calendar, plates, warmup, REPS };
})();
