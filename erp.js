// ERP Sinapse — módulos que já funcionam (17/12, aprovado pelo dono).
// Carregado ANTES do painel.js: aqui só há declarações; tudo que vem do painel (esc, svgI, render, page, GY, erpCtx…)
// é usado na hora em que a tela é desenhada.
// Dados: por enquanto, "dados de exemplo" guardados no navegador (localStorage), separados por academia.
// O passo seguinte (item 5) troca este armazenamento pelo Firestore em gyms/{id}/erp_* com as regras por academia.

var ERP_KEY = 'erp-demo-v1';
var ERP_PAGES = {
  inicio: function () { return erpInicio(); },
  alunos: function () { return erpAlunos(); },
  interessados: function () { return erpLeads(); },
  funil: function () { return erpFunil(); },
  aulaexp: function () { return erpAulaExp(); },
  planosv: function () { return erpPlanos(); },
  contratos: function () { return erpContratos(); },
  recorrencia: function () { return erpRecorrencia(); },
  integracoes: function () { return erpIntegracoes(); },
  catraca: function () { return erpCatraca(); },
  portais: function () { return erpPortais(); },
};
var ERP_UI = { q: '', st: 'todos', tab: 'dados' };
var ERP_ETAPAS = [['novo', 'Novo contato'], ['contato', 'Em conversa'], ['experimental', 'Aula experimental'], ['proposta', 'Proposta'], ['matriculado', 'Matriculado'], ['perdido', 'Perdido']];
var ERP_PAG = { cartao_mp: 'Cartão recorrente · Mercado Pago', pix_asaas: 'Pix Automático · Asaas', boleto_asaas: 'Boleto · Asaas', dinheiro: 'Dinheiro / balcão' };
var ERP_ORIGENS = ['Instagram', 'Indicação', 'Passou na frente', 'Google', 'WhatsApp', 'Wellhub', 'TotalPass', 'Site'];

