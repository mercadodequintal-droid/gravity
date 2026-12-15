// Treinos de CrossFit (v0.60, pedido em 15/12): WODs nos formatos AMRAP, EMOM, For Time e Tabata, com cronômetro
// próprio de cada formato, registro do resultado (tempo, voltas ou repetições; completo ou adaptado) e histórico.
// Os WODs prontos têm nomes próprios do Gravity (não usamos os nomes de benchmarks de terceiros).
// Dados: Store.state.wods = [{ id, wod, nome, fmt, date, res: { t, rounds, reps }, rx, note }]; WODs próprios em Store.state.myWods.
(function () {
  'use strict';
  const { icon, esc, toast, push, pop, refresh, sheet, closeSheet, confirmSheet, Native, beep } = UI;
  const S = () => Store.state;
  const topbar = (t, right) => `<div class="topbar"><button class="icon-btn" data-a="back">${icon('back')}</button><h1>${t}</h1>${right || ''}</div>`;

  const FMT = {
    amrap: { nome: 'AMRAP', desc: 'Máximo de voltas no tempo', res: 'Voltas + repetições' },
    emom: { nome: 'EMOM', desc: 'Uma tarefa a cada minuto', res: 'Completou os minutos' },
    fortime: { nome: 'For Time', desc: 'Contra o relógio', res: 'Tempo total' },
    tabata: { nome: 'Tabata', desc: '20 s forte, 10 s descanso, 8 vezes', res: 'Menor número de repetições' },
  };
  // mov: [quantidade, exercício, versão adaptada]
  const WODS = [
    { id: 'faisca', nome: 'Faísca', fmt: 'amrap', min: 12, nivel: 'Iniciante', foco: 'Corpo todo', mov: [['10', 'Agachamento livre (peso do corpo)', 'Agachamento no banco'], ['10', 'Flexão de braço', 'Flexão com joelho no chão'], ['10', 'Abdominal remador', 'Abdominal curto']] },
    { id: 'motor', nome: 'Motor', fmt: 'amrap', min: 20, nivel: 'Intermediário', foco: 'Condicionamento', mov: [['5', 'Barra fixa', 'Remada no TRX'], ['10', 'Flexão de braço', 'Flexão inclinada'], ['15', 'Agachamento livre', 'Agachamento parcial']] },
    { id: 'relogio', nome: 'Relógio', fmt: 'emom', min: 10, nivel: 'Iniciante', foco: 'Ritmo', mov: [['12', 'Kettlebell swing', 'Swing com halter'], ['10', 'Burpee', 'Burpee sem salto']] },
    { id: 'escada', nome: 'Escada', fmt: 'emom', min: 16, nivel: 'Intermediário', foco: 'Potência', mov: [['12', 'Wall ball', 'Wall ball com bola leve'], ['10', 'Remo (calorias)', 'Remo leve'], ['8', 'Thruster', 'Thruster com halteres'], ['30 s', 'Prancha', 'Prancha com joelho no chão']] },
    { id: 'rampa', nome: 'Rampa', fmt: 'fortime', cap: 15, nivel: 'Iniciante', foco: 'Corpo todo', mov: [['21-15-9', 'Kettlebell swing', 'Swing com halter'], ['21-15-9', 'Agachamento com salto', 'Agachamento livre']] },
    { id: 'trovao', nome: 'Trovão', fmt: 'fortime', cap: 20, nivel: 'Avançado', foco: 'Força e fôlego', mov: [['50', 'Wall ball', 'Wall ball com bola leve'], ['40', 'Thruster', 'Thruster com halteres'], ['30', 'Toes to bar', 'Elevação de joelhos'], ['20', 'Burpee com salto à frente', 'Burpee sem salto'], ['10', 'Muscle-up', 'Barra fixa']] },
    { id: 'maratoninha', nome: 'Maratoninha', fmt: 'fortime', cap: 30, nivel: 'Intermediário', foco: 'Resistência', mov: [['800 m', 'Corrida', 'Caminhada rápida'], ['50', 'Agachamento livre', 'Agachamento no banco'], ['40', 'Flexão de braço', 'Flexão com joelho no chão'], ['30', 'Abdominal remador', 'Abdominal curto'], ['800 m', 'Corrida', 'Caminhada rápida']] },
    { id: 'quatrominutos', nome: '4 minutos', fmt: 'tabata', min: 4, nivel: 'Iniciante', foco: 'Pernas', mov: [['máx.', 'Agachamento livre', 'Agachamento parcial']] },
    { id: 'tabatatotal', nome: 'Tabata total', fmt: 'tabata', min: 16, nivel: 'Intermediário', foco: 'Corpo todo', mov: [['máx.', 'Burpee', 'Burpee sem salto'], ['máx.', 'Flexão de braço', 'Flexão com joelho no chão'], ['máx.', 'Abdominal remador', 'Abdominal curto'], ['máx.', 'Agachamento com salto', 'Agachamento livre']] },
  ];
  const all = () => WODS.concat(S().myWods || []);
  const byId = (id) => all().find((w) => w.id === id);
  const mmss = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const dur = (w) => (w.fmt === 'fortime' ? 'limite ' + w.cap + ' min' : w.fmt === 'tabata' ? (w.mov.length * 4) + ' min' : w.min + ' min');
  const results = (id) => (S().wods || []).filter((r) => r.wod === id).sort((a, b) => b.date.localeCompare(a.date));
  const resTxt = (r) => r.fmt === 'fortime' ? (r.res.capped ? 'Não terminou (' + (r.res.reps || 0) + ' reps)' : mmss(r.res.t)) : r.fmt === 'amrap' ? r.res.rounds + ' voltas' + (r.res.reps ? ' + ' + r.res.reps : '') : r.fmt === 'tabata' ? (r.res.reps || 0) + ' reps (menor série)' : (r.res.ok || 0) + ' de ' + r.res.of + ' minutos';
  const better = (fmt, a, b) => fmt === 'fortime' ? (!a.res.capped && (b.res.capped || a.res.t < b.res.t)) : fmt === 'amrap' ? (a.res.rounds * 1000 + (a.res.reps || 0)) > (b.res.rounds * 1000 + (b.res.reps || 0)) : fmt === 'tabata' ? (a.res.reps || 0) > (b.res.reps || 0) : (a.res.ok || 0) > (b.res.ok || 0);
  const best = (id) => { const L = results(id).filter((r) => r.rx); return L.reduce((m, r) => (!m || better(r.fmt, r, m) ? r : m), null); };

  // ---------- lista ----------
  function Home() {
    let f = 'todos';
    return {
      hideNav: true,
      render() {
        const L = all().filter((w) => f === 'todos' || w.fmt === f);
        const last = (S().wods || []).slice().sort((a, b) => b.date.localeCompare(a.date))[0];
        return topbar('CrossFit', `<button class="icon-btn" data-a="mine" aria-label="Montar WOD">${icon('plus', 'sm')}</button>`) + `<div class="content">
          <div class="cf-hero"><span class="k">Treino do dia</span><b>WOD</b><small>Escolha um formato, aqueça e aperte o play. O app conta o tempo, as voltas e os minutos por você.</small>
          ${last ? `<div class="cf-last">${icon('trophy', 'sm')} Último: <b>${esc(last.nome)}</b> · ${esc(resTxt(last))}</div>` : ''}</div>
          <div class="cf-fmts">${[['todos', 'Todos']].concat(Object.keys(FMT).map((k) => [k, FMT[k].nome])).map(([k, l]) => `<button class="${f === k ? 'on' : ''}" data-a="f" data-k="${k}">${l}</button>`).join('')}</div>
          ${f !== 'todos' ? `<div class="small muted" style="margin:8px 2px 0">${esc(FMT[f].desc)}</div>` : ''}
          <div class="list" style="margin-top:12px">${L.map((w) => { const b = best(w.id);
            return `<div class="card press cf-row" data-a="open" data-id="${w.id}"><span class="cf-badge ${w.fmt}">${FMT[w.fmt].nome}</span><div class="grow"><b>${esc(w.nome)}</b><small>${esc(dur(w))} · ${esc(w.nivel || 'Seu WOD')} · ${esc(w.foco || '')}</small>${b ? `<small class="cf-pr">${icon('trophy', 'sm')} ${esc(resTxt(b))}</small>` : ''}</div>${icon('next', 'sm')}</div>`; }).join('')}</div>
          <div class="tiny faint" style="margin-top:16px">Todo WOD tem uma versão adaptada. Comece leve, mantenha a técnica e pare se sentir dor.</div></div>`;
      },
      actions: { back: pop, f: (ds) => { f = ds.k; refresh(); }, open: (ds) => push(Detail(ds.id)), mine: () => push(Builder()) },
    };
  }

  // ---------- detalhe ----------
  function Detail(id) {
    let rx = true;
    return {
      hideNav: true,
      render() {
        const w = byId(id); if (!w) return topbar('WOD') + '<div class="content"></div>';
        const R = results(id), b = best(id);
        return topbar(FMT[w.fmt].nome, w.mine ? `<button class="icon-btn" data-a="del">${icon('trash', 'sm')}</button>` : '') + `<div class="content">
          <div class="cf-title"><span class="cf-badge ${w.fmt}">${FMT[w.fmt].nome}</span><h2>${esc(w.nome)}</h2><small>${esc(dur(w))}${w.nivel ? ' · ' + esc(w.nivel) : ''}${w.foco ? ' · ' + esc(w.foco) : ''}</small></div>
          <div class="seg" style="margin-top:14px"><button class="${rx ? 'on' : ''}" data-a="rx" data-v="1">Completo (RX)</button><button class="${!rx ? 'on' : ''}" data-a="rx" data-v="0">Adaptado</button></div>
          <div class="card cf-mov">${w.fmt === 'emom' ? `<div class="small muted">Cada minuto, uma tarefa (em ordem, e repete):</div>` : w.fmt === 'tabata' ? `<div class="small muted">Para cada exercício: 8 × (20 s forte + 10 s descanso):</div>` : w.fmt === 'amrap' ? `<div class="small muted">Quantas voltas conseguir em ${w.min} min:</div>` : `<div class="small muted">Faça tudo o mais rápido possível (limite ${w.cap} min):</div>`}
            ${w.mov.map((m, i) => `<div class="cf-m"><span class="q">${w.fmt === 'emom' ? 'Min ' + (i + 1) : esc(m[0])}</span><b>${esc(rx ? m[1] : (m[2] || m[1]))}</b>${w.fmt === 'emom' ? `<small>${esc(m[0])}</small>` : ''}</div>`).join('')}</div>
          <button class="btn primary block" style="margin-top:16px" data-a="go">${icon('play', 'sm')}Começar</button>
          ${b ? `<div class="cf-best">${icon('trophy', 'sm')}<span>Seu melhor (RX): <b>${esc(resTxt(b))}</b></span></div>` : ''}
          ${R.length ? `<div class="section-title"><h2>Histórico</h2></div><div class="list">${R.slice(0, 12).map((r) => `<div class="card cf-hist"><div class="grow"><b>${esc(resTxt(r))}</b><small>${Store.parseISO(r.date).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })} · ${r.rx ? 'RX' : 'Adaptado'}${r.note ? ' · ' + esc(r.note) : ''}</small></div></div>`).join('')}</div>` : ''}
          <div class="tiny faint" style="margin-top:16px">Aqueça 5 a 10 minutos antes. O resultado fica salvo no seu histórico e entra na sua sequência de treinos.</div></div>`;
      },
      actions: {
        back: pop, rx: (ds) => { rx = ds.v === '1'; refresh(); },
        go: () => push(Timer(id, rx)),
        del: () => confirmSheet('Apagar este WOD?', 'Os resultados dele também saem do histórico.', 'Apagar', () => { S().myWods = (S().myWods || []).filter((w) => w.id !== id); S().wods = (S().wods || []).filter((r) => r.wod !== id); Store.save(); pop(); }, true),
      },
    };
  }

  // ---------- cronômetro ----------
  // Fases: prep (10 s) → work. AMRAP: regressivo; EMOM: regressivo por minuto; For Time: progressivo com limite;
  // Tabata: 8 × (20 + 10) por exercício.
  function Timer(id, rx) {
    const w = byId(id);
    const total = w.fmt === 'fortime' ? w.cap * 60 : w.fmt === 'tabata' ? w.mov.length * 240 : w.min * 60;
    let t0 = 0, paused = 0, pauseAt = 0, tick = null, rounds = 0, finished = false, lastBeep = -1, el = null;
    const PREP = 10;
    const elapsed = () => (t0 ? ((pauseAt || Date.now()) - t0 - paused) / 1000 : 0);
    function state() {
      const e = elapsed();
      if (e < PREP) return { phase: 'prep', left: PREP - e };
      const x = e - PREP;
      if (x >= total) return { phase: 'end', x: total };
      if (w.fmt === 'emom') { const m = Math.floor(x / 60); return { phase: 'work', x, min: m, left: 60 - (x % 60), task: w.mov[m % w.mov.length], totalLeft: total - x }; }
      if (w.fmt === 'tabata') { const blk = Math.floor(x / 240), inB = x % 240, r = Math.floor(inB / 30), inR = inB % 30, on = inR < 20; return { phase: on ? 'work' : 'rest', x, ex: w.mov[blk], blk, r, left: on ? 20 - inR : 30 - inR, totalLeft: total - x }; }
      return { phase: 'work', x, left: total - x };
    }
    function paint() {
      if (!el) return;
      const st = state();
      if (st.phase === 'end' && !finished) { finish(true); return; }
      const big = el.querySelector('.cf-clock b'), lab = el.querySelector('.cf-clock small'), sub = el.querySelector('.cf-now');
      const showT = st.phase === 'prep' ? Math.ceil(st.left) : w.fmt === 'fortime' ? mmss(st.x) : mmss(st.left);
      big.textContent = showT;
      el.querySelector('.cf-clock').className = 'cf-clock ' + st.phase;
      lab.textContent = st.phase === 'prep' ? 'Prepare-se' : w.fmt === 'fortime' ? 'limite ' + w.cap + ':00' : w.fmt === 'emom' ? 'Minuto ' + (st.min + 1) + ' de ' + w.min : w.fmt === 'tabata' ? (st.phase === 'rest' ? 'Descanso' : 'Forte!') + ' · rodada ' + (st.r + 1) + ' de 8' : 'restam';
      if (sub) sub.innerHTML = st.phase === 'prep' ? '' : w.fmt === 'emom' ? `<b>${esc(st.task[0])}</b> ${esc(rx ? st.task[1] : st.task[2] || st.task[1])}<small>Total: ${mmss(st.totalLeft)}</small>` : w.fmt === 'tabata' ? `<b>${esc(rx ? st.ex[1] : st.ex[2] || st.ex[1])}</b><small>Exercício ${st.blk + 1} de ${w.mov.length} · total ${mmss(st.totalLeft)}</small>` : '';
      // bipes: 3-2-1 no fim de cada fase
      const sec = Math.ceil(st.left || 0);
      const key = st.phase + ':' + (st.min != null ? st.min : '') + (st.r != null ? st.blk + '.' + st.r : '') + ':' + sec;
      if (st.phase !== 'end' && w.fmt !== 'fortime' || st.phase === 'prep') {
        if (sec <= 3 && sec >= 1 && key !== lastBeep) { lastBeep = key; beep('tick'); Native.vibrate(50); }
      }
      const edge = st.phase + (st.min != null ? st.min : '') + (st.r != null ? st.blk + '.' + st.r : '');
      if (paint.edge && paint.edge !== edge) { beep(); Native.vibrate(250); }
      paint.edge = edge;
    }
    function start() { if (t0) return; t0 = Date.now(); Native.keepOn(true); tick = setInterval(paint, 200); paint(); refresh(); }
    function togglePause() { if (!t0) return; if (pauseAt) { paused += Date.now() - pauseAt; pauseAt = 0; } else pauseAt = Date.now(); refresh(); }
    function stop() { clearInterval(tick); tick = null; Native.keepOn(false); }
    function finish(auto) {
      if (finished) return; finished = true; stop(); beep(); Native.pattern([300, 120, 300]);
      const x = Math.min(total, Math.max(0, elapsed() - PREP));
      resultSheet(w, rx, { t: Math.round(x), capped: w.fmt === 'fortime' && auto, rounds, of: w.min }, () => pop());
    }
    return {
      hideNav: true,
      after(e) { el = e; paint(); },
      leave() { stop(); },
      render() {
        const running = !!t0, isPaused = !!pauseAt;
        return `<div class="topbar"><button class="icon-btn" data-a="close">${icon('x')}</button><h1>${esc(w.nome)} · ${FMT[w.fmt].nome}</h1></div><div class="content cf-run">
          <div class="cf-clock prep"><b>${running ? '' : w.fmt === 'fortime' ? '0:00' : mmss(total)}</b><small>${running ? '' : 'Toque em Iniciar'}</small></div>
          <div class="cf-now"></div>
          ${w.fmt === 'amrap' ? `<button class="cf-round press" data-a="round"${running ? '' : ' disabled'}><b class="num">${rounds}</b><small>voltas · toque a cada volta</small></button>` : ''}
          ${w.fmt !== 'emom' && w.fmt !== 'tabata' ? `<div class="card cf-mov sm">${w.mov.map((m) => `<div class="cf-m"><span class="q">${esc(m[0])}</span><b>${esc(rx ? m[1] : m[2] || m[1])}</b></div>`).join('')}</div>` : ''}
          <div class="cf-ctrl">${!running ? `<button class="btn primary block" data-a="start">${icon('play', 'sm')}Iniciar</button>` : `<button class="btn ghost" data-a="pause">${icon(isPaused ? 'play' : 'pause', 'sm')}${isPaused ? 'Continuar' : 'Pausar'}</button><button class="btn lime" data-a="done">${icon('check', 'sm')}${w.fmt === 'fortime' ? 'Terminei' : 'Encerrar'}</button>`}</div></div>`;
      },
      actions: {
        start, pause: togglePause,
        round: () => { rounds++; Native.vibrate(30); const b = el && el.querySelector('.cf-round b'); if (b) b.textContent = rounds; },
        done: () => finish(false),
        close: () => { if (!t0 || finished) { stop(); pop(); return; } confirmSheet('Sair do WOD?', 'O tempo para e nada é salvo.', 'Sair', () => { stop(); pop(); }, true); },
      },
    };
  }

  function resultSheet(w, rx, r, done) {
    let rounds = r.rounds || 0, reps = 0, ok = w.fmt === 'emom' ? w.min : 0, note = '', capped = !!r.capped;
    const save = () => {
      const res = w.fmt === 'fortime' ? { t: r.t, capped, reps: capped ? reps : 0 } : w.fmt === 'amrap' ? { rounds, reps } : w.fmt === 'tabata' ? { reps } : { ok, of: w.min };
      S().wods = S().wods || [];
      S().wods.push({ id: Store.uid('wd'), wod: w.id, nome: w.nome, fmt: w.fmt, date: Store.iso(Store.today()), res, rx, note: note.trim().slice(0, 60) });
      Store.save(); closeSheet(); toast('Resultado salvo'); done && done();
    };
    const num = (k, v, lab) => `<div class="cf-stp"><span>${lab}</span><button data-a="m" data-k="${k}">${icon('minus', 'sm')}</button><b class="num">${v}</b><button data-a="p" data-k="${k}">${icon('plus', 'sm')}</button></div>`;
    sheet({
      render: () => `<h3>Resultado · ${esc(w.nome)}</h3><div class="desc">${rx ? 'Versão completa (RX)' : 'Versão adaptada'}</div>
        ${w.fmt === 'fortime' ? `<div class="cf-resbig">${capped ? 'Limite atingido' : mmss(r.t)}</div>${capped ? num('reps', reps, 'Repetições feitas') : ''}` : ''}
        ${w.fmt === 'amrap' ? num('rounds', rounds, 'Voltas completas') + num('reps', reps, 'Repetições a mais') : ''}
        ${w.fmt === 'tabata' ? num('reps', reps, 'Menor nº de reps numa rodada') : ''}
        ${w.fmt === 'emom' ? num('ok', ok, 'Minutos completos') : ''}
        <input class="input" style="margin-top:12px" maxlength="60" placeholder="Nota (opcional): carga, como se sentiu…" data-in="note">
        <button class="btn primary block" style="margin-top:14px" data-a="save">Salvar resultado</button><button class="btn ghost block" style="margin-top:8px" data-a="skip">Não salvar</button>`,
      actions: {
        m: (ds) => { if (ds.k === 'rounds') rounds = Math.max(0, rounds - 1); if (ds.k === 'reps') reps = Math.max(0, reps - 1); if (ds.k === 'ok') ok = Math.max(0, ok - 1); UI.sheetRefresh(); },
        p: (ds) => { if (ds.k === 'rounds') rounds++; if (ds.k === 'reps') reps++; if (ds.k === 'ok') ok = Math.min(w.min, ok + 1); UI.sheetRefresh(); },
        note: (ds, t) => { note = t.value; },
        save, skip: () => { closeSheet(); done && done(); },
      },
    });
  }

  // ---------- montar o próprio WOD ----------
  function Builder() {
    const d = { nome: '', fmt: 'amrap', min: 12, mov: [['10', ''], ['10', ''], ['10', '']] };
    return {
      hideNav: true,
      render() {
        return topbar('Montar WOD') + `<div class="content">
          <label class="cf-lab">Nome</label><input class="input" maxlength="24" placeholder="Ex.: Quinta pesada" value="${esc(d.nome)}" data-in="nome">
          <label class="cf-lab">Formato</label><div class="cf-fmts">${Object.keys(FMT).map((k) => `<button class="${d.fmt === k ? 'on' : ''}" data-a="fmt" data-k="${k}">${FMT[k].nome}</button>`).join('')}</div>
          ${d.fmt !== 'tabata' ? `<label class="cf-lab">${d.fmt === 'fortime' ? 'Limite de tempo' : 'Duração'}</label><div class="cf-stp"><span>${d.min} min</span><button data-a="dm">${icon('minus', 'sm')}</button><b class="num">${d.min}</b><button data-a="dp">${icon('plus', 'sm')}</button></div>` : ''}
          <label class="cf-lab">${d.fmt === 'emom' ? 'Tarefa de cada minuto' : 'Exercícios'}</label>
          ${d.mov.map((m, i) => `<div class="cf-brow"><input class="input num" maxlength="8" placeholder="${d.fmt === 'tabata' ? 'máx.' : 'reps'}" value="${esc(m[0])}" data-in="q" data-i="${i}"><input class="input" maxlength="40" placeholder="Exercício" value="${esc(m[1])}" data-in="e" data-i="${i}">${d.mov.length > 1 ? `<button class="icon-btn plain" data-a="rm" data-i="${i}">${icon('x', 'sm')}</button>` : ''}</div>`).join('')}
          ${d.mov.length < 8 ? `<button class="btn ghost block" style="margin-top:8px" data-a="add">${icon('plus', 'sm')}Exercício</button>` : ''}
          <button class="btn primary block" style="margin-top:18px" data-a="save">Salvar WOD</button></div>`;
      },
      actions: {
        back: pop,
        nome: (ds, t) => { d.nome = t.value; }, q: (ds, t) => { d.mov[ds.i][0] = t.value; }, e: (ds, t) => { d.mov[ds.i][1] = t.value; },
        fmt: (ds) => { d.fmt = ds.k; refresh(); }, dm: () => { d.min = Math.max(1, d.min - 1); refresh(); }, dp: () => { d.min = Math.min(60, d.min + 1); refresh(); },
        add: () => { d.mov.push(['10', '']); refresh(); }, rm: (ds) => { d.mov.splice(Number(ds.i), 1); refresh(); },
        save: () => {
          const mov = d.mov.filter((m) => m[1].trim()).map((m) => [m[0].trim() || (d.fmt === 'tabata' ? 'máx.' : '10'), m[1].trim(), '']);
          if (!d.nome.trim()) { toast('Dê um nome ao WOD'); return; }
          if (!mov.length) { toast('Adicione pelo menos um exercício'); return; }
          const w = { id: Store.uid('mw'), nome: d.nome.trim(), fmt: d.fmt, mov, mine: true, nivel: 'Seu WOD', foco: '' };
          if (d.fmt === 'fortime') w.cap = d.min; else if (d.fmt !== 'tabata') w.min = d.min;
          S().myWods = (S().myWods || []).concat(w); Store.save(); pop(); push(Detail(w.id)); toast('WOD salvo');
        },
      },
    };
  }

  window.Crossfit = { Home, Detail, Timer, WODS, FMT, results, best };
})();
