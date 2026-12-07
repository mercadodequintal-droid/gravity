// Item 41 (aprovado em 04/12) · Avisos do dono: o painel do dono cria um aviso (arte 4:5 para a janela, arte 2:1 para a
// notificação, título, etiqueta, texto e botão) e escolhe para quem vai. O app mostra a janela ao abrir (V3, sem borda) e,
// no Android, Avisos.java confere de tempos em tempos e mostra a notificação do aparelho. Prévias em
// docs/referencias/avisos-*-2026-12-04.jpg.
// Firestore: avisos/{id} (conteúdo; qualquer conta logada lê), avisos/{id}/img/{janela|notif} ({d: imagem em data URL}),
// avisos/{id}/to/{uid} (para quem, quando não é para todos), avisos/{id}/ev/{uid} ({seen, tap, close, via}; só o dono lê).
// Ofertas e publicidade só para quem ligou "Receber ofertas" (settings.ofertas, desligado por padrão; LGPD).
// Item 44 (07/12) · Botão surpresa: aviso com `bolha` ({dur, side, when: abrir|treino|horario, chance}) e a imagem em
// img/bolha. Uma bolinha só com a imagem sobe de baixo até o topo; aparece UMA ÚNICA VEZ por pessoa (marcada ao aparecer):
// se ninguém tocar, some e não volta. Ao tocar, abre a janela do aviso. Nunca durante o treino. Eventos no mesmo ev/{uid}:
// seen (a bolinha apareceu) e via = 'pegou' ou 'perdeu' (sem mudar a regra do Firestore).
(function () {
  'use strict';
  const st = () => Store.state.settings;
  const local = () => { if (!st().avisos || typeof st().avisos !== 'object') st().avisos = {}; return st().avisos; };
  let db = null, uid = null, busy = false, lastCheck = 0, showing = null;
  const imgCache = {};

  async function ready() {
    if (!window.Cloud || !Cloud.state().uid || navigator.onLine === false) return false;
    await Cloud.load();
    const u = Cloud.user(); if (!u) return false;
    uid = u.uid; db = window.firebase.firestore();
    syncNative(u);
    return true;
  }
  // Android: passa o login para a verificação em segundo plano (Avisos.java) e as escolhas da pessoa.
  function syncNative(u) {
    const A = window.Android; if (!A || !A.avisosAuth) return;
    try {
      u = u || (window.Cloud && Cloud.user());
      const o = u ? { rt: u.refreshToken || '', uid: u.uid, key: window.firebase.app().options.apiKey, project: window.firebase.app().options.projectId, notif: st().avisosNotif !== false, ofertas: st().ofertas === true } : {};
      A.avisosAuth(JSON.stringify(o));
    } catch (e) { /* versão antiga do app */ }
  }
  const active = (a, now) => a.status === 'enviado' && (a.start || 0) <= now && (!a.end || a.end > now);
  async function forMe(id, a) {
    if (a.oferta && st().ofertas !== true) return false;
    if (a.all) return true;
    try { return (await db.collection('avisos').doc(id).collection('to').doc(uid).get()).exists; } catch (e) { return false; }
  }
  async function img(id, k) {
    const key = id + ':' + k; if (imgCache[key]) return imgCache[key];
    try { const d = await db.collection('avisos').doc(id).collection('img').doc(k).get(); return (imgCache[key] = (d.data() || {}).d || ''); } catch (e) { return ''; }
  }
  function ev(id, field, via) {
    const L = local(); L[id] = L[id] || {}; if (!L[id][field]) L[id][field] = Date.now(); Store.save();
    if (!db || !uid) return;
    const o = {}; o[field] = Date.now(); if (via) o.via = via;
    db.collection('avisos').doc(id).collection('ev').doc(uid).set(o, { merge: true }).catch(() => {});
  }

  // Confere ao abrir o app (e ao voltar para ele, no máximo a cada 30 min).
  async function check(force) {
    if (busy || (!force && Date.now() - lastCheck < 30 * 60e3)) return;
    busy = true; lastCheck = Date.now();
    try {
      if (!(await ready())) return;
      const now = Date.now(), snap = await db.collection('avisos').where('end', '>', now).get();
      const L = local();
      const list = snap.docs.map((d) => Object.assign({ id: d.id }, d.data())).filter((a) => active(a, now) && a.janela !== false && !(L[a.id] && (L[a.id].close || L[a.id].tap)))
        .sort((a, b) => (a.start || 0) - (b.start || 0));
      // Botão surpresa primeiro: se aparecer, a janela comum espera a próxima abertura.
      const bolhas = snap.docs.map((d) => Object.assign({ id: d.id }, d.data())).filter((a) => active(a, now) && a.bolha && !(L[a.id] && L[a.id].bolha));
      pendBolhas = bolhas;
      for (const a of bolhas.filter((x) => (x.bolha.when || 'abrir') !== 'treino')) { if (await forMe(a.id, a) && await tryBolha(a)) return; }
      for (const a of list) { if (await forMe(a.id, a)) { await show(a); break; } }
    } catch (e) { /* sem internet ou regra ainda não aplicada: tenta na próxima */ }
    finally { busy = false; }
  }
  const blocked = () => document.getElementById('splash') || document.querySelector('.news-ov, .tip-ov, .celebrate, .sheet-wrap.open, #gate, .av-ov');
  async function show(a, via) {
    const src = await img(a.id, 'janela');
    for (let i = 0; i < 40 && blocked(); i++) await new Promise((r) => setTimeout(r, 500));
    const L0 = local()[a.id];
    if (blocked() || showing || (!via && L0 && (L0.close || L0.tap))) return;
    showing = a.id;
    const { esc } = UI, o = document.createElement('div');
    o.className = 'news-ov av-ov';
    o.innerHTML = `<div class="av-box">${src ? `<div class="av-art"><img src="${src}" alt=""><button class="av-x" data-v="x" aria-label="Fechar">${UI.icon('x', 'sm')}</button></div>` : `<button class="av-x solo" data-v="x" aria-label="Fechar">${UI.icon('x', 'sm')}</button>`}
      <div class="av-in"><small>${esc(a.tag || 'Recado do Gravity')}</small><h3>${esc(a.t || '')}</h3>${a.d ? `<p>${esc(a.d)}</p>` : ''}
      <div class="av-bt"><button class="btn ghost" data-v="x">Agora não</button>${a.btn ? `<button class="btn lime" data-v="go">${esc(a.btn)}</button>` : '<button class="btn lime" data-v="x">Fechar</button>'}</div></div></div>`;
    document.body.appendChild(o);
    requestAnimationFrame(() => o.classList.add('show'));
    ev(a.id, 'seen', via);
    const close = () => { o.classList.remove('show'); setTimeout(() => o.remove(), 260); showing = null; };
    o.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (!b && e.target !== o) return;
      if (b && b.dataset.v === 'go') { ev(a.id, 'tap', via); close(); setTimeout(() => act(a.act), 280); }
      else { ev(a.id, 'close', via); close(); }
    });
  }
  // ---------- Botão surpresa ----------
  let pendBolhas = [];
  const inTraining = () => { try { const id = Store.state.activeSessionId; const se = id && Store.session && Store.session(id); return !!(se && !se.finished); } catch (e) { return false; } };
  async function tryBolha(a) {
    const b = a.bolha || {}; const ch = Math.max(1, Number(b.chance) || 1);
    for (let i = 0; i < 40 && blocked(); i++) await new Promise((r) => setTimeout(r, 500));
    if (inTraining() || showing || blocked()) return false;
    if (ch > 1 && Math.random() >= 1 / ch) return false; // sorteio: tenta de novo numa próxima abertura
    const src = await img(a.id, 'bolha'); if (!src) return false;
    bolha(a, src); return true;
  }
  function bolha(a, src) {
    const L = local(); L[a.id] = L[a.id] || {}; L[a.id].bolha = Date.now(); Store.save(); // uma única vez, mesmo se o app fechar no meio
    showing = a.id; ev(a.id, 'seen', 'bolha');
    const b = a.bolha || {}, T = (Number(b.dur) || 12) * 1000, W = innerWidth, H = innerHeight, S = 72;
    const side = b.side === 'esq' ? 0.25 : b.side === 'dir' ? 0.72 : 0.22 + Math.random() * 0.56;
    const el = document.createElement('button'); el.className = 'gs-bolha'; el.setAttribute('aria-label', a.t || 'Surpresa');
    el.innerHTML = `<span><img src="${src}" alt=""></span>`; document.body.appendChild(el);
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let alive = true, t0 = performance.now();
    const end = (how) => { if (!alive) return; alive = false; showing = null;
      if (how === 'perdeu') { el.classList.add('out'); setTimeout(() => el.remove(), 400); if (db && uid) db.collection('avisos').doc(a.id).collection('ev').doc(uid).set({ close: Date.now(), via: 'perdeu' }, { merge: true }).catch(() => {}); }
      else { el.classList.add('got'); setTimeout(() => el.remove(), 380); if (navigator.vibrate) navigator.vibrate(30); if (db && uid) db.collection('avisos').doc(a.id).collection('ev').doc(uid).set({ via: 'pegou' }, { merge: true }).catch(() => {}); setTimeout(() => show(a, 'pegou'), 420); } };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); end('pegou'); });
    if (reduce) { el.style.transform = `translate(${W - S - 20}px,${H - S - 110}px)`; setTimeout(() => end('perdeu'), T); return; }
    const step = (now) => {
      if (!alive) return;
      const k = (now - t0) / T, y = H + 10 - k * (H + S + 30), x = W * side + Math.sin((now - t0) / 1600 * Math.PI) * 38 - S / 2, r = Math.sin((now - t0) / 900) * 8;
      el.style.transform = `translate(${x}px,${y}px) rotate(${r}deg)`;
      if (k >= 1) return end('perdeu');
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // Depois de terminar um treino (chamado quando a comemoração do fim do treino fecha).
  async function afterWorkout() {
    try { if (!(await ready())) return; await check(true); for (const a of pendBolhas.filter((x) => x.bolha.when === 'treino')) { if (await forMe(a.id, a) && await tryBolha(a)) return; } } catch (e) { /* segue */ }
  }
  // Ações do botão: abrir uma tela do app (as mesmas das Novidades) ou um link.
  function act(x) {
    if (!x) return;
    if (x.k === 'link' && /^https:\/\//.test(x.v || '')) return UI.Native.open(x.v);
    if (x.k === 'tela' && window.News && News.GO && News.GO[x.v]) return News.GO[x.v]();
  }
  // Toque na notificação do Android: abre a janela daquele aviso.
  async function fromNotif(id) {
    if (!id) return;
    try {
      if (!(await ready())) return;
      const d = await db.collection('avisos').doc(id).get(); if (!d.exists) return;
      const a = Object.assign({ id }, d.data());
      ev(id, 'notifTap', 'notif');
      if (active(a, Date.now())) show(a, 'notif'); else UI.toast('Este aviso já terminou');
    } catch (e) { /* sem internet */ }
  }
  function boot() {
    setTimeout(() => { const t = window.Android && Android.takeAviso && Android.takeAviso(); if (t) fromNotif(t); else check(true); }, 3500);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { const t = window.Android && Android.takeAviso && Android.takeAviso(); if (t) fromNotif(t); else check(false); } });
    if (window.Cloud && Cloud.on) Cloud.on(() => { const u = Cloud.user(); if (u) syncNative(u); else if (Cloud.ready()) syncNative(null); });
    // "Num horário": com o app aberto, confere de 5 em 5 minutos se chegou a hora de alguma bolinha.
    setInterval(() => { if (!document.hidden && pendBolhas.some((x) => x.bolha.when === 'horario')) check(true); }, 5 * 60e3);
    if (window.News && News.afterWorkout && !News.__av) { const f = News.afterWorkout; News.afterWorkout = function () { f.apply(this, arguments); setTimeout(afterWorkout, 1500); }; News.__av = true; }
  }
  window.Avisos = { check, show, fromNotif, syncNative, act, boot, bolha, afterWorkout };
})();