// ---------- dados de exemplo ----------
function erpRng(seed) { var s = 0; for (var i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function erpSeedGym(g) {
  var r = erpRng('erp-' + g.id), pick = function (a) { return a[Math.floor(r() * a.length)]; };
  var NOMES = ['Ana Souza', 'Bruno Lima', 'Carla Mendes', 'Diego Rocha', 'Elisa Prado', 'Felipe Nunes', 'Gabi Torres', 'Hugo Alves', 'Isabela Cruz', 'João Pedro', 'Karina Melo', 'Lucas Dias', 'Marina Reis', 'Nina Castro', 'Otávio Luz', 'Paula Gomes', 'Rafael Costa', 'Sofia Ramos', 'Tiago Pires', 'Vitória Sá', 'Wagner Leal', 'Yasmin Ito', 'Caio Braga', 'Larissa Fontes', 'Mateus Viana', 'Renata Moura', 'Samuel Teles', 'Bianca Lopes', 'André Faria', 'Júlia Neves'];
  var DAY = 864e5, now = Date.now();
  var planos = g.id === 'g2'
    ? [['Mensal Livre', 139.9, 1, 0, 'livre'], ['Trimestral', 379.9, 3, 3, 'livre'], ['Anual Fidelidade', 1199, 12, 12, 'livre'], ['Manhã (6h–12h)', 99.9, 1, 0, 'manhã']]
    : [['Mensal', 119.9, 1, 0, 'livre'], ['Semestral', 599, 6, 6, 'livre'], ['Anual', 1079, 12, 12, 'livre'], ['Estudante', 89.9, 1, 0, 'livre']];
  planos = planos.map(function (p, i) { return { id: g.id + '-pl' + i, nome: p[0], valor: p[1], meses: p[2], fidel: p[3], horario: p[4], ativo: true }; });
  var alunos = [], contratos = [], n = g.id === 'g2' ? 26 : 22;
  for (var i = 0; i < n; i++) {
    var nome = NOMES[(i * 7 + (g.id === 'g2' ? 3 : 0)) % NOMES.length], desde = now - Math.floor(r() * 540 + 5) * DAY;
    var a = { id: g.id + '-al' + i, nome: nome, tel: '(11) 9' + Math.floor(1000 + r() * 8999) + '-' + Math.floor(1000 + r() * 8999), email: nome.toLowerCase().split(' ').join('.').normalize('NFD').replace(/[\u0300-\u036f]/g, '') + '@email.com',
      nasc: 1970 + Math.floor(r() * 36), origem: pick(ERP_ORIGENS), desde: desde, gravity: r() > 0.35, freq30: Math.floor(r() * 20), ultimo: now - Math.floor(r() * 25) * DAY, obs: '' };
    alunos.push(a);
    var pl = planos[Math.floor(r() * planos.length)], roll = r();
    var st = roll < 0.8 ? 'ativo' : roll < 0.88 ? 'atrasado' : roll < 0.94 ? 'trancado' : 'cancelado';
    var c = { id: g.id + '-ct' + i, aluno: a.id, plano: pl.id, valor: pl.valor, inicio: desde, fim: desde + pl.meses * 30 * DAY, status: st, pag: pick(['cartao_mp', 'cartao_mp', 'pix_asaas', 'boleto_asaas', 'dinheiro']), dia: 1 + Math.floor(r() * 28), assinado: r() > 0.15, parcelas: [] };
    var mensal = Math.round((pl.valor / pl.meses) * 100) / 100, base = new Date(); base.setDate(1); base.setHours(9, 0, 0, 0);
    for (var k = 5; k >= -1; k--) {
      var dv = new Date(base.getTime()); dv.setMonth(dv.getMonth() - k); dv.setDate(c.dia); var venc = dv.getTime();
      if (venc < desde - 20 * DAY) continue;
      if (k === -1 && c.parcelas.length && c.parcelas[c.parcelas.length - 1].venc > now) break;
      var ps = venc > now ? 'aberto' : (st === 'atrasado' && (k === 0 || (k === 1 && dv.getDate() > new Date().getDate()))) ? 'atrasado' : 'pago';
      c.parcelas.push({ n: c.parcelas.length + 1, venc: venc, valor: mensal, status: ps, meio: c.pag, pagoEm: ps === 'pago' ? venc + Math.floor(r() * 3) * DAY : 0 });
    }
    contratos.push(c);
  }
  var leads = [];
  for (var j = 0; j < 14; j++) {
    var ln = NOMES[(j * 11 + 5) % NOMES.length].split(' ')[0] + ' ' + pick(['Andrade', 'Barros', 'Cardoso', 'Duarte', 'Esteves', 'Freitas', 'Guedes', 'Holanda']);
    var et = ERP_ETAPAS[Math.min(5, Math.floor(r() * 6))][0];
    leads.push({ id: g.id + '-ld' + j, nome: ln, tel: '(11) 9' + Math.floor(1000 + r() * 8999) + '-' + Math.floor(1000 + r() * 8999), origem: pick(ERP_ORIGENS), etapa: et, resp: pick(['Carla (recepção)', 'Rafael (vendas)', 'Marina (gerente)']), criado: now - Math.floor(r() * 20) * DAY, ultimo: now - Math.floor(r() * 6) * DAY, obs: pick(['Quer emagrecer', 'Volta depois de lesão', 'Treina à noite', 'Perguntou do plano anual', 'Veio com amigo', '']), motivo: et === 'perdido' ? pick(['Preço', 'Distância', 'Horário', 'Fechou com outra academia']) : '' });
  }
  var aulas = leads.filter(function (l) { return l.etapa === 'experimental'; }).map(function (l, i) {
    var d = new Date(); d.setHours(7 + i * 3 + Math.floor(r() * 2), r() > 0.5 ? 30 : 0, 0, 0);
    return { id: g.id + '-ae' + i, lead: l.id, quando: d.getTime() + (i % 3 === 2 ? DAY : 0), prof: pick(['Prof. Carla', 'Prof. Diego', 'Prof. Nina']), status: 'agendada' };
  });
  return { planos: planos, alunos: alunos, contratos: contratos, leads: leads, aulas: aulas, checkHoje: 120 + Math.floor(r() * 240), seq: 1000 };
}
var ERPDB_CACHE = null;
function erpDB() {
  if (ERPDB_CACHE) return ERPDB_CACHE;
  var db = null; try { db = JSON.parse(localStorage.getItem(ERP_KEY) || 'null'); } catch (e) { db = null; }
  ERPDB_CACHE = db && db.v === 1 ? db : { v: 1, gyms: {} };
  return ERPDB_CACHE;
}
function erpSave() { try { localStorage.setItem(ERP_KEY, JSON.stringify(erpDB())); } catch (e) { /* segue só na sessão */ } }
function erpGyms() { return (typeof GY !== 'undefined' && GY && GY.length) ? GY : [{ id: 'g1', nome: 'Iromberg' }, { id: 'g2', nome: 'Gaviões' }]; }
function erpGymData(g) { var db = erpDB(); if (!db.gyms[g.id]) { db.gyms[g.id] = erpSeedGym(g); erpSave(); } return db.gyms[g.id]; }
// junta as academias do contexto atual (Sinapse = todas; academia = só ela)
function erpScope() {
  var ctx = erpCtx(), gs = ctx ? [ctx] : erpGyms(), out = { planos: [], alunos: [], contratos: [], leads: [], aulas: [], checkHoje: 0, gyms: gs };
  gs.forEach(function (g) { var d = erpGymData(g); ['planos', 'alunos', 'contratos', 'leads', 'aulas'].forEach(function (k) { d[k].forEach(function (x) { x.gym = g.id; out[k].push(x); }); }); out.checkHoje += d.checkHoje; });
  return out;
}
function erpFind(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
function erpGymName(id) { var g = erpGyms().filter(function (x) { return x.id === id; })[0]; return g ? g.nome : ''; }
function erpNewId(gymId, p) { var d = erpGymData({ id: gymId }); d.seq = (d.seq || 1000) + 1; return gymId + '-' + p + d.seq; }
function erpTargetGym() { var ctx = erpCtx(); return ctx ? ctx.id : erpGyms()[0].id; }

// ---------- formatos ----------
function erpBRL(v) { return (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
function erpData(t) { return t ? new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }) : '—'; }
function erpHora(t) { return new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
function erpDias(t) { return Math.round((t - Date.now()) / 864e5); }
function erpSt(s) { var M = { ativo: ['ok', 'Ativo'], atrasado: ['bad', 'Atrasado'], trancado: ['warn', 'Trancado'], cancelado: ['mut', 'Cancelado'], pago: ['ok', 'Pago'], aberto: ['mut', 'Em aberto'], 'sem plano': ['mut', 'Sem plano'], agendada: ['mut', 'Agendada'], compareceu: ['ok', 'Compareceu'], faltou: ['bad', 'Faltou'] }; var m = M[s] || ['mut', s]; return '<span class="erp-st ' + m[0] + '">' + m[1] + '</span>'; }
function erpContratoDe(S, alunoId) { var cs = S.contratos.filter(function (c) { return c.aluno === alunoId; }); return cs.filter(function (c) { return c.status !== 'cancelado'; })[0] || cs[0] || null; }
function erpAlunoStatus(S, a) { var c = erpContratoDe(S, a.id); return c ? c.status : 'sem plano'; }
function erpExemplo() { return '<span class="erp-demo">Dados de exemplo</span>'; }
function erpHead(eyebrow, titulo, sub, acoes) {
  var ctx = erpCtx();
  return '<div class="tile s12 erp-head"><div><div class="eyebrow">' + esc(eyebrow) + ' · ' + (ctx ? esc(ctx.nome) : 'todas as academias') + '</div><h2>' + titulo + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><div class="erp-acts">' + (acoes || '') + erpExemplo() + '</div></div>';
}
function erpKpi(lab, val, det, cls) { return '<div class="tile s3 erp-kpi"><span class="kl">' + lab + '</span><b>' + val + '</b><small class="' + (cls || '') + '">' + det + '</small></div>'; }

// ---------- Início ----------
function erpInicio() {
  var S = erpScope(), now = Date.now(), mes = new Date(); mes.setDate(1); mes.setHours(0, 0, 0, 0);
  var ativos = S.contratos.filter(function (c) { return c.status === 'ativo' || c.status === 'atrasado'; });
  var receitaMes = 0, previsto = 0, atrasadoV = 0, vencendo = [];
  S.contratos.forEach(function (c) { c.parcelas.forEach(function (p) {
    if (p.venc >= mes.getTime() && p.venc < now + 864e5 * 31 && new Date(p.venc).getMonth() === mes.getMonth()) { previsto += p.valor; if (p.status === 'pago') receitaMes += p.valor; }
    if (p.status === 'atrasado') atrasadoV += p.valor;
    if (p.status === 'aberto' && p.venc > now && p.venc < now + 7 * 864e5) vencendo.push(p);
  }); });
  var inad = previsto ? (atrasadoV / previsto) * 100 : 0;
  var aulasHoje = S.aulas.filter(function (a) { return new Date(a.quando).toDateString() === new Date().toDateString(); }).sort(function (x, y) { return x.quando - y.quando; });
  var leadsParados = S.leads.filter(function (l) { return ['novo', 'contato'].indexOf(l.etapa) >= 0 && now - l.ultimo > 2 * 864e5; });
  var semAss = S.contratos.filter(function (c) { return !c.assinado && c.status !== 'cancelado'; });
  var nome = (typeof me !== 'undefined' && me && (me.displayName || me.email || '')).split(' ')[0] || '';
  var h = new Date().getHours(), saud = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  var att = [
    [vencendo.length + ' mensalidades vencem nos próximos 7 dias', erpBRL(vencendo.reduce(function (s, p) { return s + p.valor; }, 0)) + ' a receber', 'contratos', 'warn'],
    [S.contratos.filter(function (c) { return c.status === 'atrasado'; }).length + ' contratos com pagamento atrasado', erpBRL(atrasadoV) + ' em aberto', 'contratos', 'bad'],
    [aulasHoje.length + ' aulas experimentais hoje', aulasHoje.map(function (a) { return erpHora(a.quando); }).join(' · ') || 'nenhuma marcada', 'aulaexp', 'ok'],
    [leadsParados.length + ' interessados sem retorno há mais de 2 dias', 'responda antes que esfriem', 'funil', 'warn'],
    [semAss.length + ' contratos sem assinatura digital', 'envie o link para assinar', 'contratos', 'mut'],
  ];
  var porGym = S.gyms.length > 1 ? '<div class="tile s12"><div class="erp-th"><h3>Academias</h3><span class="note" style="margin:0">mesmo período</span></div><table class="erp-tbl"><thead><tr><th>Academia</th><th>Alunos ativos</th><th>Receita do mês</th><th>Inadimplência</th><th>Entradas hoje</th><th></th></tr></thead><tbody>' + S.gyms.map(function (g) {
    var d = erpGymData(g), at = d.contratos.filter(function (c) { return c.status === 'ativo' || c.status === 'atrasado'; }).length, rec = 0, prev = 0, atr = 0;
    d.contratos.forEach(function (c) { c.parcelas.forEach(function (p) { if (new Date(p.venc).getMonth() === mes.getMonth() && new Date(p.venc).getFullYear() === mes.getFullYear()) { prev += p.valor; if (p.status === 'pago') rec += p.valor; } if (p.status === 'atrasado') atr += p.valor; }); });
    return '<tr><td><b>' + esc(g.nome) + '</b></td><td>' + at + '</td><td>' + erpBRL(rec) + '</td><td>' + (prev ? ((atr / prev) * 100).toFixed(1) : '0') + '%</td><td>' + d.checkHoje + '</td><td><button class="btn sm" data-erpctxgo="' + g.id + '">Ver academia</button></td></tr>';
  }).join('') + '</tbody></table></div>' : '';
  return '<div class="bento">' +
    '<div class="tile s12 erp-hello"><div><div class="eyebrow">Início · ' + (erpCtx() ? esc(erpCtx().nome) : 'Grupo Sinapse · todas as academias') + '</div><h2>' + saud + (nome ? ', ' + esc(nome) : '') + '</h2><p>Resumo de hoje, ' + new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) + '.</p></div><div class="erp-acts">' +
      '<button class="btn pri" data-erpnew="aluno">' + svgI('usuarios') + 'Novo aluno</button><button class="btn" data-erpnew="lead">Novo interessado</button><button class="btn" data-erpnew="contrato">Novo contrato</button><button class="btn" data-erpgo="catraca">Entradas ao vivo</button>' + erpExemplo() + '</div></div>' +
    erpKpi('Receita do mês', erpBRL(receitaMes), 'de ' + erpBRL(previsto) + ' previstos') +
    erpKpi('Alunos ativos', String(ativos.length), S.alunos.length + ' cadastrados') +
    erpKpi('Inadimplência', inad.toFixed(1).replace('.', ',') + '%', erpBRL(atrasadoV) + ' em atraso', inad > 5 ? 'bad' : 'ok') +
    erpKpi('Entradas hoje', String(S.checkHoje), 'pico às 18h') +
    '<div class="tile s8"><div class="erp-th"><h3>Pede atenção</h3><span class="note" style="margin:0">' + att.length + '</span></div><div class="erp-att">' + att.map(function (x) { return '<button class="erp-att-i ' + x[3] + '" data-erpgo="' + x[2] + '"><span><b>' + x[0] + '</b><small>' + x[1] + '</small></span><i>' + svgI('chev') + '</i></button>'; }).join('') + '</div></div>' +
    '<div class="tile s4"><div class="erp-th"><h3>Funil deste mês</h3></div>' + ERP_ETAPAS.map(function (e) { var n = S.leads.filter(function (l) { return l.etapa === e[0]; }).length, mx = Math.max(1, S.leads.length); return '<div class="erp-bar"><span>' + e[1] + '</span><i style="--w:' + Math.round((n / mx) * 100) + '%"></i><b>' + n + '</b></div>'; }).join('') + '<button class="btn sm" data-erpgo="funil" style="margin-top:12px">Abrir funil</button></div>' +
    porGym + '</div>';
}

// ---------- Alunos ----------
function erpAlunos() {
  var S = erpScope(), q = ERP_UI.q.toLowerCase(), st = ERP_UI.st;
  var L = S.alunos.filter(function (a) { var s = erpAlunoStatus(S, a); return (!q || (a.nome + ' ' + a.email + ' ' + a.tel).toLowerCase().indexOf(q) >= 0) && (st === 'todos' || s === st); }).sort(function (a, b) { return a.nome.localeCompare(b.nome); });
  var cnt = function (s) { return S.alunos.filter(function (a) { return erpAlunoStatus(S, a) === s; }).length; };
  return '<div class="bento">' + erpHead('Alunos e CRM', 'Alunos', 'Cadastro e ficha completa de cada aluno.', '<button class="btn pri" data-erpnew="aluno">Novo aluno</button>') +
    '<div class="tile s12"><div class="erp-tools"><input class="inp erp-q" data-erpq placeholder="Buscar por nome, e-mail ou telefone" value="' + esc(ERP_UI.q) + '"><div class="erp-chips">' + [['todos', 'Todos', S.alunos.length], ['ativo', 'Ativos', cnt('ativo')], ['atrasado', 'Atrasados', cnt('atrasado')], ['trancado', 'Trancados', cnt('trancado')], ['cancelado', 'Cancelados', cnt('cancelado')]].map(function (c) { return '<button class="' + (st === c[0] ? 'on' : '') + '" data-erpst="' + c[0] + '">' + c[1] + ' <b>' + c[2] + '</b></button>'; }).join('') + '</div></div>' +
    '<div class="erp-scroll"><table class="erp-tbl"><thead><tr><th>Nome</th>' + (S.gyms.length > 1 ? '<th>Academia</th>' : '') + '<th>Plano</th><th>Situação</th><th>Último treino</th><th>Treinos (30 dias)</th><th>Gravity</th></tr></thead><tbody>' +
    (L.map(function (a) { var c = erpContratoDe(S, a.id), pl = c ? erpFind(S.planos, c.plano) : null; return '<tr class="click" data-erpaluno="' + a.id + '"><td><b>' + esc(a.nome) + '</b><small>' + esc(a.tel) + '</small></td>' + (S.gyms.length > 1 ? '<td>' + esc(erpGymName(a.gym)) + '</td>' : '') + '<td>' + (pl ? esc(pl.nome) : '—') + '</td><td>' + erpSt(erpAlunoStatus(S, a)) + '</td><td>' + (a.ultimo ? 'há ' + Math.max(0, -erpDias(a.ultimo)) + ' dias' : '—') + '</td><td>' + a.freq30 + '</td><td>' + (a.gravity ? 'Usa o app' : '—') + '</td></tr>'; }).join('') || '<tr><td colspan="7" class="erp-empty">Nenhum aluno encontrado.</td></tr>') + '</tbody></table></div></div></div>';
}
function erpFicha(id) {
  var S = erpScope(), a = erpFind(S.alunos, id); if (!a) return;
  var c = erpContratoDe(S, a.id), pl = c ? erpFind(S.planos, c.plano) : null, tab = ERP_UI.tab;
  var tabs = [['dados', 'Dados'], ['contrato', 'Contrato'], ['financeiro', 'Financeiro'], ['treino', 'Treino'], ['historico', 'Histórico']];
  var body = '';
  if (tab === 'dados') body = '<div class="erp-grid2">' + [['Nome', a.nome], ['Telefone', a.tel], ['E-mail', a.email], ['Nascimento', String(a.nasc)], ['Origem', a.origem], ['Aluno desde', erpData(a.desde)], ['Academia', erpGymName(a.gym)]].map(function (x) { return '<div><small>' + x[0] + '</small><b>' + esc(x[1]) + '</b></div>'; }).join('') + '</div><label class="erp-lbl">Observações</label><textarea class="inp" data-erpobs="' + a.id + '" placeholder="Anotações da equipe sobre este aluno">' + esc(a.obs || '') + '</textarea>';
  else if (tab === 'contrato') body = c ? '<div class="erp-grid2">' + [['Plano', pl ? pl.nome : '—'], ['Valor', erpBRL(c.valor)], ['Início', erpData(c.inicio)], ['Fim', erpData(c.fim)], ['Pagamento', ERP_PAG[c.pag]], ['Vencimento', 'todo dia ' + c.dia]].map(function (x) { return '<div><small>' + x[0] + '</small><b>' + esc(x[1]) + '</b></div>'; }).join('') + '<div><small>Situação</small><b>' + erpSt(c.status) + '</b></div><div><small>Assinatura</small><b>' + (c.assinado ? 'Assinado digitalmente' : 'Aguardando assinatura') + '</b></div></div><div class="erp-acts" style="margin-top:14px">' + (c.assinado ? '' : '<button class="btn" data-erpct="assinar" data-id="' + c.id + '">Marcar como assinado</button>') + (c.status !== 'trancado' && c.status !== 'cancelado' ? '<button class="btn" data-erpct="trancar" data-id="' + c.id + '">Trancar</button>' : '') + (c.status === 'trancado' ? '<button class="btn" data-erpct="reativar" data-id="' + c.id + '">Reativar</button>' : '') + (c.status !== 'cancelado' ? '<button class="btn" data-erpct="cancelar" data-id="' + c.id + '">Cancelar contrato</button>' : '') + '</div>' : '<p class="note">Sem contrato. <button class="btn sm" data-erpnew="contrato" data-aluno="' + a.id + '">Criar contrato</button></p>';
  else if (tab === 'financeiro') body = c ? '<table class="erp-tbl"><thead><tr><th>#</th><th>Vencimento</th><th>Valor</th><th>Meio</th><th>Situação</th><th></th></tr></thead><tbody>' + c.parcelas.slice().reverse().map(function (p) { return '<tr><td>' + p.n + '</td><td>' + erpData(p.venc) + '</td><td>' + erpBRL(p.valor) + '</td><td>' + esc(ERP_PAG[p.meio].split(' · ')[0]) + '</td><td>' + erpSt(p.status) + '</td><td>' + (p.status !== 'pago' ? '<button class="btn sm" data-erppay="' + c.id + '" data-n="' + p.n + '">Registrar pagamento</button>' : '<small>pago em ' + erpData(p.pagoEm) + '</small>') + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="note">Sem cobranças.</p>';
  else if (tab === 'treino') body = a.gravity ? '<p>Usa o app <b>Gravity</b>. Treinou <b>' + a.freq30 + '</b> vezes nos últimos 30 dias; último treino ' + (a.ultimo ? 'há ' + Math.max(0, -erpDias(a.ultimo)) + ' dias' : '—') + '.</p><p class="note">A ficha de treino completa vem do Gravity quando a academia ativa o serviço Treino.</p>' : '<p class="note">Ainda não usa o app Gravity. Envie o convite da academia para ele acompanhar os treinos.</p>';
  else body = '<ul class="erp-hist">' + [[a.desde, 'Matrícula (' + esc(a.origem) + ')'], c ? [c.inicio, 'Contrato ' + (pl ? esc(pl.nome) : '') + ' iniciado'] : null, a.ultimo ? [a.ultimo, 'Último treino registrado'] : null].filter(Boolean).sort(function (x, y) { return y[0] - x[0]; }).map(function (x) { return '<li><small>' + erpData(x[0]) + '</small>' + x[1] + '</li>'; }).join('') + '</ul>';
  erpModal('<div class="mh"><div><h3>' + esc(a.nome) + '</h3><div class="sub" style="margin:2px 0 0">' + erpSt(erpAlunoStatus(S, a)) + ' · ' + esc(erpGymName(a.gym)) + '</div></div><button class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-tabs">' + tabs.map(function (t) { return '<button class="' + (tab === t[0] ? 'on' : '') + '" data-erptab="' + t[0] + '" data-aluno="' + a.id + '">' + t[1] + '</button>'; }).join('') + '</div><div class="erp-mbody">' + body + '</div>', 'wide');
}

// ---------- Interessados, funil e aula experimental ----------
function erpLeads() {
  var S = erpScope(), L = S.leads.slice().sort(function (a, b) { return b.criado - a.criado; });
  return '<div class="bento">' + erpHead('Alunos e CRM', 'Interessados', 'Todo contato que chegou, com origem e quem está atendendo.', '<button class="btn pri" data-erpnew="lead">Novo interessado</button><button class="btn" data-erpgo="funil">Ver funil</button>') +
    erpKpi('Novos (30 dias)', String(S.leads.filter(function (l) { return Date.now() - l.criado < 30 * 864e5; }).length), 'contatos') +
    erpKpi('Em negociação', String(S.leads.filter(function (l) { return ['contato', 'experimental', 'proposta'].indexOf(l.etapa) >= 0; }).length), 'conversa, aula ou proposta') +
    erpKpi('Matriculados', String(S.leads.filter(function (l) { return l.etapa === 'matriculado'; }).length), 'viraram alunos', 'ok') +
    erpKpi('Conversão', Math.round((S.leads.filter(function (l) { return l.etapa === 'matriculado'; }).length / Math.max(1, S.leads.length)) * 100) + '%', 'do total de contatos') +
    '<div class="tile s12"><div class="erp-scroll"><table class="erp-tbl"><thead><tr><th>Nome</th><th>Origem</th><th>Etapa</th><th>Responsável</th><th>Último contato</th><th>Observação</th><th></th></tr></thead><tbody>' +
    L.map(function (l) { var e = ERP_ETAPAS.filter(function (x) { return x[0] === l.etapa; })[0]; return '<tr><td><b>' + esc(l.nome) + '</b><small>' + esc(l.tel) + '</small></td><td>' + esc(l.origem) + '</td><td><span class="erp-st mut">' + e[1] + '</span></td><td>' + esc(l.resp) + '</td><td>há ' + Math.max(0, -erpDias(l.ultimo)) + ' dias</td><td>' + esc(l.obs || l.motivo || '') + '</td><td>' + (l.etapa !== 'matriculado' && l.etapa !== 'perdido' ? '<button class="btn sm" data-erpconv="' + l.id + '">Matricular</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></div></div>';
}
function erpFunil() {
  var S = erpScope();
  return '<div class="bento">' + erpHead('Alunos e CRM', 'Funil de vendas', 'Arraste o cartão para a próxima etapa, ou use as setas.', '<button class="btn pri" data-erpnew="lead">Novo interessado</button>') +
    '<div class="tile s12"><div class="erp-kb">' + ERP_ETAPAS.map(function (e, ei) {
      var L = S.leads.filter(function (l) { return l.etapa === e[0]; });
      return '<div class="erp-col" data-erpdrop="' + e[0] + '"><div class="erp-colh"><b>' + e[1] + '</b><span>' + L.length + '</span></div>' + L.map(function (l) {
        return '<div class="erp-card" draggable="true" data-erpdrag="' + l.id + '"><b>' + esc(l.nome) + '</b><small>' + esc(l.origem) + ' · ' + esc(l.resp.split(' ')[0]) + '</small>' + (l.obs ? '<p>' + esc(l.obs) + '</p>' : '') + (l.motivo ? '<p>Motivo: ' + esc(l.motivo) + '</p>' : '') +
          '<div class="erp-cardf"><button data-erpmv="' + l.id + '" data-d="-1"' + (ei === 0 ? ' disabled' : '') + ' aria-label="Etapa anterior">‹</button><span>há ' + Math.max(0, -erpDias(l.ultimo)) + 'd</span><button data-erpmv="' + l.id + '" data-d="1"' + (ei >= 4 ? ' disabled' : '') + ' aria-label="Próxima etapa">›</button></div></div>';
      }).join('') + '</div>';
    }).join('') + '</div></div></div>';
}
function erpAulaExp() {
  var S = erpScope(), L = S.aulas.slice().sort(function (a, b) { return a.quando - b.quando; });
  return '<div class="bento">' + erpHead('Alunos e CRM', 'Aula experimental', 'Agenda das aulas experimentais e o resultado de cada uma.', '<button class="btn pri" data-erpnew="aula">Agendar aula</button>') +
    '<div class="tile s12"><table class="erp-tbl"><thead><tr><th>Quando</th><th>Interessado</th><th>Professor</th><th>Situação</th><th></th></tr></thead><tbody>' +
    (L.map(function (a) { var l = erpFind(S.leads, a.lead); return '<tr><td><b>' + erpData(a.quando) + '</b> ' + erpHora(a.quando) + '</td><td>' + esc(l ? l.nome : '—') + '<small>' + esc(l ? l.tel : '') + '</small></td><td>' + esc(a.prof) + '</td><td>' + erpSt(a.status) + '</td><td class="erp-acts">' + (a.status === 'agendada' ? '<button class="btn sm" data-erpae="compareceu" data-id="' + a.id + '">Compareceu</button><button class="btn sm" data-erpae="faltou" data-id="' + a.id + '">Faltou</button>' : '') + (a.status === 'compareceu' && l && l.etapa !== 'matriculado' ? '<button class="btn sm pri" data-erpconv="' + (l ? l.id : '') + '">Matricular</button>' : '') + '</td></tr>'; }).join('') || '<tr><td colspan="5" class="erp-empty">Nenhuma aula marcada.</td></tr>') + '</tbody></table></div></div>';
}

// ---------- Planos e contratos ----------
function erpPlanos() {
  var S = erpScope();
  return '<div class="bento">' + erpHead('Planos e contratos', 'Planos e pacotes', 'O que a academia vende: valor, duração, fidelidade e horário.', '<button class="btn pri" data-erpnew="plano">Novo plano</button>') +
    S.planos.map(function (p) { var n = S.contratos.filter(function (c) { return c.plano === p.id && c.status !== 'cancelado'; }).length; return '<div class="tile s3 erp-plan"><div class="eyebrow">' + esc(erpGymName(p.gym)) + '</div><h3>' + esc(p.nome) + '</h3><b class="erp-price">' + erpBRL(p.valor) + '</b><small>' + (p.meses === 1 ? 'por mês' : 'por ' + p.meses + ' meses (' + erpBRL(p.valor / p.meses) + '/mês)') + '</small><ul><li>Fidelidade: ' + (p.fidel ? p.fidel + ' meses' : 'sem fidelidade') + '</li><li>Horário: ' + esc(p.horario) + '</li><li>' + n + ' contratos ativos</li></ul><button class="btn sm" data-erpnew="plano" data-id="' + p.id + '">Editar</button></div>'; }).join('') + '</div>';
}
function erpContratos() {
  var S = erpScope(), st = ERP_UI.st;
  var L = S.contratos.filter(function (c) { return st === 'todos' || c.status === st; }).sort(function (a, b) { return b.inicio - a.inicio; });
  var cnt = function (s) { return S.contratos.filter(function (c) { return c.status === s; }).length; };
  return '<div class="bento">' + erpHead('Planos e contratos', 'Contratos', 'Cada contrato com plano, forma de pagamento, assinatura e situação.', '<button class="btn pri" data-erpnew="contrato">Novo contrato</button>') +
    '<div class="tile s12"><div class="erp-tools"><div class="erp-chips">' + [['todos', 'Todos', S.contratos.length], ['ativo', 'Ativos', cnt('ativo')], ['atrasado', 'Atrasados', cnt('atrasado')], ['trancado', 'Trancados', cnt('trancado')], ['cancelado', 'Cancelados', cnt('cancelado')]].map(function (c) { return '<button class="' + (st === c[0] ? 'on' : '') + '" data-erpst="' + c[0] + '">' + c[1] + ' <b>' + c[2] + '</b></button>'; }).join('') + '</div></div>' +
    '<div class="erp-scroll"><table class="erp-tbl"><thead><tr><th>Aluno</th><th>Plano</th><th>Valor</th><th>Pagamento</th><th>Vigência</th><th>Assinatura</th><th>Situação</th><th></th></tr></thead><tbody>' +
    L.map(function (c) { var a = erpFind(S.alunos, c.aluno), p = erpFind(S.planos, c.plano); return '<tr><td><b class="click" data-erpaluno="' + c.aluno + '">' + esc(a ? a.nome : '—') + '</b>' + (S.gyms.length > 1 ? '<small>' + esc(erpGymName(c.gym)) + '</small>' : '') + '</td><td>' + esc(p ? p.nome : '—') + '</td><td>' + erpBRL(c.valor) + '</td><td>' + esc(ERP_PAG[c.pag]) + '</td><td>' + erpData(c.inicio) + ' a ' + erpData(c.fim) + '</td><td>' + (c.assinado ? 'Assinado' : '<button class="btn sm" data-erpct="assinar" data-id="' + c.id + '">Enviar para assinar</button>') + '</td><td>' + erpSt(c.status) + '</td><td>' + (c.status !== 'cancelado' ? '<button class="btn sm" data-erpct="' + (c.status === 'trancado' ? 'reativar' : 'trancar') + '" data-id="' + c.id + '">' + (c.status === 'trancado' ? 'Reativar' : 'Trancar') + '</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></div></div>';
}

// ---------- Cobrança recorrente e integrações (modelo de exemplo) ----------
function erpRecorrencia() {
  var S = erpScope(), por = {};
  S.contratos.filter(function (c) { return c.status !== 'cancelado'; }).forEach(function (c) { por[c.pag] = (por[c.pag] || 0) + 1; });
  var prox = []; S.contratos.forEach(function (c) { c.parcelas.forEach(function (p) { if (p.status === 'aberto' && p.venc > Date.now() && p.venc < Date.now() + 10 * 864e5) prox.push([c, p]); }); });
  prox.sort(function (a, b) { return a[1].venc - b[1].venc; });
  return '<div class="bento">' + erpHead('Financeiro', 'Cobrança recorrente', 'Mensalidades cobradas sozinhas no cartão (Mercado Pago) e no Pix Automático (Asaas).', '<button class="btn" data-erpgo="integracoes">Integrações</button>') +
    Object.keys(ERP_PAG).map(function (k) { return erpKpi(ERP_PAG[k].split(' · ')[0], String(por[k] || 0), ERP_PAG[k].split(' · ')[1] || 'na recepção'); }).join('') +
    '<div class="tile s12"><div class="erp-th"><h3>Próximas cobranças automáticas</h3><span class="note" style="margin:0">10 dias</span></div><table class="erp-tbl"><thead><tr><th>Data</th><th>Aluno</th><th>Valor</th><th>Onde cobra</th><th>Tentativas</th></tr></thead><tbody>' +
    prox.slice(0, 15).map(function (x) { var a = erpFind(S.alunos, x[0].aluno); return '<tr><td>' + erpData(x[1].venc) + '</td><td>' + esc(a ? a.nome : '') + '</td><td>' + erpBRL(x[1].valor) + '</td><td>' + esc(ERP_PAG[x[0].pag]) + '</td><td>' + (x[0].pag === 'dinheiro' ? '—' : '3 tentativas, depois aviso no WhatsApp') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
}
function erpIntegracoes() {
  var card = function (nome, tipo, st, linhas, cor) { return '<div class="tile s4 erp-int"><div class="erp-int-h"><i style="background:' + cor + '"></i><div><b>' + nome + '</b><small>' + tipo + '</small></div>' + erpSt(st === 'on' ? 'ativo' : 'aberto').replace('Ativo', 'Conectado').replace('Em aberto', 'Não conectado') + '</div><ul>' + linhas.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul></div>'; };
  return '<div class="bento">' + erpHead('Configurações', 'Integrações', 'Modelo de exemplo de como as conexões aparecem quando estiverem ligadas. Nenhuma cobrança real é feita.', '') +
    card('Mercado Pago', 'Cartão de crédito recorrente', 'on', ['Conta: academia-exemplo (modo teste)', 'Cobra no dia do vencimento, com 3 novas tentativas', 'Taxa e prazo de repasse vêm do contrato com o Mercado Pago', 'Retorno automático: pago, recusado, estornado'], '#00b1ea') +
    card('Asaas', 'Pix Automático, boleto e nota fiscal', 'on', ['Conta: academia-exemplo (sandbox)', 'Pix Automático com autorização única do aluno', 'Boleto com Pix no mesmo documento', 'Emite a nota fiscal de serviço quando o pagamento entra'], '#1f6feb') +
    card('Catraca de acesso', 'Modelo de exemplo · facial, QR e cartão', 'on', ['Libera quem está em dia e no horário do plano', 'Bloqueia atrasado há mais de 5 dias (regra ajustável)', 'Envia cada entrada para o ERP e o Gravity', '<button class="btn sm" data-erpgo="catraca">Ver entradas</button>'], '#FDF305') +
    card('Wellhub e TotalPass', 'Check-in de agregadores', 'off', ['Valida o aluno na entrada', 'Confere o repasse por visita no Financeiro', 'Ativação depende do contrato de cada academia'], '#7a7d81') +
    card('WhatsApp oficial', 'Mensagens e lembretes', 'off', ['Lembrete de vencimento e cobrança', 'Confirmação de aula experimental', 'Precisa de número aprovado pela Meta'], '#25d366') + '</div>';
}
function erpCatraca() {
  var S = erpScope(), now = Date.now(), r = erpRng('cat' + (erpCtx() ? erpCtx().id : 'all') + new Date().toDateString());
  var ev = []; for (var i = 0; i < (S.alunos.length ? 14 : 0); i++) { var a = S.alunos[Math.floor(r() * S.alunos.length)], st = erpAlunoStatus(S, a), ok = st === 'ativo'; ev.push({ t: now - i * (6 + Math.floor(r() * 20)) * 6e4, a: a, ok: ok, por: ['Facial', 'QR code', 'Cartão'][Math.floor(r() * 3)], motivo: ok ? 'Liberado' : st === 'atrasado' ? 'Bloqueado: pagamento atrasado' : st === 'trancado' ? 'Bloqueado: contrato trancado' : 'Bloqueado: sem plano ativo' }); }
  var dentro = Math.round(S.checkHoje * 0.18);
  return '<div class="bento">' + erpHead('Recepção e acesso', 'Catraca', 'Modelo de exemplo: entradas chegando da catraca em tempo real.', '') +
    erpKpi('Dentro agora', String(dentro), 'lotação estimada') + erpKpi('Entradas hoje', String(S.checkHoje), 'todas as portas') + erpKpi('Bloqueios hoje', String(ev.filter(function (e) { return !e.ok; }).length), 'na amostra abaixo', 'bad') + erpKpi('Catracas', S.gyms.length * 2 + ' online', 'facial + QR + cartão', 'ok') +
    '<div class="tile s12"><table class="erp-tbl"><thead><tr><th>Hora</th><th>Aluno</th>' + (S.gyms.length > 1 ? '<th>Academia</th>' : '') + '<th>Como entrou</th><th>Resultado</th></tr></thead><tbody>' +
    ev.map(function (e) { return '<tr><td>' + erpHora(e.t) + '</td><td class="click" data-erpaluno="' + e.a.id + '"><b>' + esc(e.a.nome) + '</b></td>' + (S.gyms.length > 1 ? '<td>' + esc(erpGymName(e.a.gym)) + '</td>' : '') + '<td>' + e.por + '</td><td><span class="erp-st ' + (e.ok ? 'ok' : 'bad') + '">' + e.motivo + '</span></td></tr>'; }).join('') + '</tbody></table></div></div>';
}
function erpPortais() {
  var gs = erpGyms();
  return '<div class="bento">' + erpHead('Ecossistema', 'Acesso das academias', 'Cada academia entra pelo site da Sinapse com login e vê só os próprios dados, com o nome dela no topo. Endereço próprio fica como opção.', '') +
    gs.map(function (g) { var slug = g.nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ''); var d = erpGymData(g); return '<div class="tile s6 erp-portal"><div class="erp-portal-top"><span class="erp-gym-logo">' + esc(g.nome.slice(0, 1)) + '</span><div><b>' + esc(g.nome) + '</b><small>gestão pelo Grupo Sinapse</small></div></div><div class="erp-url"><small>Endereço (exemplo)</small><code>gestao.gruposinapse.com.br/' + slug + '</code></div><div class="erp-url"><small>Endereço próprio (opcional)</small><code>gestao.' + slug + '.com.br</code></div><ul><li>' + d.alunos.length + ' alunos · ' + d.planos.length + ' planos</li><li>Login com Google ou e-mail, convite enviado pelo dono</li><li>Perfis: dono, gerente, recepção, professor, financeiro</li></ul><button class="btn pri" data-erpctxgo="' + g.id + '">Ver como a ' + esc(g.nome) + '</button></div>'; }).join('') + '</div>';
}

// ---------- formulários ----------
function erpModal(html, cls) { if (typeof closeOv === 'function') closeOv(); var o = document.createElement('div'); o.className = 'ov'; o.id = 'ov'; o.innerHTML = '<div class="modal erp-modal ' + (cls || '') + '" role="dialog" aria-modal="true">' + html + '</div>'; document.body.appendChild(o); o.querySelectorAll('[data-ovx]').forEach(function (b) { b.onclick = closeOv; }); o.addEventListener('mousedown', function (e) { if (e.target === o) closeOv(); }); var f = o.querySelector('input,select,textarea,button:not(.xb)'); if (f) f.focus(); }
function erpField(lab, inner) { return '<label class="erp-f"><span>' + lab + '</span>' + inner + '</label>'; }
function erpGymSelect() { var ctx = erpCtx(); return ctx ? '<input type="hidden" name="gym" value="' + ctx.id + '">' : erpField('Academia', '<select class="inp" name="gym">' + erpGyms().map(function (g) { return '<option value="' + g.id + '">' + esc(g.nome) + '</option>'; }).join('') + '</select>'); }
function erpForm(kind, extra) {
  var S = erpScope(), t = '', f = '';
  if (kind === 'aluno') { t = 'Novo aluno'; f = erpGymSelect() + erpField('Nome completo', '<input class="inp" name="nome" required>') + '<div class="erp-grid2">' + erpField('Telefone', '<input class="inp" name="tel" placeholder="(11) 90000-0000">') + erpField('E-mail', '<input class="inp" name="email" type="email">') + erpField('Ano de nascimento', '<input class="inp" name="nasc" inputmode="numeric">') + erpField('Como conheceu', '<select class="inp" name="origem">' + ERP_ORIGENS.map(function (o) { return '<option>' + o + '</option>'; }).join('') + '</select>') + '</div>'; }
  if (kind === 'lead') { t = 'Novo interessado'; f = erpGymSelect() + erpField('Nome', '<input class="inp" name="nome" required>') + '<div class="erp-grid2">' + erpField('Telefone', '<input class="inp" name="tel">') + erpField('Origem', '<select class="inp" name="origem">' + ERP_ORIGENS.map(function (o) { return '<option>' + o + '</option>'; }).join('') + '</select>') + '</div>' + erpField('Observação', '<input class="inp" name="obs" placeholder="O que ele procura?">'); }
  if (kind === 'aula') { t = 'Agendar aula experimental'; var Ls = S.leads.filter(function (l) { return ['novo', 'contato', 'experimental', 'proposta'].indexOf(l.etapa) >= 0; }); f = erpField('Interessado', '<select class="inp" name="lead">' + Ls.map(function (l) { return '<option value="' + l.id + '">' + esc(l.nome) + (S.gyms.length > 1 ? ' · ' + esc(erpGymName(l.gym)) : '') + '</option>'; }).join('') + '</select>') + '<div class="erp-grid2">' + erpField('Dia e hora', '<input class="inp" name="quando" type="datetime-local" required>') + erpField('Professor', '<select class="inp" name="prof"><option>Prof. Carla</option><option>Prof. Diego</option><option>Prof. Nina</option></select>') + '</div>'; }
  if (kind === 'plano') { var p = extra && extra.id ? erpFind(S.planos, extra.id) : null; t = p ? 'Editar plano' : 'Novo plano'; f = (p ? '<input type="hidden" name="id" value="' + p.id + '">' : erpGymSelect()) + erpField('Nome do plano', '<input class="inp" name="nome" required value="' + esc(p ? p.nome : '') + '">') + '<div class="erp-grid2">' + erpField('Valor total (R$)', '<input class="inp" name="valor" inputmode="decimal" required value="' + (p ? p.valor : '') + '">') + erpField('Duração (meses)', '<input class="inp" name="meses" inputmode="numeric" value="' + (p ? p.meses : 1) + '">') + erpField('Fidelidade (meses)', '<input class="inp" name="fidel" inputmode="numeric" value="' + (p ? p.fidel : 0) + '">') + erpField('Horário', '<select class="inp" name="horario">' + ['livre', 'manhã', 'tarde', 'noite'].map(function (h) { return '<option' + (p && p.horario === h ? ' selected' : '') + '>' + h + '</option>'; }).join('') + '</select>') + '</div>'; }
  if (kind === 'contrato') { t = 'Novo contrato'; var al = extra && extra.aluno; f = erpField('Aluno', '<select class="inp" name="aluno">' + S.alunos.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome); }).map(function (a) { return '<option value="' + a.id + '"' + (al === a.id ? ' selected' : '') + '>' + esc(a.nome) + (S.gyms.length > 1 ? ' · ' + esc(erpGymName(a.gym)) : '') + '</option>'; }).join('') + '</select>') + erpField('Plano', '<select class="inp" name="plano">' + S.planos.map(function (p) { return '<option value="' + p.id + '">' + esc(p.nome) + ' · ' + erpBRL(p.valor) + (S.gyms.length > 1 ? ' · ' + esc(erpGymName(p.gym)) : '') + '</option>'; }).join('') + '</select>') + '<div class="erp-grid2">' + erpField('Forma de pagamento', '<select class="inp" name="pag">' + Object.keys(ERP_PAG).map(function (k) { return '<option value="' + k + '">' + ERP_PAG[k] + '</option>'; }).join('') + '</select>') + erpField('Dia do vencimento', '<input class="inp" name="dia" inputmode="numeric" value="' + new Date().getDate() + '">') + '</div><p class="note">O aluno recebe o contrato para assinar pelo celular. Se o plano for de outra academia, o sistema avisa.</p>'; }
  erpModal('<form data-erpform="' + kind + '"><div class="mh"><h3>' + t + '</h3><button type="button" class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody">' + f + '<div class="erp-err" hidden></div></div><div class="erp-acts end"><button type="button" class="btn" data-ovx>Cancelar</button><button class="btn pri" type="submit">Salvar</button></div></form>');
}
function erpSubmit(form) {
  var kind = form.dataset.erpform, v = {}, err = form.querySelector('.erp-err');
  Array.prototype.forEach.call(form.elements, function (e) { if (e.name) v[e.name] = (e.value || '').trim(); });
  var fail = function (m) { err.textContent = m; err.hidden = false; };
  var now = Date.now(), S = erpScope();
  if (kind === 'aluno') { if (!v.nome) return fail('Preencha o nome.'); var d = erpGymData({ id: v.gym }); d.alunos.push({ id: erpNewId(v.gym, 'al'), nome: v.nome, tel: v.tel, email: v.email, nasc: Number(v.nasc) || '', origem: v.origem, desde: now, gravity: false, freq30: 0, ultimo: 0, obs: '' }); }
  if (kind === 'lead') { if (!v.nome) return fail('Preencha o nome.'); erpGymData({ id: v.gym }).leads.push({ id: erpNewId(v.gym, 'ld'), nome: v.nome, tel: v.tel, origem: v.origem, etapa: 'novo', resp: (me && (me.displayName || '').split(' ')[0]) || 'Equipe', criado: now, ultimo: now, obs: v.obs, motivo: '' }); }
  if (kind === 'aula') { var l = erpFind(S.leads, v.lead); if (!l || !v.quando) return fail('Escolha o interessado e o horário.'); erpGymData({ id: l.gym }).aulas.push({ id: erpNewId(l.gym, 'ae'), lead: l.id, quando: new Date(v.quando).getTime(), prof: v.prof, status: 'agendada' }); l.etapa = 'experimental'; l.ultimo = now; }
  if (kind === 'plano') { var val = Number(String(v.valor).replace(',', '.')); if (!v.nome || !(val > 0)) return fail('Preencha nome e valor.'); if (v.id) { var p = erpFind(S.planos, v.id); p.nome = v.nome; p.valor = val; p.meses = Number(v.meses) || 1; p.fidel = Number(v.fidel) || 0; p.horario = v.horario; } else erpGymData({ id: v.gym }).planos.push({ id: erpNewId(v.gym, 'pl'), nome: v.nome, valor: val, meses: Number(v.meses) || 1, fidel: Number(v.fidel) || 0, horario: v.horario, ativo: true }); }
  if (kind === 'contrato') {
    var a = erpFind(S.alunos, v.aluno), pl = erpFind(S.planos, v.plano); if (!a || !pl) return fail('Escolha aluno e plano.');
    if (a.gym !== pl.gym) return fail('Esse plano é de outra academia (' + erpGymName(pl.gym) + ').');
    var dd = erpGymData({ id: a.gym }); dd.contratos.forEach(function (c) { if (c.aluno === a.id && c.status !== 'cancelado') c.status = 'cancelado'; });
    var dia = Math.min(28, Math.max(1, Number(v.dia) || 1)), venc = new Date(); venc.setDate(dia); if (venc.getTime() < now) venc.setMonth(venc.getMonth() + 1);
    dd.contratos.push({ id: erpNewId(a.gym, 'ct'), aluno: a.id, plano: pl.id, valor: pl.valor, inicio: now, fim: now + pl.meses * 30 * 864e5, status: 'ativo', pag: v.pag, dia: dia, assinado: false, parcelas: [{ n: 1, venc: venc.getTime(), valor: Math.round((pl.valor / pl.meses) * 100) / 100, status: 'aberto', meio: v.pag, pagoEm: 0 }] });
  }
  erpSave(); closeOv(); render();
}

// ---------- eventos (um só ouvinte para tudo) ----------
function erpGoTo(p) { page = p; var gg = (typeof erpGroupOf === 'function') && erpGroupOf(p); if (gg) erpOpen = gg.k; ERP_UI.st = 'todos'; ERP_UI.q = ''; if (typeof openU !== 'undefined') openU = null; document.body.classList.remove('erp-menu-open'); render(); window.scrollTo(0, 0); }
document.addEventListener('click', function (e) {
  var t = e.target.closest('[data-erpgo],[data-erpnew],[data-erpaluno],[data-erptab],[data-erpst],[data-erpmv],[data-erpconv],[data-erpae],[data-erpct],[data-erppay],[data-erpctxgo]'); if (!t) return;
  var d = t.dataset, S = erpScope(), now = Date.now();
  if (d.erpgo) return erpGoTo(d.erpgo);
  if (d.erpnew) return erpForm(d.erpnew, { id: d.id, aluno: d.aluno });
  if (d.erpaluno) { ERP_UI.tab = 'dados'; return erpFicha(d.erpaluno); }
  if (d.erptab) { ERP_UI.tab = d.erptab; return erpFicha(d.aluno); }
  if (d.erpst) { ERP_UI.st = d.erpst; return render(); }
  if (d.erpctxgo) { erpCtxId = d.erpctxgo; try { localStorage.setItem('gp-erp-ctx', erpCtxId); } catch (x) { /* segue */ } return erpGoTo('inicio'); }
  if (d.erpmv) { var l = erpFind(S.leads, d.erpmv), i = ERP_ETAPAS.map(function (x) { return x[0]; }).indexOf(l.etapa) + Number(d.d); if (i >= 0 && i < ERP_ETAPAS.length) { l.etapa = ERP_ETAPAS[i][0]; l.ultimo = now; erpSave(); render(); } return; }
  if (d.erpconv) { var ld = erpFind(S.leads, d.erpconv); if (!ld) return; var g = erpGymData({ id: ld.gym }), id = erpNewId(ld.gym, 'al'); g.alunos.push({ id: id, nome: ld.nome, tel: ld.tel, email: '', nasc: '', origem: ld.origem, desde: now, gravity: false, freq30: 0, ultimo: 0, obs: ld.obs || '' }); ld.etapa = 'matriculado'; ld.ultimo = now; erpSave(); render(); return erpForm('contrato', { aluno: id }); }
  if (d.erpae) { var a = erpFind(S.aulas, d.id); a.status = d.erpae; var lx = erpFind(S.leads, a.lead); if (lx) { lx.ultimo = now; if (d.erpae === 'compareceu') lx.etapa = 'proposta'; } erpSave(); return render(); }
  if (d.erpct) { var c = erpFind(S.contratos, d.id); if (d.erpct === 'assinar') c.assinado = true; if (d.erpct === 'trancar') c.status = 'trancado'; if (d.erpct === 'reativar') c.status = 'ativo'; if (d.erpct === 'cancelar') { if (!confirm('Cancelar este contrato? A multa de fidelidade, se houver, é calculada no Financeiro.')) return; c.status = 'cancelado'; } erpSave(); var ov = document.getElementById('ov'); render(); if (ov) erpFicha(c.aluno); return; }
  if (d.erppay) { var cc = erpFind(S.contratos, d.erppay), p = cc.parcelas.filter(function (x) { return x.n === Number(d.n); })[0]; p.status = 'pago'; p.pagoEm = now; p.balcao = true; p.forma = 'Pix'; if (!cc.parcelas.some(function (x) { return x.status === 'atrasado'; }) && cc.status === 'atrasado') cc.status = 'ativo'; erpSave(); render(); if (d.stay) return erpToast('Pagamento registrado.'); return erpFicha(cc.aluno); }
});
document.addEventListener('submit', function (e) { var f = e.target.closest('[data-erpform]'); if (!f) return; e.preventDefault(); erpSubmit(f); });
document.addEventListener('input', function (e) {
  if (e.target.matches('[data-erpq]')) { ERP_UI.q = e.target.value; var pos = e.target.selectionStart; render(); var n = document.querySelector('[data-erpq]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }
  if (e.target.matches('[data-erpobs]')) { var a = erpFind(erpScope().alunos, e.target.dataset.erpobs); if (a) { a.obs = e.target.value; erpSave(); } }
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.querySelector('.erp-modal') && typeof closeOv === 'function') closeOv(); });
// arrastar no funil
document.addEventListener('dragstart', function (e) { var c = e.target.closest && e.target.closest('[data-erpdrag]'); if (c) { e.dataTransfer.setData('text/plain', c.dataset.erpdrag); c.classList.add('drag'); } });
document.addEventListener('dragover', function (e) { var col = e.target.closest && e.target.closest('[data-erpdrop]'); if (col) { e.preventDefault(); col.classList.add('over'); } });
document.addEventListener('dragleave', function (e) { var col = e.target.closest && e.target.closest('[data-erpdrop]'); if (col) col.classList.remove('over'); });
document.addEventListener('drop', function (e) { var col = e.target.closest && e.target.closest('[data-erpdrop]'); if (!col) return; e.preventDefault(); var l = erpFind(erpScope().leads, e.dataTransfer.getData('text/plain')); if (l) { l.etapa = col.dataset.erpdrop; l.ultimo = Date.now(); erpSave(); render(); } });

// =====================================================================
// Entrega 2 (17/12): Financeiro e Recepção — dados de exemplo
// =====================================================================
Object.assign(ERP_PAGES, {
  receber: function () { return erpReceber(); },
  inad: function () { return erpInad(); },
  caixa: function () { return erpCaixa(); },
  pagar: function () { return erpPagar(); },
  dre: function () { return erpDRE(); },
  checkin: function () { return erpCheckin(); },
  lotacao: function () { return erpLotacao(); },
  bloqueios: function () { return erpBloqueios(); },
});
var ERP_CENTROS = [['pessoal', 'Pessoal'], ['ocupacao', 'Aluguel e condomínio'], ['utilidades', 'Energia, água e internet'], ['marketing', 'Marketing'], ['manutencao', 'Manutenção e equipamentos'], ['sistemas', 'Sistemas (Sinapse)'], ['outros', 'Outros']];
// completa academias criadas antes da entrega 2 (o navegador já tinha dados guardados)
function erpEnsure2(g, d) {
  if (d.v2 === 3) return d;
  var r = erpRng('erp2-' + g.id), DAY = 864e5, now = Date.now(), big = (g.id === 'g2' ? 1.25 : 1) * 0.095; // amostra pequena de alunos: despesas na mesma escala
  var base = [['Aluguel', 'ocupacao', 14000, 5], ['Condomínio e IPTU', 'ocupacao', 1800, 10], ['Energia elétrica', 'utilidades', 4200, 12], ['Água', 'utilidades', 650, 15], ['Internet', 'utilidades', 290, 8], ['Folha de pagamento', 'pessoal', 23000, 5], ['Comissões de professores', 'pessoal', 3200, 10], ['Anúncios no Instagram', 'marketing', 1500, 20], ['Manutenção de esteiras', 'manutencao', 900, 18], ['Sistema Sinapse', 'sistemas', 690, 10], ['Material de limpeza', 'outros', 480, 22]];
  d.contas = [];
  for (var k = 2; k >= -1; k--) base.forEach(function (b, i) {
    var dv = new Date(); dv.setDate(1); dv.setMonth(dv.getMonth() - k); dv.setDate(b[3]); dv.setHours(9, 0, 0, 0);
    var v = Math.round(b[2] * big * (0.92 + r() * 0.16) * 100) / 100, venc = dv.getTime();
    d.contas.push({ id: g.id + '-cp' + k + '-' + i, desc: b[0], centro: b[1], valor: v, venc: venc, pago: venc < now - 2 * DAY || (venc < now && r() > 0.4), pagoEm: venc });
  });
  d.mov = []; var hoje = new Date(); hoje.setHours(6, 30, 0, 0);
  var VENDAS = [['Garrafa de água', 5], ['Mensalidade no balcão', 119.9], ['Whey dose', 12], ['Diária avulsa', 35], ['Toalha', 15], ['Barra de proteína', 9], ['Isotônico', 8], ['Camiseta da academia', 59.9]], tm = hoje.getTime() + Math.floor(r() * 40) * 6e4;
  for (var j = 0; j < 7; j++) { tm += (35 + Math.floor(r() * 70)) * 6e4; if (tm > now) break; var sai = j === 4, vv = VENDAS[Math.floor(r() * VENDAS.length)]; d.mov.push({ id: g.id + '-mv' + j, t: tm, tipo: sai ? 'saida' : 'entrada', desc: sai ? (g.id === 'g2' ? 'Troca de lâmpadas' : 'Compra de material de limpeza') : vv[0], valor: sai ? Math.round((40 + r() * 60) * 100) / 100 : vv[1], forma: ['Dinheiro', 'Pix', 'Cartão de débito', 'Pix'][Math.floor(r() * 4)] }); }
  d.caixa = { aberto: true, abertura: hoje.getTime(), troco: 200 };
  d.agreg = { wellhub: Math.round(110 + r() * 40), totalpass: Math.round(70 + r() * 30), valorVisita: 9.9 };
  d.checkins = []; var al = d.alunos;
  for (var c = 0; c < 18; c++) { var a = al[Math.floor(r() * al.length)]; d.checkins.push({ id: g.id + '-ck' + c, aluno: a.id, t: now - c * (8 + Math.floor(r() * 18)) * 6e4, por: ['Facial', 'QR code', 'Cartão', 'Recepção'][Math.floor(r() * 4)] }); }
  d.regras = { diasAtraso: 5, horarioPlano: true, exame: false, liberados: {} };
  d.cap = g.id === 'g2' ? 180 : 140;
  d.v2 = 3; erpSave(); return d;
}
function erpGD(g) { return erpEnsure2(g, erpGymData(g)); }
function erpScope2() { var S = erpScope(); S.contas = []; S.mov = []; S.checkins = []; S.gyms.forEach(function (g) { var d = erpGD(g); d.contas.forEach(function (x) { x.gym = g.id; S.contas.push(x); }); d.mov.forEach(function (x) { x.gym = g.id; S.mov.push(x); }); d.checkins.forEach(function (x) { x.gym = g.id; S.checkins.push(x); }); }); return S; }
function erpParcelas(S) { var L = []; S.contratos.forEach(function (c) { if (c.status === 'cancelado') return; c.parcelas.forEach(function (p) { L.push({ c: c, p: p, a: erpFind(S.alunos, c.aluno) }); }); }); return L; }
function erpBloqueado(S, a) {
  var d = erpGD({ id: a.gym }), R = d.regras, c = erpContratoDe(S, a.id);
  if (R.liberados[a.id] === new Date().toDateString()) return '';
  if (!c || c.status === 'cancelado') return 'Sem plano ativo';
  if (c.status === 'trancado') return 'Contrato trancado';
  var atr = c.parcelas.filter(function (p) { return p.status === 'atrasado'; }).map(function (p) { return -erpDias(p.venc); });
  if (atr.length && Math.max.apply(null, atr) >= R.diasAtraso) return 'Atrasado há ' + Math.max.apply(null, atr) + ' dias';
  return '';
}

// ---------- A receber ----------
function erpReceber() {
  var S = erpScope2(), now = Date.now(), f = ERP_UI.st === 'todos' ? 'abertas' : ERP_UI.st;
  var L = erpParcelas(S).filter(function (x) { return x.p.status !== 'pago'; });
  var F = { abertas: function () { return true; }, vencidas: function (x) { return x.p.status === 'atrasado'; }, hoje: function (x) { return new Date(x.p.venc).toDateString() === new Date().toDateString(); }, sete: function (x) { return x.p.venc >= now && x.p.venc < now + 7 * 864e5; }, trinta: function (x) { return x.p.venc >= now && x.p.venc < now + 30 * 864e5; } };
  var V = L.filter(F[f] || F.abertas).sort(function (a, b) { return a.p.venc - b.p.venc; });
  var soma = function (A) { return A.reduce(function (s, x) { return s + x.p.valor; }, 0); };
  return '<div class="bento">' + erpHead('Financeiro', 'A receber', 'Todas as mensalidades em aberto, da mais antiga para a mais nova.', '<button class="btn" data-erpgo="recorrencia">Cobrança recorrente</button>') +
    erpKpi('Em aberto', erpBRL(soma(L)), L.length + ' cobranças') + erpKpi('Vencidas', erpBRL(soma(L.filter(F.vencidas))), L.filter(F.vencidas).length + ' cobranças', 'bad') + erpKpi('Próximos 7 dias', erpBRL(soma(L.filter(F.sete))), L.filter(F.sete).length + ' cobranças') + erpKpi('Próximos 30 dias', erpBRL(soma(L.filter(F.trinta))), 'previsão de entrada', 'ok') +
    '<div class="tile s12"><div class="erp-tools"><div class="erp-chips">' + [['abertas', 'Todas'], ['vencidas', 'Vencidas'], ['hoje', 'Vencem hoje'], ['sete', '7 dias'], ['trinta', '30 dias']].map(function (c) { return '<button class="' + (f === c[0] ? 'on' : '') + '" data-erpst="' + c[0] + '">' + c[1] + ' <b>' + L.filter(F[c[0]]).length + '</b></button>'; }).join('') + '</div></div>' +
    '<div class="erp-scroll"><table class="erp-tbl"><thead><tr><th>Vencimento</th><th>Aluno</th><th>Valor</th><th>Meio</th><th>Situação</th><th></th></tr></thead><tbody>' +
    (V.map(function (x) { var dd = erpDias(x.p.venc); return '<tr><td><b>' + erpData(x.p.venc) + '</b><small>' + (dd < 0 ? 'há ' + -dd + ' dias' : dd === 0 ? 'hoje' : 'em ' + dd + ' dias') + '</small></td><td class="click" data-erpaluno="' + x.c.aluno + '"><b>' + esc(x.a ? x.a.nome : '') + '</b>' + (S.gyms.length > 1 ? '<small>' + esc(erpGymName(x.c.gym)) + '</small>' : '') + '</td><td>' + erpBRL(x.p.valor) + '</td><td>' + esc(ERP_PAG[x.p.meio]) + '</td><td>' + erpSt(x.p.status) + (x.p.lembrete ? '<small>lembrete enviado ' + erpData(x.p.lembrete) + '</small>' : '') + '</td><td class="erp-acts"><button class="btn sm" data-erppay="' + x.c.id + '" data-n="' + x.p.n + '" data-stay="1">Registrar pagamento</button><button class="btn sm" data-erplemb="' + x.c.id + '" data-n="' + x.p.n + '">' + (x.p.lembrete ? 'Lembrar de novo' : 'Enviar lembrete') + '</button></td></tr>'; }).join('') || '<tr><td colspan="6" class="erp-empty">Nada em aberto neste filtro.</td></tr>') + '</tbody></table></div></div></div>';
}

// ---------- Inadimplência ----------
function erpInad() {
  var S = erpScope2(), por = {};
  erpParcelas(S).filter(function (x) { return x.p.status === 'atrasado'; }).forEach(function (x) { var k = x.c.id; if (!por[k]) por[k] = { c: x.c, a: x.a, ps: [] }; por[k].ps.push(x.p); });
  var L = Object.keys(por).map(function (k) { var o = por[k]; o.total = o.ps.reduce(function (s, p) { return s + p.valor; }, 0); o.dias = Math.max.apply(null, o.ps.map(function (p) { return -erpDias(p.venc); })); return o; }).sort(function (a, b) { return b.dias - a.dias; });
  var total = L.reduce(function (s, o) { return s + o.total; }, 0);
  var faixa = function (a, b) { return L.filter(function (o) { return o.dias >= a && o.dias <= b; }); };
  var etapa = function (o) { var R = erpGD({ id: o.c.gym }).regras; return o.c.acordo ? 'Acordo em ' + erpData(o.c.acordo) : o.dias >= R.diasAtraso ? 'Acesso bloqueado (D+' + R.diasAtraso + ')' : o.dias >= 3 ? 'Cobrança pelo WhatsApp (D+3)' : 'Lembrete automático (D+1)'; };
  return '<div class="bento">' + erpHead('Financeiro', 'Inadimplência', 'Quem está com pagamento atrasado, há quanto tempo e em que ponto da régua de cobrança.', '') +
    erpKpi('Total em atraso', erpBRL(total), L.length + ' alunos', 'bad') + erpKpi('Até 7 dias', String(faixa(0, 7).length), erpBRL(faixa(0, 7).reduce(function (s, o) { return s + o.total; }, 0))) + erpKpi('8 a 30 dias', String(faixa(8, 30).length), erpBRL(faixa(8, 30).reduce(function (s, o) { return s + o.total; }, 0))) + erpKpi('Mais de 30 dias', String(faixa(31, 9999).length), erpBRL(faixa(31, 9999).reduce(function (s, o) { return s + o.total; }, 0)), 'bad') +
    '<div class="tile s12"><div class="erp-th"><h3>Régua de cobrança</h3><span class="note" style="margin:0">automática no modelo conectado</span></div><div class="erp-regua"><div><b>D−3</b><small>Aviso de vencimento no app e WhatsApp</small></div><div><b>D+1</b><small>Lembrete com link de pagamento (Pix ou cartão)</small></div><div><b>D+3</b><small>Mensagem da recepção pelo WhatsApp</small></div><div><b>D+' + (S.gyms[0] ? erpGD(S.gyms[0]).regras.diasAtraso : 5) + '</b><small>Catraca bloqueia até regularizar</small></div><div><b>D+30</b><small>Proposta de acordo ou cancelamento</small></div></div></div>' +
    '<div class="tile s12"><div class="erp-scroll"><table class="erp-tbl"><thead><tr><th>Aluno</th><th>Parcelas</th><th>Valor</th><th>Atraso</th><th>Etapa da régua</th><th></th></tr></thead><tbody>' +
    (L.map(function (o) { return '<tr><td class="click" data-erpaluno="' + o.c.aluno + '"><b>' + esc(o.a ? o.a.nome : '') + '</b><small>' + esc(o.a ? o.a.tel : '') + (S.gyms.length > 1 ? ' · ' + esc(erpGymName(o.c.gym)) : '') + '</small></td><td>' + o.ps.length + '</td><td>' + erpBRL(o.total) + '</td><td><span class="erp-st ' + (o.dias > 30 ? 'bad' : o.dias > 7 ? 'warn' : 'mut') + '">' + o.dias + ' dias</span></td><td>' + etapa(o) + '</td><td class="erp-acts"><button class="btn sm" data-erplemb="' + o.c.id + '" data-n="' + o.ps[0].n + '">Cobrar agora</button><button class="btn sm" data-erpacordo="' + o.c.id + '">' + (o.c.acordo ? 'Desfazer acordo' : 'Registrar acordo') + '</button><button class="btn sm" data-erppayall="' + o.c.id + '">Quitar tudo</button></td></tr>'; }).join('') || '<tr><td colspan="6" class="erp-empty">Ninguém em atraso.</td></tr>') + '</tbody></table></div></div></div>';
}

// ---------- Caixa ----------
function erpCaixa() {
  var S = erpScope2(), hoje = new Date().toDateString();
  var pagHoje = []; erpParcelas(S).forEach(function (x) { if (x.p.status === 'pago' && new Date(x.p.pagoEm).toDateString() === hoje && x.p.balcao) pagHoje.push({ id: 'p' + x.c.id + x.p.n, t: x.p.pagoEm, tipo: 'entrada', desc: 'Mensalidade · ' + (x.a ? x.a.nome : ''), valor: x.p.valor, forma: x.p.forma || 'Balcão', gym: x.c.gym }); });
  var M = S.mov.filter(function (m) { return new Date(m.t).toDateString() === hoje; }).concat(pagHoje).sort(function (a, b) { return b.t - a.t; });
  var ent = M.filter(function (m) { return m.tipo === 'entrada'; }).reduce(function (s, m) { return s + m.valor; }, 0), sai = M.filter(function (m) { return m.tipo === 'saida'; }).reduce(function (s, m) { return s + m.valor; }, 0);
  var troco = S.gyms.reduce(function (s, g) { return s + erpGD(g).caixa.troco; }, 0), aberto = S.gyms.every(function (g) { return erpGD(g).caixa.aberto; });
  var porForma = {}; M.filter(function (m) { return m.tipo === 'entrada'; }).forEach(function (m) { porForma[m.forma] = (porForma[m.forma] || 0) + m.valor; });
  return '<div class="bento">' + erpHead('Financeiro', 'Caixa e PDV', 'Movimento do balcão hoje: vendas, mensalidades pagas na recepção e saídas.', '<button class="btn pri" data-erpnew="mov">Novo lançamento</button>' + (erpCtx() ? '<button class="btn" data-erpcaixa="' + erpCtx().id + '">' + (aberto ? 'Fechar caixa' : 'Abrir caixa') + '</button>' : '')) +
    erpKpi('Situação', aberto ? 'Aberto' : 'Fechado', aberto ? 'desde ' + erpHora(S.gyms.map(function (g) { return erpGD(g).caixa.abertura; }).sort()[0]) : 'abra para registrar vendas', aberto ? 'ok' : 'bad') + erpKpi('Entradas hoje', erpBRL(ent), M.filter(function (m) { return m.tipo === 'entrada'; }).length + ' lançamentos', 'ok') + erpKpi('Saídas hoje', erpBRL(sai), M.filter(function (m) { return m.tipo === 'saida'; }).length + ' lançamentos') + erpKpi('Saldo esperado', erpBRL(troco + ent - sai), 'com troco de ' + erpBRL(troco)) +
    '<div class="tile s8"><div class="erp-th"><h3>Lançamentos de hoje</h3></div><table class="erp-tbl"><thead><tr><th>Hora</th><th>Descrição</th>' + (S.gyms.length > 1 ? '<th>Academia</th>' : '') + '<th>Forma</th><th>Valor</th></tr></thead><tbody>' + (M.map(function (m) { return '<tr><td>' + erpHora(m.t) + '</td><td>' + esc(m.desc || '—') + '</td>' + (S.gyms.length > 1 ? '<td>' + esc(erpGymName(m.gym)) + '</td>' : '') + '<td>' + esc(m.forma) + '</td><td class="' + (m.tipo === 'saida' ? 'neg' : 'pos') + '">' + (m.tipo === 'saida' ? '− ' : '+ ') + erpBRL(m.valor) + '</td></tr>'; }).join('') || '<tr><td colspan="5" class="erp-empty">Sem lançamentos hoje.</td></tr>') + '</tbody></table></div>' +
    '<div class="tile s4"><div class="erp-th"><h3>Por forma de pagamento</h3></div>' + (Object.keys(porForma).map(function (k) { return '<div class="erp-bar"><span>' + esc(k) + '</span><i style="--w:' + Math.round((porForma[k] / Math.max(1, ent)) * 100) + '%"></i><b>' + Math.round((porForma[k] / Math.max(1, ent)) * 100) + '%</b></div>'; }).join('') || '<p class="note">Sem entradas.</p>') + (erpCtx() ? '' : '<p class="note">Escolha uma academia no menu para abrir ou fechar o caixa dela.</p>') + '</div></div>';
}

// ---------- Contas a pagar ----------
function erpPagar() {
  var S = erpScope2(), now = Date.now(), f = ERP_UI.st === 'todos' ? 'abertas' : ERP_UI.st;
  var F = { abertas: function (c) { return !c.pago; }, vencidas: function (c) { return !c.pago && c.venc < now; }, mes: function (c) { return new Date(c.venc).getMonth() === new Date().getMonth(); }, pagas: function (c) { return c.pago; } };
  var L = S.contas.filter(F[f] || F.abertas).sort(function (a, b) { return a.venc - b.venc; }), soma = function (A) { return A.reduce(function (s, c) { return s + c.valor; }, 0); };
  return '<div class="bento">' + erpHead('Financeiro', 'Contas a pagar', 'Despesas da academia por vencimento e centro de custo.', '<button class="btn pri" data-erpnew="conta">Nova conta</button>') +
    erpKpi('A pagar', erpBRL(soma(S.contas.filter(F.abertas))), S.contas.filter(F.abertas).length + ' contas') + erpKpi('Vencidas', erpBRL(soma(S.contas.filter(F.vencidas))), S.contas.filter(F.vencidas).length + ' contas', S.contas.filter(F.vencidas).length ? 'bad' : 'ok') + erpKpi('Próximos 7 dias', erpBRL(soma(S.contas.filter(function (c) { return !c.pago && c.venc >= now && c.venc < now + 7 * 864e5; }))), 'programe o pagamento') + erpKpi('Pago no mês', erpBRL(soma(S.contas.filter(function (c) { return c.pago && F.mes(c); }))), 'saídas confirmadas') +
    '<div class="tile s12"><div class="erp-tools"><div class="erp-chips">' + [['abertas', 'Em aberto'], ['vencidas', 'Vencidas'], ['mes', 'Este mês'], ['pagas', 'Pagas']].map(function (c) { return '<button class="' + (f === c[0] ? 'on' : '') + '" data-erpst="' + c[0] + '">' + c[1] + ' <b>' + S.contas.filter(F[c[0]]).length + '</b></button>'; }).join('') + '</div></div>' +
    '<div class="erp-scroll"><table class="erp-tbl"><thead><tr><th>Vencimento</th><th>Descrição</th><th>Centro de custo</th>' + (S.gyms.length > 1 ? '<th>Academia</th>' : '') + '<th>Valor</th><th>Situação</th><th></th></tr></thead><tbody>' +
    (L.map(function (c) { var st = c.pago ? 'pago' : c.venc < now ? 'atrasado' : 'aberto'; return '<tr><td>' + erpData(c.venc) + '</td><td><b>' + esc(c.desc) + '</b></td><td>' + esc((ERP_CENTROS.filter(function (x) { return x[0] === c.centro; })[0] || ['', ''])[1]) + '</td>' + (S.gyms.length > 1 ? '<td>' + esc(erpGymName(c.gym)) + '</td>' : '') + '<td>' + erpBRL(c.valor) + '</td><td>' + erpSt(st).replace('Atrasado', 'Vencida') + '</td><td>' + (c.pago ? '<small>pago em ' + erpData(c.pagoEm) + '</small>' : '<button class="btn sm" data-erpcpay="' + c.id + '">Marcar como paga</button>') + '</td></tr>'; }).join('') || '<tr><td colspan="7" class="erp-empty">Nada neste filtro.</td></tr>') + '</tbody></table></div></div></div>';
}

// ---------- DRE ----------
function erpDREmes(gs, off) {
  var ref = new Date(); ref.setDate(1); ref.setMonth(ref.getMonth() - off); var m = ref.getMonth(), y = ref.getFullYear(), inM = function (t) { var d = new Date(t); return d.getMonth() === m && d.getFullYear() === y; };
  var o = { label: ref.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('.', ''), mens: 0, balcao: 0, agreg: 0, desp: {} };
  gs.forEach(function (g) {
    var d = erpGD(g);
    d.contratos.forEach(function (c) { c.parcelas.forEach(function (p) { if (p.status === 'pago' && inM(p.pagoEm)) o.mens += p.valor; }); });
    d.mov.forEach(function (mv) { if (mv.tipo === 'entrada' && inM(mv.t)) o.balcao += mv.valor; });
    if (off > 0) o.balcao += 1400 * (g.id === 'g2' ? 1.2 : 1);
    o.agreg += (d.agreg.wellhub + d.agreg.totalpass) * d.agreg.valorVisita * (off === 0 ? new Date().getDate() / 30 : 1);
    d.contas.forEach(function (c) { if (inM(c.venc)) o.desp[c.centro] = (o.desp[c.centro] || 0) + c.valor; });
    d.mov.forEach(function (mv) { if (mv.tipo === 'saida' && inM(mv.t)) o.desp.outros = (o.desp.outros || 0) + mv.valor; });
  });
  o.rec = o.mens + o.balcao + o.agreg; o.dsp = Object.keys(o.desp).reduce(function (s, k) { return s + o.desp[k]; }, 0); o.res = o.rec - o.dsp; o.mg = o.rec ? (o.res / o.rec) * 100 : 0;
  return o;
}
function erpDRE() {
  var S = erpScope2(), M = [2, 1, 0].map(function (k) { return erpDREmes(S.gyms, k); });
  var row = function (lab, f, cls) { return '<tr class="' + (cls || '') + '"><td>' + lab + '</td>' + M.map(function (o) { var v = f(o); return '<td>' + (typeof v === 'string' ? v : erpBRL(v)) + '</td>'; }).join('') + '</tr>'; };
  var ger = S.gyms.length > 1 ? '<div class="tile s12"><div class="erp-th"><h3>Resultado por academia</h3><span class="note" style="margin:0">mês passado</span></div><table class="erp-tbl"><thead><tr><th>Academia</th><th>Receita</th><th>Despesas</th><th>Resultado</th><th>Margem</th></tr></thead><tbody>' + S.gyms.map(function (g) { var o = erpDREmes([g], 1); return '<tr><td><b>' + esc(g.nome) + '</b></td><td>' + erpBRL(o.rec) + '</td><td>' + erpBRL(o.dsp) + '</td><td class="' + (o.res < 0 ? 'neg' : 'pos') + '">' + erpBRL(o.res) + '</td><td>' + o.mg.toFixed(1).replace('.', ',') + '%</td></tr>'; }).join('') + '</tbody></table></div>' : '';
  return '<div class="bento">' + erpHead('Financeiro', 'DRE', 'Resultado do mês: o que entrou menos o que saiu, por centro de custo. O mês atual é parcial.', '') +
    erpKpi('Receita (mês passado)', erpBRL(M[1].rec), 'mensalidades, balcão e agregadores') + erpKpi('Despesas (mês passado)', erpBRL(M[1].dsp), 'todas as contas do mês') + erpKpi('Resultado', erpBRL(M[1].res), M[1].res >= 0 ? 'lucro' : 'prejuízo', M[1].res >= 0 ? 'ok' : 'bad') + erpKpi('Margem', M[1].mg.toFixed(1).replace('.', ',') + '%', 'resultado ÷ receita', M[1].mg >= 10 ? 'ok' : 'bad') +
    '<div class="tile s12"><div class="erp-scroll"><table class="erp-tbl erp-dre"><thead><tr><th></th>' + M.map(function (o, i) { return '<th>' + o.label + (i === 2 ? ' (parcial)' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
    row('<b>Receitas</b>', function (o) { return o.rec; }, 'grp') + row('Mensalidades', function (o) { return o.mens; }) + row('Balcão e loja', function (o) { return o.balcao; }) + row('Wellhub e TotalPass', function (o) { return o.agreg; }) +
    row('<b>Despesas</b>', function (o) { return o.dsp; }, 'grp') + ERP_CENTROS.map(function (c) { return row(c[1], function (o) { return o.desp[c[0]] || 0; }); }).join('') +
    row('<b>Resultado</b>', function (o) { return o.res; }, 'grp tot') + row('Margem', function (o) { return o.mg.toFixed(1).replace('.', ',') + '%'; }) + '</tbody></table></div></div>' + ger + '</div>';
}

// ---------- Recepção ----------
function erpCheckin() {
  var S = erpScope2(), q = ERP_UI.q.toLowerCase(), hoje = new Date().toDateString();
  var res = q.length >= 2 ? S.alunos.filter(function (a) { return a.nome.toLowerCase().indexOf(q) >= 0; }).slice(0, 6) : [];
  var H = S.checkins.filter(function (c) { return new Date(c.t).toDateString() === hoje; }).sort(function (a, b) { return b.t - a.t; });
  return '<div class="bento">' + erpHead('Recepção e acesso', 'Check-in', 'Busque o aluno e registre a entrada. A situação dele aparece antes de liberar.', '<button class="btn" data-erpgo="catraca">Entradas da catraca</button>') +
    '<div class="tile s6"><div class="erp-th"><h3>Registrar entrada</h3></div><input class="inp" data-erpq placeholder="Digite o nome do aluno" value="' + esc(ERP_UI.q) + '" autocomplete="off">' +
    '<div class="erp-res">' + (res.map(function (a) { var b = erpBloqueado(S, a); return '<div class="erp-res-i"><div><b>' + esc(a.nome) + '</b><small>' + (S.gyms.length > 1 ? esc(erpGymName(a.gym)) + ' · ' : '') + erpSt(erpAlunoStatus(S, a)) + (b ? ' <span class="erp-st bad">' + esc(b) + '</span>' : '') + '</small></div>' + (b ? '<button class="btn sm" data-erplib="' + a.id + '">Liberar hoje</button>' : '<button class="btn sm pri" data-erpck="' + a.id + '">Registrar entrada</button>') + '</div>'; }).join('') || (q.length >= 2 ? '<p class="note">Nenhum aluno com esse nome.</p>' : '<p class="note">Digite pelo menos 2 letras.</p>')) + '</div></div>' +
    '<div class="tile s6"><div class="erp-th"><h3>Entradas de hoje</h3><span class="note" style="margin:0">' + H.length + ' registradas</span></div><table class="erp-tbl"><tbody>' + H.slice(0, 12).map(function (c) { var a = erpFind(S.alunos, c.aluno); return '<tr><td>' + erpHora(c.t) + '</td><td class="click" data-erpaluno="' + c.aluno + '"><b>' + esc(a ? a.nome : '') + '</b></td><td>' + esc(c.por) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
}
function erpLotacao() {
  var S = erpScope2(), cap = S.gyms.reduce(function (s, g) { return s + erpGD(g).cap; }, 0), hr = new Date().getHours();
  var curva = [0, 0, 0, 0, 0, 0, 0.35, 0.55, 0.45, 0.3, 0.22, 0.2, 0.3, 0.25, 0.18, 0.2, 0.35, 0.6, 0.85, 0.95, 0.75, 0.45, 0.15, 0];
  var dentro = Math.round(cap * curva[hr] * 0.9);
  return '<div class="bento">' + erpHead('Recepção e acesso', 'Lotação', 'Quantas pessoas estão dentro agora e o movimento de cada hora.', '') +
    erpKpi('Dentro agora', String(dentro), Math.round((dentro / cap) * 100) + '% da capacidade', dentro / cap > 0.85 ? 'bad' : 'ok') + erpKpi('Capacidade', String(cap), 'pessoas ao mesmo tempo') + erpKpi('Pico de hoje', '19h', Math.round(cap * 0.95 * 0.9) + ' pessoas previstas') + erpKpi('Entradas hoje', String(S.checkHoje), 'todas as portas') +
    '<div class="tile s12"><div class="erp-th"><h3>Movimento por hora</h3><span class="note" style="margin:0">média das últimas 4 semanas · barra destacada = agora</span></div><div class="erp-hours">' + curva.map(function (v, h) { return h < 5 ? '' : '<div class="' + (h === hr ? 'now' : '') + '" title="' + h + 'h: ' + Math.round(cap * v * 0.9) + ' pessoas"><i style="height:' + Math.round(v * 100) + '%"></i><small>' + h + 'h</small></div>'; }).join('') + '</div></div></div>';
}
function erpBloqueios() {
  var S = erpScope2(), ctx = erpCtx(), R = erpGD(ctx || S.gyms[0]).regras;
  var B = S.alunos.map(function (a) { return { a: a, m: erpBloqueado(S, a) }; }).filter(function (x) { return x.m; });
  return '<div class="bento">' + erpHead('Recepção e acesso', 'Bloqueios de acesso', 'Regras que a catraca usa para liberar ou bloquear, e quem está bloqueado agora.', '') +
    '<div class="tile s4"><div class="erp-th"><h3>Regras' + (ctx ? ' · ' + esc(ctx.nome) : '') + '</h3></div>' + (ctx ? '' : '<p class="note">Mostrando as regras da ' + esc(S.gyms[0].nome) + '. Escolha uma academia no menu para mudar as dela.</p>') +
      '<label class="erp-f"><span>Bloquear com atraso a partir de</span><select class="inp" data-erpregra="diasAtraso"' + (ctx ? '' : ' disabled') + '>' + [1, 3, 5, 7, 10, 15].map(function (n) { return '<option value="' + n + '"' + (R.diasAtraso === n ? ' selected' : '') + '>' + n + ' dias</option>'; }).join('') + '</select></label>' +
      '<label class="erp-sw"><input type="checkbox" data-erpregra="horarioPlano"' + (R.horarioPlano ? ' checked' : '') + (ctx ? '' : ' disabled') + '><span>Respeitar o horário do plano</span></label>' +
      '<label class="erp-sw"><input type="checkbox" data-erpregra="exame"' + (R.exame ? ' checked' : '') + (ctx ? '' : ' disabled') + '><span>Exigir atestado em dia</span></label></div>' +
    '<div class="tile s8"><div class="erp-th"><h3>Bloqueados agora</h3><span class="note" style="margin:0">' + B.length + '</span></div><table class="erp-tbl"><thead><tr><th>Aluno</th><th>Motivo</th><th></th></tr></thead><tbody>' + (B.map(function (x) { return '<tr><td class="click" data-erpaluno="' + x.a.id + '"><b>' + esc(x.a.nome) + '</b>' + (S.gyms.length > 1 ? '<small>' + esc(erpGymName(x.a.gym)) + '</small>' : '') + '</td><td><span class="erp-st bad">' + esc(x.m) + '</span></td><td><button class="btn sm" data-erplib="' + x.a.id + '">Liberar hoje</button></td></tr>'; }).join('') || '<tr><td colspan="3" class="erp-empty">Ninguém bloqueado.</td></tr>') + '</tbody></table></div></div>';
}

// ---------- formulários e ações da entrega 2 ----------
var erpForm1 = erpForm;
erpForm = function (kind, extra) {
  if (kind === 'mov') return erpModal('<form data-erpform="mov"><div class="mh"><h3>Novo lançamento no caixa</h3><button type="button" class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody">' + erpGymSelect() + '<div class="erp-grid2">' + erpField('Tipo', '<select class="inp" name="tipo"><option value="entrada">Entrada (venda)</option><option value="saida">Saída</option></select>') + erpField('Forma', '<select class="inp" name="forma"><option>Dinheiro</option><option>Pix</option><option>Cartão de débito</option><option>Cartão de crédito</option></select>') + '</div>' + erpField('Descrição', '<input class="inp" name="desc" required placeholder="Ex.: garrafa de água">') + erpField('Valor (R$)', '<input class="inp" name="valor" inputmode="decimal" required>') + '<div class="erp-err" hidden></div></div><div class="erp-acts end"><button type="button" class="btn" data-ovx>Cancelar</button><button class="btn pri" type="submit">Lançar</button></div></form>');
  if (kind === 'conta') return erpModal('<form data-erpform="conta"><div class="mh"><h3>Nova conta a pagar</h3><button type="button" class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody">' + erpGymSelect() + erpField('Descrição', '<input class="inp" name="desc" required>') + '<div class="erp-grid2">' + erpField('Valor (R$)', '<input class="inp" name="valor" inputmode="decimal" required>') + erpField('Vencimento', '<input class="inp" name="venc" type="date" required>') + '</div>' + erpField('Centro de custo', '<select class="inp" name="centro">' + ERP_CENTROS.map(function (c) { return '<option value="' + c[0] + '">' + c[1] + '</option>'; }).join('') + '</select>') + '<div class="erp-err" hidden></div></div><div class="erp-acts end"><button type="button" class="btn" data-ovx>Cancelar</button><button class="btn pri" type="submit">Salvar</button></div></form>');
  return erpForm1(kind, extra);
};
var erpSubmit1 = erpSubmit;
erpSubmit = function (form) {
  var kind = form.dataset.erpform; if (kind !== 'mov' && kind !== 'conta') return erpSubmit1(form);
  var v = {}, err = form.querySelector('.erp-err'); Array.prototype.forEach.call(form.elements, function (e) { if (e.name) v[e.name] = (e.value || '').trim(); });
  var val = Number(String(v.valor).replace(',', '.')); if (!v.desc || !(val > 0)) { err.textContent = 'Preencha descrição e valor.'; err.hidden = false; return; }
  var d = erpGD({ id: v.gym });
  if (kind === 'mov') { if (!d.caixa.aberto) { err.textContent = 'O caixa desta academia está fechado.'; err.hidden = false; return; } d.mov.push({ id: erpNewId(v.gym, 'mv'), t: Date.now(), tipo: v.tipo, desc: v.desc, valor: val, forma: v.forma }); }
  else { if (!v.venc) { err.textContent = 'Informe o vencimento.'; err.hidden = false; return; } d.contas.push({ id: erpNewId(v.gym, 'cp'), desc: v.desc, centro: v.centro, valor: val, venc: new Date(v.venc + 'T09:00').getTime(), pago: false, pagoEm: 0 }); }
  erpSave(); closeOv(); render();
};
document.addEventListener('click', function (e) {
  var t = e.target.closest('[data-erplemb],[data-erpacordo],[data-erppayall],[data-erpcaixa],[data-erpcpay],[data-erpck],[data-erplib]'); if (!t) return;
  var d = t.dataset, S = erpScope2(), now = Date.now();
  if (d.erplemb) { var c = erpFind(S.contratos, d.erplemb), p = c.parcelas.filter(function (x) { return x.n === Number(d.n); })[0]; p.lembrete = now; erpSave(); erpToast('Lembrete enviado (modelo de exemplo: WhatsApp e app).'); return render(); }
  if (d.erpacordo) { var c2 = erpFind(S.contratos, d.erpacordo); c2.acordo = c2.acordo ? 0 : now; erpSave(); return render(); }
  if (d.erppayall) { var c3 = erpFind(S.contratos, d.erppayall); c3.parcelas.forEach(function (p) { if (p.status === 'atrasado') { p.status = 'pago'; p.pagoEm = now; p.balcao = true; p.forma = 'Pix'; } }); if (c3.status === 'atrasado') c3.status = 'ativo'; c3.acordo = 0; erpSave(); return render(); }
  if (d.erpcaixa) { var g = erpGD({ id: d.erpcaixa }); if (g.caixa.aberto) { if (!confirm('Fechar o caixa de hoje?')) return; g.caixa.aberto = false; } else { g.caixa.aberto = true; g.caixa.abertura = now; } erpSave(); return render(); }
  if (d.erpcpay) { var cp = erpFind(S.contas, d.erpcpay); cp.pago = true; cp.pagoEm = now; erpSave(); return render(); }
  if (d.erpck) { var a = erpFind(S.alunos, d.erpck); erpGD({ id: a.gym }).checkins.push({ id: erpNewId(a.gym, 'ck'), aluno: a.id, t: now, por: 'Recepção' }); erpGD({ id: a.gym }).checkHoje++; a.ultimo = now; a.freq30++; erpSave(); ERP_UI.q = ''; erpToast('Entrada de ' + a.nome.split(' ')[0] + ' registrada.'); return render(); }
  if (d.erplib) { var al = erpFind(S.alunos, d.erplib); erpGD({ id: al.gym }).regras.liberados[al.id] = new Date().toDateString(); erpSave(); erpToast(al.nome.split(' ')[0] + ' liberado só por hoje.'); return render(); }
}, true);
document.addEventListener('change', function (e) {
  var el = e.target.closest('[data-erpregra]'); if (!el || !erpCtx()) return; var R = erpGD(erpCtx()).regras, k = el.dataset.erpregra;
  R[k] = el.type === 'checkbox' ? el.checked : Number(el.value); erpSave(); render();
});
function erpToast(m) { var t = document.createElement('div'); t.className = 'erp-toast'; t.setAttribute('role', 'status'); t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600); }

// =====================================================================
// Entrega 3 (17/12): Agenda, Retenção, Avaliação e Saúde, Equipe, Loja, Rede, Alertas e Metas
// =====================================================================
function erpT(heads, rows, empty) { return '<div class="erp-scroll"><table class="erp-tbl"><thead><tr>' + heads.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + (rows.join('') || '<tr><td colspan="' + heads.length + '" class="erp-empty">' + (empty || 'Nada por aqui.') + '</td></tr>') + '</tbody></table></div>'; }
function erpTr(cells, attrs) { return '<tr' + (attrs || '') + '>' + cells.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }
function erpBtn(lab, attrs, pri) { return '<button class="btn sm' + (pri ? ' pri' : '') + '" ' + attrs + '>' + lab + '</button>'; }
var ERP_DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
function erpEnsure3(g, d) {
  erpEnsure2(g, d); if (d.v3 === 3) return d;
  var r = erpRng('erp3-' + g.id), DAY = 864e5, now = Date.now(), pick = function (a) { return a[Math.floor(r() * a.length)]; }, al = d.alunos;
  var PROF = g.id === 'g2' ? ['Carla Prado', 'Diego Moura', 'Nina Sato', 'Rafael Brito'] : ['Bruna Leal', 'Diego Moura', 'Téo Ramos', 'Lia Campos'];
  d.staff = PROF.map(function (n, i) { return { id: g.id + '-st' + i, nome: n, cargo: 'Professor', perfil: 'professor', base: 2600, tel: '(11) 9' + Math.floor(1000 + r() * 8999) + '-' + Math.floor(1000 + r() * 8999), admissao: now - Math.floor(200 + r() * 900) * DAY }; })
    .concat([{ id: g.id + '-stR', nome: g.id === 'g2' ? 'Paula Nery' : 'Marcos Lins', cargo: 'Recepção', perfil: 'recepcao', base: 1900, tel: '(11) 98888-1200', admissao: now - 400 * DAY }, { id: g.id + '-stV', nome: g.id === 'g2' ? 'Rafael Costa' : 'Sueli Prates', cargo: 'Vendas', perfil: 'vendas', base: 1800, tel: '(11) 97777-3400', admissao: now - 300 * DAY }, { id: g.id + '-stG', nome: g.id === 'g2' ? 'Marina Reis' : 'Otávio Prado', cargo: 'Gerente', perfil: 'gerente', base: 4200, tel: '(11) 96666-5500', admissao: now - 800 * DAY }]);
  var MOD = [['Spinning', 20], ['Funcional', 16], ['Yoga', 14], ['Pilates solo', 12], ['CrossFit', 18], ['Zumba', 25], ['Muay thai', 15]];
  d.aulasG = []; var id = 0;
  for (var dw = 1; dw <= 6; dw++) [7, 9, 12, 18, 19, 20].forEach(function (h) { if (r() < 0.45) return; var m = pick(MOD), insc = []; var cap = m[1], n = Math.floor(cap * (0.5 + r() * 0.6)); for (var k = 0; k < Math.min(n, cap); k++) insc.push(al[Math.floor(r() * al.length)].id); var esp = n > cap ? al.slice(0, n - cap).map(function (a) { return a.id; }) : []; d.aulasG.push({ id: g.id + '-ag' + (id++), dia: dw, hora: h, mod: m[0], cap: cap, prof: pick(PROF), sala: m[0] === 'Spinning' ? 'Sala de bike' : m[0] === 'Yoga' || m[0] === 'Pilates solo' ? 'Estúdio' : 'Sala multiuso', insc: insc.filter(function (x, i, a) { return a.indexOf(x) === i; }), espera: esp, pres: {} }); });
  d.faltas = {}; al.forEach(function (a) { if (r() < 0.2) d.faltas[a.id] = 1 + Math.floor(r() * 4); });
  d.wod = { data: new Date().toDateString(), nome: 'Fran adaptado', txt: '21-15-9\nThruster 30 kg\nBarra fixa (ou remada)\nCap: 12 minutos', res: al.slice(0, 6).map(function (a, i) { return { aluno: a.id, tempo: (5 + i) + ':' + String(Math.floor(r() * 60)).padStart(2, '0'), rx: r() > 0.5 }; }) };
  d.personais = PROF.slice(0, 2).map(function (p, i) { return { prof: p, alunos: al.slice(i * 3, i * 3 + 3).map(function (a) { return { aluno: a.id, pacote: 10, usadas: Math.floor(r() * 10), valor: 900 }; }) }; });
  d.salas = [['Sala de bike', 25], ['Estúdio', 16], ['Sala multiuso', 30], ['Área de CrossFit', 20]].map(function (s, i) { return { id: g.id + '-sl' + i, nome: s[0], cap: s[1], reservas: [] }; });
  d.aval = []; al.forEach(function (a) { if (r() < 0.75) { var p0 = 60 + r() * 35, g0 = 18 + r() * 14, m0 = 35 + r() * 8, c0 = 72 + r() * 22; for (var k = 2; k >= 0; k--) d.aval.push({ id: g.id + '-av' + a.id + k, aluno: a.id, t: now - (k * 60 + Math.floor(r() * 30) + 10) * DAY, peso: Math.round((p0 - (2 - k) * r() * 1.5) * 10) / 10, gordura: Math.round((g0 - (2 - k) * r() * 1.2) * 10) / 10, musculo: Math.round((m0 + (2 - k) * (0.2 + r() * 0.5)) * 10) / 10, cintura: Math.round(c0 - (2 - k) * r() * 1.5), prof: pick(PROF), bio: r() > 0.4 }); } });
  d.anam = {}; al.forEach(function (a) { var ok = r() > 0.25; d.anam[a.id] = { feito: ok, t: ok ? now - Math.floor(r() * 300) * DAY : 0, alertas: ok && r() < 0.3 ? [pick(['Hipertensão controlada', 'Dor lombar', 'Cirurgia no joelho (2023)', 'Asma', 'Gestante'])] : [] }; });
  d.atest = {}; al.forEach(function (a) { if (r() < 0.7) d.atest[a.id] = now + Math.floor(-60 + r() * 300) * DAY; });
  d.ponto = []; d.staff.forEach(function (s) { if (r() < 0.8) { var e = new Date(); e.setHours(s.cargo === 'Professor' ? 6 + Math.floor(r() * 4) : 8, Math.floor(r() * 20), 0, 0); if (e.getTime() < now) d.ponto.push({ staff: s.id, t: e.getTime(), tipo: 'entrada' }); } });
  d.produtos = [['Whey 900 g', 'Suplementos', 149.9, 92], ['Creatina 300 g', 'Suplementos', 89.9, 51], ['Garrafa Sinapse', 'Acessórios', 39.9, 14], ['Camiseta da academia', 'Roupas', 59.9, 22], ['Barra de proteína', 'Lanches', 9, 3.8], ['Isotônico', 'Bebidas', 8, 3.2], ['Luva de treino', 'Acessórios', 49.9, 20], ['Toalha', 'Acessórios', 15, 6]].map(function (p, i) { return { id: g.id + '-pr' + i, nome: p[0], cat: p[1], preco: p[2], custo: p[3], est: Math.floor(r() * 30), min: 5, forn: pick(['Distribuidora Fit', 'Atacado Sport', 'Bebidas SP']) }; });
  d.pedidos = []; for (var pi = 0; pi < 9; pi++) { var pr = pick(d.produtos), q = 1 + Math.floor(r() * 2); d.pedidos.push({ id: g.id + '-pd' + pi, aluno: pick(al).id, t: now - Math.floor(r() * 6 * 24) * 36e5, itens: [{ prod: pr.id, q: q }], total: pr.preco * q, st: pick(['novo', 'novo', 'separado', 'entregue', 'entregue']), pag: pick(['Pix', 'Cartão', 'Na retirada']) }); }
  d.forn = [['Distribuidora Fit', 'Suplementos', '(11) 3333-1000'], ['Atacado Sport', 'Acessórios e roupas', '(11) 3333-2000'], ['Bebidas SP', 'Bebidas e lanches', '(11) 3333-3000']];
  d.nps = []; for (var ni = 0; ni < 40; ni++) { var nota = Math.min(10, Math.max(0, Math.round(8.3 + (r() - 0.5) * 6))); d.nps.push({ aluno: pick(al).id, nota: nota, t: now - Math.floor(r() * 60) * DAY, txt: nota >= 9 ? pick(['Professores excelentes', 'Ambiente ótimo', 'Adoro as aulas de spinning', '']) : nota <= 6 ? pick(['Fica muito cheio às 19h', 'Ar-condicionado fraco', 'Faltam halteres leves', 'Vestiário precisa de reforma']) : '', prof: pick(PROF) }); }
  d.cancel = al.slice(3, 7).map(function (a, i) { return { id: g.id + '-cn' + i, aluno: a.id, t: now - (i * 3 + 1) * DAY, motivo: pick(['Mudança de cidade', 'Preço', 'Falta de tempo', 'Lesão', 'Insatisfação com horários']), oferta: i === 0 ? 'Trancar 60 dias' : '', st: i === 0 ? 'revertido' : 'aberto' }; });
  d.contatos = {};
  d.reguasOn = { sumiu7: true, aniversario: true, fimContrato: true, primeiraSemana: true, npsPos30: false, voltou: true };
  d.metas = { matriculas: g.id === 'g2' ? 3 : 2, receita: g.id === 'g2' ? 1900 : 1500, retencao: 90, checkins: g.id === 'g2' ? 5200 : 4300 };
  d.royal = { mensal: 690, pct: 2.5, status: 'pago', venc: new Date(new Date().getFullYear(), new Date().getMonth(), 10).getTime() };
  d.multi = al.slice(0, 3).map(function (a) { return a.id; });
  d.v3 = 3; erpSave(); return d;
}
function erpGD3(g) { return erpEnsure3(g, erpGymData(g)); }
function erpS3() { var S = erpScope2(); S.d = {}; S.gyms.forEach(function (g) { S.d[g.id] = erpGD3(g); }); S.each = function (k, fn) { S.gyms.forEach(function (g) { var v = S.d[g.id][k]; (Array.isArray(v) ? v : [v]).forEach(function (x) { fn(x, g); }); }); }; return S; }
function erpCtxNeeded(msg) { return erpCtx() ? '' : '<p class="note">' + (msg || 'Escolha uma academia no menu para editar.') + '</p>'; }
function erpRisco(S, a) {
  var sc = 0, why = [], dsem = a.ultimo ? Math.max(0, -erpDias(a.ultimo)) : 60, c = erpContratoDe(S, a.id);
  if (dsem >= 14) { sc += 40; why.push(dsem + ' dias sem treinar'); } else if (dsem >= 7) { sc += 20; why.push(dsem + ' dias sem treinar'); }
  if (a.freq30 <= 4) { sc += 20; why.push('só ' + a.freq30 + ' treinos em 30 dias'); }
  if (c && c.status === 'atrasado') { sc += 20; why.push('pagamento atrasado'); }
  if (c && c.fim - Date.now() < 30 * 864e5 && c.fim > Date.now()) { sc += 15; why.push('contrato vence em ' + erpDias(c.fim) + ' dias'); }
  var d = erpGD3({ id: a.gym }); if (d.nps.some(function (n) { return n.aluno === a.id && n.nota <= 6; })) { sc += 10; why.push('deu nota baixa na pesquisa'); }
  return { sc: Math.min(100, sc), why: why };
}
Object.assign(ERP_PAGES, {
  alertas: function () { return erpAlertas(); }, metas: function () { return erpMetas(); },
  aulas: function () { return erpAulasG(); }, espera: function () { return erpEspera(); }, wod: function () { return erpWod(); }, personal: function () { return erpPersonal(); }, salas: function () { return erpSalas(); },
  risco: function () { return erpRiscoPg(); }, nps: function () { return erpNps(); }, reguas: function () { return erpReguas(); }, salvar: function () { return erpSalvar(); }, frequencia: function () { return erpFreq(); },
  avaliacoes: function () { return erpAval(); }, bioimp: function () { return erpBio(); }, anamnese: function () { return erpAnam(); }, atestados: function () { return erpAtest(); },
  funcionarios: function () { return erpStaff(); }, escala: function () { return erpEscala(); }, ponto: function () { return erpPonto(); }, comissoes: function () { return erpComissoes(); }, folha: function () { return erpFolha(); },
  produtos: function () { return erpProdutos(); }, pedidos: function () { return erpPedidos(); }, estoque: function () { return erpEstoque(); }, fornecedores: function () { return erpForn(); },
  rede: function () { return erpRede(); }, ranking: function () { return erpRanking(); }, multiunidade: function () { return erpMulti(); }, royalties: function () { return erpRoyal(); },
});

// ---------- Início: alertas e metas ----------
function erpAlertas() {
  var S = erpS3(), A = [];
  S.alunos.forEach(function (a) { var r = erpRisco(S, a); if (r.sc >= 60) A.push(['bad', 'Risco alto de cancelar: ' + a.nome, r.why.join(' · '), 'risco']); });
  S.produtos = []; S.each('produtos', function (p, g) { if (p.est <= p.min) A.push(['warn', 'Estoque baixo: ' + p.nome + (S.gyms.length > 1 ? ' (' + g.nome + ')' : ''), p.est + ' unidades, mínimo ' + p.min, 'estoque']); });
  S.gyms.forEach(function (g) { var d = S.d[g.id]; Object.keys(d.atest).forEach(function (k) { if (d.atest[k] < Date.now()) { var a = erpFind(S.alunos, k); if (a) A.push(['mut', 'Atestado vencido: ' + a.nome, 'venceu em ' + erpData(d.atest[k]), 'atestados']); } }); });
  S.contas.forEach(function (c) { if (!c.pago && c.venc < Date.now()) A.push(['bad', 'Conta vencida: ' + c.desc, erpBRL(c.valor) + ' · ' + erpData(c.venc), 'pagar']); });
  S.each('aulasG', function (au) { if (au.espera.length) A.push(['ok', au.mod + ' de ' + ERP_DIAS[au.dia] + ' ' + au.hora + 'h lotada', au.espera.length + ' na lista de espera: vale abrir outra turma', 'espera']); });
  var ord = { bad: 0, warn: 1, ok: 2, mut: 3 }; A.sort(function (a, b) { return ord[a[0]] - ord[b[0]]; });
  return '<div class="bento">' + erpHead('Início', 'Alertas inteligentes', 'O sistema cruza frequência, pagamentos, estoque, atestados e agenda e avisa o que pede ação.', '') +
    '<div class="tile s12"><div class="erp-att">' + A.slice(0, 40).map(function (x) { return '<button class="erp-att-i ' + x[0] + '" data-erpgo="' + x[3] + '"><span><b>' + esc(x[1]) + '</b><small>' + esc(x[2]) + '</small></span><i>' + svgI('chev') + '</i></button>'; }).join('') + '</div></div></div>';
}
function erpMetas() {
  var S = erpS3(), ctx = erpCtx(), mes = new Date(), dia = mes.getDate(), fimMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
  var M = { matriculas: 0, receita: 0, retencao: 0, checkins: 0 }, A = { matriculas: 0, receita: 0, retencao: 0, checkins: 0 };
  S.gyms.forEach(function (g) { var d = S.d[g.id]; Object.keys(M).forEach(function (k) { M[k] += k === 'retencao' ? d.metas[k] / S.gyms.length : d.metas[k]; });
    A.matriculas += d.alunos.filter(function (a) { return new Date(a.desde).getMonth() === mes.getMonth() && new Date(a.desde).getFullYear() === mes.getFullYear(); }).length + d.leads.filter(function (l) { return l.etapa === 'matriculado'; }).length;
    d.contratos.forEach(function (c) { c.parcelas.forEach(function (p) { if (p.status === 'pago' && new Date(p.pagoEm).getMonth() === mes.getMonth()) A.receita += p.valor; }); });
    A.retencao += (d.contratos.filter(function (c) { return c.status !== 'cancelado'; }).length / Math.max(1, d.contratos.length)) * 100 / S.gyms.length;
    A.checkins += d.checkHoje * dia * 0.9; });
  var L = [['matriculas', 'Novas matrículas', function (v) { return String(Math.round(v)); }], ['receita', 'Receita de mensalidades', erpBRL], ['retencao', 'Alunos que continuam', function (v) { return v.toFixed(1).replace('.', ',') + '%'; }], ['checkins', 'Entradas no mês', function (v) { return Math.round(v).toLocaleString('pt-BR'); }]];
  return '<div class="bento">' + erpHead('Início', 'Metas do mês', 'Dia ' + dia + ' de ' + fimMes + '. A linha fina mostra onde deveria estar hoje.', '') +
    L.map(function (x) { var pct = Math.min(100, (A[x[0]] / Math.max(1, M[x[0]])) * 100), ideal = x[0] === 'retencao' ? 100 : (dia / fimMes) * 100; return '<div class="tile s6 erp-meta"><div class="erp-th"><h3>' + x[1] + '</h3>' + (ctx ? '<button class="btn sm" data-erpmeta="' + x[0] + '">Mudar meta</button>' : '') + '</div><b class="erp-price">' + x[2](A[x[0]]) + '</b><small>meta ' + x[2](M[x[0]]) + '</small><div class="erp-prog"><i style="width:' + pct.toFixed(0) + '%"></i><em style="left:' + ideal.toFixed(0) + '%"></em></div><small class="' + (pct >= ideal ? 'ok' : 'bad') + '">' + (pct >= ideal ? 'No ritmo' : 'Abaixo do ritmo') + ' · ' + pct.toFixed(0) + '% da meta</small></div>'; }).join('') + (ctx ? '' : '<div class="tile s12">' + erpCtxNeeded('Escolha uma academia no menu para mudar as metas dela. Aqui aparece a soma da rede.') + '</div>') + '</div>';
}

// ---------- Agenda ----------
function erpAulasG() {
  var S = erpS3(), dsel = ERP_UI.dia || ((new Date().getDay() || 1)), L = [];
  S.each('aulasG', function (a, g) { if (a.dia === dsel) L.push([a, g]); }); L.sort(function (x, y) { return x[0].hora - y[0].hora; });
  return '<div class="bento">' + erpHead('Agenda', 'Aulas coletivas', 'Grade da semana com vagas, reservas e lista de espera.', erpBtn('Nova aula', 'data-erpnew="aulaG"', true)) +
    '<div class="tile s12"><div class="erp-chips">' + [1, 2, 3, 4, 5, 6].map(function (d) { var n = 0; S.each('aulasG', function (a) { if (a.dia === d) n++; }); return '<button class="' + (dsel === d ? 'on' : '') + '" data-erpdia="' + d + '">' + ERP_DIAS[d] + ' <b>' + n + '</b></button>'; }).join('') + '</div><div class="erp-classes">' +
    (L.map(function (x) { var a = x[0], pct = Math.min(100, (a.insc.length / a.cap) * 100); return '<div class="erp-class"><div class="erp-class-h"><b>' + a.hora + 'h · ' + esc(a.mod) + '</b>' + (a.espera.length ? '<span class="erp-st warn">' + a.espera.length + ' na espera</span>' : '') + '</div><small>' + esc(a.prof) + ' · ' + esc(a.sala) + (S.gyms.length > 1 ? ' · ' + esc(x[1].nome) : '') + '</small><div class="erp-prog"><i style="width:' + pct + '%"></i></div><small>' + a.insc.length + ' de ' + a.cap + ' vagas</small>' + erpBtn('Ver lista e presença', 'data-erpaula="' + a.id + '"') + '</div>'; }).join('') || '<p class="note">Sem aulas neste dia.</p>') + '</div></div></div>';
}
function erpAulaModal(id) {
  var S = erpS3(), a = null; S.each('aulasG', function (x) { if (x.id === id) a = x; }); if (!a) return;
  erpModal('<div class="mh"><div><h3>' + esc(a.mod) + ' · ' + ERP_DIAS[a.dia] + ' ' + a.hora + 'h</h3><div class="sub" style="margin:2px 0 0">' + esc(a.prof) + ' · ' + a.insc.length + '/' + a.cap + ' vagas</div></div><button class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody"><h4 class="erp-h4">Inscritos</h4>' +
    erpT(['Aluno', 'Presença', ''], a.insc.map(function (i) { var al = erpFind(S.alunos, i), p = a.pres[i]; return erpTr([esc(al ? al.nome : ''), p ? erpSt(p === 'ok' ? 'compareceu' : 'faltou') : '<small>—</small>', erpBtn('Veio', 'data-erppres="' + a.id + '" data-al="' + i + '" data-v="ok"') + ' ' + erpBtn('Faltou', 'data-erppres="' + a.id + '" data-al="' + i + '" data-v="falta"') + ' ' + erpBtn('Tirar', 'data-erpsai="' + a.id + '" data-al="' + i + '"')]); }), 'Ninguém inscrito.') +
    '<h4 class="erp-h4">Lista de espera</h4>' + erpT(['Aluno', ''], a.espera.map(function (i, k) { var al = erpFind(S.alunos, i); return erpTr([(k + 1) + '. ' + esc(al ? al.nome : ''), a.insc.length < a.cap ? erpBtn('Passar para a turma', 'data-erppromo="' + a.id + '" data-al="' + i + '"', true) : '<small>turma cheia</small>']); }), 'Ninguém esperando.') + '</div>', 'wide');
}
function erpEspera() {
  var S = erpS3(), L = [], F = [];
  S.each('aulasG', function (a, g) { if (a.espera.length) L.push([a, g]); });
  S.gyms.forEach(function (g) { var d = S.d[g.id]; Object.keys(d.faltas).forEach(function (k) { var a = erpFind(S.alunos, k); if (a) F.push([a, d.faltas[k], g]); }); }); F.sort(function (a, b) { return b[1] - a[1]; });
  return '<div class="bento">' + erpHead('Agenda', 'Lista de espera e faltas', 'Turmas lotadas e quem reserva e não aparece. Regra: 3 faltas sem avisar suspendem novas reservas por 7 dias.', '') +
    '<div class="tile s6"><div class="erp-th"><h3>Turmas com espera</h3></div>' + erpT(['Aula', 'Espera', ''], L.map(function (x) { return erpTr(['<b>' + esc(x[0].mod) + '</b><small>' + ERP_DIAS[x[0].dia] + ' ' + x[0].hora + 'h' + (S.gyms.length > 1 ? ' · ' + esc(x[1].nome) : '') + '</small>', String(x[0].espera.length), erpBtn('Abrir', 'data-erpaula="' + x[0].id + '"')]); }), 'Nenhuma turma lotada.') + '</div>' +
    '<div class="tile s6"><div class="erp-th"><h3>Faltas sem aviso (30 dias)</h3></div>' + erpT(['Aluno', 'Faltas', 'Situação', ''], F.map(function (x) { return erpTr(['<b>' + esc(x[0].nome) + '</b>', String(x[1]), x[1] >= 3 ? '<span class="erp-st bad">Reservas suspensas</span>' : '<span class="erp-st mut">Ok</span>', x[1] ? erpBtn('Zerar', 'data-erpzf="' + x[0].id + '"') : '']); }), 'Ninguém faltou.') + '</div></div>';
}
function erpWod() {
  var S = erpS3(), g = erpCtx() || S.gyms[0], d = S.d[g.id], w = d.wod;
  return '<div class="bento">' + erpHead('Agenda', 'CrossFit (WOD)', 'Treino do dia que aparece no app Gravity dos alunos, com o ranking de resultados.', '') +
    '<div class="tile s6"><div class="erp-th"><h3>WOD de hoje · ' + esc(g.nome) + '</h3></div><label class="erp-f"><span>Nome</span><input class="inp" data-erpwod="nome" value="' + esc(w.nome) + '"' + (erpCtx() ? '' : ' disabled') + '></label><label class="erp-f"><span>Treino</span><textarea class="inp" rows="6" data-erpwod="txt"' + (erpCtx() ? '' : ' disabled') + '>' + esc(w.txt) + '</textarea></label>' + erpCtxNeeded() + '<p class="note">Salva sozinho e vai para a aba CrossFit do app.</p></div>' +
    '<div class="tile s6"><div class="erp-th"><h3>Ranking de hoje</h3></div>' + erpT(['#', 'Aluno', 'Tempo', 'Rx'], w.res.slice().sort(function (a, b) { return a.tempo.localeCompare(b.tempo, undefined, { numeric: true }); }).map(function (x, i) { var a = erpFind(S.alunos, x.aluno); return erpTr([String(i + 1), esc(a ? a.nome : ''), x.tempo, x.rx ? 'Rx' : 'Adaptado']); })) + '</div></div>';
}
function erpPersonal() {
  var S = erpS3(), R = [];
  S.gyms.forEach(function (g) { S.d[g.id].personais.forEach(function (p) { p.alunos.forEach(function (x, i) { var a = erpFind(S.alunos, x.aluno); R.push(erpTr(['<b>' + esc(p.prof) + '</b>' + (S.gyms.length > 1 ? '<small>' + esc(g.nome) + '</small>' : ''), esc(a ? a.nome : ''), x.usadas + ' de ' + x.pacote, '<div class="erp-prog sm"><i style="width:' + (x.usadas / x.pacote) * 100 + '%"></i></div>', erpBRL(x.valor), x.usadas < x.pacote ? erpBtn('Dar baixa em 1 aula', 'data-erpbaixa="' + g.id + '|' + p.prof + '|' + i + '"') : '<span class="erp-st warn">Renovar pacote</span>'])); }); }); });
  return '<div class="bento">' + erpHead('Agenda', 'Aulas com personal', 'Pacotes de aulas particulares, quantas já foram usadas e o repasse do professor.', '') + '<div class="tile s12">' + erpT(['Personal', 'Aluno', 'Aulas', 'Uso', 'Pacote', ''], R) + '</div></div>';
}
function erpSalas() {
  var S = erpS3(), C = [];
  S.gyms.forEach(function (g) { S.d[g.id].salas.forEach(function (s) { var hoje = 0; S.d[g.id].aulasG.forEach(function (a) { if (a.sala === s.nome && a.dia === (new Date().getDay() || 1)) hoje++; }); C.push('<div class="tile s3 erp-plan"><div class="eyebrow">' + esc(g.nome) + '</div><h3>' + esc(s.nome) + '</h3><b class="erp-price">' + s.cap + '</b><small>pessoas</small><ul><li>' + hoje + ' aulas hoje</li><li>' + s.reservas.length + ' reservas avulsas</li></ul>' + erpBtn('Reservar horário', 'data-erpsala="' + g.id + '|' + s.id + '"') + '</div>'); }); });
  return '<div class="bento">' + erpHead('Agenda', 'Salas e espaços', 'Espaços da academia, capacidade e uso do dia.', '') + C.join('') + '</div>';
}

// ---------- Retenção ----------
function erpRiscoPg() {
  var S = erpS3(), L = S.alunos.filter(function (a) { var c = erpContratoDe(S, a.id); return c && c.status !== 'cancelado'; }).map(function (a) { return { a: a, r: erpRisco(S, a) }; }).filter(function (x) { return x.r.sc >= 30; }).sort(function (a, b) { return b.r.sc - a.r.sc; });
  return '<div class="bento">' + erpHead('Retenção', 'Risco de cancelar', 'Nota de 0 a 100 que junta dias sem treinar, frequência, pagamento, fim de contrato e pesquisa de satisfação.', '') +
    erpKpi('Risco alto', String(L.filter(function (x) { return x.r.sc >= 60; }).length), 'nota 60 ou mais', 'bad') + erpKpi('Atenção', String(L.filter(function (x) { return x.r.sc < 60; }).length), 'nota 30 a 59') + erpKpi('Contatados', String(L.filter(function (x) { return S.d[x.a.gym].contatos[x.a.id]; }).length), 'nesta semana', 'ok') + erpKpi('Receita em risco', erpBRL(L.filter(function (x) { return x.r.sc >= 60; }).reduce(function (s, x) { var c = erpContratoDe(S, x.a.id); return s + (c ? c.valor / Math.max(1, Math.round((c.fim - c.inicio) / (30 * 864e5))) : 0); }, 0)), 'por mês, só risco alto') +
    '<div class="tile s12">' + erpT(['Aluno', 'Nota', 'Por quê', 'Contato', ''], L.map(function (x) { var ct = S.d[x.a.gym].contatos[x.a.id]; return erpTr(['<b class="click" data-erpaluno="' + x.a.id + '">' + esc(x.a.nome) + '</b><small>' + esc(x.a.tel) + '</small>', '<span class="erp-st ' + (x.r.sc >= 60 ? 'bad' : 'warn') + '">' + x.r.sc + '</span>', esc(x.r.why.join(' · ')), ct ? '<small>' + esc(ct.txt) + ' · ' + erpData(ct.t) + '</small>' : '—', erpBtn('Registrar contato', 'data-erpcontato="' + x.a.id + '"')]); }), 'Ninguém em risco.') + '</div></div>';
}
function erpNps() {
  var S = erpS3(), N = []; S.each('nps', function (n) { N.push(n); });
  var pro = N.filter(function (n) { return n.nota >= 9; }).length, det = N.filter(function (n) { return n.nota <= 6; }).length, nps = N.length ? Math.round(((pro - det) / N.length) * 100) : 0;
  var dist = []; for (var i = 0; i <= 10; i++) dist.push(N.filter(function (n) { return n.nota === i; }).length);
  var mx = Math.max.apply(null, dist.concat([1]));
  return '<div class="bento">' + erpHead('Retenção', 'Pesquisa de satisfação (NPS)', 'De 0 a 10, quanto o aluno recomendaria a academia. Enviada pelo app depois de 30 dias e a cada 3 meses.', erpBtn('Enviar pesquisa agora', 'data-erpnpsenv="1"', true)) +
    erpKpi('NPS', String(nps), nps >= 50 ? 'muito bom' : nps >= 0 ? 'razoável' : 'crítico', nps >= 50 ? 'ok' : 'bad') + erpKpi('Promotores', String(pro), 'notas 9 e 10', 'ok') + erpKpi('Neutros', String(N.length - pro - det), 'notas 7 e 8') + erpKpi('Detratores', String(det), 'notas 0 a 6', 'bad') +
    '<div class="tile s6"><div class="erp-th"><h3>Distribuição das notas</h3></div><div class="erp-hours" style="height:180px">' + dist.map(function (v, i) { return '<div><i style="height:' + (v / mx) * 100 + '%;background:' + (i >= 9 ? 'var(--ok)' : i <= 6 ? 'var(--bad)' : 'var(--warn)') + '"></i><small>' + i + '</small></div>'; }).join('') + '</div></div>' +
    '<div class="tile s6"><div class="erp-th"><h3>Comentários recentes</h3></div>' + erpT(['Nota', 'Comentário', 'Aluno'], N.filter(function (n) { return n.txt; }).sort(function (a, b) { return b.t - a.t; }).slice(0, 8).map(function (n) { var a = erpFind(S.alunos, n.aluno); return erpTr(['<span class="erp-st ' + (n.nota >= 9 ? 'ok' : n.nota <= 6 ? 'bad' : 'warn') + '">' + n.nota + '</span>', esc(n.txt), esc(a ? a.nome : '')]); })) + '</div></div>';
}
var ERP_REGUAS = [['sumiu7', 'Sumiu há 7 dias', 'Mensagem no app e WhatsApp: "Sentimos sua falta"'], ['primeiraSemana', 'Primeira semana', 'Boas-vindas, convite para avaliação e para o app Gravity'], ['aniversario', 'Aniversário', 'Parabéns com uma diária grátis para um amigo'], ['fimContrato', 'Contrato vence em 30 dias', 'Oferta de renovação com condição especial'], ['voltou', 'Voltou a treinar', 'Mensagem de incentivo depois de 14 dias parado'], ['npsPos30', 'Pesquisa depois de 30 dias', 'Envia o NPS automaticamente']];
function erpReguas() {
  var S = erpS3(), g = erpCtx() || S.gyms[0], R = S.d[g.id].reguasOn;
  return '<div class="bento">' + erpHead('Retenção', 'Ações automáticas', 'Mensagens que saem sozinhas pelo comportamento do aluno. No modelo conectado usam o app e o WhatsApp oficial.', '') +
    ERP_REGUAS.map(function (x) { var n = Math.floor(erpRng(x[0] + g.id)() * 30) + 3; return '<div class="tile s4 erp-plan"><div class="erp-th"><h3>' + x[1] + '</h3><label class="erp-sw"><input type="checkbox" data-erpregua="' + x[0] + '"' + (R[x[0]] ? ' checked' : '') + (erpCtx() ? '' : ' disabled') + '><span>' + (R[x[0]] ? 'Ligada' : 'Desligada') + '</span></label></div><p class="note" style="margin:0">' + x[2] + '</p><small>' + (R[x[0]] ? n + ' envios nos últimos 30 dias' : 'sem envios') + '</small></div>'; }).join('') + (erpCtx() ? '' : '<div class="tile s12">' + erpCtxNeeded('Mostrando a ' + esc(g.nome) + '. Escolha uma academia no menu para ligar ou desligar.') + '</div>') + '</div>';
}
function erpSalvar() {
  var S = erpS3(), L = []; S.each('cancel', function (c, g) { c.gym = g.id; L.push(c); }); L.sort(function (a, b) { return b.t - a.t; });
  var rev = L.filter(function (c) { return c.st === 'revertido'; }).length;
  return '<div class="bento">' + erpHead('Retenção', 'Salvar cancelamento', 'Quando o aluno pede para sair: entender o motivo, oferecer uma alternativa e registrar o resultado.', '') +
    erpKpi('Pedidos', String(L.length), 'nos últimos 30 dias') + erpKpi('Revertidos', String(rev), Math.round((rev / Math.max(1, L.length)) * 100) + '% ficaram', 'ok') + erpKpi('Em conversa', String(L.filter(function (c) { return c.st === 'aberto'; }).length), 'aguardando resposta') + erpKpi('Cancelados', String(L.filter(function (c) { return c.st === 'cancelado'; }).length), 'saíram', 'bad') +
    '<div class="tile s12">' + erpT(['Aluno', 'Pedido em', 'Motivo', 'Oferta', 'Situação', ''], L.map(function (c) { var a = erpFind(S.alunos, c.aluno); return erpTr(['<b class="click" data-erpaluno="' + c.aluno + '">' + esc(a ? a.nome : '') + '</b>', erpData(c.t), esc(c.motivo), c.oferta ? esc(c.oferta) : '<select class="inp" data-erpoferta="' + c.id + '"><option value="">Escolher oferta</option><option>Trancar 60 dias</option><option>Trocar para plano mais barato</option><option>Desconto de 20% por 3 meses</option><option>Trocar de horário</option></select>', c.st === 'revertido' ? erpSt('ativo').replace('Ativo', 'Ficou') : c.st === 'cancelado' ? erpSt('cancelado') : erpSt('aberto').replace('Em aberto', 'Em conversa'), c.st === 'aberto' ? erpBtn('Ficou', 'data-erpcanc="' + c.id + '" data-v="revertido"', true) + ' ' + erpBtn('Cancelou', 'data-erpcanc="' + c.id + '" data-v="cancelado"') : '']); })) + '</div></div>';
}
function erpFreq() {
  var S = erpS3(), F = [0, 0, 0, 0, 0], lab = ['0', '1 a 4', '5 a 8', '9 a 12', '13 ou mais'];
  S.alunos.forEach(function (a) { var f = a.freq30; F[f === 0 ? 0 : f <= 4 ? 1 : f <= 8 ? 2 : f <= 12 ? 3 : 4]++; });
  var sum = S.alunos.filter(function (a) { return a.ultimo && -erpDias(a.ultimo) >= 10; }).sort(function (a, b) { return a.ultimo - b.ultimo; });
  return '<div class="bento">' + erpHead('Retenção', 'Frequência e sumidos', 'Quantas vezes cada aluno treinou nos últimos 30 dias e quem parou de aparecer.', '') +
    '<div class="tile s6"><div class="erp-th"><h3>Treinos em 30 dias</h3></div>' + F.map(function (v, i) { return '<div class="erp-bar"><span>' + lab[i] + '</span><i style="--w:' + Math.round((v / Math.max(1, S.alunos.length)) * 100) + '%"></i><b>' + v + '</b></div>'; }).join('') + '</div>' +
    '<div class="tile s6"><div class="erp-th"><h3>Sumidos há 10 dias ou mais</h3><span class="note" style="margin:0">' + sum.length + '</span></div>' + erpT(['Aluno', 'Último treino', ''], sum.slice(0, 12).map(function (a) { return erpTr(['<b>' + esc(a.nome) + '</b>', 'há ' + -erpDias(a.ultimo) + ' dias', erpBtn('Registrar contato', 'data-erpcontato="' + a.id + '"')]); })) + '</div></div>';
}

// ---------- Avaliação e Saúde ----------
function erpAvalDe(S, id) { var L = []; S.gyms.forEach(function (g) { S.d[g.id].aval.forEach(function (v) { if (v.aluno === id) L.push(v); }); }); return L.sort(function (a, b) { return a.t - b.t; }); }
function erpAval() {
  var S = erpS3(), now = Date.now();
  var R = S.alunos.map(function (a) { var L = erpAvalDe(S, a.id), u = L[L.length - 1]; return { a: a, u: u, L: L, prox: u ? u.t + 90 * 864e5 : 0 }; }).sort(function (x, y) { return (x.prox || 9e15) - (y.prox || 9e15); });
  return '<div class="bento">' + erpHead('Avaliação e Saúde', 'Avaliação física', 'Peso, gordura, massa muscular e medidas, com a evolução de cada aluno. Reavaliação a cada 90 dias.', erpBtn('Nova avaliação', 'data-erpnew="aval"', true)) +
    erpKpi('Avaliados', String(R.filter(function (x) { return x.u; }).length), 'de ' + S.alunos.length + ' alunos') + erpKpi('Reavaliação vencida', String(R.filter(function (x) { return x.u && x.prox < now; }).length), 'passaram de 90 dias', 'bad') + erpKpi('Nunca avaliados', String(R.filter(function (x) { return !x.u; }).length), 'agende a primeira') + erpKpi('Perderam gordura', String(R.filter(function (x) { return x.L.length > 1 && x.L[x.L.length - 1].gordura < x.L[0].gordura; }).length), 'desde a 1ª avaliação', 'ok') +
    '<div class="tile s12">' + erpT(['Aluno', 'Última', 'Peso', '% gordura', 'Massa muscular', 'Próxima', ''], R.map(function (x) { var u = x.u, f = x.L[0]; var dl = function (k, inv) { if (!u || x.L.length < 2) return ''; var dv = Math.round((u[k] - f[k]) * 10) / 10; return ' <small class="' + ((inv ? dv < 0 : dv > 0) ? 'ok' : 'bad') + '">' + (dv > 0 ? '+' : '') + String(dv).replace('.', ',') + '</small>'; }; return erpTr(['<b>' + esc(x.a.nome) + '</b>', u ? erpData(u.t) : '—', u ? String(u.peso).replace('.', ',') + ' kg' + dl('peso', true) : '—', u ? String(u.gordura).replace('.', ',') + '%' + dl('gordura', true) : '—', u ? String(u.musculo).replace('.', ',') + ' kg' + dl('musculo') : '—', u ? (x.prox < now ? '<span class="erp-st bad">vencida</span>' : erpData(x.prox)) : '<span class="erp-st warn">agendar</span>', u ? erpBtn('Evolução', 'data-erpevo="' + x.a.id + '"') : erpBtn('Avaliar', 'data-erpnew="aval" data-aluno="' + x.a.id + '"')]); })) + '</div></div>';
}
function erpEvo(id) {
  var S = erpS3(), a = erpFind(S.alunos, id), L = erpAvalDe(S, id); if (!a) return;
  var ch = function (k, lab, un) { var v = L.map(function (x) { return x[k]; }), lo = Math.min.apply(null, v) - 1, hi = Math.max.apply(null, v) + 1, W = 260, H = 80; var pts = v.map(function (y, i) { return [(W - 20) * (i / Math.max(1, v.length - 1)) + 10, H - 10 - ((y - lo) / (hi - lo)) * (H - 20)]; }); return '<div class="erp-evo"><small>' + lab + '</small><b>' + String(v[v.length - 1]).replace('.', ',') + un + '</b><svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="' + H + '"><polyline fill="none" stroke="var(--g)" stroke-width="2.5" points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '"/>' + pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="var(--g)"/>'; }).join('') + '</svg></div>'; };
  erpModal('<div class="mh"><div><h3>Evolução · ' + esc(a.nome) + '</h3><div class="sub" style="margin:2px 0 0">' + L.length + ' avaliações</div></div><button class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody"><div class="erp-grid2">' + ch('peso', 'Peso', ' kg') + ch('gordura', '% de gordura', '%') + ch('musculo', 'Massa muscular', ' kg') + ch('cintura', 'Cintura', ' cm') + '</div>' + erpT(['Data', 'Peso', 'Gordura', 'Músculo', 'Cintura', 'Avaliador'], L.slice().reverse().map(function (v) { var f1 = function (n) { return String(n).replace('.', ','); }; return erpTr([erpData(v.t), f1(v.peso) + ' kg', f1(v.gordura) + '%', f1(v.musculo) + ' kg', v.cintura + ' cm', esc(v.prof) + (v.bio ? ' · bioimpedância' : '')]); })) + '</div>', 'wide');
}
function erpBio() {
  var S = erpS3(), L = []; S.each('aval', function (v) { if (v.bio) L.push(v); }); L.sort(function (a, b) { return b.t - a.t; });
  return '<div class="bento">' + erpHead('Avaliação e Saúde', 'Bioimpedância', 'Leituras da balança de bioimpedância (modelo de exemplo conectado). Cada leitura entra na avaliação e no app do aluno.', '') +
    erpKpi('Leituras (90 dias)', String(L.filter(function (v) { return Date.now() - v.t < 90 * 864e5; }).length), 'balança da recepção') + erpKpi('Gordura média', (L.reduce(function (s, v) { return s + v.gordura; }, 0) / Math.max(1, L.length)).toFixed(1).replace('.', ',') + '%', 'de quem mediu') + erpKpi('Massa muscular média', (L.reduce(function (s, v) { return s + v.musculo; }, 0) / Math.max(1, L.length)).toFixed(1).replace('.', ',') + ' kg', 'de quem mediu') + erpKpi('Balança', 'Online', 'última leitura ' + (L[0] ? erpData(L[0].t) : '—'), 'ok') +
    '<div class="tile s12">' + erpT(['Data', 'Aluno', 'Peso', 'Gordura', 'Músculo', ''], L.slice(0, 20).map(function (v) { var a = erpFind(S.alunos, v.aluno); return erpTr([erpData(v.t), '<b>' + esc(a ? a.nome : '') + '</b>', v.peso + ' kg', v.gordura + '%', v.musculo + ' kg', erpBtn('Evolução', 'data-erpevo="' + v.aluno + '"')]); })) + '</div></div>';
}
function erpAnam() {
  var S = erpS3(), R = S.alunos.map(function (a) { return { a: a, n: S.d[a.gym].anam[a.id] || { feito: false, alertas: [] } }; });
  return '<div class="bento">' + erpHead('Avaliação e Saúde', 'Anamnese e PAR-Q', 'Questionário de saúde antes de começar a treinar. Alertas aparecem para o professor no app.', '') +
    erpKpi('Responderam', String(R.filter(function (x) { return x.n.feito; }).length), 'de ' + R.length) + erpKpi('Pendentes', String(R.filter(function (x) { return !x.n.feito; }).length), 'não podem treinar sem', 'bad') + erpKpi('Com alerta', String(R.filter(function (x) { return x.n.alertas.length; }).length), 'atenção do professor', 'warn') + erpKpi('Atualizar', String(R.filter(function (x) { return x.n.feito && Date.now() - x.n.t > 365 * 864e5; }).length), 'mais de 1 ano') +
    '<div class="tile s12">' + erpT(['Aluno', 'Situação', 'Alertas para o professor', ''], R.sort(function (x, y) { return (x.n.feito ? 1 : 0) - (y.n.feito ? 1 : 0) || y.n.alertas.length - x.n.alertas.length; }).map(function (x) { return erpTr(['<b>' + esc(x.a.nome) + '</b>', x.n.feito ? 'Respondida em ' + erpData(x.n.t) : '<span class="erp-st bad">Pendente</span>', x.n.alertas.length ? x.n.alertas.map(function (t) { return '<span class="erp-st warn">' + esc(t) + '</span>'; }).join(' ') : '—', x.n.feito ? '' : erpBtn('Enviar pelo app', 'data-erpanam="' + x.a.id + '"')]); })) + '</div></div>';
}
function erpAtest() {
  var S = erpS3(), now = Date.now(), R = S.alunos.map(function (a) { return { a: a, v: S.d[a.gym].atest[a.id] || 0 }; }).sort(function (x, y) { return (x.v || 0) - (y.v || 0); });
  return '<div class="bento">' + erpHead('Avaliação e Saúde', 'Atestados e termos', 'Atestado médico e termo de responsabilidade, com validade. Pode bloquear a catraca se a regra estiver ligada.', '') +
    erpKpi('Em dia', String(R.filter(function (x) { return x.v > now; }).length), 'atestado válido', 'ok') + erpKpi('Vencem em 30 dias', String(R.filter(function (x) { return x.v > now && x.v < now + 30 * 864e5; }).length), 'avise o aluno', 'warn') + erpKpi('Vencidos', String(R.filter(function (x) { return x.v && x.v < now; }).length), 'precisam renovar', 'bad') + erpKpi('Sem atestado', String(R.filter(function (x) { return !x.v; }).length), 'termo de responsabilidade') +
    '<div class="tile s12">' + erpT(['Aluno', 'Validade', 'Situação', ''], R.map(function (x) { return erpTr(['<b>' + esc(x.a.nome) + '</b>', x.v ? erpData(x.v) : '—', !x.v ? '<span class="erp-st mut">Sem atestado</span>' : x.v < now ? '<span class="erp-st bad">Vencido</span>' : x.v < now + 30 * 864e5 ? '<span class="erp-st warn">Vence logo</span>' : '<span class="erp-st ok">Em dia</span>', erpBtn('Recebi novo (1 ano)', 'data-erpatest="' + x.a.id + '"')]); })) + '</div></div>';
}

// ---------- Equipe ----------
function erpStaffAll(S) { var L = []; S.gyms.forEach(function (g) { S.d[g.id].staff.forEach(function (s) { s.gym = g.id; L.push(s); }); }); return L; }
function erpStaff() {
  var S = erpS3(), L = erpStaffAll(S);
  return '<div class="bento">' + erpHead('Equipe', 'Funcionários', 'Quem trabalha em cada academia, função, perfil de acesso ao ERP e contato.', erpBtn('Novo funcionário', 'data-erpnew="staff"', true)) +
    '<div class="tile s12">' + erpT(['Nome', 'Função', 'Perfil no ERP', 'Telefone', 'Desde', S.gyms.length > 1 ? 'Academia' : ''], L.map(function (s) { return erpTr(['<b>' + esc(s.nome) + '</b>', esc(s.cargo), '<span class="erp-st mut">' + esc(s.perfil) + '</span>', esc(s.tel), erpData(s.admissao), S.gyms.length > 1 ? esc(erpGymName(s.gym)) : '']); })) + '</div></div>';
}
function erpEscala() {
  var S = erpS3(), L = erpStaffAll(S), T = ['Manhã', 'Tarde', 'Noite'];
  return '<div class="bento">' + erpHead('Equipe', 'Escala', 'Quem trabalha em cada turno da semana. As aulas coletivas já entram na escala do professor.', '') +
    '<div class="tile s12"><div class="erp-scroll"><table class="erp-tbl erp-esc"><thead><tr><th>Funcionário</th>' + [1, 2, 3, 4, 5, 6].map(function (d) { return '<th>' + ERP_DIAS[d] + '</th>'; }).join('') + '</tr></thead><tbody>' + L.map(function (s) { var r = erpRng('esc' + s.id); return '<tr><td><b>' + esc(s.nome) + '</b><small>' + esc(s.cargo) + (S.gyms.length > 1 ? ' · ' + esc(erpGymName(s.gym)) : '') + '</small></td>' + [1, 2, 3, 4, 5, 6].map(function (d) { var aulas = S.d[s.gym].aulasG.filter(function (a) { return a.prof === s.nome && a.dia === d; }).length, t = r() < 0.2 ? '' : T[Math.floor(r() * 3)]; return '<td>' + (t ? '<span class="erp-shift">' + t + (aulas ? ' · ' + aulas + ' aula' + (aulas > 1 ? 's' : '') : '') + '</span>' : '<small>folga</small>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div></div>';
}
function erpPonto() {
  var S = erpS3(), L = erpStaffAll(S), P = []; S.gyms.forEach(function (g) { S.d[g.id].ponto.forEach(function (p) { P.push(p); }); });
  return '<div class="bento">' + erpHead('Equipe', 'Ponto', 'Registro de entrada e saída da equipe hoje.', '') +
    '<div class="tile s12">' + erpT(['Funcionário', 'Entrada', 'Saída', 'Horas', ''], L.map(function (s) { var me1 = P.filter(function (p) { return p.staff === s.id; }).sort(function (a, b) { return a.t - b.t; }), e = me1.filter(function (p) { return p.tipo === 'entrada'; })[0], sa = me1.filter(function (p) { return p.tipo === 'saida'; }).pop(); var h = e ? ((sa ? sa.t : Date.now()) - e.t) / 36e5 : 0; return erpTr(['<b>' + esc(s.nome) + '</b><small>' + esc(s.cargo) + '</small>', e ? erpHora(e.t) : '—', sa ? erpHora(sa.t) : e ? '<span class="erp-st ok">trabalhando</span>' : '—', e ? h.toFixed(1).replace('.', ',') + ' h' : '—', !e ? erpBtn('Registrar entrada', 'data-erpponto="' + s.id + '" data-v="entrada"', true) : !sa ? erpBtn('Registrar saída', 'data-erpponto="' + s.id + '" data-v="saida"') : '']); })) + '</div></div>';
}
function erpComis(S, s) {
  var d = S.d[s.gym], c = 0, it = [];
  if (s.cargo === 'Professor') { var p = d.personais.filter(function (x) { return x.prof === s.nome; })[0]; if (p) { var u = p.alunos.reduce(function (t, x) { return t + x.usadas; }, 0); c += u * 45; it.push(u + ' aulas de personal × R$ 45'); } var ag = d.aulasG.filter(function (a) { return a.prof === s.nome; }).length * 4; c += ag * 30; it.push(ag + ' aulas coletivas no mês × R$ 30'); }
  if (s.cargo === 'Vendas' || s.cargo === 'Gerente') { var m = d.leads.filter(function (l) { return l.etapa === 'matriculado'; }).length; c += m * (s.cargo === 'Vendas' ? 40 : 15); it.push(m + ' matrículas × ' + (s.cargo === 'Vendas' ? 'R$ 40' : 'R$ 15')); }
  return { v: c, it: it };
}
function erpComissoes() {
  var S = erpS3(), L = erpStaffAll(S).map(function (s) { return { s: s, c: erpComis(S, s) }; }).filter(function (x) { return x.c.v > 0; }).sort(function (a, b) { return b.c.v - a.c.v; });
  return '<div class="bento">' + erpHead('Equipe', 'Comissões', 'Calculadas sozinhas a partir das aulas dadas, do personal e das matrículas fechadas. Regras de exemplo.', '') +
    '<div class="tile s12">' + erpT(['Funcionário', 'Base do cálculo', 'Comissão do mês'], L.map(function (x) { return erpTr(['<b>' + esc(x.s.nome) + '</b><small>' + esc(x.s.cargo) + '</small>', esc(x.c.it.join(' · ')), '<b>' + erpBRL(x.c.v) + '</b>']); })) + '</div></div>';
}
function erpFolha() {
  var S = erpS3(), L = erpStaffAll(S).map(function (s) { var c = erpComis(S, s).v; return { s: s, c: c, t: s.base + c }; });
  return '<div class="bento">' + erpHead('Equipe', 'Folha simplificada', 'Resumo do mês por pessoa para mandar ao contador. Encargos e descontos ficam com a contabilidade.', '') +
    erpKpi('Total da folha', erpBRL(L.reduce(function (s, x) { return s + x.t; }, 0)), L.length + ' pessoas') + erpKpi('Salários base', erpBRL(L.reduce(function (s, x) { return s + x.s.base; }, 0)), 'fixo') + erpKpi('Comissões', erpBRL(L.reduce(function (s, x) { return s + x.c; }, 0)), 'variável', 'ok') + erpKpi('Fechamento', 'dia 5', 'próximo mês') +
    '<div class="tile s12">' + erpT(['Funcionário', 'Base', 'Comissões', 'Total'], L.map(function (x) { return erpTr(['<b>' + esc(x.s.nome) + '</b><small>' + esc(x.s.cargo) + (S.gyms.length > 1 ? ' · ' + esc(erpGymName(x.s.gym)) : '') + '</small>', erpBRL(x.s.base), erpBRL(x.c), '<b>' + erpBRL(x.t) + '</b>']); })) + '</div></div>';
}

// ---------- Loja ----------
function erpProdAll(S) { var L = []; S.gyms.forEach(function (g) { S.d[g.id].produtos.forEach(function (p) { p.gym = g.id; L.push(p); }); }); return L; }
function erpProdutos() {
  var S = erpS3(), L = erpProdAll(S);
  return '<div class="bento">' + erpHead('Loja', 'Produtos', 'O que a academia vende no balcão e na loja do app, com preço, custo e margem.', erpBtn('Novo produto', 'data-erpnew="prod"', true)) +
    '<div class="tile s12">' + erpT(['Produto', 'Categoria', 'Preço', 'Custo', 'Margem', 'Estoque', S.gyms.length > 1 ? 'Academia' : ''], L.map(function (p) { return erpTr(['<b>' + esc(p.nome) + '</b>', esc(p.cat), erpBRL(p.preco), erpBRL(p.custo), Math.round(((p.preco - p.custo) / p.preco) * 100) + '%', p.est <= p.min ? '<span class="erp-st bad">' + p.est + '</span>' : String(p.est), S.gyms.length > 1 ? esc(erpGymName(p.gym)) : '']); })) + '</div></div>';
}
function erpPedidos() {
  var S = erpS3(), L = []; S.gyms.forEach(function (g) { S.d[g.id].pedidos.forEach(function (p) { p.gym = g.id; L.push(p); }); }); L.sort(function (a, b) { return b.t - a.t; });
  var P = erpProdAll(S), lab = { novo: ['warn', 'Novo'], separado: ['mut', 'Separado'], entregue: ['ok', 'Entregue'] };
  return '<div class="bento">' + erpHead('Loja', 'Pedidos', 'Pedidos feitos pela loja do app Gravity para retirar na recepção.', '') +
    erpKpi('Novos', String(L.filter(function (p) { return p.st === 'novo'; }).length), 'separar', 'warn') + erpKpi('Prontos', String(L.filter(function (p) { return p.st === 'separado'; }).length), 'esperando retirada') + erpKpi('Entregues', String(L.filter(function (p) { return p.st === 'entregue'; }).length), 'esta semana', 'ok') + erpKpi('Vendido', erpBRL(L.reduce(function (s, p) { return s + p.total; }, 0)), 'pela loja do app') +
    '<div class="tile s12">' + erpT(['Pedido', 'Aluno', 'Itens', 'Total', 'Pagamento', 'Situação', ''], L.map(function (p) { var a = erpFind(S.alunos, p.aluno); return erpTr([erpData(p.t) + ' ' + erpHora(p.t), esc(a ? a.nome : ''), p.itens.map(function (i) { var pr = erpFind(P, i.prod); return i.q + '× ' + esc(pr ? pr.nome : ''); }).join(', '), erpBRL(p.total), esc(p.pag), '<span class="erp-st ' + lab[p.st][0] + '">' + lab[p.st][1] + '</span>', p.st === 'novo' ? erpBtn('Marcar separado', 'data-erpped="' + p.id + '" data-v="separado"') : p.st === 'separado' ? erpBtn('Entregue', 'data-erpped="' + p.id + '" data-v="entregue"', true) : '']); })) + '</div></div>';
}
function erpEstoque() {
  var S = erpS3(), L = erpProdAll(S).sort(function (a, b) { return a.est - b.est; });
  return '<div class="bento">' + erpHead('Loja', 'Estoque', 'Quantidade de cada produto e aviso quando chega no mínimo.', '') +
    '<div class="tile s12">' + erpT(['Produto', 'Em estoque', 'Mínimo', 'Situação', 'Fornecedor', ''], L.map(function (p) { return erpTr(['<b>' + esc(p.nome) + '</b>' + (S.gyms.length > 1 ? '<small>' + esc(erpGymName(p.gym)) + '</small>' : ''), String(p.est), String(p.min), p.est <= p.min ? '<span class="erp-st bad">Repor</span>' : '<span class="erp-st ok">Ok</span>', esc(p.forn), erpBtn('Entrada de 12', 'data-erprepor="' + p.id + '"') + ' ' + erpBtn('Baixa de 1', 'data-erpbaixaest="' + p.id + '"')]); })) + '</div></div>';
}
function erpForn() {
  var S = erpS3(), F = S.d[S.gyms[0].id].forn, P = erpProdAll(S);
  return '<div class="bento">' + erpHead('Loja', 'Fornecedores', 'Quem abastece a loja e o que está faltando de cada um.', '') +
    F.map(function (f) { var falta = P.filter(function (p) { return p.forn === f[0] && p.est <= p.min; }); return '<div class="tile s4 erp-plan"><h3>' + esc(f[0]) + '</h3><small>' + esc(f[1]) + ' · ' + esc(f[2]) + '</small><ul>' + (falta.map(function (p) { return '<li>Repor ' + esc(p.nome) + ' (' + p.est + ')</li>'; }).join('') || '<li>Nada faltando</li>') + '</ul>' + (falta.length ? erpBtn('Gerar pedido de compra', 'data-erpcompra="' + esc(f[0]) + '"', true) : '') + '</div>'; }).join('') + '</div>';
}

// ---------- Rede (Sinapse) ----------
function erpGymKpis(g) { var d = erpGD3(g), at = d.contratos.filter(function (c) { return c.status === 'ativo' || c.status === 'atrasado'; }).length, o = erpDREmes([g], 1), N = d.nps, pro = N.filter(function (n) { return n.nota >= 9; }).length, det = N.filter(function (n) { return n.nota <= 6; }).length; return { at: at, rec: o.rec, res: o.res, mg: o.mg, nps: Math.round(((pro - det) / Math.max(1, N.length)) * 100), ret: (d.contratos.filter(function (c) { return c.status !== 'cancelado'; }).length / Math.max(1, d.contratos.length)) * 100, ck: d.checkHoje }; }
function erpRede() {
  var G = erpGyms(), K = G.map(function (g) { return [g, erpGymKpis(g)]; }), sum = function (k) { return K.reduce(function (s, x) { return s + x[1][k]; }, 0); };
  return '<div class="bento">' + erpHead('Ecossistema', 'Visão da rede', 'Todas as academias do Grupo Sinapse juntas. Mês fechado anterior.', '') +
    erpKpi('Academias', String(G.length), 'ativas na rede') + erpKpi('Alunos ativos', String(sum('at')), 'somando todas') + erpKpi('Receita da rede', erpBRL(sum('rec')), 'mês passado') + erpKpi('Resultado da rede', erpBRL(sum('res')), 'mês passado', sum('res') >= 0 ? 'ok' : 'bad') +
    '<div class="tile s12">' + erpT(['Academia', 'Alunos ativos', 'Receita', 'Resultado', 'Margem', 'NPS', 'Retenção', ''], K.map(function (x) { var k = x[1]; return erpTr(['<b>' + esc(x[0].nome) + '</b>', String(k.at), erpBRL(k.rec), erpBRL(k.res), k.mg.toFixed(1).replace('.', ',') + '%', String(k.nps), k.ret.toFixed(0) + '%', erpBtn('Ver academia', 'data-erpctxgo="' + x[0].id + '"')]); })) + '</div></div>';
}
function erpRanking() {
  var G = erpGyms(), K = G.map(function (g) { return [g, erpGymKpis(g)]; }), M = [['at', 'Alunos ativos', String], ['mg', 'Margem', function (v) { return v.toFixed(1).replace('.', ',') + '%'; }], ['nps', 'NPS', String], ['ret', 'Retenção', function (v) { return v.toFixed(0) + '%'; }], ['ck', 'Entradas hoje', String]];
  return '<div class="bento">' + erpHead('Ecossistema', 'Ranking de unidades', 'Quem lidera em cada indicador. Serve para copiar o que funciona de uma academia para outra.', '') +
    M.map(function (m) { var L = K.slice().sort(function (a, b) { return b[1][m[0]] - a[1][m[0]]; }); return '<div class="tile s4 erp-plan"><h3>' + m[1] + '</h3><ol class="erp-rank">' + L.map(function (x, i) { return '<li class="' + (i === 0 ? 'top' : '') + '"><span>' + esc(x[0].nome) + '</span><b>' + m[2](x[1][m[0]]) + '</b></li>'; }).join('') + '</ol></div>'; }).join('') + '</div>';
}
function erpMulti() {
  var G = erpGyms(), R = [];
  G.forEach(function (g) { var d = erpGD3(g); d.multi.forEach(function (id) { var a = erpFind(d.alunos, id); if (!a) return; G.filter(function (o) { return o.id !== g.id; }).forEach(function (o) { var v = Math.floor(erpRng(id + o.id)() * 6) + 1; R.push(erpTr(['<b>' + esc(a.nome) + '</b><small>matrícula na ' + esc(g.nome) + '</small>', esc(o.nome), v + ' visitas no mês', erpBRL(v * 12), erpBtn('Tirar acesso', 'data-erpmulti="' + g.id + '|' + id + '"')])); }); }); });
  return '<div class="bento">' + erpHead('Ecossistema', 'Aluno multiunidade', 'Alunos com plano que dá acesso a outras academias da rede. Cada visita gera um repasse para quem recebeu o aluno.', '') +
    '<div class="tile s12">' + erpT(['Aluno', 'Visitou', 'Uso', 'Repasse (R$ 12/visita)', ''], R, 'Nenhum aluno multiunidade.') + '</div></div>';
}
function erpRoyal() {
  var G = erpGyms();
  return '<div class="bento">' + erpHead('Ecossistema', 'Royalties e cobrança', 'O que cada academia paga ao Grupo Sinapse: mensalidade do sistema e percentual sobre a receita (valores de exemplo).', '') +
    '<div class="tile s12">' + erpT(['Academia', 'Mensalidade do sistema', '% sobre receita', 'Receita base', 'Total do mês', 'Vencimento', 'Situação', ''], G.map(function (g) { var d = erpGD3(g), k = erpGymKpis(g), tot = d.royal.mensal + (k.rec * d.royal.pct) / 100; return erpTr(['<b>' + esc(g.nome) + '</b>', erpBRL(d.royal.mensal), String(d.royal.pct).replace('.', ',') + '%', erpBRL(k.rec), '<b>' + erpBRL(tot) + '</b>', erpData(d.royal.venc), d.royal.status === 'pago' ? erpSt('pago') : erpSt('aberto'), d.royal.status === 'pago' ? '' : erpBtn('Marcar pago', 'data-erproyal="' + g.id + '"')]); })) + '</div></div>';
}

// ---------- formulários e ações da entrega 3 ----------
var erpForm2 = erpForm;
erpForm = function (kind, extra) {
  var S = erpS3(), F = function (t, f, kind2) { erpModal('<form data-erpform="' + kind2 + '"><div class="mh"><h3>' + t + '</h3><button type="button" class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody">' + f + '<div class="erp-err" hidden></div></div><div class="erp-acts end"><button type="button" class="btn" data-ovx>Cancelar</button><button class="btn pri" type="submit">Salvar</button></div></form>'); };
  if (kind === 'aval') return F('Nova avaliação física', erpField('Aluno', '<select class="inp" name="aluno">' + S.alunos.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome); }).map(function (a) { return '<option value="' + a.id + '"' + (extra && extra.aluno === a.id ? ' selected' : '') + '>' + esc(a.nome) + '</option>'; }).join('') + '</select>') + '<div class="erp-grid2">' + erpField('Peso (kg)', '<input class="inp" name="peso" inputmode="decimal" required>') + erpField('% de gordura', '<input class="inp" name="gordura" inputmode="decimal" required>') + erpField('Massa muscular (kg)', '<input class="inp" name="musculo" inputmode="decimal">') + erpField('Cintura (cm)', '<input class="inp" name="cintura" inputmode="decimal">') + '</div>', 'aval');
  if (kind === 'staff') return F('Novo funcionário', erpGymSelect() + erpField('Nome', '<input class="inp" name="nome" required>') + '<div class="erp-grid2">' + erpField('Função', '<select class="inp" name="cargo"><option>Professor</option><option>Recepção</option><option>Vendas</option><option>Gerente</option><option>Financeiro</option><option>Limpeza</option></select>') + erpField('Salário base (R$)', '<input class="inp" name="base" inputmode="decimal">') + erpField('Telefone', '<input class="inp" name="tel">') + '</div><p class="note">O convite de acesso ao ERP vai pelo e-mail, com o perfil da função.</p>', 'staff');
  if (kind === 'prod') return F('Novo produto', erpGymSelect() + erpField('Nome', '<input class="inp" name="nome" required>') + '<div class="erp-grid2">' + erpField('Categoria', '<select class="inp" name="cat"><option>Suplementos</option><option>Bebidas</option><option>Lanches</option><option>Acessórios</option><option>Roupas</option></select>') + erpField('Preço (R$)', '<input class="inp" name="preco" inputmode="decimal" required>') + erpField('Custo (R$)', '<input class="inp" name="custo" inputmode="decimal">') + erpField('Estoque inicial', '<input class="inp" name="est" inputmode="numeric" value="0">') + '</div>', 'prod');
  if (kind === 'aulaG') return F('Nova aula coletiva', erpGymSelect() + '<div class="erp-grid2">' + erpField('Modalidade', '<input class="inp" name="mod" required placeholder="Ex.: Spinning">') + erpField('Vagas', '<input class="inp" name="cap" inputmode="numeric" value="20">') + erpField('Dia', '<select class="inp" name="dia">' + [1, 2, 3, 4, 5, 6].map(function (d) { return '<option value="' + d + '">' + ERP_DIAS[d] + '</option>'; }).join('') + '</select>') + erpField('Hora', '<select class="inp" name="hora">' + [6, 7, 8, 9, 10, 12, 17, 18, 19, 20, 21].map(function (h) { return '<option value="' + h + '">' + h + 'h</option>'; }).join('') + '</select>') + '</div>' + erpField('Professor', '<input class="inp" name="prof" required>'), 'aulaG');
  if (kind === 'meta') { var g = erpCtx(), m = erpGD3(g).metas; return F('Mudar meta · ' + esc(g.nome), '<input type="hidden" name="k" value="' + extra.k + '">' + erpField('Nova meta', '<input class="inp" name="v" inputmode="decimal" value="' + m[extra.k] + '" required>'), 'meta'); }
  if (kind === 'contato') return F('Registrar contato', '<input type="hidden" name="aluno" value="' + extra.aluno + '">' + erpField('Como foi', '<select class="inp" name="txt"><option>Liguei, vai voltar esta semana</option><option>Mensagem no WhatsApp, sem resposta</option><option>Ofereci trancar o plano</option><option>Agendei avaliação</option><option>Não quer continuar</option></select>'), 'contato');
  return erpForm2(kind, extra);
};
var erpSubmit2 = erpSubmit;
erpSubmit = function (form) {
  var kind = form.dataset.erpform; if (['aval', 'staff', 'prod', 'aulaG', 'meta', 'contato'].indexOf(kind) < 0) return erpSubmit2(form);
  var v = {}, err = form.querySelector('.erp-err'), S = erpS3(), now = Date.now(), num = function (x) { return Number(String(x || '').replace(',', '.')); };
  Array.prototype.forEach.call(form.elements, function (e) { if (e.name) v[e.name] = (e.value || '').trim(); });
  var fail = function (m) { err.textContent = m; err.hidden = false; };
  if (kind === 'aval') { var a = erpFind(S.alunos, v.aluno); if (!(num(v.peso) > 0) || !(num(v.gordura) > 0)) return fail('Preencha peso e gordura.'); erpGD3({ id: a.gym }).aval.push({ id: erpNewId(a.gym, 'av'), aluno: a.id, t: now, peso: num(v.peso), gordura: num(v.gordura), musculo: num(v.musculo) || 0, cintura: num(v.cintura) || 0, prof: (me && (me.displayName || '').split(' ')[0]) || 'Equipe', bio: false }); }
  if (kind === 'staff') { if (!v.nome) return fail('Preencha o nome.'); var pf = { Professor: 'professor', 'Recepção': 'recepcao', Vendas: 'vendas', Gerente: 'gerente', Financeiro: 'financeiro', Limpeza: 'sem acesso' }; erpGD3({ id: v.gym }).staff.push({ id: erpNewId(v.gym, 'st'), nome: v.nome, cargo: v.cargo, perfil: pf[v.cargo], base: num(v.base) || 0, tel: v.tel, admissao: now }); }
  if (kind === 'prod') { if (!v.nome || !(num(v.preco) > 0)) return fail('Preencha nome e preço.'); erpGD3({ id: v.gym }).produtos.push({ id: erpNewId(v.gym, 'pr'), nome: v.nome, cat: v.cat, preco: num(v.preco), custo: num(v.custo) || 0, est: Number(v.est) || 0, min: 5, forn: 'Distribuidora Fit' }); }
  if (kind === 'aulaG') { if (!v.mod || !v.prof) return fail('Preencha modalidade e professor.'); erpGD3({ id: v.gym }).aulasG.push({ id: erpNewId(v.gym, 'ag'), dia: Number(v.dia), hora: Number(v.hora), mod: v.mod, cap: Number(v.cap) || 20, prof: v.prof, sala: 'Sala multiuso', insc: [], espera: [], pres: {} }); ERP_UI.dia = Number(v.dia); }
  if (kind === 'meta') { if (!(num(v.v) > 0)) return fail('Informe um número.'); erpGD3(erpCtx()).metas[v.k] = num(v.v); }
  if (kind === 'contato') { var al = erpFind(S.alunos, v.aluno); erpGD3({ id: al.gym }).contatos[al.id] = { t: now, txt: v.txt }; }
  erpSave(); closeOv(); render();
};
document.addEventListener('click', function (e) {
  var t = e.target.closest('[data-erpdia],[data-erpaula],[data-erppres],[data-erpsai],[data-erppromo],[data-erpzf],[data-erpbaixa],[data-erpsala],[data-erpcontato],[data-erpnpsenv],[data-erpcanc],[data-erpevo],[data-erpanam],[data-erpatest],[data-erpponto],[data-erpped],[data-erprepor],[data-erpbaixaest],[data-erpcompra],[data-erpmulti],[data-erproyal],[data-erpmeta]'); if (!t) return;
  var d = t.dataset, S = erpS3(), now = Date.now(), findAula = function (id) { var r = null; S.each('aulasG', function (x) { if (x.id === id) r = x; }); return r; }, done = function (m) { erpSave(); if (m) erpToast(m); render(); };
  if (d.erpdia) { ERP_UI.dia = Number(d.erpdia); return render(); }
  if (d.erpaula) return erpAulaModal(d.erpaula);
  if (d.erppres) { var a = findAula(d.erppres); a.pres[d.al] = d.v; if (d.v === 'falta') { var gd = S.d[erpFind(S.alunos, d.al).gym]; gd.faltas[d.al] = (gd.faltas[d.al] || 0) + 1; } erpSave(); return erpAulaModal(a.id); }
  if (d.erpsai) { var a2 = findAula(d.erpsai); a2.insc = a2.insc.filter(function (x) { return x !== d.al; }); erpSave(); return erpAulaModal(a2.id); }
  if (d.erppromo) { var a3 = findAula(d.erppromo); a3.espera = a3.espera.filter(function (x) { return x !== d.al; }); a3.insc.push(d.al); erpSave(); erpToast('Aluno avisado pelo app: ganhou a vaga.'); return erpAulaModal(a3.id); }
  if (d.erpzf) { delete S.d[erpFind(S.alunos, d.erpzf).gym].faltas[d.erpzf]; return done(); }
  if (d.erpbaixa) { var p = d.erpbaixa.split('|'), pp = S.d[p[0]].personais.filter(function (x) { return x.prof === p[1]; })[0].alunos[Number(p[2])]; pp.usadas++; return done('Aula registrada.'); }
  if (d.erpsala) { var q = d.erpsala.split('|'), sl = S.d[q[0]].salas.filter(function (x) { return x.id === q[1]; })[0]; sl.reservas.push({ t: now }); return done('Horário reservado (modelo de exemplo).'); }
  if (d.erpcontato) return erpForm('contato', { aluno: d.erpcontato });
  if (d.erpnpsenv) return erpToast('Pesquisa enviada pelo app para os alunos ativos (modelo de exemplo).');
  if (d.erpcanc) { S.each('cancel', function (c) { if (c.id === d.erpcanc) { c.st = d.v; if (d.v === 'cancelado') { var ct = erpContratoDe(S, c.aluno); if (ct) ct.status = 'cancelado'; } } }); return done(d.v === 'revertido' ? 'Ótimo, aluno ficou.' : 'Cancelamento registrado.'); }
  if (d.erpevo) return erpEvo(d.erpevo);
  if (d.erpanam) return erpToast('Questionário enviado pelo app.');
  if (d.erpatest) { S.d[erpFind(S.alunos, d.erpatest).gym].atest[d.erpatest] = now + 365 * 864e5; return done('Atestado atualizado.'); }
  if (d.erpponto) { var sf = erpStaffAll(S).filter(function (x) { return x.id === d.erpponto; })[0]; S.d[sf.gym].ponto.push({ staff: sf.id, t: now, tipo: d.v }); return done('Ponto registrado.'); }
  if (d.erpped) { S.each('pedidos', function (x) { if (x.id === d.erpped) x.st = d.v; }); return done(d.v === 'entregue' ? 'Pedido entregue.' : 'Aluno avisado: pedido pronto para retirar.'); }
  if (d.erprepor) { erpProdAll(S).forEach(function (x) { if (x.id === d.erprepor) x.est += 12; }); return done('Entrada de 12 unidades.'); }
  if (d.erpbaixaest) { erpProdAll(S).forEach(function (x) { if (x.id === d.erpbaixaest && x.est > 0) x.est -= 1; }); return done(); }
  if (d.erpcompra) return erpToast('Pedido de compra gerado para ' + d.erpcompra + ' (modelo de exemplo).');
  if (d.erpmulti) { var m = d.erpmulti.split('|'); S.d[m[0]].multi = S.d[m[0]].multi.filter(function (x) { return x !== m[1]; }); return done('Acesso multiunidade removido.'); }
  if (d.erproyal) { S.d[d.erproyal].royal.status = 'pago'; return done(); }
  if (d.erpmeta) return erpForm('meta', { k: d.erpmeta });
}, true);
document.addEventListener('change', function (e) {
  var el = e.target;
  if (el.matches('[data-erpregua]') && erpCtx()) { erpGD3(erpCtx()).reguasOn[el.dataset.erpregua] = el.checked; erpSave(); render(); }
  if (el.matches('[data-erpoferta]') && el.value) { var S = erpS3(); S.each('cancel', function (c) { if (c.id === el.dataset.erpoferta) c.oferta = el.value; }); erpSave(); render(); }
  if (el.matches('[data-erpwod]') && erpCtx()) { erpGD3(erpCtx()).wod[el.dataset.erpwod] = el.value; erpSave(); erpToast('WOD salvo.'); }
});

// =====================================================================
// Firestore do ERP (17/12, regra v8). Fora do modo demonstração, com a regra aplicada, os dados principais de
// cada academia ficam em gyms/{id}/erp_alunos, erp_leads, erp_planos, erp_contratos e erp_financeiro
// (contas, lançamentos do caixa e o estado do caixa). Sem a regra (ou sem login), o ERP segue com os dados de exemplo.
// O resto (agenda, retenção, saúde, equipe, loja) ainda fica só neste navegador até a próxima etapa.
// =====================================================================
var ERP_FS = { state: 'exemplo', last: {}, busy: false };
var ERP_COLS = { alunos: 'erp_alunos', leads: 'erp_leads', planos: 'erp_planos', contratos: 'erp_contratos' };
function erpFsOn() { return typeof DEMO !== 'undefined' && !DEMO && typeof db !== 'undefined' && db && ERP_FS.state === 'real'; }
function erpEmptyGym() {
  var d = { real: true, planos: [], alunos: [], contratos: [], leads: [], aulas: [], checkHoje: 0, contas: [], mov: [], caixa: { aberto: false, abertura: 0, troco: 0 }, agreg: { wellhub: 0, totalpass: 0, valorVisita: 0 }, checkins: [], regras: { diasAtraso: 5, horarioPlano: true, exame: false, liberados: {} }, cap: 150, v2: 3 };
  Object.assign(d, { staff: [], aulasG: [], faltas: {}, wod: { data: '', nome: '', txt: '', res: [] }, personais: [], salas: [], aval: [], anam: {}, atest: {}, ponto: [], produtos: [], pedidos: [], forn: [], nps: [], cancel: [], contatos: {}, reguasOn: {}, metas: { matriculas: 1, receita: 1, retencao: 90, checkins: 1 }, royal: { mensal: 0, pct: 0, status: 'pago', venc: Date.now() }, multi: [], v3: 3 });
  return d;
}
function erpFsDocs(d) { // caminho -> registro, para comparar o que mudou
  var o = {};
  Object.keys(ERP_COLS).forEach(function (k) { (d[k] || []).forEach(function (x) { if (x.id) o[ERP_COLS[k] + '/' + x.id] = x; }); });
  (d.contas || []).forEach(function (x) { if (x.id) o['erp_financeiro/conta-' + x.id] = Object.assign({ kind: 'conta' }, x); });
  (d.mov || []).forEach(function (x) { if (x.id) o['erp_financeiro/mov-' + x.id] = Object.assign({ kind: 'mov' }, x); });
  o['erp_financeiro/caixa'] = Object.assign({ kind: 'caixa' }, d.caixa || {});
  return o;
}
function erpFsSnap(gid, d) { var L = {}, m = erpFsDocs(d); Object.keys(m).forEach(function (p) { L[p] = JSON.stringify(m[p]); }); ERP_FS.last[gid] = L; }
async function erpFsLoad() {
  if (typeof DEMO === 'undefined' || DEMO || typeof db === 'undefined' || !db || ERP_FS.busy) return;
  ERP_FS.busy = true; ERP_FS.state = 'carregando';
  try {
    if (!GY && typeof loadGyms === 'function') await loadGyms();
    var gs = (GY || []).filter(function (g) { return g && g.id; });
    if (!gs.length) throw new Error('sem academias');
    var base = erpDB(), out = {};
    for (var i = 0; i < gs.length; i++) {
      var g = gs[i], ref = db.collection('gyms').doc(g.id), d = erpEmptyGym();
      var cols = Object.keys(ERP_COLS);
      var snaps = await Promise.all(cols.map(function (k) { return ref.collection(ERP_COLS[k]).get(); }).concat([ref.collection('erp_financeiro').get()]));
      cols.forEach(function (k, j) { d[k] = snaps[j].docs.map(function (s) { return Object.assign({ id: s.id }, s.data()); }); });
      snaps[cols.length].docs.forEach(function (s) { var v = s.data(); if (v.kind === 'conta') d.contas.push(v); else if (v.kind === 'mov') d.mov.push(v); else if (v.kind === 'caixa') d.caixa = v; });
      var keep = base.gyms[g.id] && base.gyms[g.id].real ? base.gyms[g.id] : null; // o que ainda é só local
      if (keep) ['staff', 'aulasG', 'faltas', 'wod', 'personais', 'salas', 'aval', 'anam', 'atest', 'ponto', 'produtos', 'pedidos', 'forn', 'nps', 'cancel', 'contatos', 'reguasOn', 'metas', 'royal', 'multi', 'checkins', 'regras', 'cap', 'agreg', 'aulas'].forEach(function (k) { if (keep[k] !== undefined) d[k] = keep[k]; });
      out[g.id] = d; erpFsSnap(g.id, d);
    }
    ERPDB_CACHE = { v: 1, gyms: out, real: true }; ERP_KEY = 'erp-real-v1';
    ERP_FS.state = 'real';
  } catch (e) {
    ERP_FS.state = e && e.code === 'permission-denied' ? 'sem-regra' : 'exemplo';
  }
  ERP_FS.busy = false;
  if (typeof render === 'function') render();
}
function erpFsPush() {
  if (!erpFsOn()) return;
  var D = erpDB(), b = db.batch(), n = 0;
  Object.keys(D.gyms).forEach(function (gid) {
    var d = D.gyms[gid], now = erpFsDocs(d), L = ERP_FS.last[gid] || {}, ref = db.collection('gyms').doc(gid);
    Object.keys(now).forEach(function (p) { var j = JSON.stringify(now[p]); if (L[p] !== j) { var c = p.split('/'); b.set(ref.collection(c[0]).doc(c[1]), JSON.parse(j)); n++; } });
    Object.keys(L).forEach(function (p) { if (!now[p]) { var c = p.split('/'); b.delete(ref.collection(c[0]).doc(c[1])); n++; } });
    erpFsSnap(gid, d);
  });
  if (n) b.commit().catch(function (e) { ERP_FS.state = e && e.code === 'permission-denied' ? 'sem-regra' : ERP_FS.state; erpToast('Não salvou no Firebase: ' + (e.code === 'permission-denied' ? 'falta aplicar a regra v8' : (e.code || e.message))); });
}
// liga no salvar e no aviso do topo
var erpSaveLocal = erpSave;
erpSave = function () { erpSaveLocal(); erpFsPush(); };
var erpGymDataLocal = erpGymData;
erpGymData = function (g) { var D = erpDB(); if (D.real) { if (!D.gyms[g.id]) { D.gyms[g.id] = erpEmptyGym(); erpSnapSafe(g.id); } return D.gyms[g.id]; } return erpGymDataLocal(g); };
function erpSnapSafe(gid) { try { erpFsSnap(gid, erpDB().gyms[gid]); } catch (e) { /* segue */ } }
erpExemplo = function () {
  if (ERP_FS.state === 'exemplo' && !ERP_FS.tried && typeof me !== 'undefined' && me && typeof DEMO !== 'undefined' && !DEMO) { ERP_FS.tried = true; setTimeout(erpFsLoad, 0); }
  if (ERP_FS.state === 'real') return '<span class="erp-demo ok">Dados reais · Firebase</span>';
  if (ERP_FS.state === 'carregando') return '<span class="erp-demo">Carregando do Firebase…</span>';
  if (ERP_FS.state === 'sem-regra') return '<span class="erp-demo warn" title="Aplique a regra v8 do Firestore (docs/COWORK-REGRA-PAINEL.md)">Dados de exemplo · falta a regra v8</span>';
  return '<span class="erp-demo">Dados de exemplo</span>';
};
var erpNewIdLocal = erpNewId;
erpNewId = function (gymId, p) { return erpDB().real ? gymId + '-' + p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) : erpNewIdLocal(gymId, p); };
