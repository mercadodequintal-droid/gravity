// Mural da academia (v0.60, item 40, fase 1; implementado em 15/12). Entrada em Progresso › Explorar (não mexe na tela
// inicial). O aluno entra com o código da academia (ex.: IRON-4821); a academia é criada pelo dono do Gravity no painel.
// Posts de até 140 caracteres com frases prontas e, se quiser, o cartão do último treino (desenhado pelo app, sem foto);
// reações fixas, comentários de até 80 caracteres, selo de Instrutor(a), Denunciar / Apagar o próprio / Silenciar pessoa.
// Firestore (regra v7): gyms/{g} {nome, code, on, comments, onlyInst, approve}; gyms/{g}/members/{uid} {nome, role, status};
// gyms/{g}/posts/{id} {uid, nome, inst, txt, wk, at, r:{forte,fogo,palmas,ufa}, nc}; posts/{id}/comments, posts/{id}/reactions/{uid};
// gyms/{g}/reports/{id}. Sem internet ou sem conta, mostra um mural de demonstração (?demo ou testes).
(function () {
  'use strict';
  const { icon, esc, toast, push, pop, refresh, sheet, closeSheet, confirmSheet, nf } = UI;
  const S = () => Store.state;
  const topbar = (t, right) => `<div class="topbar"><button class="icon-btn" data-a="back">${icon('back')}</button><h1>${t}</h1>${right || ''}</div>`;
  const REACT = [['forte', '💪'], ['fogo', '🔥'], ['palmas', '👏'], ['ufa', '😅']];
  const FRASES = ['Treino pago! 💪', 'Hoje foi pesado.', 'Recorde novo!', 'Voltei depois de um tempo.', 'Bora, galera!', 'Perna feita, escada evitada.'];
  const BAD = ['porra', 'caralho', 'merda', 'puta', 'fdp', 'buceta', 'viado', 'cu ', 'arrombado', 'otario', 'otário', 'idiota', 'babaca'];
  const clean = (t) => { let s = ' ' + t + ' '; BAD.forEach((w) => { s = s.replace(new RegExp(w.trim(), 'gi'), (m) => m[0] + '*'.repeat(Math.max(1, m.length - 1))); }); return s.trim(); };
  const ago = (ms) => { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? 'agora' : m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' d'; };
  const me = () => { const u = window.Cloud && Cloud.user(); return u ? { uid: u.uid, nome: (S().settings.name || u.displayName || 'Aluno').split(' ')[0] } : { uid: 'demo-eu', nome: (S().settings.name || 'Você').split(' ')[0] }; };
  const db = () => (window.firebase && window.firebase.firestore && window.Cloud && Cloud.user() ? window.firebase.firestore() : null);
  const isDemo = () => /[?&]demo/.test(location.search) || !db();
  const gym = () => S().gym || null;
  const muted = () => (S().muralMute = S().muralMute || []);

  // ---------- resumo do último treino (para o cartão) ----------
  function lastWorkout() {
    const s = S().sessions.filter((x) => x.end && x.sets.some((y) => y.done)).sort((a, b) => b.start - a.start)[0];
    if (!s) return null;
    const fw = Store.findWorkout(s.workoutId), done = s.sets.filter((x) => x.done);
    const exs = []; done.forEach((x) => { const n = Store.exercise(x.exId).nome; if (!exs.includes(n)) exs.push(n); });
    return { nome: fw ? fw.workout.letter + ' · ' + fw.workout.name : 'Treino', min: Store.sessionDuration(s), series: done.length, kg: Math.round(Store.sessionVolume(s)), ex: exs.slice(0, 4), rec: Store.sessionRecords(s).length, date: s.date };
  }
  const wkCard = (w) => w ? `<div class="mu-wk"><div class="h">${icon('dumbbell', 'sm')}<b>${esc(w.nome)}</b>${w.rec ? `<span class="pr">${icon('trophy', 'sm')} ${w.rec} recorde${w.rec > 1 ? 's' : ''}</span>` : ''}</div>
    <div class="n"><span><b class="num">${w.min}</b> min</span><span><b class="num">${w.series}</b> séries</span>${w.kg != null ? `<span><b class="num">${nf(w.kg)}</b> kg</span>` : ''}</div><small>${esc((w.ex || []).join(' · '))}</small></div>` : '';

  // ---------- demonstração ----------
  const DEMO_GYM = { id: 'demo', nome: 'Academia Iron (demonstração)', code: 'IRON-4821', comments: true };
  let demoPosts = null;
  function demo() {
    if (demoPosts) return demoPosts;
    const t = Date.now();
    demoPosts = [
      { id: 'd1', uid: 'i1', nome: 'Carla', inst: true, txt: 'Desafio da semana: 100 agachamentos por dia até sexta. Quem topa? 🔥', at: t - 38 * 60000, r: { forte: 12, fogo: 9, palmas: 4, ufa: 6 }, nc: 3 },
      { id: 'd2', uid: 'u2', nome: 'Rafael', txt: 'Recorde novo! Depois de 3 meses travado no supino.', wk: { nome: 'A · Peito e tríceps', min: 58, series: 18, kg: 6240, ex: ['Supino reto', 'Crucifixo', 'Tríceps corda'], rec: 1 }, at: t - 2.5 * 3600000, r: { forte: 15, fogo: 7, palmas: 11, ufa: 0 }, nc: 5 },
      { id: 'd3', uid: 'u3', nome: 'Juliana', txt: 'Perna feita, escada evitada. 😅', wk: { nome: 'C · Pernas', min: 64, series: 21, kg: 9870, ex: ['Agachamento livre', 'Leg press', 'Stiff'], rec: 0 }, at: t - 5 * 3600000, r: { forte: 6, fogo: 3, palmas: 2, ufa: 14 }, nc: 2 },
      { id: 'd4', uid: 'u4', nome: 'Marcos', txt: 'Voltei depois de um tempo. Bora, galera!', at: t - 26 * 3600000, r: { forte: 8, fogo: 1, palmas: 9, ufa: 0 }, nc: 0 },
    ];
    return demoPosts;
  }
  const demoComments = { d1: [['Rafael', 'Tô dentro!'], ['Juliana', 'Minhas pernas choram só de ler'], ['Marcos', 'Bora!']], d2: [['Carla', 'Parabéns, Rafa! Técnica impecável.']] };

  // ---------- entrar na academia ----------
  function Join() {
    let code = '', busy = false;
    return {
      hideNav: true,
      render: () => topbar('Mural da academia') + `<div class="content"><div class="mu-join">
        <div class="ic">${icon('users', 'lg')}</div><h2>A comunidade da sua academia</h2>
        <p>Poste seus treinos, comemore os recordes da galera e acompanhe os desafios dos instrutores.</p>
        <input class="input mu-code" maxlength="12" placeholder="Código da academia (ex.: IRON-4821)" value="${esc(code)}" data-in="code" autocapitalize="characters">
        <button class="btn primary block" data-a="join"${busy ? ' disabled' : ''}>${busy ? 'Procurando…' : 'Entrar'}</button>
        <button class="btn ghost block" style="margin-top:8px" data-a="demo">Ver como funciona</button>
        <div class="tiny faint" style="margin-top:14px">Peça o código na recepção. O mural precisa de internet e da sua conta Gravity; o resto do app continua funcionando sem internet.</div></div></div>`,
      actions: {
        back: pop, code: (ds, t) => { code = t.value.toUpperCase(); },
        demo: () => { pop(); push(Wall(true)); },
        join: async () => {
          const c = code.trim().toUpperCase(); if (c.length < 4) { toast('Digite o código da academia'); return; }
          const d = db(); if (!d) { toast('Entre na sua conta e conecte-se à internet'); return; }
          busy = true; refresh();
          try {
            const q = await d.collection('gyms').where('code', '==', c).limit(1).get();
            if (q.empty) { toast('Código não encontrado'); busy = false; refresh(); return; }
            const g = q.docs[0], G = g.data(), m = me();
            const status = G.approve ? 'aguardando' : 'ok';
            await d.collection('gyms').doc(g.id).collection('members').doc(m.uid).set({ nome: m.nome, role: 'aluno', status, at: Date.now() }, { merge: true });
            S().gym = { id: g.id, nome: G.nome, code: c }; Store.save();
            pop(); push(Wall());
            if (status === 'aguardando') toast('Pedido enviado. A academia precisa aprovar sua entrada.');
          } catch (e) { toast('Não foi possível entrar agora'); busy = false; refresh(); }
        },
      },
    };
  }

  // ---------- mural ----------
  function Wall(forceDemo) {
    let filt = 'todos', posts = null, G = null, member = null, mine = {}, loading = false, err = '';
    const demoMode = () => forceDemo || isDemo();
    async function load() {
      if (demoMode()) { G = DEMO_GYM; posts = demo(); member = { role: 'aluno', status: 'ok' }; setTimeout(refresh, 0); return; }
      const d = db(), g = gym(); if (!d || !g) return;
      loading = true;
      try {
        const [gs, ms] = await Promise.all([d.collection('gyms').doc(g.id).get(), d.collection('gyms').doc(g.id).collection('members').doc(me().uid).get()]);
        G = Object.assign({ id: g.id }, gs.data() || {}); member = ms.data() || null;
        if (member && member.status === 'ok' && G.on !== false) {
          const q = await d.collection('gyms').doc(g.id).collection('posts').orderBy('at', 'desc').limit(30).get();
          posts = q.docs.map((x) => Object.assign({ id: x.id }, x.data()));
          const rs = await Promise.all(posts.slice(0, 30).map((p) => d.collection('gyms').doc(g.id).collection('posts').doc(p.id).collection('reactions').doc(me().uid).get().catch(() => null)));
          rs.forEach((r, i) => { if (r && r.exists) mine[posts[i].id] = r.data().e; });
        } else posts = [];
        err = '';
      } catch (e) { err = 'Sem conexão com o mural agora.'; posts = posts || []; }
      loading = false; refresh();
    }
    const view = () => (posts || []).filter((p) => !muted().includes(p.uid) && (filt === 'todos' || (filt === 'inst' && p.inst) || (filt === 'meus' && p.uid === me().uid)));
    function postHTML(p) {
      return `<div class="card mu-post"><div class="mu-h"><span class="mu-av">${esc((p.nome || '?')[0])}</span><div class="grow"><b>${esc(p.nome)}</b>${p.inst ? `<span class="mu-inst">Instrutor(a)</span>` : ''}<small>${ago(p.at)}</small></div><button class="icon-btn plain" data-a="menu" data-id="${p.id}">···</button></div>
        ${p.txt ? `<div class="mu-t">${esc(p.txt)}</div>` : ''}${wkCard(p.wk)}
        <div class="mu-r">${REACT.map(([k, e]) => `<button class="${mine[p.id] === k ? 'on' : ''}" data-a="react" data-id="${p.id}" data-k="${k}">${e}<span>${(p.r && p.r[k]) || ''}</span></button>`).join('')}
          ${G && G.comments === false ? '' : `<button class="mu-c" data-a="comments" data-id="${p.id}">${icon('note', 'sm')}<span>${p.nc || ''}</span></button>`}</div></div>`;
    }
    return {
      hideNav: true,
      after() { if (!posts && !loading) load(); },
      render() {
        if (!posts) return topbar('Mural') + `<div class="content"><div class="card empty"><p>Carregando o mural…</p></div></div>`;
        const pending = member && member.status === 'aguardando', blocked = member && member.status === 'bloqueado', off = G && G.on === false;
        const canPost = !pending && !blocked && !off && !(G && G.onlyInst && !(member && (member.role === 'instrutor' || member.role === 'gestor')));
        return topbar(esc(G ? G.nome : 'Mural'), `<button class="icon-btn" data-a="gym">${icon('gear', 'sm')}</button>`) + `<div class="content mu-c-wrap">
          ${demoMode() ? `<div class="mu-demo">${icon('info', 'sm')} Mural de demonstração. Entre com o código da sua academia para ver o de verdade.</div>` : ''}
          ${err ? `<div class="mu-demo">${esc(err)}</div>` : ''}
          ${pending ? `<div class="card empty"><h3>Aguardando aprovação</h3><p>A academia precisa aprovar sua entrada no mural.</p></div>` : blocked ? `<div class="card empty"><h3>Acesso suspenso</h3><p>Fale com a recepção da academia.</p></div>` : off ? `<div class="card empty"><h3>Mural desligado</h3><p>A academia desligou o mural por enquanto.</p></div>` : `
          <div class="seg"><button class="${filt === 'todos' ? 'on' : ''}" data-a="f" data-k="todos">Todos</button><button class="${filt === 'inst' ? 'on' : ''}" data-a="f" data-k="inst">Instrutores</button><button class="${filt === 'meus' ? 'on' : ''}" data-a="f" data-k="meus">Meus</button></div>
          <div class="list" style="margin-top:12px">${view().map(postHTML).join('') || `<div class="card empty"><p>Nada por aqui ainda. Que tal postar o seu treino?</p></div>`}</div>`}</div>
          ${canPost ? `<button class="mu-fab press" data-a="new" aria-label="Postar">${icon('plus')}</button>` : ''}`;
      },
      actions: {
        back: pop, f: (ds) => { filt = ds.k; refresh(); },
        new: () => compose(member, (p) => { if (demoMode()) { demo().unshift(p); refresh(); return; } posts.unshift(p); refresh(); }, demoMode(), G),
        react: async (ds) => {
          const p = posts.find((x) => x.id === ds.id); if (!p) return;
          const prev = mine[p.id], next = prev === ds.k ? null : ds.k;
          p.r = p.r || {}; if (prev) p.r[prev] = Math.max(0, (p.r[prev] || 1) - 1); if (next) p.r[next] = (p.r[next] || 0) + 1;
          if (next) mine[p.id] = next; else delete mine[p.id]; refresh();
          if (demoMode()) return;
          const d = db(), ref = d.collection('gyms').doc(G.id).collection('posts').doc(p.id), FV = window.firebase.firestore.FieldValue, up = {};
          if (prev) up['r.' + prev] = FV.increment(-1); if (next) up['r.' + next] = FV.increment(1);
          try { await ref.update(up); next ? await ref.collection('reactions').doc(me().uid).set({ e: next }) : await ref.collection('reactions').doc(me().uid).delete(); } catch (e) { toast('Não foi possível reagir agora'); }
        },
        comments: (ds) => commentsSheet(posts.find((x) => x.id === ds.id), demoMode(), G, refresh),
        menu: (ds) => {
          const p = posts.find((x) => x.id === ds.id); if (!p) return; const own = p.uid === me().uid;
          sheet({ render: () => `<h3>${esc(p.nome)}</h3><div class="list">
              ${own ? `<button class="menu-item" data-a="del">${icon('trash', 'sm')}<span class="grow">Apagar meu post</span></button>` : `<button class="menu-item" data-a="rep">${icon('alert', 'sm')}<span class="grow">Denunciar</span></button><button class="menu-item" data-a="mute">${icon('eye', 'sm')}<span class="grow">Silenciar ${esc(p.nome)}</span></button>`}</div>`,
            actions: {
              del: () => { closeSheet(); posts.splice(posts.indexOf(p), 1); refresh(); if (!demoMode()) db().collection('gyms').doc(G.id).collection('posts').doc(p.id).delete().catch(() => toast('Não foi possível apagar')); },
              mute: () => { closeSheet(); muted().push(p.uid); Store.save(); refresh(); toast('Você não vai mais ver os posts de ' + p.nome); },
              rep: () => { closeSheet(); setTimeout(() => reportSheet(p, demoMode(), G), 350); },
            } });
        },
        gym: () => sheet({ render: () => `<h3>${esc(G ? G.nome : 'Academia')}</h3><div class="desc">Código: <b>${esc((gym() || DEMO_GYM).code)}</b>${muted().length ? ` · ${muted().length} pessoa(s) silenciada(s)` : ''}</div><div class="list">
            ${muted().length ? `<button class="menu-item" data-a="unmute">${icon('eye', 'sm')}<span class="grow">Voltar a ver quem eu silenciei</span></button>` : ''}
            ${gym() ? `<button class="menu-item" data-a="leave">${icon('x', 'sm')}<span class="grow">Sair do mural desta academia</span></button>` : `<button class="menu-item" data-a="join">${icon('plus', 'sm')}<span class="grow">Entrar com o código da minha academia</span></button>`}</div>
            <div class="tiny faint" style="margin-top:10px">Regras: respeito acima de tudo. Posts ofensivos podem ser removidos pela academia.</div>`,
          actions: {
            unmute: () => { S().muralMute = []; Store.save(); closeSheet(); refresh(); },
            leave: () => { closeSheet(); const g = gym(); const d = db(); if (d && g) d.collection('gyms').doc(g.id).collection('members').doc(me().uid).delete().catch(() => {}); S().gym = null; Store.save(); pop(); toast('Você saiu do mural'); },
            join: () => { closeSheet(); pop(); push(Join()); },
          } }),
      },
    };
  }

  function compose(member, onDone, demoMode, G) {
    let txt = '', attach = !!lastWorkout(), hide = false, busy = false;
    const w = lastWorkout();
    sheet({
      render: () => `<h3>Postar no mural</h3>
        <textarea class="input mu-ta" maxlength="140" placeholder="Como foi o treino?" data-in="t">${esc(txt)}</textarea><div class="mu-cnt">${txt.length}/140</div>
        <div class="rd-chips">${FRASES.map((f) => `<button data-a="fr" data-t="${esc(f)}">${esc(f)}</button>`).join('')}</div>
        ${w ? `<div class="switch-row" data-a="att"><div class="grow"><div>Mostrar o último treino</div><div class="small muted">${esc(w.nome)} · ${w.min} min</div></div><div class="switch ${attach ? 'on' : ''}"></div></div>
          ${attach ? `<div class="switch-row" data-a="hide"><div class="grow"><div>Esconder cargas e recordes</div></div><div class="switch ${hide ? 'on' : ''}"></div></div>${wkCard(hide ? Object.assign({}, w, { kg: null, rec: 0 }) : w)}` : ''}` : ''}
        <button class="btn primary block" style="margin-top:14px" data-a="send"${busy ? ' disabled' : ''}>${busy ? 'Postando…' : 'Postar'}</button>`,
      actions: {
        t: (ds, t) => { txt = t.value; const c = document.querySelector('.sheet .mu-cnt'); if (c) c.textContent = txt.length + '/140'; },
        fr: (ds) => { txt = (txt ? txt + ' ' : '') + ds.t; txt = txt.slice(0, 140); UI.sheetRefresh(); },
        att: () => { attach = !attach; UI.sheetRefresh(); }, hide: () => { hide = !hide; UI.sheetRefresh(); },
        send: async () => {
          const t = clean(txt.trim()).slice(0, 140);
          if (!t && !attach) { toast('Escreva algo ou mostre o treino'); return; }
          const m = me(), p = { uid: m.uid, nome: m.nome, txt: t, at: Date.now(), r: {}, nc: 0 };
          if (member && (member.role === 'instrutor' || member.role === 'gestor')) p.inst = true;
          if (attach && w) { p.wk = Object.assign({}, w); delete p.wk.date; if (hide) { p.wk.kg = null; p.wk.rec = 0; } }
          if (demoMode) { p.id = 'n' + Date.now(); closeSheet(); onDone(p); toast('Postado'); return; }
          busy = true; UI.sheetRefresh();
          try { const ref = await db().collection('gyms').doc(G.id).collection('posts').add(p); p.id = ref.id; closeSheet(); onDone(p); toast('Postado'); }
          catch (e) { busy = false; UI.sheetRefresh(); toast('Não foi possível postar agora'); }
        },
      },
    });
  }

  function commentsSheet(p, demoMode, G, after) {
    let list = null, txt = '', loaded = false;
    const load = async () => {
      if (demoMode) { list = (demoComments[p.id] || []).map(([nome, t], i) => ({ id: 'c' + i, nome, txt: t, at: p.at + (i + 1) * 600000 })); UI.sheetRefresh(); return; }
      try { const q = await db().collection('gyms').doc(G.id).collection('posts').doc(p.id).collection('comments').orderBy('at').limit(50).get(); list = q.docs.map((x) => Object.assign({ id: x.id }, x.data())); } catch (e) { list = []; }
      UI.sheetRefresh();
    };
    sheet({
      render: () => `<h3>Comentários</h3><div class="mu-cl">${list == null ? '<div class="small muted">Carregando…</div>' : list.length ? list.map((c) => `<div class="mu-cm"><span class="mu-av sm">${esc(c.nome[0])}</span><div><b>${esc(c.nome)}</b> ${esc(c.txt)}<small>${ago(c.at)}</small></div></div>`).join('') : '<div class="small muted">Seja o primeiro a comentar.</div>'}</div>
        <div class="mu-cin"><input class="input" maxlength="80" placeholder="Comentar (até 80 caracteres)" value="${esc(txt)}" data-in="t"><button class="btn primary" data-a="send">${icon('next', 'sm')}</button></div>`,
      after: () => { if (!loaded) { loaded = true; load(); } },
      actions: {
        t: (ds, t) => { txt = t.value; },
        send: async () => {
          const t = clean(txt.trim()).slice(0, 80); if (!t) return;
          const m = me(), c = { uid: m.uid, nome: m.nome, txt: t, at: Date.now() };
          txt = ''; list = (list || []).concat(c); p.nc = (p.nc || 0) + 1; UI.sheetRefresh(); after && after();
          if (demoMode) return;
          try { const ref = db().collection('gyms').doc(G.id).collection('posts').doc(p.id); await ref.collection('comments').add(c); await ref.update({ nc: window.firebase.firestore.FieldValue.increment(1) }); } catch (e) { toast('Não foi possível comentar agora'); }
        },
      },
    });
  }

  function reportSheet(p, demoMode, G) {
    const WHY = ['Ofensivo ou desrespeitoso', 'Spam ou propaganda', 'Conteúdo impróprio', 'Outro motivo'];
    sheet({
      render: () => `<h3>Denunciar post</h3><div class="desc">A academia recebe a denúncia e decide se remove. Quem postou não sabe quem denunciou.</div><div class="list">${WHY.map((w, i) => `<button class="menu-item" data-a="go" data-i="${i}"><span class="grow">${w}</span>${icon('next', 'sm')}</button>`).join('')}</div>`,
      actions: {
        go: async (ds) => {
          closeSheet(); toast('Denúncia enviada. Obrigado!');
          if (demoMode) return;
          try { await db().collection('gyms').doc(G.id).collection('reports').add({ post: p.id, autor: p.uid, txt: p.txt || '', why: WHY[ds.i], by: me().uid, at: Date.now() }); } catch (e) { /* ignora */ }
        },
      },
    });
  }

  function open() { push(gym() || isDemo() ? Wall() : Join()); }
  window.Mural = { open, Wall, Join, clean };
})();
