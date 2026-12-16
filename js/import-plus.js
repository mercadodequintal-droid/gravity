// Importar treino de qualquer formato (v0.63, 16/12): CSV, Excel (XLSX/XLS/ODS) e PDF com texto, SEM INTERNET.
// Bibliotecas embutidas e carregadas só quando precisa: js/vendor/import/xlsx.full.min.js (SheetJS, Apache-2.0) e
// pdf.min.js + pdf.worker.min.js (pdf.js, Apache-2.0).
// Ideia: qualquer arquivo vira um "modelo" (treinos → exercícios) e depois o CSV canônico do app
// (plano;semanas;treino;dia;exercicio;series;repeticoes;carga_kg;descanso_s;observacao;tecnica;grupo), que segue o
// caminho de sempre (Store.reviewImportCSV → "Confira o músculo" → Store.importPlanCSV). Antes, a "Prévia do plano".
// Formatos previstos (ver docs/ESPECIFICACAO.md, item 49): tabela com cabeçalho; treinos em blocos lado a lado
// ("Treino A" + subtítulo + "Exercícios | SxR | Técnica"); uma aba por treino; lista em texto (PDF/CSV) com
// "TREINO A"/"Segunda"/"Dia 1"; texto quebrado em várias linhas; "+" = bi-set/tri-set; "ou" = alternativa;
// "4x12", "4X20.15.12.10", "3x10-12", "4xF", "3 séries de 12", "30s", "3 min"; carga "20kg", "45 lb", "cada lado";
// descanso "45s", "1'30", "1:30", "1min30", "45 a 60s"; técnicas por apelido; "repetir treino B"; agenda Seg-A;
// cabeçalho NOME/OBJETIVO/INÍCIO; rodapés e frases soltas ignorados (listados na prévia).
(function () {
  'use strict';
  const { icon, esc, toast, push, pop, refresh } = UI;
  const norm = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/º|°/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  const clean = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const titleCase = (s) => (s === s.toUpperCase() && /[A-ZÀ-Ú]{3}/.test(s) ? s.toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(De|Da|Do|Com|Na|No|E|Em|Ou)\b/g, (w) => w.toLowerCase()) : s);

  // ---------------- bibliotecas (carregadas sob demanda) ----------------
  const loaded = {};
  function loadScript(src) {
    if (loaded[src]) return loaded[src];
    return (loaded[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Não foi possível abrir o leitor de arquivos.')); document.head.appendChild(s); }));
  }
  const XLSXLib = () => loadScript('js/vendor/import/xlsx.full.min.js').then(() => window.XLSX);
  const PDFLib = () => loadScript('js/vendor/import/pdf.min.js').then(() => { const p = window.pdfjsLib; p.GlobalWorkerOptions.workerSrc = 'js/vendor/import/pdf.worker.min.js'; return p; });

  // ---------------- valores ----------------
  const NUM = '(\\d+(?:[.,]\\d+)?)';
  const SPEC_RE = /(\d{1,2})\s*(?:x|×|\*|s[ée]ries?\s+de|sets?\s+(?:of|de))\s*((?:\d{1,3}|falha|f|m[áa]x(?:imo)?|amrap)(?:\s*(?:[.\-\/,]|a|e)\s*\d{1,3})*\s*(?:s\b|seg\b|''|"|min\b|'|reps?\b|repeti[çc][õo]es)?)/i;
  const SERIES_ONLY_RE = /(\d{1,2})\s*s[ée]ries?\b/i;
  const REPS_ONLY_RE = /(\d{1,3}(?:\s*[-\/]\s*\d{1,3})*)\s*(?:reps?|repeti[çc][õo]es)\b/i;
  const TIME_RE = /(\d{1,3})\s*(?:min(?:utos?)?\b|'(?!\d))|(\d{1,3})\s*(?:s\b|seg(?:undos?)?\b|''|")/i;
  function parseSpec(txt) {
    const m = SPEC_RE.exec(txt || '');
    if (!m) {
      const so = SERIES_ONLY_RE.exec(txt || ''), ro = REPS_ONLY_RE.exec(txt || '');
      if (so || ro) return { series: so ? +so[1] : null, reps: ro ? ro[1].replace(/\s+/g, '').replace(/\//g, '-') : null, hit: (so ? so[0] : '') + '|' + (ro ? ro[0] : '') };
      return null;
    }
    let r = m[2].trim().toLowerCase(), reps;
    if (/^(falha|f|m[áa]x|maximo|máximo|amrap)/.test(r)) reps = 'falha';
    else if (/(min|'|s\b|seg|''|")$/.test(r)) reps = r.replace(/\s+/g, ' ').replace(/''|"/g, 's').replace(/'$/, ' min').replace(/\bseg\b/, 's');
    else {
      r = r.replace(/\s*(reps?|repeti[çc][õo]es)$/, '').trim();
      const nums = r.split(/\s*(?:[.\-\/,]|\ba\b|\be\b)\s*/).filter(Boolean);
      // "10-12" (dois números com hífen ou "a") é faixa; 3+ números ou ponto/barra é pirâmide.
      reps = nums.length === 2 && /(-|\ba\b)/.test(r) && !/[.\/]/.test(r) ? nums.join('-') : nums.join('-');
      if (nums.length === 2 && /[.\/]/.test(r)) reps = nums.join('-');
    }
    return { series: +m[1], reps, hit: m[0] };
  }
  function parseKg(txt) {
    const m = new RegExp(NUM + '\\s*(kg|quilos?|lbs?|libras?)\\b', 'i').exec(txt || '');
    if (!m) return null;
    let v = parseFloat(m[1].replace(',', '.')); if (/lb|libra/i.test(m[2])) v = Math.round(v * 0.4536 * 2) / 2;
    return { kg: v, hit: m[0] };
  }
  function parseRest(txt) {
    const t = String(txt || '');
    let k = /(\d{1,2})\s*(?:'|min(?:utos?)?)\s*(\d{1,2})?\s*(?:de\s+)?(?:descanso|intervalo|pausa)/i.exec(t); if (k) return { s: +k[1] * 60 + (k[2] ? +k[2] : 0), hit: k[0] };
    k = /(\d{2,3})\s*(?:s|seg|segundos|'')\s*(?:de\s+)?(?:descanso|intervalo|pausa)/i.exec(t); if (k) return { s: +k[1], hit: k[0] };
    let m = /(?:descanso|intervalo|pausa|rest|desc\.?)\D{0,12}?(\d{1,2})\s*(?:'|min)\s*(\d{1,2})?/i.exec(t);
    if (m) return { s: +m[1] * 60 + (m[2] ? +m[2] : 0), hit: m[0] };
    m = /(?:descanso|intervalo|pausa|rest|desc\.?)\D{0,12}?(\d{1,2}):(\d{2})/i.exec(t); if (m) return { s: +m[1] * 60 + +m[2], hit: m[0] };
    m = /(?:descanso|intervalo|pausa|rest|desc\.?)[^0-9]{0,40}?(\d{2,3})\s*(?:a\s*\d{2,3}\s*)?(?:s\b|seg|segundos|'')/i.exec(t); if (m) return { s: +m[1], hit: m[0] };
    return null;
  }
  // Técnicas: apelido → nome exato do app (TECH). "strong" = pode ser tirada do texto do exercício.
  const TECHS = [
    [/drop\s*-?\s*set\s+mec|mec[aâ]nico/i, 'Drop set mecânico'], [/drop\s*-?\s*set|\bdrop\b|dropset/i, 'Drop set'],
    [/rest\s*['’`]?\s*n\s*['’`]?\s*pause|rest\s*-?\s*pause|\brp\b/i, 'Rest-pause'], [/myo/i, 'Myo-reps'],
    [/parcia/i, 'Repetições parciais'], [/for[çc]ada/i, 'Repetições forçadas'], [/back\s*-?\s*off/i, 'Back-off set'],
    [/fst\s*-?\s*7/i, 'FST-7'], [/\bgvt\b|10\s*x\s*10\b/i, 'GVT (10×10)'], [/pir[aâ]mide\s+decres|decrescente/i, 'Pirâmide decrescente'],
    [/pir[aâ]mide|crescente/i, 'Pirâmide crescente'], [/cluster/i, 'Cluster set'], [/m[ée]todo\s*21|\b21s?\b/i, 'Método 21'],
    [/tri\s*-?\s*set/i, 'Tri-set'], [/gigante|giant/i, 'Série gigante'], [/super\s*-?\s*s[ée]rie|super\s*-?\s*set/i, 'Super-set'],
    [/bi\s*-?\s*set|conjugad/i, 'Bi-set'], [/pr[ée]\s*-?\s*exaust/i, 'Pré-exaustão'], [/p[óo]s\s*-?\s*exaust/i, 'Pós-exaustão'],
    [/negativ|exc[êe]ntric/i, 'Negativa lenta'], [/cad[êe]ncia/i, 'Cadência controlada'], [/1\s*e\s*meia|1½/i, 'Repetição 1½'],
  ];
  const techOf = (txt) => { const t = String(txt || ''); for (const [re, n] of TECHS) if (re.test(t)) return n; return ''; };

  // ---------------- dicionário de academia e reconhecimento ----------------
  const SYN = { puley: 'pulley', pulei: 'pulley', poley: 'pulley', polley: 'pulley', pully: 'pulley', crosover: 'crossover', crossorver: 'crossover', cross: 'crossover', scot: 'scott', scoth: 'scott',
    peg: 'pegada', pegad: 'pegada', gemeos: 'panturrilha', gemeo: 'panturrilha', halter: 'halteres', halt: 'halteres', hlt: 'halteres', maq: 'maquina', unilat: 'unilateral', unil: 'unilateral',
    alt: 'alternada', alter: 'alternada', inc: 'inclinado', incl: 'inclinado', dec: 'declinado', decl: 'declinado', sup: 'supinada', pron: 'pronada', triang: 'triangulo', tric: 'triceps',
    bic: 'biceps', ext: 'extensora', flex: 'flexora', agach: 'agachamento', desenv: 'desenvolvimento', elev: 'elevacao', abd: 'abdominal', mergulho: 'paralelas', barrafixa: 'barra fixa',
    graviton: 'graviton', smith: 'smith', hack: 'hack', stiff: 'stiff', terra: 'terra', voador: 'peck deck', fly: 'crucifixo', pecdeck: 'peck deck', supinado: 'supinada', pronado: 'pronada',
    crucifico: 'crucifixo', crucifixio: 'crucifixo', agachamneto: 'agachamento', supno: 'supino', rosc: 'rosca', remad: 'remada', puxad: 'puxada', polia: 'cabo', roldana: 'cabo', inversa: 'inversa', inverso: 'invertido' };
  const PHR = [[/\b(35|30|45) ?graus?\b|\b(35|30)\b/g, ' inclinado '], [/\bleg ?45\b/g, ' leg press 45 '], [/\bleg\b(?! press)/g, ' leg press '], [/\bflexora mesa\b|\bmesa flexora\b/g, ' mesa flexora '],
    [/\bflexora cadeira\b/g, ' cadeira flexora '], [/\bextensora cadeira\b/g, ' cadeira extensora '], [/\bpulley frente\b|\bpulley frontal\b|\bpuxador frente\b|\bpuxador frontal\b/g, ' puxada frontal '],
    [/\bpulley costas\b|\bpulley nuca\b|\bpuxador costas\b/g, ' puxada nuca '], [/\bpulley articulado\b|\bpuxador articulado\b/g, ' puxada articulada '], [/\bpull ?down\b/g, ' pulldown '],
    [/\bremada baixa (na )?polia\b|\bremada sentada\b/g, ' remada baixa '], [/\bpanturrilha (no )?livre\b|\bpanturrilha em pe\b|\bpanturrilha de pe\b/g, ' panturrilha em pe '],
    [/\btriceps (no )?pulley\b/g, ' triceps pulley '], [/\bpeck ?deck\b|\bpec ?deck\b/g, ' peck deck '], [/\binfra\b/g, ' abdominal infra '], [/\bsupra\b/g, ' abdominal supra '],
    [/\bprancha isometrica\b/g, ' prancha '], [/\bbarra w\b/g, ' barra w '], [/\bc\/\s*/g, ' com '], [/\bremada (cavalinho|t)\b/g, ' remada cavalinho ']];
  const STOP = new Set(['com', 'na', 'no', 'de', 'da', 'do', 'em', 'e', 'a', 'o', 'as', 'os', 'para', 'p', 'livre', 'aparelho', 'isometrica', 'bilateral', 'sentado', 'em pe']);
  function canon(s) {
    let n = ' ' + norm(String(s).replace(/c\//gi, 'com ')) + ' ';
    n = n.split(' ').map((w) => (SYN[w] !== undefined ? SYN[w] : w)).join(' ');
    PHR.forEach(([re, t]) => { n = n.replace(re, t); });
    return n.replace(/\s+/g, ' ').trim();
  }
  const toks = (s) => canon(s).split(' ').filter((w) => w && !STOP.has(w));
  function lev1(a, b) { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, d = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return d + (a.length - i) + (b.length - j) <= 1; }
  const SPECIF = new Set(['unilateral', 'smith', 'maquina', 'cabo', 'polia', 'halteres', 'halter', 'barra', 'inclinado', 'declinado', 'sentado', 'articulado', 'invertido', 'baixa', 'alta', 'aberta', 'fechada', 'supinada', 'pronada', 'neutra', 'banco', 'bola', 'elastico', 'kettlebell', 'invertida', 'pegada', 'corda', 'reta', 'w']);
  let LIB = null;
  function lib() {
    if (LIB) return LIB;
    LIB = (Store.allExercises ? Store.allExercises() : window.LIBRARY || []).map((e) => { const tn = new Set(toks(e.nome)); return { e, n: norm(e.nome), tn, t: new Set([...tn].concat(...(e.alias ? (Array.isArray(e.alias) ? e.alias : [e.alias]) : []).map(toks))) }; });
    return LIB;
  }
  // Devolve { ex, score } — score ≥ 0.6 é aceito como sugestão de nome da biblioteca.
  function match(name) {
    const n = norm(name); if (!n) return null;
    const L = lib();
    const exact = L.find((x) => x.n === n); if (exact) return { ex: exact.e, score: 1 };
    const T = toks(name); if (!T.length) return null;
    let best = null, bs = 0, bestSize = 99;
    for (const x of L) {
      let hit = 0, hn = 0;
      const near = (set, w) => [...set].some((y) => (y.length > 4 && (y.startsWith(w) || w.startsWith(y))) || (w.length > 5 && lev1(w, y)));
      T.forEach((w) => { if (x.tn.has(w)) { hit++; hn++; } else if (x.t.has(w)) hit += 0.85; else if (near(x.tn, w)) { hit += 0.7; hn += 0.7; } else if (near(x.t, w)) hit += 0.6; });
      // nome da biblioteca com especificação que a ficha não tem (unilateral, smith, máquina…) perde um pouco
      let pen = 0; x.tn.forEach((y) => { if (SPECIF.has(y) && T.indexOf(y) < 0) pen += 0.07; });
      const s = (hit / T.length) * 0.75 + (hn / Math.max(x.tn.size, 1)) * 0.25 - pen;
      if (s > bs + 1e-9 || (Math.abs(s - bs) < 1e-9 && best && x.t.size < bestSize)) { bs = s; best = x.e; bestSize = x.t.size; }
    }
    return best ? { ex: best, score: Math.round(bs * 100) / 100 } : null;
  }

  // ---------------- linha de exercício ----------------
  const NOTE_RE = [[/aumentando (o )?peso|progressiv[oa]/i, 'aumentando o peso'], [/alternando|intercalad[oa]s?/i, 'alternando'], [/cada lado|cada perna|cada bra[cç]o/i, 'cada lado'], [/at[ée] a falha/i, 'até a falha']];
  const isHeaderish = (t) => /^(treino|ficha|rotina|dia|sess[aã]o|workout)\b/i.test(clean(t));
  function parseLine(text, cols) {
    cols = cols || {};
    let t = clean(text).replace(/^\s*(?:\d{1,2}\s*[.)\-º°:]|[•·▪◦\-–*➤>])\s*/, '');
    if (!t) return [];
    const obs = [];
    let alt = '';
    const om = /\s(?:ou|OU|\/\/)\s(.+)$/.exec(t);
    if (om && !SPEC_RE.test(om[1].slice(0, 3))) { alt = clean(om[1]); t = t.slice(0, om.index); }
    let parenTec = '';
    const paren = t.match(/\(([^)]*)\)/g); if (paren) paren.forEach((p) => { const inner = p.slice(1, -1); const tq = techOf(inner); if (tq) parenTec = tq; if (!SPEC_RE.test(inner) && !/^\d+$/.test(inner)) obs.push(clean(inner)); t = t.replace(p, ' '); });
    const segs = t.split(/\s\+\s|\s*\+\s*|\s+(?:conjugado com|junto com)\s+/i).map(clean).filter(Boolean);
    const shared = { tec: techOf(cols.tec) || parenTec, rest: parseRest(cols.tec) || parseRest(cols.desc) || (cols.desc && /\d/.test(cols.desc) ? { s: parseInt(cols.desc, 10) * (/min|'/.test(cols.desc) ? 60 : 1) } : null), kg: parseKg(cols.carga) || (cols.carga && /^\d+([.,]\d+)?$/.test(clean(cols.carga)) ? { kg: parseFloat(cols.carga.replace(',', '.')) } : null) };
    const colSpec = parseSpec(cols.sxr) || (cols.series || cols.reps ? { series: parseInt(cols.series, 10) || null, reps: clean(cols.reps) || null } : null);
    const out = segs.map((sg) => {
      let s = sg; const it = { obs: obs.slice() };
      const sp = parseSpec(s); if (sp) { if (sp.hit) sp.hit.split('|').forEach((h) => { if (h) s = s.replace(h, ' '); }); it.series = sp.series; it.reps = sp.reps; }
      const kg = parseKg(s); if (kg) { s = s.replace(kg.hit, ' '); it.kg = kg.kg; }
      const rs = parseRest(s); if (rs) { s = s.replace(rs.hit, ' '); it.rest = rs.s; }
      if (!it.series && !it.reps) { const tm = TIME_RE.exec(s); if (tm) { it.reps = tm[1] ? tm[1] + ' min' : tm[2] + 's'; s = s.replace(tm[0], ' '); } }
      const tq = techOf(s); if (tq && !/^(isometria|pico)/i.test(tq)) { it.tec = tq; s = s.replace(TECHS.find(([, n]) => n === tq)[0], ' ').replace(/\b\d+x\b/i, ' '); }
      NOTE_RE.forEach(([re, n]) => { if (re.test(s)) { if (it.obs.indexOf(n) < 0) it.obs.push(n); s = s.replace(re, ' '); } });
      s = clean(s.replace(/\s+[.\-–:;,]+(\s|$)/g, ' ').replace(/^[.\-–:;,\s]+|[.\-–:;,\s]+$/g, ''));
      it.nomeOrig = titleCase(s);
      return it;
    }).filter((it) => it.nomeOrig && /[a-zà-ú]{2}/i.test(it.nomeOrig));
    out.forEach((it) => {
      if (!it.series && colSpec) { it.series = colSpec.series; it.reps = it.reps || colSpec.reps; }
      if (!it.tec && shared.tec) it.tec = shared.tec;
      if (it.rest == null && shared.rest) it.rest = shared.rest.s;
      if (it.kg == null && shared.kg) it.kg = shared.kg.kg;
      if (cols.obs) it.obs.push(clean(cols.obs));
      if (alt) it.obs.push('ou ' + titleCase(alt));
    });
    // Combinação: quem não trouxe séries copia de quem trouxe.
    if (out.length > 1) { const ref = out.find((x) => x.series) || {}; out.forEach((x) => { if (!x.series) { x.series = ref.series; x.reps = x.reps || ref.reps; } }); }
    return out;
  }

  // ---------------- grade (Excel/CSV) → blocos ----------------
  const DAYS = { dom: 0, domingo: 0, seg: 1, segunda: 1, ter: 2, terca: 2, qua: 3, quarta: 3, qui: 4, quinta: 4, sex: 5, sexta: 5, sab: 6, sabado: 6 };
  const dayOf = (s) => { const n = norm(s).replace(/\s*feira$/, '').split(' ')[0]; return n in DAYS ? DAYS[n] : null; };
  const HEAD_RE = /^(?:treino|ficha|rotina|sess[aã]o|workout)\s*[:\-–]?\s*([a-z0-9]{1,2})?\b\s*[:\-–]?\s*(.*)$/i;
  const DAYHEAD_RE = /^(segunda|ter[cç]a|quarta|quinta|sexta|s[aá]bado|domingo)(?:-feira)?\b\s*[:\-–]?\s*(.*)$/i;
  const DIA_RE = /^dia\s*(\d{1,2})\b\s*[:\-–]?\s*(.*)$/i;
  function headOf(cell) {
    const t = clean(cell); if (!t || t.length > 60) return null;
    let m = HEAD_RE.exec(t); if (m && m[1] && /^(de|da|do|em|no|na)$/i.test(m[1])) m = null; if (m && (m[1] || (m[2] && m[2].length <= 30))) return { key: (m[1] || '').toUpperCase(), nome: clean(m[2]).replace(/^[-–:]\s*/, '') };
    m = DAYHEAD_RE.exec(t); if (m && !SPEC_RE.test(t)) return { key: '', nome: clean(m[2]), dia: dayOf(m[1]) };
    m = DIA_RE.exec(t); if (m) return { key: m[1], nome: clean(m[2]) };
    return null;
  }
  const COLS = { ex: /^(exerc|nome|movimento|atividade|exercise)/, sxr: /^(s ?x ?r|series ?x|series e rep|sets ?x|esquema|prescri)/, series: /^(series?|sets?)$/, reps: /^(rep|repeti|reps)/, carga: /^(carga|peso|kg|load)/, desc: /^(descanso|intervalo|pausa|rest)/, tec: /^(tecnica|metodo|method)/, obs: /^(obs|observa|nota|dica)/ };
  function colMap(cells) {
    const m = {}; cells.forEach((c, i) => { const n = norm(c); for (const k in COLS) if (m[k] == null && COLS[k].test(n)) { m[k] = i; break; } });
    return m.ex != null ? m : null;
  }
  const FOOT_RE = /^(intervalo|descanso entre|bom treino|obs(erva[cç][oõ]es)?\s*(gerais)?\s*:|aer[óo]bico|alongar|alongamento|aquecimento|cardio\b)/i;
  function gridBlocks(G, meta, sheetName) {
    const blocks = [];
    const W = Math.max(0, ...G.map((r) => r.length));
    // agenda (Seg - | A) e cabeçalho geral
    G.forEach((row) => row.forEach((c, j) => {
      const d = dayOf(c); const nx = clean(row[j + 1] || '');
      if (d != null && /^[A-Fa-f]$/.test(nx) && clean(c).length <= 8) (meta.agenda[nx.toUpperCase()] = meta.agenda[nx.toUpperCase()] || []).push(d);
      metaLine(c, meta);
    }));
    // cabeçalhos de bloco
    const heads = [];
    G.forEach((row, i) => row.forEach((c, j) => { const h = headOf(c); if (h) heads.push({ i, j, h }); }));
    if (heads.length) {
      heads.forEach((H, k) => {
        const sameRow = heads.filter((x) => x.i === H.i).map((x) => x.j).sort((a, b) => a - b);
        const nextJ = sameRow.find((j) => j > H.j); const j1 = nextJ != null ? nextJ : W;
        const below = heads.filter((x) => x.i > H.i && x.j >= H.j && x.j < j1).map((x) => x.i); const i1 = below.length ? Math.min(...below) : G.length;
        const b = { key: H.h.key, nome: H.h.nome, dia: H.h.dia, rows: [], rest: null };
        let cm = null, r = H.i + 1, jEnd = j1;
        // acha o cabeçalho de colunas do bloco para saber a largura
        for (let rr = H.i + 1; rr < Math.min(i1, H.i + 5); rr++) { const mm = colMap((G[rr] || []).slice(H.j, j1).map(clean)); if (mm) { jEnd = Math.min(j1, H.j + Math.max(...Object.values(mm)) + 1); break; } }
        for (; r < i1; r++) {
          const cells = (G[r] || []).slice(H.j, jEnd).map(clean);
          if (!cells.some(Boolean)) continue;
          if (!cm) { const mm = colMap(cells); if (mm) { cm = mm; continue; } }
          const first = cells[cm ? cm.ex : 0] || cells.find(Boolean);
          if (!first || (dayOf(first) != null && first.length <= 9)) continue;
          if (!cm && b.rows.length === 0) { let nx = r + 1; while (nx < i1 && !(G[nx] || []).slice(H.j, jEnd).some((c) => clean(c))) nx++; if (nx < i1 && colMap((G[nx] || []).slice(H.j, jEnd).map(clean))) { if (!b.nome) b.nome = first; else b.sub = first; continue; } }
          if (!cm && !b.nome && b.rows.length === 0 && !parseSpec(cells.join(' ')) && cells.filter(Boolean).length === 1 && !match(first) ) { b.nome = first; continue; }
          if (!cm && b.rows.length === 0 && !b.sub && cells.filter(Boolean).length === 1 && !parseSpec(first) && (!match(first) || match(first).score < 0.6)) { b.sub = first; continue; }
          if (FOOT_RE.test(first)) { const rs = parseRest(cells.join(' ')) || (/intervalo|descanso/i.test(first) ? { s: parseInt((first.match(/(\d{2,3})/) || [])[1], 10) } : null); if (rs && rs.s) b.rest = rs.s; meta.ignored.push(first); continue; }
          const rp = /^(repetir|repete|igual ao?|mesmo do?)\s+(?:o\s+)?treino\s+([a-z0-9])/i.exec(first); if (rp) { b.repeat = rp[2].toUpperCase(); continue; }
          const g = (k2) => (cm && cm[k2] != null ? cells[cm[k2]] : '');
          b.rows.push({ text: first, cols: cm ? { sxr: g('sxr'), series: g('series'), reps: g('reps'), carga: g('carga'), desc: g('desc'), tec: g('tec'), obs: g('obs') } : { sxr: cells.slice(1).find((c) => parseSpec(c)) || '', tec: cells.slice(1).find((c) => techOf(c)) || '' } });
        }
        if (b.sub && !b.nome) b.nome = b.sub;
        blocks.push(b);
      });
      return blocks;
    }
    // Sem cabeçalho de bloco: tabela com cabeçalho (uma linha por exercício)
    const hr = G.findIndex((row) => colMap(row.map(clean)));
    if (hr >= 0) {
      const cm = colMap(G[hr].map(clean)); const tcol = G[hr].map(norm).findIndex((h) => /^(treino|dia|ficha|divisao|sessao)/.test(h));
      const byKey = {};
      G.slice(hr + 1).forEach((row) => {
        const cells = row.map(clean); const first = cells[cm.ex]; if (!first) return;
        const tk = tcol >= 0 ? cells[tcol] || 'A' : sheetName || 'A';
        let b = byKey[tk]; if (!b) { const h = headOf('Treino ' + tk) || {}; b = byKey[tk] = { key: /^[A-Z0-9]{1,2}$/i.test(tk) ? tk.toUpperCase() : (h.key || ''), nome: /^[A-Z0-9]{1,2}$/i.test(tk) ? '' : tk, rows: [] }; blocks.push(b); }
        const g = (k2) => (cm[k2] != null ? cells[cm[k2]] : '');
        b.rows.push({ text: first, cols: { sxr: g('sxr'), series: g('series'), reps: g('reps'), carga: g('carga'), desc: g('desc'), tec: g('tec'), obs: g('obs') } });
      });
      return blocks;
    }
    // Sem nada: lista simples (nome da aba vira o treino)
    const b = { key: '', nome: sheetName || '', rows: [] };
    G.forEach((row) => { const cells = row.map(clean).filter(Boolean); if (!cells.length) return; const t = cells.join(' '); if (metaLine(t, meta, true) || FOOT_RE.test(t)) return; if (parseSpec(t) || (match(cells[0]) || {}).score >= 0.6) b.rows.push({ text: cells[0], cols: { sxr: cells.slice(1).join(' ') } }); else meta.ignored.push(t); });
    if (b.rows.length) blocks.push(b);
    return blocks;
  }
  function metaLine(c, meta, test) {
    const t = clean(c); let m;
    if ((m = /^objetivo\s*[:\-]\s*(.+)$/i.exec(t))) { meta.objetivo = meta.objetivo || titleCase(clean(m[1])); return true; }
    if ((m = /^(nome|aluno|cliente)\s*[:\-]\s*(.+)$/i.exec(t))) return true;
    if (/^(in[ií]cio|data|validade|t[ée]rmino|vencimento)\s*[:\-]/i.test(t)) return true;
    if ((m = /(\d{1,2})\s*semanas/i.exec(t)) && !meta.semanas) { meta.semanas = +m[1]; if (test) return true; }
    const rs = parseRest(t); if (rs && /cada s[ée]rie|entre (as )?s[ée]ries|entre s[ée]ries/i.test(t) && !meta.rest) meta.rest = rs.s;
    else if (!meta.rest && (m = /descanso[^.]{0,40}?(\d{2,3})\s*segundos/i.exec(t))) meta.rest = +m[1];
    return false;
  }

  // ---------------- PDF → linhas com posição → blocos ----------------
  async function pdfBlocks(buf, meta) {
    const pdfjs = await PDFLib();
    const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
    const words = [];
    for (let p = 1; p <= Math.min(doc.numPages, 30); p++) {
      const page = await doc.getPage(p); const vp = page.getViewport({ scale: 1 }); const tc = await page.getTextContent();
      tc.items.forEach((it) => {
        if (!it.str || !it.str.trim()) return;
        const x = it.transform[4], y = vp.height - it.transform[5], w = it.width || 0;
        // quebra o item em palavras (posição aproximada pela largura)
        // Item inteiro; só separa quando há espaço grande (colunas coladas num item só).
        it.str.split(/\s{3,}/).forEach((s, k, arr) => { if (s.trim()) words.push({ p, x: x + (k ? (w * it.str.indexOf(s)) / it.str.length : 0), y, s: s.trim(), w: arr.length === 1 ? w : (w * s.length) / it.str.length }); });
      });
    }
    if (!words.length) throw new Error('Este PDF é uma imagem (sem texto). Envie o arquivo original (Word, Excel) ou uma planilha.');
    words.sort((a, b) => a.p - b.p || a.y - b.y || a.x - b.x);
    const lines = [];
    words.forEach((w) => { const L = lines[lines.length - 1]; if (L && L.p === w.p && Math.abs(L.y - w.y) < 3) L.w.push(w); else lines.push({ p: w.p, y: w.y, w: [w] }); });
    lines.forEach((L) => {
      L.w.sort((a, b) => a.x - b.x);
      // junta pedaços colados ("4X1" + "5" = "4X15"): começo do próximo encosta no fim do anterior
      const m = []; L.w.forEach((w) => { const q = m[m.length - 1]; if (q && w.x - (q.x + (q.w || 0)) < 1.6 && w.x - (q.x + (q.w || 0)) > -2) { q.s += w.s; q.w = w.x + (w.w || 0) - q.x; } else m.push(Object.assign({}, w)); });
      L.w = m; L.t = L.w.map((w) => w.s).join(' ');
    });
    const allText = lines.map((L) => L.t).join('\n');
    allText.split('\n').forEach((t) => metaLine(t, meta));
    if (!meta.rest) { const mm = /descanso[^.]{0,60}?(\d{2,3})\s*segundos/i.exec(allText.replace(/\n/g, ' ')) || /intervalo[^.]{0,40}?(\d{2,3})\s*(?:a\s*\d{2,3}\s*)?(?:s\b|seg)/i.exec(allText.replace(/\n/g, ' ')); if (mm) meta.rest = +mm[1]; }
    const blocks = []; let cols = null;
    const isSerieWord = (s) => /^(s[ée]ries?|sxr|reps?|repeti[çc][õo]es|s\s*x\s*r)$/i.test(s);
    for (const L of lines) {
      const ws = L.w;
      const heads = []; ws.forEach((w, i) => { const m = /^treino\s+([a-z0-9]{1,2})\b\s*[-–:]?\s*(.*)$/i.exec(w.s) || (/^treino$/i.test(w.s) && ws[i + 1] && /^[A-Z0-9]{1,2}$/i.test(ws[i + 1].s) ? [0, ws[i + 1].s, ''] : null); if (m && !(ws[i - 1] && /^(repetir|repete|igual|mesmo)$/i.test(ws[i - 1].s)) && !/^(repetir|repete)/i.test(w.s)) heads.push({ i, key: m[1].toUpperCase(), rest: m[2] || '' }); });
      if (heads.length && (heads.length > 1 || ws.some((w) => isSerieWord(w.s)) || ws.length <= 6)) {
        const sers = ws.filter((w) => isSerieWord(w.s));
        cols = heads.map((H, n) => ({ b: { key: H.key, nome: clean(H.rest), rows: [] }, x: ws[H.i].x, sx: sers[n] ? sers[n].x - 2 : null }));
        cols.forEach((c, n) => { c.x0 = n === 0 ? -1 : (cols[n - 1].sx != null ? cols[n - 1].sx + 38 : c.x - 25); });
        cols.forEach((c, n) => { c.x1 = n + 1 < cols.length ? cols[n + 1].x0 : 1e9; blocks.push(c.b); });
        continue;
      }
      if (/bom treino|a dor [ée] a fraqueza/i.test(L.t) || FOOT_RE.test(L.t.replace(/^[•·\-\s]+/, ''))) { if (cols) meta.ignored.push(clean(L.t)); cols = null; continue; }
      if (!cols) {
        // lista em texto: "TREINO A - PEITO" / "Segunda" / "Dia 1" abrem bloco; linhas com séries viram exercício
        const h = headOf(L.t);
        if (h && !parseSpec(L.t)) { blocks.push({ key: h.key, nome: h.nome, dia: h.dia, rows: [], free: true }); continue; }
        const fb = blocks[blocks.length - 1];
        if (fb && fb.free && (parseSpec(L.t) || (match(L.t) || {}).score >= 0.6)) { fb.rows.push({ text: L.t, cols: {} }); continue; }
        if (fb && fb.free && fb.rows.length && /^(aumentando|o peso|peso|intercalad|alternando|\d+\s*x)/i.test(norm(L.t))) { fb.rows[fb.rows.length - 1].text += ' ' + L.t; continue; }
        if (L.t.trim() && !metaLine(L.t, meta, true)) meta.ignored.push(clean(L.t));
        continue;
      }
      for (const c of cols) {
        const cw = ws.filter((w) => w.x >= c.x0 && w.x < c.x1); if (!cw.length) continue;
        const name = clean(cw.filter((w) => c.sx == null || w.x < c.sx).map((w) => w.s).join(' ')).replace(/\s+[.\-]$/, '');
        let ser = clean(cw.filter((w) => c.sx != null && w.x >= c.sx).map((w) => w.s).join(' ')); if (ser === '.' || ser === '-') ser = '';
        if (!name && !ser) continue;
        const rp = /^(repetir|repete|igual ao?|mesmo do?)\s+(?:o\s+)?treino\s+([a-z0-9])/i.exec(name); if (rp) { c.b.repeat = rp[2].toUpperCase(); continue; }
        const R = c.b.rows, prev = R.length ? R[R.length - 1].text : '';
        const prevHasOpenCombo = /\+\s*[^+]*$/.test(prev) && !SPEC_RE.test(prev.split('+').pop());
        const cont = R.length && !ser && (/^(aumentando|o peso|peso|intercalad|alternando|\d+\s*[x×])/i.test(norm(name)) || /(\+|\b(com|o|na|no|de|da|do|e|em))$/i.test(prev.trim()) || prevHasOpenCombo || (!SPEC_RE.test(name) && !match(name) && name.split(' ').length <= 2 && !/\d/.test(prev.slice(-3))));
        if (cont) R[R.length - 1].text = prev + ' ' + name;
        else R.push({ text: name, cols: { sxr: ser } });
      }
    }
    return blocks;
  }

  // ---------------- blocos → modelo → CSV ----------------
  function buildModel(blocks, meta) {
    const treinos = []; let auto = 0;
    blocks.forEach((b) => {
      if (!b.rows.length && !b.repeat) return;
      const key = b.key && /^[A-Z]$/.test(b.key) ? b.key : String.fromCharCode(65 + auto);
      auto = Math.max(auto, key.charCodeAt(0) - 64);
      const T = { key, nome: titleCase(clean(b.nome || '')), dias: b.dia != null ? [b.dia] : [], rest: b.rest || null, repeat: b.repeat || '', items: [] };
      let gi = 0;
      b.rows.forEach((r) => {
        if (isHeaderish(r.text) && !parseSpec(r.text)) return;
        const its = parseLine(r.text, r.cols);
        if (!its.length) { meta.ignored.push(clean(r.text)); return; }
        const gid = its.length > 1 ? 'G' + (++gi) : '';
        const gtec = its.length === 2 ? 'Bi-set' : its.length === 3 ? 'Tri-set' : its.length > 3 ? 'Série gigante' : '';
        its.forEach((it) => {
          const m = match(it.nomeOrig);
          it.nome = m && m.score >= 0.6 ? m.ex.nome : it.nomeOrig; it.score = m ? m.score : 0; it.renamed = it.nome !== it.nomeOrig;
          if (gid) { it.grupo = gid; it.tecG = gtec; }
          T.items.push(it);
        });
      });
      treinos.push(T);
    });
    treinos.forEach((T) => { if (T.repeat && !T.items.length) { const src = treinos.find((x) => x.key === T.repeat); if (src) { T.items = src.items.map((x) => Object.assign({}, x)); if (!T.nome) T.nome = src.nome; } } });
    Object.keys(meta.agenda).forEach((k) => { const T = treinos.find((x) => x.key === k); if (T) meta.agenda[k].forEach((d) => { if (T.dias.indexOf(d) < 0) T.dias.push(d); }); });
    return { plano: meta.plano, objetivo: meta.objetivo || '', semanas: meta.semanas || 0, rest: meta.rest || null, treinos: treinos.filter((t) => t.items.length), ignored: Array.from(new Set(meta.ignored.filter(Boolean))).slice(0, 40) };
  }
  const DN = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
  function toCSV(M) {
    const q = (v) => { v = v == null ? '' : String(v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const lines = ['plano;semanas;treino;dia;exercicio;series;repeticoes;carga_kg;descanso_s;observacao;tecnica;grupo'];
    M.treinos.forEach((T) => T.items.forEach((it) => {
      const obs = it.obs.slice(); if (it.renamed) obs.unshift('na ficha: ' + it.nomeOrig);
      lines.push([M.plano, M.semanas || '', T.key + ' - ' + (T.nome || 'Treino ' + T.key), T.dias.map((d) => DN[d]).join('/'), it.nome, it.series || '', it.reps || '', it.kg != null ? String(it.kg).replace('.', ',') : '',
        it.rest || T.rest || M.rest || '', obs.join(' · '), it.grupo ? it.tecG : it.tec || '', it.grupo || ''].map(q).join(';'));
    }));
    return lines.join('\n');
  }

  // ---------------- leitura do arquivo ----------------
  function looksCanonical(text) { const h = String(text).split(/\r?\n/)[0] || ''; const n = norm(h); return /\btreino\b/.test(n) && /\bexercicio\b/.test(n); }
  function splitCSV(text) {
    const first = text.split(/\r?\n/)[0] || ''; const sep = (first.match(/;/g) || []).length >= (first.match(/,/g) || []).length ? (first.includes(';') ? ';' : first.includes('\t') ? '\t' : ',') : ',';
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) { const c = text[i]; if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c; }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  function decode(buf) { let t = new TextDecoder('utf-8').decode(buf); if ((t.match(/�/g) || []).length > 2) t = new TextDecoder('windows-1252').decode(buf); return t.replace(/^﻿/, ''); }
  async function read(file) {
    if (file.size > 15 * 1024 * 1024) throw new Error('Arquivo grande demais (máx. 15 MB).');
    const buf = await file.arrayBuffer(); const u = new Uint8Array(buf.slice(0, 8));
    const name = file.name || 'treino'; const ext = (name.split('.').pop() || '').toLowerCase();
    const meta = { plano: titleCase(clean(name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').replace(/\s*-\s*/g, ' - '))).slice(0, 40) || 'Plano importado', agenda: {}, ignored: [] };
    let blocks = [], kind;
    if (u[0] === 0x25 && u[1] === 0x50 && u[2] === 0x44 && u[3] === 0x46) { kind = 'PDF'; blocks = await pdfBlocks(buf, meta); }
    else if ((u[0] === 0x50 && u[1] === 0x4b) || (u[0] === 0xd0 && u[1] === 0xcf) || /^(xlsx|xls|ods|xlsm)$/.test(ext)) {
      kind = 'Excel'; const X = await XLSXLib(); const wb = X.read(buf, { type: 'array' });
      wb.SheetNames.forEach((sn) => { const G = X.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: false, defval: '', blankrows: true }); const bl = gridBlocks(G, meta, wb.SheetNames.length > 1 ? sn : ''); blocks = blocks.concat(bl); });
    } else {
      kind = 'Texto'; const text = decode(buf);
      if (looksCanonical(text)) return { canonical: text, kind: 'CSV' };
      const G = splitCSV(text);
      blocks = G.some((r) => r.length > 1) ? gridBlocks(G, meta, '') : await (async () => { const L = text.split(/\r?\n/).map((t) => [t]); return gridBlocks(L, meta, ''); })();
    }
    const M = buildModel(blocks, meta); M.kind = kind;
    if (!M.treinos.length) throw new Error('Não encontrei exercícios neste arquivo. Veja o modelo em "Importar planilha".');
    return M;
  }

  // ---------------- prévia do plano ----------------
  function Preview(M, onGo) {
    let open = M.treinos.length <= 2 ? 'all' : M.treinos[0].key, showIg = false;
    const nEx = M.treinos.reduce((a, t) => a + t.items.length, 0), nNew = M.treinos.reduce((a, t) => a + t.items.filter((i) => i.score < 0.6).length, 0), nG = M.treinos.reduce((a, t) => a + new Set(t.items.filter((i) => i.grupo).map((i) => i.grupo)).size, 0);
    const dn = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    return {
      hideNav: true, footer: true,
      render: () => `<div class="topbar"><button class="icon-btn" data-a="back">${icon('back')}</button><h1>Prévia do plano</h1></div><div class="content ip">
        <div class="ip-hero"><span class="k">${esc(M.kind)} lido sem internet</span><b>${esc(M.plano)}</b>${M.objetivo ? `<small>${esc(M.objetivo)}</small>` : ''}
          <div class="ip-n"><span><b class="num">${M.treinos.length}</b> treinos</span><span><b class="num">${nEx}</b> exercícios</span>${nG ? `<span><b class="num">${nG}</b> combinações</span>` : ''}${M.rest ? `<span><b class="num">${M.rest}</b> s descanso</span>` : ''}</div>
          ${nNew ? `<div class="ip-warn">${icon('alert', 'sm')}${nNew} ${nNew === 1 ? 'nome não está' : 'nomes não estão'} na biblioteca: você confere em seguida.</div>` : ''}</div>
        ${M.treinos.map((T) => { const on = open === 'all' || open === T.key;
          return `<div class="card ip-t"><button class="ip-th" data-a="tog" data-k="${T.key}"><span class="ip-l">${esc(T.key)}</span><span class="grow"><b>${esc(T.nome || 'Treino ' + T.key)}</b><small>${T.items.length} exercícios${T.dias.length ? ' · ' + T.dias.map((d) => dn[d]).join(', ') : ''}${T.repeat ? ' · repete o ' + esc(T.repeat) : ''}</small></span>${icon(on ? 'up' : 'down', 'sm')}</button>
            ${on ? `<div class="ip-list">${T.items.map((it, i) => { const prevG = i && T.items[i - 1].grupo === it.grupo && it.grupo;
              return `<div class="ip-it${it.grupo ? ' g' : ''}${prevG ? ' gc' : ''}"><div class="grow"><b>${esc(it.nome)}</b>${it.renamed ? `<small class="ip-orig">na ficha: ${esc(it.nomeOrig)}</small>` : ''}${it.score < 0.6 ? `<small class="ip-new">novo · você confere o músculo</small>` : ''}
                <small>${it.series ? it.series + ' × ' + esc(it.reps || '?') : esc(it.reps || 'sem séries')}${it.kg ? ' · ' + String(it.kg).replace('.', ',') + ' kg' : ''}${it.rest ? ' · ' + it.rest + ' s' : ''}${it.grupo ? ' · ' + esc(it.tecG) : it.tec ? ' · ' + esc(it.tec) : ''}${it.obs.length ? ' · ' + esc(it.obs.join(' · ')) : ''}</small></div></div>`; }).join('')}</div>` : ''}</div>`; }).join('')}
        ${M.ignored.length ? `<button class="ip-ig" data-a="ig">${icon(showIg ? 'up' : 'down', 'sm')}${M.ignored.length} ${M.ignored.length === 1 ? 'linha não usada' : 'linhas não usadas'} (títulos, avisos, frases)</button>${showIg ? `<div class="ip-igl">${M.ignored.map((t) => `<div>${esc(t)}</div>`).join('')}</div>` : ''}` : ''}
        <div class="tiny faint" style="margin:14px 2px 0">Confira se os treinos e as séries estão certos. Depois de importar, tudo pode ser editado no plano.</div></div>
        <div class="footer"><button class="btn lime" data-a="go">Continuar</button></div>`,
      actions: {
        back: pop, tog: (ds) => { open = open === ds.k ? '' : ds.k; refresh(); }, ig: () => { showIg = !showIg; refresh(); },
        go: () => { pop(); setTimeout(() => onGo(toCSV(M)), 50); },
      },
    };
  }

  // ---------------- entrada ----------------
  function pick(onCSV) {
    const inp = document.createElement('input'); inp.type = 'file';
    inp.accept = '.csv,.txt,.tsv,.xlsx,.xls,.xlsm,.ods,.pdf,text/csv,text/plain,application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.oasis.opendocument.spreadsheet';
    inp.style.display = 'none';
    inp.onchange = async () => {
      const f = inp.files && inp.files[0]; inp.remove(); if (!f) return;
      toast('Lendo ' + (f.name || 'arquivo') + '…');
      try { const M = await read(f); if (M.canonical) { onCSV(M.canonical); return; } push(Preview(M, onCSV)); }
      catch (e) { toast(e && e.message ? e.message : 'Não foi possível ler o arquivo'); }
    };
    document.body.appendChild(inp); inp.click();
  }

  window.ImportPlus = { pick, read, parseLine, parseSpec, parseRest, parseKg, techOf, match, canon, toCSV, buildModel, gridBlocks, Preview };
})();
