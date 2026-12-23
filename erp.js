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

// =====================================================================
// Fiscal (21/12, SIMULADO): NFS-e no padrão nacional (mensalidades), NFC-e (loja), exportação contábil,
// impostos e certificado A1. Nada sai para o governo: o fluxo imita o que o servidor vai fazer
// (montar a DPS, assinar com o certificado, enviar ao Ambiente Nacional e guardar a chave de acesso).
// =====================================================================
var ERP_FX_ST = { autorizada: ['ok', 'Autorizada'], pendente: ['warn', 'A emitir'], processando: ['mut', 'Enviando…'], rejeitada: ['bad', 'Rejeitada'], cancelada: ['mut', 'Cancelada'] };
function erpFxChave(r) { var s = ''; for (var i = 0; i < 50; i++) s += Math.floor(r() * 10); return s; }
function erpFxCpf(r) { var s = ''; for (var i = 0; i < 11; i++) s += Math.floor(r() * 10); return s.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4'); }
function erpEnsureFx(g, d) {
  if (d.fx && d.fx.v === 2) return d;
  var r = erpRng('fx-' + g.id), now = Date.now(), DAY = 864e5, g2 = g.id === 'g2';
  var cfg = { razao: (g2 ? 'Gaviões Academia' : 'Iromberg Fitness') + ' Ltda (exemplo)', cnpj: g2 ? '12.345.678/0001-90' : '98.765.432/0001-10', im: g2 ? '1.234.567-8' : '8.765.432-1', cidade: 'Cidade Exemplo (padrão nacional)', regime: 'Simples Nacional', anexo: 'III', aliqISS: g2 ? 3 : 2.5, item: '06.04', itemTxt: 'Ginástica, dança, esportes, natação, artes marciais e demais atividades físicas', codNac: '060401', cnae: '9313-1/00', descPadrao: 'Mensalidade de academia — plano {plano} — competência {mes}', auto: true, ambiente: 'homologacao', serieNfce: 1,
    resp: { nome: g2 ? 'Marina Reis' : 'Otávio Prado', email: g2 ? 'financeiro@gavioes.exemplo' : 'financeiro@iromberg.exemplo', tel: '(11) 9' + Math.floor(1000 + r() * 8999) + '-' + Math.floor(1000 + r() * 8999) },
    cert: { titular: (g2 ? 'GAVIOES ACADEMIA LTDA' : 'IROMBERG FITNESS LTDA') + ':' + (g2 ? '12345678000190' : '98765432000110'), tipo: 'A1 (arquivo .pfx)', emissor: 'AC exemplo', validade: now + (g2 ? 290 : 24) * DAY, simulado: true },
    prodFiscal: { ncmSuplemento: '2106.90.30', ncmRoupa: '6109.10.00', cfop: '5.102', csosn: '102' } };
  var notas = [], num = g2 ? 1200 : 860, ref = new Date(); ref.setDate(1); ref.setMonth(ref.getMonth() - 2); var desde = ref.getTime();
  var cpfs = {}; d.alunos.forEach(function (a) { cpfs[a.id] = r() < 0.06 ? '' : erpFxCpf(r); });
  d.contratos.forEach(function (c) { c.parcelas.forEach(function (p, i) {
    if (p.status !== 'pago' || !p.pagoEm || p.pagoEm < desde) return;
    var semCpf = !cpfs[c.aluno], st = semCpf ? 'rejeitada' : (now - p.pagoEm < 2 * DAY && r() < 0.5 ? 'pendente' : 'autorizada');
    notas.push({ id: g.id + '-nf' + notas.length, num: st === 'autorizada' ? ++num : 0, tipo: 'nfse', aluno: c.aluno, cpf: cpfs[c.aluno], contrato: c.id, parcela: i, valor: p.valor, t: p.pagoEm + 36e5, st: st, chave: st === 'autorizada' ? erpFxChave(r) : '', motivo: semCpf ? 'E0312 — CPF do tomador não informado ou inválido' : '' });
  }); });
  (d.pedidos || []).concat([]).forEach(function () {});
  var nfc = g2 ? 300 : 140; for (var k = 0; k < (d.real || !d.alunos.length ? 0 : 9); k++) { var v = [9, 8, 39.9, 149.9, 89.9, 59.9][Math.floor(r() * 6)] * (1 + Math.floor(r() * 2)); notas.push({ id: g.id + '-nc' + k, num: ++nfc, tipo: 'nfce', aluno: r() < 0.5 ? d.alunos[Math.floor(r() * d.alunos.length)].id : '', cpf: '', valor: Math.round(v * 100) / 100, t: now - Math.floor(r() * 20) * DAY, st: 'autorizada', chave: erpFxChave(r).slice(0, 44), motivo: '', itens: k % 3 === 0 ? 'Whey 900 g' : k % 3 === 1 ? 'Isotônico, Barra de proteína' : 'Camiseta da academia' }); }
  d.fx = { v: 2, cfg: cfg, notas: notas, cpfs: cpfs, seq: num, seqNfce: nfc, log: [] };
  erpSave(); return d;
}
function erpFxGD(g) { var d = erpGymData(g); return erpEnsureFx(g, d); }
function erpFxAll() { var S = erpScope(), L = []; S.gyms.forEach(function (g) { var d = erpFxGD(g); d.fx.notas.forEach(function (n) { n.gym = g.id; L.push(n); }); }); S.notas = L; return S; }
function erpFxNome(S, id) { var a = id ? erpFind(S.alunos, id) : null; return a ? a.nome : 'Consumidor não identificado'; }
function erpFxFindNota(id) { var r = null; erpGyms().forEach(function (g) { erpFxGD(g).fx.notas.forEach(function (n) { if (n.id === id) r = { n: n, g: g }; }); }); return r; }
Object.assign(ERP_PAGES, { nf: function () { return erpFxNotas(); }, contabil: function () { return erpFxContabil(); }, impostos: function () { return erpFxImpostos(); }, certificado: function () { return erpFxCert(); } });
function erpFxBanner() { return '<div class="tile s12 erp-sim"><b>Emissão simulada.</b> As notas abaixo não vão para o governo. Quando o servidor estiver no ar e o certificado de cada academia for instalado, o mesmo fluxo passa a emitir de verdade (primeiro em homologação, depois em produção).</div>'; }
function erpFxNotas() {
  var S = erpFxAll(), tab = ERP_UI.fxTab || 'nfse', f = ERP_UI.fxSt || 'todas', mes = new Date(); mes.setDate(1); mes.setHours(0, 0, 0, 0);
  var L = S.notas.filter(function (n) { return n.tipo === tab; }), M = L.filter(function (n) { return n.t >= mes.getTime() && n.st === 'autorizada'; });
  var iss = 0; M.forEach(function (n) { var c = erpFxGD({ id: n.gym }).fx.cfg; iss += n.valor * c.aliqISS / 100; });
  var V = L.filter(function (n) { return f === 'todas' || n.st === f; }).sort(function (a, b) { var o = { rejeitada: 0, pendente: 1, processando: 1 }; return (o[a.st] !== undefined ? o[a.st] : 2) - (o[b.st] !== undefined ? o[b.st] : 2) || b.t - a.t; });
  var pend = L.filter(function (n) { return n.st === 'pendente'; }).length, rej = L.filter(function (n) { return n.st === 'rejeitada'; }).length;
  return '<div class="bento">' + erpHead('Fiscal', 'Notas fiscais', tab === 'nfse' ? 'Nota de serviço (NFS-e, padrão nacional) de cada mensalidade paga. Com a emissão automática ligada, a nota sai sozinha quando o pagamento entra.' : 'Nota do consumidor (NFC-e) das vendas da loja e do balcão.', erpBtn('Emitir nota avulsa', 'data-erpfxnova="' + tab + '"', true) + (pend ? erpBtn('Emitir ' + pend + ' pendente' + (pend > 1 ? 's' : ''), 'data-erpfxlote="1"') : '')) + erpFxBanner() +
    erpKpi('Emitidas no mês', String(M.length), tab === 'nfse' ? 'notas de serviço' : 'notas da loja', 'ok') + erpKpi('Valor no mês', erpBRL(M.reduce(function (s, n) { return s + n.valor; }, 0)), 'em notas autorizadas') + erpKpi(tab === 'nfse' ? 'ISS estimado' : 'Imposto estimado', erpBRL(tab === 'nfse' ? iss : M.reduce(function (s, n) { return s + n.valor; }, 0) * 0.04), tab === 'nfse' ? 'pelo Simples, informativo' : 'Simples, anexo I (informativo)') + erpKpi('Pedem atenção', String(pend + rej), rej + ' rejeitada' + (rej === 1 ? '' : 's') + ' · ' + pend + ' a emitir', rej ? 'bad' : '') +
    '<div class="tile s12"><div class="erp-tabs"><button class="' + (tab === 'nfse' ? 'on' : '') + '" data-erpfxtab="nfse">Mensalidades (NFS-e)</button><button class="' + (tab === 'nfce' ? 'on' : '') + '" data-erpfxtab="nfce">Loja (NFC-e)</button></div>' +
    '<div class="erp-chips" style="margin-top:12px">' + [['todas', 'Todas'], ['autorizada', 'Autorizadas'], ['pendente', 'A emitir'], ['rejeitada', 'Rejeitadas'], ['cancelada', 'Canceladas']].map(function (x) { var n = x[0] === 'todas' ? L.length : L.filter(function (y) { return y.st === x[0]; }).length; return '<button class="' + (f === x[0] ? 'on' : '') + '" data-erpfxst="' + x[0] + '">' + x[1] + ' <b>' + n + '</b></button>'; }).join('') + '</div>' +
    erpT(['Número', 'Data', tab === 'nfse' ? 'Aluno (tomador)' : 'Cliente', 'Valor', 'Situação', ''], V.map(function (n) { var s = ERP_FX_ST[n.st]; return erpTr([n.num ? '<b>' + n.num + '</b>' : '—', erpData(n.t), '<b>' + esc(erpFxNome(S, n.aluno)) + '</b>' + (n.motivo ? '<small class="bad">' + esc(n.motivo) + '</small>' : n.itens ? '<small>' + esc(n.itens) + '</small>' : '') + (S.gyms.length > 1 ? '<small>' + esc(erpGymName(n.gym)) + '</small>' : ''), erpBRL(n.valor), '<span class="erp-st ' + s[0] + '">' + s[1] + '</span>', n.st === 'autorizada' ? erpBtn('Ver nota', 'data-erpfxver="' + n.id + '"') + ' ' + erpBtn('Cancelar', 'data-erpfxcanc="' + n.id + '"') : n.st === 'pendente' ? erpBtn('Emitir agora', 'data-erpfxemit="' + n.id + '"', true) : n.st === 'rejeitada' ? erpBtn('Corrigir e reenviar', 'data-erpfxfix="' + n.id + '"', true) : n.st === 'cancelada' ? erpBtn('Ver nota', 'data-erpfxver="' + n.id + '"') : '']); }), 'Nenhuma nota aqui.') + '</div></div>';
}
function erpFxEmitir(ids) { // simula o servidor: DPS -> assinatura -> Ambiente Nacional -> chave
  var passos = ['Montando a DPS (declaração do serviço)', 'Assinando com o certificado A1 da academia', 'Enviando ao Ambiente Nacional da NFS-e', 'Nota autorizada, chave de acesso guardada'];
  erpModal('<div class="mh"><h3>Emitindo ' + ids.length + ' nota' + (ids.length > 1 ? 's' : '') + '</h3></div><div class="erp-mbody"><ol class="erp-steps">' + passos.map(function (p, i) { return '<li data-step="' + i + '">' + p + '</li>'; }).join('') + '</ol><p class="note">Simulação: o envio real acontece no servidor, nunca no navegador.</p></div>');
  var i = 0, tick = function () { var li = document.querySelector('.erp-steps li[data-step="' + i + '"]'); if (li) li.classList.add('done'); i++; if (i < passos.length) return setTimeout(tick, 450);
    var r = erpRng('emit' + Date.now()); ids.forEach(function (id) { var x = erpFxFindNota(id); if (!x) return; var fx = erpFxGD(x.g).fx; if (x.n.tipo === 'nfse') { fx.seq++; x.n.num = fx.seq; x.n.chave = erpFxChave(r); } else { fx.seqNfce++; x.n.num = fx.seqNfce; x.n.chave = erpFxChave(r).slice(0, 44); } x.n.st = 'autorizada'; x.n.motivo = ''; x.n.t = Date.now(); fx.log.push({ t: Date.now(), txt: 'Nota ' + x.n.num + ' autorizada (simulação)' }); });
    erpSave(); setTimeout(function () { closeOv(); render(); erpToast(ids.length > 1 ? ids.length + ' notas autorizadas (simulação).' : 'Nota autorizada (simulação). O aluno recebe o PDF por e-mail.'); }, 500); };
  setTimeout(tick, 350);
}
function erpFxVer(id) {
  var x = erpFxFindNota(id); if (!x) return; var n = x.n, c = erpFxGD(x.g).fx.cfg, S = erpScope(), a = erpFind(S.alunos, n.aluno), ct = n.contrato ? erpFind(S.contratos, n.contrato) : null, pl = ct ? erpFind(S.planos, ct.plano) : null, iss = n.valor * c.aliqISS / 100;
  var mes = new Date(n.t).toLocaleDateString('pt-BR', { month: '2-digit', year: 'numeric' }), desc = n.tipo === 'nfse' ? c.descPadrao.replace('{plano}', pl ? pl.nome : 'mensal').replace('{mes}', mes) : (n.itens || 'Venda balcão');
  var xml = n.tipo === 'nfse' ? '<NFSe versao="1.00"><infNFSe Id="NFS' + n.chave + '"><nNFSe>' + n.num + '</nNFSe><DPS><infDPS><prest><CNPJ>' + c.cnpj.replace(/\D/g, '') + '</CNPJ></prest><toma><CPF>' + (n.cpf || '').replace(/\D/g, '') + '</CPF></toma><serv><cTribNac>' + c.codNac + '</cTribNac><xDescServ>' + desc + '</xDescServ></serv><valores><vServ>' + n.valor.toFixed(2) + '</vServ><pAliq>' + c.aliqISS.toFixed(2) + '</pAliq></valores></infDPS></DPS></infNFSe><Signature>…</Signature></NFSe>' : '<NFe><infNFe Id="NFe' + n.chave + '"><ide><mod>65</mod><serie>' + c.serieNfce + '</serie><nNF>' + n.num + '</nNF></ide><total><vNF>' + n.valor.toFixed(2) + '</vNF></total></infNFe><Signature>…</Signature></NFe>';
  erpModal('<div class="mh"><div><h3>' + (n.tipo === 'nfse' ? 'NFS-e' : 'NFC-e') + ' nº ' + n.num + (n.st === 'cancelada' ? ' · CANCELADA' : '') + '</h3><div class="sub" style="margin:2px 0 0">Documento de exemplo — sem validade fiscal</div></div><button class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody"><div class="erp-danfse' + (n.st === 'cancelada' ? ' canc' : '') + '">' +
    '<div class="erp-grid2"><div><small>Prestador</small><b>' + esc(c.razao) + '</b><span>CNPJ ' + c.cnpj + ' · IM ' + c.im + '</span><span>' + esc(c.cidade) + '</span></div><div><small>' + (n.tipo === 'nfse' ? 'Tomador' : 'Consumidor') + '</small><b>' + esc(a ? a.nome : 'Consumidor não identificado') + '</b><span>' + (n.cpf ? 'CPF ' + n.cpf : 'CPF não informado') + '</span></div></div>' +
    '<div><small>' + (n.tipo === 'nfse' ? 'Serviço · item ' + c.item + ' (código nacional ' + c.codNac + ')' : 'Itens') + '</small><span>' + esc(desc) + '</span></div>' +
    '<div class="erp-grid2"><div><small>Valor</small><b>' + erpBRL(n.valor) + '</b></div><div><small>' + (n.tipo === 'nfse' ? 'ISS ' + String(c.aliqISS).replace('.', ',') + '% (Simples, recolhido no DAS)' : 'Tributos aproximados') + '</small><b>' + erpBRL(n.tipo === 'nfse' ? iss : n.valor * 0.04) + '</b></div></div>' +
    '<div><small>Chave de acesso</small><code>' + n.chave.replace(/(\d{4})/g, '$1 ').trim() + '</code></div><div class="erp-qr" aria-label="QR Code de consulta (exemplo)"></div><small>Emitida em ' + erpData(n.t) + ' ' + erpHora(n.t) + ' · ambiente: ' + (c.ambiente === 'producao' ? 'produção' : 'homologação (teste)') + '</small></div>' +
    '<details class="erp-xml"><summary>Ver XML (resumo)</summary><pre>' + esc(xml) + '</pre></details></div><div class="erp-acts end"><button class="btn" data-erpfxxml="' + n.id + '">Baixar XML</button><button class="btn" data-erpfxmail="' + n.id + '">Reenviar ao aluno</button><button class="btn pri" data-ovx>Fechar</button></div>', 'wide');
}
function erpFxCancelar(id) {
  var x = erpFxFindNota(id); if (!x) return;
  erpModal('<form data-erpform="fxcanc"><div class="mh"><h3>Cancelar nota nº ' + x.n.num + '</h3><button type="button" class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody"><input type="hidden" name="id" value="' + id + '">' + erpField('Motivo', '<select class="inp" name="motivo"><option>Erro na emissão (valor ou dados)</option><option>Serviço não prestado</option><option>Pagamento estornado</option><option>Nota duplicada</option></select>') + '<p class="note">O cancelamento também vai para o Ambiente Nacional. Se a mensalidade continuar válida, emita uma nota nova depois.</p><div class="erp-err" hidden></div></div><div class="erp-acts end"><button type="button" class="btn" data-ovx>Voltar</button><button class="btn pri" type="submit">Cancelar nota</button></div></form>');
}
function erpFxFix(id) {
  var x = erpFxFindNota(id); if (!x) return; var a = erpFind(erpScope().alunos, x.n.aluno);
  erpModal('<form data-erpform="fxfix"><div class="mh"><h3>Corrigir e reenviar</h3><button type="button" class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody"><input type="hidden" name="id" value="' + id + '"><p class="erp-err" style="display:block">' + esc(x.n.motivo) + '</p>' + erpField('CPF de ' + esc(a ? a.nome : 'aluno'), '<input class="inp" name="cpf" inputmode="numeric" placeholder="000.000.000-00" required>') + '<p class="note">O CPF fica salvo na ficha do aluno para as próximas notas.</p><div class="erp-err" hidden></div></div><div class="erp-acts end"><button type="button" class="btn" data-ovx>Cancelar</button><button class="btn pri" type="submit">Salvar e reenviar</button></div></form>');
}
function erpFxNova(tipo) {
  var S = erpScope();
  erpModal('<form data-erpform="fxnova"><div class="mh"><h3>' + (tipo === 'nfse' ? 'Nota de serviço avulsa' : 'Nota da loja avulsa') + '</h3><button type="button" class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody"><input type="hidden" name="tipo" value="' + tipo + '">' + erpGymSelect() + erpField(tipo === 'nfse' ? 'Aluno (tomador)' : 'Cliente (opcional)', '<select class="inp" name="aluno">' + (tipo === 'nfce' ? '<option value="">Consumidor não identificado</option>' : '') + S.alunos.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome); }).map(function (a) { return '<option value="' + a.id + '">' + esc(a.nome) + '</option>'; }).join('') + '</select>') + '<div class="erp-grid2">' + erpField('Valor (R$)', '<input class="inp" name="valor" inputmode="decimal" required>') + erpField(tipo === 'nfse' ? 'Serviço' : 'Itens', '<input class="inp" name="itens" value="' + (tipo === 'nfse' ? 'Avaliação física' : 'Venda balcão') + '">') + '</div><div class="erp-err" hidden></div></div><div class="erp-acts end"><button type="button" class="btn" data-ovx>Cancelar</button><button class="btn pri" type="submit">Emitir</button></div></form>');
}
function erpFxContabil() {
  var S = erpFxAll(), M = [0, 1, 2].map(function (k) { var ref = new Date(); ref.setDate(1); ref.setHours(0, 0, 0, 0); ref.setMonth(ref.getMonth() - k); var fim = new Date(ref); fim.setMonth(fim.getMonth() + 1); var inM = function (t) { return t >= ref.getTime() && t < fim.getTime(); };
    var nf = S.notas.filter(function (n) { return inM(n.t) && n.st === 'autorizada'; }), o = erpDREmes(S.gyms, k);
    return { k: k, label: (function (t) { return t.charAt(0).toUpperCase() + t.slice(1); })(ref.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })), nfse: nf.filter(function (n) { return n.tipo === 'nfse'; }), nfce: nf.filter(function (n) { return n.tipo === 'nfce'; }), canc: S.notas.filter(function (n) { return inM(n.t) && n.st === 'cancelada'; }).length, o: o, fechado: k > 0 }; });
  var resp = S.gyms.map(function (g) { var c = erpFxGD(g).fx.cfg; return esc(c.resp.nome) + ' (' + esc(g.nome) + ')'; }).join(', ');
  return '<div class="bento">' + erpHead('Fiscal', 'Exportação contábil', 'Pacote do mês para o responsável financeiro: XML das notas, receitas, despesas e resultado. Responsável: ' + resp + '.', '') + erpFxBanner() +
    M.map(function (m) { var sum = function (L) { return L.reduce(function (s, n) { return s + n.valor; }, 0); }; return '<div class="tile s4 erp-plan"><div class="eyebrow">' + (m.fechado ? 'mês fechado' : 'mês em andamento') + '</div><h3>' + m.label + '</h3><ul><li>' + m.nfse.length + ' NFS-e · ' + erpBRL(sum(m.nfse)) + '</li><li>' + m.nfce.length + ' NFC-e · ' + erpBRL(sum(m.nfce)) + '</li><li>' + m.canc + ' cancelada' + (m.canc === 1 ? '' : 's') + '</li><li>Receitas ' + erpBRL(m.o.rec) + '</li><li>Despesas ' + erpBRL(m.o.dsp) + '</li><li>Resultado ' + erpBRL(m.o.res) + '</li></ul>' + erpBtn('Baixar planilha', 'data-erpfxcsv="' + m.k + '"', true) + ' ' + (m.fechado ? erpBtn('Enviar ao responsável', 'data-erpfxenv="' + m.k + '"') : '<small>fecha no dia 1º</small>') + '</div>'; }).join('') +
    '<div class="tile s12"><div class="erp-th"><h3>O que vai no pacote</h3></div><ul class="erp-list"><li><b>XML de todas as notas</b> autorizadas e canceladas (NFS-e e NFC-e), num arquivo .zip</li><li><b>Planilha de receitas</b>: cada nota com data, número, tomador, valor e imposto</li><li><b>Planilha de despesas</b>: contas pagas por centro de custo</li><li><b>Resumo do mês</b> (DRE) em PDF</li></ul><p class="note">Na simulação, "Baixar planilha" gera um arquivo .csv de verdade com as notas do mês. O .zip com XML e o PDF vêm quando o servidor estiver no ar.</p></div></div>';
}
function erpFxCsv(k) {
  var S = erpFxAll(), ref = new Date(); ref.setDate(1); ref.setHours(0, 0, 0, 0); ref.setMonth(ref.getMonth() - k); var fim = new Date(ref); fim.setMonth(fim.getMonth() + 1);
  var rows = [['academia', 'tipo', 'numero', 'data', 'cliente', 'cpf', 'valor', 'aliquota_iss', 'situacao', 'chave']];
  S.notas.filter(function (n) { return n.t >= ref.getTime() && n.t < fim.getTime() && (n.st === 'autorizada' || n.st === 'cancelada'); }).forEach(function (n) { var c = erpFxGD({ id: n.gym }).fx.cfg; rows.push([erpGymName(n.gym), n.tipo.toUpperCase(), n.num, erpData(n.t), erpFxNome(S, n.aluno), n.cpf, n.valor.toFixed(2).replace('.', ','), n.tipo === 'nfse' ? String(c.aliqISS).replace('.', ',') : '', n.st, n.chave]); });
  var csv = '\ufeff' + rows.map(function (r) { return r.map(function (v) { v = String(v == null ? '' : v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';'); }).join('\n');
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'notas-' + ref.getFullYear() + '-' + String(ref.getMonth() + 1).padStart(2, '0') + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  erpToast('Planilha baixada: ' + (rows.length - 1) + ' notas.');
}
function erpFxImpostos() {
  var S = erpScope(), g = erpCtx() || S.gyms[0], c = erpFxGD(g).fx.cfg, ed = !!erpCtx(), dis = ed ? '' : ' disabled';
  var inp = function (k, lab, v, extra) { return erpField(lab, '<input class="inp" data-erpfxcfg="' + k + '" value="' + esc(v) + '"' + dis + (extra || '') + '>'); };
  return '<div class="bento">' + erpHead('Fiscal', 'Impostos e alíquotas', 'Dados fiscais de cada academia usados nas notas. Confira com o responsável financeiro antes de emitir de verdade.', '') + (ed ? '' : '<div class="tile s12">' + erpCtxNeeded('Mostrando a ' + esc(g.nome) + '. Escolha uma academia no menu para editar.') + '</div>') +
    '<div class="tile s6"><div class="erp-th"><h3>Empresa · ' + esc(g.nome) + '</h3></div>' + inp('razao', 'Razão social', c.razao) + '<div class="erp-grid2">' + inp('cnpj', 'CNPJ', c.cnpj) + inp('im', 'Inscrição municipal', c.im) + '</div>' + inp('cidade', 'Município', c.cidade) +
    '<div class="erp-grid2">' + erpField('Regime', '<select class="inp" data-erpfxcfg="regime"' + dis + '>' + ['Simples Nacional', 'MEI', 'Lucro Presumido'].map(function (x) { return '<option' + (x === c.regime ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>') + erpField('Anexo do Simples', '<select class="inp" data-erpfxcfg="anexo"' + dis + '>' + ['III', 'V'].map(function (x) { return '<option' + (x === c.anexo ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>') + '</div></div>' +
    '<div class="tile s6"><div class="erp-th"><h3>Serviço (mensalidades)</h3></div><div class="erp-grid2">' + inp('item', 'Item da lista de serviços', c.item) + inp('codNac', 'Código de tributação nacional', c.codNac) + inp('cnae', 'CNAE', c.cnae) + inp('aliqISS', 'Alíquota do ISS (%)', c.aliqISS, ' inputmode="decimal"') + '</div><p class="note" style="margin:0 0 8px">' + esc(c.itemTxt) + '</p>' + inp('descPadrao', 'Texto da nota', c.descPadrao) + '<p class="note">Use {plano} e {mes}; o sistema troca pelo plano e pela competência.</p></div>' +
    '<div class="tile s12"><div class="erp-th"><h3>Produtos da loja (NFC-e)</h3></div>' + erpT(['Tipo de produto', 'NCM', 'CFOP', 'CSOSN'], [erpTr(['Suplementos e lanches', c.prodFiscal.ncmSuplemento, c.prodFiscal.cfop, c.prodFiscal.csosn]), erpTr(['Roupas', c.prodFiscal.ncmRoupa, c.prodFiscal.cfop, c.prodFiscal.csosn]), erpTr(['Acessórios', '3926.90.90', c.prodFiscal.cfop, c.prodFiscal.csosn])]) + '<p class="note">Valores de exemplo. O responsável financeiro confirma o NCM de cada produto.</p></div></div>';
}
function erpFxCert() {
  var S = erpScope(), now = Date.now();
  return '<div class="bento">' + erpHead('Fiscal', 'Certificado e emissão', 'Certificado digital A1 de cada academia, ambiente de emissão, emissão automática e responsável financeiro.', '') + erpFxBanner() +
    S.gyms.map(function (g) { var c = erpFxGD(g).fx.cfg, dias = Math.round((c.cert.validade - now) / 864e5), cls = dias < 0 ? 'bad' : dias < 30 ? 'warn' : 'ok', ed = !erpCtx() || erpCtx().id === g.id;
      return '<div class="tile s6 erp-plan"><div class="eyebrow">' + esc(g.nome) + '</div><h3>Certificado A1</h3><ul><li>' + esc(c.cert.titular) + '</li><li>' + c.cert.tipo + ' · ' + esc(c.cert.emissor) + '</li><li>Válido até ' + erpData(c.cert.validade) + ' <span class="erp-st ' + cls + '">' + (dias < 0 ? 'vencido' : dias + ' dias') + '</span></li><li>' + (c.cert.simulado ? 'Certificado simulado (sem arquivo real)' : 'Guardado no servidor, criptografado') + '</li></ul>' + (ed ? erpBtn('Trocar certificado', 'data-erpfxcert="' + g.id + '"') : '') +
        '<h3 style="margin-top:16px">Emissão</h3><label class="erp-sw"><input type="checkbox" data-erpfxauto="' + g.id + '"' + (c.auto ? ' checked' : '') + (ed ? '' : ' disabled') + '><span>Emitir sozinho quando o pagamento entrar</span></label>' +
        '<div class="erp-chips" style="margin-top:10px"><button class="' + (c.ambiente === 'homologacao' ? 'on' : '') + '" data-erpfxamb="' + g.id + '|homologacao">Homologação (teste)</button><button disabled title="Liberado quando o servidor estiver no ar e os testes passarem">Produção</button></div>' +
        '<h3 style="margin-top:16px">Responsável financeiro</h3><ul><li><b>' + esc(c.resp.nome) + '</b></li><li>' + esc(c.resp.email) + '</li><li>' + esc(c.resp.tel) + '</li></ul>' + (ed ? erpBtn('Mudar responsável', 'data-erpfxresp="' + g.id + '"') : '') + '</div>'; }).join('') +
    '<div class="tile s12"><div class="erp-th"><h3>Como a emissão real vai funcionar</h3></div><ol class="erp-list"><li>O pagamento entra (Mercado Pago, Asaas ou balcão).</li><li>O ERP pede a nota ao <b>servidor do Sinapse</b>; o navegador nunca vê o certificado.</li><li>O servidor monta a <b>DPS</b>, assina com o certificado A1 da academia e envia ao <b>Ambiente Nacional da NFS-e</b> (ou à SEFAZ do estado, na NFC-e).</li><li>O governo devolve a nota autorizada; o servidor guarda o XML e a chave e manda o PDF ao aluno.</li><li>Se o governo recusar (por exemplo, CPF inválido), a nota aparece aqui como <b>Rejeitada</b>, com o motivo e o botão para corrigir.</li></ol></div></div>';
}
var erpFormFx = erpForm;
erpForm = function (kind, extra) {
  if (kind === 'fxresp') { var c = erpFxGD({ id: extra.g }).fx.cfg; return erpModal('<form data-erpform="fxresp"><div class="mh"><h3>Responsável financeiro</h3><button type="button" class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody"><input type="hidden" name="gym" value="' + extra.g + '">' + erpField('Nome', '<input class="inp" name="nome" value="' + esc(c.resp.nome) + '" required>') + erpField('E-mail', '<input class="inp" name="email" type="email" value="' + esc(c.resp.email) + '" required>') + erpField('Telefone', '<input class="inp" name="tel" value="' + esc(c.resp.tel) + '">') + '<div class="erp-err" hidden></div></div><div class="erp-acts end"><button type="button" class="btn" data-ovx>Cancelar</button><button class="btn pri" type="submit">Salvar</button></div></form>'); }
  if (kind === 'fxcert') return erpModal('<form data-erpform="fxcert"><div class="mh"><h3>Trocar certificado A1</h3><button type="button" class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody"><input type="hidden" name="gym" value="' + extra.g + '">' + erpField('Arquivo do certificado (.pfx)', '<input class="inp" type="file" name="arq" accept=".pfx,.p12">') + erpField('Senha do certificado', '<input class="inp" type="password" name="senha" autocomplete="off">') + '<p class="note"><b>Simulação:</b> nada é enviado nem guardado. Na versão real, o arquivo e a senha vão direto para o servidor do Sinapse, criptografados, e nunca ficam no navegador nem no repositório.</p><div class="erp-err" hidden></div></div><div class="erp-acts end"><button type="button" class="btn" data-ovx>Cancelar</button><button class="btn pri" type="submit">Simular instalação</button></div></form>');
  return erpFormFx(kind, extra);
};
var erpSubmitFx = erpSubmit;
erpSubmit = function (form) {
  var kind = form.dataset.erpform; if (['fxcanc', 'fxfix', 'fxnova', 'fxresp', 'fxcert'].indexOf(kind) < 0) return erpSubmitFx(form);
  var v = {}, err = form.querySelector('.erp-err'); Array.prototype.forEach.call(form.elements, function (e) { if (e.name && e.type !== 'file') v[e.name] = (e.value || '').trim(); });
  var fail = function (m) { err.textContent = m; err.hidden = false; };
  if (kind === 'fxcanc') { var x = erpFxFindNota(v.id); x.n.st = 'cancelada'; x.n.motivo = 'Cancelada: ' + v.motivo; erpSave(); closeOv(); render(); return erpToast('Nota cancelada (simulação).'); }
  if (kind === 'fxfix') { var cpf = v.cpf.replace(/\D/g, ''); if (cpf.length !== 11) return fail('CPF precisa ter 11 números.'); var y = erpFxFindNota(v.id), fx = erpFxGD(y.g).fx; y.n.cpf = cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4'); fx.cpfs[y.n.aluno] = y.n.cpf; y.n.st = 'pendente'; y.n.motivo = ''; erpSave(); return erpFxEmitir([y.n.id]); }
  if (kind === 'fxnova') { var val = Number(String(v.valor).replace(',', '.')); if (!(val > 0)) return fail('Informe o valor.'); var d = erpFxGD({ id: v.gym }), n = { id: erpNewId(v.gym, 'nf'), num: 0, tipo: v.tipo, aluno: v.aluno, cpf: d.fx.cpfs[v.aluno] || '', valor: val, t: Date.now(), st: 'pendente', chave: '', motivo: '', itens: v.itens };
    if (v.tipo === 'nfse' && !n.cpf) { n.st = 'rejeitada'; n.motivo = 'E0312 — CPF do tomador não informado ou inválido'; d.fx.notas.push(n); erpSave(); closeOv(); render(); return erpToast('O governo recusou: falta o CPF do aluno (simulação).'); }
    d.fx.notas.push(n); erpSave(); return erpFxEmitir([n.id]); }
  if (kind === 'fxresp') { if (!v.nome || !/@/.test(v.email)) return fail('Preencha nome e e-mail.'); erpFxGD({ id: v.gym }).fx.cfg.resp = { nome: v.nome, email: v.email, tel: v.tel }; erpSave(); closeOv(); render(); return erpToast('Responsável atualizado.'); }
  if (kind === 'fxcert') { var cc = erpFxGD({ id: v.gym }).fx.cfg.cert; cc.validade = Date.now() + 365 * 864e5; cc.simulado = true; erpSave(); closeOv(); render(); return erpToast('Certificado simulado instalado: válido por 1 ano.'); }
};
document.addEventListener('click', function (e) {
  var t = e.target.closest('[data-erpfxtab],[data-erpfxst],[data-erpfxver],[data-erpfxcanc],[data-erpfxemit],[data-erpfxlote],[data-erpfxfix],[data-erpfxnova],[data-erpfxxml],[data-erpfxmail],[data-erpfxcsv],[data-erpfxenv],[data-erpfxcert],[data-erpfxresp],[data-erpfxamb]'); if (!t) return;
  var d = t.dataset;
  if (d.erpfxtab) { ERP_UI.fxTab = d.erpfxtab; ERP_UI.fxSt = 'todas'; return render(); }
  if (d.erpfxst) { ERP_UI.fxSt = d.erpfxst; return render(); }
  if (d.erpfxver) return erpFxVer(d.erpfxver);
  if (d.erpfxcanc) return erpFxCancelar(d.erpfxcanc);
  if (d.erpfxemit) return erpFxEmitir([d.erpfxemit]);
  if (d.erpfxlote) { var ids = erpFxAll().notas.filter(function (n) { return n.st === 'pendente' && n.tipo === (ERP_UI.fxTab || 'nfse'); }).map(function (n) { return n.id; }); return erpFxEmitir(ids); }
  if (d.erpfxfix) return erpFxFix(d.erpfxfix);
  if (d.erpfxnova) return erpFxNova(d.erpfxnova);
  if (d.erpfxxml) { var x = erpFxFindNota(d.erpfxxml), pre = document.querySelector('.erp-xml pre'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([pre ? pre.textContent : ''], { type: 'application/xml' })); a.download = (x.n.tipo === 'nfse' ? 'nfse-' : 'nfce-') + x.n.num + '-exemplo.xml'; document.body.appendChild(a); a.click(); a.remove(); return; }
  if (d.erpfxmail) return erpToast('PDF e XML reenviados ao aluno (simulação).');
  if (d.erpfxcsv) return erpFxCsv(Number(d.erpfxcsv));
  if (d.erpfxenv) { var resp = erpScope().gyms.map(function (g) { return erpFxGD(g).fx.cfg.resp.email; }).join(', '); return erpToast('Pacote enviado para ' + resp + ' (simulação).'); }
  if (d.erpfxcert) return erpForm('fxcert', { g: d.erpfxcert });
  if (d.erpfxresp) return erpForm('fxresp', { g: d.erpfxresp });
  if (d.erpfxamb) return;
}, true);
document.addEventListener('change', function (e) {
  var el = e.target;
  if (el.matches('[data-erpfxcfg]') && erpCtx()) { var c = erpFxGD(erpCtx()).fx.cfg, k = el.dataset.erpfxcfg; c[k] = k === 'aliqISS' ? Number(String(el.value).replace(',', '.')) || c[k] : el.value; erpSave(); erpToast('Salvo.'); }
  if (el.matches('[data-erpfxauto]')) { erpFxGD({ id: el.dataset.erpfxauto }).fx.cfg.auto = el.checked; erpSave(); render(); }
});
// pagamento registrado + emissão automática ligada: a nota da mensalidade sai sozinha (simulação)
document.addEventListener('click', function (e) {
  var t = e.target.closest('[data-erppay]'); if (!t) return;
  setTimeout(function () {
    erpGyms().forEach(function (g) { var d = erpFxGD(g); if (!d.fx.cfg.auto) return; var has = {}; d.fx.notas.forEach(function (n) { if (n.contrato) has[n.contrato + '|' + n.parcela] = 1; });
      d.contratos.forEach(function (c) { c.parcelas.forEach(function (p, i) { if (p.status === 'pago' && p.pagoEm && Date.now() - p.pagoEm < 6e4 && !has[c.id + '|' + i]) {
        var r = erpRng('auto' + c.id + i), cpf = d.fx.cpfs[c.aluno] || ''; d.fx.seq++; d.fx.notas.push({ id: g.id + '-nfa' + d.fx.seq, num: cpf ? d.fx.seq : 0, tipo: 'nfse', aluno: c.aluno, cpf: cpf, contrato: c.id, parcela: i, valor: p.valor, t: Date.now(), st: cpf ? 'autorizada' : 'rejeitada', chave: cpf ? erpFxChave(r) : '', motivo: cpf ? '' : 'E0312 — CPF do tomador não informado ou inválido' });
        erpSave(); erpToast(cpf ? 'Nota da mensalidade emitida sozinha (simulação).' : 'Nota recusada: falta o CPF do aluno (simulação).'); } }); }); });
  }, 120);
});

// =====================================================================
// Loja: cadastro completo de produtos (21/12). Lista com foto, filtros e situação; edição em abas:
// Dados, Fotos, Preço, Estoque e variações, Loja do app, Fiscal. As fotos são reduzidas no navegador (até 800 px).
// =====================================================================
var ERP_LJ_FOTOS = { 'Whey 900 g': 'img/loja/lj-whey.jpg', 'Creatina 300 g': 'img/loja/lj-creatina.jpg', 'Garrafa Sinapse': 'img/loja/lj-garrafa.jpg', 'Camiseta da academia': 'img/loja/lj-camiseta.jpg', 'Luva de treino': 'img/loja/lj-strap.jpg', 'Toalha': 'img/loja/lj-toalha.jpg' };
var ERP_LJ_CATS = ['Suplementos', 'Bebidas', 'Lanches', 'Acessórios', 'Roupas', 'Equipamentos'];
function erpLjFix(p, i) {
  if (p.v2) return p; var r = erpRng('lj' + p.id);
  p.fotos = p.fotos || (ERP_LJ_FOTOS[p.nome] ? [ERP_LJ_FOTOS[p.nome]] : []);
  p.desc = p.desc || ({ 'Whey 900 g': 'Proteína concentrada para depois do treino. Sabor chocolate ou baunilha.', 'Creatina 300 g': 'Creatina monohidratada pura, 3 g por dose.', 'Camiseta da academia': 'Algodão leve, com a marca da academia.', 'Garrafa Sinapse': 'Garrafa de 750 ml, sem BPA.' }[p.nome] || '');
  p.marca = p.marca || (p.cat === 'Suplementos' ? 'Marca exemplo' : 'Própria'); p.sku = p.sku || ('SKU-' + String(1000 + i)); p.ean = p.ean || '';
  p.status = p.status || 'ativo'; p.app = p.app || { visivel: p.cat !== 'Lanches', destaque: i === 0, retirada: true };
  p.promo = p.promo || (p.nome === 'Creatina 300 g' ? { preco: 79.9, ate: Date.now() + 10 * 864e5 } : null);
  p.vars = p.vars || (p.nome === 'Camiseta da academia' ? [{ nome: 'P', est: 4 }, { nome: 'M', est: 9 }, { nome: 'G', est: 6 }, { nome: 'GG', est: 2 }] : p.nome === 'Whey 900 g' ? [{ nome: 'Chocolate', est: Math.max(0, p.est - 3) }, { nome: 'Baunilha', est: 3 }] : []);
  if (p.vars.length) p.est = p.vars.reduce(function (s, v) { return s + v.est; }, 0);
  p.controla = p.controla !== false; p.ncm = p.ncm || ''; p.peso = p.peso || ''; p.v2 = 1; return p;
}
function erpLjAll() { var S = erpS3(), L = []; S.gyms.forEach(function (g) { S.d[g.id].produtos.forEach(function (p, i) { erpLjFix(p, i); p.gym = g.id; L.push(p); }); }); return { S: S, L: L }; }
function erpLjFind(id) { var r = null; erpLjAll().L.forEach(function (p) { if (p.id === id) r = p; }); return r; }
function erpLjPreco(p) { return p.promo && p.promo.ate > Date.now() ? p.promo.preco : p.preco; }
function erpLjImg(p, cls) { return p.fotos && p.fotos[0] ? '<img class="' + (cls || 'erp-lj-th') + '" src="' + esc(p.fotos[0]) + '" alt="">' : '<span class="' + (cls || 'erp-lj-th') + ' vazio">' + svgI('loja') + '</span>'; }
function erpLjSt(p) { if (p.status === 'rascunho') return '<span class="erp-st mut">Rascunho</span>'; if (p.status === 'arquivado') return '<span class="erp-st mut">Arquivado</span>'; if (p.controla && p.est <= 0) return '<span class="erp-st bad">Esgotado</span>'; if (p.controla && p.est <= p.min) return '<span class="erp-st warn">Estoque baixo</span>'; return '<span class="erp-st ok">À venda</span>'; }
erpProdutos = function () {
  var A = erpLjAll(), S = A.S, q = (ERP_UI.ljQ || '').toLowerCase(), cat = ERP_UI.ljCat || '', st = ERP_UI.ljSt || 'todos', vis = ERP_UI.ljVis || 'grade';
  var L = A.L.filter(function (p) { return (st === 'arquivado' ? p.status === 'arquivado' : p.status !== 'arquivado') && (!cat || p.cat === cat) && (!q || (p.nome + ' ' + p.sku + ' ' + p.marca).toLowerCase().indexOf(q) >= 0) && (st === 'todos' || st === 'arquivado' || (st === 'venda' && p.status === 'ativo' && (!p.controla || p.est > 0)) || (st === 'rascunho' && p.status === 'rascunho') || (st === 'esgotado' && p.controla && p.est <= 0) || (st === 'app' && p.app.visivel)); });
  var ativos = A.L.filter(function (p) { return p.status === 'ativo'; }), sem = ativos.filter(function (p) { return !p.fotos.length; }).length;
  var cnt = function (k) { return A.L.filter(function (p) { return k === 'todos' ? p.status !== 'arquivado' : k === 'venda' ? p.status === 'ativo' && (!p.controla || p.est > 0) : k === 'rascunho' ? p.status === 'rascunho' : k === 'esgotado' ? p.controla && p.est <= 0 && p.status !== 'arquivado' : k === 'app' ? p.app.visivel && p.status !== 'arquivado' : p.status === 'arquivado'; }).length; };
  return '<div class="bento">' + erpHead('Loja', 'Produtos', 'Catálogo da loja do app e do balcão: fotos, preço, promoção, estoque, variações e dados fiscais.', erpBtn('Novo produto', 'data-erpljnovo="1"', true)) +
    erpKpi('À venda', String(cnt('venda')), 'produtos ativos com estoque', 'ok') + erpKpi('Na loja do app', String(cnt('app')), 'visíveis para os alunos') + erpKpi('Em promoção', String(ativos.filter(function (p) { return p.promo && p.promo.ate > Date.now(); }).length), 'com preço especial') + erpKpi('Sem foto', String(sem), sem ? 'produtos vendem menos sem foto' : 'todos com foto', sem ? 'warn' : 'ok') +
    '<div class="tile s12"><div class="erp-tools"><input class="inp" data-erpljq placeholder="Buscar por nome, SKU ou marca" value="' + esc(ERP_UI.ljQ || '') + '"><select class="inp" data-erpljcat><option value="">Todas as categorias</option>' + ERP_LJ_CATS.map(function (c) { return '<option' + (c === cat ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select><div class="seg"><button class="' + (vis === 'grade' ? 'on' : '') + '" data-erpljvis="grade">Grade</button><button class="' + (vis === 'lista' ? 'on' : '') + '" data-erpljvis="lista">Lista</button></div></div>' +
    '<div class="erp-chips" style="margin-top:10px">' + [['todos', 'Todos'], ['venda', 'À venda'], ['app', 'No app'], ['rascunho', 'Rascunhos'], ['esgotado', 'Esgotados'], ['arquivado', 'Arquivados']].map(function (x) { return '<button class="' + (st === x[0] ? 'on' : '') + '" data-erpljst="' + x[0] + '">' + x[1] + ' <b>' + cnt(x[0]) + '</b></button>'; }).join('') + '</div>' +
    (vis === 'grade' ? '<div class="erp-lj-grid">' + (L.map(function (p) { var pr = erpLjPreco(p); return '<button class="erp-lj-card" data-erpljed="' + p.id + '">' + erpLjImg(p, 'erp-lj-img') + '<span class="erp-lj-b"><b>' + esc(p.nome) + '</b><small>' + esc(p.cat) + (S.gyms.length > 1 ? ' · ' + esc(erpGymName(p.gym)) : '') + '</small><span class="erp-lj-pr">' + (pr !== p.preco ? '<s>' + erpBRL(p.preco) + '</s> ' : '') + '<b>' + erpBRL(pr) + '</b></span><span class="erp-lj-f">' + erpLjSt(p) + '<small>' + (p.controla ? p.est + ' em estoque' : 'sem controle de estoque') + '</small></span></span></button>'; }).join('') || '<p class="note">Nenhum produto encontrado.</p>') + '</div>'
      : erpT(['', 'Produto', 'Preço', 'Margem', 'Estoque', 'Situação', ''], L.map(function (p) { var pr = erpLjPreco(p); return erpTr([erpLjImg(p), '<b>' + esc(p.nome) + '</b><small>' + esc(p.sku) + ' · ' + esc(p.cat) + (S.gyms.length > 1 ? ' · ' + esc(erpGymName(p.gym)) : '') + '</small>', (pr !== p.preco ? '<s>' + erpBRL(p.preco) + '</s> ' : '') + erpBRL(pr), Math.round(((pr - p.custo) / pr) * 100) + '%', p.controla ? String(p.est) : '—', erpLjSt(p), erpBtn('Editar', 'data-erpljed="' + p.id + '"') + ' ' + erpBtn('Duplicar', 'data-erpljdup="' + p.id + '"')]); }), 'Nenhum produto encontrado.')) + '</div></div>';
};
var ERP_LJ_ED = null; // rascunho do produto em edição
function erpLjEditor(id, tab) {
  if (id !== undefined) { var o = id ? erpLjFind(id) : null; ERP_LJ_ED = o ? JSON.parse(JSON.stringify(o)) : { id: '', gym: (erpCtx() || erpGyms()[0]).id, nome: '', cat: 'Suplementos', preco: 0, custo: 0, est: 0, min: 5, forn: 'Distribuidora Fit', fotos: [], desc: '', marca: '', sku: '', ean: '', status: 'rascunho', app: { visivel: true, destaque: false, retirada: true }, promo: null, vars: [], controla: true, ncm: '', peso: '', v2: 1 }; }
  var p = ERP_LJ_ED; tab = tab || ERP_UI.ljTab || 'dados'; ERP_UI.ljTab = tab;
  var T = [['dados', 'Dados'], ['fotos', 'Fotos (' + p.fotos.length + ')'], ['preco', 'Preço'], ['estoque', 'Estoque e variações'], ['app', 'Loja do app'], ['fiscal', 'Fiscal']], body = '';
  var f = function (k, lab, v, ex) { return erpField(lab, '<input class="inp" data-erpljf="' + k + '" value="' + esc(v == null ? '' : v) + '"' + (ex || '') + '>'); };
  if (tab === 'dados') body = (p.id ? '' : erpGymSelect().replace('name="gym"', 'name="gym" data-erpljf="gym"')) + f('nome', 'Nome do produto', p.nome, ' required maxlength="60"') + '<div class="erp-grid2">' + erpField('Categoria', '<select class="inp" data-erpljf="cat">' + ERP_LJ_CATS.map(function (c) { return '<option' + (c === p.cat ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>') + f('marca', 'Marca', p.marca) + f('sku', 'Código interno (SKU)', p.sku) + f('ean', 'Código de barras (EAN)', p.ean, ' inputmode="numeric"') + '</div>' + erpField('Descrição', '<textarea class="inp" rows="4" data-erpljf="desc" maxlength="600" placeholder="O que é, para quem serve, tamanho, sabor…">' + esc(p.desc) + '</textarea>') + erpField('Fornecedor', '<select class="inp" data-erpljf="forn">' + ['Distribuidora Fit', 'Atacado Sport', 'Bebidas SP'].map(function (x) { return '<option' + (x === p.forn ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>');
  if (tab === 'fotos') body = '<p class="note" style="margin-top:0">A primeira foto é a capa na loja do app. Arraste para mudar a ordem. Até 6 fotos; o sistema reduz para no máximo 800 px.</p><div class="erp-lj-fotos">' + p.fotos.map(function (u, i) { return '<div class="erp-lj-foto" draggable="true" data-erpljdrag="' + i + '"><img src="' + esc(u) + '" alt="Foto ' + (i + 1) + '">' + (i === 0 ? '<em>Capa</em>' : '<button type="button" class="erp-lj-fb" data-erpljcapa="' + i + '" title="Usar como capa">Capa</button>') + '<button type="button" class="erp-lj-fx" data-erpljdel="' + i + '" aria-label="Tirar foto">' + li('x') + '</button></div>'; }).join('') + (p.fotos.length < 6 ? '<label class="erp-lj-add">' + svgI('produtos') + '<span>Adicionar fotos</span><small>JPG, PNG ou WebP</small><input type="file" accept="image/*" multiple data-erpljup hidden></label>' : '') + '</div>';
  if (tab === 'preco') { var pr = p.promo, mg = p.preco ? Math.round(((p.preco - p.custo) / p.preco) * 100) : 0; body = '<div class="erp-grid2">' + f('preco', 'Preço de venda (R$)', p.preco ? String(p.preco).replace('.', ',') : '', ' inputmode="decimal"') + f('custo', 'Custo (R$)', p.custo ? String(p.custo).replace('.', ',') : '', ' inputmode="decimal"') + '</div><p class="erp-lj-mg">Margem: <b class="' + (mg < 20 ? 'bad' : 'ok') + '">' + mg + '%</b> · lucro de ' + erpBRL(p.preco - p.custo) + ' por unidade</p>' +
    '<label class="erp-sw"><input type="checkbox" data-erpljpromo' + (pr ? ' checked' : '') + '><span>Preço promocional</span></label>' + (pr ? '<div class="erp-grid2" style="margin-top:10px">' + f('promo.preco', 'Preço na promoção (R$)', String(pr.preco).replace('.', ','), ' inputmode="decimal"') + f('promo.ate', 'Válido até', new Date(pr.ate).toISOString().slice(0, 10), ' type="date"') + '</div><p class="note">Na loja do app aparece riscado: <s>' + erpBRL(p.preco) + '</s> por <b>' + erpBRL(pr.preco) + '</b> (' + Math.round((1 - pr.preco / Math.max(p.preco, 0.01)) * 100) + '% off).</p>' : ''); }
  if (tab === 'estoque') body = '<label class="erp-sw"><input type="checkbox" data-erpljcontrola' + (p.controla ? ' checked' : '') + '><span>Controlar estoque (avisa quando acabar e tira do app quando esgotar)</span></label>' + (p.controla ? '<div class="erp-grid2" style="margin-top:10px">' + (p.vars.length ? '<div class="erp-f"><span>Estoque total</span><b style="font-size:20px">' + p.est + '</b><small>soma das variações</small></div>' : f('est', 'Quantidade em estoque', p.est, ' inputmode="numeric"')) + f('min', 'Avisar quando chegar a', p.min, ' inputmode="numeric"') + '</div>' : '') +
    '<h4 class="erp-h4">Variações</h4><p class="note" style="margin-top:0">Tamanho, sabor ou cor. Cada uma com o seu estoque.</p>' + erpT(['Variação', 'Estoque', ''], p.vars.map(function (v, i) { return erpTr(['<input class="inp" data-erpljvar="' + i + '|nome" value="' + esc(v.nome) + '">', '<input class="inp" style="max-width:110px" inputmode="numeric" data-erpljvar="' + i + '|est" value="' + v.est + '">', erpBtn('Tirar', 'type="button" data-erpljvardel="' + i + '"')]); }), 'Sem variações.') + '<div class="erp-acts" style="margin-top:8px">' + erpBtn('Adicionar variação', 'type="button" data-erpljvaradd="1"') + (p.vars.length ? '' : erpBtn('Tamanhos P a GG', 'type="button" data-erpljvarpad="tam"') + erpBtn('Sabores', 'type="button" data-erpljvarpad="sab"')) + '</div>';
  if (tab === 'app') { var prc = erpLjPreco(p); body = '<div class="erp-grid2"><div><label class="erp-sw"><input type="checkbox" data-erpljapp="visivel"' + (p.app.visivel ? ' checked' : '') + '><span>Mostrar na loja do app</span></label><label class="erp-sw" style="margin-top:10px"><input type="checkbox" data-erpljapp="destaque"' + (p.app.destaque ? ' checked' : '') + '><span>Destaque no topo da loja</span></label><label class="erp-sw" style="margin-top:10px"><input type="checkbox" data-erpljapp="retirada"' + (p.app.retirada ? ' checked' : '') + '><span>Retirada na recepção</span></label><p class="note">Só aparece no app quando a situação é "À venda" e há estoque.</p></div>' +
    '<div class="erp-lj-phone" aria-label="Como aparece no app"><small>Como aparece no app</small><div class="erp-lj-app">' + erpLjImg(p, 'erp-lj-appimg') + (p.app.destaque ? '<em>Destaque</em>' : '') + '<b>' + esc(p.nome || 'Nome do produto') + '</b><span>' + (prc !== p.preco ? '<s>' + erpBRL(p.preco) + '</s> ' : '') + erpBRL(prc) + '</span>' + (p.vars.length ? '<small>' + p.vars.map(function (v) { return esc(v.nome); }).join(' · ') + '</small>' : '') + '<i>Comprar</i></div></div></div>'; }
  if (tab === 'fiscal') body = '<div class="erp-grid2">' + f('ncm', 'NCM', p.ncm, ' placeholder="Ex.: 2106.90.30"') + f('peso', 'Peso (g)', p.peso, ' inputmode="numeric"') + '</div><p class="note">O NCM vai na nota da loja (NFC-e). Se ficar vazio, usa o padrão da categoria em Fiscal › Impostos e alíquotas.</p>';
  erpModal('<form data-erpform="ljprod"><div class="mh"><div><h3>' + (p.id ? esc(p.nome) : 'Novo produto') + '</h3><div class="sub" style="margin:2px 0 0">' + erpLjSt(p) + '</div></div><button type="button" class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-tabs">' + T.map(function (x) { return '<button type="button" class="' + (x[0] === tab ? 'on' : '') + '" data-erpljtab="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div class="erp-mbody">' + body + '<div class="erp-err" hidden></div></div><div class="erp-acts end">' + (p.id ? erpBtn(p.status === 'arquivado' ? 'Desarquivar' : 'Arquivar', 'type="button" data-erpljarq="1"') : '') + '<span style="flex:1"></span>' + erpField('', '<select class="inp" data-erpljf="status"><option value="ativo"' + (p.status === 'ativo' ? ' selected' : '') + '>À venda</option><option value="rascunho"' + (p.status === 'rascunho' ? ' selected' : '') + '>Rascunho</option>' + (p.status === 'arquivado' ? '<option value="arquivado" selected>Arquivado</option>' : '') + '</select>') + '<button type="button" class="btn" data-ovx>Cancelar</button><button class="btn pri" type="submit">Salvar</button></div></form>', 'wide erp-lj-modal');
}
function erpLjSet(k, v) { var p = ERP_LJ_ED, num = function (x) { return Number(String(x).replace(/\./g, '').replace(',', '.')) || 0; }, numD = function (x) { return Number(String(x).replace(',', '.')) || 0; };
  if (k === 'preco' || k === 'custo') p[k] = numD(v); else if (k === 'est' || k === 'min') p[k] = Math.max(0, Math.round(num(v))); else if (k === 'promo.preco') p.promo.preco = numD(v); else if (k === 'promo.ate') p.promo.ate = new Date(v + 'T23:59:00').getTime() || p.promo.ate; else p[k] = v; }
function erpLjFotoAdd(files) {
  var p = ERP_LJ_ED, L = Array.prototype.slice.call(files, 0, 6 - p.fotos.length), n = L.length; if (!n) return;
  L.forEach(function (f) { var rd = new FileReader(); rd.onload = function () { var im = new Image(); im.onload = function () { var s = Math.min(1, 800 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); p.fotos.push(c.toDataURL('image/jpeg', 0.82)); if (--n === 0) erpLjEditor(undefined, 'fotos'); }; im.onerror = function () { if (--n === 0) erpLjEditor(undefined, 'fotos'); erpToast('Não deu para ler uma das imagens.'); }; im.src = rd.result; }; rd.readAsDataURL(f); });
}
var erpSubmitLj = erpSubmit;
erpSubmit = function (form) {
  if (form.dataset.erpform !== 'ljprod') return erpSubmitLj(form);
  var p = ERP_LJ_ED, err = form.querySelector('.erp-err'), fail = function (m, tab) { if (tab && tab !== ERP_UI.ljTab) { erpLjEditor(undefined, tab); err = document.querySelector('#ov .erp-err'); } err.textContent = m; err.hidden = false; };
  if (!p.nome.trim()) return fail('Dê um nome ao produto.', 'dados');
  if (!(p.preco > 0)) return fail('Informe o preço de venda.', 'preco');
  if (p.promo && !(p.promo.preco > 0 && p.promo.preco < p.preco)) return fail('O preço da promoção precisa ser menor que o preço normal.', 'preco');
  if (p.vars.some(function (v) { return !String(v.nome).trim(); })) return fail('Dê nome a todas as variações.', 'estoque');
  if (p.status === 'ativo' && !p.fotos.length && !p._semFotoOk) { p._semFotoOk = true; return fail('Produto sem foto vende menos. Adicione uma foto ou clique em Salvar de novo para continuar assim.', 'fotos'); }
  delete p._semFotoOk; if (p.vars.length) p.est = p.vars.reduce(function (s, v) { return s + (Number(v.est) || 0); }, 0);
  var d = erpGD3({ id: p.gym }), novo = !p.id; if (novo) { p.id = erpNewId(p.gym, 'pr'); if (!p.sku) p.sku = 'SKU-' + String(1000 + d.produtos.length); }
  var clean = JSON.parse(JSON.stringify(p)); delete clean.gym; var i = d.produtos.findIndex(function (x) { return x.id === p.id; }); if (i >= 0) d.produtos[i] = clean; else d.produtos.push(clean);
  erpSave(); closeOv(); render(); erpToast(novo ? 'Produto criado.' : 'Produto salvo.');
};
document.addEventListener('click', function (e) {
  var t = e.target.closest('[data-erpljnovo],[data-erpljed],[data-erpljdup],[data-erpljtab],[data-erpljst],[data-erpljvis],[data-erpljdel],[data-erpljcapa],[data-erpljvaradd],[data-erpljvardel],[data-erpljvarpad],[data-erpljarq]'); if (!t) return;
  var d = t.dataset, p = ERP_LJ_ED;
  if (d.erpljnovo) { ERP_UI.ljTab = 'dados'; return erpLjEditor(''); }
  if (d.erpljed) { ERP_UI.ljTab = 'dados'; return erpLjEditor(d.erpljed); }
  if (d.erpljdup) { var o = erpLjFind(d.erpljdup), c = JSON.parse(JSON.stringify(o)); c.id = ''; c.nome = o.nome + ' (cópia)'; c.sku = ''; c.status = 'rascunho'; ERP_LJ_ED = c; ERP_UI.ljTab = 'dados'; return erpLjEditor(undefined, 'dados'); }
  if (d.erpljtab) return erpLjEditor(undefined, d.erpljtab);
  if (d.erpljst) { ERP_UI.ljSt = d.erpljst; return render(); }
  if (d.erpljvis) { ERP_UI.ljVis = d.erpljvis; return render(); }
  if (d.erpljdel) { p.fotos.splice(Number(d.erpljdel), 1); return erpLjEditor(undefined, 'fotos'); }
  if (d.erpljcapa) { var f = p.fotos.splice(Number(d.erpljcapa), 1)[0]; p.fotos.unshift(f); return erpLjEditor(undefined, 'fotos'); }
  if (d.erpljvaradd) { p.vars.push({ nome: '', est: 0 }); return erpLjEditor(undefined, 'estoque'); }
  if (d.erpljvardel) { p.vars.splice(Number(d.erpljvardel), 1); return erpLjEditor(undefined, 'estoque'); }
  if (d.erpljvarpad) { p.vars = (d.erpljvarpad === 'tam' ? ['P', 'M', 'G', 'GG'] : ['Chocolate', 'Baunilha', 'Morango']).map(function (n) { return { nome: n, est: 0 }; }); p.controla = true; return erpLjEditor(undefined, 'estoque'); }
  if (d.erpljarq) { p.status = p.status === 'arquivado' ? 'rascunho' : 'arquivado'; return erpLjEditor(undefined); }
}, true);
document.addEventListener('input', function (e) {
  var el = e.target;
  if (el.matches('[data-erpljq]')) { ERP_UI.ljQ = el.value; var pos = el.selectionStart; render(); var n = document.querySelector('[data-erpljq]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }
  if (el.matches('[data-erpljf]') && ERP_LJ_ED && el.tagName !== 'SELECT') erpLjSet(el.dataset.erpljf, el.value);
  if (el.matches('[data-erpljvar]') && ERP_LJ_ED) { var q = el.dataset.erpljvar.split('|'), v = ERP_LJ_ED.vars[Number(q[0])]; v[q[1]] = q[1] === 'est' ? Math.max(0, parseInt(el.value, 10) || 0) : el.value; }
});
document.addEventListener('change', function (e) {
  var el = e.target, p = ERP_LJ_ED;
  if (el.matches('[data-erpljcat]')) { ERP_UI.ljCat = el.value; return render(); }
  if (!p) return;
  if (el.matches('[data-erpljf]')) { erpLjSet(el.dataset.erpljf, el.value); if (['preco', 'custo', 'promo.preco', 'status'].indexOf(el.dataset.erpljf) >= 0) erpLjEditor(undefined); }
  if (el.matches('[data-erpljup]')) erpLjFotoAdd(el.files);
  if (el.matches('[data-erpljpromo]')) { p.promo = el.checked ? { preco: Math.round(p.preco * 0.9 * 100) / 100, ate: Date.now() + 7 * 864e5 } : null; erpLjEditor(undefined, 'preco'); }
  if (el.matches('[data-erpljcontrola]')) { p.controla = el.checked; erpLjEditor(undefined, 'estoque'); }
  if (el.matches('[data-erpljapp]')) { p.app[el.dataset.erpljapp] = el.checked; erpLjEditor(undefined, 'app'); }
});
var ERP_LJ_DRAG = -1;
document.addEventListener('dragstart', function (e) { var t = e.target.closest && e.target.closest('[data-erpljdrag]'); if (t) { ERP_LJ_DRAG = Number(t.dataset.erpljdrag); e.dataTransfer.effectAllowed = 'move'; } });
document.addEventListener('dragover', function (e) { if (ERP_LJ_DRAG >= 0 && e.target.closest && e.target.closest('[data-erpljdrag]')) e.preventDefault(); });
document.addEventListener('drop', function (e) { var t = e.target.closest && e.target.closest('[data-erpljdrag]'); if (ERP_LJ_DRAG < 0 || !t) return; e.preventDefault(); var to = Number(t.dataset.erpljdrag), f = ERP_LJ_ED.fotos.splice(ERP_LJ_DRAG, 1)[0]; ERP_LJ_ED.fotos.splice(to, 0, f); ERP_LJ_DRAG = -1; erpLjEditor(undefined, 'fotos'); });

// =====================================================================
// Bloco A (22/12): acesso da equipe, configurações (dados, marca, registro de alterações, LGPD)
// e gestão da própria Sinapse (CRM, financeiro, chamados). Dados da Sinapse em erpDB().sn.
// =====================================================================
function erpSN() {
  var D = erpDB(); if (D.sn && D.sn.v === 1) return D.sn;
  var r = erpRng('sinapse'), now = Date.now(), DAY = 864e5, G = erpGyms();
  var todas = G.map(function (g) { return g.id; });
  D.sn = { v: 1,
    acesso: [
      { email: 'marina.reis@gavioes.exemplo', nome: 'Marina Reis', papel: 'dono', gyms: ['g2'], ativo: true, ultimo: now - 2 * 36e5 },
      { email: 'otavio@iromberg.exemplo', nome: 'Otávio Prado', papel: 'dono', gyms: ['g1'], ativo: true, ultimo: now - DAY },
      { email: 'paula@gavioes.exemplo', nome: 'Paula Nery', papel: 'recepcao', gyms: ['g2'], ativo: true, ultimo: now - 3600e3 },
      { email: 'financeiro@iromberg.exemplo', nome: 'Sueli Prates', papel: 'financeiro', gyms: ['g1'], ativo: true, ultimo: now - 3 * DAY },
      { email: 'diego.moura@exemplo.com', nome: 'Diego Moura', papel: 'professor', gyms: todas.slice(), ativo: true, ultimo: now - 5 * DAY },
      { email: 'rafael@gavioes.exemplo', nome: 'Rafael Costa', papel: 'vendas', gyms: ['g2'], ativo: false, ultimo: now - 40 * DAY },
      { email: 'suporte@gruposinapse.exemplo', nome: 'Equipe de suporte', papel: 'sinapse-suporte', gyms: todas.slice(), ativo: true, ultimo: now - 6 * 36e5 } ],
    audit: [], lgpd: { dpo: { nome: 'Encarregado (exemplo)', email: 'privacidade@gruposinapse.exemplo' }, politica: '1.2', termos: '1.1', pedidos: [] },
    marca: { nome: 'Grupo Sinapse', cor: '#FDF305', logo: '' },
    crm: [['Academia Corpo Ativo', 'proposta', 'Campinas', 180, 'Indicação'], ['Box CrossFit Leste', 'demo', 'São Paulo', 90, 'Instagram'], ['Studio Pilates Ser', 'contato', 'Santos', 60, 'Site'], ['Fit Center Norte', 'novo', 'Guarulhos', 320, 'Evento'], ['Academia Força Total', 'negociacao', 'Osasco', 240, 'Indicação'], ['Natação Mar Azul', 'perdido', 'Santo André', 150, 'Google']].map(function (x, i) { return { id: 'sncrm' + i, nome: x[0], etapa: x[1], cidade: x[2], alunos: x[3], origem: x[4], valor: 690 + Math.round(x[3] * 2.5), resp: i % 2 ? 'Ricardo' : 'Viktor', prox: now + (i - 2) * DAY, obs: '' }; }),
    custos: [['Servidor e Firebase', 'Infraestrutura', 180], ['Emissor/certificados (reserva)', 'Fiscal', 120], ['Domínio e e-mail', 'Infraestrutura', 45], ['Contabilidade', 'Administrativo', 450], ['Marketing digital', 'Comercial', 800], ['Ferramentas (design, IA)', 'Ferramentas', 260]].map(function (x, i) { return { id: 'sncu' + i, desc: x[0], cat: x[1], valor: x[2] }; }),
    chamados: [['g2', 'Catraca não libera aluno com plano em dia', 'alta', 'aberto'], ['g1', 'Como emitir nota avulsa de avaliação?', 'baixa', 'respondido'], ['g2', 'Trocar logo da academia no app', 'media', 'andamento'], ['g1', 'Relatório de inadimplência em Excel', 'media', 'resolvido']].map(function (x, i) { return { id: 'snch' + i, gym: x[0], titulo: x[1], prio: x[2], st: x[3], t: now - (i * 2 + 1) * DAY, resp: i % 2 ? 'Viktor' : 'Ricardo' }; }) };
  G.forEach(function (g, gi) { var d = erpGymData(g); d.cfg = d.cfg || { nome: g.nome, fantasia: g.nome, cnpj: gi ? '98.765.432/0001-10' : '12.345.678/0001-90', tel: '(11) 3' + (300 + gi) + '-1000', whats: '(11) 9' + (8000 + gi) + '-2000', email: 'contato@' + g.nome.toLowerCase().replace(/[^a-z]/g, '') + '.exemplo', end: { rua: 'Rua Exemplo, ' + (100 + gi * 50), bairro: 'Centro', cidade: 'Cidade Exemplo', uf: 'SP', cep: '01000-000' }, insta: '@' + g.nome.toLowerCase().replace(/[^a-z]/g, ''), horas: [[1, '06:00', '23:00'], [2, '06:00', '23:00'], [3, '06:00', '23:00'], [4, '06:00', '23:00'], [5, '06:00', '22:00'], [6, '08:00', '14:00'], [0, '', '']], feriados: 'Abre das 8h às 12h', cap: d.cap || 150 };
    d.marca = d.marca || { nomeApp: g.nome, cor: gi ? '#E4572E' : '#2E86DE', estilo: 'escuro', logo: '', boasVindas: 'Bem-vindo à ' + g.nome + '! Bons treinos.', mostrarSinapse: true };
    d.consent = d.consent || {}; d.alunos.forEach(function (a) { if (d.consent[a.id] === undefined) d.consent[a.id] = { termos: r() > 0.05, saude: r() > 0.4, marketing: r() > 0.3, t: now - Math.floor(r() * 200) * DAY }; }); });
  var al = erpScope().alunos; D.sn.lgpd.pedidos = [{ id: 'lg1', aluno: al[2] && al[2].id, tipo: 'acesso', t: now - 3 * DAY, st: 'aberto' }, { id: 'lg2', aluno: al[7] && al[7].id, tipo: 'exclusao', t: now - 9 * DAY, st: 'aberto' }, { id: 'lg3', aluno: al[11] && al[11].id, tipo: 'correcao', t: now - 20 * DAY, st: 'concluido' }];
  [['Criou o plano Anual promocional', 'planos'], ['Registrou pagamento de Ana Souza', 'financeiro'], ['Mudou a regra de bloqueio para 5 dias', 'recepcao'], ['Cancelou a nota 1188', 'fiscal'], ['Deu acesso a Paula Nery (recepção)', 'equipe']].forEach(function (x, i) { D.sn.audit.push({ t: now - (i + 1) * 5 * 36e5, quem: i % 2 ? 'Marina Reis' : 'Ricardo', gym: i % 2 ? 'g2' : 'g1', txt: x[0], mod: x[1] }); });
  erpSave(); return D.sn;
}
function erpAud(txt, mod, gym) { var sn = erpSN(); sn.audit.unshift({ t: Date.now(), quem: (typeof me !== 'undefined' && me && (me.displayName || me.email)) || 'Ricardo', gym: gym || (erpCtx() ? erpCtx().id : ''), txt: txt, mod: mod || 'geral' }); if (sn.audit.length > 500) sn.audit.length = 500; }
var ERP_PAPEIS = [['dono', 'Dono da academia', 'gerente', 'Tudo da academia, inclusive financeiro, equipe e configurações'], ['gerente', 'Gerente', 'gerente', 'Tudo da academia, menos configurações fiscais'], ['financeiro', 'Financeiro', 'financeiro', 'Financeiro, fiscal, contratos e relatórios'], ['recepcao', 'Recepção', 'recepcao', 'Alunos, check-in, caixa, agenda e loja'], ['vendas', 'Vendas', 'vendas', 'Interessados, funil, aula experimental e contratos'], ['professor', 'Professor', 'professor', 'Só consulta alunos, agenda, treino e avaliação'], ['sinapse-suporte', 'Suporte Sinapse', 'gerente', 'Equipe da Sinapse: todas as academias, para atendimento'], ['sinapse-admin', 'Administrador Sinapse', 'gerente', 'Sócios da Sinapse: tudo, em todas as academias']];
function erpPapel(k) { return ERP_PAPEIS.filter(function (x) { return x[0] === k; })[0] || ERP_PAPEIS[1]; }
Object.assign(ERP_PAGES, { acessoequipe: function () { return erpAcessoEq(); }, dadosacad: function () { return erpDadosAcad(); }, marca: function () { return erpMarca(); }, auditoria: function () { return erpAuditoria(); }, lgpd: function () { return erpLgpd(); }, crmsinapse: function () { return erpCrmSn(); }, finsinapse: function () { return erpFinSn(); }, chamados: function () { return erpChamados(); } });
// ---------- Acesso da equipe ----------
function erpAcessoEq() {
  var sn = erpSN(), ctx = erpCtx(), L = sn.acesso.filter(function (x) { return !ctx || x.gyms.indexOf(ctx.id) >= 0; }), G = erpGyms();
  return '<div class="bento">' + erpHead('Equipe', 'Acesso da equipe', 'Quem entra no ERP, com qual perfil e em quais academias. Vale na hora: a pessoa entra com o Google usando este e-mail.', erpBtn('Dar acesso', 'data-erpacnovo="1"', true)) +
    erpKpi('Com acesso', String(L.filter(function (x) { return x.ativo; }).length), 'pessoas ativas', 'ok') + erpKpi('Suspensos', String(L.filter(function (x) { return !x.ativo; }).length), 'sem entrar agora') + erpKpi('Entraram hoje', String(L.filter(function (x) { return Date.now() - x.ultimo < 864e5; }).length), 'último acesso') + erpKpi('Equipe Sinapse', String(L.filter(function (x) { return /^sinapse/.test(x.papel); }).length), 'suporte e sócios') +
    '<div class="tile s12">' + erpT(['Pessoa', 'Perfil', 'Academias', 'Último acesso', 'Situação', ''], L.map(function (x, i) { var p = erpPapel(x.papel); return erpTr(['<b>' + esc(x.nome) + '</b><small>' + esc(x.email) + '</small>', '<b>' + p[1] + '</b><small>' + p[3] + '</small>', x.gyms.length >= G.length ? 'Todas' : x.gyms.map(erpGymName).join(', '), x.ultimo ? (Date.now() - x.ultimo < 864e5 ? 'hoje ' + erpHora(x.ultimo) : erpData(x.ultimo)) : 'nunca', x.ativo ? '<span class="erp-st ok">Ativo</span>' : '<span class="erp-st mut">Suspenso</span>', erpBtn('Editar', 'data-erpaced="' + esc(x.email) + '"') + ' ' + erpBtn(x.ativo ? 'Suspender' : 'Reativar', 'data-erpacsus="' + esc(x.email) + '"')]); }), 'Ninguém com acesso ainda.') + '</div>' +
    '<div class="tile s12"><div class="erp-th"><h3>O que cada perfil vê</h3></div><div class="erp-papeis">' + ERP_PAPEIS.map(function (p) { return '<div><b>' + p[1] + '</b><small>' + p[3] + '</small></div>'; }).join('') + '</div><p class="note">A matriz completa por módulo está em Equipe › Perfis e permissões. A segurança é garantida pela regra v8 do Firebase.</p></div></div>';
}
function erpAcForm(email) {
  var sn = erpSN(), x = email ? sn.acesso.filter(function (a) { return a.email === email; })[0] : null, G = erpGyms(), ctx = erpCtx();
  erpModal('<form data-erpform="acesso"><div class="mh"><h3>' + (x ? 'Editar acesso' : 'Dar acesso ao ERP') + '</h3><button type="button" class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody"><input type="hidden" name="orig" value="' + esc(x ? x.email : '') + '">' + erpField('Nome', '<input class="inp" name="nome" required value="' + esc(x ? x.nome : '') + '">') + erpField('E-mail do Google', '<input class="inp" name="email" type="email" required value="' + esc(x ? x.email : '') + '"' + (x ? ' readonly' : '') + '>') +
    erpField('Perfil', '<select class="inp" name="papel">' + ERP_PAPEIS.map(function (p) { return '<option value="' + p[0] + '"' + (x && x.papel === p[0] ? ' selected' : '') + '>' + p[1] + ' — ' + p[3] + '</option>'; }).join('') + '</select>') +
    '<div class="erp-f"><span>Academias</span><div class="erp-checks">' + G.map(function (g) { var on = x ? x.gyms.indexOf(g.id) >= 0 : (ctx ? ctx.id === g.id : false); return '<label><input type="checkbox" name="gym" value="' + g.id + '"' + (on ? ' checked' : '') + '> ' + esc(g.nome) + '</label>'; }).join('') + '</div></div><p class="note">Os perfis da Sinapse recebem todas as academias automaticamente.</p><div class="erp-err" hidden></div></div><div class="erp-acts end">' + (x ? '<button type="button" class="btn" data-erpacdel="' + esc(x.email) + '">Tirar acesso</button><span style="flex:1"></span>' : '') + '<button type="button" class="btn" data-ovx>Cancelar</button><button class="btn pri" type="submit">Salvar</button></div></form>');
}
function erpAcSync(x, del) { // grava em erpAcesso/{e-mail} quando há Firebase de verdade
  if (!(typeof erpFsOn === 'function' && erpFsOn())) return;
  var ref = db.collection('erpAcesso').doc(x.email.toLowerCase());
  (del ? ref.delete() : ref.set({ nome: x.nome, perfil: erpPapel(x.papel)[2], papel: x.papel, gyms: x.ativo ? x.gyms : [], at: Date.now() })).catch(function (e) { erpToast('Não salvou no Firebase: ' + (e.code || e.message)); });
}
// ---------- Dados da academia ----------
function erpDadosAcad() {
  var g = erpCtx() || erpGyms()[0], d = erpGymData(g); erpSN(); var c = d.cfg, ed = !!erpCtx(), dis = ed ? '' : ' disabled';
  var f = function (k, lab, v, ex) { return erpField(lab, '<input class="inp" data-erpcfg="' + k + '" value="' + esc(v) + '"' + dis + (ex || '') + '>'); };
  return '<div class="bento">' + erpHead('Configurações', 'Dados da academia', 'Informações que aparecem no app, nos contratos, nas notas e nos recibos. Salva sozinho ao sair do campo.', '') + (ed ? '' : '<div class="tile s12">' + erpCtxNeeded('Mostrando a ' + esc(g.nome) + '. Escolha uma academia no menu para editar.') + '</div>') +
    '<div class="tile s6"><div class="erp-th"><h3>Identificação</h3></div>' + f('fantasia', 'Nome da academia', c.fantasia) + f('nome', 'Razão social', c.nome) + '<div class="erp-grid2">' + f('cnpj', 'CNPJ', c.cnpj) + f('cap', 'Capacidade (pessoas)', c.cap, ' inputmode="numeric"') + '</div></div>' +
    '<div class="tile s6"><div class="erp-th"><h3>Contato</h3></div><div class="erp-grid2">' + f('tel', 'Telefone', c.tel) + f('whats', 'WhatsApp', c.whats) + f('email', 'E-mail', c.email) + f('insta', 'Instagram', c.insta) + '</div></div>' +
    '<div class="tile s6"><div class="erp-th"><h3>Endereço</h3></div>' + f('end.rua', 'Rua e número', c.end.rua) + '<div class="erp-grid2">' + f('end.bairro', 'Bairro', c.end.bairro) + f('end.cep', 'CEP', c.end.cep) + f('end.cidade', 'Cidade', c.end.cidade) + f('end.uf', 'UF', c.end.uf, ' maxlength="2"') + '</div></div>' +
    '<div class="tile s6"><div class="erp-th"><h3>Horário de funcionamento</h3></div><div class="erp-horas">' + c.horas.map(function (h, i) { var fech = !h[1]; return '<div><b>' + ERP_DIAS[h[0]] + '</b><input class="inp" type="time" data-erphora="' + i + '|1" value="' + h[1] + '"' + (fech || !ed ? ' disabled' : '') + '><input class="inp" type="time" data-erphora="' + i + '|2" value="' + h[2] + '"' + (fech || !ed ? ' disabled' : '') + '><label class="erp-sw"><input type="checkbox" data-erpfech="' + i + '"' + (fech ? ' checked' : '') + dis + '><span>Fechado</span></label></div>'; }).join('') + '</div>' + f('feriados', 'Feriados', c.feriados) + '</div></div>';
}
// ---------- Marca (white label): 3 passos, prévia ao vivo ----------
var ERP_CORES = [['#2E86DE', 'Azul'], ['#E4572E', 'Laranja'], ['#17A673', 'Verde'], ['#8E44AD', 'Roxo'], ['#D81B60', 'Rosa'], ['#F4B400', 'Amarelo'], ['#1F2933', 'Grafite'], ['#C0392B', 'Vermelho']];
function erpContraste(hex) { var n = parseInt(hex.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255, L = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; var l = 0.2126 * L(r) + 0.7152 * L(g) + 0.0722 * L(b); return l > 0.4 ? '#111214' : '#FFFFFF'; }
function erpMarca() {
  var g = erpCtx() || erpGyms()[0], d = erpGymData(g); erpSN(); var m = d.marca, ed = !!erpCtx(), dis = ed ? '' : ' disabled', on = erpContraste(m.cor);
  return '<div class="bento">' + erpHead('Configurações', 'Marca da academia', 'Em 3 passos: logo, cor e textos. A prévia ao lado mostra na hora como fica no app do aluno e no portal da academia.', ed ? erpBtn('Voltar ao padrão', 'data-erpmkreset="1"') : '') + (ed ? '' : '<div class="tile s12">' + erpCtxNeeded('Mostrando a ' + esc(g.nome) + '. Escolha uma academia no menu para personalizar.') + '</div>') +
    '<div class="tile s7 erp-mk"><div class="erp-mk-step"><span>1</span><div><h3>Logo</h3><p class="note">PNG ou SVG, de preferência com fundo transparente. Reduzimos para 512 px.</p><div class="erp-mk-logo">' + (m.logo ? '<img src="' + esc(m.logo) + '" alt="Logo">' : '<span class="vazio">' + esc(m.nomeApp.slice(0, 2).toUpperCase()) + '</span>') + '<label class="btn sm' + (ed ? '' : ' disabled') + '">Enviar logo<input type="file" accept="image/*" data-erpmklogo hidden' + dis + '></label>' + (m.logo && ed ? erpBtn('Tirar', 'data-erpmkdel="1"') : '') + '</div></div></div>' +
    '<div class="erp-mk-step"><span>2</span><div><h3>Cor principal</h3><p class="note">Usada nos botões e destaques. O texto em cima dela fica claro ou escuro sozinho, para dar leitura.</p><div class="erp-mk-cores">' + ERP_CORES.map(function (c) { return '<button class="' + (c[0].toLowerCase() === m.cor.toLowerCase() ? 'on' : '') + '" style="--c:' + c[0] + '" data-erpmkcor="' + c[0] + '" title="' + c[1] + '" aria-label="' + c[1] + '"' + dis + '></button>'; }).join('') + '<label class="erp-mk-pick" title="Outra cor"><input type="color" value="' + m.cor + '" data-erpmkcorlivre' + dis + '><span>Outra</span></label></div>' +
    '<div class="erp-chips" style="margin-top:10px"><button class="' + (m.estilo === 'escuro' ? 'on' : '') + '" data-erpmkest="escuro"' + dis + '>App escuro</button><button class="' + (m.estilo === 'claro' ? 'on' : '') + '" data-erpmkest="claro"' + dis + '>App claro</button></div></div></div>' +
    '<div class="erp-mk-step"><span>3</span><div><h3>Textos</h3>' + erpField('Nome no app', '<input class="inp" data-erpmk="nomeApp" maxlength="24" value="' + esc(m.nomeApp) + '"' + dis + '>') + erpField('Mensagem de boas-vindas', '<input class="inp" data-erpmk="boasVindas" maxlength="80" value="' + esc(m.boasVindas) + '"' + dis + '>') + '<label class="erp-sw"><input type="checkbox" data-erpmksn' + (m.mostrarSinapse ? ' checked' : '') + dis + '><span>Mostrar "feito com Sinapse" no rodapé</span></label></div></div></div>' +
    '<div class="tile s5"><div class="erp-th"><h3>Prévia</h3></div><div class="erp-mk-prev ' + m.estilo + '" style="--mk:' + m.cor + ';--mkon:' + on + '"><div class="erp-mk-top">' + (m.logo ? '<img src="' + esc(m.logo) + '" alt="">' : '<span>' + esc(m.nomeApp.slice(0, 2).toUpperCase()) + '</span>') + '<b>' + esc(m.nomeApp) + '</b></div><p>' + esc(m.boasVindas) + '</p><div class="erp-mk-card"><small>Treino de hoje</small><b>A · Peito e tríceps</b><i>Começar treino</i></div><div class="erp-mk-row"><span>Check-in</span><span>Loja</span><span>Mural</span></div>' + (m.mostrarSinapse ? '<small class="erp-mk-sn">feito com Sinapse</small>' : '') + '</div><p class="note">O portal da academia (gestao.' + esc(g.nome.toLowerCase().replace(/[^a-z]/g, '')) + '.com.br) usa o mesmo logo e a mesma cor.</p></div></div>';
}
// ---------- Registro de alterações ----------
function erpAuditoria() {
  var sn = erpSN(), ctx = erpCtx(), mod = ERP_UI.audMod || '', L = sn.audit.filter(function (x) { return (!ctx || x.gym === ctx.id || !x.gym) && (!mod || x.mod === mod); }), mods = ['planos', 'contratos', 'financeiro', 'fiscal', 'recepcao', 'loja', 'equipe', 'config', 'lgpd', 'alunos', 'geral'];
  return '<div class="bento">' + erpHead('Configurações', 'Registro de alterações', 'Tudo o que foi criado, mudado ou apagado no ERP: quem, quando e em qual academia. Ninguém consegue apagar este registro.', erpBtn('Baixar planilha', 'data-erpaudcsv="1"')) +
    '<div class="tile s12"><div class="erp-chips"><button class="' + (!mod ? 'on' : '') + '" data-erpaudmod="">Tudo</button>' + mods.map(function (m) { var n = sn.audit.filter(function (x) { return x.mod === m; }).length; return n ? '<button class="' + (mod === m ? 'on' : '') + '" data-erpaudmod="' + m + '">' + m.charAt(0).toUpperCase() + m.slice(1) + ' <b>' + n + '</b></button>' : ''; }).join('') + '</div>' +
    erpT(['Quando', 'Quem', 'O que', 'Academia'], L.slice(0, 200).map(function (x) { return erpTr([erpData(x.t) + ' ' + erpHora(x.t), esc(x.quem), esc(x.txt) + '<small>' + esc(x.mod) + '</small>', x.gym ? esc(erpGymName(x.gym)) : 'Sinapse']); }), 'Nada registrado.') + '</div></div>';
}
// ---------- LGPD ----------
var ERP_LG_TIPOS = { acesso: 'Ver os dados que temos', correcao: 'Corrigir dados', exclusao: 'Apagar os dados', portabilidade: 'Levar os dados', revogar: 'Retirar consentimento' };
function erpLgpd() {
  var sn = erpSN(), S = erpScope(), C = { termos: 0, saude: 0, marketing: 0 }, N = S.alunos.length;
  S.gyms.forEach(function (g) { var d = erpGymData(g); S.alunos.filter(function (a) { return a.gym === g.id; }).forEach(function (a) { var c = d.consent[a.id] || {}; ['termos', 'saude', 'marketing'].forEach(function (k) { if (c[k]) C[k]++; }); }); });
  var P = sn.lgpd.pedidos.filter(function (p) { return erpFind(S.alunos, p.aluno); });
  return '<div class="bento">' + erpHead('Configurações', 'Privacidade (LGPD)', 'Consentimentos dos alunos, pedidos do titular (prazo de 15 dias) e o encarregado de dados.', erpBtn('Registrar pedido', 'data-erplgnovo="1"', true)) +
    erpKpi('Aceitaram os termos', Math.round(C.termos / Math.max(1, N) * 100) + '%', C.termos + ' de ' + N + ' alunos', C.termos < N ? 'warn' : 'ok') + erpKpi('Autorizaram saúde', String(C.saude), 'dados sensíveis') + erpKpi('Aceitam marketing', String(C.marketing), 'podem receber campanhas') + erpKpi('Pedidos abertos', String(P.filter(function (p) { return p.st === 'aberto'; }).length), 'responder em até 15 dias', P.some(function (p) { return p.st === 'aberto' && Date.now() - p.t > 10 * 864e5; }) ? 'bad' : '') +
    '<div class="tile s8"><div class="erp-th"><h3>Pedidos do titular</h3></div>' + erpT(['Aluno', 'Pedido', 'Aberto em', 'Prazo', ''], P.map(function (p) { var a = erpFind(S.alunos, p.aluno), fim = p.t + 15 * 864e5, dd = erpDias(fim); return erpTr(['<b>' + esc(a.nome) + '</b>', ERP_LG_TIPOS[p.tipo], erpData(p.t), p.st === 'concluido' ? '<span class="erp-st ok">Concluído</span>' : '<span class="erp-st ' + (dd < 5 ? 'bad' : 'warn') + '">' + (dd < 0 ? 'vencido' : dd + ' dias') + '</span>', p.st === 'concluido' ? '' : (p.tipo === 'acesso' || p.tipo === 'portabilidade' ? erpBtn('Baixar dados', 'data-erplgexp="' + p.aluno + '"') + ' ' : p.tipo === 'exclusao' ? erpBtn('Anonimizar', 'data-erplganon="' + p.id + '"') + ' ' : '') + erpBtn('Concluir', 'data-erplgok="' + p.id + '"')]); }), 'Nenhum pedido.') + '</div>' +
    '<div class="tile s4 erp-plan"><h3>Encarregado de dados</h3><ul><li><b>' + esc(sn.lgpd.dpo.nome) + '</b></li><li>' + esc(sn.lgpd.dpo.email) + '</li></ul><h3 style="margin-top:14px">Documentos em vigor</h3><ul><li>Política de privacidade ' + sn.lgpd.politica + '</li><li>Termos de uso ' + sn.lgpd.termos + '</li></ul><p class="note">Quando a versão muda, o app pede novo aceite.</p></div>' +
    '<div class="tile s12"><div class="erp-th"><h3>Como o ERP protege os dados</h3></div><ul class="erp-list"><li>Cada academia só vê os próprios alunos (regra v8 do Firebase).</li><li>Dados de saúde só aparecem para quem o aluno autorizou.</li><li>Tudo o que é alterado fica no Registro de alterações.</li><li>"Anonimizar" troca nome, CPF, telefone e e-mail por códigos e mantém só os números financeiros exigidos por lei (5 anos).</li></ul></div></div>';
}
function erpLgExport(id) {
  var S = erpScope(), a = erpFind(S.alunos, id); if (!a) return; var d = erpGymData({ id: a.gym });
  var o = { geradoEm: new Date().toISOString(), academia: erpGymName(a.gym), aluno: a, contratos: S.contratos.filter(function (c) { return c.aluno === id; }), consentimentos: d.consent[id] || {}, observacao: 'Arquivo de exemplo gerado pelo ERP Sinapse (LGPD, art. 18).' };
  var el = document.createElement('a'); el.href = URL.createObjectURL(new Blob([JSON.stringify(o, null, 2)], { type: 'application/json' })); el.download = 'dados-' + a.nome.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.json'; document.body.appendChild(el); el.click(); el.remove();
  erpAud('Exportou os dados de ' + a.nome + ' (LGPD)', 'lgpd', a.gym); erpSave(); erpToast('Arquivo com os dados baixado.');
}
// ---------- Sinapse: CRM, financeiro, chamados ----------
var ERP_SN_ETAPAS = [['novo', 'Novo contato'], ['contato', 'Em conversa'], ['demo', 'Demonstração'], ['proposta', 'Proposta'], ['negociacao', 'Negociação'], ['cliente', 'Cliente'], ['perdido', 'Perdido']];
function erpCrmSn() {
  var sn = erpSN(), ab = sn.crm.filter(function (x) { return x.etapa !== 'cliente' && x.etapa !== 'perdido'; });
  return '<div class="bento">' + erpHead('Sinapse', 'CRM da Sinapse', 'Academias que podem virar clientes do Sinapse: etapa, tamanho, valor estimado e próximo passo.', erpBtn('Nova academia', 'data-erpsnnovo="1"', true)) +
    erpKpi('Em negociação', String(ab.length), 'academias no funil') + erpKpi('Valor do funil', erpBRL(ab.reduce(function (s, x) { return s + x.valor; }, 0)), 'por mês, se todas fecharem') + erpKpi('Clientes', String(erpGyms().length + sn.crm.filter(function (x) { return x.etapa === 'cliente'; }).length), 'academias ativas', 'ok') + erpKpi('Atrasados', String(ab.filter(function (x) { return x.prox < Date.now(); }).length), 'próximo passo vencido', 'bad') +
    '<div class="tile s12"><div class="erp-kb">' + ERP_SN_ETAPAS.map(function (e) { var L = sn.crm.filter(function (x) { return x.etapa === e[0]; }); return '<div class="erp-col"><div class="erp-th"><b>' + e[1] + '</b><small>' + L.length + '</small></div>' + L.map(function (x) { return '<button class="erp-card" data-erpsned="' + x.id + '"><b>' + esc(x.nome) + '</b><small>' + esc(x.cidade) + ' · ' + x.alunos + ' alunos</small><small>' + erpBRL(x.valor) + '/mês · ' + esc(x.resp) + '</small>' + (x.etapa !== 'cliente' && x.etapa !== 'perdido' ? '<small class="' + (x.prox < Date.now() ? 'bad' : '') + '">próximo passo ' + erpData(x.prox) + '</small>' : '') + '</button>'; }).join('') + '</div>'; }).join('') + '</div></div></div>';
}
function erpSnForm(id) {
  var sn = erpSN(), x = id ? sn.crm.filter(function (c) { return c.id === id; })[0] : null;
  erpModal('<form data-erpform="sncrm"><div class="mh"><h3>' + (x ? esc(x.nome) : 'Nova academia no funil') + '</h3><button type="button" class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody"><input type="hidden" name="id" value="' + (x ? x.id : '') + '">' + erpField('Academia', '<input class="inp" name="nome" required value="' + esc(x ? x.nome : '') + '">') + '<div class="erp-grid2">' + erpField('Cidade', '<input class="inp" name="cidade" value="' + esc(x ? x.cidade : '') + '">') + erpField('Alunos (aprox.)', '<input class="inp" name="alunos" inputmode="numeric" value="' + (x ? x.alunos : '') + '">') + erpField('Etapa', '<select class="inp" name="etapa">' + ERP_SN_ETAPAS.map(function (e) { return '<option value="' + e[0] + '"' + (x && x.etapa === e[0] ? ' selected' : '') + '>' + e[1] + '</option>'; }).join('') + '</select>') + erpField('Próximo passo em', '<input class="inp" type="date" name="prox" value="' + new Date(x ? x.prox : Date.now() + 2 * 864e5).toISOString().slice(0, 10) + '">') + erpField('Responsável', '<select class="inp" name="resp"><option' + (x && x.resp === 'Ricardo' ? ' selected' : '') + '>Ricardo</option><option' + (x && x.resp === 'Viktor' ? ' selected' : '') + '>Viktor</option></select>') + erpField('Origem', '<input class="inp" name="origem" value="' + esc(x ? x.origem : '') + '">') + '</div>' + erpField('Observações', '<textarea class="inp" name="obs" rows="3">' + esc(x ? x.obs : '') + '</textarea>') + '<p class="note">Valor estimado: R$ 690 + R$ 2,50 por aluno (exemplo).</p><div class="erp-err" hidden></div></div><div class="erp-acts end"><button type="button" class="btn" data-ovx>Cancelar</button><button class="btn pri" type="submit">Salvar</button></div></form>');
}
function erpFinSn() {
  var sn = erpSN(), G = erpGyms(), rec = G.map(function (g) { var d = erpGD3(g), k = erpGymKpis(g); return { g: g, mensal: d.royal.mensal, pct: k.rec * d.royal.pct / 100, st: d.royal.status }; });
  var mrr = rec.reduce(function (s, x) { return s + x.mensal + x.pct; }, 0), cus = sn.custos.reduce(function (s, x) { return s + x.valor; }, 0);
  return '<div class="bento">' + erpHead('Sinapse', 'Financeiro da Sinapse', 'Receita recorrente das academias, custos da empresa e resultado do mês. Valores de exemplo.', erpBtn('Novo custo', 'data-erpsncusto="1"', true)) +
    erpKpi('Receita recorrente', erpBRL(mrr), 'por mês (MRR)', 'ok') + erpKpi('Custos fixos', erpBRL(cus), sn.custos.length + ' itens') + erpKpi('Resultado', erpBRL(mrr - cus), 'por mês', mrr - cus >= 0 ? 'ok' : 'bad') + erpKpi('Ticket médio', erpBRL(mrr / Math.max(1, G.length)), 'por academia') +
    '<div class="tile s6"><div class="erp-th"><h3>Receita por academia</h3></div>' + erpT(['Academia', 'Mensalidade', '% da receita', 'Total', 'Situação'], rec.map(function (x) { return erpTr(['<b>' + esc(x.g.nome) + '</b>', erpBRL(x.mensal), erpBRL(x.pct), '<b>' + erpBRL(x.mensal + x.pct) + '</b>', x.st === 'pago' ? erpSt('pago') : erpSt('aberto')]); })) + '</div>' +
    '<div class="tile s6"><div class="erp-th"><h3>Custos da Sinapse</h3></div>' + erpT(['Custo', 'Categoria', 'Por mês', ''], sn.custos.map(function (x) { return erpTr([esc(x.desc), esc(x.cat), erpBRL(x.valor), erpBtn('Tirar', 'data-erpsncdel="' + x.id + '"')]); })) + '</div>' +
    '<div class="tile s12"><div class="erp-th"><h3>Projeção</h3></div><p class="note" style="margin:0">Com as academias em negociação no CRM fechando, a receita recorrente iria para <b>' + erpBRL(mrr + sn.crm.filter(function (x) { return ['proposta', 'negociacao'].indexOf(x.etapa) >= 0; }).reduce(function (s, x) { return s + x.valor; }, 0)) + '</b> por mês (só propostas e negociações).</p></div></div>';
}
function erpChamados() {
  var sn = erpSN(), f = ERP_UI.chSt || 'abertos', L = sn.chamados.filter(function (c) { return f === 'todos' || (f === 'abertos' ? c.st !== 'resolvido' : c.st === 'resolvido'); }).sort(function (a, b) { var o = { alta: 0, media: 1, baixa: 2 }; return o[a.prio] - o[b.prio] || b.t - a.t; });
  var lab = { aberto: ['bad', 'Aberto'], andamento: ['warn', 'Em andamento'], respondido: ['mut', 'Respondido'], resolvido: ['ok', 'Resolvido'] };
  return '<div class="bento">' + erpHead('Sinapse', 'Chamados das academias', 'Pedidos de ajuda das academias para a equipe da Sinapse.', erpBtn('Novo chamado', 'data-erpchnovo="1"', true)) +
    '<div class="tile s12"><div class="erp-chips">' + [['abertos', 'Abertos'], ['resolvidos', 'Resolvidos'], ['todos', 'Todos']].map(function (x) { return '<button class="' + (f === x[0] ? 'on' : '') + '" data-erpchst="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
    erpT(['Chamado', 'Academia', 'Prioridade', 'Aberto em', 'Responsável', 'Situação', ''], L.map(function (c) { return erpTr(['<b>' + esc(c.titulo) + '</b>', esc(erpGymName(c.gym)), '<span class="erp-st ' + (c.prio === 'alta' ? 'bad' : c.prio === 'media' ? 'warn' : 'mut') + '">' + { alta: 'Alta', media: 'Média', baixa: 'Baixa' }[c.prio] + '</span>', erpData(c.t), esc(c.resp), '<span class="erp-st ' + lab[c.st][0] + '">' + lab[c.st][1] + '</span>', c.st === 'resolvido' ? '' : (c.st === 'aberto' ? erpBtn('Assumir', 'data-erpchmv="' + c.id + '|andamento"') + ' ' : '') + erpBtn('Resolver', 'data-erpchmv="' + c.id + '|resolvido"', true)]); }), 'Nenhum chamado.') + '</div></div>';
}
// ---------- formulários e ações do bloco A ----------
var erpSubmitA = erpSubmit;
erpSubmit = function (form) {
  var kind = form.dataset.erpform; if (['acesso', 'sncrm', 'sncusto', 'snch', 'lgnovo'].indexOf(kind) < 0) return erpSubmitA(form);
  var v = {}, gyms = [], err = form.querySelector('.erp-err'), sn = erpSN(); Array.prototype.forEach.call(form.elements, function (e) { if (e.name === 'gym') { if (e.checked) gyms.push(e.value); } else if (e.name) v[e.name] = (e.value || '').trim(); });
  var fail = function (m) { err.textContent = m; err.hidden = false; };
  if (kind === 'acesso') { var em = v.email.toLowerCase(); if (!v.nome || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return fail('Preencha nome e um e-mail válido.'); if (/^sinapse/.test(v.papel)) gyms = erpGyms().map(function (g) { return g.id; }); if (!gyms.length) return fail('Escolha pelo menos uma academia.');
    var x = sn.acesso.filter(function (a) { return a.email === (v.orig || em); })[0]; if (!x && sn.acesso.some(function (a) { return a.email === em; })) return fail('Esse e-mail já tem acesso.');
    if (!x) { x = { email: em, ultimo: 0, ativo: true }; sn.acesso.push(x); } x.nome = v.nome; x.papel = v.papel; x.gyms = gyms; erpAud((v.orig ? 'Mudou o acesso de ' : 'Deu acesso a ') + v.nome + ' (' + erpPapel(v.papel)[1] + ')', 'equipe'); erpAcSync(x); }
  if (kind === 'sncrm') { if (!v.nome) return fail('Dê o nome da academia.'); var al = parseInt(v.alunos, 10) || 0, c = v.id ? sn.crm.filter(function (q) { return q.id === v.id; })[0] : null; if (!c) { c = { id: 'sncrm' + Date.now().toString(36) }; sn.crm.push(c); } Object.assign(c, { nome: v.nome, cidade: v.cidade, alunos: al, etapa: v.etapa, prox: new Date(v.prox + 'T12:00').getTime() || Date.now(), resp: v.resp, origem: v.origem, obs: v.obs, valor: 690 + Math.round(al * 2.5) }); erpAud('CRM Sinapse: ' + v.nome + ' em ' + ERP_SN_ETAPAS.filter(function (e) { return e[0] === v.etapa; })[0][1], 'geral', ''); }
  if (kind === 'sncusto') { var val = Number(String(v.valor).replace(',', '.')); if (!v.desc || !(val > 0)) return fail('Preencha descrição e valor.'); sn.custos.push({ id: 'sncu' + Date.now().toString(36), desc: v.desc, cat: v.cat, valor: val }); erpAud('Novo custo da Sinapse: ' + v.desc, 'financeiro', ''); }
  if (kind === 'snch') { if (!v.titulo) return fail('Descreva o chamado.'); sn.chamados.unshift({ id: 'snch' + Date.now().toString(36), gym: v.gym, titulo: v.titulo, prio: v.prio, st: 'aberto', t: Date.now(), resp: 'Ricardo' }); }
  if (kind === 'lgnovo') { sn.lgpd.pedidos.unshift({ id: 'lg' + Date.now().toString(36), aluno: v.aluno, tipo: v.tipo, t: Date.now(), st: 'aberto' }); erpAud('Registrou pedido LGPD: ' + ERP_LG_TIPOS[v.tipo], 'lgpd'); }
  erpSave(); closeOv(); render();
};
function erpSimpleForm(kind, title, body) { erpModal('<form data-erpform="' + kind + '"><div class="mh"><h3>' + title + '</h3><button type="button" class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody">' + body + '<div class="erp-err" hidden></div></div><div class="erp-acts end"><button type="button" class="btn" data-ovx>Cancelar</button><button class="btn pri" type="submit">Salvar</button></div></form>'); }
function erpImgReduce(file, max, cb) { var rd = new FileReader(); rd.onload = function () { var im = new Image(); im.onload = function () { var s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/png')); }; im.onerror = function () { erpToast('Não deu para ler a imagem.'); }; im.src = rd.result; }; rd.readAsDataURL(file); }
document.addEventListener('click', function (e) {
  var t = e.target.closest('[data-erpacnovo],[data-erpaced],[data-erpacsus],[data-erpacdel],[data-erpmkcor],[data-erpmkest],[data-erpmkdel],[data-erpmkreset],[data-erpaudmod],[data-erpaudcsv],[data-erplgnovo],[data-erplgexp],[data-erplganon],[data-erplgok],[data-erpsnnovo],[data-erpsned],[data-erpsncusto],[data-erpsncdel],[data-erpchnovo],[data-erpchst],[data-erpchmv]'); if (!t) return;
  var d = t.dataset, sn = erpSN(), done = function (m) { erpSave(); render(); if (m) erpToast(m); };
  if (d.erpacnovo) return erpAcForm('');
  if (d.erpaced) return erpAcForm(d.erpaced);
  if (d.erpacsus) { var x = sn.acesso.filter(function (a) { return a.email === d.erpacsus; })[0]; x.ativo = !x.ativo; erpAud((x.ativo ? 'Reativou ' : 'Suspendeu ') + x.nome, 'equipe'); erpAcSync(x); return done(x.ativo ? 'Acesso reativado.' : 'Acesso suspenso: vale na hora.'); }
  if (d.erpacdel) { if (!confirm('Tirar o acesso de ' + d.erpacdel + '?')) return; var y = sn.acesso.filter(function (a) { return a.email === d.erpacdel; })[0]; sn.acesso = sn.acesso.filter(function (a) { return a !== y; }); erpAud('Tirou o acesso de ' + y.nome, 'equipe'); erpAcSync(y, true); closeOv(); return done('Acesso retirado.'); }
  var ctx = erpCtx(), m = ctx ? erpGymData(ctx).marca : null;
  if (d.erpmkcor && m) { m.cor = d.erpmkcor; erpAud('Mudou a cor da marca', 'config'); return done(); }
  if (d.erpmkest && m) { m.estilo = d.erpmkest; return done(); }
  if (d.erpmkdel && m) { m.logo = ''; erpAud('Tirou o logo', 'config'); return done(); }
  if (d.erpmkreset && m) { if (!confirm('Voltar logo, cor e textos ao padrão?')) return; erpGymData(ctx).marca = { nomeApp: ctx.nome, cor: '#2E86DE', estilo: 'escuro', logo: '', boasVindas: 'Bem-vindo à ' + ctx.nome + '! Bons treinos.', mostrarSinapse: true }; erpAud('Voltou a marca ao padrão', 'config'); return done('Marca voltou ao padrão.'); }
  if (d.erpaudmod !== undefined && t.hasAttribute('data-erpaudmod')) { ERP_UI.audMod = d.erpaudmod; return render(); }
  if (d.erpaudcsv) { var rows = [['quando', 'quem', 'o_que', 'modulo', 'academia']].concat(sn.audit.map(function (x) { return [new Date(x.t).toLocaleString('pt-BR'), x.quem, x.txt, x.mod, x.gym ? erpGymName(x.gym) : 'Sinapse']; })); return erpCsvDown('registro-de-alteracoes.csv', rows); }
  if (d.erplgnovo) { var S = erpScope(); return erpSimpleForm('lgnovo', 'Registrar pedido do titular', erpField('Aluno', '<select class="inp" name="aluno">' + S.alunos.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome); }).map(function (a) { return '<option value="' + a.id + '">' + esc(a.nome) + '</option>'; }).join('') + '</select>') + erpField('O que a pessoa pediu', '<select class="inp" name="tipo">' + Object.keys(ERP_LG_TIPOS).map(function (k) { return '<option value="' + k + '">' + ERP_LG_TIPOS[k] + '</option>'; }).join('') + '</select>') + '<p class="note">A lei dá 15 dias para responder.</p>'); }
  if (d.erplgexp) return erpLgExport(d.erplgexp);
  if (d.erplganon) { if (!confirm('Anonimizar este aluno? Nome, CPF, telefone e e-mail viram códigos. Não dá para desfazer.')) return; var p = sn.lgpd.pedidos.filter(function (q) { return q.id === d.erplganon; })[0], a = erpFind(erpScope().alunos, p.aluno); if (a) { var cod = 'Aluno ' + a.id.slice(-4).toUpperCase(); erpAud('Anonimizou ' + a.nome + ' (LGPD)', 'lgpd', a.gym); a.nome = cod; a.tel = '—'; a.email = ''; a.obs = ''; var fx = erpGymData({ id: a.gym }).fx; if (fx) fx.cpfs[a.id] = ''; } p.st = 'concluido'; return done('Dados anonimizados.'); }
  if (d.erplgok) { var q = sn.lgpd.pedidos.filter(function (z) { return z.id === d.erplgok; })[0]; q.st = 'concluido'; erpAud('Concluiu pedido LGPD: ' + ERP_LG_TIPOS[q.tipo], 'lgpd'); return done('Pedido concluído.'); }
  if (d.erpsnnovo) return erpSnForm('');
  if (d.erpsned) return erpSnForm(d.erpsned);
  if (d.erpsncusto) return erpSimpleForm('sncusto', 'Novo custo da Sinapse', erpField('Descrição', '<input class="inp" name="desc" required>') + '<div class="erp-grid2">' + erpField('Categoria', '<select class="inp" name="cat"><option>Infraestrutura</option><option>Fiscal</option><option>Administrativo</option><option>Comercial</option><option>Ferramentas</option><option>Pessoal</option></select>') + erpField('Valor por mês (R$)', '<input class="inp" name="valor" inputmode="decimal" required>') + '</div>');
  if (d.erpsncdel) { sn.custos = sn.custos.filter(function (c) { return c.id !== d.erpsncdel; }); return done(); }
  if (d.erpchnovo) return erpSimpleForm('snch', 'Novo chamado', erpField('Academia', '<select class="inp" name="gym">' + erpGyms().map(function (g) { return '<option value="' + g.id + '">' + esc(g.nome) + '</option>'; }).join('') + '</select>') + erpField('O que aconteceu', '<input class="inp" name="titulo" required>') + erpField('Prioridade', '<select class="inp" name="prio"><option value="media">Média</option><option value="alta">Alta</option><option value="baixa">Baixa</option></select>'));
  if (d.erpchst) { ERP_UI.chSt = d.erpchst; return render(); }
  if (d.erpchmv) { var z = d.erpchmv.split('|'), ch = sn.chamados.filter(function (c) { return c.id === z[0]; })[0]; ch.st = z[1]; return done(z[1] === 'resolvido' ? 'Chamado resolvido.' : 'Chamado assumido.'); }
}, true);
document.addEventListener('change', function (e) {
  var el = e.target, ctx = erpCtx(); if (!ctx) return; var d = erpGymData(ctx);
  if (el.matches('[data-erpcfg]')) { var k = el.dataset.erpcfg.split('.'); erpSN(); if (k.length > 1) d.cfg[k[0]][k[1]] = el.value; else d.cfg[k[0]] = k[0] === 'cap' ? (parseInt(el.value, 10) || d.cfg.cap) : el.value; if (k[0] === 'cap') d.cap = d.cfg.cap; erpAud('Mudou ' + (el.closest('.erp-f') ? el.closest('.erp-f').querySelector('span').textContent : k.join('.')) + ' nos dados da academia', 'config'); erpSave(); erpToast('Salvo.'); }
  if (el.matches('[data-erphora]')) { var h = el.dataset.erphora.split('|'); d.cfg.horas[+h[0]][+h[1]] = el.value; erpSave(); erpToast('Horário salvo.'); }
  if (el.matches('[data-erpfech]')) { var hh = d.cfg.horas[+el.dataset.erpfech]; if (el.checked) { hh[1] = ''; hh[2] = ''; } else { hh[1] = '06:00'; hh[2] = '22:00'; } erpAud('Mudou o horário de ' + ERP_DIAS[hh[0]], 'config'); erpSave(); render(); }
  if (el.matches('[data-erpmk]')) { d.marca[el.dataset.erpmk] = el.value; erpAud('Mudou o texto da marca', 'config'); erpSave(); render(); }
  if (el.matches('[data-erpmksn]')) { d.marca.mostrarSinapse = el.checked; erpSave(); render(); }
  if (el.matches('[data-erpmkcorlivre]')) { d.marca.cor = el.value; erpAud('Mudou a cor da marca', 'config'); erpSave(); render(); }
  if (el.matches('[data-erpmklogo]') && el.files[0]) erpImgReduce(el.files[0], 512, function (u) { d.marca.logo = u; erpAud('Enviou um novo logo', 'config'); erpSave(); render(); erpToast('Logo atualizado.'); });
});
function erpCsvDown(nome, rows) { var csv = '\ufeff' + rows.map(function (r) { return r.map(function (v) { v = String(v == null ? '' : v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';'); }).join('\n'); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); erpToast('Planilha baixada: ' + (rows.length - 1) + ' linhas.'); }
// registro automático: todo formulário salvo do ERP entra no registro de alterações
var ERP_AUD_FORMS = { aluno: ['Cadastrou aluno', 'alunos'], lead: ['Cadastrou interessado', 'alunos'], plano: ['Salvou plano', 'planos'], contrato: ['Criou contrato', 'contratos'], conta: ['Lançou conta a pagar', 'financeiro'], mov: ['Lançou no caixa', 'financeiro'], prod: ['Cadastrou produto', 'loja'], ljprod: ['Salvou produto', 'loja'], staff: ['Cadastrou funcionário', 'equipe'], fxcanc: ['Cancelou nota fiscal', 'fiscal'], fxnova: ['Emitiu nota avulsa', 'fiscal'], fxresp: ['Mudou o responsável financeiro', 'fiscal'], fxcert: ['Trocou o certificado A1', 'fiscal'], meta: ['Mudou meta', 'geral'], aval: ['Registrou avaliação física', 'alunos'] };
document.addEventListener('submit', function (e) { var f = e.target.closest && e.target.closest('form[data-erpform]'); if (!f) return; var k = ERP_AUD_FORMS[f.dataset.erpform]; if (!k) return; var n = f.querySelector('[name=nome],[name=desc],[data-erpljf=nome]'); setTimeout(function () { if (!document.querySelector('#ov form[data-erpform="' + f.dataset.erpform + '"] .erp-err:not([hidden])')) { erpAud(k[0] + (n && n.value ? ': ' + n.value : ''), k[1]); erpSave(); } }, 50); }, true);
document.addEventListener('click', function (e) { var t = e.target.closest('[data-erppay],[data-erpacordo],[data-erpregra]'); if (!t) return; setTimeout(function () { erpAud(t.dataset.erppay !== undefined ? 'Registrou um pagamento' : 'Registrou acordo de pagamento', 'financeiro'); erpSave(); }, 60); });

// =====================================================================
// Bloco B (22/12): Contratos (assinatura digital, trancamento e transferência, cancelamentos),
// Financeiro (régua de cobrança, conciliação bancária, Wellhub e TotalPass, centros de custo) e Relatórios.
// =====================================================================
function erpEnsureB(g, d) {
  if (d.vb === 1) return d; var r = erpRng('b-' + g.id), now = Date.now(), DAY = 864e5;
  d.modeloContrato = d.modeloContrato || 'CONTRATO DE PRESTAÇÃO DE SERVIÇOS — {academia}\n\nAluno: {aluno}, CPF {cpf}.\nPlano: {plano}, {meses} meses, {valor} por mês, vencimento todo dia {dia}.\nInício em {inicio} e fim em {fim}.\n\n1. A academia oferece o uso das instalações nos horários do plano.\n2. O aluno pode trancar o plano por até {trancMax} dias por ano, com aviso pelo app ou na recepção.\n3. Cancelamento: aviso prévio de {aviso} dias. Em plano com fidelidade, multa de {multa}% sobre as mensalidades que faltam.\n4. Os dados pessoais seguem a Política de Privacidade (LGPD).\n\nAssinado eletronicamente por {aluno} em {dataAssinatura}.';
  d.regrasCt = d.regrasCt || { trancMax: 60, trancMin: 15, aviso: 30, multa: 20, taxaTransf: 50 };
  d.contratos.forEach(function (c) { if (c.ass) return; c.ass = c.assinado ? { st: 'assinado', t: c.inicio + DAY, ip: '189.10.' + Math.floor(r() * 255) + '.' + Math.floor(r() * 255), via: r() > 0.5 ? 'app' : 'link' } : { st: r() > 0.5 ? 'enviado' : 'pendente', t: r() > 0.5 ? now - Math.floor(r() * 5) * DAY : 0, visto: r() > 0.5 }; });
  d.tranc = d.tranc || d.contratos.filter(function (c) { return c.status === 'trancado'; }).map(function (c, i) { return { id: g.id + '-tr' + i, contrato: c.id, aluno: c.aluno, ini: now - 10 * DAY, fim: now + 20 * DAY, motivo: ['Viagem', 'Lesão', 'Cirurgia'][i % 3], st: 'ativo' }; });
  d.transf = d.transf || [];
  d.cancReq = d.cancReq || d.contratos.filter(function (c) { return c.status === 'ativo'; }).slice(0, 2).map(function (c, i) { return { id: g.id + '-cr' + i, contrato: c.id, aluno: c.aluno, t: now - (i * 4 + 2) * DAY, motivo: i ? 'Mudança de cidade' : 'Preço', st: 'aviso' }; });
  d.regua = d.regua || [{ k: 'd-3', dia: -3, canal: 'App + WhatsApp', msg: 'Oi {nome}! Sua mensalidade de {valor} vence em 3 dias. Pague pelo Pix ou cartão no app.', on: true }, { k: 'd0', dia: 0, canal: 'App + WhatsApp', msg: 'Hoje vence sua mensalidade de {valor}. Toque para pagar.', on: true }, { k: 'd+1', dia: 1, canal: 'WhatsApp + e-mail', msg: '{nome}, não identificamos o pagamento de {valor}. Se já pagou, desconsidere.', on: true }, { k: 'd+5', dia: 5, canal: 'WhatsApp + ligação', msg: 'Sua entrada fica bloqueada amanhã. Regularize no app ou na recepção.', on: true }, { k: 'd+6', dia: 6, canal: 'Catraca', msg: 'Bloqueio automático na catraca (regra de Recepção › Bloqueios).', on: true }, { k: 'd+30', dia: 30, canal: 'E-mail', msg: 'Proposta de acordo: parcele o valor em aberto.', on: false }];
  d.reguaLog = d.reguaLog || []; for (var i = 0; i < (d.alunos.length && !d.real ? 14 : 0); i++) d.reguaLog.push({ t: now - i * 0.7 * DAY, etapa: d.regua[i % 5].k, aluno: d.alunos[Math.floor(r() * d.alunos.length)].id, res: r() > 0.35 ? 'entregue' : r() > 0.5 ? 'lida' : 'pagou' });
  d.extrato = d.extrato || erpGerarExtrato(g, d, r);
  d.agregLog = d.agregLog || (function () { var L = []; for (var k = 0; k < 30; k++) { var t = now - k * DAY; L.push({ t: t, wellhub: Math.round(d.agreg.wellhub / 30 * (0.6 + r() * 0.8)), totalpass: Math.round(d.agreg.totalpass / 30 * (0.6 + r() * 0.8)) }); } return L; })();
  d.agregCfg = d.agregCfg || { wellhub: { on: true, valor: 9.9, plano: 'Básico+', repasse: 'até dia 15 do mês seguinte' }, totalpass: { on: true, valor: 8.5, plano: 'TP3', repasse: 'até dia 20 do mês seguinte' } };
  d.orcamento = d.orcamento || (function () { var o = {}; ERP_CENTROS.forEach(function (c) { var s = 0, n = 0; d.contas.forEach(function (x) { if (x.centro === c[0]) { s += x.valor; n++; } }); o[c[0]] = Math.round((n ? s / 3 : 300) * (0.95 + r() * 0.15)); }); return o; })();
  d.vb = 1; erpSave(); return d;
}
function erpGerarExtrato(g, d, r) {
  var L = [], now = Date.now(), DAY = 864e5, k = 0;
  d.contratos.forEach(function (c) { c.parcelas.forEach(function (p) { if (p.status === 'pago' && p.pagoEm > now - 20 * DAY) { var a = erpFind(d.alunos, c.aluno), taxa = p.meio === 'cartao_mp' ? 0.0499 : p.meio === 'boleto_asaas' ? 0 : 0.0099; L.push({ id: g.id + '-ex' + (k++), t: p.pagoEm + DAY, desc: (p.meio === 'cartao_mp' ? 'MERCADO PAGO REPASSE ' : p.meio === 'dinheiro' ? 'DEPOSITO DINHEIRO ' : 'ASAAS PIX ') + (a ? a.nome.split(' ')[0].toUpperCase() : ''), valor: Math.round(p.valor * (1 - taxa) * 100) / 100, tipo: 'c', match: r() > 0.25 ? c.id : '', taxa: Math.round(p.valor * taxa * 100) / 100 }); } }); });
  d.contas.forEach(function (x) { if (x.pago && x.pagoEm > now - 20 * DAY) L.push({ id: g.id + '-ex' + (k++), t: x.pagoEm, desc: 'PAGTO ' + x.desc.toUpperCase().slice(0, 24), valor: -x.valor, tipo: 'd', match: r() > 0.2 ? x.id : '' }); });
  L.push({ id: g.id + '-ex' + (k++), t: now - 4 * DAY, desc: 'TARIFA PACOTE SERVICOS', valor: -39.9, tipo: 'd', match: '' }, { id: g.id + '-ex' + (k++), t: now - 6 * DAY, desc: 'GYMPASS SERVICOS LTDA', valor: Math.round(d.agreg.wellhub * 9.9 * 100) / 100, tipo: 'c', match: '' });
  return L.sort(function (a, b) { return b.t - a.t; });
}
function erpGB(g) { var d = erpGD3(g); return erpEnsureB(g, d); }
function erpSB() { var S = erpScope2(); S.d = {}; S.gyms.forEach(function (g) { S.d[g.id] = erpGB(g); }); return S; }
function erpPreencher(tpl, S, c) { var a = erpFind(S.alunos, c.aluno), pl = erpFind(S.planos, c.plano), d = erpGB({ id: c.gym || a.gym }), cfg = d.cfg || {}, rc = d.regrasCt, fx = d.fx; var mensal = c.parcelas && c.parcelas[0] ? c.parcelas[0].valor : c.valor;
  var M = { academia: cfg.fantasia || erpGymName(a.gym), aluno: a ? a.nome : '', cpf: fx && fx.cpfs[c.aluno] || '___.___.___-__', plano: pl ? pl.nome : '', meses: pl ? pl.meses : '', valor: erpBRL(mensal), dia: c.dia || 10, inicio: erpData(c.inicio), fim: erpData(c.fim), trancMax: rc.trancMax, aviso: rc.aviso, multa: rc.multa, dataAssinatura: c.ass && c.ass.st === 'assinado' ? erpData(c.ass.t) : '(aguardando assinatura)' };
  return tpl.replace(/\{(\w+)\}/g, function (m, k) { return M[k] !== undefined ? M[k] : m; }); }
Object.assign(ERP_PAGES, { assinatura: function () { return erpAssin(); }, trancamento: function () { return erpTranc(); }, cancelamentos: function () { return erpCancPg(); }, regua: function () { return erpReguaPg(); }, conciliacao: function () { return erpConcil(); }, repasses: function () { return erpRepasses(); }, centros: function () { return erpCentros(); }, relatorios: function () { return erpRelat(); } });
// ---------- Assinatura digital ----------
function erpAssin() {
  var S = erpSB(), f = ERP_UI.asSt || 'pend', L = S.contratos.filter(function (c) { return c.status !== 'cancelado'; }), st = function (c) { return c.ass ? c.ass.st : 'pendente'; };
  var V = L.filter(function (c) { return f === 'todos' || (f === 'pend' ? st(c) !== 'assinado' : st(c) === 'assinado'); });
  var lab = { pendente: ['warn', 'Não enviado'], enviado: ['mut', 'Enviado'], assinado: ['ok', 'Assinado'] };
  return '<div class="bento">' + erpHead('Planos e contratos', 'Assinatura digital', 'O aluno assina pelo app ou por um link, com registro de data, hora, IP e aparelho. Modelo de exemplo, sem validade jurídica até ligar ao serviço de assinatura.', erpBtn('Editar modelo do contrato', 'data-erpasmod="1"') + erpBtn('Enviar todos os pendentes', 'data-erpasall="1"', true)) +
    erpKpi('Assinados', String(L.filter(function (c) { return st(c) === 'assinado'; }).length), 'de ' + L.length + ' contratos', 'ok') + erpKpi('Enviados', String(L.filter(function (c) { return st(c) === 'enviado'; }).length), 'aguardando o aluno') + erpKpi('Não enviados', String(L.filter(function (c) { return st(c) === 'pendente'; }).length), 'mande pelo app', 'warn') + erpKpi('Viram e não assinaram', String(L.filter(function (c) { return st(c) === 'enviado' && c.ass.visto; }).length), 'vale lembrar na recepção') +
    '<div class="tile s12"><div class="erp-chips">' + [['pend', 'Faltam assinar'], ['ok', 'Assinados'], ['todos', 'Todos']].map(function (x) { return '<button class="' + (f === x[0] ? 'on' : '') + '" data-erpasst="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
    erpT(['Aluno', 'Plano', 'Início', 'Situação', 'Detalhe', ''], V.map(function (c) { var a = erpFind(S.alunos, c.aluno), pl = erpFind(S.planos, c.plano), s = st(c); return erpTr(['<b class="click" data-erpaluno="' + c.aluno + '">' + esc(a ? a.nome : '') + '</b>' + (S.gyms.length > 1 ? '<small>' + esc(erpGymName(c.gym)) + '</small>' : ''), esc(pl ? pl.nome : ''), erpData(c.inicio), '<span class="erp-st ' + lab[s][0] + '">' + lab[s][1] + '</span>', s === 'assinado' ? '<small>' + erpData(c.ass.t) + ' · pelo ' + c.ass.via + ' · IP ' + c.ass.ip + '</small>' : s === 'enviado' ? '<small>enviado ' + erpData(c.ass.t) + (c.ass.visto ? ' · aluno abriu' : '') + '</small>' : '—', erpBtn('Ver contrato', 'data-erpasver="' + c.id + '"') + ' ' + (s === 'assinado' ? '' : erpBtn(s === 'enviado' ? 'Reenviar' : 'Enviar', 'data-erpasenv="' + c.id + '"') + ' ' + erpBtn('Simular assinatura', 'data-erpasok="' + c.id + '"'))]); }), 'Nada aqui.') + '</div></div>';
}
function erpAsVer(id) { var S = erpSB(), c = erpFind(S.contratos, id), d = S.d[c.gym]; erpModal('<div class="mh"><div><h3>Contrato</h3><div class="sub" style="margin:2px 0 0">' + (c.ass && c.ass.st === 'assinado' ? 'Assinado em ' + erpData(c.ass.t) + ' · IP ' + c.ass.ip : 'Aguardando assinatura') + '</div></div><button class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody"><pre class="erp-doc">' + esc(erpPreencher(d.modeloContrato, S, c)) + '</pre></div><div class="erp-acts end"><button class="btn" data-erpasprint="1">Imprimir ou salvar PDF</button><button class="btn pri" data-ovx>Fechar</button></div>', 'wide'); }
// ---------- Trancamento e transferência ----------
function erpTranc() {
  var S = erpSB(), T = [], X = []; S.gyms.forEach(function (g) { S.d[g.id].tranc.forEach(function (t) { t.gym = g.id; T.push(t); }); S.d[g.id].transf.forEach(function (t) { t.gym = g.id; X.push(t); }); });
  var g0 = erpCtx() || S.gyms[0], rc = S.d[g0.id].regrasCt;
  return '<div class="bento">' + erpHead('Planos e contratos', 'Trancamento e transferência', 'Pausar o plano por um tempo (as mensalidades e o fim do contrato andam junto) ou passar o plano para outra pessoa ou outra unidade.', erpBtn('Trancar plano', 'data-erptrnovo="1"', true) + erpBtn('Transferir plano', 'data-erptfnovo="1"')) +
    erpKpi('Trancados agora', String(T.filter(function (t) { return t.st === 'ativo'; }).length), 'planos pausados') + erpKpi('Voltam em 7 dias', String(T.filter(function (t) { return t.st === 'ativo' && t.fim - Date.now() < 7 * 864e5; }).length), 'avise o aluno') + erpKpi('Transferências', String(X.length), 'neste ano') + erpKpi('Regra', rc.trancMin + ' a ' + rc.trancMax + ' dias', 'por ano · taxa de transferência ' + erpBRL(rc.taxaTransf)) +
    '<div class="tile s8"><div class="erp-th"><h3>Trancamentos</h3></div>' + erpT(['Aluno', 'Período', 'Motivo', 'Situação', ''], T.map(function (t) { var a = erpFind(S.alunos, t.aluno); return erpTr(['<b>' + esc(a ? a.nome : '') + '</b>', erpData(t.ini) + ' a ' + erpData(t.fim) + '<small>' + Math.round((t.fim - t.ini) / 864e5) + ' dias</small>', esc(t.motivo), t.st === 'ativo' ? '<span class="erp-st warn">Trancado · volta em ' + Math.max(0, erpDias(t.fim)) + ' dias</span>' : '<span class="erp-st ok">Encerrado</span>', t.st === 'ativo' ? erpBtn('Destrancar agora', 'data-erptrfim="' + t.id + '"') : '']); }), 'Nenhum trancamento.') + '</div>' +
    '<div class="tile s4 erp-plan"><h3>Regras · ' + esc(g0.nome) + '</h3>' + [['trancMin', 'Mínimo por trancamento (dias)'], ['trancMax', 'Máximo por ano (dias)'], ['taxaTransf', 'Taxa de transferência (R$)']].map(function (x) { return erpField(x[1], '<input class="inp" inputmode="numeric" data-erprc="' + x[0] + '" value="' + rc[x[0]] + '"' + (erpCtx() ? '' : ' disabled') + '>'); }).join('') + erpCtxNeeded() + '</div>' +
    '<div class="tile s12"><div class="erp-th"><h3>Transferências</h3></div>' + erpT(['Data', 'De', 'Para', 'Tipo', 'Taxa'], X.map(function (t) { var a = erpFind(S.alunos, t.de), b = erpFind(S.alunos, t.para); return erpTr([erpData(t.t), esc(a ? a.nome : ''), t.tipo === 'unidade' ? esc(erpGymName(t.paraGym)) : esc(b ? b.nome : t.paraNome || ''), t.tipo === 'unidade' ? 'Outra unidade' : 'Outra pessoa', erpBRL(t.taxa)]); }), 'Nenhuma transferência ainda.') + '</div></div>';
}
// ---------- Cancelamentos ----------
function erpMulta(S, c) { var d = S.d[c.gym], pl = erpFind(S.planos, c.plano), ult = Date.now() + d.regrasCt.aviso * 864e5, mensal = c.parcelas.length ? c.parcelas[c.parcelas.length - 1].valor : c.valor, n = Math.max(0, Math.round((c.fim - ult) / (30 * 864e5))), rest = { length: n }, soma = n * mensal; return { fidel: !!(pl && pl.fidel), restantes: rest.length, base: soma, multa: pl && pl.fidel ? Math.round(soma * d.regrasCt.multa) / 100 : 0, aviso: d.regrasCt.aviso, ultimo: Date.now() + d.regrasCt.aviso * 864e5 }; }
function erpCancPg() {
  var S = erpSB(), R = []; S.gyms.forEach(function (g) { S.d[g.id].cancReq.forEach(function (x) { x.gym = g.id; R.push(x); }); }); R.sort(function (a, b) { return b.t - a.t; });
  var lab = { aviso: ['warn', 'Em aviso prévio'], concluido: ['mut', 'Cancelado'], revertido: ['ok', 'Ficou'] };
  return '<div class="bento">' + erpHead('Planos e contratos', 'Cancelamentos', 'Pedido de cancelamento com aviso prévio, cálculo da multa de fidelidade e termo de encerramento. Antes, vale tentar salvar o aluno em Retenção.', erpBtn('Novo pedido de cancelamento', 'data-erpcrnovo="1"', true)) +
    erpKpi('Em aviso prévio', String(R.filter(function (x) { return x.st === 'aviso'; }).length), 'ainda podem ficar', 'warn') + erpKpi('Revertidos', String(R.filter(function (x) { return x.st === 'revertido'; }).length), 'desistiram de sair', 'ok') + erpKpi('Cancelados', String(R.filter(function (x) { return x.st === 'concluido'; }).length), 'contratos encerrados') + erpKpi('Multas', erpBRL(R.filter(function (x) { return x.st === 'concluido'; }).reduce(function (s, x) { return s + (x.multa || 0); }, 0)), 'cobradas') +
    '<div class="tile s12">' + erpT(['Aluno', 'Pedido em', 'Motivo', 'Último dia', 'Multa', 'Situação', ''], R.map(function (x) { var c = erpFind(S.contratos, x.contrato), a = erpFind(S.alunos, x.aluno), m = c ? erpMulta(S, c) : { multa: 0, fidel: false }; var ult = x.t + S.d[x.gym].regrasCt.aviso * 864e5; return erpTr(['<b class="click" data-erpaluno="' + x.aluno + '">' + esc(a ? a.nome : '') + '</b>', erpData(x.t), esc(x.motivo), erpData(ult), m.fidel ? erpBRL(x.multa != null ? x.multa : m.multa) + '<small>' + S.d[x.gym].regrasCt.multa + '% de ' + m.restantes + ' mensalidades</small>' : 'Sem fidelidade', '<span class="erp-st ' + lab[x.st][0] + '">' + lab[x.st][1] + '</span>', x.st === 'aviso' ? erpBtn('Ficou', 'data-erpcrmv="' + x.id + '|revertido"') + ' ' + erpBtn('Encerrar contrato', 'data-erpcrmv="' + x.id + '|concluido"', true) : '']); }), 'Nenhum pedido.') + '</div></div>';
}
// ---------- Régua de cobrança ----------
function erpReguaPg() {
  var S = erpSB(), g = erpCtx() || S.gyms[0], d = S.d[g.id], ed = !!erpCtx(), L = []; S.gyms.forEach(function (gg) { S.d[gg.id].reguaLog.forEach(function (x) { x.gym = gg.id; L.push(x); }); }); L.sort(function (a, b) { return b.t - a.t; });
  var pagou = L.filter(function (x) { return x.res === 'pagou'; }).length;
  return '<div class="bento">' + erpHead('Financeiro', 'Régua de cobrança', 'Mensagens automáticas antes e depois do vencimento. Cada etapa pode ser ligada, desligada e ter o texto mudado.', '') +
    erpKpi('Mensagens (14 dias)', String(L.length), 'enviadas pela régua') + erpKpi('Pagaram depois', String(pagou), Math.round(pagou / Math.max(1, L.length) * 100) + '% das mensagens', 'ok') + erpKpi('Etapas ligadas', String(d.regua.filter(function (x) { return x.on; }).length) + ' de ' + d.regua.length, esc(g.nome)) + erpKpi('Canal principal', 'WhatsApp', 'oficial (modelo de exemplo)') +
    '<div class="tile s12"><div class="erp-regua2">' + d.regua.map(function (x, i) { return '<div class="erp-rg ' + (x.on ? '' : 'off') + '"><div class="erp-rg-h"><b>' + (x.dia === 0 ? 'No dia' : x.dia < 0 ? x.dia * -1 + ' dias antes' : x.dia + ' dia' + (x.dia > 1 ? 's' : '') + ' depois') + '</b><label class="erp-sw"><input type="checkbox" data-erprgon="' + i + '"' + (x.on ? ' checked' : '') + (ed ? '' : ' disabled') + '><span>' + (x.on ? 'Ligada' : 'Desligada') + '</span></label></div><small>' + esc(x.canal) + '</small><textarea class="inp" rows="3" data-erprgmsg="' + i + '"' + (ed && x.canal !== 'Catraca' ? '' : ' disabled') + '>' + esc(x.msg) + '</textarea></div>'; }).join('') + '</div>' + erpCtxNeeded('Mostrando a ' + esc(g.nome) + '. Escolha uma academia no menu para mudar a régua.') + '<p class="note">Use {nome} e {valor}. O envio real usa o WhatsApp oficial e o e-mail quando estiverem ligados em Integrações.</p></div>' +
    '<div class="tile s12"><div class="erp-th"><h3>Últimos envios</h3></div>' + erpT(['Quando', 'Aluno', 'Etapa', 'Resultado'], L.slice(0, 15).map(function (x) { var a = erpFind(S.alunos, x.aluno); return erpTr([erpData(x.t) + ' ' + erpHora(x.t), esc(a ? a.nome : ''), x.etapa.toUpperCase(), '<span class="erp-st ' + (x.res === 'pagou' ? 'ok' : 'mut') + '">' + { entregue: 'Entregue', lida: 'Lida', pagou: 'Pagou' }[x.res] + '</span>']); })) + '</div></div>';
}
// ---------- Conciliação bancária ----------
function erpConcil() {
  var S = erpSB(), f = ERP_UI.cbSt || 'pend', E = []; S.gyms.forEach(function (g) { S.d[g.id].extrato.forEach(function (x) { x.gym = g.id; E.push(x); }); }); E.sort(function (a, b) { return b.t - a.t; });
  var V = E.filter(function (x) { return f === 'todos' || (f === 'pend' ? !x.match : !!x.match); }), ok = E.filter(function (x) { return x.match; }).length;
  var ent = E.filter(function (x) { return x.valor > 0; }).reduce(function (s, x) { return s + x.valor; }, 0), sai = E.filter(function (x) { return x.valor < 0; }).reduce(function (s, x) { return s + x.valor; }, 0), taxas = E.reduce(function (s, x) { return s + (x.taxa || 0); }, 0);
  return '<div class="bento">' + erpHead('Financeiro', 'Conciliação bancária', 'Confere o extrato do banco com o que o ERP tem: mensalidades recebidas e contas pagas. O que bate sozinho fica verde; o resto você liga com um clique.', '<label class="btn">Importar extrato (.csv)<input type="file" accept=".csv,.txt" data-erpcbup hidden></label>' + erpBtn('Conciliar automático', 'data-erpcbauto="1"', true)) +
    erpKpi('Conciliados', Math.round(ok / Math.max(1, E.length) * 100) + '%', ok + ' de ' + E.length + ' lançamentos', 'ok') + erpKpi('Entradas no extrato', erpBRL(ent), 'últimos 20 dias') + erpKpi('Saídas no extrato', erpBRL(-sai), 'últimos 20 dias') + erpKpi('Taxas dos meios', erpBRL(taxas), 'cartão e Pix', 'warn') +
    '<div class="tile s12"><div class="erp-chips">' + [['pend', 'Faltam conciliar'], ['ok', 'Conciliados'], ['todos', 'Todos']].map(function (x) { return '<button class="' + (f === x[0] ? 'on' : '') + '" data-erpcbst="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
    erpT(['Data', 'Descrição no banco', 'Valor', 'No ERP', ''], V.map(function (x) { var m = x.match ? (erpFind(S.contratos, x.match) || erpFind(S.contas, x.match)) : null, mt = m ? (m.parcelas ? 'Mensalidade · ' + esc((erpFind(S.alunos, m.aluno) || {}).nome || '') : 'Conta · ' + esc(m.desc)) : x.manual || ''; return erpTr([erpData(x.t), '<b>' + esc(x.desc) + '</b>' + (S.gyms.length > 1 ? '<small>' + esc(erpGymName(x.gym)) + '</small>' : ''), '<span class="' + (x.valor < 0 ? 'neg' : 'pos') + '">' + erpBRL(x.valor) + '</span>' + (x.taxa ? '<small>taxa ' + erpBRL(x.taxa) + '</small>' : ''), x.match ? '<span class="erp-st ok">' + (mt || 'Conciliado') + '</span>' : '<span class="erp-st warn">Sem par</span>', x.match ? erpBtn('Desfazer', 'data-erpcbun="' + x.id + '"') : erpBtn('Ligar', 'data-erpcbmatch="' + x.id + '"', true)]); }), 'Tudo conciliado.') + '<p class="note">Formato do .csv: data;descrição;valor (o que os bancos exportam). Na versão ligada, o extrato chega sozinho pelo Open Finance ou pelo arquivo OFX.</p></div></div>';
}
function erpCbMatch(id) {
  var S = erpSB(), x = null; S.gyms.forEach(function (g) { S.d[g.id].extrato.forEach(function (e) { if (e.id === id) x = e; }); }); if (!x) return;
  var op = x.valor > 0 ? S.contratos.filter(function (c) { return c.gym === x.gym; }).map(function (c) { var a = erpFind(S.alunos, c.aluno), p = c.parcelas.filter(function (q) { return q.status === 'pago'; }).pop(); return [c.id, 'Mensalidade · ' + (a ? a.nome : '') + (p ? ' · ' + erpBRL(p.valor) : ''), p ? Math.abs(p.valor - x.valor) : 999]; }) : S.contas.filter(function (c) { return c.gym === x.gym && c.pago; }).map(function (c) { return [c.id, 'Conta · ' + c.desc + ' · ' + erpBRL(c.valor), Math.abs(c.valor + x.valor)]; });
  op.sort(function (a, b) { return a[2] - b[2]; });
  erpModal('<form data-erpform="cbmatch"><div class="mh"><h3>Ligar lançamento do banco</h3><button type="button" class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody"><input type="hidden" name="id" value="' + id + '"><p><b>' + esc(x.desc) + '</b> · ' + erpBRL(x.valor) + ' · ' + erpData(x.t) + '</p>' + erpField('Corresponde a', '<select class="inp" name="par">' + op.slice(0, 40).map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('') + '<option value="tarifa">Tarifa bancária (lançar como despesa)</option><option value="outro">Outra receita ou despesa</option></select>') + '<p class="note">Os mais parecidos no valor aparecem primeiro.</p><div class="erp-err" hidden></div></div><div class="erp-acts end"><button type="button" class="btn" data-ovx>Cancelar</button><button class="btn pri" type="submit">Ligar</button></div></form>');
}
// ---------- Wellhub e TotalPass ----------
function erpRepasses() {
  var S = erpSB(), now = new Date(), mesIni = new Date(now.getFullYear(), now.getMonth(), 1).getTime(), R = [];
  S.gyms.forEach(function (g) { var d = S.d[g.id], m = d.agregLog.filter(function (x) { return x.t >= mesIni; }), w = m.reduce(function (s, x) { return s + x.wellhub; }, 0), t = m.reduce(function (s, x) { return s + x.totalpass; }, 0); R.push({ g: g, d: d, w: w, t: t, vw: w * d.agregCfg.wellhub.valor, vt: t * d.agregCfg.totalpass.valor }); });
  var tot = R.reduce(function (s, x) { return s + x.vw + x.vt; }, 0);
  return '<div class="bento">' + erpHead('Financeiro', 'Wellhub e TotalPass', 'Visitas de alunos dos agregadores, valor por visita e o repasse previsto para cada academia. Modelo de exemplo, como se estivesse ligado às APIs.', '') +
    erpKpi('Visitas no mês', String(R.reduce(function (s, x) { return s + x.w + x.t; }, 0)), 'Wellhub + TotalPass') + erpKpi('Repasse previsto', erpBRL(tot), 'deste mês', 'ok') + erpKpi('Wellhub', String(R.reduce(function (s, x) { return s + x.w; }, 0)) + ' visitas', erpBRL(R.reduce(function (s, x) { return s + x.vw; }, 0))) + erpKpi('TotalPass', String(R.reduce(function (s, x) { return s + x.t; }, 0)) + ' visitas', erpBRL(R.reduce(function (s, x) { return s + x.vt; }, 0))) +
    R.map(function (x) { var c = x.d.agregCfg, last = x.d.agregLog.slice(0, 14).reverse(), mx = Math.max.apply(null, last.map(function (l) { return l.wellhub + l.totalpass; }).concat([1])); return '<div class="tile s6"><div class="erp-th"><h3>' + esc(x.g.nome) + '</h3><b>' + erpBRL(x.vw + x.vt) + '</b></div>' + erpT(['Agregador', 'Plano aceito', 'Por visita', 'Visitas', 'Repasse', 'Paga'], [erpTr(['Wellhub', c.wellhub.plano, erpBRL(c.wellhub.valor), String(x.w), erpBRL(x.vw), c.wellhub.repasse]), erpTr(['TotalPass', c.totalpass.plano, erpBRL(c.totalpass.valor), String(x.t), erpBRL(x.vt), c.totalpass.repasse])]) + '<div class="erp-hours" style="height:90px;margin-top:10px">' + last.map(function (l) { return '<div><i style="height:' + ((l.wellhub + l.totalpass) / mx * 100) + '%"></i><small>' + new Date(l.t).getDate() + '</small></div>'; }).join('') + '</div><small class="note">visitas por dia (14 dias)</small></div>'; }).join('') +
    '<div class="tile s12"><p class="note" style="margin:0">A conciliação confere o depósito do Wellhub (GYMPASS SERVICOS) e do TotalPass com o valor previsto aqui. O check-in desses alunos entra em Recepção.</p></div></div>';
}
// ---------- Centros de custo ----------
function erpCentros() {
  var S = erpSB(), ref = new Date(); ref.setDate(1); ref.setHours(0, 0, 0, 0); ref.setMonth(ref.getMonth() - 1); var fim = new Date(ref); fim.setMonth(fim.getMonth() + 1);
  var R = ERP_CENTROS.map(function (c) { var real = 0, orc = 0; S.gyms.forEach(function (g) { orc += S.d[g.id].orcamento[c[0]] || 0; }); S.contas.forEach(function (x) { if (x.centro === c[0] && x.venc >= ref.getTime() && x.venc < fim.getTime()) real += x.valor; }); return { c: c, real: real, orc: orc }; });
  var tr = R.reduce(function (s, x) { return s + x.real; }, 0), to = R.reduce(function (s, x) { return s + x.orc; }, 0), mx = Math.max.apply(null, R.map(function (x) { return Math.max(x.real, x.orc); }).concat([1]));
  return '<div class="bento">' + erpHead('Financeiro', 'Centros de custo', 'Despesas separadas por área, comparadas com o orçamento do mês. Mês fechado: ' + ref.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) + '.', '') +
    erpKpi('Gasto no mês', erpBRL(tr), 'todas as áreas') + erpKpi('Orçamento', erpBRL(to), 'planejado') + erpKpi('Diferença', erpBRL(to - tr), to >= tr ? 'abaixo do orçamento' : 'acima do orçamento', to >= tr ? 'ok' : 'bad') + erpKpi('Maior gasto', R.slice().sort(function (a, b) { return b.real - a.real; })[0].c[1], erpBRL(R.slice().sort(function (a, b) { return b.real - a.real; })[0].real)) +
    '<div class="tile s12">' + erpT(['Centro de custo', 'Gasto', 'Orçamento', 'Uso', ''], R.map(function (x) { var pct = x.orc ? x.real / x.orc * 100 : 0; return erpTr(['<b>' + x.c[1] + '</b>', erpBRL(x.real), erpCtx() ? '<input class="inp" style="max-width:130px" inputmode="decimal" data-erporc="' + x.c[0] + '" value="' + String(x.orc).replace('.', ',') + '">' : erpBRL(x.orc), '<div class="erp-prog sm" style="min-width:140px"><i style="width:' + Math.min(100, pct) + '%;' + (pct > 100 ? 'background:var(--bad)' : '') + '"></i></div><small class="' + (pct > 100 ? 'bad' : '') + '">' + Math.round(pct) + '%</small>', '<span class="erp-cc-bar"><i style="width:' + (x.real / mx * 100) + '%"></i></span>']); })) + erpCtxNeeded('Escolha uma academia no menu para mudar o orçamento.') + '</div></div>';
}
// ---------- Relatórios ----------
var ERP_REL = [
  ['fin', 'Financeiro', [['receitas', 'Receitas por mês'], ['inad', 'Inadimplência por aluno'], ['dre', 'Resultado (DRE) do mês'], ['pagar', 'Contas a pagar do mês']]],
  ['alu', 'Alunos', [['ativos', 'Alunos ativos por plano'], ['novos', 'Novos alunos (90 dias)'], ['cancel', 'Cancelamentos e motivos'], ['aniv', 'Aniversariantes do mês']]],
  ['fre', 'Frequência', [['freq', 'Frequência por aluno (30 dias)'], ['sumidos', 'Alunos sumidos']]],
  ['ven', 'Vendas e loja', [['funil', 'Funil de vendas'], ['loja', 'Vendas da loja'], ['estoque', 'Estoque atual']]],
  ['fis', 'Fiscal', [['notas', 'Notas emitidas no mês']]]];
function erpRelDados(k) {
  var S = erpSB(), now = Date.now(), DAY = 864e5, H, R = [];
  var st = function (a) { return erpAlunoStatus(S, a); };
  if (k === 'receitas') { H = ['Mês', 'Mensalidades', 'Balcão e loja', 'Agregadores', 'Total']; [5, 4, 3, 2, 1, 0].forEach(function (m) { var o = erpDREmes(S.gyms, m); R.push([o.label, erpBRL(o.mens), erpBRL(o.balcao), erpBRL(o.agreg), erpBRL(o.rec)]); }); }
  if (k === 'inad') { H = ['Aluno', 'Academia', 'Parcelas em atraso', 'Valor', 'Mais antiga']; S.contratos.forEach(function (c) { var at = c.parcelas.filter(function (p) { return p.status === 'atrasado'; }); if (at.length) { var a = erpFind(S.alunos, c.aluno); R.push([a ? a.nome : '', erpGymName(c.gym), at.length, erpBRL(at.reduce(function (s, p) { return s + p.valor; }, 0)), erpData(at[0].venc)]); } }); }
  if (k === 'dre') { var o = erpDREmes(S.gyms, 1); H = ['Linha', 'Valor']; R = [['Mensalidades', erpBRL(o.mens)], ['Balcão e loja', erpBRL(o.balcao)], ['Wellhub e TotalPass', erpBRL(o.agreg)], ['Receita total', erpBRL(o.rec)]].concat(Object.keys(o.desp).map(function (c) { var n = ERP_CENTROS.filter(function (x) { return x[0] === c; })[0]; return ['(−) ' + (n ? n[1] : c), erpBRL(o.desp[c])]; })).concat([['Resultado', erpBRL(o.res)], ['Margem', o.mg.toFixed(1).replace('.', ',') + '%']]); }
  if (k === 'pagar') { H = ['Vencimento', 'Conta', 'Centro', 'Valor', 'Situação']; var ini = new Date(); ini.setDate(1); S.contas.filter(function (x) { return x.venc >= ini.getTime(); }).sort(function (a, b) { return a.venc - b.venc; }).forEach(function (x) { R.push([erpData(x.venc), x.desc, (ERP_CENTROS.filter(function (c) { return c[0] === x.centro; })[0] || ['', ''])[1], erpBRL(x.valor), x.pago ? 'Paga' : 'Em aberto']); }); }
  if (k === 'ativos') { H = ['Plano', 'Academia', 'Alunos ativos', 'Receita mensal']; S.planos.forEach(function (p) { var cs = S.contratos.filter(function (c) { return c.plano === p.id && (c.status === 'ativo' || c.status === 'atrasado'); }); if (cs.length) R.push([p.nome, erpGymName(p.gym), cs.length, erpBRL(cs.reduce(function (s, c) { return s + (c.parcelas[0] ? c.parcelas[0].valor : 0); }, 0))]); }); }
  if (k === 'novos') { H = ['Aluno', 'Academia', 'Desde', 'Origem', 'Situação']; S.alunos.filter(function (a) { return now - a.desde < 90 * DAY; }).sort(function (a, b) { return b.desde - a.desde; }).forEach(function (a) { R.push([a.nome, erpGymName(a.gym), erpData(a.desde), a.origem, st(a)]); }); }
  if (k === 'cancel') { H = ['Aluno', 'Academia', 'Pedido em', 'Motivo', 'Resultado']; S.gyms.forEach(function (g) { S.d[g.id].cancel.concat(S.d[g.id].cancReq).forEach(function (x) { var a = erpFind(S.alunos, x.aluno); R.push([a ? a.nome : '', g.nome, erpData(x.t), x.motivo, { aberto: 'Em conversa', revertido: 'Ficou', cancelado: 'Cancelou', aviso: 'Aviso prévio', concluido: 'Cancelou' }[x.st] || x.st]); }); }); }
  if (k === 'aniv') { H = ['Aluno', 'Academia', 'Telefone', 'Situação']; var mm = new Date().getMonth(); S.alunos.filter(function (a) { return (a.id.charCodeAt(a.id.length - 1) % 12) === mm; }).forEach(function (a) { R.push([a.nome, erpGymName(a.gym), a.tel, st(a)]); }); }
  if (k === 'freq') { H = ['Aluno', 'Academia', 'Treinos em 30 dias', 'Último treino']; S.alunos.slice().sort(function (a, b) { return b.freq30 - a.freq30; }).forEach(function (a) { R.push([a.nome, erpGymName(a.gym), a.freq30, a.ultimo ? erpData(a.ultimo) : '—']); }); }
  if (k === 'sumidos') { H = ['Aluno', 'Academia', 'Dias sem treinar', 'Telefone']; S.alunos.filter(function (a) { return a.ultimo && now - a.ultimo > 10 * DAY; }).sort(function (a, b) { return a.ultimo - b.ultimo; }).forEach(function (a) { R.push([a.nome, erpGymName(a.gym), Math.round((now - a.ultimo) / DAY), a.tel]); }); }
  if (k === 'funil') { H = ['Etapa', 'Interessados', '% do total']; var tl = S.leads.length || 1; ERP_ETAPAS.forEach(function (e) { var n = S.leads.filter(function (l) { return l.etapa === e[0]; }).length; R.push([e[1], n, Math.round(n / tl * 100) + '%']); }); }
  if (k === 'loja') { H = ['Data', 'Aluno', 'Total', 'Pagamento', 'Situação']; S.gyms.forEach(function (g) { S.d[g.id].pedidos.forEach(function (p) { var a = erpFind(S.alunos, p.aluno); R.push([erpData(p.t), a ? a.nome : '', erpBRL(p.total), p.pag, p.st]); }); }); }
  if (k === 'estoque') { H = ['Produto', 'Academia', 'Estoque', 'Mínimo', 'Valor em estoque (custo)']; S.gyms.forEach(function (g) { S.d[g.id].produtos.forEach(function (p) { R.push([p.nome, g.nome, p.est, p.min, erpBRL(p.est * p.custo)]); }); }); }
  if (k === 'notas') { H = ['Número', 'Tipo', 'Data', 'Cliente', 'Valor', 'Situação']; var ini2 = new Date(); ini2.setDate(1); ini2.setHours(0, 0, 0, 0); if (typeof erpFxAll === 'function') erpFxAll().notas.filter(function (n) { return n.t >= ini2.getTime(); }).forEach(function (n) { R.push([n.num || '—', n.tipo.toUpperCase(), erpData(n.t), erpFxNome(S, n.aluno), erpBRL(n.valor), n.st]); }); }
  return { H: H, R: R };
}
function erpRelat() {
  var k = ERP_UI.relK || 'receitas', nome = ''; ERP_REL.forEach(function (g) { g[2].forEach(function (r) { if (r[0] === k) nome = r[1]; }); });
  var D = erpRelDados(k), ctx = erpCtx();
  return '<div class="bento">' + erpHead('Marketing e Dados', 'Relatórios', 'Relatórios prontos de todas as áreas. Baixe em planilha ou imprima e salve em PDF.', '') +
    '<div class="tile s3 erp-rel-menu">' + ERP_REL.map(function (g) { return '<h4 class="erp-h4">' + g[1] + '</h4>' + g[2].map(function (r) { return '<button class="' + (r[0] === k ? 'on' : '') + '" data-erprel="' + r[0] + '">' + r[1] + '</button>'; }).join(''); }).join('') + '</div>' +
    '<div class="tile s8 erp-rel"><div class="erp-th"><div><h3>' + nome + '</h3><small class="note">' + (ctx ? esc(ctx.nome) : 'Todas as academias') + ' · gerado em ' + new Date().toLocaleString('pt-BR') + ' · ' + D.R.length + ' linhas</small></div><div class="erp-acts">' + erpBtn('Baixar planilha', 'data-erprelcsv="1"') + erpBtn('Imprimir ou PDF', 'data-erprelpdf="1"', true) + '</div></div>' + erpT(D.H, D.R.slice(0, 300).map(function (r) { return erpTr(r.map(function (v) { return esc(v); })); }), 'Sem dados para este relatório.') + (D.R.length > 300 ? '<p class="note">Mostrando 300 de ' + D.R.length + '. A planilha traz tudo.</p>' : '') + '</div></div>';
}
// ---------- formulários e ações do bloco B ----------
var erpSubmitB = erpSubmit;
erpSubmit = function (form) {
  var kind = form.dataset.erpform; if (['trnovo', 'tfnovo', 'crnovo', 'cbmatch', 'asmod'].indexOf(kind) < 0) return erpSubmitB(form);
  var v = {}, err = form.querySelector('.erp-err'), S = erpSB(), now = Date.now(), DAY = 864e5; Array.prototype.forEach.call(form.elements, function (e) { if (e.name) v[e.name] = e.value; });
  var fail = function (m) { err.textContent = m; err.hidden = false; };
  if (kind === 'trnovo') { var c = erpFind(S.contratos, v.contrato), d = S.d[c.gym], rc = d.regrasCt, dias = parseInt(v.dias, 10) || 0, usados = d.tranc.filter(function (t) { return t.contrato === c.id && t.ini > now - 365 * DAY; }).reduce(function (s, t) { return s + Math.round((t.fim - t.ini) / DAY); }, 0);
    if (dias < rc.trancMin) return fail('O mínimo é ' + rc.trancMin + ' dias.'); if (usados + dias > rc.trancMax) return fail('Passa do limite de ' + rc.trancMax + ' dias por ano (já usou ' + usados + ').');
    var ini = new Date(v.ini + 'T00:00').getTime() || now; d.tranc.push({ id: erpNewId(c.gym, 'tr'), contrato: c.id, aluno: c.aluno, ini: ini, fim: ini + dias * DAY, motivo: v.motivo, st: 'ativo' }); c.status = 'trancado'; c.fim += dias * DAY; c.parcelas.forEach(function (p) { if (p.status !== 'pago' && p.venc >= ini) p.venc += dias * DAY; });
    erpAud('Trancou o plano de ' + (erpFind(S.alunos, c.aluno) || {}).nome + ' por ' + dias + ' dias', 'contratos', c.gym); }
  if (kind === 'tfnovo') { var c2 = erpFind(S.contratos, v.contrato), d2 = S.d[c2.gym], taxa = d2.regrasCt.taxaTransf;
    if (v.tipo === 'pessoa') { if (!v.para) return fail('Escolha quem recebe o plano.'); d2.transf.push({ t: now, de: c2.aluno, para: v.para, tipo: 'pessoa', taxa: taxa }); erpAud('Transferiu o plano de ' + (erpFind(S.alunos, c2.aluno) || {}).nome + ' para ' + (erpFind(S.alunos, v.para) || {}).nome, 'contratos', c2.gym); c2.aluno = v.para; }
    else { if (!v.paraGym || v.paraGym === c2.gym) return fail('Escolha outra unidade.'); d2.transf.push({ t: now, de: c2.aluno, tipo: 'unidade', paraGym: v.paraGym, taxa: taxa }); erpAud('Transferiu ' + (erpFind(S.alunos, c2.aluno) || {}).nome + ' para a ' + erpGymName(v.paraGym), 'contratos', c2.gym); }
    d2.mov.push({ id: erpNewId(c2.gym, 'mv'), t: now, tipo: 'entrada', valor: taxa, forma: 'Pix', desc: 'Taxa de transferência de plano' }); }
  if (kind === 'crnovo') { var c3 = erpFind(S.contratos, v.contrato); S.d[c3.gym].cancReq.unshift({ id: erpNewId(c3.gym, 'cr'), contrato: c3.id, aluno: c3.aluno, t: now, motivo: v.motivo, st: 'aviso' }); erpAud('Registrou pedido de cancelamento de ' + (erpFind(S.alunos, c3.aluno) || {}).nome, 'contratos', c3.gym); }
  if (kind === 'cbmatch') { var x = null; S.gyms.forEach(function (g) { S.d[g.id].extrato.forEach(function (e) { if (e.id === v.id) x = e; }); }); if (v.par === 'tarifa' || v.par === 'outro') { x.match = v.par; x.manual = v.par === 'tarifa' ? 'Tarifa bancária' : 'Outro lançamento'; if (v.par === 'tarifa') S.d[x.gym].contas.push({ id: erpNewId(x.gym, 'cp'), desc: x.desc, centro: 'outros', valor: -x.valor, venc: x.t, pago: true, pagoEm: x.t }); } else x.match = v.par; erpAud('Conciliou: ' + x.desc, 'financeiro', x.gym); }
  if (kind === 'asmod') { var g = erpCtx(); if (!g) return fail('Escolha uma academia no menu.'); S.d[g.id].modeloContrato = v.modelo; erpAud('Mudou o modelo do contrato', 'contratos', g.id); }
  erpSave(); closeOv(); render(); erpToast('Salvo.');
};
function erpCtSelect(filtro) { var S = erpSB(); return '<select class="inp" name="contrato">' + S.contratos.filter(filtro || function (c) { return c.status === 'ativo' || c.status === 'atrasado'; }).map(function (c) { var a = erpFind(S.alunos, c.aluno), p = erpFind(S.planos, c.plano); return '<option value="' + c.id + '">' + esc(a ? a.nome : '') + ' · ' + esc(p ? p.nome : '') + (S.gyms.length > 1 ? ' · ' + esc(erpGymName(c.gym)) : '') + '</option>'; }).join('') + '</select>'; }
document.addEventListener('click', function (e) {
  var t = e.target.closest('[data-erpasst],[data-erpasver],[data-erpasenv],[data-erpasok],[data-erpasall],[data-erpasmod],[data-erpasprint],[data-erptrnovo],[data-erptfnovo],[data-erptrfim],[data-erpcrnovo],[data-erpcrmv],[data-erpcbst],[data-erpcbmatch],[data-erpcbun],[data-erpcbauto],[data-erprel],[data-erprelcsv],[data-erprelpdf]'); if (!t) return;
  var d = t.dataset, S = erpSB(), now = Date.now(), done = function (m) { erpSave(); render(); if (m) erpToast(m); };
  if (d.erpasst) { ERP_UI.asSt = d.erpasst; return render(); }
  if (d.erpasver) return erpAsVer(d.erpasver);
  if (d.erpasenv) { var c = erpFind(S.contratos, d.erpasenv); c.ass = { st: 'enviado', t: now, visto: false }; erpAud('Enviou contrato para assinatura: ' + (erpFind(S.alunos, c.aluno) || {}).nome, 'contratos', c.gym); return done('Link enviado pelo app e por WhatsApp (simulação).'); }
  if (d.erpasok) { var c2 = erpFind(S.contratos, d.erpasok); c2.ass = { st: 'assinado', t: now, ip: '189.10.' + Math.floor(Math.random() * 255) + '.' + Math.floor(Math.random() * 255), via: 'app' }; c2.assinado = true; erpAud('Contrato assinado: ' + (erpFind(S.alunos, c2.aluno) || {}).nome, 'contratos', c2.gym); return done('Contrato assinado (simulação).'); }
  if (d.erpasall) { var n = 0; S.contratos.forEach(function (c) { if (c.status !== 'cancelado' && c.ass && c.ass.st === 'pendente') { c.ass = { st: 'enviado', t: now, visto: false }; n++; } }); erpAud('Enviou ' + n + ' contratos para assinatura', 'contratos'); return done(n ? n + ' contratos enviados (simulação).' : 'Nada pendente de envio.'); }
  if (d.erpasmod) { var g = erpCtx() || S.gyms[0]; return erpModal('<form data-erpform="asmod"><div class="mh"><h3>Modelo do contrato · ' + esc(g.nome) + '</h3><button type="button" class="xb" data-ovx>' + li('x') + '</button></div><div class="erp-mbody">' + erpField('Texto', '<textarea class="inp erp-doc" rows="16" name="modelo"' + (erpCtx() ? '' : ' disabled') + '>' + esc(S.d[g.id].modeloContrato) + '</textarea>') + '<p class="note">Campos que o sistema preenche: {academia} {aluno} {cpf} {plano} {meses} {valor} {dia} {inicio} {fim} {trancMax} {aviso} {multa} {dataAssinatura}</p>' + erpCtxNeeded() + '<div class="erp-err" hidden></div></div><div class="erp-acts end"><button type="button" class="btn" data-ovx>Cancelar</button><button class="btn pri" type="submit">Salvar modelo</button></div></form>', 'wide'); }
  if (d.erpasprint) { var pre = document.querySelector('#ov .erp-doc'); var w = window.open('', '_blank'); if (w) { w.document.write('<title>Contrato</title><pre style="font:14px/1.6 system-ui;white-space:pre-wrap;max-width:720px;margin:40px auto">' + esc(pre ? pre.textContent : '') + '</pre>'); w.document.close(); w.print(); } return; }
  if (d.erptrnovo) return erpSimpleForm('trnovo', 'Trancar plano', erpField('Contrato', erpCtSelect()) + '<div class="erp-grid2">' + erpField('A partir de', '<input class="inp" type="date" name="ini" value="' + new Date().toISOString().slice(0, 10) + '">') + erpField('Por quantos dias', '<input class="inp" name="dias" inputmode="numeric" value="30">') + '</div>' + erpField('Motivo', '<select class="inp" name="motivo"><option>Viagem</option><option>Lesão</option><option>Cirurgia</option><option>Gestação</option><option>Trabalho</option><option>Outro</option></select>') + '<p class="note">As mensalidades que vencem no período e o fim do contrato andam o mesmo número de dias.</p>');
  if (d.erptfnovo) return erpSimpleForm('tfnovo', 'Transferir plano', erpField('Contrato', erpCtSelect()) + erpField('Tipo', '<select class="inp" name="tipo"><option value="pessoa">Para outra pessoa</option><option value="unidade">Para outra unidade da rede</option></select>') + erpField('Quem recebe (outra pessoa)', '<select class="inp" name="para"><option value="">—</option>' + S.alunos.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome); }).map(function (a) { return '<option value="' + a.id + '">' + esc(a.nome) + '</option>'; }).join('') + '</select>') + erpField('Unidade (outra unidade)', '<select class="inp" name="paraGym"><option value="">—</option>' + erpGyms().map(function (g) { return '<option value="' + g.id + '">' + esc(g.nome) + '</option>'; }).join('') + '</select>') + '<p class="note">A taxa de transferência entra no caixa.</p>');
  if (d.erptrfim) { S.gyms.forEach(function (g) { S.d[g.id].tranc.forEach(function (x) { if (x.id === d.erptrfim) { var c = erpFind(S.contratos, x.contrato), sobra = Math.max(0, Math.round((x.fim - now) / 864e5)); x.fim = now; x.st = 'encerrado'; if (c) { c.status = 'ativo'; c.fim -= sobra * 864e5; c.parcelas.forEach(function (p) { if (p.status !== 'pago' && p.venc > now) p.venc -= sobra * 864e5; }); } erpAud('Destrancou plano', 'contratos', g.id); } }); }); return done('Plano destrancado.'); }
  if (d.erpcrnovo) return erpSimpleForm('crnovo', 'Pedido de cancelamento', erpField('Contrato', erpCtSelect()) + erpField('Motivo', '<select class="inp" name="motivo"><option>Preço</option><option>Mudança de cidade</option><option>Falta de tempo</option><option>Lesão ou saúde</option><option>Insatisfação</option><option>Outro</option></select>') + '<p class="note">Começa o aviso prévio. A multa só vale para plano com fidelidade e é calculada sobre as mensalidades depois do aviso.</p>');
  if (d.erpcrmv) { var z = d.erpcrmv.split('|'), r = null; S.gyms.forEach(function (g) { S.d[g.id].cancReq.forEach(function (x) { if (x.id === z[0]) r = x; }); }); var c3 = erpFind(S.contratos, r.contrato); if (z[1] === 'concluido') { var m = erpMulta(S, c3); if (!confirm('Encerrar o contrato de ' + (erpFind(S.alunos, r.aluno) || {}).nome + '?' + (m.fidel ? ' Multa de ' + erpBRL(m.multa) + '.' : ''))) return; r.multa = m.multa; c3.status = 'cancelado'; c3.parcelas.forEach(function (p) { if (p.status !== 'pago' && p.venc > m.ultimo) p.status = 'cancelada'; }); if (m.multa) c3.parcelas.push({ n: c3.parcelas.length + 1, venc: now + 5 * 864e5, valor: m.multa, status: 'aberto', meio: c3.pag, pagoEm: 0, multa: true }); } r.st = z[1]; erpAud((z[1] === 'concluido' ? 'Encerrou contrato de ' : 'Aluno ficou: ') + (erpFind(S.alunos, r.aluno) || {}).nome, 'contratos', r.gym); return done(z[1] === 'concluido' ? 'Contrato encerrado.' : 'Ótimo, o aluno ficou.'); }
  if (d.erpcbst) { ERP_UI.cbSt = d.erpcbst; return render(); }
  if (d.erpcbmatch) return erpCbMatch(d.erpcbmatch);
  if (d.erpcbun) { S.gyms.forEach(function (g) { S.d[g.id].extrato.forEach(function (x) { if (x.id === d.erpcbun) { x.match = ''; x.manual = ''; } }); }); return done(); }
  if (d.erpcbauto) { var k = 0; S.gyms.forEach(function (g) { var dd = S.d[g.id]; dd.extrato.forEach(function (x) { if (x.match) return; if (x.valor < 0) { var cc = S.contas.filter(function (c) { return c.gym === g.id && c.pago && Math.abs(c.valor + x.valor) < 0.01; })[0]; if (cc) { x.match = cc.id; k++; } } else { var ct = S.contratos.filter(function (c) { return c.gym === g.id && c.parcelas.some(function (p) { return p.status === 'pago' && Math.abs(p.valor - x.valor - (x.taxa || 0)) < 0.02; }); })[0]; if (ct) { x.match = ct.id; k++; } } }); }); erpAud('Conciliação automática: ' + k + ' lançamentos', 'financeiro'); return done(k ? k + ' lançamentos conciliados.' : 'Nada mais bate sozinho: ligue os que faltam.'); }
  if (d.erprel) { ERP_UI.relK = d.erprel; return render(); }
  if (d.erprelcsv) { var D = erpRelDados(ERP_UI.relK || 'receitas'); return erpCsvDown('relatorio-' + (ERP_UI.relK || 'receitas') + '.csv', [D.H].concat(D.R)); }
  if (d.erprelpdf) { document.documentElement.classList.add('erp-printing'); setTimeout(function () { window.print(); document.documentElement.classList.remove('erp-printing'); }, 50); return; }
}, true);
document.addEventListener('change', function (e) {
  var el = e.target, ctx = erpCtx();
  if (el.matches('[data-erpcbup]') && el.files[0]) { var g = ctx || erpGyms()[0], rd = new FileReader(); rd.onload = function () { var d = erpGB(g), n = 0; String(rd.result).split(/\r?\n/).forEach(function (ln, i) { var p = ln.split(/;|\t/); if (p.length < 3) return; var dt = p[0].trim().split(/[\/\-]/), v = Number(p[2].replace(/\./g, '').replace(',', '.').replace(/[^\d.\-]/g, '')); if (isNaN(v) || dt.length < 3) return; var t = dt[0].length === 4 ? new Date(+dt[0], dt[1] - 1, +dt[2]).getTime() : new Date(+dt[2] < 100 ? 2000 + +dt[2] : +dt[2], dt[1] - 1, +dt[0]).getTime(); if (!t) return; d.extrato.unshift({ id: erpNewId(g.id, 'ex'), t: t, desc: p[1].trim().slice(0, 60), valor: v, tipo: v < 0 ? 'd' : 'c', match: '' }); n++; }); erpAud('Importou extrato com ' + n + ' lançamentos', 'financeiro', g.id); erpSave(); render(); erpToast(n ? n + ' lançamentos importados para ' + g.nome + '.' : 'Não achei lançamentos no arquivo (formato: data;descrição;valor).'); }; rd.readAsText(el.files[0], 'utf-8'); }
  if (!ctx) return; var d2 = erpGB(ctx);
  if (el.matches('[data-erprc]')) { d2.regrasCt[el.dataset.erprc] = Number(String(el.value).replace(',', '.')) || d2.regrasCt[el.dataset.erprc]; erpAud('Mudou regra de contrato: ' + el.dataset.erprc, 'contratos'); erpSave(); erpToast('Salvo.'); }
  if (el.matches('[data-erprgon]')) { var x = d2.regua[+el.dataset.erprgon]; x.on = el.checked; erpAud((x.on ? 'Ligou' : 'Desligou') + ' a etapa ' + x.k.toUpperCase() + ' da régua', 'financeiro'); erpSave(); render(); }
  if (el.matches('[data-erprgmsg]')) { d2.regua[+el.dataset.erprgmsg].msg = el.value; erpAud('Mudou mensagem da régua', 'financeiro'); erpSave(); erpToast('Mensagem salva.'); }
  if (el.matches('[data-erporc]')) { d2.orcamento[el.dataset.erporc] = Number(String(el.value).replace(/\./g, '').replace(',', '.')) || 0; erpAud('Mudou orçamento de ' + el.dataset.erporc, 'financeiro'); erpSave(); render(); }
});

// ---- 22/12: Apps da Sinapse e Planos e módulos (prévia) ----
var ERP_SVC_PRECO = { retencao: 90, fiscal: 120, acesso: 150, agenda: 80, treino: 0, nutricao: 90, loja: 70, mural: 0, whatsapp: 60, appnutri: 120 };
var ERP_PACOTES = [
  { k: 'essencial', l: 'Essencial', base: 390, desc: 'Gestão básica: alunos, planos, financeiro, equipe e o app de treino.', svc: ['treino', 'mural'] },
  { k: 'completo', l: 'Completo', base: 690, desc: 'Tudo do Essencial mais recepção, agenda, retenção, fiscal, loja e WhatsApp.', svc: ['treino', 'mural', 'retencao', 'fiscal', 'acesso', 'agenda', 'loja', 'whatsapp'] },
  { k: 'saude', l: 'Completo + Saúde', base: 890, desc: 'O Completo com avaliação, saúde e os apps de nutrição.', svc: ['treino', 'mural', 'retencao', 'fiscal', 'acesso', 'agenda', 'loja', 'whatsapp', 'nutricao', 'appnutri'] }
];
function erpPorAluno() { return 2.5; }
function erpGymSvc(g, k) { return !g.services || g.services[k] !== false; }
function erpGymPacote(g) {
  var on = ERP_SVC.filter(function (x) { return erpGymSvc(g, x[0]); }).map(function (x) { return x[0]; });
  var p = ERP_PACOTES.slice().reverse().find(function (P) { return P.svc.length === on.length && P.svc.every(function (k) { return on.indexOf(k) >= 0; }); });
  return p || null;
}
function erpGymMensal(g) {
  var p = erpGymPacote(g), alunos = (erpGymData(g).alunos || []).length;
  var base = p ? p.base : ERP_PACOTES[0].base + ERP_SVC.reduce(function (s, x) { return s + (erpGymSvc(g, x[0]) && ERP_PACOTES[0].svc.indexOf(x[0]) < 0 ? ERP_SVC_PRECO[x[0]] : 0); }, 0);
  return { base: base, alunos: alunos, total: base + alunos * erpPorAluno(), pacote: p };
}
function erpPlanosMod() {
  if (role !== 'admin') return '<div class="tile s12"><div class="empty">Só os sócios administradores mudam planos e módulos.</div></div>';
  if (!GY) { if (!gyLoading) loadGyms(); return '<div class="tile s12"><div class="empty">Carregando academias…</div></div>'; }
  var tot = 0; GY.forEach(function (g) { tot += erpGymMensal(g).total; });
  var pac = ERP_PACOTES.map(function (P) {
    var n = GY.filter(function (g) { var x = erpGymPacote(g); return x && x.k === P.k; }).length;
    return '<div class="tile s4 erp-pac"><div class="erp-pac-h"><h3>' + P.l + '</h3><span class="pill">' + n + (n === 1 ? ' cliente' : ' clientes') + '</span></div><b class="erp-pac-v">' + erpBRL(P.base) + '<small>/mês + ' + erpBRL(erpPorAluno()) + ' por aluno</small></b><p>' + P.desc + '</p>' +
      '<ul class="erp-list">' + ERP_SVC.map(function (x) { var on = P.svc.indexOf(x[0]) >= 0; return '<li class="' + (on ? '' : 'off') + '">' + (on ? '✓ ' : '– ') + x[1] + '</li>'; }).join('') + '</ul></div>';
  }).join('');
  var rows = GY.map(function (g) {
    var m = erpGymMensal(g);
    return '<div class="tile s12 erp-cli"><div class="erp-cli-h"><div><h3>' + esc(g.nome) + '</h3><small>' + m.alunos + ' alunos · ' + (m.pacote ? 'pacote ' + m.pacote.l : 'pacote personalizado') + '</small></div>' +
      '<div class="erp-cli-a"><select class="inp" data-erppac="' + g.id + '"><option value="">Aplicar pacote…</option>' + ERP_PACOTES.map(function (P) { return '<option value="' + P.k + '">' + P.l + '</option>'; }).join('') + '</select>' +
      '<button class="btn" data-erpvercomo="' + g.id + '">Ver como esta academia</button><b class="erp-cli-v">' + erpBRL(m.total) + '<small>/mês</small></b></div></div>' +
      '<div class="erp-mods">' + ERP_SVC.map(function (x) { var on = erpGymSvc(g, x[0]); return '<button class="erp-mod' + (on ? ' on' : '') + '" data-erpsvc="' + g.id + '" data-k="' + x[0] + '"><span class="tg3 ' + (on ? 'on' : '') + '"></span><span>' + x[1] + '<small>' + (ERP_SVC_PRECO[x[0]] ? '+ ' + erpBRL(ERP_SVC_PRECO[x[0]]) : 'incluso') + '</small></span></button>'; }).join('') + '</div></div>';
  }).join('');
  return '<div class="bento">' + erpHead('Ecossistema', 'Planos e módulos', 'O que cada cliente contratou. O menu e o app do cliente mostram só os módulos ligados; a Sinapse vê tudo. Início, Alunos, Planos, Financeiro, Equipe e Configurações vêm sempre. Preços de exemplo.', '') +
    erpKpi('Clientes', GY.length, 'academias com o sistema') + erpKpi('Receita do sistema', erpBRL(tot), 'por mês, com os módulos atuais', 'ok') +
    erpKpi('Módulos ligados', GY.reduce(function (s, g) { return s + ERP_SVC.filter(function (x) { return erpGymSvc(g, x[0]); }).length; }, 0), 'somando todos os clientes') + erpKpi('Por aluno', erpBRL(erpPorAluno()), 'além da mensalidade') +
    pac + (GY.length ? rows : '<div class="tile s12"><div class="empty">Nenhum cliente ainda. Crie em Ecossistema › Academias e mural.</div></div>') + '</div>';
};
function erpApps() {
  var S = erpSN();
  if (!S.apps) S.apps = [
    { k: 'gravity', nome: 'Gravity', area: 'Treino', st: 'testes', resp: 'Ricardo e Viktor', plat: 'Android e iPhone', svc: 'treino' },
    { k: 'nutri1', nome: 'App de nutrição 1', area: 'Nutrição', st: 'dev', resp: 'Sócio de nutrição', plat: 'a definir', svc: 'appnutri' },
    { k: 'nutri2', nome: 'App de nutrição 2', area: 'Nutrição', st: 'dev', resp: 'Sócio de nutrição', plat: 'a definir', svc: 'appnutri' }];
  var ST = { dev: ['Em desenvolvimento', 'warn'], testes: ['Em testes', 'mut'], loja: ['Nas lojas', 'ok'] };
  var G = GY || [], ver = (typeof VERS !== 'undefined' && VERS.length) ? VERS[VERS.length - 1][0] : '';
  var cards = S.apps.map(function (a) {
    var gyms = G.filter(function (g) { return erpGymSvc(g, a.svc); }), isG = a.k === 'gravity';
    var users = isG ? (U || []).length : 0, st = ST[a.st] || ST.dev;
    return '<div class="tile s4 erp-app"><div class="erp-app-h"><div class="erp-app-ic">' + svgI(isG ? 'treinos' : 'saude') + '</div><div><h3>' + esc(a.nome) + '</h3><small>' + esc(a.area) + ' · ' + esc(a.plat) + '</small></div><span class="pill ' + st[1] + '">' + st[0] + '</span></div>' +
      '<div class="erp-app-n"><div><b>' + (isG ? users : '—') + '</b><small>usuários</small></div><div><b>' + (isG && ver ? 'v' + ver : '—') + '</b><small>versão</small></div><div><b>' + gyms.length + '</b><small>academias com o módulo</small></div></div>' +
      '<p class="erp-app-r">Responsável: ' + esc(a.resp) + '</p>' + (isG ? '' : '<p class="erp-app-r">Ligação com o ERP: quando o app estiver pronto, ele usa o mesmo login e os mesmos alunos da academia.</p>') +
      '<div class="erp-app-a">' + (isG ? '<button class="btn" data-p="usuarios">Usuários</button><button class="btn" data-p="versoes">Versões</button>' : '') + '<button class="btn" data-erpappedit="' + a.k + '">Editar</button></div></div>';
  }).join('');
  var mat = G.length ? '<div class="tile s12"><h3>Quais apps cada academia tem</h3><table class="avt"><tr><th>Academia</th>' + S.apps.map(function (a) { return '<th>' + esc(a.nome) + '</th>'; }).join('') + '</tr>' +
    G.map(function (g) { return '<tr><td><b>' + esc(g.nome) + '</b></td>' + S.apps.map(function (a) { var on = erpGymSvc(g, a.svc); return '<td>' + (on ? '<span class="erp-st ok">Liberado</span>' : '<span class="erp-st mut">Desligado</span>') + '</td>'; }).join('') + '</tr>'; }).join('') +
    '</table><div class="note">Para liberar ou desligar, use Ecossistema › Planos e módulos.</div></div>' : '';
  return '<div class="bento">' + erpHead('Sinapse', 'Apps da Sinapse', 'Os aplicativos da empresa. O ERP gerencia todos e libera cada um para as academias conforme o plano contratado.', '<button class="btn pri" data-erpappnovo>Novo app</button>') +
    erpKpi('Apps', S.apps.length, S.apps.filter(function (a) { return a.st === 'dev'; }).length + ' em desenvolvimento') + erpKpi('Usuários do Gravity', (U || []).length, 'contas no app') +
    erpKpi('Academias', G.length, 'clientes do sistema') + erpKpi('Nas lojas', S.apps.filter(function (a) { return a.st === 'loja'; }).length, 'Google Play e App Store') + cards + mat + '</div>';
}
ERP_PAGES.apps = erpApps; ERP_PAGES.servicos = erpPlanosMod;
function erpAppForm(a) {
  a = a || { k: '', nome: '', area: 'Nutrição', st: 'dev', resp: '', plat: 'a definir', svc: 'appnutri' };
  erpModal('<form data-erpappf="' + a.k + '"><div class="mh"><h3>' + (a.k ? 'Editar app' : 'Novo app') + '</h3><button type="button" class="xb" data-ovx>×</button></div>' +
    '<label class="fl">Nome<input class="inp" name="nome" value="' + esc(a.nome) + '" required></label><label class="fl">Área<input class="inp" name="area" value="' + esc(a.area) + '"></label>' +
    '<label class="fl">Situação<select class="inp" name="st"><option value="dev"' + (a.st === 'dev' ? ' selected' : '') + '>Em desenvolvimento</option><option value="testes"' + (a.st === 'testes' ? ' selected' : '') + '>Em testes</option><option value="loja"' + (a.st === 'loja' ? ' selected' : '') + '>Nas lojas</option></select></label>' +
    '<label class="fl">Responsável<input class="inp" name="resp" value="' + esc(a.resp) + '"></label><label class="fl">Plataformas<input class="inp" name="plat" value="' + esc(a.plat) + '"></label>' +
    '<label class="fl">Módulo que libera o app<select class="inp" name="svc">' + ERP_SVC.map(function (x) { return '<option value="' + x[0] + '"' + (a.svc === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
    '<div class="erp-mf"><button type="button" class="btn" data-ovx>Cancelar</button><button class="btn pri">Salvar</button></div></form>');
  document.querySelector('[data-erpappf]').onsubmit = function (e) {
    e.preventDefault(); var f = e.target, S = erpSN(), o = a.k ? S.apps.find(function (x) { return x.k === a.k; }) : { k: 'app' + Date.now() };
    ['nome', 'area', 'st', 'resp', 'plat', 'svc'].forEach(function (n) { o[n] = f[n].value.trim(); });
    if (!a.k) S.apps.push(o); erpSave(); erpAud((a.k ? 'Editou o app ' : 'Criou o app ') + o.nome, 'geral', ''); closeOv(); render();
  };
}
document.addEventListener('click', function (e) {
  var t = e.target.closest('[data-erpappedit],[data-erpappnovo],[data-erpvercomo]'); if (!t) return;
  if (t.dataset.erpvercomo) { erpCtxId = t.dataset.erpvercomo; page = 'inicio'; render(); toast('Vendo o menu como esta academia. Volte em "Sinapse · todas as academias".'); return; }
  if (t.hasAttribute('data-erpappnovo')) return erpAppForm();
  erpAppForm(erpSN().apps.find(function (x) { return x.k === t.dataset.erpappedit; }));
}, true);
document.addEventListener('change', function (e) {
  var t = e.target.closest('[data-erppac]'); if (!t || !t.value) return;
  var g = GY.find(function (x) { return x.id === t.dataset.erppac; }), P = ERP_PACOTES.find(function (x) { return x.k === t.value; }), sv = {};
  ERP_SVC.forEach(function (x) { sv[x[0]] = P.svc.indexOf(x[0]) >= 0; });
  (DEMO ? Promise.resolve() : db.collection('gyms').doc(g.id).update({ services: sv })).then(function () {
    g.services = sv; erpAud('Aplicou o pacote ' + P.l + ' em ' + g.nome, 'geral', g.id); toast('Pacote ' + P.l + ' aplicado.'); render();
  }, function (er) { toast('Não deu: ' + (er.code === 'permission-denied' ? 'sem permissão no Firestore.' : er.code || er.message)); });
});

// ---- 23/12: temas do Sinapse-Kit-Claude (Pulso, Olimpo, Mach, Aurora, Áurea, Tsuru) ----
// Chamado depois de cada render. Só age quando um dos seis temas está ativo (html[data-lab]); não mexe em dados.
// Marca a página em body[data-route], põe a classe "cover" no texto do cabeçalho das páginas que têm banner,
// numera as colunas do funil e põe as iniciais na lista de alunos (como refine() do protótipo Testar.html).
var ERP_TEMA_ROTAS = ['inicio', 'alunos', 'funil', 'receber', 'aulas'];
function erpTemaRefine() {
  var html = document.documentElement, b = document.body; if (!b) return;
  if (!('lab' in html.dataset)) { delete b.dataset.route; return; }
  b.dataset.route = page;
  if (ERP_TEMA_ROTAS.indexOf(page) < 0) return;
  var h = document.querySelector('.erp-head,.erp-hello'); if (!h || !h.firstElementChild || h.querySelector('.cover')) return;
  h.firstElementChild.classList.add('cover');
  document.querySelectorAll('.erp-col').forEach(function (el, i) { el.style.setProperty('--idx', i); var c = el.querySelector('.erp-colh'); if (c) c.setAttribute('data-order', '0' + (i + 1)); });
  if (page === 'alunos') document.querySelectorAll('.erp-tbl tbody tr.click td:first-child').forEach(function (c) { var n = c.querySelector('b'); if (n && n.textContent.trim()) c.setAttribute('data-initials', n.textContent.trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase()); });
}
