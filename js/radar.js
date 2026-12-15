// Radar Gravity (v0.60, anotado em 10/12 e implementado em 15/12). Três telas, em Progresso › Explorar:
// 1) Diário alimentar: refeição por texto ou foto, com pratos brasileiros e medidas caseiras (concha, colher, fatia…).
//    A foto serve para lembrar o que foi comido, NÃO para calcular calorias. Cada registro fica "aguardando revisão do
//    nutricionista" (a ligação com o nutricionista entra com o ecossistema; por enquanto fica só no celular).
// 2) Progresso por objetivo: cartões separados de Força (maior carga na mesma faixa de repetições) e Explosão
//    (salto e sprint dos Testes), para não tratar aumento de carga como a única forma de progresso.
// 3) Recuperação: contexto de sono, energia, dor (do "Como você está hoje?") e, se a pessoa quiser, dados do relógio
//    anotados ou (no futuro) conectados. Mostra tendências e dados faltando. NUNCA dá nota de prontidão, não diagnostica
//    e não muda a ficha sozinho.
// Dados: Store.state.food = [{ id, date, ml, txt, dish, qty, unit, prep, photo, status }];
//        Store.state.recov = { on, src, rows: [{ date, sleep, rhr, hrv }] }.
(function () {
  'use strict';
  const { icon, esc, toast, push, pop, refresh, sheet, closeSheet, confirmSheet, nf } = UI;
  const S = () => Store.state;
  const topbar = (t, right) => `<div class="topbar"><button class="icon-btn" data-a="back">${icon('back')}</button><h1>${t}</h1>${right || ''}</div>`;
  const today = () => Store.iso(Store.today());
  const dlabel = (iso) => { const d = Store.parseISO(iso), t = today(), y = Store.iso(Store.addDays(Store.today(), -1)); return iso === t ? 'Hoje' : iso === y ? 'Ontem' : d.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }); };

  // ====================== 1. DIÁRIO ALIMENTAR ======================
  const MEALS = [['cafe', 'Café da manhã'], ['lanche1', 'Lanche da manhã'], ['almoco', 'Almoço'], ['lanche2', 'Lanche da tarde'], ['jantar', 'Jantar'], ['ceia', 'Ceia']];
  const MEAL = (k) => (MEALS.find((m) => m[0] === k) || [k, k])[1];
  const UNITS = ['concha', 'colher de sopa', 'colher de servir', 'escumadeira', 'fatia', 'unidade', 'pedaço', 'xícara', 'copo', 'pote', 'prato raso', 'porção'];
  const PREPS = ['cozido', 'grelhado', 'assado', 'frito', 'refogado', 'cru', 'empanado', 'no vapor'];
  // Pratos e alimentos do dia a dia, com a medida mais comum.
  const DISHES = [
    ['Arroz branco', 'colher de servir'], ['Arroz integral', 'colher de servir'], ['Feijão carioca', 'concha'], ['Feijão preto', 'concha'], ['Feijoada', 'concha'],
    ['Farofa', 'colher de sopa'], ['Macarrão', 'pegador'], ['Lasanha', 'pedaço'], ['Strogonoff de frango', 'colher de servir'], ['Frango grelhado', 'filé'],
    ['Bife', 'unidade'], ['Carne moída', 'colher de servir'], ['Peixe', 'filé'], ['Ovo', 'unidade'], ['Omelete', 'unidade'], ['Cuscuz', 'pedaço'], ['Tapioca', 'unidade'],
    ['Pão francês', 'unidade'], ['Pão de queijo', 'unidade'], ['Queijo minas', 'fatia'], ['Presunto', 'fatia'], ['Requeijão', 'colher de sopa'], ['Manteiga', 'ponta de faca'],
    ['Café com leite', 'xícara'], ['Leite', 'copo'], ['Iogurte', 'pote'], ['Banana', 'unidade'], ['Maçã', 'unidade'], ['Mamão', 'fatia'], ['Açaí', 'tigela'],
    ['Salada de folhas', 'prato raso'], ['Tomate', 'unidade'], ['Legumes cozidos', 'colher de servir'], ['Purê de batata', 'colher de servir'], ['Mandioca', 'pedaço'],
    ['Batata frita', 'porção'], ['Coxinha', 'unidade'], ['Pastel', 'unidade'], ['Pizza', 'fatia'], ['Hambúrguer', 'unidade'], ['Suco de laranja', 'copo'], ['Refrigerante', 'lata'],
    ['Whey protein', 'scoop'], ['Paçoca', 'unidade'], ['Brigadeiro', 'unidade'],
  ];
  const DISH_UNITS = Array.from(new Set(UNITS.concat(DISHES.map((d) => d[1]))));
  const foods = () => (S().food = S().food || []);

  function shrink(dataURL, cb) {
    const img = new Image();
    img.onload = () => { const m = 360, sc = Math.min(1, m / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', 0.6)); };
    img.onerror = () => toast('Imagem inválida'); img.src = dataURL;
  }
  function pickPhoto(cb) {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.setAttribute('capture', 'environment'); inp.style.display = 'none';
    inp.onchange = () => { const f = inp.files && inp.files[0]; inp.remove(); if (!f) return; const r = new FileReader(); r.onload = () => shrink(r.result, cb); r.readAsDataURL(f); };
    document.body.appendChild(inp); inp.click();
  }

  function FoodDiary() {
    let day = today();
    return {
      hideNav: true,
      render() {
        const L = foods().filter((f) => f.date === day);
        const pend = foods().filter((f) => f.status === 'pend').length;
        return topbar('Diário alimentar', `<button class="icon-btn" data-a="info">${icon('info', 'sm')}</button>`) + `<div class="content">
          <div class="rd-day"><button class="icon-btn plain" data-a="prev">${icon('back', 'sm')}</button><b>${dlabel(day)}</b><button class="icon-btn plain" data-a="next"${day >= today() ? ' disabled' : ''}>${icon('next', 'sm')}</button></div>
          <div class="rd-note">${icon('camera', 'sm')}<span>A foto é só para lembrar o que você comeu. <b>O app não calcula calorias</b>: quem avalia porção e preparo é o nutricionista.</span></div>
          ${MEALS.map(([k, n]) => { const M = L.filter((f) => f.ml === k);
            return `<div class="section-title"><h2>${n}</h2><button class="link" data-a="add" data-k="${k}">${icon('plus', 'sm')} Adicionar</button></div>
              ${M.length ? `<div class="list">${M.map((f) => `<div class="card rd-food press" data-a="edit" data-id="${f.id}">${f.photo ? `<img src="${f.photo}" alt="">` : `<span class="rd-ic">${icon('note', 'sm')}</span>`}<div class="grow"><b>${esc(f.dish || f.txt || 'Refeição')}</b><small>${f.qty ? esc(nf(f.qty) + ' ' + f.unit) : ''}${f.prep ? ' · ' + esc(f.prep) : ''}${f.dish && f.txt ? ' · ' + esc(f.txt) : ''}</small></div><span class="rd-st ${f.status}">${f.status === 'ok' ? 'Revisado' : 'Aguardando revisão'}</span></div>`).join('')}</div>` : `<div class="rd-empty">Nada registrado</div>`}`; }).join('')}
          <div class="card rd-nutri">${icon('lock', 'sm')}<div><b>Revisão do nutricionista</b><small>${pend} ${pend === 1 ? 'registro aguardando' : 'registros aguardando'}. Quando você ligar um nutricionista à sua conta, ele revisa alimento, preparo e porção antes de usar no acompanhamento. Só os profissionais que você autorizar veem as fotos.</small></div></div></div>`;
      },
      actions: {
        back: pop,
        prev: () => { day = Store.iso(Store.addDays(Store.parseISO(day), -1)); refresh(); },
        next: () => { if (day < today()) { day = Store.iso(Store.addDays(Store.parseISO(day), 1)); refresh(); } },
        add: (ds) => foodSheet({ ml: ds.k, date: day }),
        edit: (ds) => foodSheet(foods().find((f) => f.id === ds.id)),
        info: () => sheet({ render: () => `<h3>Como funciona</h3><div class="desc">Registre o que comeu do jeito que for mais fácil: escolha um prato do dia a dia e a medida de casa (concha, colher, fatia), escreva livre ou tire uma foto.<br><br>Não damos número de calorias: a mesma concha de feijão muda muito conforme o preparo. Por isso o registro fica <b>aguardando revisão</b> do nutricionista, que confere alimento, preparo e porção.<br><br>Tudo fica no seu celular até você ligar um profissional à sua conta.</div><button class="btn primary block" style="margin-top:14px" data-a="ok">Entendi</button>`, actions: { ok: closeSheet } }),
      },
    };
  }

  function foodSheet(src) {
    const isNew = !src.id;
    const f = Object.assign({ txt: '', dish: '', qty: 1, unit: 'unidade', prep: '', photo: '', status: 'pend' }, src);
    let q = '';
    const sugg = () => { const n = q.trim().toLowerCase(); return n ? DISHES.filter((d) => d[0].toLowerCase().includes(n)).slice(0, 6) : DISHES.slice(0, 8); };
    sheet({
      render: () => `<h3>${isNew ? 'Adicionar' : 'Editar'} · ${esc(MEAL(f.ml))}</h3>
        <div class="rd-photo">${f.photo ? `<img src="${f.photo}" alt=""><button class="btn ghost" data-a="nophoto">${icon('trash', 'sm')}Tirar foto</button>` : `<button class="btn ghost block" data-a="photo">${icon('camera', 'sm')}Foto do prato (opcional)</button>`}</div>
        <input class="input" placeholder="Buscar prato: arroz, feijão, cuscuz…" value="${esc(q || f.dish)}" data-in="q">
        <div class="rd-chips">${sugg().map(([n, u]) => `<button class="${f.dish === n ? 'on' : ''}" data-a="dish" data-n="${esc(n)}" data-u="${esc(u)}">${esc(n)}</button>`).join('')}</div>
        <div class="rd-qty"><button data-a="qm">${icon('minus', 'sm')}</button><b class="num">${nf(f.qty)}</b><button data-a="qp">${icon('plus', 'sm')}</button>
          <select class="input" data-ch="unit">${DISH_UNITS.map((u) => `<option${u === f.unit ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select></div>
        <div class="rd-chips sm">${PREPS.map((p) => `<button class="${f.prep === p ? 'on' : ''}" data-a="prep" data-p="${p}">${p}</button>`).join('')}</div>
        <input class="input" style="margin-top:10px" maxlength="80" placeholder="Observação livre (ex.: metade do prato, sem óleo)" value="${esc(f.txt)}" data-in="txt">
        <button class="btn primary block" style="margin-top:14px" data-a="save">Salvar</button>${isNew ? '' : `<button class="btn danger block" style="margin-top:8px" data-a="del">Apagar</button>`}`,
      actions: {
        q: (ds, t) => { q = t.value; const c = document.querySelector('.sheet .rd-chips'); if (c) c.innerHTML = sugg().map(([n, u]) => `<button class="${f.dish === n ? 'on' : ''}" data-a="dish" data-n="${esc(n)}" data-u="${esc(u)}">${esc(n)}</button>`).join(''); },
        dish: (ds) => { f.dish = ds.n; f.unit = ds.u; q = ''; UI.sheetRefresh(); },
        qm: () => { f.qty = Math.max(0.5, f.qty - 0.5); UI.sheetRefresh(); }, qp: () => { f.qty = Math.min(20, f.qty + 0.5); UI.sheetRefresh(); },
        unit: (ds, t) => { f.unit = t.value; }, prep: (ds) => { f.prep = f.prep === ds.p ? '' : ds.p; UI.sheetRefresh(); }, txt: (ds, t) => { f.txt = t.value; },
        photo: () => pickPhoto((d) => { f.photo = d; UI.sheetRefresh(); }), nophoto: () => { f.photo = ''; UI.sheetRefresh(); },
        save: () => {
          if (!f.dish && !f.txt.trim() && !f.photo) { toast('Escolha um prato, escreva ou tire uma foto'); return; }
          if (!f.dish && q.trim()) f.dish = q.trim().slice(0, 40);
          if (isNew) { f.id = Store.uid('fd'); foods().push(f); } else Object.assign(foods().find((x) => x.id === f.id), f);
          Store.save(); closeSheet(); refresh();
        },
        del: () => { S().food = foods().filter((x) => x.id !== f.id); Store.save(); closeSheet(); refresh(); },
      },
    });
  }

  // ====================== 2. PROGRESSO POR OBJETIVO ======================
  const BANDS = [[1, 5, '1–5 reps'], [6, 8, '6–8 reps'], [9, 12, '9–12 reps'], [13, 99, '13+ reps']];
  const bandOf = (r) => BANDS.findIndex((b) => r >= b[0] && r <= b[1]);
  function strengthCards() {
    const from = Store.iso(Store.addDays(Store.today(), -7 * 12)), by = {};
    S().sessions.forEach((s) => { if (s.date < from) return; s.sets.forEach((x) => { if (!x.done || x.warm || x.sub || !(x.kg > 0) || !(x.reps > 0)) return; (by[x.exId] = by[x.exId] || []).push({ date: s.date, kg: x.kg, reps: x.reps }); }); });
    return Object.keys(by).map((exId) => {
      const L = by[exId], cnt = [0, 0, 0, 0]; L.forEach((x) => { const b = bandOf(x.reps); if (b >= 0) cnt[b]++; });
      const band = cnt.indexOf(Math.max(...cnt)), inB = L.filter((x) => bandOf(x.reps) === band);
      const weeks = {}; inB.forEach((x) => { const w = Store.iso(Store.weekStartOf(Store.parseISO(x.date), S().settings.weekStart)); weeks[w] = Math.max(weeks[w] || 0, x.kg); });
      const pts = Object.keys(weeks).sort().map((w) => [w, weeks[w]]);
      return { exId, n: L.length, band, pts };
    }).filter((c) => c.pts.length >= 2).sort((a, b) => b.n - a.n).slice(0, 4);
  }
  function spark(vals, up) {
    if (vals.length < 2) return '';
    const W = 120, H = 34, mn = Math.min(...vals), mx = Math.max(...vals), rg = mx - mn || 1;
    const p = vals.map((v, i) => [Math.round(i / (vals.length - 1) * W), Math.round(H - 3 - ((up ? v - mn : mx - v) / rg) * (H - 6))]);
    return `<svg class="rd-spark" viewBox="0 0 ${W} ${H}"><polyline points="${p.map((x) => x.join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${p[p.length - 1][0]}" cy="${p[p.length - 1][1]}" r="3" fill="currentColor"/></svg>`;
  }
  function GoalCards() {
    let tab = 'forca';
    return {
      hideNav: true,
      render() {
        const SC = strengthCards();
        const EXP = ['cmj', 'broad', 'sp10', 'sp30', 'mbthrow'].map((id) => ({ t: Goals.test(id), R: Goals.results(id) })).filter((x) => x.t);
        const body = tab === 'forca'
          ? (SC.length ? SC.map((c) => { const ex = Store.exercise(c.exId), a = c.pts[0][1], z = c.pts[c.pts.length - 1][1], d = z - a;
              return `<div class="card rd-gc"><div class="grow"><span class="k">${BANDS[c.band][2]}</span><b>${esc(ex.nome)}</b><small>${nf(a)} kg → <em>${nf(z)} kg</em> ${d > 0 ? `<span class="up">+${nf(d)} kg</span>` : d < 0 ? `<span class="dn">${nf(d)} kg</span>` : '<span>mantido</span>'}</small></div><span class="rd-c f">${spark(c.pts.map((p) => p[1]), true)}</span></div>`; }).join('')
            : `<div class="card empty"><h3>Treine mais algumas semanas</h3><p>Os cartões de força aparecem quando um exercício tiver pelo menos duas semanas de séries na mesma faixa de repetições.</p></div>`)
          : EXP.map(({ t, R }) => { const vals = R.map((r) => r.v), a = vals[0], z = vals[vals.length - 1];
              return `<div class="card rd-gc press" data-a="test" data-id="${t.id}"><div class="grow"><span class="k">${esc(t.un === 's' ? 'tempo' : t.un)}</span><b>${esc(t.nome)}</b><small>${R.length ? (R.length > 1 ? esc(Goals.fmtVal(t, a)) + ' → <em>' + esc(Goals.fmtVal(t, z)) + '</em>' : 'Último: <em>' + esc(Goals.fmtVal(t, z)) + '</em>') : 'Sem medida ainda · toque para registrar'}</small></div><span class="rd-c e">${spark(vals, t.up)}</span></div>`; }).join('');
        return topbar('Progresso por objetivo') + `<div class="content">
          <div class="small muted" style="margin:0 2px 12px">Força e explosão evoluem de jeitos diferentes. Por isso ficam separadas: subir carga não é a única forma de progredir.</div>
          <div class="seg"><button class="${tab === 'forca' ? 'on' : ''}" data-a="tab" data-t="forca">Força</button><button class="${tab === 'exp' ? 'on' : ''}" data-a="tab" data-t="exp">Explosão</button></div>
          <div class="small muted" style="margin:12px 2px 8px">${tab === 'forca' ? 'Maior carga por semana na faixa de repetições que você mais usa em cada exercício (últimas 12 semanas).' : 'Salto e sprint, dos seus Testes. Mais alto e mais longe é melhor; no sprint, menos tempo é melhor.'}</div>
          <div class="list">${body}</div>
          <div class="tiny faint" style="margin-top:16px">Inspirado em estudo com atletas em que protocolos diferentes melhoraram força máxima e salto/sprint de formas distintas. É um painel de acompanhamento, não uma regra de prescrição.</div></div>`;
      },
      actions: { back: pop, tab: (ds) => { tab = ds.t; refresh(); }, test: () => push(Screens.Tests()) },
    };
  }

  // ====================== 3. RECUPERAÇÃO (contexto) ======================
  const rec = () => (S().recov = S().recov || { on: false, src: '', rows: [] });
  function Recovery() {
    return {
      hideNav: true,
      render() {
        const R = rec(), days = 14, list = [];
        for (let i = days - 1; i >= 0; i--) { const d = Store.iso(Store.addDays(Store.today(), -i)); const s = S().sessions.filter((x) => x.date === d && x.checkin).pop(); const w = R.rows.find((r) => r.date === d); list.push({ d, c: s && s.checkin, w }); }
        const cell = (v, max, lab) => v == null ? `<i class="miss" title="sem dado"></i>` : `<i style="--v:${Math.max(0.15, v / max)}" title="${lab}"></i>`;
        const miss = (f) => list.filter((x) => f(x) == null).length;
        const row = (nome, f, max) => `<div class="rc-row"><span>${nome}</span><div class="rc-cells">${list.map((x) => cell(f(x), max, nome)).join('')}</div><small>${miss(f) ? miss(f) + ' sem dado' : 'completo'}</small></div>`;
        return topbar('Recuperação') + `<div class="content">
          <div class="small muted" style="margin:0 2px 12px">Contexto para você e seu treinador conversarem. <b>O app não dá nota de prontidão</b>, não diagnostica estresse e não muda sua ficha sozinho.</div>
          <div class="card"><div class="section-title" style="margin:0 0 10px"><h2>Como você se sentiu</h2><span class="small muted">14 dias</span></div>
            ${row('Sono', (x) => (x.c ? x.c.sono : null), 2)}${row('Energia', (x) => (x.c ? x.c.energia : null), 2)}${row('Sem dor', (x) => (x.c ? x.c.dor : null), 2)}
            <div class="tiny faint" style="margin-top:6px">Do "Como você está hoje?" antes do treino. Quadrado vazio = sem dado naquele dia.</div></div>
          <div class="card" style="margin-top:12px"><div class="row"><div class="grow"><b>Relógio ou anel</b><div class="small muted">Opcional. Mostra tendências por aparelho e avisa quando faltam dados.</div></div>
            <div class="switch ${R.on ? 'on' : ''}" data-a="tg" role="switch" aria-label="Usar dados do relógio"></div></div>
            ${R.on ? `<div class="rc-src">${['Anotar à mão', 'Health Connect (em breve)', 'Apple Saúde (em breve)'].map((s, i) => `<button class="${(R.src || 'Anotar à mão') === s ? 'on' : ''}" data-a="src" data-s="${esc(s)}"${i ? ' disabled' : ''}>${esc(s)}</button>`).join('')}</div>
              ${row('Sono (h)', (x) => (x.w && x.w.sleep ? x.w.sleep : null), 9)}${row('FC repouso', (x) => (x.w && x.w.rhr ? 100 - x.w.rhr : null), 60)}${row('VFC', (x) => (x.w && x.w.hrv ? x.w.hrv : null), 120)}
              <button class="btn ghost block" style="margin-top:10px" data-a="add">${icon('plus', 'sm')}Anotar dados de hoje</button>
              <div class="tiny faint" style="margin-top:8px">A variabilidade da frequência cardíaca (VFC) varia mais entre aparelhos do que a frequência cardíaca. Compare sempre com o mesmo aparelho e com como você se sente.</div>
              <button class="btn danger block" style="margin-top:10px" data-a="off">Desconectar e apagar estes dados</button>` : ''}</div></div>`;
      },
      actions: {
        back: pop,
        tg: () => { const R = rec(); if (R.on) { R.on = false; } else { R.on = true; R.src = R.src || 'Anotar à mão'; } Store.save(); refresh(); },
        src: (ds) => { rec().src = ds.s; Store.save(); refresh(); },
        add: () => recSheet(),
        off: () => confirmSheet('Desconectar o relógio?', 'Os dados anotados do relógio são apagados deste celular.', 'Desconectar', () => { S().recov = { on: false, src: '', rows: [] }; Store.save(); refresh(); }, true),
      },
    };
  }
  function recSheet() {
    const d = today(), R = rec(), cur = Object.assign({ date: d, sleep: '', rhr: '', hrv: '' }, R.rows.find((r) => r.date === d));
    sheet({
      render: () => `<h3>Dados do relógio · hoje</h3><div class="desc">Preencha só o que seu aparelho mostra. Pode deixar em branco.</div>
        <label class="cf-lab">Sono (horas)</label><input class="input num" inputmode="decimal" value="${esc(cur.sleep)}" data-in="sleep">
        <label class="cf-lab">Frequência cardíaca de repouso (bpm)</label><input class="input num" inputmode="numeric" value="${esc(cur.rhr)}" data-in="rhr">
        <label class="cf-lab">VFC (ms)</label><input class="input num" inputmode="numeric" value="${esc(cur.hrv)}" data-in="hrv">
        <button class="btn primary block" style="margin-top:14px" data-a="save">Salvar</button>`,
      actions: {
        sleep: (ds, t) => { cur.sleep = t.value; }, rhr: (ds, t) => { cur.rhr = t.value; }, hrv: (ds, t) => { cur.hrv = t.value; },
        save: () => { const n = (v) => { const x = Number(String(v).replace(',', '.')); return x > 0 ? x : null; };
          R.rows = R.rows.filter((r) => r.date !== d).concat({ date: d, sleep: n(cur.sleep), rhr: n(cur.rhr), hrv: n(cur.hrv) }).slice(-60);
          Store.save(); closeSheet(); refresh(); },
      },
    });
  }

  window.Radar = { FoodDiary, GoalCards, Recovery, DISHES, MEALS };
})();
