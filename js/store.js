// Dados do app: tudo fica salvo no próprio celular (localStorage do WebView).
(function () {
  'use strict';

  const KEY = 'meutreino.v1';
  const DAY = 86400000;
  const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const WEEKDAYS_LONG = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const GROUPS = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Pernas', 'Posterior', 'Glúteos', 'Panturrilha', 'Trapézio', 'Abdômen', 'Cardio', 'Outro'];

  const uid = (p) => (p || 'id') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ---------- datas ----------
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  function weekStartOf(d, ws) {
    const x = new Date(d); x.setHours(0, 0, 0, 0);
    const diff = (x.getDay() - ws + 7) % 7;
    return addDays(x, -diff);
  }

  // ---------- planos-modelo ----------
  // Cada item: [id do exercício na biblioteca, séries, repetições, carga sugerida, descanso em s]
  const TEMPLATES = [
    // Longevidade 60+ (aprovado em 17/11): força, potência e equilíbrio. Dias escolhidos na folha (2 ou 3).
    // gentle: semanas 1–2 com 2 séries e carga subindo em passos menores. Bicicleta em segundos (360 = 6 min).
    {
      key: 'longevidade', name: 'Longevidade 60+', goal: 'Saúde e longevidade · força e equilíbrio', weeks: 8, novo: true, gentle: true,
      notes: { ex31: 'Suba rápido, desça em 3 segundos', lx01: 'Suba rápido, desça em 3 segundos', ex78: 'Ombros para baixo, passos curtos e firmes', sx04: 'Perto de um apoio · 20 s de cada lado', nx107: 'Cada lado', nx105: 'Cada lado' },
      workouts: [
        ['A', 'Força e equilíbrio', [1, 5], [['tx04', 1, '360', 0, 0], ['ex31', 3, '12', 40, 90], ['ex94', 3, '12', 15, 90], ['ex18', 3, '12', 20, 90], ['ex40', 3, '12', 0, 90], ['ex155', 2, '15', 20, 60], ['sx04', 3, '20', 0, 45], ['nx107', 2, '8', 0, 45]]],
        ['B', 'Potência e marcha', [3], [['tx04', 1, '360', 0, 0], ['lx01', 3, '10', 0, 90], ['ex17', 3, '12', 25, 90], ['ex157', 2, '12', 10, 90], ['ex36', 2, '12', 15, 90], ['ex78', 3, '30', 8, 90], ['lx02', 3, '10', 0, 45], ['nx105', 2, '10', 5, 45]]],
      ],
    },
    {
      key: 'abcde', name: 'ABCDE Hipertrofia', goal: 'Hipertrofia · 5 dias', weeks: 4,
      workouts: [
        ['A', 'Peito e Tríceps', [1], [['ex01', 4, '10', 40, 90], ['ex02', 3, '10', 18, 90], ['ex04', 3, '12', 14, 60], ['ex11', 3, '12', 25, 60], ['ex13', 3, '10', 20, 60]]],
        ['B', 'Costas e Bíceps', [2], [['ex17', 4, '10', 45, 90], ['ex18', 3, '10', 40, 90], ['ex20', 3, '10', 20, 60], ['ex25', 3, '10', 20, 60], ['ex27', 3, '12', 10, 60]]],
        ['C', 'Pernas', [3], [['ex30', 4, '8', 50, 120], ['ex31', 4, '12', 120, 90], ['ex34', 3, '12', 40, 60], ['ex38', 3, '10', 12, 60], ['ex42', 4, '15', 40, 45]]],
        ['D', 'Ombros e Abdômen', [4], [['ex43', 4, '10', 14, 90], ['ex46', 4, '12', 8, 60], ['ex48', 3, '12', 6, 60], ['ex49', 3, '15', 20, 60], ['ex53', 3, '15', 25, 45]]],
        ['E', 'Posterior e Glúteos', [5], [['ex37', 4, '10', 40, 90], ['ex35', 4, '12', 35, 60], ['ex39', 4, '10', 60, 90], ['ex36', 3, '12', 30, 60], ['ex41', 4, '15', 30, 45]]],
      ],
    },
    {
      key: 'abc', name: 'ABC Clássico', goal: 'Hipertrofia · 3 dias', weeks: 4,
      workouts: [
        ['A', 'Peito, Ombros e Tríceps', [1], [['ex01', 4, '10', 40, 90], ['ex02', 3, '10', 18, 90], ['ex43', 3, '10', 14, 90], ['ex46', 3, '12', 8, 60], ['ex11', 3, '12', 25, 60]]],
        ['B', 'Costas e Bíceps', [3], [['ex17', 4, '10', 45, 90], ['ex19', 3, '10', 40, 90], ['ex20', 3, '10', 20, 60], ['ex25', 3, '10', 20, 60], ['ex27', 3, '12', 10, 60]]],
        ['C', 'Pernas completo', [5], [['ex30', 4, '8', 50, 120], ['ex31', 3, '12', 120, 90], ['ex37', 3, '10', 40, 90], ['ex35', 3, '12', 35, 60], ['ex41', 4, '15', 30, 45]]],
      ],
    },
    {
      key: 'abcd', name: 'ABCD Intermediário', goal: 'Hipertrofia · 4 dias', weeks: 4,
      workouts: [
        ['A', 'Peito e Tríceps', [1], [['ex01', 4, '8-10', 40, 90], ['ex02', 3, '10', 18, 90], ['ex06', 3, '12', 15, 60], ['ex11', 3, '12', 25, 60], ['ex12', 3, '10', 20, 60]]],
        ['B', 'Costas e Bíceps', [2], [['ex17', 4, '10', 45, 90], ['ex19', 4, '8-10', 40, 90], ['ex18', 3, '12', 40, 60], ['ex25', 3, '10', 20, 60], ['ex28', 3, '12', 15, 60]]],
        ['C', 'Pernas', [4], [['ex30', 4, '8', 50, 120], ['ex31', 4, '12', 120, 90], ['ex37', 3, '10', 40, 90], ['ex35', 3, '12', 35, 60], ['ex42', 4, '15', 40, 45]]],
        ['D', 'Ombros e Abdômen', [5], [['ex44', 4, '8-10', 30, 90], ['ex46', 4, '12', 8, 60], ['ex48', 3, '12', 6, 60], ['ex51', 3, '12', 16, 60], ['ex54', 3, '12', 0, 45]]],
      ],
    },
    {
      key: 'full', name: 'Full Body Iniciante', goal: 'Condicionamento · 3 dias', weeks: 6,
      workouts: [
        ['A', 'Corpo inteiro A', [1], [['ex30', 3, '10', 30, 90], ['ex01', 3, '10', 30, 90], ['ex17', 3, '12', 35, 60], ['ex43', 3, '12', 10, 60], ['ex55', 3, '30s', 0, 45]]],
        ['B', 'Corpo inteiro B', [3], [['ex31', 3, '12', 80, 90], ['ex08', 3, '10', 0, 60], ['ex18', 3, '12', 30, 60], ['ex46', 3, '12', 6, 60], ['ex52', 3, '15', 0, 45]]],
        ['C', 'Corpo inteiro C', [5], [['ex39', 3, '12', 30, 90], ['ex02', 3, '10', 14, 90], ['ex20', 3, '10', 16, 60], ['ex25', 3, '12', 15, 60], ['ex10', 3, '12', 20, 60]]],
      ],
    },
    {
      key: 'avancado', name: 'ABC Avançado (técnicas)', goal: 'Hipertrofia · 3 dias · técnicas avançadas', weeks: 4,
      workouts: [
        ['A', 'Peito e Tríceps', [1], [
          ['ex01', 4, '12-10-8-6', 40, 120, { id: 'pircresc' }],
          ['ex04', 3, '12', 14, 60, null, { g: 'a', t: 'biset' }], ['ex06', 3, '12', 15, 75, null, { g: 'a', t: 'biset' }],
          ['ex11', 3, '12', 25, 60, { id: 'drop', qtd: 2, pct: 20 }],
          ['ex13', 7, '8-12', 15, 30, { id: 'fst7' }]]],
        ['B', 'Costas e Bíceps', [3], [
          ['ex17', 3, '10', 45, 90, { id: 'restpause', qtd: 2, pausa: 15 }],
          ['ex18', 3, '12', 40, 60, null, { g: 'b', t: 'biset' }], ['ex23', 3, '12', 20, 75, null, { g: 'b', t: 'biset' }],
          ['ex25', 3, '21', 15, 60, { id: 'r21' }],
          ['ex27', 3, '10', 12, 60, { id: 'drop', qtd: 1, pct: 25 }]]],
        ['C', 'Pernas', [5], [
          ['ex34', 3, '15', 35, 60, null, { g: 'c', t: 'preexaustao' }], ['ex30', 3, '10', 50, 120, null, { g: 'c', t: 'preexaustao' }],
          ['ex31', 3, '12', 120, 90, { id: 'myoreps', qtd: 4, reps: 4, pausa: 5 }],
          ['ex35', 5, '10', 35, 60, { id: 'negativa', seg: 4 }],
          ['ex41', 7, '8-12', 30, 30, { id: 'fst7' }]]],
      ],
    },
    {
      key: 'ppl', name: 'Push/Pull/Legs', goal: 'Hipertrofia · 6 dias · empurrar, puxar e pernas', weeks: 6,
      workouts: [
        ['A', 'Push · empurrar', [1], [['ex01', 4, '6-8', 50, 150], ['ex44', 3, '8', 30, 120], ['ex02', 3, '10', 18, 90], ['ex46', 3, '12', 8, 60], ['ex11', 3, '12', 25, 60]]],
        ['B', 'Pull · puxar', [2], [['ex24', 3, '5', 80, 180], ['ex22', 3, '8', 0, 120], ['ex19', 3, '8', 40, 90], ['ex49', 3, '15', 20, 60], ['ex25', 3, '10', 20, 60]]],
        ['C', 'Legs · pernas', [3], [['ex30', 4, '6-8', 60, 150], ['ex37', 3, '10', 40, 90], ['ex31', 3, '12', 120, 90], ['ex35', 3, '12', 35, 60], ['ex42', 4, '15', 40, 45]]],
        ['D', 'Push · empurrar 2', [4], [['ex43', 4, '8-10', 16, 90], ['ex16', 3, '8', 40, 120], ['ex05', 3, '12', 12, 60], ['ex46', 4, '15', 6, 45], ['ex12', 3, '10', 20, 60]]],
        ['E', 'Pull · puxar 2', [5], [['ex17', 4, '10', 45, 90], ['ex20', 3, '10', 22, 75], ['ex18', 3, '12', 40, 60], ['ex48', 3, '15', 6, 45], ['ex27', 3, '12', 12, 60]]],
        ['F', 'Legs · pernas 2', [6], [['ex32', 4, '10', 60, 120], ['ex38', 3, '10', 12, 75], ['ex34', 3, '15', 35, 60], ['ex36', 3, '12', 30, 60], ['ex41', 4, '15', 30, 45]]],
      ],
    },
    {
      key: 'upperlower', name: 'Upper/Lower', goal: 'Força e hipertrofia · 4 dias · superior e inferior', weeks: 6,
      workouts: [
        ['A', 'Superior 1', [1], [['ex01', 4, '6-8', 50, 150], ['ex19', 4, '8', 40, 120], ['ex44', 3, '8', 30, 90], ['ex17', 3, '10', 45, 75], ['ex25', 2, '12', 20, 60], ['ex10', 2, '12', 25, 60]]],
        ['B', 'Inferior 1', [2], [['ex30', 4, '6-8', 60, 150], ['ex37', 3, '10', 40, 120], ['ex31', 3, '12', 120, 90], ['ex35', 3, '12', 35, 60], ['ex42', 4, '12', 40, 45]]],
        ['C', 'Superior 2', [4], [['ex02', 3, '10', 18, 90], ['ex20', 3, '10', 22, 75], ['ex43', 3, '10', 14, 75], ['ex18', 3, '12', 40, 60], ['ex27', 2, '12', 12, 60], ['ex11', 2, '12', 25, 60]]],
        ['D', 'Inferior 2', [5], [['ex24', 3, '5', 80, 180], ['ex32', 3, '10', 60, 120], ['ex39', 3, '10', 60, 90], ['ex36', 3, '12', 30, 60], ['ex41', 4, '15', 30, 45]]],
      ],
    },
    {
      key: 'w531', name: '5/3/1 Boring But Big', goal: 'Força · 4 dias · ciclos de 4 semanas (Wendler)', weeks: 4,
      workouts: [
        ['A', 'Desenvolvimento', [1], [['ex44', 3, '5/3/1', 40, 180, { id: 'w531' }], ['ex44', 5, '10', 20, 90], ['ex17', 5, '10', 40, 90], ['ex46', 3, '15', 6, 45]]],
        ['B', 'Levantamento terra', [2], [['ex24', 3, '5/3/1', 120, 180, { id: 'w531' }], ['ex24', 5, '10', 60, 120], ['ex19', 3, '10', 40, 75], ['ex54', 3, '12', 0, 60]]],
        ['C', 'Supino', [4], [['ex01', 3, '5/3/1', 70, 180, { id: 'w531' }], ['ex01', 5, '10', 35, 90], ['ex20', 5, '10', 20, 75], ['ex11', 3, '12', 25, 60]]],
        ['D', 'Agachamento', [5], [['ex30', 3, '5/3/1', 90, 180, { id: 'w531' }], ['ex30', 5, '10', 45, 120], ['ex35', 3, '12', 35, 60], ['ex52', 3, '15', 0, 45]]],
      ],
    },
  ];

  function planFromTemplate(t, ws) {
    return {
      id: uid('p'), name: t.name, goal: t.goal, weeks: t.weeks, gentle: t.gentle || undefined,
      startDate: iso(weekStartOf(today(), ws)),
      workouts: t.workouts.map(([letter, name, days, items]) => ({
        id: uid('w'), letter, name, days: days.slice(),
        items: (function () {
          const gids = {};
          return items.map(([exId, sets, reps, kg, rest, tech, grp]) => ({
            id: uid('i'), exId, sets, reps, kg, rest, note: (t.notes && t.notes[exId]) || '', tech: tech ? Object.assign({}, tech) : null,
            group: grp ? { id: gids[grp.g] || (gids[grp.g] = uid('g')), type: grp.t } : null,
          }));
        })(),
      })),
    };
  }

  // ---------- estado ----------
  // Instalação nova começa zerada: sem plano e sem histórico (os modelos ficam em Planos → Modelos prontos).
  // Quem atualiza o app mantém tudo, porque load() só chama fresh() quando não há dados salvos.
  function fresh() {
    const settings = { askSets: true, necro: true, name: '', restDefault: 60, restStep: 15, incKg: 2, weekStart: 1, sound: true, vibrate: true, suggest: true, colorPhotos: false, splash: true, bar: 20, askRir: true, reminder: false, reminderTime: '18:00', checkin: true, autoBackup: true, updateCheck: true, restSwap: 0, avisosNotif: true, ofertas: false };
    return { v: 1, settings, customExercises: [], exMeta: {}, plans: [], activePlanId: null, sessions: [], activeSessionId: null };
  }

  let S;
  function load() {
    try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
    if (!S || S.v !== 1) S = fresh();
    S.settings = Object.assign(fresh().settings, S.settings);
    S.exMeta = S.exMeta || {};
    S.body = S.body || { entries: [] };
    S.medals = S.medals || null;
    loadPhotos();
    return S;
  }
  // Fotos de progresso (v0.54): guardadas no IndexedDB (espaço bem maior que o localStorage, onde ficavam até a
  // v0.53 e de onde são migradas). Em memória ficam em photoCache; salvar grava o array inteiro de forma assíncrona.
  // Cada foto: { id, date, data, pose: Frente|Lado|Costas|Livre, ref?: true = "antes" escolhido da posição }.
  const PHOTO_KEY = 'meutreino.fotos', POSES = ['Frente', 'Lado', 'Costas', 'Livre'];
  let photoCache = null, useIDB = !!window.indexedDB, photoLoad = null;
  function idb() {
    return new Promise((res, rej) => { const r = indexedDB.open('gravity-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  }
  const idbGet = () => idb().then((db) => new Promise((res, rej) => { const q = db.transaction('kv', 'readonly').objectStore('kv').get('photos'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }));
  const idbPut = (v) => idb().then((db) => new Promise((res, rej) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, 'photos'); tx.oncomplete = () => res(true); tx.onerror = () => rej(tx.error); }));
  function loadPhotos() {
    if (photoLoad) return photoLoad;
    let ls = []; try { ls = JSON.parse(localStorage.getItem(PHOTO_KEY)) || []; } catch (e) { ls = []; }
    photoCache = ls;
    if (!useIDB) { photoLoad = Promise.resolve(); return photoLoad; }
    photoLoad = idbGet().then((v) => {
      const list = Array.isArray(v) ? v : [], ids = new Set(list.map((f) => f.id));
      ls.forEach((f) => { if (!ids.has(f.id)) list.push(f); });
      const changed = list.length !== ls.length || ls.length;
      photoCache = list;
      return (ls.length ? idbPut(list) : Promise.resolve()).then(() => {
        try { localStorage.removeItem(PHOTO_KEY); } catch (e) { /* ignora */ }
        if (changed && window.UI && UI.refresh) { try { UI.refresh(); } catch (e) { /* ignora */ } }
      });
    }).catch(() => { useIDB = false; });
    return photoLoad;
  }
  function photos() { if (!photoCache) loadPhotos(); return photoCache; }
  function savePhotos() {
    if (useIDB) { idbPut(photoCache || []).catch(() => { if (window.UI) UI.toast('Não foi possível salvar as fotos'); }); return true; }
    try { localStorage.setItem(PHOTO_KEY, JSON.stringify(photoCache || [])); return true; } catch (e) { return false; }
  }
  function addPhoto(data, pose, date) {
    photos().push({ id: uid('f'), date: date || iso(today()), data, pose: pose || 'Frente' });
    if (!savePhotos()) { photoCache.pop(); return false; }
    return true;
  }
  function deletePhoto(id) { photoCache = photos().filter((f) => f.id !== id); savePhotos(); }
  function deletePhotos(ids) { const set = new Set(ids); photoCache = photos().filter((f) => !set.has(f.id)); savePhotos(); }
  function updatePhoto(id, patch) {
    const f = photos().find((x) => x.id === id); if (!f) return;
    if (patch.pose && patch.pose !== f.pose) delete f.ref; // trocar de posição tira o "antes"
    Object.assign(f, patch); savePhotos();
  }
  function setPhotoRef(id) {
    const f = photos().find((x) => x.id === id); if (!f) return;
    photos().forEach((x) => { if (x.pose === f.pose) delete x.ref; });
    f.ref = true; savePhotos();
  }
  const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  function photosOf(pose) { return photos().filter((f) => !pose || f.pose === pose).sort(byDate); }
  // "Antes" da posição: a escolhida pela pessoa ou, sem escolha, a mais antiga.
  function photoRef(pose) { const l = photosOf(pose); return l.find((f) => f.ref) || l[0] || null; }
  // Peso do dia da foto: o registro daquele dia ou o mais próximo antes dele (até 14 dias).
  function weightOn(date) {
    const e = (S.body && S.body.entries || []).filter((x) => x.peso != null && x.date <= date).sort(byDate).pop();
    if (!e) return null;
    return (parseISO(date) - parseISO(e.date)) / 864e5 <= 14 ? e.peso : null;
  }

  let saveTimer = null;
  function save(now) {
    clearTimeout(saveTimer);
    const write = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.error(e); } };
    if (now) write(); else saveTimer = setTimeout(write, 120);
  }

  // ---------- exercícios ----------
  const libMap = {};
  (window.LIBRARY || []).forEach((e) => { libMap[e.id] = e; });
  function allExercises() { return (window.LIBRARY || []).concat(S.customExercises); }
  // Cardio (esteira, bicicleta, elíptico, corda, escada): tempo em minutos e sem descanso depois.
  // Exercício com o peso do corpo (flexão, barra fixa, paralela…): a carga do treino é o que se soma
  // ao corpo (lastro, positiva) ou o que se tira (ajuda do graviton ou elástico, negativa). 0 = só o corpo.
  function isBodyweight(exOrId) { const e = typeof exOrId === 'string' ? exercise(exOrId) : exOrId; return !!e && e.tipo !== 'tempo' && /peso corporal/i.test(e.equip || ''); }
  // Peso do corpo mais recente registrado em Progresso → Corpo (0 se nunca registrou).
  function bodyWeight() { const e = ((S.body && S.body.entries) || []).filter((x) => Number(x.peso) > 0); return e.length ? Number(e[e.length - 1].peso) : 0; }
  // Carga que conta para volume e recordes: no peso do corpo, corpo + lastro (ou − ajuda).
  function loadOf(x) { const k = Number(x.kg) || 0; return isBodyweight(x.exId) ? Math.max(0, bodyWeight() + k) : k; }
  // "Minha academia" (v0.29): aparelhos que a academia da pessoa não tem (settings.gymOff = { id: true }).
  // Só máquinas, polias, Smith e trenó (e os marcados como máquina nova) podem ser escondidos.
  const GYM_EQUIP = ['Máquina', 'Cabo', 'Smith', 'Trenó'];
  function gymDependent(exOrId) { const e = typeof exOrId === 'string' ? exercise(exOrId) : exOrId; return !!e && (GYM_EQUIP.includes(e.equip) || e.tag === 'maquina'); }
  function available(exOrId) { const id = typeof exOrId === 'string' ? exOrId : exOrId && exOrId.id; return !(S.settings.gymOff || {})[id]; }
  function setAvailable(id, on) { S.settings.gymOff = S.settings.gymOff || {}; if (on) delete S.settings.gymOff[id]; else S.settings.gymOff[id] = true; save(); }
  function isCardio(exOrId) { const e = typeof exOrId === 'string' ? exercise(exOrId) : exOrId; return !!e && e.tipo === 'tempo' && e.grupo === 'Cardio'; }
  function exercise(id) { return libMap[id] || S.customExercises.find((e) => e.id === id) || { id, nome: 'Exercício removido', grupo: 'Outro', img: [], dicas: [], musculos: [] }; }
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  function findExerciseByName(name) {
    const n = norm(name);
    return allExercises().find((e) => norm(e.nome) === n) || allExercises().find((e) => norm(e.nome).startsWith(n) || n.startsWith(norm(e.nome)));
  }
  // Equivalente: só quando o nome oficial igual e o começo do nome falham.
  // A célula inteira é um apelido, ou uma palavra só que aparece em um único nome oficial.
  // Apelido de busca e dica não contam. Vários nomes, ou mais de uma palavra sem apelido, não emprestam nada.
  const APELIDO = { 'puxador frente': 'Puxada frontal', 'pull down': 'Pulldown braços estendidos' };
  function equivalente(name) {
    const n = norm(name);
    if (!n) return null;
    const cat = window.LIBRARY || [];
    if (APELIDO[n]) return cat.find((e) => norm(e.nome) === norm(APELIDO[n])) || null;
    if (n.indexOf(' ') !== -1) return null;
    const hits = cat.filter((e) => norm(e.nome).split(' ').indexOf(n) !== -1);
    return hits.length === 1 ? hits[0] : null;
  }
  function videoUrl(ex) {
    const meta = S.exMeta && S.exMeta[ex.id];
    return (meta && meta.video) || ex.video || 'https://www.youtube.com/results?search_query=' + encodeURIComponent(ex.nome + ' execução correta');
  }

  // ---------- plano e semana ----------
  function activePlan() { return S.plans.find((p) => p.id === S.activePlanId) || S.plans[0] || null; }
  function plan(id) { return S.plans.find((p) => p.id === id); }
  function findWorkout(wid) {
    for (const p of S.plans) { const w = p.workouts.find((x) => x.id === wid); if (w) return { plan: p, workout: w }; }
    return null;
  }
  function weekRange(d) {
    const start = weekStartOf(d || today(), S.settings.weekStart);
    return { start, end: addDays(start, 6), startISO: iso(start), endISO: iso(addDays(start, 6)) };
  }
  function planWeek(p, d) {
    if (!p) return { n: 0, total: 0 };
    const s = weekStartOf(parseISO(p.startDate), S.settings.weekStart);
    const n = Math.floor((weekStartOf(d || today(), S.settings.weekStart) - s) / (7 * DAY)) + 1;
    return { n, total: p.weeks };
  }

  // Exercício concluído = todas as séries planejadas marcadas (ou marcado manualmente).
  // Séries que este treino pede do exercício: as do plano, ou menos (semana leve, dia aliviado, treino rápido).
  function sessionNeed(s, item) { return s.target && s.target[item.id] != null ? s.target[item.id] : item.sets; }
  function itemProgress(session, item) {
    const mains = session.sets.filter((x) => x.itemId === item.id && !x.sub);
    const done = mains.filter((x) => x.done).length;
    const need = sessionNeed(session, item);
    const planned = Math.max(need, mains.length);
    const extrasLeft = session.sets.some((x) => x.itemId === item.id && x.sub && !x.warm && !x.done);
    const complete = (session.completed || []).includes(item.id) || (done >= need && !extrasLeft);
    return { done, planned, complete };
  }
  function sessionProgress(session) {
    const fw = findWorkout(session.workoutId);
    // Exercícios opcionais (bloco "Fortalecer região") não contam: o treino fica feito sem eles.
    const items = fw ? fw.workout.items.filter((it) => !it.opt) : [];
    const total = items.length;
    const complete = items.filter((it) => itemProgress(session, it).complete).length;
    const setsDone = session.sets.filter((x) => x.done).length;
    const setsTotal = items.reduce((a, it) => a + it.sets, 0);
    return { total, complete, setsDone, setsTotal, ratio: total ? complete / total : 0 };
  }

  // Status de um treino na semana: feito, incompleto, pendente ou atrasado.
  function workoutStatus(w, range) {
    range = range || weekRange();
    const ss = S.sessions.filter((s) => s.workoutId === w.id && s.date >= range.startISO && s.date <= range.endISO);
    let best = null, bestP = null;
    ss.forEach((s) => { const p = sessionProgress(s); if (!bestP || p.ratio > bestP.ratio || (p.ratio === bestP.ratio && s.date > best.date)) { best = s; bestP = p; } });
    if (best && bestP.total && bestP.complete >= bestP.total) return { status: 'done', session: best, p: bestP };
    if (best && (bestP.setsDone > 0 || bestP.complete > 0 || best.id === S.activeSessionId)) return { status: 'partial', session: best, p: bestP };
    const t = today();
    const late = (w.days || []).length > 0 && (w.days || []).every((d) => {
      const dayDate = addDays(range.start, (d - S.settings.weekStart + 7) % 7);
      return dayDate < t;
    }) && range.end >= t;
    return { status: late ? 'late' : 'pending', session: best, p: bestP || { total: w.items.length, complete: 0, ratio: 0, setsDone: 0 } };
  }

  // ---------- sessões ----------
  function lastSetsFor(exId, excludeSessionId) {
    const ss = S.sessions.filter((s) => s.id !== excludeSessionId && s.sets.some((x) => x.exId === exId && x.done))
      .sort((a, b) => (b.end || b.start) - (a.end || a.start));
    if (!ss.length) return null;
    return ss[0].sets.filter((x) => x.exId === exId && x.done && !x.sub);
  }

  function startSession(workoutId) {
    if (window.Rehab) Rehab.sync();
    const fw = findWorkout(workoutId);
    const s = { id: uid('s'), planId: fw.plan.id, workoutId, date: iso(today()), start: Date.now(), end: null, sets: [], completed: [], skipped: [], notes: {}, note: '', feel: 0, finished: false };
    fw.workout.items.forEach((it) => {
      const last = lastSetsFor(it.exId);
      const isTime = exercise(it.exId).tipo === 'tempo';
      TECH.buildSets(it, last, S.settings.incKg, repsTarget, planWeek(fw.plan).n).forEach((r) => {
        s.sets.push({ id: uid('x'), itemId: it.id, exId: it.exId, n: r.n, kg: r.kg, reps: r.reps, target: r.target || null, sub: !!r.sub, label: r.label || null, time: isTime || undefined, done: false, at: null, rest: null });
      });
    });
    // Plano suave (Longevidade 60+): semanas 1 e 2 com no máximo 2 séries por exercício.
    if (fw.plan.gentle && planWeek(fw.plan).n <= 2) s.sets = s.sets.filter((x) => x.sub || x.n <= 2);
    if (deloadActive()) applyDeload(s, fw.workout);
    else if (rangeMode() === 'auto') {
      // Faixa de repetições no automático: quem bateu o topo da faixa já começa com a carga nova.
      fw.workout.items.forEach((it) => {
        const sg = loadSuggestion(it, s.id);
        if (sg && sg.why === 'range') { applyRange(s, it, sg); (s.autoUp = s.autoUp || []).push({ exId: it.exId, to: sg.to, lo: sg.lo }); }
      });
    }
    S.sessions.push(s);
    S.activeSessionId = s.id;
    save();
    return s;
  }

  // Passo de carga: no plano suave (Longevidade 60+) sobe metade do normal (mínimo 1 kg).
  function incFor(item) {
    const inc = Number(S.settings.incKg || 2);
    return S.plans.some((p) => p.gentle && p.workouts.some((w) => w.items.includes(item))) ? Math.max(1, inc / 2) : inc;
  }

  // ---------- faixa de repetições (ex.: "8-12") ----------
  // Bateu o topo da faixa em todas as séries → sobe a carga e volta para o início da faixa.
  // settings.rangeMode: 'ask' (pergunta antes), 'auto' (aplica sozinho) ou 'off'.
  function repRange(r) {
    const m = String(r || '').match(/^\s*(\d+)\s*(?:-|–|a)\s*(\d+)\s*$/);
    return m && Number(m[2]) > Number(m[1]) ? { lo: Number(m[1]), hi: Number(m[2]) } : null;
  }
  const rangeMode = () => S.settings.rangeMode || 'ask';
  function applyRange(s, item, sg) {
    s.sets.filter((x) => x.itemId === item.id && !x.done && !x.warm && !x.sub).forEach((x) => { x.kg = sg.to; x.reps = sg.lo; });
  }

  // ---------- semana leve (deload) ----------
  // Proposta depois de 5 semanas seguidas treinando, ou 4 com metade das séries "no limite" nas últimas 2 semanas.
  // Na semana leve: ~60% das séries (sem as etapas extras das técnicas) e −10% de carga.
  const DELOAD = { weeks: 5, hardWeeks: 4, sets: 0.6, load: 0.9 };
  function deloadActive() { const d = S.deload, t = iso(today()); return d && d.start <= t && d.end >= t ? d : null; }
  function startDeload() { S.deload = { start: iso(today()), end: iso(addDays(today(), 6)) }; S.settings.deloadSnooze = null; save(true); }
  function endDeload() { if (S.deload) S.deload.end = iso(addDays(today(), -1)); save(true); }
  function snoozeDeload() { S.settings.deloadSnooze = iso(addDays(today(), 7)); save(true); }
  function deloadProposal() {
    if (deloadActive() || !activePlan()) return null;
    const t = iso(today());
    if (S.settings.deloadSnooze && S.settings.deloadSnooze > t) return null;
    const since = S.deload ? S.deload.end : '';
    const done = S.sessions.filter((s) => s.finished && !s.deload && s.date > since);
    const inWeek = (ws) => done.some((s) => s.date >= iso(ws) && s.date <= iso(addDays(ws, 6)));
    const cur = weekRange().start;
    let weeks = inWeek(cur) ? 1 : 0;
    for (let ws = addDays(cur, -7); inWeek(ws); ws = addDays(ws, -7)) weeks++;
    const rated = done.filter((s) => s.date >= iso(addDays(today(), -14))).flatMap((s) => s.sets.filter((x) => x.done && !x.warm && x.rir != null));
    const hard = rated.length >= 6 && rated.filter((x) => x.rir === 0).length / rated.length >= 0.5;
    if (weeks >= DELOAD.weeks || (weeks >= DELOAD.hardWeeks && hard)) return { weeks, hard };
    return null;
  }
  function applyDeload(s, w) {
    s.deload = true;
    const keep = [];
    w.items.forEach((it) => {
      const mine = s.sets.filter((x) => x.itemId === it.id);
      const mains = mine.filter((x) => !x.sub);
      const n = Math.max(1, Math.round(mains.length * DELOAD.sets));
      (s.target = s.target || {})[it.id] = n;
      mains.slice(0, n).forEach((x) => { if (Number(x.kg) > 0 && !x.time) x.kg = Math.round(x.kg * DELOAD.load * 2) / 2; keep.push(x); });
    });
    s.sets = s.sets.filter((x) => keep.includes(x));
  }

  // ---------- dor ou incômodo ----------
  // Registro por exercício (S.pain). Se repetir em 2 dos últimos 3 treinos do exercício (ou 2 vezes
  // em 30 dias), a execução avisa e sugere alternativas. "Ignorar" vale até a próxima dor registrada.
  const PAIN_SPOTS = ['Ombro', 'Cotovelo', 'Punho', 'Pescoço', 'Costas', 'Lombar', 'Quadril', 'Joelho', 'Tornozelo', 'Outro'];
  const PAIN_LEVELS = ['Leve', 'Moderada', 'Forte'];
  function addPain(e) {
    S.pain = S.pain || [];
    const p = Object.assign({ id: uid('p'), date: iso(today()), at: Date.now() }, e);
    S.pain.push(p); save(true);
    return p;
  }
  const painsFor = (exId) => (S.pain || []).filter((p) => p.exId === exId);
  function painAlert(exId, currentSessionId) {
    const list = painsFor(exId);
    if (list.length < 2) return null;
    const last3 = exerciseHistory(exId).slice(-3).map((h) => h.session.id).concat(currentSessionId || []);
    const since = iso(addDays(today(), -30));
    const recent = list.filter((p) => last3.includes(p.sessionId) || p.date >= since);
    if (recent.length < 2) return null;
    const last = recent[recent.length - 1];
    const sn = (S.settings.painSnooze || {})[exId];
    if (sn && sn >= last.at) return null;
    const count = {};
    recent.forEach((p) => { count[p.where] = (count[p.where] || 0) + 1; });
    const where = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
    return { n: recent.length, where, last, strong: recent.some((p) => p.lvl === 2) };
  }
  function snoozePain(exId) { S.settings.painSnooze = Object.assign({}, S.settings.painSnooze, { [exId]: Date.now() }); save(); }

  // ---------- exercícios unilaterais ----------
  // Lado direito e esquerdo contados separados (x.repsR / x.repsL); x.reps guarda o menor dos dois
  // para recordes e volume. Liga sozinho para nomes como "unilateral", "um braço", "uma perna".
  const UNI_RX = /unilateral|um braço|uma perna|uma mão|one.arm|one.leg|single/i;
  function isUni(it, ex) { if (it && it.uni != null) return !!it.uni; const e = ex || (it && exercise(it.exId)); return !!(e && e.tipo !== 'tempo' && UNI_RX.test(e.nome || '')); }
  const sideR = (x) => (x.repsR != null ? x.repsR : Number(x.reps) || 0);
  const sideL = (x) => (x.repsL != null ? x.repsL : Number(x.reps) || 0);
  function setSides(x, r, l) { x.repsR = Math.max(0, r); x.repsL = Math.max(0, l); x.reps = Math.min(x.repsR, x.repsL); }

  // ---------- como você está hoje ----------
  // Respostas: sono, energia e dor (0 = ruim/baixa/muita, 1 = ok/pouca, 2 = bom/alta/nenhuma).
  // 1 resposta ruim → 10% menos carga; 2 ou mais → também 1 série a menos nos exercícios com 3 ou mais.
  function checkinLevel(c) { return ['sono', 'energia', 'dor'].filter((k) => c[k] === 0).length; }
  function applyCheckin(s, c, w) {
    const lv = c.forceNormal ? 0 : checkinLevel(c);
    s.checkin = { sono: c.sono, energia: c.energia, dor: c.dor, adj: lv ? Math.min(2, lv) : 0 };
    if (!lv) return;
    const keep = [];
    w.items.forEach((it) => {
      const mains = s.sets.filter((x) => x.itemId === it.id && !x.sub);
      const n = lv >= 2 && mains.length >= 3 ? mains.length - 1 : mains.length;
      if (n < mains.length) (s.target = s.target || {})[it.id] = Math.min(sessionNeed(s, it), n);
      s.sets.filter((x) => x.itemId === it.id).forEach((x) => { if (!x.sub && mains.indexOf(x) >= n) return; if (Number(x.kg) > 0 && !x.time) x.kg = Math.round(x.kg * 0.9 * 2) / 2; keep.push(x); });
    });
    s.sets = s.sets.filter((x) => keep.includes(x));
    save();
  }
  // ---------- treino rápido ----------
  // "Pouco tempo hoje": primeiro encurta o descanso (60%, mínimo 30 s); se ainda não couber, tira séries
  // dos exercícios com mais séries, deixando pelo menos 1 em cada. Sem as etapas extras das técnicas.
  const SET_S = 45;
  function estimate(w, sets, restF) {
    return w.items.reduce((a, it, k) => a + (isCardio(it.exId) ? sets[k] * (Number(it.reps) || 1200)
      : sets[k] * (SET_S + Math.max(restF < 1 ? 30 : 0, Math.round((Number(it.rest) || S.settings.restDefault) * restF)))), 0) / 60 + swapExtra(w, restF) / 60;
  }
  function quickPlan(w, min) {
    const full = w.items.map((it) => Number(it.sets) || 1), sets = full.slice();
    let restF = 0.6;
    while (estimate(w, sets, restF) > min) {
      let k = -1;
      sets.forEach((n, j) => { if (n > 1 && !isCardio(w.items[j].exId) && (k < 0 || n >= sets[k])) k = j; });
      if (k < 0) break;
      sets[k]--;
    }
    return { sets, restF, est: Math.round(estimate(w, sets, restF)), full: Math.round(estimate(w, full, 1)), cut: full.reduce((a, n) => a + n, 0) - sets.reduce((a, n) => a + n, 0) };
  }
  function applyQuick(s, w, min) {
    const q = quickPlan(w, min);
    s.quick = { min, rest: q.restF };
    s.target = s.target || {};
    const keep = [];
    w.items.forEach((it, k) => {
      const mine = s.sets.filter((x) => x.itemId === it.id), mains = mine.filter((x) => !x.sub);
      const n = Math.min(mains.length, q.sets[k]);
      s.target[it.id] = Math.min(sessionNeed(s, it), n);
      mains.slice(0, n).forEach((x) => keep.push(x));
      if (n >= mains.length) mine.filter((x) => x.sub).forEach((x) => keep.push(x));
    });
    s.sets = s.sets.filter((x) => keep.includes(x));
    save();
  }
  // Descanso deste exercício neste treino (encurtado no treino rápido).
  function restFor(s, it) {
    const r = Number(it.rest) || S.settings.restDefault;
    return s && s.quick ? Math.max(30, Math.round(r * s.quick.rest / 5) * 5) : r;
  }
  // Troca de exercício (v0.41): descanso depois da última série. Próprio do exercício (it.restLast) ou
  // o descanso normal + o acréscimo de Configurações (restSwap). 0 = sem troca diferente.
  function swapBase(it) {
    if (!it || isCardio(it.exId)) return 0;
    if (Number(it.restLast) > 0) return Number(it.restLast);
    const add = Number(S.settings.restSwap) || 0;
    return add > 0 ? (Number(it.rest) || S.settings.restDefault) + add : 0;
  }
  function swapFor(s, it) {
    const r = swapBase(it); if (!r) return 0;
    return s && s.quick ? Math.max(30, Math.round(r * s.quick.rest / 5) * 5) : r;
  }
  // Extra da troca sobre o descanso normal, para as estimativas de tempo (só entre exercícios, não no último).
  function swapExtra(w, restF) {
    const f = restF == null ? 1 : restF;
    return w.items.reduce((a, it, k) => {
      if (k === w.items.length - 1) return a;
      const g = window.TECH && TECH.groupOf(w.items, k);
      if (g && k < g.end) return a;
      const b = swapBase(it); if (!b) return a;
      return a + Math.max(0, Math.round((b - (Number(it.rest) || S.settings.restDefault)) * f));
    }, 0);
  }
  // Aprende com a troca: se a pessoa pede mais tempo na troca quase sempre, sugere aumentar o padrão.
  function swapLog(extended) {
    const st = S.settings; st.swapLog = (st.swapLog || []).concat(extended ? 1 : 0).slice(-6);
    const last = st.swapLog.slice(-5);
    if (last.length >= 5 && last.reduce((a, n) => a + n, 0) >= 4 && (!st.swapAskAt || Date.now() - st.swapAskAt > 14 * 864e5)) st.swapHint = true;
    save();
  }

  // Treinos "leves" (semana leve ou dia ajustado) não contam para sugestões e estagnação.
  const lightSession = (s) => !!(s.deload || (s.checkin && s.checkin.adj));

  // ---------- estagnação ----------
  // Os 3 últimos treinos do exercício não superaram o anterior a eles (1RM estimado, ou repetições
  // quando não há carga). Semanas leves não contam. "Ignorar" esconde o aviso por mais 3 treinos.
  function stallOf(exId, currentSessionId) {
    const ex = exercise(exId);
    if (!ex || ex.tipo === 'tempo') return null;
    const h = exerciseHistory(exId).filter((x) => !lightSession(x.session) && x.session.id !== currentSessionId);
    if (h.length < 4) return null;
    const score = (x) => (x.e1rm > 0 ? x.e1rm : Math.max(...x.sets.map((y) => Number(y.reps) || 0)));
    const base = score(h[h.length - 4]), best = Math.max(...h.slice(-3).map(score));
    if (best > base + 0.25) return null;
    const sn = (S.settings.stallSnooze || {})[exId];
    if (sn && h.length < sn + 3) return null;
    return { base, best, e1rm: h[h.length - 4].e1rm > 0 };
  }
  function snoozeStall(exId) {
    S.settings.stallSnooze = Object.assign({}, S.settings.stallSnooze, { [exId]: exerciseHistory(exId).filter((x) => !x.session.deload).length });
    save();
  }
  function stalledExercises() {
    const p = activePlan(); if (!p) return [];
    return [...new Set(p.workouts.flatMap((w) => w.items.map((it) => it.exId)))].filter((id) => stallOf(id));
  }
  function repsTarget(r) { const m = String(r).match(/\d+/g); return m ? Number(m[m.length - 1]) : 10; }
  function session(id) { return S.sessions.find((s) => s.id === id); }

  // Ao concluir uma série, grava a hora e o descanso real desde a série anterior desta sessão.
  function toggleSet(s, setId) {
    const x = s.sets.find((y) => y.id === setId);
    x.done = !x.done;
    if (x.done) {
      x.at = Date.now();
      const prevDone = s.sets.filter((y) => y.done && y.id !== x.id && y.at).sort((a, b) => b.at - a.at)[0];
      if (prevDone && x.at - prevDone.at < 15 * 60000) prevDone.rest = Math.round((x.at - prevDone.at) / 1000);
    } else { x.at = null; }
    save();
    return x;
  }
  function addSet(s, item) {
    const mine = s.sets.filter((x) => x.itemId === item.id);
    const mains = mine.filter((x) => !x.sub);
    const last = mine[mine.length - 1], lastMain = mains[mains.length - 1];
    const x = { id: uid('x'), itemId: item.id, exId: item.exId, n: mains.length + 1, kg: lastMain ? lastMain.kg : Number(item.kg) || 0, reps: lastMain ? lastMain.reps : repsTarget(item.reps), done: false, at: null, rest: null };
    const idx = s.sets.indexOf(last);
    s.sets.splice(idx + 1, 0, x);
    if (window.Insights) Insights.count('setAdd', item.exId);
    save();
    return x;
  }
  // v0.54.1: exclui uma série desta sessão (e as séries extras presas a ela: drop, rest-pause…) e renumera.
  // Devolve o que saiu, para poder desfazer.
  function removeSet(s, setId) {
    const x = s.sets.find((y) => y.id === setId); if (!x) return null;
    const gone = x.sub ? [x] : s.sets.filter((y) => y.itemId === x.itemId && (y.id === x.id || (y.sub && !y.warm && y.n === x.n)));
    const pos = s.sets.indexOf(gone[0]);
    s.sets = s.sets.filter((y) => !gone.includes(y));
    if (window.Insights) Insights.count('setDel', x.exId);
    let n = 0; s.sets.filter((y) => y.itemId === x.itemId).forEach((y) => { if (!y.sub) { n++; const old = y.n; y.n = n; s.sets.filter((z) => z.itemId === x.itemId && z.sub && !z.warm && z.n === old && z !== y).forEach((z) => { z.n = n; }); } });
    // Meta de séries deste treino acompanha a exclusão (senão o exercício nunca ficaria completo).
    s.target = s.target || {};
    const prevTarget = Object.prototype.hasOwnProperty.call(s.target, x.itemId) ? s.target[x.itemId] : undefined;
    if (!x.sub) { const item = (findWorkout(s.workoutId) || {}).workout; const it = item && item.items.find((y) => y.id === x.itemId); const need = s.target[x.itemId] != null ? s.target[x.itemId] : it ? Number(it.sets) : n; s.target[x.itemId] = Math.min(need, n); }
    save();
    return { pos, gone, prevTarget, itemId: x.itemId };
  }
  function restoreSets(s, undo) {
    if (!undo) return;
    s.sets.splice(Math.min(undo.pos, s.sets.length), 0, ...undo.gone);
    const itemId = undo.gone[0].itemId; let n = 0;
    s.sets.filter((y) => y.itemId === itemId && !y.sub).forEach((y) => { n++; y.n = n; });
    if (s.target) { if (undo.prevTarget === undefined) delete s.target[itemId]; else s.target[itemId] = undo.prevTarget; }
    save();
  }
  // Troca o exercício de um item nesta sessão (e, se pedido, também no plano).
  function swapExercise(s, item, newExId, permanent) {
    if (window.Insights) Insights.count('swap', item.exId);
    s.swaps = s.swaps || {};
    s.swaps[item.id] = newExId;
    const isTime = exercise(newExId).tipo === 'tempo';
    const last = lastSetsFor(newExId);
    s.sets.filter((x) => x.itemId === item.id).forEach((x) => {
      x.exId = newExId; x.time = isTime || undefined;
      if (!x.done && !x.sub && last) { const p = last[x.n - 1] || last[last.length - 1]; x.kg = p.kg; x.reps = p.reps; }
    });
    if (permanent) { item.exId = newExId; delete s.swaps[item.id]; }
    save();
  }
  const exOf = (s, item) => (s && s.swaps && s.swaps[item.id]) || item.exId;

  // Séries de aquecimento: entram antes da 1ª série, não contam para volume nem recordes.
  function addWarmups(s, item, list) {
    s.sets = s.sets.filter((x) => !(x.itemId === item.id && x.warm && !x.done));
    const first = s.sets.findIndex((x) => x.itemId === item.id);
    const rows = list.map((w, i) => ({ id: uid('x'), itemId: item.id, exId: exOf(s, item), n: 0, kg: w.kg, reps: w.reps, sub: true, warm: true, label: 'Aquec. ' + (i + 1), done: false, at: null, rest: null }));
    s.sets.splice(first < 0 ? s.sets.length : first, 0, ...rows);
    save();
  }

  // ---------- corpo: peso e medidas ----------
  const MEASURES = [['peso', 'Peso', 'kg'], ['gordura', 'Gordura', '%'], ['cintura', 'Cintura', 'cm'], ['peito', 'Peito', 'cm'], ['braco', 'Braço', 'cm'], ['coxa', 'Coxa', 'cm'], ['quadril', 'Quadril', 'cm'], ['panturrilha', 'Panturrilha', 'cm']];
  function addBody(entry) {
    const e = Object.assign({ id: uid('b'), date: iso(today()) }, entry);
    S.body.entries = S.body.entries.filter((x) => x.date !== e.date).concat(e).sort((a, b) => (a.date < b.date ? -1 : 1));
    save(true);
    return e;
  }

  function finishSession(s, feel, note) {
    s.end = Date.now(); s.finished = true; s.feel = feel || 0; s.note = note || '';
    if (S.activeSessionId === s.id) S.activeSessionId = null;
    save(true);
  }
  function deleteSession(id) {
    S.sessions = S.sessions.filter((s) => s.id !== id);
    if (S.activeSessionId === id) S.activeSessionId = null;
    save();
  }

  // ---------- métricas ----------
  const e1rm = (kg, reps) => (reps > 0 ? kg * (1 + reps / 30) : 0);
  function sessionVolume(s) { return s.sets.filter((x) => x.done && !x.warm && !x.time).reduce((a, x) => a + loadOf(x) * (Number(x.reps) || 0), 0); }
  // Tempo ativo do treino (v0.38.1): pausas não contam.
  // - Ao continuar um treino já salvo (ou parado há mais de 20 min), o intervalo parado é guardado em s.pauses e não conta.
  // - Entre duas séries feitas, um intervalo acima de 20 min conta só 20 min (esqueceu o app aberto).
  const IDLE_CAP = 20 * 60000;
  function lastActivity(s) { return Math.max(s.start, s.end || 0, ...(s.pauses || []).map((p) => p[1]), ...s.sets.filter((x) => x.done && x.at).map((x) => x.at)); }
  function resumeSession(s) {
    const from = s.end || lastActivity(s), now = Date.now();
    if (now - from > 60000) s.pauses = (s.pauses || []).concat([[from, now]]);
    s.end = null; s.finished = false; S.activeSessionId = s.id; save();
  }
  function activeMs(s, now) {
    const endT = s.end || now || Date.now(), pauses = s.pauses || [];
    const ats = s.sets.filter((x) => x.done && x.at).map((x) => x.at);
    if (!ats.length && !pauses.length) return Math.max(0, endT - s.start); // treinos antigos sem horário das séries
    const pts = [...new Set([s.start, endT, ...ats, ...pauses.flat()])].filter((t) => t >= s.start && t <= endT).sort((a, b) => a - b);
    let ms = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if (pauses.some((p) => a >= p[0] && b <= p[1])) continue;
      ms += Math.min(b - a, IDLE_CAP);
    }
    return ms;
  }
  // Base do cronômetro do Android: agora − base = tempo ativo (arredondada ao segundo para não mudar a cada chamada).
  function clockBase(s) { return Math.round((Date.now() - activeMs(s)) / 1000) * 1000; }
  function sessionDuration(s) { return Math.round(activeMs(s) / 60000); }


  function exerciseHistory(exId) {
    return S.sessions.filter((s) => s.sets.some((x) => x.exId === exId && x.done && !x.warm))
      .sort((a, b) => a.start - b.start)
      .map((s) => {
        const sets = s.sets.filter((x) => x.exId === exId && x.done && !x.warm);
        const maxKg = Math.max(...sets.map(loadOf));
        const best = Math.max(...sets.map((x) => e1rm(loadOf(x), Number(x.reps) || 0)));
        return { date: s.date, session: s, sets, maxKg, e1rm: best, volume: sets.reduce((a, x) => a + loadOf(x) * x.reps, 0) };
      });
  }

  // Sugestão de carga:
  // - com RIR registrado: bateu as repetições na última vez e sobraram 2+ repetições em média → sobe já;
  // - sem RIR: bateu todas as repetições nas 2 últimas sessões com a mesma carga → sobe.
  function loadSuggestion(item, currentSessionId, exId) {
    exId = exId || item.exId;
    // Peso do corpo progride em repetições, sem sugestão de carga.
    if (exercise(exId).tipo === 'tempo' || isBodyweight(exId) || (item.tech && item.tech.id === 'w531')) return null;
    const all = exerciseHistory(exId).filter((h) => h.session.id !== currentSessionId && !lightSession(h.session));
    const lastH = all[all.length - 1];
    const rg = repRange(item.reps);
    if (rg && rangeMode() !== 'off') {
      const m = lastH ? lastH.sets.filter((x) => !x.sub) : [];
      if (lastH && lastH.maxKg > 0 && m.length >= item.sets && m.every((x) => Number(x.reps) >= rg.hi)) return { from: lastH.maxKg, to: lastH.maxKg + incFor(item), why: 'range', lo: rg.lo, hi: rg.hi };
      return null;
    }
    if (!S.settings.suggest) return null;
    if (lastH) {
      const m = lastH.sets.filter((x) => !x.sub);
      const rirs = m.map((x) => x.rir).filter((v) => v != null);
      if (rirs.length >= Math.ceil(m.length / 2) && m.length >= item.sets) {
        const avg = rirs.reduce((a, v) => a + v, 0) / rirs.length;
        const hit = m.every((x) => x.reps >= repsTarget(item.reps));
        if (hit && avg >= 2) return { from: lastH.maxKg, to: lastH.maxKg + incFor(item), why: 'rir', rir: Math.round(avg * 10) / 10 };
        return null;
      }
    }
    const hist = all.slice(-2);
    if (hist.length < 2) return null;
    const target = repsTarget(item.reps);
    const ok = hist.every((h) => { const m = h.sets.filter((x) => !x.sub); return m.length >= item.sets && m.every((x) => x.reps >= target); });
    const sameKg = hist[0].maxKg === hist[1].maxKg && hist[1].maxKg > 0;
    if (!ok || !sameKg) return null;
    return { from: hist[1].maxKg, to: hist[1].maxKg + Number(S.settings.incKg || 2), why: 'reps' };
  }

  // Recordes: maior carga do exercício superada nesta sessão.
  function sessionRecords(s) {
    const out = [];
    const exIds = [...new Set(s.sets.filter((x) => x.done).map((x) => x.exId))];
    exIds.forEach((exId) => {
      const before = S.sessions.filter((o) => o.id !== s.id && o.start < s.start)
        .flatMap((o) => o.sets.filter((x) => x.exId === exId && x.done).map(loadOf));
      const now = Math.max(...s.sets.filter((x) => x.exId === exId && x.done).map(loadOf));
      if (before.length && now > Math.max(...before)) out.push({ exId, kg: now, prev: Math.max(...before) });
    });
    return out;
  }

  // Sequência (v0.53.1, regra única em todo o app): semanas seguidas com pelo menos um treino. A semana atual
  // só soma se já tiver treino; sem treino ainda, não quebra a sequência.
  function weekStreak() {
    const has = weeksBack(104).map((w) => S.sessions.some((s) => s.sets.some((x) => x.done) && s.date >= w.startISO && s.date <= w.endISO));
    let cur = 0; for (let i = has.length - 1; i >= 0; i--) { if (has[i]) cur++; else if (i < has.length - 1) break; }
    let best = 0, run = 0; has.forEach((h) => { run = h ? run + 1 : 0; best = Math.max(best, run); });
    return { cur, best: Math.max(best, cur), last6: has.slice(-6) };
  }
  function weeksBack(n) {
    const cur = weekRange();
    const out = [];
    for (let i = n - 1; i >= 0; i--) out.push(weekRange(addDays(cur.start, -7 * i)));
    return out;
  }

  // ---------- importar / exportar ----------
  const DAY_WORDS = { dom: 0, domingo: 0, seg: 1, segunda: 1, ter: 2, terca: 2, qua: 3, quarta: 3, qui: 4, quinta: 4, sex: 5, sexta: 5, sab: 6, sabado: 6 };
  function parseCSV(text) {
    text = text.replace(/^﻿/, '');
    const firstLine = text.split(/\r?\n/)[0] || '';
    const sep = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((c) => c.trim()));
  }

  // Colunas: plano,semanas,treino,dia,exercicio,series,repeticoes,carga_kg,descanso_s,observacao
  function readImport(text) {
    const rows = parseCSV(text);
    if (rows.length < 2) throw new Error('A planilha está vazia.');
    const head = rows[0].map(norm);
    const col = (names) => head.findIndex((h) => names.some((n) => h === n || h.startsWith(n)));
    const C = {
      plano: col(['plano']), semanas: col(['semanas']), treino: col(['treino']), dia: col(['dia']),
      ex: col(['exercicio']), series: col(['series']), reps: col(['repeticoes', 'reps']), kg: col(['carga']),
      rest: col(['descanso']), obs: col(['observacao', 'obs']), tec: col(['tecnica']), grp: head.findIndex((h) => h === 'grupo'),
    };
    if (C.treino < 0 || C.ex < 0) throw new Error('Faltam as colunas "treino" e "exercicio".');
    const get = (r, i) => (i >= 0 && r[i] != null ? String(r[i]).trim() : '');
    return { rows, C, get };
  }
  // choices, quando vem da tela Confira o músculo, traz os quatro campos de cada exercício da tela.
  // Sem esse argumento, a importação grava como hoje.
  function importPlanCSV(text, choices) {
    const picked = Array.isArray(choices) ? choices : null;
    const choiceFor = (name) => (picked ? picked.find((c) => c && norm(c.nome) === norm(name)) : null);
    const paintChoice = (ex, c) => {
      const musculos = Array.isArray(c.musculos) ? c.musculos.slice() : [];
      ex.grupo = c.grupo || 'Outro';
      ex.equip = c.equip ? c.equip : '';
      ex.musculos = musculos;
      ex.secundarios = (Array.isArray(c.secundarios) ? c.secundarios : []).filter((m) => musculos.indexOf(m) < 0);
    };
    const { rows, C, get } = readImport(text);
    const plans = {};
    let created = 0;
    rows.slice(1).forEach((r) => {
      const pname = get(r, C.plano) || 'Plano importado';
      const p = plans[pname] || (plans[pname] = { id: uid('p'), name: pname, goal: 'Importado', weeks: Number(get(r, C.semanas)) || 4, startDate: iso(weekStartOf(today(), S.settings.weekStart)), workouts: [] });
      const tname = get(r, C.treino) || 'A';
      let w = p.workouts.find((x) => x._key === tname);
      if (!w) {
        const m = tname.match(/^([A-Za-z0-9]{1,2})\s*[-–:.]\s*(.+)$/);
        w = { id: uid('w'), _key: tname, letter: m ? m[1].toUpperCase() : String.fromCharCode(65 + p.workouts.length), name: m ? m[2] : tname, days: [], items: [] };
        p.workouts.push(w);
      }
      get(r, C.dia).split(/[\/,;|]+|\s+e\s+|\s+/).map(norm).forEach((d) => { if (d in DAY_WORDS && !w.days.includes(DAY_WORDS[d])) w.days.push(DAY_WORDS[d]); });
      const exName = get(r, C.ex);
      if (!exName) return;
      let ex = findExerciseByName(exName);
      const choice = choiceFor(exName);
      // Exercício novo já no celular, com o mesmo nome e ainda sem músculo principal:
      // recebe os quatro campos. Na tela, são os da marca; sem a tela, os do equivalente.
      // Nome, foto, dicas e vídeo ficam. O plano antigo não é remontado.
      if (ex && ex.custom && norm(ex.nome) === norm(exName) && !(ex.musculos && ex.musculos.length)) {
        if (choice) paintChoice(ex, choice);
        else {
          const eq = equivalente(exName);
          if (eq) {
            ex.grupo = eq.grupo;
            ex.equip = eq.equip ? eq.equip : '';
            ex.musculos = eq.musculos ? eq.musculos.slice() : [];
            ex.secundarios = eq.secundarios ? eq.secundarios.slice() : [];
          }
        }
      } else if (!ex) {
        if (choice) {
          ex = { id: uid('c'), nome: exName, grupo: 'Outro', equip: '', musculos: [], secundarios: [], dicas: [], img: [], custom: true };
          paintChoice(ex, choice);
        } else {
          const eq = equivalente(exName);
          ex = {
            id: uid('c'), nome: exName, grupo: eq ? eq.grupo : 'Outro', equip: eq && eq.equip ? eq.equip : '',
            musculos: eq && eq.musculos ? eq.musculos.slice() : [], secundarios: eq && eq.secundarios ? eq.secundarios.slice() : [],
            dicas: [], img: [], custom: true,
          };
        }
        S.customExercises.push(ex);
        created++;
      }
      const item = { id: uid('i'), exId: ex.id, sets: Number(get(r, C.series)) || 3, reps: get(r, C.reps) || '10', kg: Number(get(r, C.kg).replace(',', '.')) || 0, rest: Number(get(r, C.rest)) || S.settings.restDefault, note: get(r, C.obs), tech: null, group: null };
      const tec = TECH.findByName(get(r, C.tec));
      if (tec && tec.mode === 'group') item._grpType = tec.id;
      else if (tec) item.tech = { id: tec.id };
      const gname = get(r, C.grp);
      if (gname) {
        w._groups = w._groups || {};
        const prevItem = w.items[w.items.length - 1];
        const gid = w._groups[gname] && prevItem && prevItem.group && prevItem.group.id === w._groups[gname].id ? w._groups[gname].id : uid('g');
        w._groups[gname] = { id: gid };
        item.group = { id: gid, type: item._grpType || (prevItem && prevItem.group && prevItem.group.id === gid ? prevItem.group.type : 'biset') };
      }
      delete item._grpType;
      w.items.push(item);
    });
    const list = Object.values(plans);
    list.forEach((p) => { p.workouts.forEach((w) => { delete w._key; delete w._groups; w.days.sort(); }); S.plans.push(p); });
    save(true);
    return { plans: list, created };
  }

  // O que a tela Confira o músculo mostra, sem gravar plano nem exercício.
  // O mesmo encaixe da importação: nome oficial, começo do nome, depois equivalente.
  // Só entra exercício novo que ainda não tem músculo principal.
  // Abertura com equivalente: os quatro campos dele. O que está gravado sem principal não entra.
  // Sem equivalente e já no celular: músculos vazios; grupo que não seja Outro volta; equipamento não vazio volta.
  function reviewImportCSV(text) {
    const { rows, C, get } = readImport(text);
    const pending = [];
    const shadow = new Map();
    const live = (e) => (e && shadow.get(e.id)) || e;
    const lookup = (name) => {
      const n = norm(name);
      const pool = allExercises().map(live).concat(pending);
      return pool.find((e) => norm(e.nome) === n) || pool.find((e) => norm(e.nome).startsWith(n) || n.startsWith(norm(e.nome)));
    };
    const filled = (eq) => ({
      grupo: eq.grupo,
      equip: eq.equip ? eq.equip : '',
      musculos: eq.musculos ? eq.musculos.slice() : [],
      secundarios: eq.secundarios ? eq.secundarios.slice() : [],
    });
    const planNames = [];
    const blocks = [];
    const byName = new Map();
    // Lê o exercício já gravado. Não escreve nele: a prévia não grava.
    const marcaAbertura = (nome, gravado) => {
      const eq = equivalente(nome);
      if (eq) {
        return {
          suggestion: eq.nome,
          mark: {
            principal: (eq.musculos || []).slice(),
            ajuda: (eq.secundarios || []).slice(),
            grupo: eq.grupo || '',
            equip: eq.equip || '',
          },
        };
      }
      const grupo = gravado ? String(gravado.grupo || '').trim() : '';
      const equip = gravado ? String(gravado.equip || '').trim() : '';
      return {
        suggestion: '',
        mark: {
          principal: [],
          ajuda: [],
          grupo: grupo && grupo !== 'Outro' ? grupo : '',
          equip,
        },
      };
    };
    const blockFor = (plan, treino) => {
      let b = blocks.find((x) => x.plan === plan && x.treino === treino);
      if (!b) { b = { plan, treino, cards: [] }; blocks.push(b); }
      return b;
    };
    rows.slice(1).forEach((r) => {
      const pname = get(r, C.plano) || 'Plano importado';
      if (planNames.indexOf(pname) < 0) planNames.push(pname);
      const tname = get(r, C.treino) || 'A';
      const exName = get(r, C.ex);
      if (!exName) return;
      const sets = Number(get(r, C.series)) || 3;
      const reps = get(r, C.reps) || '10';
      const obs = get(r, C.obs);
      const ex = lookup(exName);
      let review = false;
      let gravado = null;
      if (ex && ex.custom && norm(ex.nome) === norm(exName) && !(ex.musculos && ex.musculos.length)) {
        review = true;
        if (pending.indexOf(ex) < 0) gravado = { grupo: ex.grupo, equip: ex.equip };
        const eq = equivalente(exName);
        if (eq) {
          if (pending.indexOf(ex) >= 0) Object.assign(ex, filled(eq));
          else if (!shadow.has(ex.id)) shadow.set(ex.id, Object.assign({}, ex, filled(eq)));
        }
      } else if (!ex) {
        review = true;
        const eq = equivalente(exName);
        const novo = { id: 'p' + pending.length, nome: exName, custom: true, grupo: 'Outro', equip: '', musculos: [], secundarios: [] };
        if (eq) Object.assign(novo, filled(eq));
        pending.push(novo);
      }
      const key = norm(exName);
      if (!byName.has(key)) {
        if (!review) return;
        const abertura = marcaAbertura(exName, gravado);
        byName.set(key, {
          nome: exName,
          suggestion: abertura.suggestion,
          rows: [],
          mark: abertura.mark,
        });
        blockFor(pname, tname).cards.push(byName.get(key));
      }
      byName.get(key).rows.push({ treino: tname, sets, reps, obs });
    });
    return { multiple: planNames.length > 1, treinos: blocks.filter((b) => b.cards.length) };
  }

  function exportPlanCSV(p) {
    const q = (v) => (/[",;\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
    const lines = ['plano,semanas,treino,dia,exercicio,series,repeticoes,carga_kg,descanso_s,observacao,tecnica,grupo'];
    p.workouts.forEach((w) => {
      const gnames = {};
      w.items.forEach((it) => {
        const tec = it.group ? TECH.get(it.group.type) : it.tech ? TECH.get(it.tech.id) : null;
        const g = it.group ? (gnames[it.group.id] || (gnames[it.group.id] = 'G' + (Object.keys(gnames).length + 1))) : '';
        lines.push([p.name, p.weeks, w.letter + ' - ' + w.name, w.days.map((d) => WEEKDAYS_LONG[d]).join('/'), exercise(it.exId).nome, it.sets, it.reps, it.kg, it.rest, it.note || '', tec ? tec.nome : '', g].map(q).join(','));
      });
    });
    return lines.join('\n');
  }

  // full = backup feito pela pessoa (arquivo): inclui as fotos se ela ligou em Configurações › Seus dados.
  // A sincronização da conta (cloud.js) usa sem fotos.
  function exportBackup(full) { return JSON.stringify(full && S.settings.backupPhotos && photos().length ? Object.assign({}, S, { photos: photos() }) : S); }
  // Backup semanal. Android: grava sozinho em Downloads/Gravity. Navegador (iPhone): só avisa
  // (backupDue) para a tela inicial lembrar. Fotos de progresso não entram no backup.
  const WEEK = 7 * 864e5;
  const hasData = () => S.sessions.some((s) => !s.demo) || S.plans.length > 0;
  function backupDue() {
    const st = S.settings;
    if (st.autoBackup === false || !hasData()) return false;
    if (st.backupSnooze && Date.now() < st.backupSnooze) return false;
    return Date.now() - (st.lastBackup || 0) >= WEEK;
  }
  function autoBackup() {
    const A = window.Android;
    if (!A || !A.saveBackup || !backupDue()) return '';
    // v0.57: confere o arquivo gravado (lê de volta e compara a impressão digital) e anota no histórico.
    let where = '', err = '', n = null, text = '';
    const d = new Date(), p2 = (x) => String(x).padStart(2, '0'), file = 'gravity-backup-' + iso(d) + '-' + p2(d.getHours()) + p2(d.getMinutes()) + '.json';
    try {
      text = exportBackup(true); const B = window.Backup;
      n = B ? B.count(JSON.parse(text)) : null;
      where = A.saveBackup(file, text) || '';
      if (!where) err = 'Não deu para salvar o arquivo no celular';
      else if (String(where).startsWith('ERRO')) { err = String(where).slice(5); where = ''; }
      else if (B && A.readBackup) { const back = A.readBackup(); if (String(back).startsWith('ERRO')) { err = String(back).slice(5); where = ''; } else if (B.fingerprint(back) !== B.fingerprint(text)) { err = 'O arquivo gravado ficou diferente'; where = ''; } }
    } catch (e) { err = 'Erro inesperado: ' + ((e && e.message) || ''); where = ''; }
    const L = Array.isArray(S.settings.backupLog) ? S.settings.backupLog : [];
    L.unshift({ t: Date.now(), ok: !!where, auto: true, where, file, n, size: text.length, err });
    S.settings.backupLog = L.slice(0, 8);
    if (where) { S.settings.lastBackup = Date.now(); S.settings.lastBackupWhere = where; }
    else S.settings.backupSnooze = Date.now() + 864e5; // falhou: tenta de novo amanhã
    save(true);
    return where;
  }
  function backupDone() { S.settings.lastBackup = Date.now(); S.settings.backupSnooze = null; save(true); }
  function snoozeBackup() { S.settings.backupSnooze = Date.now() + 2 * 864e5; save(true); }
  function importBackup(text) {
    const data = JSON.parse(text);
    if (!data || data.v !== 1 || !Array.isArray(data.plans)) throw new Error('Arquivo de backup inválido.');
    if (Array.isArray(data.photos)) { photoCache = data.photos; savePhotos(); delete data.photos; }
    S = data; save(true);
  }
  function reset() { S = fresh(); save(true); photoCache = []; savePhotos(); }

  // Gera 3 semanas de treinos fictícios para visualizar a dashboard.
  function seedDemo() {
    const p = activePlan(); if (!p) return;
    const cur = weekRange();
    for (let wk = 3; wk >= 1; wk--) {
      const ws = addDays(cur.start, -7 * wk);
      p.workouts.forEach((w, wi) => {
        if (wk === 1 && wi === p.workouts.length - 1) return;
        const day = addDays(ws, ((w.days[0] != null ? w.days[0] : wi + 1) - S.settings.weekStart + 7) % 7);
        const start = day.getTime() + 18 * 3600000;
        const s = { id: uid('s'), planId: p.id, workoutId: w.id, date: iso(day), start, end: start + (50 + wi * 4) * 60000, sets: [], completed: [], skipped: [], notes: {}, note: '', feel: 3 + (wi % 2), finished: true, demo: true };
        let t = start;
        w.items.forEach((it) => {
          for (let n = 0; n < it.sets; n++) {
            t += (it.rest + 40) * 1000;
            const kg = Math.max(0, Number(it.kg) + (3 - wk) * (S.settings.incKg || 2) * (n < 2 ? 1 : 0.5));
            s.sets.push({ id: uid('x'), itemId: it.id, exId: it.exId, n: n + 1, kg: Math.round(kg * 2) / 2, reps: repsTarget(it.reps) - (n === it.sets - 1 && wk === 3 ? 2 : 0), done: true, at: t, rest: it.rest + Math.round(Math.random() * 30 - 10) });
          }
        });
        S.sessions.push(s);
      });
    }
    save(true);
  }
  function clearDemo() { S.sessions = S.sessions.filter((s) => !s.demo); save(true); }

  window.Store = {
    load, save, get state() { return S; }, uid, PAIN_SPOTS, PAIN_LEVELS, addPain, painsFor, painAlert, snoozePain, sessionNeed, quickPlan, applyQuick, restFor, swapBase, swapFor, swapExtra, swapLog, isUni, sideR, sideL, setSides, checkinLevel, applyCheckin, lightSession, isCardio, isBodyweight, bodyWeight, loadOf, repRange, rangeMode, applyRange, deloadActive, deloadProposal, startDeload, endDeload, snoozeDeload, stallOf, snoozeStall, stalledExercises, DELOAD,
    POSES, deletePhotos, updatePhoto, setPhotoRef, photosOf, photoRef, weightOn, photosReady: () => loadPhotos(),
    gymDependent, available, setAvailable, WEEKDAYS, WEEKDAYS_LONG, GROUPS, TEMPLATES, DAY,
    iso, parseISO, today, addDays, weekStartOf, weekRange, weeksBack, weekStreak,
    allExercises, exercise, findExerciseByName, videoUrl,
    activePlan, plan, findWorkout, planWeek, planFromTemplate,
    itemProgress, sessionProgress, workoutStatus,
    startSession, session, toggleSet, addSet, removeSet, restoreSets, finishSession, swapExercise, exOf, addWarmups, MEASURES, addBody, photos, addPhoto, deletePhoto, deleteSession, lastSetsFor, repsTarget,
    e1rm, sessionVolume, sessionDuration, activeMs, clockBase, lastActivity, resumeSession, exerciseHistory, loadSuggestion, sessionRecords,
    importPlanCSV, reviewImportCSV, exportPlanCSV, exportBackup, backupDue, autoBackup, backupDone, snoozeBackup, importBackup, reset, seedDemo, clearDemo,
  };
})();
