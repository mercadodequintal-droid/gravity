// Painel do dono v3 (aprovado em 03/12, item 36).
// Lê stats/{uid} (resumo + x = treino resumido + d = treino detalhado, ver js/insights.js do app), health/{uid} (saúde de
// quem autorizou) e, para sócios com o nível "Sem nomes", anon/{uid} (o mesmo resumo sem nome e e-mail).
// Acesso: quem manda é a regra do Firestore (docs/COWORK-REGRA-PAINEL.md). Sócios ficam em painelAcesso/{email} com o
// nível (tudo | semsaude | semnomes); só o dono cria, troca e apaga. Abrir com ?demo mostra dados de exemplo.
'use strict';
const OWNER = 'ricardofdeveloper@gmail.com'; // só decide se mostra a tela "Acesso"; quem garante é a regra do Firestore
const URL_PAINEL = 'https://mercadodequintal-droid.github.io/gravity/painel.html';
const LOGO = 'img/g-logo.png';
// Versões publicadas (marcas no gráfico de ativos). Acrescentar a data a cada publicação.
const VERS = [['0.53.0', '2026-11-22', 'Extrato de Desculpas'], ['0.54.0', '2026-11-23', 'Necrotério e fotos'], ['0.55.0', '2026-11-27', 'excluir séries'], ['0.55.1', '2026-11-29', 'várias séries'], ['0.56.0', '2026-12-03', 'Explorar, linha do tempo e painel v3'], ['0.56.1', '2026-12-04', 'dados do painel voltam, poder até 8.001'], ['0.57.0', '2026-12-04', 'backup conferido'], ['0.58.0', '2026-12-04', 'avisos do dono'], ['0.59.0', '2026-12-07', 'botão surpresa'], ['0.60.0', '2026-12-15', 'CrossFit, mural e loja'], ['0.61.0', '2026-12-15', 'fotos da loja'], ['0.62.0', '2026-12-16', 'importação de planilha'], ['0.63.0', '2026-12-16', 'importar Excel e PDF'], ['0.64.0', '2026-12-17', 'painel vira ERP (esqueleto)'], ['0.65.0', '2026-12-17', 'ERP Sinapse: módulos, temas e Firebase']];
const LEVELS = { tudo: ['Tudo', 'Todo o painel, com nomes e os dados de saúde de quem autorizou.'], semsaude: ['Sem saúde', 'Tudo, menos peso, medidas, dores, check-in e quanto a pessoa paga.'], semnomes: ['Sem nomes', 'Só números e gráficos. Usuários aparecem como “Usuário 12”, sem e-mail e sem saúde.'] };
const D = 864e5, $ = (s) => document.querySelector(s);
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nf = (v, d) => (v == null || isNaN(v) ? '—' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: d == null ? 1 : d }));
const pct = (n, t) => (t ? Math.round((n / t) * 100) : 0), avg = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null), sum = (l) => l.reduce((a, b) => a + b, 0);
const iso = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const TODAY = iso(Date.now()), dayMs = (s) => new Date(s + 'T12:00:00').getTime(), ddmm = (s) => (s ? s.slice(8, 10) + '/' + s.slice(5, 7) : '—');
const MES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'], DOW = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'], DOWL = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const REASON = { cansaco: 'Cansaço', trabalho: 'Trabalho', chuva: 'Chuva', dor: 'Dor', compromisso: 'Compromisso', doente: 'Doente', preguica: 'Preguiça mesmo', cachorro: 'Cachorro comeu', outra: 'Outra (escrita)', skip: 'Sem desculpa' };
const KIND = { mensal: 'Mensalidade', wellhub: 'Wellhub', totalpass: 'TotalPass', outro: 'Outro' };
const REG = { peitoral: ['Peitoral', 10, 20], ombros: ['Ombros', 10, 20], biceps: ['Bíceps', 8, 16], triceps: ['Tríceps', 8, 16], antebracos: ['Antebraços', 4, 12], abdomen: ['Abdômen', 6, 16], trapezio: ['Trapézio', 6, 16], dorsais: ['Dorsais', 10, 20], meio: ['Meio das costas', 8, 16], lombar: ['Lombar', 3, 10], gluteos: ['Glúteos', 8, 16], quadriceps: ['Quadríceps', 10, 20], posteriores: ['Posteriores', 8, 16], panturrilhas: ['Panturrilhas', 8, 16] };
const FEEL = ['', 'Muito leve', 'Leve', 'Moderado', 'Pesado', 'Exaustivo'];
const ICON = { academias: 'M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6M9 11h.01M15 11h.01', avisos: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0', visao: 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-4H4zM14 8h6V4h-6z', usuarios: 'M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM22 19v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8', treinos: 'M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12', saude: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z', funcoes: 'M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z', cruz: 'M4 19V9M10 19V5M16 19v-8M22 19H2', versoes: 'M7 2h10v20H7zM11 18h2', acesso: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4', sair: 'M15 3h4v18h-4M10 17l5-5-5-5M15 12H3', sol: 'M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', lua: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z', relogio: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', trofeu: 'M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3', raio: 'M13 2 4 14h7l-1 8 9-12h-7z', moeda: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1.3 1.8 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.6-.6-3-1.6M12 6v2M12 16v2' };
const NAVS = [['visao', 'Visão'], ['usuarios', 'Usuários'], ['treinos', 'Treinos'], ['saude', 'Saúde'], ['funcoes', 'Funções'], ['cruz', 'Cruzar'], ['versoes', 'Versões'], ['avisos', 'Avisos'], ['academias', 'Academias'], ['acesso', 'Acesso']];
const svgI = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON[k]}"/></svg>`;
// ---- ERP (v0.64): dados no topo porque o painel desenha antes de chegar ao fim do arquivo ----
var GY = null, gyOpen = null, gyName = '', gyBusy = false, gyLoading = false;
var ERP_MENU = [
  { k: 'g-inicio', l: 'Início', ic: 'visao', sub: [['inicio', 'Resumo do dia'], ['alertas', 'Alertas inteligentes'], ['metas', 'Metas do mês']] },
  { k: 'g-alunos', l: 'Alunos e CRM', ic: 'usuarios', sub: [['alunos', 'Alunos'], ['interessados', 'Interessados (leads)'], ['funil', 'Funil de vendas'], ['aulaexp', 'Aula experimental'], ['indicacoes', 'Indicações'], ['metasvenda', 'Metas por vendedor'], ['posvenda', 'Pós-venda'], ['portalaluno', 'Portal do aluno']] },
  { k: 'g-ret', l: 'Retenção', ic: 'saude', svc: 'retencao', sub: [['risco', 'Risco de cancelar'], ['nps', 'Pesquisa de satisfação (NPS)'], ['reguas', 'Ações automáticas'], ['salvar', 'Salvar cancelamento'], ['frequencia', 'Frequência e sumidos']] },
  { k: 'g-planos', l: 'Planos e contratos', ic: 'contrato', sub: [['planosv', 'Planos e pacotes'], ['contratos', 'Contratos'], ['assinatura', 'Assinatura digital'], ['trancamento', 'Trancamento e transferência'], ['cancelamentos', 'Cancelamentos']] },
  { k: 'g-fin', l: 'Financeiro', ic: 'dinheiro', sub: [['receber', 'A receber'], ['recorrencia', 'Cobrança recorrente'], ['regua', 'Régua de cobrança'], ['inad', 'Inadimplência'], ['caixa', 'Caixa e PDV'], ['pagar', 'Contas a pagar'], ['conciliacao', 'Conciliação bancária'], ['repasses', 'Wellhub e TotalPass'], ['dre', 'DRE por academia'], ['centros', 'Centros de custo'], ['bancos', 'Contas bancárias'], ['fluxocaixa', 'Fluxo de caixa projetado'], ['planocontas', 'Plano de contas'], ['orcamento', 'Orçamento anual']] },
  { k: 'g-fiscal', l: 'Fiscal', ic: 'contrato', svc: 'fiscal', sub: [['nf', 'Nota fiscal (NFS-e)'], ['contabil', 'Exportação contábil'], ['impostos', 'Impostos e alíquotas'], ['certificado', 'Certificado e emissão']] },
  { k: 'g-compras', l: 'Compras', ic: 'loja', sub: [['compras', 'Pedidos de compra'], ['recebimento', 'Recebimento de mercadorias'], ['cadforn', 'Fornecedores e prestadores'], ['contratosforn', 'Contratos com fornecedores']] },
  { k: 'g-recep', l: 'Recepção e acesso', ic: 'porta', svc: 'acesso', sub: [['checkin', 'Check-in'], ['catraca', 'Catraca (biometria, facial, QR)'], ['totem', 'Totem de autoatendimento'], ['agregadores', 'Check-in Wellhub e TotalPass'], ['lotacao', 'Lotação ao vivo'], ['bloqueios', 'Bloqueios de acesso']] },
  { k: 'g-agenda', l: 'Agenda', ic: 'agenda', svc: 'agenda', sub: [['aulas', 'Aulas coletivas'], ['espera', 'Lista de espera e faltas'], ['wod', 'CrossFit (WOD)'], ['personal', 'Aulas com personal'], ['salas', 'Salas e espaços']] },
  { k: 'g-treino', l: 'Treino', ic: 'treinos', svc: 'treino', sub: [['fichas', 'Fichas dos alunos'], ['modelos', 'Modelos de treino'], ['professores', 'Professores'], ['appaluno', 'App do aluno']] },
  { k: 'g-nutri', l: 'Avaliação e Saúde', ic: 'saude', svc: 'nutricao', sub: [['avaliacoes', 'Avaliação física'], ['bioimp', 'Bioimpedância'], ['anamnese', 'Anamnese e PAR-Q'], ['atestados', 'Atestados e termos'], ['nutricao', 'Nutrição (Sazonal)'], ['clinica', 'Saúde (Sálvia)']] },
  { k: 'g-mkt', l: 'Marketing e Dados', ic: 'funcoes', sub: [['visao', 'Visão geral'], ['usuarios', 'Usuários do app'], ['treinos', 'Treinos'], ['saude', 'Saúde'], ['funcoes', 'Funções'], ['cruz', 'Cruzamentos'], ['avisos', 'Avisos'], ['campanhas', 'Campanhas (WhatsApp e e-mail)'], ['relatorios', 'Relatórios'], ['relmont', 'Relatórios montáveis']] },
  { k: 'g-loja', l: 'Loja', ic: 'loja', svc: 'loja', sub: [['produtos', 'Produtos'], ['pedidos', 'Pedidos'], ['estoque', 'Estoque'], ['inventario', 'Inventário, lotes e validade'], ['transferencias', 'Transferência entre unidades'], ['reposicao', 'Reposição automática'], ['fornecedores', 'Fornecedores']] },
  { k: 'g-patri', l: 'Patrimônio', ic: 'treinos', sub: [['patrimonio', 'Aparelhos e bens'], ['manutencao', 'Manutenção preventiva'], ['consertos', 'Chamados de conserto'], ['usoaparelhos', 'Uso dos aparelhos (Gravity)']] },
  { k: 'g-equipe', l: 'Equipe', ic: 'equipe', sub: [['funcionarios', 'Funcionários'], ['perfis', 'Perfis e permissões'], ['acessoequipe', 'Acesso da equipe'], ['escala', 'Escala'], ['ponto', 'Ponto'], ['comissoes', 'Comissões'], ['folha', 'Folha simplificada'], ['rh', 'Ficha completa (RH)'], ['ferias', 'Férias e afastamentos'], ['tarefas', 'Tarefas e aprovações']] },
  { k: 'g-eco', l: 'Ecossistema', ic: 'academias', only: 'sinapse', sub: [['apps', 'Apps da Sinapse'], ['academias', 'Academias e mural'], ['portais', 'Acesso das academias'], ['servicos', 'Planos e módulos'], ['rede', 'Visão da rede'], ['ranking', 'Ranking de unidades'], ['multiunidade', 'Aluno multiunidade'], ['royalties', 'Royalties e cobrança'], ['crmsinapse', 'CRM da Sinapse'], ['finsinapse', 'Financeiro da Sinapse'], ['chamados', 'Chamados das academias'], ['acesso', 'Acesso dos sócios'], ['versoes', 'Versões do app'], ['comunicados', 'Comunicados às academias']] },
  { k: 'g-docs', l: 'Documentos', ic: 'contrato', sub: [['documentos', 'Arquivos e validades'], ['protocolos', 'Protocolos e alçadas']] },
  { k: 'g-config', l: 'Configurações', ic: 'config', sub: [['dadosacad', 'Dados da academia'], ['marca', 'Marca (white label)'], ['integracoes', 'Integrações e API'], ['unidades', 'Unidades e preços'], ['auditoria', 'Registro de alterações'], ['lgpd', 'Privacidade (LGPD)']] },
];
var ERP_SVC = [['retencao', 'Retenção'], ['fiscal', 'Fiscal (NFS-e)'], ['acesso', 'Recepção e acesso'], ['agenda', 'Agenda'], ['treino', 'Treino (Gravity)'], ['nutricao', 'Avaliação e Saúde'], ['loja', 'Loja'], ['mural', 'Mural'], ['whatsapp', 'WhatsApp oficial'], ['appnutri', 'Apps de nutrição']];
Object.assign(ICON, {
  contrato: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6', dinheiro: 'M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 10v.01M18 14v.01',
  porta: 'M5 21V4l9-1v18M14 4h5v17M11 12v.01M3 21h18', agenda: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 14h2M12 14h2M8 17h2',
  loja: 'M3 4h2l2.4 11h10.2L20 8H6.2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM17 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z', equipe: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M17 10a2.5 2.5 0 1 0 0-5M15.5 14.3c3 .3 5.5 2.6 5.5 5.7',
  config: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  chev: 'M9 6l6 6-6 6', menu: 'M4 7h16M4 12h16M4 17h16',
});
// O que cada módulo novo vai ter (texto do esqueleto).
var ERP_SPEC = {
  alertas: ['', 'Avisos do que pede ação agora: queda de frequência, pico de inadimplência, catraca offline, metas atrasadas.'],
  metas: ['', 'Metas do mês por academia: matrículas, receita, retenção e check-ins, com andamento diário.'],
  interessados: ['', 'Todos os contatos que chegaram (site, Instagram, WhatsApp, indicação, visita), com origem e responsável.'],
  aulaexp: ['', 'Agendamento da aula experimental, confirmação automática e acompanhamento até a matrícula.'],
  indicacoes: ['', 'Programa de indicação: quem indicou, quem entrou e o benefício de cada um.'],
  metasvenda: ['', 'Metas e ranking por vendedor, com conversão do funil.'],
  nps: ['', 'Pesquisa de satisfação enviada automaticamente, com nota por academia, professor e horário.'],
  reguas: ['', 'Ações automáticas por comportamento: sumiu 7 dias, aniversário, fim de contrato, primeira semana.'],
  salvar: ['', 'Quando o aluno pede para cancelar: motivo, oferta (trancar, trocar de plano, desconto) e resultado.'],
  frequencia: ['', 'Frequência de cada aluno e a lista dos que estão sumindo, ligada ao Gravity.'],
  assinatura: ['', 'Contrato aceito e assinado pelo celular, com validade jurídica e cópia para o aluno.'],
  trancamento: ['', 'Trancar por férias ou saúde, transferir plano para outra pessoa ou outra unidade.'],
  cancelamentos: ['', 'Pedidos de cancelamento, multa contratual e motivo, com relatório de motivos.'],
  recorrencia: ['', 'Mensalidade automática no cartão e no Pix Automático, com nova tentativa quando falha.'],
  regua: ['', 'Lembretes antes do vencimento e cobrança depois, por WhatsApp, e-mail e no app; bloqueio na catraca se combinado.'],
  conciliacao: ['', 'Confere o extrato do banco e da maquininha com o que o sistema recebeu.'],
  dre: ['', 'Resultado de cada academia (receitas menos custos), ligado ao churn e ao ponto de equilíbrio.'],
  centros: ['', 'Separar custos por área: musculação, aulas, loja, marketing.'],
  contabil: ['', 'Arquivo pronto para o contador, por mês.'],
  impostos: ['', 'Regime, alíquotas e códigos de serviço de cada academia.'],
  certificado: ['', 'Certificado digital A1, ambiente de emissão e responsável financeiro.'],
  totem: ['', 'Totem para o aluno fazer check-in, pagar pendência e renovar plano sozinho.'],
  agregadores: ['', 'Validação dos alunos Wellhub e TotalPass na entrada e conferência do repasse por visita.'],
  bloqueios: ['', 'Regras de quem pode entrar: em dia, horário do plano, exame vencido.'],
  espera: ['', 'Vagas por aula, lista de espera automática e regra para faltas sem aviso.'],
  wod: ['', 'Treino do dia do CrossFit, ranking e check-in na aula.'],
  personal: ['', 'Agenda dos personais, pacotes de aulas e repasse.'],
  salas: ['', 'Salas, quadras e equipamentos, com reserva.'],
  modelos: ['', 'Biblioteca de treinos prontos da academia para os professores usarem.'],
  bioimp: ['', 'Leitura da balança de bioimpedância e evolução no app do aluno.'],
  anamnese: ['', 'Questionário de saúde antes de começar, com alerta para o professor.'],
  atestados: ['', 'Atestado médico, termo de responsabilidade e validade de cada um.'],
  campanhas: ['', 'Mensagens em massa por WhatsApp oficial e e-mail para grupos filtrados.'],
  relatorios: ['', 'Relatórios prontos e exportação em planilha.'],
  fornecedores: ['', 'Cadastro de fornecedores e pedidos de compra.'],
  escala: ['', 'Escala de professores e recepção por horário.'],
  ponto: ['', 'Registro de entrada e saída da equipe.'],
  folha: ['', 'Resumo do mês por funcionário: horas, aulas e comissões.'],
  rede: ['', 'Todas as academias juntas: receita, alunos, retenção e check-ins.'],
  ranking: ['', 'Comparação entre unidades para achar quem está melhor e pior.'],
  multiunidade: ['', 'Aluno que pode usar outras academias da rede, com repasse entre elas.'],
  royalties: ['', 'Cobrança da Sinapse às academias: mensalidade, royalties e serviços ligados.'],
  auditoria: ['', 'Quem mudou o quê e quando, em todo o sistema.'],
  lgpd: ['', 'Consentimentos, pedidos de acesso e exclusão de dados.'],
  inicio: ['Resumo do dia', 'Entradas de hoje, receita do mês, mensalidades vencendo, alunos em risco, aulas do dia e alertas, num só lugar.'],
  alunos: ['Alunos', 'Cadastro completo com ficha em abas: dados, contrato, financeiro, treino (Gravity), nutrição e saúde (só quem tem permissão), histórico de entradas e conversas.'],
  funil: ['Funil de vendas', 'Do interessado à matrícula: contato, aula teste agendada, proposta, matriculado ou perdido (com motivo). Lembretes automáticos pelo WhatsApp oficial.'],
  posvenda: ['Pós-venda', 'Contato nos primeiros 7, 30 e 90 dias para o aluno não desistir; tarefas para a equipe e mensagens prontas.'],
  risco: ['Risco de cancelar', 'Quem parou de vir, faltou mais que o normal ou está com mensalidade atrasada, cruzando entradas da catraca e uso do app.'],
  planosv: ['Planos de venda', 'Mensal, trimestral, semestral, anual, recorrente; valores, descontos, taxa de matrícula e serviços incluídos.'],
  contratos: ['Contratos', 'Matrícula, renovação, congelamento, troca de plano e cancelamento, com termo de adesão aceito no app.'],
  receber: ['A receber', 'Mensalidades por vencimento; cobrança por Pix, boleto e cartão recorrente; baixa automática.'],
  inad: ['Inadimplência', 'Atrasados, régua de cobrança pelo WhatsApp e bloqueio automático na catraca, com liberação ao pagar.'],
  caixa: ['Caixa', 'Abertura e fechamento por turno, entradas e saídas, conferência por forma de pagamento.'],
  pagar: ['Contas a pagar', 'Fornecedores, salários, aluguel, manutenção de aparelhos; vencimentos e categorias.'],
  repasses: ['Gympass e TotalPass', 'Check-ins validados e conferência dos repasses, sem perder pagamento.'],
  nf: ['Nota fiscal', 'Emissão de nota de serviço por mensalidade (integração a contratar).'],
  checkin: ['Check-in', 'Entrada por QR, CPF ou rosto; lista de quem está na academia agora.'],
  catraca: ['Catraca e totem', 'Integração com catracas; liberação e bloqueio automáticos; lista local de segurança se a internet cair.'],
  lotacao: ['Lotação por horário', 'Quantas pessoas por hora e por dia, para decidir horários e equipe.'],
  aulas: ['Aulas coletivas', 'Grade de aulas, vagas, reserva pelo app e lista de presença.'],
  aulateste: ['Aula teste', 'Agendamento do interessado e acompanhamento até fechar (liga com o funil).'],
  avaliacoes: ['Avaliações físicas', 'Agenda e resultados (peso, medidas, dobras, testes), visíveis para o aluno no app.'],
  fichas: ['Fichas dos alunos', 'Treinos montados pelos professores, importar Excel/PDF, modelos prontos; vai direto para o app do aluno.'],
  professores: ['Professores', 'Alunos de cada professor, fichas vencendo, acompanhamento e alertas.'],
  appaluno: ['App do aluno', 'O Gravity com a marca da academia: avisos, mural, agenda e treino.'],
  nutricao: ['Nutrição (Sazonal)', 'Nutricionistas, planos alimentares e acompanhamento, com consentimento do aluno.'],
  clinica: ['Saúde (Sálvia)', 'Fisioterapia e profissionais de saúde; restrições que chegam ao treino.'],
  produtos: ['Produtos', 'Catálogo da loja (suplementos, acessórios, roupas).'], pedidos: ['Pedidos', 'Pedidos do app e do balcão, pagamento e entrega.'], estoque: ['Estoque', 'Entradas, saídas e alerta de estoque baixo.'],
  funcionarios: ['Funcionários', 'Equipe da academia, horários e acessos.'], comissoes: ['Comissões', 'Comissão por venda, por aula e por personal.'],
  cobranca: ['Cobrança da Sinapse', 'Mensalidade de cada academia cliente, serviços contratados e situação de pagamento.'],
  dadosacad: ['Dados da academia', 'Nome, CNPJ (campo comum; o identificador é o código único), endereço, unidades e horários.'],
  marca: ['Marca (white label)', 'Logo, cores e nome que aparecem no painel e no app do aluno da academia.'],
  integracoes: ['Integrações', 'Pagamentos, WhatsApp oficial, catraca, Gympass/TotalPass, nota fiscal.'],
};
var erpOpen = null, erpCtxId = (() => { try { return localStorage.getItem('gp-erp-ctx') || ''; } catch (e) { return ''; } })();

// ---------- temas (item 37, 04/12): Claro e Escuro (referências do dono) + o Dourado aprovado em 03/12 ----------
const PAL = {
  gravity: { line: '#e2b95b', heat: '226,185,91', prev: '#6f6a60', axis: '#6f6a60', grid: 'rgba(255,255,255,.05)', mark: '#bdb6a6', dot: '#0d0d0f', bad: '#f08a7e', cohT: ['#17120a', '#e9e2d3'] },
  claro: { line: '#6f9e6b', heat: '111,158,107', prev: '#b4b7ba', axis: '#8a8d91', grid: 'rgba(0,0,0,.06)', mark: '#6b6e72', dot: '#ffffff', bad: '#e8775f', cohT: ['#ffffff', '#2b2b2b'] },
  escuro: { line: '#8db38a', heat: '141,179,138', prev: '#5d5c58', axis: '#8a857c', grid: 'rgba(255,255,255,.06)', mark: '#a39d93', dot: '#2c2d2a', bad: '#fa8d70', cohT: ['#1c1d1b', '#ece6dd'] },
  // 17/12: temas Sinapse (referências GPT, temas.css). Amarelo oficial #FDF305.
  'graphite-escuro': { line: '#D7CE60', heat: '215,206,96', prev: '#6b6d72', axis: '#a9adb3', grid: 'rgba(255,255,255,.06)', mark: '#CFD2D6', dot: '#2B2E33', bad: '#D86C64', cohT: ['#111214', '#F5F5F5'] },
  'graphite-claro': { kline: '#E3DC63', line: '#58646A', heat: '88,100,106', prev: '#b3b8bf', axis: '#6b717b', grid: 'rgba(0,0,0,.06)', mark: '#575C61', dot: '#FFFFFF', bad: '#D86C64', cohT: ['#ffffff', '#202124'] },
  // 23/12: seis temas do Sinapse-Kit-Claude (Pulso, Olimpo, Mach, Aurora, Áurea, Tsuru), sobre a base graphite.
  pulso: { line: '#7FE4DA', heat: '127,228,218', prev: '#4b5d70', axis: '#A9C0D5', grid: 'rgba(255,255,255,.06)', mark: '#A9C0D5', dot: '#101D30', bad: '#FF9488', cohT: ['#090D17', '#E7F8FF'] },
  olimpo: { line: '#89541A', heat: '137,84,26', prev: '#c8b9a8', axis: '#66594D', grid: 'rgba(0,0,0,.06)', mark: '#66594D', dot: '#FFFFFF', bad: '#AF3029', cohT: ['#FFFFFF', '#30271F'] },
  mach: { line: '#FF704D', heat: '255,112,77', prev: '#7a4a40', axis: '#E5BDAE', grid: 'rgba(255,255,255,.06)', mark: '#E5BDAE', dot: '#2A1211', bad: '#FF9488', cohT: ['#180B0A', '#FFF1DB'] },
  aurora: { line: '#83446D', heat: '131,68,109', prev: '#c9b3c6', axis: '#725875', grid: 'rgba(0,0,0,.06)', mark: '#725875', dot: '#FFFBFE', bad: '#AF3029', cohT: ['#FFFFFF', '#392441'] },
  aurea: { line: '#FBC876', heat: '251,200,118', prev: '#6b5e4a', axis: '#CCBDA5', grid: 'rgba(255,255,255,.06)', mark: '#CCBDA5', dot: '#181410', bad: '#FF9488', cohT: ['#100E0B', '#FCF2DE'] },
  tsuru: { line: '#AF2718', heat: '175,39,24', prev: '#c4bdb0', axis: '#655F55', grid: 'rgba(0,0,0,.06)', mark: '#655F55', dot: '#FFFDF7', bad: '#AF3029', cohT: ['#FFFFFF', '#241F1A'] },
  'titanium-claro': { line: '#3986DA', heat: '57,134,218', prev: '#a9b6c6', axis: '#5f6f84', grid: 'rgba(16,32,56,.06)', mark: '#516781', dot: '#ffffff', bad: '#D86C64', cohT: ['#ffffff', '#192638'] },
};
// 04/12: o dono tirou o Dourado da escolha (as cores dele continuam em PAL.gravity, sem botão).
const THEMES = [['titanium-claro', 'Marinho refinado', '#152C49', '#ACD5FF'], ['graphite-claro', 'Grafite Carbono', '#252627', '#EFE89A'], ['pulso', 'Pulso', '#090D17', '#7FE4DA'], ['olimpo', 'Olimpo', '#FFFEFC', '#89541A'], ['aurora', 'Aurora', '#F6F0F6', '#83446D'], ['tsuru', 'Tsuru', '#F7F4ED', '#AF2718'], ['mare', 'Maré', '#FFFAF3', '#165377'], ['orbita', 'Órbita', '#10111E', '#F6BF9C']];
// Temas do kit: número usado em data-lab (como no protótipo) e a base graphite por baixo.
const THEME_LAB = { pulso: [0, 'graphite-escuro'], olimpo: [1, 'graphite-claro'], mach: [2, 'graphite-escuro'], aurora: [3, 'graphite-claro'], aurea: [4, 'graphite-escuro'], tsuru: [5, 'graphite-claro'] };
// Temas MARÉ (data-duo 0) e ÓRBITA (data-duo 1): base graphite por baixo, estilos em painel-duo.css.
const THEME_DUO = { mare: [0, 'graphite-claro'], orbita: [1, 'graphite-escuro'] };
const THEME_BASE = (t) => { if (THEME_LAB[t]) t = THEME_LAB[t][1]; if (THEME_DUO[t]) t = THEME_DUO[t][1]; return t === 'graphite-claro' || t === 'titanium-claro' ? 'claro' : 'escuro'; };
function applyTheme(t) { const h = document.documentElement, L = THEME_LAB[t], D = THEME_DUO[t]; h.dataset.theme = THEME_BASE(t); h.dataset.sinapseTheme = L ? L[1] : D ? D[1] : t; if (L) h.dataset.lab = L[0]; else delete h.dataset.lab; if (D) h.dataset.duo = D[0]; else delete h.dataset.duo; }
// 04/12: o painel abre no Escuro (pedido do dono). A chave nova (gp-tema2) faz todo mundo começar no Escuro uma vez.
// 17/12: três temas Sinapse. Escolha antiga Claro/Escuro vira o Graphite correspondente; sem escolha, segue o sistema.
let theme = (() => { let t = null; try { t = localStorage.getItem('gp-tema3') || localStorage.getItem('gp-tema2'); } catch (e) { /* segue */ } if (t === 'claro') t = 'graphite-claro'; if (t === 'escuro') t = 'graphite-escuro'; if (t === 'titanium-escuro') t = 'titanium-claro'; // 24/12: Black Edition, Mach e Áurea saíram do seletor (o CSS fica, pois graphite-escuro é a base de Pulso e Órbita).
  // Sem preferência, ou com um tema que saiu, abre no Grafite Carbono.
  if (!t || !THEMES.some(([k]) => k === t)) t = 'graphite-claro'; return t; })();
if (!THEMES.some(([k]) => k === theme)) theme = 'graphite-escuro';
const C = () => PAL[theme];
function setTheme(t) { theme = t; applyTheme(t); try { localStorage.setItem('gp-tema3', t); } catch (e) { /* segue na sessão */ } }
applyTheme(theme);
// Foto do topo: 4 opções (GPT, 04/12) que trocam a cada dia, a mesma nos dois temas.
const HERO_N = 4, heroIdx = () => (Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / D) % HERO_N) + 1;
const heroUrl = (mob) => `painel-assets/hero-${heroIdx()}-${THEME_BASE(theme)}${mob ? '-celular' : ''}.webp`;

// ---------- estado ----------
const DEMO = /[?&]demo/.test(location.search);
let me = null, role = null, U = [], H = {}, page = 'inicio', period = 30, q = '', fl = 'todos', sortK = 'last', openU = null, loadEx = 0, viewers = [], errs = [];
let auth = null, db = null;

// ---------- entrada ----------
function loginView(msg) {
  $('#root').innerHTML = `<div class="login"><div class="sn-login"><img src="painel-assets/sinapse/sinapse-completa.svg" alt="Grupo Sinapse"></div><p>Gestão do Grupo Sinapse.<br>Entre com a conta que recebeu acesso.</p>
    <button class="btn pri" id="g">Entrar com Google</button>${msg ? `<p style="color:var(--warn)">${msg}</p>` : ''}</div>`;
  $('#g').onclick = () => auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch((e) => loginView('Não deu certo: ' + esc(e.code || e.message)));
}
async function load(again) {
  const email = (me.email || '').toLowerCase();
  if (email === OWNER) role = 'admin';
  else {
    try { const v = await db.collection('painelAcesso').doc(email).get(); role = v.exists ? v.data().level : null; myAv = !!(v.exists && v.data().avisos); } catch (e) { role = null; }
    if (!LEVELS[role]) { role = null; return loginView('O acesso de ' + esc(me.email) + ' ainda não foi liberado. Peça ao dono do Gravity.'); }
    if (!again) { db.collection('painelAcesso').doc(email).update({ lastSeen: Date.now(), lastTab: 'Visão geral' }).catch(() => {}); plog('entrada', 'in', 'entrou no painel'); }
  }
  const col = role === 'semnomes' ? 'anon' : 'stats';
  // v0.56.1: os blocos detalhados chegam como texto (xj, dj; health.j) porque o Firestore não aceita listas dentro de listas.
  const unpack = (o) => { try { if (o.xj && !o.x) o.x = JSON.parse(o.xj); } catch (e) { /* segue */ } try { if (o.dj && !o.d) o.d = JSON.parse(o.dj); } catch (e) { /* segue */ } return o; };
  try { const snap = await db.collection(col).get(); U = snap.docs.map((d) => unpack(Object.assign({ uid: d.id }, d.data()))); }
  catch (e) { return loginView(e.code === 'permission-denied' ? 'Acesso negado para ' + esc(me.email) + '. Falta aplicar a regra do Firestore (docs/COWORK-REGRA-PAINEL.md).' : 'Erro ao carregar: ' + esc(e.code || e.message)); }
  if (canHealth()) { try { (await db.collection('health').get()).docs.forEach((d) => { const v = d.data(); let o = v; if (v.j) { try { o = JSON.parse(v.j); } catch (e) { o = v; } } H[d.id] = o; }); } catch (e) { errs.push('Saúde: a regra do Firestore não deixou ler os dados de saúde.'); } }
  if (role === 'admin') { await loadViewers(); await loadAvisos(); await loadLog(); await loadRules(); } else if (canAv()) await loadAvisos();
  prep(); lastLoad = Date.now();
  if (again) return;
  render(); if (role === 'admin') runAuto().then(() => render()).catch(() => {});
}
async function loadViewers() { try { viewers = (await db.collection('painelAcesso').get()).docs.map((d) => Object.assign({ email: d.id }, d.data())); } catch (e) { viewers = []; errs.push('Acesso: falta aplicar a nova regra do Firestore (coleção painelAcesso).'); } }

// ---------- preparo dos dados ----------
const canHealth = () => role === 'admin' || role === 'tudo';
// Item 45 (07/12): sócio com a chave "Envia avisos" (painelAcesso/{e-mail}.avisos, só o dono liga) vê e envia avisos.
let myAv = false;
const canAv = () => role === 'admin' || myAv;
function prep() {
  const sorted = U.slice().sort((a, b) => (a.uid < b.uid ? -1 : 1));
  U.forEach((r) => {
    if (role === 'semnomes') { r.name = 'Usuário ' + (sorted.indexOf(r) + 1); r.email = ''; }
    r.name = r.name || (r.email ? r.email.split('@')[0] : 'Sem nome');
    const d = r.d || {};
    r.S = (d.sessions || []).map((a) => ({ date: a[0], min: a[1], dur: a[2], l: a[3], done: a[4], plan: a[5], vol: a[6], feel: a[7], rir: a[8], rest: a[9], restCfg: a[10], recs: a[11], skip: a[12] }));
    r.days = new Set(d.days || r.S.map((s) => s.date));
    if (r.lastWorkout) r.days.add(iso(r.lastWorkout));
    r.st = status(r);
  });
}
function status(r) { const now = Date.now(); if (r.createdAt && now - r.createdAt < 7 * D && !(r.lastWorkout && now - r.lastWorkout > 7 * D)) return 'n'; if (!r.lastWorkout) return 'p'; const d = (now - r.lastWorkout) / D; return d <= 7 ? 'a' : d <= 14 ? 's' : 'p'; }
const ST = { a: 'Ativo', n: 'Novo', s: 'Sumindo', p: 'Parado' };
const X = (r) => r.x || {}, DD = (r) => r.d || {};
const inR = (date, from, to) => date >= from && date <= to;
const range = (days, back) => { const to = iso(Date.now() - (back || 0) * D), from = iso(Date.now() - ((back || 0) + days - 1) * D); return [from, to]; };
const when = (t) => { if (!t) return '—'; const d = Math.floor((Date.now() - t) / D); return iso(t) === TODAY ? 'hoje' : d < 2 ? 'ontem' : d + ' dias'; };
const avC = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 997; return `hsl(${28 + (h % 30)},${45 + (h % 25)}%,${58 + (h % 18)}%)`; };
const ini = (n) => String(n || '?').replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
const P = () => (period || 3650);
const sessIn = (r, from, to) => r.S.filter((s) => inR(s.date, from, to));

// ---------- gráficos ----------
function smooth(p) { let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`; for (let i = 1; i < p.length; i++) { const [x0, y0] = p[i - 1], [x1, y1] = p[i], cx = (x0 + x1) / 2; d += ` C${cx.toFixed(1)},${y0.toFixed(1)} ${cx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`; } return d; }
function spark(vals, color, h) {
  h = h || 40; const W = 200; vals = (vals || []).map((v) => Number(v) || 0); if (vals.length < 2) return '';
  const hi = Math.max(1, ...vals), p = vals.map((v, i) => [(W * i) / (vals.length - 1), 4 + (h - 8) * (1 - v / hi)]), d = smooth(p);
  return `<svg viewBox="0 0 ${W} ${h}" width="100%" height="${h}" preserveAspectRatio="none" style="display:block"><path d="${d} L${W},${h} L0,${h} Z" fill="${color}" fill-opacity=".1"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}
// Linha com o período anterior tracejado, marcas de versão e o detalhe ao passar o mouse.
const CH = {};
function lineChart(id, labels, cur, prev, opts) {
  opts = opts || {}; const W = 860, Hh = opts.h || 230, n = cur.length, lo = opts.lo || 0;
  const hi = Math.max(lo + 4, ...cur, ...(prev || [])) * 1.08;
  const X0 = (i) => (n === 1 ? W / 2 : (W * i) / (n - 1)), Y = (v) => 8 + (Hh - 16) * (1 - (v - lo) / (hi - lo));
  const pc = cur.map((v, i) => [X0(i), Y(v)]), span = hi - lo, step = span > 160 ? 50 : span > 80 ? 20 : span > 40 ? 10 : 5;
  let g = ''; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) g += `<line x1="0" x2="${W}" y1="${Y(v).toFixed(0)}" y2="${Y(v).toFixed(0)}" stroke="${C().grid}"/><text x="${W + 8}" y="${(Y(v) + 4).toFixed(0)}" font-size="10" fill="${C().axis}">${v}</text>`;
  const dd = smooth(pc);
  let s = `<defs><linearGradient id="ga${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C().line}" stop-opacity=".16"/><stop offset="1" stop-color="${C().line}" stop-opacity="0"/></linearGradient></defs>${g}<path d="${dd} L${pc[n - 1][0]},${Hh} L${pc[0][0]},${Hh} Z" fill="url(#ga${id})"/>`;
  if (prev && prev.length === n) s += `<path d="${smooth(prev.map((v, i) => [X0(i), Y(v)]))}" fill="none" stroke="${C().prev}" stroke-width="1.6" stroke-dasharray="4 5"/>`;
  s += `<path d="${dd}" fill="none" stroke="${C().line}" stroke-width="2.3" stroke-linecap="round"/>`;
  if (opts.dots) s += pc.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${C().line}"/>`).join('');
  (opts.marks || []).forEach(([i, lab], k) => { const x = X0(i); s += `<line x1="${x}" x2="${x}" y1="0" y2="${Hh}" stroke="rgba(${C().heat},.45)" stroke-dasharray="2 4"/><rect x="${x - 4}" y="${-2 + (k % 3) * 13}" width="8" height="8" rx="2" transform="rotate(45 ${x} ${2 + (k % 3) * 13})" fill="${C().line}"/><text x="${x + 8}" y="${6 + (k % 3) * 13}" font-size="10.5" fill="${C().mark}">${esc(lab)}</text>`; });
  const every = Math.max(1, Math.ceil(n / 8));
  const xl = labels.map((l, i) => ((n - 1 - i) % every === 0 ? `<text x="${X0(i)}" y="${Hh + 16}" font-size="10" fill="${C().axis}" text-anchor="middle">${esc(String(l).replace(/^.*, /, ''))}</text>` : '')).join('');
  CH[id] = { labels, cur, prev, W, X0, Y, unit: opts.unit || '', fmt: opts.fmt };
  return `<div data-ch="${id}" style="position:relative"><svg viewBox="0 -14 ${W + 30} ${Hh + 34}" width="100%" style="display:block;overflow:visible">${s}${xl}<g class="hov"></g></svg></div>`;
}
function bindCharts() {
  document.querySelectorAll('[data-ch]').forEach((el) => {
    const c = CH[el.dataset.ch]; if (!c) return; const svg = el.querySelector('svg'), hov = el.querySelector('.hov'), tip = $('#tip');
    el.onmousemove = (e) => {
      const b = svg.getBoundingClientRect(), sx = ((e.clientX - b.left) / b.width) * (c.W + 30); let i = 0, best = 1e9;
      c.cur.forEach((_, k) => { const dx = Math.abs(c.X0(k) - sx); if (dx < best) { best = dx; i = k; } });
      const x = c.X0(i), y = c.Y(c.cur[i]), f = c.fmt || ((v) => nf(v, 0)), dlt = c.prev ? c.cur[i] - c.prev[i] : null;
      hov.innerHTML = `<line x1="${x}" x2="${x}" y1="0" y2="1000" stroke="rgba(255,255,255,.18)"/><circle cx="${x}" cy="${y}" r="6" fill="${C().dot}" stroke="${C().line}" stroke-width="3"/>`;
      tip.innerHTML = `${esc(c.labels[i])}<b>${f(c.cur[i])}${c.unit}</b>${dlt != null ? `<em style="color:${dlt >= 0 ? 'var(--ok)' : 'var(--bad)'}">${dlt >= 0 ? '▲' : '▼'} ${f(Math.abs(dlt))} vs. período anterior</em>` : ''}`;
      tip.hidden = false; tip.style.left = Math.min(window.innerWidth - 230, e.pageX + 14) + 'px'; tip.style.top = e.pageY + 14 + 'px';
    };
    el.onmouseleave = () => { hov.innerHTML = ''; tip.hidden = true; };
  });
}
const HRS = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
function heatmap(cells) {
  const mx = Math.max(1, ...cells.flat()), order = [1, 2, 3, 4, 5, 6, 0];
  return `<div class="heat">${order.map((d) => `<div class="r"><span>${DOW[d]}</span>${HRS.map((h, k) => `<i title="${DOW[d]} ${h}h: ${cells[d][k]} treinos" style="background:rgba(${C().heat},${(0.06 + 0.94 * cells[d][k] / mx).toFixed(2)})"></i>`).join('')}</div>`).join('')}<div class="r h"><span></span>${HRS.map((h, k) => `<span>${k % 2 ? '' : h + 'h'}</span>`).join('')}</div></div>`;
}
const fbar = (name, v, max, right, red) => `<div class="fr${red ? ' red' : ''}"><div><span>${esc(name)}</span><b>${right}</b></div><div class="b"><i style="width:${Math.max(1, Math.min(100, max ? (v / max) * 100 : 0))}%"></i></div></div>`;
function delta(cur, prev, unit, invert) {
  if (prev == null || isNaN(prev) || cur == null || isNaN(cur)) return '';
  const d = cur - prev, good = invert ? d <= 0 : d >= 0, txt = unit === '%' ? (prev ? Math.abs(Math.round((d / prev) * 100)) + '%' : '—') : nf(Math.abs(d), 0) + (unit || '');
  return `<span class="dl" style="color:${good ? 'var(--ok)' : 'var(--bad)'};background:${good ? 'rgba(127,209,154,.12)' : 'rgba(240,138,126,.12)'}">${d >= 0 ? '▲' : '▼'} ${txt}</span>`;
}
const KIC = [[/Ativos|Compartilham/, 'usuarios'], [/Treinos|Séries/, 'treinos'], [/Duração/, 'relogio'], [/Recordes/, 'trofeu'], [/Esforço/, 'raio'], [/Peso|Sono/, 'saude'], [/Pagam/, 'moeda']];
const kic = (lab) => { const f = KIC.find(([re]) => re.test(lab)); return f ? `<span class="kic">${svgI(f[1])}</span>` : ''; };
const kpi = (lab, val, unit, dl, note, sp, bad) => `<div class="tile kpi s3">${kic(lab)}<div class="kl">${lab}</div><div class="kv"><b>${val}</b><span>${unit}</span></div><div class="kd">${dl}<small>${note}</small></div><div class="ks">${spark(sp, bad ? C().bad : (C().kline || C().line))}</div></div>`;
function weeklySeries(f, n) { const out = []; for (let i = n - 1; i >= 0; i--) out.push(f(iso(Date.now() - (i * 7 + 6) * D), iso(Date.now() - i * 7 * D)) || 0); return out; }

// ---------- VISÃO GERAL ----------
function visao() {
  const N = U.length, Pd = Math.min(P(), 365), [f0, t0] = range(Pd), [f1, t1] = range(Pd, Pd);
  const act = (from, to) => U.filter((r) => [...r.days].some((d) => inR(d, from, to))).length;
  const a7 = act(...range(7)), a7p = act(...range(7, 7));
  const tr = (from, to) => sum(U.map((r) => sessIn(r, from, to).length)), trC = tr(f0, t0), trP = tr(f1, t1);
  const durs = (from, to) => U.flatMap((r) => sessIn(r, from, to).map((s) => s.dur).filter((v) => v > 0)), dC = avg(durs(f0, t0)), dP = avg(durs(f1, t1));
  const recs = (from, to) => sum(U.map((r) => (DD(r).records || []).filter((x) => inR(x[0], from, to)).length)), rC = recs(f0, t0), rP = recs(f1, t1);
  const withRec = U.filter((r) => (DD(r).records || []).some((x) => inR(x[0], f0, t0))).length, actP = act(f0, t0);
  const newN = U.filter((r) => r.createdAt && r.createdAt >= dayMs(f0) - 12 * 3600e3).length;
  const lab = period === 7 ? 'semana anterior' : 'período anterior';
  // ativos por dia
  const nd = Math.min(Pd, 90), labels = [], cur = [], prev = [];
  for (let i = nd - 1; i >= 0; i--) { const d = iso(Date.now() - i * D), dp = iso(Date.now() - (i + nd) * D); labels.push(DOW[new Date(d + 'T12:00').getDay()] + ', ' + ddmm(d)); cur.push(U.filter((r) => r.days.has(d)).length); prev.push(U.filter((r) => r.days.has(dp)).length); }
  const first = iso(Date.now() - (nd - 1) * D);
  const marks = VERS.filter((v) => v[1] && v[1] >= first).map((v) => [nd - 1 - Math.round((dayMs(TODAY) - dayMs(v[1])) / D), 'v' + v[0].replace(/\.0$/, '')]);
  // hoje
  const today = U.map((r) => [r, r.S.filter((s) => s.date === TODAY)]).filter(([r, l]) => l.length || (r.lastWorkout && iso(r.lastWorkout) === TODAY));
  // coorte por mês de entrada
  const cohMap = {}; U.forEach((r) => { if (!r.createdAt) return; const k = iso(r.createdAt).slice(0, 7); (cohMap[k] = cohMap[k] || []).push(r); });
  const coh = Object.entries(cohMap).sort().slice(-6).map(([k, L]) => [MES[Number(k.slice(5)) - 1], L.length, Array.from({ length: 8 }, (_, w) => {
    const ok = L.filter((r) => r.createdAt + w * 7 * D <= Date.now()); if (!ok.length || ok.length < L.length * 0.5) return null;
    return pct(ok.filter((r) => { const a = iso(r.createdAt + w * 7 * D), b = iso(r.createdAt + (w * 7 + 6) * D); return [...r.days].some((d) => inR(d, a, b)); }).length, ok.length);
  })]);
  // dia × horário
  const cells = Array.from({ length: 7 }, () => new Array(HRS.length).fill(0)); let anyS = false;
  U.forEach((r) => sessIn(r, f0, t0).forEach((s) => { const h = Math.floor(s.min / 60) - HRS[0]; if (h >= 0 && h < HRS.length) { cells[new Date(s.date + 'T12:00').getDay()][h]++; anyS = true; } }));
  let peak = [0, 0, -1]; cells.forEach((row, d) => row.forEach((v, h) => { if (v > peak[2]) peak = [d, h, v]; }));
  // funções
  const A30 = U.filter((r) => r.lastWorkout && Date.now() - r.lastWorkout <= 30 * D), fx = (r) => X(r).featuresX || {}, fe = (r) => r.features || {}, set = (r) => DD(r).settings || X(r).settings || {};
  const FT = [['Necrotério ligado', (r) => set(r).necro !== false], ['Extrato de Desculpas', (r) => fx(r).extrato], ['Trocar exercício', (r) => fx(r).trocar], ['Fotos de progresso', (r) => fx(r).fotos > 0 || fe(r).fotos], ['Fortalecer região', (r) => fe(r).fortalecer], ['Técnicas avançadas', (r) => fe(r).tecnicas], ['Check-in', (r) => fe(r).checkin], ['Testes físicos', (r) => fx(r).testes > 0]]
    .map(([n, f]) => [n, pct(A30.filter(f).length, A30.length)]).sort((a, b) => b[1] - a[1]).slice(0, 6);
  // pede atenção
  const sumindo = U.filter((r) => r.st === 's'), al = [];
  if (sumindo.length) al.push(['crit', sumindo.length + (sumindo.length === 1 ? ' pessoa sumindo' : ' pessoas sumindo') + ' há 7 a 14 dias', sumindo.slice(0, 3).map((r) => r.name.split(' ')[0]).join(', ') + (sumindo.length > 3 ? '…' : ''), 'Ver lista', 'st:s']);
  const byPlan = {}; U.forEach((r) => { if (r.plan) (byPlan[r.plan] = byPlan[r.plan] || []).push(r); });
  const pw = Object.entries(byPlan).filter(([, l]) => l.length >= 3).map(([k, l]) => [k, pct(l.filter((r) => r.st === 'a' || r.st === 'n').length, l.length), l.length]).sort((a, b) => a[1] - b[1])[0];
  if (pw && pw[1] < 60) al.push(['warn', 'Plano ' + pw[0] + ': ' + pw[1] + '% ativos', pw[2] + ' pessoas usam este plano', 'Ver usuários', 'plan:' + pw[0]]);
  const stop = U.filter((r) => r.st === 'p' && (r.workouts || 0) >= 10).sort((a, b) => (b.workouts || 0) - (a.workouts || 0))[0];
  if (stop) al.push(['warn', stop.name + ' parado há ' + Math.round((Date.now() - stop.lastWorkout) / D) + ' dias', 'tinha ' + stop.workouts + ' treinos', 'Ver ficha', 'u:' + stop.uid]);
  const noFirst = U.filter((r) => !r.workouts && r.createdAt && Date.now() - r.createdAt > 2 * D);
  if (noFirst.length) al.push(['warn', noFirst.length + (noFirst.length === 1 ? ' conta sem' : ' contas sem') + ' o 1º treino', 'criadas há mais de 2 dias', 'Ver lista', 'st:p']);
  const best = coh.filter((c) => c[2][1] != null).sort((a, b) => b[2][1] - a[2][1])[0];
  if (best) al.push(['ok', 'Quem entrou em ' + best[0].toLowerCase() + ' voltou ' + best[2][1] + '% na 2ª semana', 'a melhor turma até agora', '', '']);
  // resumo escrito
  const dir = trC >= trP;
  const title = !N ? 'Ainda não há usuários sincronizados.' : newN && !dir ? 'A base cresce, mas o período está treinando menos que o anterior.' : newN && dir ? 'A base cresce e os treinos também.' : dir ? 'Os treinos subiram em relação ao período anterior.' : 'Os treinos caíram em relação ao período anterior.';
  const text = `São <b>${N} contas${newN ? ' (+' + newN + ' no período)' : ''}</b> e <b>${a7} ativas</b> nos últimos 7 dias. Foram <b>${trC} treinos</b>${trP ? `, ${dir ? 'mais' : 'menos'} <b>${Math.abs(pct(trC - trP, trP))}%</b> que no ${lab}` : ''}.${best ? ` Melhor turma: quem entrou em <b>${best[0].toLowerCase()}</b> voltou <b>${best[2][1]}%</b> na 2ª semana.` : ''}${sumindo.length ? ` <b>${sumindo.length}</b> ${sumindo.length === 1 ? 'pessoa está' : 'pessoas estão'} sumindo.` : ''}`;
  return `${errs.map((e) => `<div class="banner">${esc(e)}</div>`).join('')}<div class="bento">
   <div class="tile hero s8"><span class="eyebrow">Resumo</span><span class="ai">escrito a partir dos dados · ${new Date().toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })}</span><h2>${title}</h2><p>${text}</p>
    <div class="acts"><button class="btn pri" data-go="st:s">Ver quem está sumindo</button><button class="btn" data-go="page:usuarios">Ver todos os usuários</button><button class="btn" data-csv>Exportar planilha</button><button class="btn" data-wa>${li('chat')}Resumo para o WhatsApp</button><button class="btn" data-pres>${li('present')}Modo apresentação</button></div></div>
   <div class="tile s4"><h3>Pede atenção <small>${al.length}</small></h3>${al.map(([c, t, s2, a, g]) => `<div class="al ${c}"><i></i><div><b>${esc(t)}</b><small>${esc(s2)}</small></div>${g ? `<a data-go="${esc(g)}">${a} ›</a>` : ''}</div>`).join('') || '<div class="empty">Nada pedindo atenção agora.</div>'}</div>
   ${kpi('Ativos nos últimos 7 dias', a7, 'de ' + N, delta(a7, a7p), 'vs. semana anterior', weeklySeries(act, 8))}
   ${kpi('Treinos no período', trC, 'treinos', delta(trC, trP, '%'), 'vs. ' + lab, weeklySeries(tr, 8), trC < trP)}
   ${kpi('Duração média', dC ? Math.round(dC) : '—', 'min', dC && dP ? delta(Math.round(dC), Math.round(dP), ' min') : '', 'vs. ' + lab, weeklySeries((a, b) => avg(durs(a, b)), 8))}
   ${kpi('Recordes no período', rC, 'recordes', delta(rC, rP), actP ? pct(withRec, actP) + '% dos ativos bateram' : '', weeklySeries(recs, 8))}
   <div class="tile s8"><h3>Usuários ativos por dia <small>passe o mouse para ver o dia</small></h3><div class="lg"><span><i style="background:${C().line}"></i>últimos ${nd} dias</span><span><i style="background:${C().prev}"></i>${nd} dias antes</span><span><i style="background:${C().line};width:8px;height:8px;transform:rotate(45deg)"></i>versão publicada (detalhes em Versões)</span></div>
    <div style="margin-top:14px">${lineChart('ativos', labels, cur, prev, { marks, unit: ' ativos' })}</div></div>
   <div class="tile s4"><h3><span class="pulse"></span>Hoje <small>${today.length} ${today.length === 1 ? 'pessoa treinou' : 'pessoas treinaram'}</small></h3>${today.slice(0, 7).map(([r, l]) => { const s = l[l.length - 1]; return `<div class="nw" data-u="${r.uid}"><span class="av" style="background:${avC(r.name)}">${ini(r.name)}</span><div><b>${esc(r.name)}</b><small>${s ? 'Treino ' + esc(s.l) + ' · ' + String(Math.floor(s.min / 60)).padStart(2, '0') + ':' + String(s.min % 60).padStart(2, '0') : 'treinou hoje'}</small></div><div class="t"><b>${s && s.dur ? s.dur + ' min' : '—'}</b><small>${s ? (s.recs ? s.recs + (s.recs === 1 ? ' recorde' : ' recordes') : s.done + ' séries') : ''}</small></div></div>`; }).join('') || '<div class="empty">Ninguém sincronizou um treino hoje ainda.</div>'}
    <div class="note">Aparece quando o celular da pessoa sincroniza depois do treino.</div></div>
   <div class="tile s5"><h3>Voltam a treinar? <small>% de cada turma que treinou na semana</small></h3><div class="ch-row ch-h"><span>Entrou em</span><span>Contas</span>${Array.from({ length: 8 }, (_, k) => `<span>S${k}</span>`).join('')}</div>
    ${coh.map(([m, n, v]) => `<div class="ch-row"><span>${m}</span><span class="n">${n}</span>${v.map((p) => (p == null ? '<i class="na">·</i>' : `<i style="background:rgba(${C().heat},${(0.08 + 0.85 * p / 100).toFixed(2)});color:${p > 60 ? C().cohT[0] : C().cohT[1]}">${p}%</i>`)).join('')}</div>`).join('') || '<div class="empty">Sem dados ainda.</div>'}
    <div class="note">Leia na horizontal: S0 é a semana em que a pessoa criou a conta. “·” = semana que ainda não chegou para a maioria da turma.</div></div>
   <div class="tile s4"><h3>Quando treinam <small>dia × horário</small></h3>${anyS ? heatmap(cells) + `<div class="leg">menos ${[0.1, 0.3, 0.55, 0.8, 1].map((a) => `<i style="background:rgba(${C().heat},${a})"></i>`).join('')} mais · pico: ${DOWL[peak[0]]}, ${HRS[peak[1]]}h</div>` : '<div class="empty">Aparece quando os usuários estiverem na versão 0.56.</div>'}</div>
   <div class="tile s3"><h3>Funções <small>% dos ativos em 30 dias</small></h3>${FT.map(([n, v]) => fbar(n, v, 100, v + '%')).join('')}</div>
  </div>`;
}

// ---------- USUÁRIOS ----------
function filtered() {
  const L = U.filter((r) => (fl === 'todos' || (fl.startsWith('plan:') ? r.plan === fl.slice(5) : r.st === fl)) && (!q || (r.name + ' ' + (r.email || '') + ' ' + (r.plan || '')).toLowerCase().includes(q)));
  const k = { last: (r) => -(r.lastWorkout || 0), treinos: (r) => -(r.workouts || 0), nome: (r) => r.name.toLowerCase(), novo: (r) => -(r.createdAt || 0) }[sortK];
  return L.sort((a, b) => (k(a) < k(b) ? -1 : k(a) > k(b) ? 1 : 0));
}
function wDelta(r) { const h = H[r.uid]; if (!h || !h.weight || h.weight.length < 2) return null; return h.weight[h.weight.length - 1][1] - h.weight[0][1]; }
function usuarios() {
  const L = filtered(), c = (k) => U.filter((r) => r.st === k).length, [f30, t30] = range(30);
  return `<div class="chips">${[['todos', 'Todos', U.length], ['a', 'Ativos', c('a')], ['n', 'Novos', c('n')], ['s', 'Sumindo', c('s')], ['p', 'Parados', c('p')]].map(([k, l, n]) => `<button class="${fl === k ? 'on' : ''}" data-fl="${k}">${l} ${n}</button>`).join('')}${fl.startsWith('plan:') ? `<button class="on" data-fl="todos">Plano ${esc(fl.slice(5))} ✕</button>` : ''}
    <span style="margin-left:auto;border:0;padding:0"><select id="sort" style="background:#141415;border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:7px 10px;color:var(--t2)">${[['last', 'Último treino'], ['treinos', 'Mais treinos'], ['novo', 'Mais novos'], ['nome', 'Nome']].map(([k, l]) => `<option value="${k}" ${sortK === k ? 'selected' : ''}>Ordenar: ${l}</option>`).join('')}</select></span></div>
  ${selBar(L, selLabel())}<div class="tile s12" style="padding:8px 16px;overflow-x:auto"><table><thead><tr><th>Nome</th><th class="hide-m">Plano</th><th class="r">Treinos 30d</th><th class="hide-m">12 semanas</th><th class="r hide-m">Sequência</th><th class="r hide-m">Recordes</th>${canHealth() ? '<th class="r hide-m">Peso</th>' : ''}<th>Último</th><th>Situação</th><th class="hide-m">Versão</th></tr></thead><tbody>
   ${L.map((r) => { const w = wDelta(r); return `<tr class="cl" data-u="${r.uid}"><td><span class="av" style="width:26px;height:26px;font-size:10px;display:inline-grid;margin-right:8px;vertical-align:middle;background:${avC(r.name)}">${ini(r.name)}</span>${esc(r.name)}${H[r.uid] ? ' <span class="tag t-tudo">saúde</span>' : ''}${r.email ? `<small style="margin-left:34px">${esc(r.email)}</small>` : ''}</td>
     <td class="hide-m">${esc(r.plan || '—')}</td><td class="r">${r.S.length ? sessIn(r, f30, t30).length : r.w30 || 0}</td><td class="hide-m" style="width:110px">${spark(X(r).weeks || [], C().line, 24)}</td><td class="r hide-m">${X(r).streak != null ? X(r).streak + ' sem' : '—'}</td><td class="r hide-m">${X(r).records != null ? X(r).records : '—'}</td>
     ${canHealth() ? `<td class="r hide-m" style="color:${w == null ? 'var(--t4)' : w < 0 ? 'var(--ok)' : w > 0 ? 'var(--bad)' : 'var(--t3)'}">${w == null ? '—' : (w > 0 ? '+' : '') + nf(w) + ' kg'}</td>` : ''}<td>${when(r.lastWorkout)}</td><td><span class="st ${r.st}">${ST[r.st]}</span></td><td class="hide-m">${esc(r.app || '')}</td></tr>`; }).join('') || '<tr><td colspan="10" class="empty">Ninguém com esse filtro.</td></tr>'}</tbody></table></div>
  <div class="note">Ativo: treinou nos últimos 7 dias · Sumindo: 7 a 14 dias · Parado: mais de 14 dias ou nunca treinou · Novo: conta criada nesta semana.${role === 'semnomes' ? ' Nomes escondidos pelo seu nível de acesso.' : ''}</div>`;
}

// ---------- FICHA ----------
function ficha(r) {
  const x = X(r), d = DD(r), h = canHealth() ? H[r.uid] : null, hd = (h && h.h) || {}, set = d.settings || x.settings || {};
  const kv = (k, v) => (v == null || v === '' ? '' : `<div class="kvl"><span>${k}</span><b>${v}</b></div>`);
  const L = d.load || [], ex = L[Math.min(loadEx, L.length - 1)];
  const loadCh = ex ? (ex.w.length >= 2 ? lineChart('load', ex.w.map((w) => 'semana de ' + ddmm(w[0])), ex.w.map((w) => w[1]), null, { unit: ' kg', h: 190, fmt: (v) => nf(v, 1), lo: Math.max(0, Math.floor(Math.min(...ex.w.map((w) => w[1])) * 0.85)), dots: true }) : '') + `<div class="note">${esc(ex.ex)}: ${nf(ex.w[0][1])} → ${nf(ex.w[ex.w.length - 1][1])} kg na melhor série da semana · carga máxima estimada (1RM) ${ex.w[0][3]} → ${ex.w[ex.w.length - 1][3]} kg</div>` : '<div class="empty">Aparece quando a pessoa estiver na versão 0.56.</div>';
  const start = Date.now() - (7 * 15 + new Date().getDay()) * D;
  const cal = Array.from({ length: 16 }, (_, w) => `<div>${Array.from({ length: 7 }, (_, k) => { const t = start + (w * 7 + k) * D, ds = iso(t); return `<i class="${t > Date.now() ? 'fut' : r.days.has(ds) ? 'on' : ''}" title="${ddmm(ds)}"></i>`; }).join('')}</div>`).join('');
  const nCal = [...r.days].filter((ds) => ds >= iso(start)).length;
  const mus = Object.entries(d.muscles || {}).filter(([k]) => REG[k]).map(([k, v]) => [k, avg(v.slice(-4)) || 0]).sort((a, b) => b[1] - a[1]);
  const S30 = r.S.filter((s) => s.date >= iso(Date.now() - 30 * D)), rirL = S30.map((s) => s.rir).filter((v) => v != null), restL = S30.map((s) => s.rest).filter(Boolean), cfgL = S30.map((s) => s.restCfg).filter(Boolean);
  const doneP = sum(S30.map((s) => s.done)), planP = sum(S30.map((s) => s.plan)), feelL = S30.map((s) => s.feel).filter(Boolean);
  const exc = {}; (d.excuse || []).forEach(([, k]) => { if (k !== 'fora' && k !== 'descanso') exc[k] = (exc[k] || 0) + 1; }); const exTop = Object.entries(exc).sort((a, b) => b[1] - a[1])[0];
  const mm = (s) => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  const w = (h && h.weight) || [], body = hd.body || [];
  let health = '';
  if (h) {
    const keys = ['gordura', 'cintura', 'peito', 'braco', 'coxa', 'quadril', 'panturrilha'], nm = { gordura: 'Gordura', cintura: 'Cintura', peito: 'Peito', braco: 'Braço', coxa: 'Coxa', quadril: 'Quadril', panturrilha: 'Panturrilha' };
    const fl2 = (k) => { const l = body.filter((b) => b[k] != null); return l.length ? [l[0][k], l[l.length - 1][k]] : (h.meas || {})[k] || null; };
    const wAll = body.filter((b) => b.peso != null).map((b) => b.peso), wl = wAll.length >= 2 ? wAll : w.map((e) => e[1]);
    health = `<div class="tile s4"><h3>Peso <small>${wl.length} registros</small></h3>${wl.length >= 2 ? `<div class="kv"><b>${nf(wl[wl.length - 1])}</b><span>kg</span>${delta(wl[wl.length - 1], wl[0], ' kg', true)}</div>` + spark(wl, '#7fd19a', 60) : '<div class="empty">Menos de 2 registros.</div>'}${kv('Meta', h.goal ? nf(h.goal) + ' kg' : '')}
      ${keys.map((k) => { const v = fl2(k); return v ? kv(nm[k], nf(v[0]) + (v[1] !== v[0] ? ' → ' + nf(v[1]) : '') + (k === 'gordura' ? '%' : ' cm')) : ''; }).join('')}</div>
     <div class="tile s4"><h3>Dor e fisioterapia</h3>${(hd.pains || []).slice(-6).reverse().map((p) => `<div class="tl"><em style="background:var(--bad)"></em><span><b>${esc(p[1])}</b>${p[2] ? '<small style="display:block;color:var(--t3)">' + esc(p[2]) + '</small>' : ''}</span><small>${ddmm(p[0])}</small></div>`).join('') || kv('Dores (90 dias)', (h.pains || []).map(([k, v]) => esc(k) + ' ' + v + '×').join(', ') || 'nenhuma')}
      ${Object.entries(hd.rehab || h.rehab || {}).map(([k, v]) => kv('Fortalecer ' + k, 'fase ' + (v.phase || 1) + (v.scores && v.scores.length ? ' · dor ' + v.scores[0][1] + ' → ' + v.scores[v.scores.length - 1][1] : v.first != null ? ' · dor ' + v.first + ' → ' + v.last : ''))).join('')}</div>
     <div class="tile s4"><h3>Check-in e dinheiro</h3>${h.checkin && h.checkin.n ? kv('Sono · energia · dor (0 a 2)', nf(h.checkin.sono) + ' · ' + nf(h.checkin.energia) + ' · ' + nf(h.checkin.dor)) + kv('Dias com treino aliviado', h.checkin.badDays) : kv('Check-in', 'sem registros')}
      ${(hd.checkins || []).length ? kv('Último check-in', ddmm(hd.checkins[hd.checkins.length - 1][0])) : ''}${kv('Pagamento', h.pay ? (h.pay.none ? 'não paga para treinar' : (KIND[h.pay.kind] || '') + ' · R$ ' + nf(h.pay.v, 2) + '/mês' + (h.pay.cpt ? ' · R$ ' + nf(h.pay.cpt, 2) + ' por treino' : '')) : 'não informado')}</div>`;
  } else health = `<div class="tile s12"><div class="empty">${canHealth() ? 'Esta pessoa não autorizou compartilhar dados de saúde.' : 'Dados de saúde não aparecem no seu nível de acesso.'}</div></div>`;
  const plan = d.plan, dev = /iPhone|iPad/.test(r.device || '') ? 'iPhone' : /Android/.test(r.device || '') ? 'Android' : r.device ? 'navegador' : '';
  const pf = r.profile || {};
  return `<div><button class="btn" data-back>‹ Voltar</button></div><div class="bento">
   <div class="tile hero s12"><div class="uhead"><span class="av" style="background:${avC(r.name)}">${ini(r.name)}</span><div><h2>${esc(r.name)}</h2><p>${[r.email, r.createdAt ? 'conta desde ' + new Date(r.createdAt).toLocaleDateString('pt-BR') : '', dev, r.app ? 'versão ' + r.app : '', x.hourBucket ? 'treina de ' + { manha: 'manhã', tarde: 'tarde', noite: 'noite' }[x.hourBucket] : ''].filter(Boolean).map(esc).join(' · ')}</p>
     <div class="chips" style="margin-top:10px"><span class="st ${r.st}">${ST[r.st]}</span>${r.plan ? `<span>${esc(r.plan)}</span>` : ''}${pf.goal ? `<span>${esc(pf.goal)}</span>` : ''}${pf.exp ? `<span>${esc(pf.exp)}</span>` : ''}${pf.age ? `<span>${pf.age} anos</span>` : ''}${H[r.uid] ? '<span class="tag t-tudo">compartilha saúde</span>' : ''}</div></div>
     <div class="ust"><div><b>${r.workouts || 0}</b><span>treinos</span></div><div><b>${x.streak != null ? x.streak : '—'}</b><span>semanas seguidas</span></div><div><b>${x.records != null ? x.records : '—'}</b><span>recordes</span></div><div><b>${x.avgMin ? x.avgMin + ' min' : '—'}</b><span>duração média</span></div></div></div></div>
   <div class="tile s8"><h3>Evolução de carga <small>melhor série de cada semana</small></h3>${L.length > 1 ? `<div class="chips" style="margin-bottom:10px">${L.map((e, i) => `<button class="${i === Math.min(loadEx, L.length - 1) ? 'on' : ''}" data-ex="${i}">${esc(e.ex)}</button>`).join('')}</div>` : ''}${loadCh}</div>
   <div class="tile s4"><h3>Calendário <small>16 semanas · ${nCal} treinos</small></h3><div class="cal">${cal}</div><div class="note">Cada coluna é uma semana, com domingo em cima.</div></div>
   <div class="tile s4"><h3>Recordes recentes</h3>${(d.records || []).slice(-6).reverse().map((rc) => `<div class="tl"><em></em><span><b>${esc(rc[1])}</b><small style="display:block;color:var(--t3)">antes ${nf(rc[3])} kg</small></span><b>${nf(rc[2])} kg<small style="display:block;color:var(--t4);font-weight:500">${ddmm(rc[0])}</small></b></div>`).join('') || (x.lastRecord ? kv(esc(x.lastRecord.ex), nf(x.lastRecord.kg) + ' kg · ' + ddmm(x.lastRecord.date)) : '<div class="empty">Nenhum recorde ainda.</div>')}</div>
   <div class="tile s4"><h3>Séries por músculo <small>média por semana · faixa ideal tracejada</small></h3>${mus.slice(0, 9).map(([k, v]) => { const [nm, lo, hi] = REG[k], mx = 26, okk = v >= lo && v <= hi; return `<div class="mb"><span>${nm}</span><div class="b"><em style="left:${(lo / mx) * 100}%;width:${((hi - lo) / mx) * 100}%"></em><i style="width:${Math.min(100, (v / mx) * 100)}%;background:${okk ? 'var(--g)' : v < lo ? '#7d776c' : 'var(--bad)'}"></i></div><b class="r">${nf(v)}</b></div>`; }).join('') || '<div class="empty">Aparece na versão 0.56.</div>'}</div>
   <div class="tile s4"><h3>Como treina <small>últimos 30 dias</small></h3>${kv('Treinos', S30.length || r.w30)}${kv('Séries feitas × planejadas', planP ? pct(doneP, planP) + '%' : '')}${kv('Esforço médio (RIR)', rirL.length ? nf(avg(rirL)) + (avg(rirL) <= 1.5 ? ' · perto da falha' : '') : '')}${kv('Descanso real × configurado', restL.length && cfgL.length ? mm(avg(restL)) + ' × ' + mm(avg(cfgL)) : '')}${kv('Sensação mais comum', feelL.length ? FEEL[Math.round(avg(feelL))] : '')}
     ${kv('Mais trocados', (d.swapEx || x.topSwap || []).slice(0, 2).map(([k, v]) => esc(k) + ' (' + v + ')').join(', '))}${kv('Mais pulados', (d.skipEx || x.topSkip || []).filter((e) => e[1]).slice(0, 2).map(([k, v]) => esc(k) + ' (' + v + ')').join(', '))}${kv('Desculpa favorita', exTop ? REASON[exTop[0]] || exTop[0] : '')}${kv('Presença no mês', (x.excuses || {}).presence != null ? x.excuses.presence + '%' : '')}</div>
   <div class="tile s6"><h3>Plano completo <small>${plan ? esc(plan.name) : ''}</small></h3>${plan ? plan.workouts.map((wo) => `<div class="kvl" style="display:block"><b style="display:block;margin-bottom:4px;text-align:left">Treino ${esc(wo.l)} · ${esc(wo.n)} <small style="color:var(--t4);font-weight:500">${(wo.days || []).map((k) => DOW[k]).join(', ')}</small></b><span style="font-size:12px;line-height:1.6">${wo.items.map((it) => esc(it[0]) + ' ' + it[1] + '×' + esc(it[2]) + (it[3] ? ' · ' + nf(it[3]) + ' kg' : '')).join(' · ')}</span></div>`).join('') : '<div class="empty">Aparece na versão 0.56.</div>'}</div>
   <div class="tile s6"><h3>Mais detalhes</h3>${kv('Nível de força', esc(x.strength || ''))}${kv('Cargas máximas estimadas (1RM)', (x.lifts || []).map((l) => esc(l.nome) + ' ' + l.e1rm).join(' · '))}${kv('Progressão de carga em 4 semanas', x.progression != null ? (x.progression > 0 ? '+' : '') + nf(x.progression) + '%' : '')}
     ${kv('Necrotério', (d.necro || []).length ? d.necro.filter((n) => n[2] === 'morto').length + ' em óbito · ' + d.necro.filter((n) => n[2] === 'atrof').length + ' graves' + (x.necro ? ' · ' + x.necro.revived + ' ressuscitados' : '') : x.necro ? x.necro.dead + ' em óbito' : '')}${kv('Testes físicos', (d.tests || []).slice(-3).map((t) => esc(t[1]) + ' ' + nf(t[2])).join(' · '))}${kv('Conquistas', (d.medals || []).length ? d.medals.length + (x.medalsTotal ? ' de ' + x.medalsTotal : '') : x.medals != null ? x.medals + ' de ' + x.medalsTotal : '')}
     ${kv('Técnicas usadas', Object.entries(d.tech || {}).map(([k, v]) => esc(k) + ' ' + v).join(' · '))}${kv('Fotos de progresso', Object.entries(d.photos || {}).map(([k, v]) => k + ' ' + v).join(' · ') || ((x.featuresX || {}).fotos ? x.featuresX.fotos + ' fotos' : ''))}${kv('Pontos fracos', (x.weakPoints || []).map(esc).join(', '))}${kv('Tema · lembrete', esc((set.theme || r.theme || '') + (set.reminder ? ' · lembrete ' + (set.reminderTime || '') : '')))}</div>
   ${health}
   </div><div class="note">Nunca chegam ao painel: fotos, observações e desculpas escritas pela pessoa.</div>`;
}

// ---------- TREINOS ----------
function treinos() {
  const [f0, t0] = range(Math.min(P(), 365)), SS = U.flatMap((r) => sessIn(r, f0, t0));
  const dur = SS.map((s) => s.dur).filter((v) => v > 0), done = sum(SS.map((s) => s.done)), plan = sum(SS.map((s) => s.plan)), rir = SS.map((s) => s.rir).filter((v) => v != null);
  const rest = SS.map((s) => s.rest).filter(Boolean), cfg = SS.map((s) => s.restCfg).filter(Boolean), skip = sum(SS.map((s) => s.skip || 0));
  const bk = [[0, 30, 'até 30'], [30, 45, '30 a 45'], [45, 60, '45 a 60'], [60, 75, '60 a 75'], [75, 999, 'mais de 75']].map(([a, b, l]) => [l, dur.filter((v) => v >= a && v < b).length]);
  const feel = [1, 2, 3, 4, 5].map((k) => [FEEL[k], SS.filter((s) => s.feel === k).length]);
  const agg = (f) => { const m = {}; U.forEach((r) => (f(r) || []).forEach(([k, v]) => { m[k] = (m[k] || 0) + v; })); return Object.entries(m).filter((e) => e[1]).sort((a, b) => b[1] - a[1]).slice(0, 8); };
  const tx = agg((r) => X(r).topEx), ts = agg((r) => DD(r).swapEx || X(r).topSwap), tk = agg((r) => DD(r).skipEx || X(r).topSkip), tech = agg((r) => Object.entries(DD(r).tech || {}));
  const pr = {}; U.forEach((r) => (DD(r).load || []).forEach((e) => { if (e.w.length >= 2) { const a = e.w[0][3], b = e.w[e.w.length - 1][3]; if (a > 0) (pr[e.ex] = pr[e.ex] || []).push((b - a) / a * 100); } }));
  const prl = Object.entries(pr).map(([k, l]) => [k, avg(l), l.length]).sort((a, b) => b[2] - a[2] || b[1] - a[1]).slice(0, 8);
  const mx = (L) => Math.max(1, ...L.map((x) => x[1])), mm = (s) => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  const med = dur.length ? dur.slice().sort((a, b) => a - b)[Math.floor(dur.length / 2)] : null;
  return `<div class="bento">
   ${kpi('Treinos no período', SS.length, 'treinos', '', U.filter((r) => sessIn(r, f0, t0).length).length + ' pessoas treinaram', weeklySeries((a, b) => sum(U.map((r) => sessIn(r, a, b).length)), 8))}
   ${kpi('Duração média', dur.length ? Math.round(avg(dur)) : '—', 'min', '', med ? 'metade treina até ' + med + ' min' : '', weeklySeries((a, b) => avg(U.flatMap((r) => sessIn(r, a, b).map((s) => s.dur).filter(Boolean))), 8))}
   ${kpi('Séries feitas × planejadas', plan ? pct(done, plan) : '—', '%', '', done + ' séries feitas', weeklySeries((a, b) => { const l = U.flatMap((r) => sessIn(r, a, b)), p = sum(l.map((s) => s.plan)); return p ? pct(sum(l.map((s) => s.done)), p) : 0; }, 8))}
   ${kpi('Esforço médio (RIR)', rir.length ? nf(avg(rir)) : '—', 'repetições sobrando', '', rir.length ? pct(rir.filter((v) => v <= 1).length, rir.length) + '% dos treinos perto da falha' : 'de quem responde o esforço', weeklySeries((a, b) => avg(U.flatMap((r) => sessIn(r, a, b).map((s) => s.rir).filter((v) => v != null))), 8))}
   <div class="tile s4"><h3>Duração dos treinos <small>minutos</small></h3>${bk.map(([l, v]) => fbar(l, v, mx(bk), v)).join('')}</div>
   <div class="tile s4"><h3>Sensação no fim <small>como a pessoa marcou</small></h3>${feel.map(([l, v]) => fbar(l, v, mx(feel), v)).join('')}</div>
   <div class="tile s4"><h3>Descanso e pulos</h3><div class="kvl"><span>Descanso real médio</span><b>${rest.length ? mm(avg(rest)) : '—'}</b></div><div class="kvl"><span>Descanso configurado médio</span><b>${cfg.length ? mm(avg(cfg)) : '—'}</b></div><div class="kvl"><span>Exercícios pulados</span><b>${skip}</b></div><div class="kvl"><span>Treinos com recorde</span><b>${pct(SS.filter((s) => s.recs).length, SS.length)}%</b></div>
    <div class="note">Descanso real bem maior que o configurado costuma indicar academia lotada ou celular na mão.</div></div>
   <div class="tile s4"><h3>Exercícios mais feitos <small>treinos</small></h3>${tx.map(([k, v]) => fbar(k, v, mx(tx), v)).join('') || '<div class="empty">Sem dados.</div>'}</div>
   <div class="tile s4"><h3>Progressão de carga <small>1RM estimado, início × fim</small></h3>${prl.map(([k, v, n]) => fbar(k + ' (' + n + ')', Math.abs(v), Math.max(1, ...prl.map((y) => Math.abs(y[1]))), (v > 0 ? '+' : '') + nf(v) + '%', v < 0)).join('') || '<div class="empty">Aparece na versão 0.56.</div>'}</div>
   <div class="tile s4"><h3>Trocados, pulados e técnicas</h3>${ts.slice(0, 3).map(([k, v]) => fbar('Trocou: ' + k, v, mx(ts), v)).join('')}${tk.slice(0, 3).map(([k, v]) => fbar('Pulou: ' + k, v, mx(tk), v, true)).join('')}${tech.slice(0, 3).map(([k, v]) => fbar('Técnica: ' + k, v, mx(tech), v)).join('')}${!ts.length && !tk.length && !tech.length ? '<div class="empty">Sem dados.</div>' : ''}</div>
  </div>`;
}

// ---------- SAÚDE ----------
function saude() {
  if (!canHealth()) return '<div class="tile s12"><div class="empty">Dados de saúde não aparecem no seu nível de acesso.</div></div>';
  const HR = U.filter((r) => H[r.uid]).map((r) => [r, H[r.uid]]), N = U.length;
  const pains = {}; HR.forEach(([, h]) => (h.pains || []).forEach(([k, v]) => { const reg = k.split(' · ')[0]; pains[reg] = (pains[reg] || 0) + v; }));
  const pl = Object.entries(pains).sort((a, b) => b[1] - a[1]), ck = HR.map(([, h]) => h.checkin || {}).filter((c) => c.n);
  const reh = {}; HR.forEach(([, h]) => Object.keys(h.rehab || {}).forEach((k) => { reh[k] = (reh[k] || 0) + 1; }));
  const wch = HR.map(([, h]) => { const w = h.weight || []; return w.length >= 2 ? w[w.length - 1][1] - w[0][1] : null; }).filter((v) => v != null);
  const pays = HR.map(([, h]) => h.pay).filter((p) => p && p.v), kinds = {}; pays.forEach((p) => { const k = KIND[p.kind] || 'Outro'; kinds[k] = (kinds[k] || 0) + 1; });
  const byGoal = {}; HR.forEach(([r, h]) => { const w = h.weight || []; if (w.length >= 2) { const k = (r.profile || {}).goal || 'Sem objetivo'; (byGoal[k] = byGoal[k] || []).push(w[w.length - 1][1] - w[0][1]); } });
  const bg = Object.entries(byGoal).map(([k, l]) => [k, avg(l), l.length]), mxg = Math.max(0.1, ...bg.map((x) => Math.abs(x[1])));
  return `${errs.filter((e) => e.startsWith('Saúde')).map((e) => `<div class="banner">${esc(e)}</div>`).join('')}<div class="bento">
   ${kpi('Compartilham saúde', HR.length, 'de ' + N, '', pct(HR.length, N) + '% dos usuários', [])}
   ${kpi('Peso (média)', wch.length ? (avg(wch) > 0 ? '+' : '') + nf(avg(wch)) : '—', 'kg', '', wch.length + ' pessoas com 2 ou mais registros', [])}
   ${kpi('Sono · energia', ck.length ? nf(avg(ck.map((c) => c.sono))) + ' · ' + nf(avg(ck.map((c) => c.energia))) : '—', '0 a 2', '', ck.length + ' pessoas fazem check-in', [])}
   ${kpi('Pagam para treinar', pays.length ? 'R$ ' + nf(avg(pays.map((p) => p.v)), 0) : '—', 'por mês', '', pays.filter((p) => p.cpt).length ? 'R$ ' + nf(avg(pays.filter((p) => p.cpt).map((p) => p.cpt)), 2) + ' por treino' : '', [])}
   <div class="tile s4"><h3>Dor por região <small>90 dias</small></h3>${pl.map(([k, v]) => fbar(k, v, Math.max(1, ...pl.map((y) => y[1])), v, true)).join('') || '<div class="empty">Nenhuma dor registrada.</div>'}</div>
   <div class="tile s4"><h3>Peso por objetivo <small>variação média</small></h3>${bg.map(([k, v, n]) => fbar(k + ' (' + n + ')', Math.abs(v), mxg, (v > 0 ? '+' : '') + nf(v) + ' kg')).join('') || '<div class="empty">Sem dados.</div>'}</div>
   <div class="tile s4"><h3>Fisioterapia e pagamento</h3>${Object.entries(reh).map(([k, v]) => fbar('Fortalecer ' + k, v, HR.length || 1, v)).join('')}${Object.entries(kinds).map(([k, v]) => fbar(k, v, pays.length, v)).join('')}${!Object.keys(reh).length && !pays.length ? '<div class="empty">Sem dados.</div>' : ''}</div>
  </div>`;
}

// ---------- FUNÇÕES ----------
function funcoes() {
  const N = U.length, fx = (r) => X(r).featuresX || {}, fe = (r) => r.features || {}, st = (r) => DD(r).settings || X(r).settings || {};
  const list = [['Recordes', (r) => fe(r).recordes], ['Check-in', (r) => fe(r).checkin], ['Técnicas avançadas', (r) => fe(r).tecnicas], ['Voz', (r) => fe(r).voz], ['Lembrete', (r) => fe(r).lembrete], ['Fotos de progresso', (r) => fx(r).fotos > 0 || fe(r).fotos], ['Pontos fracos', (r) => fe(r).fracos], ['Fortalecer região', (r) => fe(r).fortalecer], ['Extrato de desculpas', (r) => fx(r).extrato], ['Valor pago informado', (r) => fx(r).pagamentoInformado], ['Excluir série', (r) => fx(r).excluirSerie], ['Adicionar série', (r) => fx(r).adicionarSerie], ['Trocar exercício', (r) => fx(r).trocar], ['Pular exercício', (r) => fx(r).pular], ['Testes físicos', (r) => fx(r).testes > 0], ['Plano de esporte', (r) => fx(r).esporte], ['Fotos borradas', (r) => st(r).photoBlur], ['Fotos escondidas no Corpo', (r) => st(r).photoHide]]
    .map(([k, f]) => [k, U.filter(f).length]).sort((a, b) => b[1] - a[1]);
  const why = {}; U.forEach((r) => Object.entries(((X(r).excuses || {}).why) || {}).forEach(([k, v]) => { why[k] = (why[k] || 0) + v; })); const wl = Object.entries(why).filter((e) => e[1]).sort((a, b) => b[1] - a[1]);
  const th = {}; U.forEach((r) => { const t = st(r).theme || r.theme || 'dourado'; th[t] = (th[t] || 0) + 1; });
  const half = Math.ceil(list.length / 2);
  return `<div class="bento"><div class="tile s4"><h3>Funções usadas <small>% das contas</small></h3>${list.slice(0, half).map(([k, v]) => fbar(k, v, N, pct(v, N) + '%')).join('')}</div>
   <div class="tile s4"><h3>Mais funções <small>% das contas</small></h3>${list.slice(half).map(([k, v]) => fbar(k, v, N, pct(v, N) + '%')).join('')}</div>
   <div class="tile s4"><h3>Extrato de desculpas <small>todos os usuários</small></h3>${wl.map(([k, v]) => fbar(REASON[k] || k, v, wl[0][1], v)).join('') || '<div class="empty">Nenhuma desculpa ainda.</div>'}<h3 style="margin-top:18px">Temas</h3>${Object.entries(th).sort((a, b) => b[1] - a[1]).map(([k, v]) => fbar(k, v, N, pct(v, N) + '%')).join('')}</div></div>`;
}

// ---------- CRUZAMENTOS ----------
function cruz() {
  const grp = (key, val) => { const m = {}; U.forEach((r) => { const k = key(r), v = val(r); if (!k || v == null) return; (m[k] = m[k] || []).push(v); }); return Object.entries(m).map(([k, l]) => [k, avg(l), l.length]).sort((a, b) => b[1] - a[1]); };
  const bars = (L, fmt) => { const mx = Math.max(0.001, ...L.map((x) => Math.abs(x[1]))); return L.map(([k, v, n]) => fbar(k + ' (' + n + ')', Math.abs(v), mx, fmt(v))).join('') || '<div class="empty">Sem dados suficientes.</div>'; };
  const a30 = (r) => (r.lastWorkout && Date.now() - r.lastWorkout <= 30 * D ? 100 : 0);
  const box = (t, d, inner) => `<div class="tile s4"><h3>${t}</h3><div class="note" style="margin:-6px 0 10px">${d}</div>${inner}</div>`;
  const HR = canHealth() ? U.filter((r) => H[r.uid]).map((r) => [r, H[r.uid]]) : [];
  const g = HR.reduce((a, [, h]) => { const c = h.checkin || {}; a.gn += (c.good || [])[0] || 0; a.gr += (c.good || [])[1] || 0; a.bn += (c.bad || [])[0] || 0; a.br += (c.bad || [])[1] || 0; return a; }, { gn: 0, gr: 0, bn: 0, br: 0 });
  const rg = g.gn ? g.gr / g.gn : null, rb = g.bn ? g.br / g.bn : null, mxs = Math.max(rg || 0, rb || 0) || 1;
  const feat = [['Extrato', (r) => (X(r).featuresX || {}).extrato], ['Fotos', (r) => (X(r).featuresX || {}).fotos > 0], ['Lembrete', (r) => (r.features || {}).lembrete], ['Check-in', (r) => (r.features || {}).checkin], ['Excluir série', (r) => (X(r).featuresX || {}).excluirSerie]]
    .map(([k, f]) => { const y = U.filter(f), n = U.filter((r) => !f(r)); return [k, pct(y.filter((r) => a30(r)).length, y.length), y.length, pct(n.filter((r) => a30(r)).length, n.length)]; });
  const ageB = (a) => (!a ? '' : a < 25 ? 'até 24' : a < 35 ? '25 a 34' : a < 45 ? '35 a 44' : a < 60 ? '45 a 59' : '60+');
  return `<div class="bento">
   ${box('Plano × retenção', '% ativos nos últimos 30 dias, por plano', bars(grp((r) => r.plan, a30), (v) => Math.round(v) + '%'))}
   ${box('Horário × constância', 'Melhor sequência (semanas) pelo horário habitual', bars(grp((r) => ({ manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' })[X(r).hourBucket], (r) => X(r).streakBest), (v) => nf(v) + ' sem'))}
   ${box('Funções × retenção', 'Ativos em 30 dias: quem usa × quem não usa', feat.map(([k, y, n, no]) => fbar(k + ' (' + n + ')', y, 100, y + '% × ' + no + '%')).join(''))}
   ${box('Esforço × progressão', 'Progressão de carga em 4 semanas', bars(grp((r) => (X(r).effortLimit == null ? null : X(r).effortLimit >= 30 ? 'Treina no limite' : 'Mais tranquilo'), (r) => X(r).progression), (v) => (v > 0 ? '+' : '') + nf(v) + '%'))}
   ${box('Idade × frequência', 'Treinos por semana por faixa de idade', bars(grp((r) => ageB((r.profile || {}).age), (r) => r.perWeek), (v) => nf(v) + '/sem'))}
   ${box('Experiência × frequência', 'Treinos por semana pelo nível declarado', bars(grp((r) => (r.profile || {}).exp, (r) => r.perWeek), (v) => nf(v) + '/sem'))}
   ${canHealth() ? box('Sono × recordes', 'Recordes por treino pelo sono do check-in', rg || rb ? fbar('Dormiu bem', rg || 0, mxs, rg != null ? nf(rg, 2) + '/treino' : '—') + fbar('Dormiu mal', rb || 0, mxs, rb != null ? nf(rb, 2) + '/treino' : '—') : '<div class="empty">Sem check-ins suficientes.</div>') : ''}
   ${canHealth() ? box('Pagamento × frequência', 'Treinos por semana pelo tipo de pagamento', bars(grp((r) => H[r.uid] && H[r.uid].pay && KIND[H[r.uid].pay.kind], (r) => r.perWeek), (v) => nf(v) + '/sem')) : ''}
   ${box('Tema × retenção', '% ativos em 30 dias por tema (curiosidade)', bars(grp((r) => (DD(r).settings || X(r).settings || {}).theme || r.theme, a30), (v) => Math.round(v) + '%'))}
  </div><div class="note">Cruzamentos com poucos usuários variam muito: use como pista, não como conclusão. O número entre parênteses é quantas pessoas entram no grupo.</div>`;
}

// ---------- VERSÕES ----------
function versoes() {
  const N = U.length, cnt = (f) => { const m = {}; U.forEach((r) => { const k = f(r); if (k) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const dev = (r) => (/iPhone|iPad/.test(r.device || '') ? 'iPhone' : /Android/.test(r.device || '') ? 'Android' : 'Navegador');
  const sec = (t, L) => `<div class="tile s4"><h3>${t}</h3>${L.map(([k, v]) => fbar(k, v, N, v + ' · ' + pct(v, N) + '%')).join('') || '<div class="empty">Sem dados.</div>'}</div>`;
  return `<div class="bento">${sec('Aparelho', cnt(dev))}${sec('Versão do app', cnt((r) => r.app && 'v' + r.app))}${sec('Entrada', cnt((r) => (r.provider === 'google' ? 'Google' : r.provider === 'email' ? 'E-mail e senha' : '')))}
   <div class="tile s12"><h3>Versões publicadas</h3>${VERS.slice().reverse().map(([v, d, t]) => `<div class="kvl"><span>v${v} · ${esc(t)}</span><b>${d ? ddmm(d) + '/' + d.slice(0, 4) : 'ainda não publicada'}</b></div>`).join('')}</div></div>`;
}

// ---------- ACESSO (só o dono) ----------
let newEmail = '', newLevel = 'semnomes';
function acesso() {
  if (role !== 'admin') return '<div class="tile s12"><div class="empty">Só o dono gerencia o acesso.</div></div>';
  const list = viewers.slice().sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
  const log = viewers.filter((v) => v.lastSeen).sort((a, b) => b.lastSeen - a.lastSeen).slice(0, 6);
  const wa = (v) => 'https://wa.me/?text=' + encodeURIComponent(`Oi! Liberei para você o painel do Gravity. Abra ${URL_PAINEL} e entre com o Google usando o e-mail ${v.email}.`);
  const dt = (t) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  return `${errs.filter((e) => e.startsWith('Acesso') || e.startsWith('Histórico')).map((e) => `<div class="banner">${esc(e)}</div>`).join('')}<div class="bento">${histTile()}
   <div class="tile s12"><h3>Dar acesso a um sócio</h3><div class="add"><input class="inp" id="em" type="email" placeholder="e-mail do sócio" value="${esc(newEmail)}" autocomplete="off">
     <div class="chips">${Object.entries(LEVELS).map(([k, [l]]) => `<button class="${newLevel === k ? 'on' : ''}" data-lv="${k}">${l}</button>`).join('')}</div><button class="btn pri" id="addv" style="padding:12px 18px;font-size:14px">Dar acesso</button></div>
    <div class="note">Vale na hora, sem convite: a pessoa abre ${esc(URL_PAINEL)} e entra com o Google usando este e-mail. Para avisar, use “Mandar link no WhatsApp”.</div></div>
   <div class="tile s7"><h3>Quem vê o painel <small>${list.length + 1} ${list.length ? 'pessoas' : 'pessoa'}</small></h3><div class="pnote"><b>Envia avisos:</b> liga, por sócio, a tela Avisos para criar e enviar recados, desafios e ofertas, em qualquer nível. Avisos automáticos e botão surpresa continuam só com você. Tudo que o sócio enviar fica no Histórico, com o e-mail dele.</div>
    <div class="pr"><span class="av" style="background:${avC(OWNER)}">${ini(me.displayName || me.email)}</span><div><b>${esc(me.displayName || 'Você')}</b><small>${esc(me.email)} · dono · único que adiciona e remove</small></div><span class="tag t-own">Dono</span><span></span><span></span></div>
    ${list.map((v) => `<div class="pr"><span class="av" style="background:${avC(v.email)}">${ini(v.email)}</span><div><b>${esc(v.email)}</b><small>${v.lastSeen ? 'último acesso ' + dt(v.lastSeen) : 'ainda não entrou · <a href="' + wa(v) + '" target="_blank" rel="noopener" style="color:var(--g2)">Mandar link no WhatsApp</a>'}</small></div>
      <button class="avsw" data-avperm="${esc(v.email)}" title="Liberar a tela Avisos para este sócio"><span class="tg3 ${v.avisos ? 'on' : ''}"></span>Envia avisos</button><select data-chg="${esc(v.email)}" aria-label="Nível">${Object.entries(LEVELS).map(([k, [l]]) => `<option value="${k}" ${v.level === k ? 'selected' : ''}>${l}</option>`).join('')}</select><span class="tag t-${esc(v.level)}">${(LEVELS[v.level] || ['?'])[0]}</span><button class="x" data-del="${esc(v.email)}" title="Tirar o acesso">✕</button></div>`).join('') || '<div class="empty">Nenhum sócio com acesso ainda.</div>'}</div>
   <div style="display:flex;flex-direction:column;gap:16px;grid-column:span 5" class="s5"><div class="tile"><h3>O que cada nível vê</h3>${Object.entries(LEVELS).map(([k, [l, t]]) => `<div class="kvl" style="justify-content:flex-start;gap:12px"><span class="tag t-${k}" style="flex:none">${l}</span><span style="color:var(--t2)">${t}</span></div>`).join('')}</div>
    <div class="tile"><h3>Últimos acessos</h3>${log.map((v) => `<div class="kvl"><b style="text-align:left;font-weight:500">${esc(v.email)}</b><span>${dt(v.lastSeen)} · ${esc(v.lastTab || '')}</span></div>`).join('') || '<div class="empty">Ninguém entrou ainda.</div>'}</div></div></div>`;
}
function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 2800); }
async function addViewer() {
  const em = ($('#em').value || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return toast('Digite um e-mail válido');
  if (em === OWNER) return toast('Esse já é o seu e-mail');
  const doc = { level: newLevel, addedAt: Date.now(), addedBy: me.email };
  if (!DEMO) { try { await db.collection('painelAcesso').doc(em).set(doc); } catch (e) { return toast('Não deu: ' + (e.code || e.message)); } }
  viewers = viewers.filter((v) => v.email !== em).concat([Object.assign({ email: em }, doc)]); newEmail = ''; plog('acesso', 'key', 'deu acesso ' + LEVELS[newLevel][0] + ' para ' + em); render(); toast('✓ ' + em + ' já pode entrar no painel');
}
async function chgViewer(em, lv) { if (!DEMO) { try { await db.collection('painelAcesso').doc(em).update({ level: lv }); } catch (e) { return toast('Não deu: ' + (e.code || e.message)); } } let old = ''; viewers.forEach((v) => { if (v.email === em) { old = v.level; v.level = lv; } }); plog('acesso', 'swap', 'mudou ' + em + ' de ' + (LEVELS[old] || ['?'])[0] + ' para ' + LEVELS[lv][0]); render(); toast('Nível de ' + em + ': ' + LEVELS[lv][0]); }
async function avPerm(em) {
  const v = viewers.find((x) => x.email === em); if (!v) return; const on = !v.avisos;
  if (on && !confirm(em + ' vai poder criar e enviar avisos para os usuários do app. Liberar?')) return;
  if (!DEMO) { try { await db.collection('painelAcesso').doc(em).update({ avisos: on }); } catch (e) { return toast('Não deu: ' + (e.code === 'permission-denied' ? 'falta aplicar a regra v6 do Firestore.' : e.code || e.message)); } }
  v.avisos = on; plog('acesso', 'key', (on ? 'liberou' : 'tirou') + ' o envio de avisos de ' + em); render(); toast(on ? em + ' agora envia avisos' : 'Envio de avisos de ' + em + ' desligado');
}
async function delViewer(em) { if (!confirm('Tirar o acesso de ' + em + '? Vale na hora.')) return; if (!DEMO) { try { await db.collection('painelAcesso').doc(em).delete(); } catch (e) { return toast('Não deu: ' + (e.code || e.message)); } } viewers = viewers.filter((v) => v.email !== em); plog('acesso', 'key', 'tirou o acesso de ' + em); render(); toast('Acesso de ' + em + ' removido'); }

// ---------- planilha ----------
function csv() {
  const rows = [['nome', 'email', 'situacao', 'plano', 'treinos', 'treinos_30d', 'sequencia_semanas', 'recordes', 'ultimo_treino', 'versao']].concat(U.map((r) => [r.name, r.email || '', ST[r.st], r.plan || '', r.workouts || 0, r.w30 || 0, X(r).streak || 0, X(r).records || 0, r.lastWorkout ? iso(r.lastWorkout) : '', r.app || '']));
  const blob = new Blob(['﻿' + rows.map((l) => l.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(';')).join('\n')], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'gravity-usuarios-' + TODAY + '.csv'; a.click();
  plog('export', 'down', 'exportou a planilha de usuários (' + U.length + ' linhas)');
}

// ---------- tela ----------
const TITLES = { servicos: 'Planos e módulos', perfis: 'Perfis e permissões', academias: 'Academias e mural', visao: 'Visão geral', usuarios: 'Usuários', treinos: 'Treinos', saude: 'Saúde', funcoes: 'Funções', cruz: 'Cruzamentos', versoes: 'Versões e aparelhos', acesso: 'Acesso ao painel', avisos: 'Avisos' };
function go(t) {
  if (t.startsWith('st:')) { fl = t.slice(3); page = 'usuarios'; openU = null; }
  else if (t.startsWith('plan:')) { fl = t; page = 'usuarios'; openU = null; }
  else if (t.startsWith('u:')) { openU = t.slice(2); loadEx = 0; }
  else if (t.startsWith('page:')) { page = t.slice(5); openU = null; }
  render(); window.scrollTo(0, 0);
}
function render() {
  const nav = NAVS.filter(([k]) => (k !== 'acesso' || role === 'admin') && (k !== 'academias' || role === 'admin') && (k !== 'avisos' || canAv()) && (k !== 'saude' || canHealth()));
  const allowed = new Set(nav.map(([k]) => k));
  const r = openU && U.find((u) => u.uid === openU);
  const PAGES = { visao, usuarios, treinos, saude, funcoes, cruz, versoes, acesso, avisos, academias, servicos: erpServicos, perfis: erpPerfis, ...(typeof ERP_PAGES !== 'undefined' ? ERP_PAGES : {}) };
  const body = r ? ficha(r) : PAGES[page] ? PAGES[page]() : erpStub(page);
  const nToday = U.filter((u) => u.days && u.days.has(TODAY)).length, showPeriod = !r && ['visao', 'treinos'].includes(page);
  const search = page === 'usuarios' && !r ? `<label class="search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg><input id="q" placeholder="Buscar nome, e-mail ou plano" value="${esc(q)}"><kbd>/</kbd></label>` : '<span style="margin-left:auto"></span>';
  const ctrls = `${showPeriod ? `<div class="seg">${[[7, '7 dias'], [30, '30 dias'], [90, '90 dias'], [0, 'Tudo']].map(([n, l]) => `<button class="${period === n ? 'on' : ''}" data-per="${n}">${l}</button>`).join('')}</div>` : ''}
    <div class="tema-pick"><button class="tema-btn" data-temabtn aria-haspopup="listbox" aria-expanded="false" aria-label="Aparência: ${(THEMES.find(([k]) => k === theme) || THEMES[0])[1]}"><i class="tema-sw" style="background:linear-gradient(135deg,${(THEMES.find(([k]) => k === theme) || THEMES[0])[2]} 50%,${(THEMES.find(([k]) => k === theme) || THEMES[0])[3]} 50%)"></i>${(THEMES.find(([k]) => k === theme) || THEMES[0])[1]}${svgI('chev')}</button><div class="tema-menu" role="listbox" aria-label="Aparência" hidden>${THEMES.map(([k, l, a, b]) => `<button role="option" aria-selected="${theme === k}" class="${theme === k ? 'on' : ''}" data-tema="${k}"><i class="tema-sw" style="background:linear-gradient(135deg,${a} 50%,${b} 50%)"></i>${l}<b>${theme === k ? '✓' : ''}</b></button>`).join('')}</div></div>
    ${typeof erpTopExtras === 'function' ? erpTopExtras() : ''}${updBtn()}<div class="live"><i></i>${nToday} ${nToday === 1 ? 'treinou' : 'treinaram'} hoje</div><div class="me" title="${esc(me.email)}">${ini(me.displayName || me.email)}</div>`;
  const crumb = `Painel do dono${role !== 'admin' ? ' · seu nível: ' + (LEVELS[role] || ['?'])[0] : ''}${DEMO ? ' · dados de exemplo' : ''}`;
  const first = String(me.displayName || '').split(' ')[0];
  const head = theme !== 'gravity' && page === 'visao' && !r
    ? `<div class="hbanner" style="--hero:url(${heroUrl(false)});--hero-m:url(${heroUrl(true)})"><div class="top">${search}${ctrls}</div><div class="bn-img"></div><div class="bn-tx"><div class="eb">SINAPSE · ${role === 'admin' ? 'PAINEL DO DONO' : 'PAINEL DOS SÓCIOS'}</div><h1>Olá${first ? ', ' + esc(first) : ''}!</h1><p>Visão geral dos usuários, treinos, saúde e acessos do Gravity.${DEMO ? ' Dados de exemplo.' : ''}</p></div></div>`
    : `<div class="top"><div><div class="crumb">${crumb}</div><h1>${r ? 'Ficha' : page === 'avisos' && draft ? (draft.id ? 'Rascunho' : 'Novo aviso') : TITLES[page] || erpTitle(page)}</h1></div>${search}${ctrls}</div>`;
  $('#root').innerHTML = `<div class="app"><button class="erp-menu-btn" data-erpmenu aria-label="Menu">${svgI('menu')}</button><nav class="side"><div class="brand sn-brand"><span class="sn-lockup"><span class="sn-sym"><img src="painel-assets/sinapse/sinapse-simbolo.svg" alt=""></span><img class="sn-pal" src="painel-assets/sinapse/sinapse-palavra.svg" alt="Grupo Sinapse"></span><small>${erpCtx() ? esc(erpCtx().nome).toUpperCase() : 'GESTÃO · TODAS AS ACADEMIAS'}</small></div>${erpCtxPicker()}${erpNav(allowed)}<span class="sp"></span><a data-out>${svgI('sair')}<span>Sair</span></a></nav>
   <main>${head}${body}</main></div>`;
  bindCharts();
  if (page === 'avisos') bindAvisos();
  if (page === 'academias') bindGyms();
  bindExtras(); markSeen(); bindErp(); if (typeof erpTemaRefine === 'function') erpTemaRefine(); if (typeof erpDuoRefine === 'function') erpDuoRefine();
  document.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { document.body.classList.remove('erp-menu-open'); page = b.dataset.p; openU = null; if (fl.startsWith('plan:')) fl = 'todos'; logTab(); render(); window.scrollTo(0, 0); }));
  document.querySelectorAll('[data-per]').forEach((b) => (b.onclick = () => { period = Number(b.dataset.per); render(); }));
  document.querySelectorAll('[data-tema]').forEach((b) => (b.onclick = () => { const y = (document.scrollingElement || document.documentElement).scrollTop; setTheme(b.dataset.tema); render(); (document.scrollingElement || document.documentElement).scrollTop = y; const tb = document.querySelector('[data-temabtn]'); if (tb) tb.focus(); }));
  { const tb = document.querySelector('[data-temabtn]'), tm = document.querySelector('.tema-menu');
    if (tb && tm) { const close = () => { tm.hidden = true; tb.setAttribute('aria-expanded', 'false'); };
      tb.onclick = (e) => { e.stopPropagation(); tm.hidden = !tm.hidden; tb.setAttribute('aria-expanded', String(!tm.hidden)); if (!tm.hidden) (tm.querySelector('.on') || tm.querySelector('button')).focus(); };
      tm.onkeydown = (e) => { if (e.key === 'Escape') { close(); tb.focus(); } const bs = [...tm.querySelectorAll('button')], i = bs.indexOf(document.activeElement); if (e.key === 'ArrowDown') { e.preventDefault(); bs[(i + 1) % bs.length].focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); bs[(i + bs.length - 1) % bs.length].focus(); } };
      document.addEventListener('click', (e) => { if (!e.target.closest('.tema-pick')) close(); }); } }
  document.querySelectorAll('[data-fl]').forEach((b) => (b.onclick = () => { fl = b.dataset.fl; render(); }));
  document.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => go(b.dataset.go)));
  document.querySelectorAll('[data-u]').forEach((b) => (b.onclick = () => go('u:' + b.dataset.u)));
  document.querySelectorAll('[data-ex]').forEach((b) => (b.onclick = () => { loadEx = Number(b.dataset.ex); render(); }));
  document.querySelectorAll('[data-lv]').forEach((b) => (b.onclick = () => { newEmail = ($('#em') || {}).value || ''; newLevel = b.dataset.lv; render(); }));
  document.querySelectorAll('[data-chg]').forEach((s) => (s.onchange = () => chgViewer(s.dataset.chg, s.value)));
  document.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => delViewer(b.dataset.del)));
  document.querySelectorAll('[data-avperm]').forEach((b) => (b.onclick = () => avPerm(b.dataset.avperm)));
  const bk = $('[data-back]'); if (bk) bk.onclick = () => { openU = null; render(); };
  const ad = $('#addv'); if (ad) ad.onclick = addViewer; const em = $('#em'); if (em) em.onkeydown = (e) => { if (e.key === 'Enter') addViewer(); };
  const cs = $('[data-csv]'); if (cs) cs.onclick = csv;
  const so = $('#sort'); if (so) so.onchange = () => { sortK = so.value; render(); };
  const qi = $('#q'); if (qi) qi.oninput = () => { q = qi.value.toLowerCase(); render(); const n = $('#q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
  const out = $('[data-out]'); if (out) out.onclick = () => (DEMO ? location.reload() : auth.signOut().then(() => location.reload()));
}
document.addEventListener('keydown', (e) => { if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) && role) { e.preventDefault(); page = 'usuarios'; openU = null; render(); const qi = $('#q'); if (qi) qi.focus(); } });
let lastLog = 0;
function logTab() { if (DEMO || role === 'admin' || !me || Date.now() - lastLog < 60000) return; lastLog = Date.now(); db.collection('painelAcesso').doc(me.email.toLowerCase()).update({ lastSeen: Date.now(), lastTab: TITLES[page] }).catch(() => {}); }

// ---------- dados de exemplo (?demo) ----------
function demoData() {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const names = ['Ana Souza', 'Bruno Lima', 'Carla Mendes', 'Diego Rocha', 'Elisa Prado', 'Felipe Nunes', 'Gabi Torres', 'Henrique Alves', 'Igor Martins', 'Júlia Castro', 'Kaio Ribeiro', 'Laura Dias', 'Marcos Pires', 'Nina Lopes', 'Otávio Reis', 'Paula Gomes', 'Rafael Costa', 'Sofia Melo'];
  const plans = ['ABCDE · Hipertrofia', 'ABC · Força', 'Longevidade 60+', 'AB · Emagrecimento'], exs = ['Supino reto com barra', 'Agachamento livre', 'Puxada frontal', 'Leg press 45°', 'Rosca direta', 'Desenvolvimento com halteres'];
  U = names.map((n, i) => {
    const created = Date.now() - (5 + Math.floor(rnd() * 110)) * D, pace = [0.75, 0.6, 0.45, 0.3, 0.12][i % 5], quit = i % 7 === 6 ? 12 + Math.floor(rnd() * 20) : i % 5 === 4 ? 9 : 0, hr = [6, 7, 12, 18, 19, 20][i % 6];
    const S = []; for (let t = created; t < Date.now() - quit * D; t += D) if (rnd() < pace) { const plan = 16 + Math.floor(rnd() * 6); S.push([iso(t), hr * 60 + Math.floor(rnd() * 50), 38 + Math.floor(rnd() * 35), 'ABCDE'[S.length % 5], plan - (rnd() < 0.3 ? 2 : 0), plan, 4000 + Math.floor(rnd() * 9000), 2 + Math.floor(rnd() * 3), Math.round(rnd() * 30) / 10, 75 + Math.floor(rnd() * 60), 90, rnd() < 0.25 ? 1 + Math.floor(rnd() * 2) : 0, rnd() < 0.1 ? 1 : 0]); }
    const last = S.length ? dayMs(S[S.length - 1][0]) - 12 * 3600e3 + S[S.length - 1][1] * 60e3 : null;
    const wk = []; for (let w = 11; w >= 0; w--) { const a = iso(Date.now() - (w * 7 + 6) * D), b = iso(Date.now() - w * 7 * D); wk.push(S.filter((s) => s[0] >= a && s[0] <= b).length); }
    const load = exs.slice(0, 3 + (i % 3)).map((e, k) => { const base = [40, 60, 45, 120, 12, 14][k] * (0.7 + rnd() * 0.6); return { ex: e, w: Array.from({ length: 12 }, (_, w) => { const kg = Math.round((base * (1 + w * (0.008 + rnd() * 0.012))) * 2) / 2; return [iso(Date.now() - (11 - w) * 7 * D), kg, 8, Math.round(kg * 1.27)]; }) }; });
    const recs = S.filter((s) => s[11]).map((s) => [s[0], exs[Math.floor(rnd() * 6)], 40 + Math.floor(rnd() * 60), 38 + Math.floor(rnd() * 55)]);
    const mus = {}; Object.keys(REG).forEach((k) => { mus[k] = Array.from({ length: 8 }, () => Math.round(rnd() * (k === 'antebracos' ? 6 : 20))); });
    const theme = ['dourado', 'sangue', 'azul', 'planta'][i % 4];
    const r = { uid: 'u' + String(i).padStart(2, '0'), name: n, email: n.toLowerCase().split(' ')[0] + '@gmail.com', createdAt: created, lastWorkout: last, app: i % 4 ? '0.56.0' : '0.55.1', device: i % 3 ? 'Android 14' : 'iPhone 15', provider: i % 3 ? 'google' : 'email',
      workouts: S.length, w30: S.filter((s) => s[0] >= iso(Date.now() - 30 * D)).length, perWeek: Math.round(S.length / Math.max(1, (Date.now() - created) / (7 * D)) * 10) / 10, plan: plans[i % 4], theme,
      profile: { age: 22 + ((i * 7) % 45), sex: i % 2 ? 'm' : 'f', goal: ['Ganhar massa muscular', 'Emagrecer', 'Saúde e longevidade', 'Ganhar força'][i % 4], exp: ['Iniciante', 'Intermediário', 'Avançado'][i % 3] },
      features: { recordes: true, checkin: i % 2 === 0, tecnicas: i % 3 === 0, lembrete: i % 4 === 0, fotos: i % 3 === 1, fracos: i % 5 === 0, fortalecer: i % 6 === 0 ? 1 : 0 },
      x: { weeks: wk, streak: Math.max(0, wk.slice().reverse().findIndex((v) => !v)), streakBest: 3 + (i % 6), records: recs.length, avgMin: Math.round(avg(S.map((s) => s[2])) || 0), hourBucket: hr < 12 ? 'manha' : hr < 18 ? 'tarde' : 'noite', topEx: exs.map((e) => [e, Math.floor(rnd() * 30)]), topSwap: [['Leg press 45°', 1 + (i % 3)]], topSkip: [['Panturrilha em pé', i % 4]], effortLimit: (i * 13) % 50, progression: Math.round((rnd() * 14 - 2) * 10) / 10, strength: ['Iniciante', 'Intermediário', 'Avançado'][i % 3], lifts: [{ nome: 'Supino', e1rm: 60 + i * 3 }, { nome: 'Agachamento', e1rm: 80 + i * 4 }], medals: 4 + (i % 8), medalsTotal: 20,
        featuresX: { extrato: i % 2 === 1, fotos: i % 3 === 1 ? 6 : 0, excluirSerie: i % 3 === 2, adicionarSerie: i % 2 === 0, trocar: i % 2 === 0, pular: i % 4 === 1, testes: i % 5 === 1 ? 2 : 0, pagamentoInformado: i % 3 === 0 }, excuses: { why: { trabalho: i % 4, cansaco: i % 3, chuva: i % 2 }, presence: 60 + (i * 7) % 40 }, necro: { dead: i % 5, grave: i % 3, revived: i % 2 } },
      d: { v: 3, sessions: S.slice(-150), days: S.map((s) => s[0]), load, muscles: mus, records: recs.slice(-40), plan: { name: plans[i % 4], workouts: ['A', 'B', 'C'].map((l, k) => ({ l, n: ['Peito e tríceps', 'Costas e bíceps', 'Pernas'][k], days: [1 + k, 4 + k], items: exs.slice(k * 2, k * 2 + 3).map((e) => [e, 4, '8-12', 20 + k * 10, 90, '', '']) })) }, swapEx: [['Leg press 45°', 2]], skipEx: [['Panturrilha em pé', 1]], tech: i % 3 === 0 ? { 'drop-set': 4 } : {}, tests: [], medals: ['primeiro', 't10'], necro: [['antebracos', 24, 'morto'], ['lombar', 15, 'atrof']], excuse: [[iso(Date.now() - 5 * D), 'trabalho']], photos: i % 3 === 1 ? { Frente: 4, Lado: 2 } : {}, settings: { theme, necro: true } } };
    if (i % 2 === 0) H[r.uid] = { weight: Array.from({ length: 8 }, (_, k) => [iso(created + k * 10 * D), Math.round((78 - i * 0.6 - k * (i % 4 === 0 ? 0.4 : -0.1)) * 10) / 10]), goal: 72, meas: { cintura: [86, 83] }, pains: i % 4 === 0 ? [['Joelho · Agachamento livre', 2]] : [], painTotal: i % 4 === 0 ? 2 : 0, rehab: i % 6 === 0 ? { joelho: { phase: 2, first: 6, last: 3 } } : {}, checkin: { n: 10, sono: 1.4, energia: 1.2, dor: 0.3, badDays: 1, good: [6, 3], bad: [2, 0] }, pay: i % 3 === 0 ? { v: 129.9, kind: 'mensal', cpt: 9.9 } : null,
      h: { body: [{ d: iso(created), peso: 78, cintura: 86 }, { d: iso(Date.now() - 20 * D), peso: 76.1, cintura: 84 }, { d: iso(Date.now() - 5 * D), peso: 75.4, cintura: 83 }], checkins: [[iso(Date.now() - 2 * D), 2, 1, 0, 0]], pains: i % 4 === 0 ? [[iso(Date.now() - 12 * D), 'Joelho', 'Agachamento livre', 1]] : [], rehab: {} } };
    return r;
  });
  viewers = [{ email: 'dev.sazonal@gmail.com', level: 'tudo', addedAt: Date.now() - 3 * D, lastSeen: Date.now() - 2 * 3600e3, lastTab: 'Visão geral' }, { email: 'nutri1@gmail.com', level: 'semsaude', addedAt: Date.now() - 2 * D, lastSeen: Date.now() - 20 * 3600e3, lastTab: 'Treinos' }, { email: 'nutri2@gmail.com', level: 'semnomes', addedAt: Date.now() - 600e3 }];
  AV = [{ id: 'd1', t: '12 treinos até o Natal', tag: 'Desafio de dezembro', d: 'Complete 12 treinos até 25/12 e ganhe a medalha Titã de Ferro.', btn: 'Participar', act: { k: 'tela', v: 'power' }, janela: true, notif: true, all: false, n: 14, whoTxt: 'Filtro: ativos 30d', status: 'enviado', start: Date.now() - 2 * 3600e3, sentAt: Date.now() - 2 * 3600e3, end: Date.now() + 21 * D },
    { id: 'd2', t: 'Novidade: backup conferido', tag: 'Recado do Gravity', d: 'Agora o backup mostra o horário e confere tudo.', btn: 'Ver agora', act: { k: 'tela', v: 'news' }, janela: true, notif: false, all: true, n: 24, whoTxt: 'Todos', status: 'enviado', start: Date.now() - 3 * D, sentAt: Date.now() - 3 * D, end: Date.now() - D },
    { id: 'd4', t: 'Você achou a marca escondida!', tag: 'Ativação de marca', d: '15% OFF na loja da marca parceira até domingo.', btn: 'Pegar cupom', act: { k: 'link', v: 'https://exemplo.com' }, janela: false, notif: false, bolha: { dur: 12, side: 'sort', when: 'abrir', chance: 5 }, all: true, n: 24, whoTxt: 'Todos', status: 'enviado', start: Date.now() - 26 * 3600e3, sentAt: Date.now() - 26 * 3600e3, end: Date.now() + 5 * D },
    { id: 'd3', t: 'Volta, que a barra sente sua falta', tag: 'Lembrete', d: '', btn: '', janela: true, notif: true, status: 'rascunho', createdAt: Date.now() - 5 * 3600e3, end: Date.now() + 7 * D }];
  avEv = { d4: { seen: 9, tap: 4, close: 1, notif: 0, pegou: 5, perdeu: 4 }, d1: { seen: 11, tap: 6, close: 4, notif: 3 }, d2: { seen: 19, tap: 5, close: 13, notif: 0 } };
  U.forEach((r, i) => { r.of = i % 3 === 0; });
  LOG = [{ t: Date.now() - 50 * 60e3, by: OWNER, kind: 'aviso', icon: 'send', txt: 'enviou o aviso “12 treinos até o Natal” para 14 pessoas' }, { t: Date.now() - 80 * 60e3, by: 'dev.sazonal@gmail.com', kind: 'entrada', icon: 'in', txt: 'entrou no painel' }, { t: Date.now() - 2.2 * 3600e3, by: 'dev.sazonal@gmail.com', kind: 'export', icon: 'down', txt: 'exportou a planilha de usuários (18 linhas)' }, { t: Date.now() - 3 * 3600e3, by: OWNER, kind: 'acesso', icon: 'key', txt: 'deu acesso Sem saúde para nutri1@gmail.com' }, { t: Date.now() - 20 * 3600e3, by: OWNER, kind: 'aviso', icon: 'stop', txt: 'encerrou o aviso “Novidade: backup conferido”' }, { t: Date.now() - 30 * 3600e3, by: OWNER, kind: 'acesso', icon: 'swap', txt: 'mudou dev.sazonal@gmail.com de Sem nomes para Tudo' }];
  RULES = [{ id: 'r1', on: true, cond: 'parado', n: 14, tpl: 'd3', rep: 'd30', count: 4, sent: {} }, { id: 'r2', on: false, cond: 'versao', n: 0, tpl: 'd2', rep: 'versao', count: 7, sent: {} }];
  prep();
}

// ---------- AVISOS (item 41, aprovado em 04/12) ----------
// O dono cria um aviso (arte 4:5 da janela + arte 2:1 da notificação, opcional), escolhe para quem vai e envia.
// Grava avisos/{id} (conteúdo), avisos/{id}/img/{janela|notif} (imagens em data URL, até ~700 KB cada) e, quando não é
// para todos, avisos/{id}/to/{uid}. O app grava avisos/{id}/ev/{uid} (viu, tocou, fechou). Regra em docs/COWORK-REGRA-PAINEL.md.
let AV = [], avEv = {}, draft = null, imJ = null, avBusy = false;
const AV_GO = [['', 'Só fechar (sem ação)'], ['power', 'Nível de poder'], ['explore', 'Progresso › Explorar'], ['body', 'Corpo e fotos'], ['month', 'Resumo do mês'], ['muscles', 'Músculos da semana'], ['sports', 'Planos de esporte'], ['libNew', 'Exercícios novos'], ['news', 'Todas as novidades'], ['theme', 'Escolher o tema']];
const LIM = { t: 40, tag: 24, d: 120, btn: 18 };
const avDt = (t) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ' ·');
const toLocalInput = (t) => { const d = new Date(t - new Date(t).getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };
const devOf = (r) => (/iPhone|iPad/.test(r.device || '') ? 'ios' : /Android/.test(r.device || '') ? 'and' : 'web');
function newDraft() { return { id: null, t: '', tag: '', d: '', btn: '', actK: 'tela', actV: '', link: '', janela: true, notif: true, oferta: false, who: 'todos', f: { a30: false, sum: false, and: true, ios: true, plan: '', ver: '' }, pick: [], start: '', end: toLocalInput(Date.now() + 14 * D), imgJ: '', imgN: '', auto: '', cropY: 0, wJ: '', wN: '', bolha: false, bF: { dur: 12, side: 'sort', when: 'abrir', chance: 5 }, imgB: '' }; }

async function loadAvisos() {
  try {
    const snap = await db.collection('avisos').get();
    AV = snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
    await Promise.all(AV.filter((a) => a.status === 'enviado').map(async (a) => {
      try { const ev = await db.collection('avisos').doc(a.id).collection('ev').get(); const c = { seen: 0, tap: 0, close: 0, notif: 0, pegou: 0, perdeu: 0 }; ev.docs.forEach((x) => { const v = x.data(); if (v.seen) c.seen++; if (v.tap) c.tap++; if (v.close && v.via !== 'perdeu') c.close++; if (v.notifTap) c.notif++; if (v.via === 'pegou') c.pegou++; if (v.via === 'perdeu') c.perdeu++; }); avEv[a.id] = c; } catch (e) { avEv[a.id] = null; }
    }));
  } catch (e) { AV = []; errs.push('Avisos: falta aplicar a regra nova do Firestore (coleção avisos, docs/COWORK-REGRA-PAINEL.md).'); }
}
function avRecips() {
  const f = draft.f, now = Date.now();
  let L;
  if (draft.who === 'todos') L = U.slice();
  else if (draft.who === 'pessoas') L = U.filter((r) => draft.pick.includes(r.uid));
  else L = U.filter((r) => (!f.a30 || (r.lastWorkout && now - r.lastWorkout <= 30 * D)) && (!f.sum || !r.lastWorkout || now - r.lastWorkout > 14 * D)
    && ((f.and && devOf(r) === 'and') || (f.ios && devOf(r) !== 'and')) && (!f.plan || r.plan === f.plan) && (!f.ver || r.app === f.ver));
  if (draft.oferta) L = L.filter((r) => r.of === true);
  return L;
}
const cnt = (L) => ({ n: L.length, and: L.filter((r) => devOf(r) === 'and').length, ios: L.filter((r) => devOf(r) !== 'and').length });

// ---------- imagens ----------
function readImg(file) { return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('img')); im.src = fr.result; }; fr.onerror = rej; fr.readAsDataURL(file); }); }
function enc(c) { for (const q of [0.86, 0.78, 0.68, 0.58, 0.48]) { const u = c.toDataURL('image/webp', q); if (!u.startsWith('data:image/webp')) break; if (u.length < 700000) return u; } for (const q of [0.82, 0.7, 0.6, 0.5]) { const u = c.toDataURL('image/jpeg', q); if (u.length < 700000) return u; } return c.toDataURL('image/jpeg', 0.4); }
function cover(im, W, H, y) { const c = document.createElement('canvas'); c.width = W; c.height = H; const s = Math.max(W / im.width, H / im.height), sw = W / s, sh = H / s; c.getContext('2d').drawImage(im, (im.width - sw) / 2, (im.height - sh) * (y == null ? 0.5 : y), sw, sh, 0, 0, W, H); return enc(c); }
function ratioWarn(im, want, label) {
  const r = im.width / im.height, out = [];
  if (Math.abs(r - want) / want > 0.04) out.push(`A arte enviada é ${im.width} × ${im.height}; a ${label} usa ${want === 0.8 ? '4:5' : '2:1'} e foi cortada${want === 2 && r < 1 ? ' no meio (arte vertical)' : ''}.`);
  if (im.width < (want === 0.8 ? 900 : 1200)) out.push('A arte é pequena e pode ficar borrada.');
  return out.join(' ');
}
async function autoCrop() { if (!draft.imgJ) { draft.auto = ''; return; } if (!imJ) imJ = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = draft.imgJ; }); draft.auto = cover(imJ, 1080, 540, draft.cropY); }
// Editor de imagem (08/12, pedido do dono): ao escolher a imagem, abre uma janela para mover com o mouse (ou o dedo),
// dar zoom (roda do mouse, botões ou barra) e escolher a cor do fundo; o resultado sai no tamanho certo de cada uso.
const ART = { J: { w: 1080, h: 1350, sw: 320, sh: 400, t: 'Janela no app · 4:5' }, N: { w: 1440, h: 720, sw: 480, sh: 240, t: 'Notificação do celular · 2:1' }, B: { w: 512, h: 512, sw: 320, sh: 320, t: 'Bolinha do botão surpresa', round: true } };
const ORIG = {};
function cornerColor(im) { const t = document.createElement('canvas'); t.width = im.width; t.height = im.height; const g = t.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(2, 2, 1, 1).data; const h = (v) => v.toString(16).padStart(2, '0'); return d[3] > 10 ? '#' + h(d[0]) + h(d[1]) + h(d[2]) : '#111111'; }
function drawArt(g, im, W, H, st, f) { g.fillStyle = st.bg; g.fillRect(0, 0, W, H); const base = Math.max(st.sw / im.width, st.sh / im.height), sc = base * st.z * f, w = im.width * sc, h = im.height * sc; g.drawImage(im, W / 2 - w / 2 + st.x * f, H / 2 - h / 2 + st.y * f, w, h); }
function cropper(k, im, prev) {
  const A = ART[k], base = Math.max(A.sw / im.width, A.sh / im.height), fit = Math.min(A.sw / im.width, A.sh / im.height);
  const st = Object.assign({ z: k === 'B' ? (fit * 0.76) / base : 1, x: 0, y: 0, bg: k === 'B' ? cornerColor(im) : '#111111', sw: A.sw, sh: A.sh }, prev || {});
  closeOv(); const o = document.createElement('div'); o.className = 'ov'; o.id = 'ov';
  o.innerHTML = `<div class="modal crop-m"><div class="mh"><h3>Ajustar imagem</h3><button class="xb" data-cx>${li('x')}</button></div><div class="sub">${A.t} · arraste para mover, use a roda do mouse ou os botões para o zoom.</div>
   <div class="cstage${A.round ? ' round' : ''}" style="width:${A.sw}px;height:${A.sh}px"><canvas width="${A.sw * 2}" height="${A.sh * 2}" style="width:${A.sw}px;height:${A.sh}px"></canvas>${A.round ? '<i class="cmask"></i>' : ''}</div>
   <div class="cctl"><button class="btn" data-cz="-">−</button><input type="range" min="0.2" max="4" step="0.01" value="${st.z}" id="cz"><button class="btn" data-cz="+">+</button></div>
   <div class="cctl"><button class="btn" data-cf="fill">Preencher</button><button class="btn" data-cf="fit">Mostrar inteira</button><button class="btn" data-cf="center">Centralizar</button><label class="cbg">Fundo <input type="color" id="cbg" value="${st.bg}"></label></div>
   <div class="mrow"><span class="mnote">${A.round ? 'O círculo mostra como a bolinha aparece no app.' : 'O quadro mostra exatamente o que vai aparecer.'}</span><button class="btn" data-cx>Cancelar</button><button class="btn pri" data-cok>Usar esta imagem</button></div></div>`;
  document.body.appendChild(o);
  const cv = o.querySelector('canvas'), g = cv.getContext('2d'), zi = o.querySelector('#cz');
  const draw = () => drawArt(g, im, cv.width, cv.height, st, 2);
  const setZ = (z) => { st.z = Math.max(0.2, Math.min(4, z)); zi.value = st.z; draw(); };
  draw();
  let drag = null;
  cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); drag = [e.clientX, e.clientY, st.x, st.y]; cv.style.cursor = 'grabbing'; };
  cv.onpointermove = (e) => { if (!drag) return; st.x = drag[2] + (e.clientX - drag[0]); st.y = drag[3] + (e.clientY - drag[1]); draw(); };
  cv.onpointerup = () => { drag = null; cv.style.cursor = 'grab'; };
  cv.onwheel = (e) => { e.preventDefault(); setZ(st.z * (e.deltaY < 0 ? 1.06 : 1 / 1.06)); };
  zi.oninput = () => setZ(Number(zi.value));
  o.querySelectorAll('[data-cz]').forEach((b) => (b.onclick = () => setZ(st.z * (b.dataset.cz === '+' ? 1.12 : 1 / 1.12))));
  o.querySelectorAll('[data-cf]').forEach((b) => (b.onclick = () => { const f = b.dataset.cf; if (f === 'fill') setZ(1); if (f === 'fit') setZ((fit * (A.round ? 0.76 : 1)) / base); st.x = 0; st.y = 0; draw(); }));
  o.querySelector('#cbg').oninput = (e) => { st.bg = e.target.value; draw(); };
  o.querySelectorAll('[data-cx]').forEach((b) => (b.onclick = closeOv));
  o.onclick = (e) => { if (e.target === o) closeOv(); };
  o.querySelector('[data-cok]').onclick = async () => {
    const c = document.createElement('canvas'); c.width = A.w; c.height = A.h; drawArt(c.getContext('2d'), im, A.w, A.h, st, A.w / A.sw);
    ORIG[k] = { im, st: Object.assign({}, st) };
    if (k === 'J') { draft.imgJ = enc(c); draft.wJ = im.width < 900 ? 'A arte é pequena e pode ficar borrada.' : ''; imJ = null; await autoCrop(); }
    else if (k === 'N') { draft.imgN = enc(c); draft.wN = im.width < 1200 ? 'A arte é pequena e pode ficar borrada.' : ''; }
    else { draft.imgB = c.toDataURL('image/png'); if (draft.imgB.length > 700000) draft.imgB = c.toDataURL('image/jpeg', 0.88); draft.wB = im.width < 256 || im.height < 256 ? 'A imagem é pequena (mínimo 256 × 256) e pode ficar borrada.' : ''; }
    closeOv(); render();
  };
}
async function pickArt(k, file) {
  if (!file) return;
  try { cropper(k, await readImg(file)); } catch (e) { toast('Não deu para abrir essa imagem.'); }
}
// Reabrir o ajuste: usa a imagem original escolhida nesta sessão (ou a já salva, se o aviso veio de um rascunho).
async function adjArt(k) {
  if (ORIG[k]) return cropper(k, ORIG[k].im, ORIG[k].st);
  const src = { J: draft.imgJ, N: draft.imgN, B: draft.imgB }[k]; if (!src) return;
  const im = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; }); cropper(k, im);
}

// ---------- telas ----------
function avisos() {
  if (!canAv()) return '<div class="tile s12"><div class="empty">Avisos: peça ao dono para liberar "Envia avisos" para você.</div></div>';
  return draft ? avEditor() : avList();
}
function avList() {
  const now = Date.now(), rows = AV.slice().sort((a, b) => (b.sentAt || b.createdAt || 0) - (a.sentAt || a.createdAt || 0));
  const sit = (a) => (a.status !== 'enviado' ? '<span class="st" style="background:var(--line);color:var(--t3)">Rascunho</span>' : a.end <= now ? '<span class="st n">Encerrado</span>' : a.start > now ? '<span class="st n">Agendado</span>' : `<span class="st a">No ar até ${ddmm(iso(a.end))}</span>`);
  const bar = (v, t) => (t ? `${v}<span class="bar2"><i style="width:${Math.min(100, pct(v, t))}%"></i></span>` : '—');
  return `${errs.filter((e) => e.startsWith('Avisos')).map((e) => `<div class="banner">${esc(e)}</div>`).join('')}<div class="bento">
   <div class="tile s12 hero"><div class="eyebrow">Recados, desafios e ofertas</div><h2>Fale com quem usa o Gravity</h2><p>O aviso aparece numa <b>janela ao abrir o app</b> (arte 4:5) e, no Android, também como <b>notificação do celular</b> (arte 2:1; o app confere a cada ~3 horas). No iPhone, só a janela. O <b>botão surpresa</b> é uma ativação especial: a bolinha aparece <b>uma única vez</b> para cada pessoa.</p>${role !== 'admin' ? '<div class="pnote">Você pode criar e enviar avisos porque o dono liberou. <b>Avisos automáticos</b> e <b>botão surpresa</b> são só do dono. Tudo que você enviar fica registrado com o seu e-mail.</div>' : ''}<div class="acts"><button class="btn pri" data-av="novo">+ Novo aviso</button></div></div>
   ${role === 'admin' ? autoTile() : ''}
   <div class="tile s12" style="overflow-x:auto"><h3>Avisos <small>vistos e toques chegam quando o app de cada pessoa abre</small></h3>
   <table class="avt"><thead><tr><th>Aviso</th><th>Para quem</th><th>Onde</th><th>Enviado por</th><th>Enviado</th><th class="r">Receberam</th><th>Viram</th><th>Tocaram</th><th class="r">Fecharam</th><th>Situação</th><th></th></tr></thead><tbody>
   ${rows.map((a) => { const e = avEv[a.id] || {}, n = a.n || 0; return `<tr><td><b>${esc(a.t || '(sem título)')}</b><small>${esc(a.tag || 'Recado do Gravity')}${a.oferta ? ' · oferta' : ''}${a.teste ? ' · teste' : ''}</small></td><td>${a.all ? 'Todos' : esc(a.whoTxt || 'Escolhidos')} · ${n}</td><td>${a.bolha ? '<span class="tag t-own">Botão surpresa</span>' : [a.janela !== false ? 'Janela' : '', a.notif ? 'Notif.' : ''].filter(Boolean).join(' + ')}</td><td style="max-width:150px;overflow:hidden;text-overflow:ellipsis">${a.auto ? 'automático' : esc((a.by || '').toLowerCase() === (OWNER) ? 'dono' : (a.by || '—'))}</td><td>${a.status === 'enviado' ? avDt(a.sentAt || a.start) : '—'}</td>
     <td class="r">${a.status === 'enviado' ? n : '—'}</td><td>${a.status === 'enviado' ? bar(e.seen || 0, n) : '—'}</td><td>${a.status === 'enviado' ? (a.bolha ? `${e.pegou || 0} pegaram<small>${e.perdeu || 0} deixaram passar · ${e.tap || 0} tocaram no botão</small>` : bar((e.tap || 0), n)) : '—'}${e.notif ? `<small>${e.notif} pela notificação</small>` : ''}</td><td class="r">${a.status === 'enviado' ? e.close || 0 : '—'}</td><td>${sit(a)}</td>
     <td><div class="tact">${a.status !== 'enviado' && (role === 'admin' || (a.by || '').toLowerCase() === (me.email || '').toLowerCase()) ? `<button class="btn" data-av="abrir" data-id="${a.id}">Abrir</button>` : a.status !== 'enviado' ? '' : a.bolha && role !== 'admin' ? '' : `<button class="btn" data-av="dup" data-id="${a.id}">Duplicar</button>${a.end > now && (role === 'admin' || (a.by || '').toLowerCase() === (me.email || '').toLowerCase()) ? ` <button class="btn" data-av="fim" data-id="${a.id}">Encerrar</button>` : ''}`}</div></td></tr>`; }).join('') || '<tr><td colspan="10" class="empty">Nenhum aviso ainda. Toque em “Novo aviso”.</td></tr>'}</tbody></table></div></div>`;
}
function prevHTML() {
  const d = draft, nImg = d.imgN || d.auto;
  if (d.bolha) return `<div class="pv">
   <div><h4>Bolinha subindo</h4><div class="phn"><div class="bgh"></div><div class="trail2"></div><div class="blm">${d.imgB ? `<img src="${d.imgB}">` : ''}</div></div></div>
   <div><h4>Ao tocar: janela</h4><div class="phn"><div class="bgh"></div><div class="jan">${d.imgJ ? `<img src="${d.imgJ}">` : '<div class="noimg">Arte 4:5</div>'}<span class="x">✕</span><div class="in"><small>${esc(d.tag || 'Recado do Gravity')}</small><h5>${esc(d.t || 'Título do aviso')}</h5>${d.d ? `<p>${esc(d.d)}</p>` : ''}<div class="bt"><span>Agora não</span><span>${esc(d.btn || 'Fechar')}</span></div></div></div></div></div>
   <div><h4>Se não tocar</h4><div class="phn"><div class="bgh"></div><div class="gone">A bolinha chega ao topo e some.<br><b>Não aparece de novo</b> para essa pessoa.</div></div></div></div>`;
  return `<div class="pv">
   <div><h4>Janela no app</h4><div class="phn"><div class="bgh"></div><div class="jan">${d.imgJ ? `<img src="${d.imgJ}">` : '<div class="noimg">Arte 4:5</div>'}<span class="x">✕</span><div class="in"><small>${esc(d.tag || 'Recado do Gravity')}</small><h5>${esc(d.t || 'Título do aviso')}</h5>${d.d ? `<p>${esc(d.d)}</p>` : ''}<div class="bt"><span>Agora não</span><span>${esc(d.btn || 'Fechar')}</span></div></div></div></div></div>
   <div><h4>Android · aberta</h4><div class="phn"><div class="lock"><div class="tm">17:30</div><div class="dt">quinta-feira</div>
    <div class="nt"><div class="h"><img src="img/g-logo.png">Gravity · agora</div><div class="t">${esc(d.t || 'Título do aviso')}</div><div class="d">${esc(d.d || '')}</div>${nImg ? `<img class="big" src="${nImg}">` : ''}${d.btn ? `<div class="bb"><span>${esc(d.btn.toUpperCase())}</span></div>` : ''}</div></div></div></div>
   <div><h4>Recolhida · iPhone</h4><div class="phn"><div class="lock"><div class="tm">17:30</div><div class="dt">quinta-feira</div>
    <div class="lbl">Android recolhida</div><div class="nt"><div class="h"><img src="img/g-logo.png">Gravity · agora</div><div class="row"><div><div class="t">${esc(d.t || 'Título do aviso')}</div><div class="d">${esc(d.d || '')}</div></div>${nImg ? `<img class="th" src="${nImg}">` : ''}</div></div>
    <div class="lbl">iPhone</div><div class="nt ios"><div class="d">No iPhone o aviso aparece só na janela, ao abrir o app.</div></div></div></div></div></div>`;
}
function chkHTML() {
  const d = draft, c = cnt(avRecips()), L = [];
  if (d.bolha) { L.push(d.imgB ? (d.wB ? ['w', d.wB] : ['y', 'Imagem da bolinha pronta.']) : ['w', 'Falta a imagem da bolinha.']); L.push(d.imgJ ? ['y', 'Arte da janela pronta (abre quando a pessoa toca).'] : ['w', 'Falta a arte da janela (4:5), que abre quando a pessoa toca.']); L.push(['w', 'Ativação especial: cada pessoa vê a bolinha uma única vez.']); if (!d.t) L.push(['w', 'Falta o título.']); return L.map(([k, t]) => `<div class="${k}"><i>${k === 'y' ? '✓' : '!'}</i><span>${esc(t)}</span></div>`).join(''); }
  L.push(d.imgJ ? (d.wJ ? ['w', d.wJ] : ['y', 'Arte da janela no tamanho certo (1080 × 1350).']) : ['w', 'Falta a arte da janela (4:5).']);
  if (d.notif) L.push(d.imgN ? (d.wN ? ['w', d.wN] : ['y', 'Arte da notificação no tamanho certo (1440 × 720).']) : d.imgJ ? ['y', 'Sem arte 2:1: a notificação usa o recorte automático da arte da janela.'] : ['w', 'Sem arte: a notificação vai só com o texto.']);
  if (d.notif && c.ios) L.push(['w', `${c.ios} ${c.ios === 1 ? 'pessoa usa' : 'pessoas usam'} iPhone ou navegador: lá o aviso aparece só na janela ao abrir o app.`]);
  if (!d.t) L.push(['w', 'Falta o título.']);
  return L.map(([k, t]) => `<div class="${k}"><i>${k === 'y' ? '✓' : '!'}</i><span>${esc(t)}</span></div>`).join('');
}
function cntHTML() { const c = cnt(avRecips()); return `<b>${c.n}</b>${c.n === 1 ? 'pessoa vai' : 'pessoas vão'} receber · ${c.and} Android · ${c.ios} iPhone/navegador${draft.oferta ? ' · só quem aceitou ofertas' : ''}${draft.who === 'todos' ? '<small>“Todos” vale para qualquer conta do Gravity, inclusive quem não compartilha dados de treino (o número mostra só quem aparece no painel).</small>' : ''}`; }
function avEditor() {
  const d = draft, f = d.f, plans = [...new Set(U.map((r) => r.plan).filter(Boolean))].sort(), vers = [...new Set(U.map((r) => r.app).filter(Boolean))].sort().reverse();
  const fld = (k, label, multi) => `<div class="fl"><label>${label} <em id="c-${k}">${(d[k] || '').length}/${LIM[k]}</em></label>${multi ? `<textarea class="inp" data-fk="${k}" maxlength="${LIM[k]}" rows="2">${esc(d[k])}</textarea>` : `<input class="inp" data-fk="${k}" maxlength="${LIM[k]}" value="${esc(d[k])}">`}</div>`;
  const chip = (k, l) => `<button class="${f[k] ? 'on' : ''}" data-avf="${k}">${l}</button>`;
  const people = draft.who === 'pessoas' ? `<div class="pick">${U.slice().sort((a, b) => a.name.localeCompare(b.name)).map((r) => `<label><input type="checkbox" data-pick="${r.uid}" ${d.pick.includes(r.uid) ? 'checked' : ''}> ${esc(r.name)} <small>${esc(r.email || '')} · ${devOf(r) === 'and' ? 'Android' : 'iPhone'}</small></label>`).join('')}</div>` : '';
  const cropBox = d.imgJ ? `<div class="crop"><div class="src" id="cropSrc"><img src="${d.imgJ}"><div class="box" id="cropBox" style="top:${(d.cropY * 60).toFixed(1)}%"><b>↕ arraste</b></div></div><div class="arr">→</div><div class="res"><span class="badge2">${d.imgN ? 'Não usado: você subiu a arte 2:1' : 'Adaptada automaticamente'}</span><img id="autoImg" src="${d.auto}"></div>
     <div class="note" style="margin:0">O painel recorta a faixa de cima da arte da janela, onde fica o título. <b>Arraste o quadro</b> para escolher outra parte. Confira na prévia se nenhum texto ficou cortado.</div></div>` : '<div class="empty">Suba a arte da janela para ver o recorte automático.</div>';
  return `<div class="bento">
  <section class="tile s6"><h3>Conteúdo</h3><div class="fm">
   ${fld('t', 'Título')}${fld('tag', 'Etiqueta (em dourado acima do título)')}${fld('d', 'Texto', true)}
   <div class="g3">${fld('btn', 'Texto do botão')}<div class="fl"><label>O que o botão faz</label><select class="inp" id="avAct">${AV_GO.map(([k, l]) => `<option value="tela:${k}" ${d.actK === 'tela' && d.actV === k ? 'selected' : ''}>${k ? 'Abrir: ' : ''}${l}</option>`).join('')}<option value="link:" ${d.actK === 'link' ? 'selected' : ''}>Abrir um link (site)</option></select></div></div>
   ${d.actK === 'link' ? `<div class="fl"><label>Link (começa com https://)</label><input class="inp" id="avLink" value="${esc(d.link)}" placeholder="https://"></div>` : ''}
   <div class="fl"><label>Artes</label><div class="g2">
    <label class="up">${d.imgJ ? `<img src="${d.imgJ}" style="width:64px;height:80px">` : '<span class="ph" style="width:64px;height:80px">4:5</span>'}<div><b>Janela no app</b><small>4:5 · 1080 × 1350 · obrigatória<br>Aparece quando a pessoa abre o app.</small>${d.imgJ ? `<span class="${d.wJ ? 'wn2' : 'ok2'}">${d.wJ ? '! pequena' : '✓ pronta'} · ${Math.round(d.imgJ.length * 0.75 / 1024)} KB</span> <span class="ok2 adj" data-adj="J">ajustar</span>` : '<span class="ok2" style="color:var(--g)">Escolher imagem</span>'}</div><input type="file" accept="image/*" data-art="J" hidden></label>
    <label class="up">${d.imgN ? `<img src="${d.imgN}" style="width:96px;height:48px">` : '<span class="ph" style="width:96px;height:48px">2:1</span>'}<div><b>Notificação do celular</b><small>2:1 · 1440 × 720 · opcional<br>Sem ela, o painel adapta a da janela.</small>${d.imgN ? `<span class="${d.wN ? 'wn2' : 'ok2'}">${d.wN ? '! pequena' : '✓ pronta'} · ${Math.round(d.imgN.length * 0.75 / 1024)} KB</span> <span class="ok2 adj" data-adj="N">ajustar</span> <span class="ok2" data-av="semN" style="color:var(--bad);cursor:pointer">tirar</span>` : '<span class="ok2" style="color:var(--g)">Escolher imagem</span>'}</div><input type="file" accept="image/*" data-art="N" hidden></label>
   </div></div>
   <div class="fl"><label>Onde aparece</label><div class="ck"><button class="${d.janela ? 'on' : ''}" data-avb="janela"><i>${d.janela ? '✓' : ''}</i>Janela ao abrir o app</button><button class="${d.notif ? 'on' : ''}" data-avb="notif"><i>${d.notif ? '✓' : ''}</i>Notificação do celular (Android)</button>${role === 'admin' ? `<button class="${d.bolha ? 'on' : ''}" data-avb="bolha"><i>${d.bolha ? '✓' : ''}</i>Botão surpresa (bolinha que sobe)</button>` : ''}</div></div>
   ${d.bolha ? `<div class="fl bsx"><div class="bsw"><b>Ativação especial: aparece uma única vez</b>Cada pessoa vê a bolinha <b>uma vez só</b>. Se ela não tocar até a bolinha chegar ao topo, a bolinha some e <b>não aparece mais</b> — só numa nova ativação criada aqui. Use só em ocasiões especiais (ações de marca, prêmios). A bolinha substitui a janela e a notificação: a janela só abre quando a pessoa toca.</div>
    <label class="up" style="background:transparent">${d.imgB ? `<span class="bl"><img src="${d.imgB}"></span>` : '<span class="ph bl">logo</span>'}<div><b>Imagem da bolinha</b><small>Logo da marca, quadrado, mínimo 256 × 256. Ao escolher, abre o ajuste: mova, dê zoom e escolha a cor do fundo.</small>${d.imgB ? `<span class="${d.wB ? 'wn2' : 'ok2'}">${d.wB ? '! pequena' : '✓ pronta'} · ${Math.round(d.imgB.length * 0.75 / 1024)} KB</span> <span class="ok2 adj" data-adj="B">ajustar</span>` : '<span class="ok2" style="color:var(--g)">Escolher imagem</span>'}</div><input type="file" accept="image/*" data-art="B" hidden></label>
    <div class="g2"><div class="fl"><label>Velocidade</label><div class="chips">${[[8, 'Rápida · 8 s'], [12, 'Normal · 12 s'], [16, 'Lenta · 16 s']].map(([v, l]) => `<button class="${d.bF.dur === v ? 'on' : ''}" data-bf="dur:${v}">${l}</button>`).join('')}</div></div><div class="fl"><label>Lado em que sobe</label><div class="chips">${[['esq', 'Esquerda'], ['sort', 'Sorteado'], ['dir', 'Direita']].map(([v, l]) => `<button class="${d.bF.side === v ? 'on' : ''}" data-bf="side:${v}">${l}</button>`).join('')}</div></div></div>
    <div class="g2"><div class="fl"><label>Quando aparece</label><div class="chips">${[['abrir', 'Ao abrir o app'], ['treino', 'Depois de terminar um treino'], ['horario', 'A partir do horário de início']].map(([v, l]) => `<button class="${d.bF.when === v ? 'on' : ''}" data-bf="when:${v}">${l}</button>`).join('')}</div></div><div class="fl"><label>Chance de aparecer (até aparecer a única vez)</label><div class="chips">${[[1, 'Na primeira chance'], [5, '1 em cada 5'], [10, '1 em cada 10']].map(([v, l]) => `<button class="${d.bF.chance === v ? 'on' : ''}" data-bf="chance:${v}">${l}</button>`).join('')}</div></div></div>
    <div class="note">Nunca aparece durante o treino. Com "reduzir movimento" ligado no celular, a bolinha fica parada num canto pelo mesmo tempo.</div></div>` : ''}
   <div class="fl"><label>Tipo</label><div class="ck"><button class="${!d.oferta ? 'on' : ''}" data-avo="0"><i>${!d.oferta ? '✓' : ''}</i>Recado do Gravity</button><button class="${d.oferta ? 'on' : ''}" data-avo="1"><i>${d.oferta ? '✓' : ''}</i>Oferta ou publicidade</button></div><div class="note">Oferta ou publicidade vai só para quem ligou “Receber ofertas” no app (LGPD).</div></div>
  </div></section>
  <section class="tile s6"><h3>Prévia ao vivo<small>atualiza enquanto você digita</small></h3><div id="avPrev">${prevHTML()}</div><div class="chk" id="avChk">${chkHTML()}</div></section>
  <section class="tile s6"><h3>Para quem</h3><div class="fm">${d.from && d.who === 'pessoas' ? `<div class="selbar">Veio de <b>${esc(d.from)}</b>: ${d.pick.length} ${d.pick.length === 1 ? 'pessoa já escolhida' : 'pessoas já escolhidas'}</div>` : ''}
   <div class="seg" style="width:max-content">${[['todos', 'Todos'], ['pessoas', 'Escolher pessoas'], ['filtro', 'Filtro']].filter(([k]) => k !== 'pessoas' || role !== 'semnomes').map(([k, l]) => `<button class="${d.who === k ? 'on' : ''}" data-avw="${k}">${l}</button>`).join('')}</div>
   ${d.who === 'filtro' ? `<div class="chips">${chip('a30', 'Treinou nos últimos 30 dias')}${chip('sum', 'Sumidos há 14+ dias')}${chip('and', 'Android')}${chip('ios', 'iPhone e navegador')}
     <select class="inp sm" id="avPlan"><option value="">Plano: qualquer</option>${plans.map((p) => `<option ${f.plan === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select><select class="inp sm" id="avVer"><option value="">Versão: qualquer</option>${vers.map((v) => `<option ${f.ver === v ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>
     <span class="dis">Sexo · em breve</span><span class="dis">Idade · em breve</span></div>` : ''}${people}
   <div class="cnt2" id="avCnt">${cntHTML()}</div>
   <div class="g2"><div class="fl"><label>Começa (vazio = agora)</label><input class="inp" type="datetime-local" id="avStart" value="${esc(d.start)}"></div><div class="fl"><label>Termina (some da janela depois)</label><input class="inp" type="datetime-local" id="avEnd" value="${esc(d.end)}"></div></div>
  </div></section>
  <section class="tile s6"><h3>Se você não subir a arte da notificação</h3>${cropBox}</section>
  <div class="s12 av-acts"><button class="btn" data-av="voltar">Voltar</button><span style="flex:1"></span><button class="btn" data-av="rascunho">Salvar rascunho</button><button class="btn" data-av="teste">Enviar teste para mim</button><button class="btn pri" data-av="enviar">Enviar para ${cnt(avRecips()).n} ${cnt(avRecips()).n === 1 ? 'pessoa' : 'pessoas'}</button></div>
  </div>`;
}
function avRefresh() { const p = $('#avPrev'); if (p) p.innerHTML = prevHTML(); const c = $('#avChk'); if (c) c.innerHTML = chkHTML(); const n = $('#avCnt'); if (n) n.innerHTML = cntHTML(); const b = $('[data-av="enviar"]'); if (b) { const k = cnt(avRecips()).n; b.textContent = 'Enviar para ' + k + (k === 1 ? ' pessoa' : ' pessoas'); } }
function bindAvisos() {
  document.querySelectorAll('[data-fk]').forEach((el) => (el.oninput = () => { draft[el.dataset.fk] = el.value; const c = $('#c-' + el.dataset.fk); if (c) c.textContent = el.value.length + '/' + LIM[el.dataset.fk]; avRefresh(); }));
  document.querySelectorAll('[data-art]').forEach((el) => (el.onchange = () => { pickArt(el.dataset.art, el.files[0]); el.value = ''; }));
  document.querySelectorAll('[data-adj]').forEach((el) => (el.onclick = (e) => { e.preventDefault(); e.stopPropagation(); adjArt(el.dataset.adj); }));
  document.querySelectorAll('[data-avb]').forEach((b) => (b.onclick = () => { const k = b.dataset.avb; draft[k] = !draft[k]; if (k === 'bolha' && draft.bolha) { draft.janela = false; draft.notif = false; } if (k !== 'bolha' && draft[k]) draft.bolha = false; render(); }));
  document.querySelectorAll('[data-bf]').forEach((b) => (b.onclick = () => { const [k, v] = b.dataset.bf.split(':'); draft.bF[k] = isNaN(Number(v)) ? v : Number(v); render(); }));
  document.querySelectorAll('[data-avo]').forEach((b) => (b.onclick = () => { draft.oferta = b.dataset.avo === '1'; render(); }));
  document.querySelectorAll('[data-avw]').forEach((b) => (b.onclick = () => { draft.who = b.dataset.avw; render(); }));
  document.querySelectorAll('[data-avf]').forEach((b) => (b.onclick = () => { draft.f[b.dataset.avf] = !draft.f[b.dataset.avf]; render(); }));
  document.querySelectorAll('[data-pick]').forEach((el) => (el.onchange = () => { const u = el.dataset.pick; draft.pick = el.checked ? draft.pick.concat(u) : draft.pick.filter((x) => x !== u); avRefresh(); }));
  const sel = (id, fn) => { const e = $(id); if (e) e.onchange = () => fn(e.value); };
  sel('#avAct', (v) => { const [k, x] = v.split(':'); draft.actK = k; draft.actV = x || ''; render(); });
  sel('#avPlan', (v) => { draft.f.plan = v; avRefresh(); }); sel('#avVer', (v) => { draft.f.ver = v; avRefresh(); });
  sel('#avStart', (v) => { draft.start = v; }); sel('#avEnd', (v) => { draft.end = v; });
  const lk = $('#avLink'); if (lk) lk.oninput = () => { draft.link = lk.value.trim(); };
  document.querySelectorAll('[data-av]').forEach((b) => (b.onclick = (e) => { e.preventDefault(); avAction(b.dataset.av, b.dataset.id); }));
  // Arrastar o recorte automático (faixa 2:1 dentro da arte 4:5).
  const box = $('#cropBox'), src = $('#cropSrc');
  if (box && src) {
    let y0 = 0, c0 = 0, t = null;
    box.onpointerdown = (e) => { e.preventDefault(); box.setPointerCapture(e.pointerId); y0 = e.clientY; c0 = draft.cropY; box.classList.add('drag'); };
    box.onpointermove = (e) => { if (!box.classList.contains('drag')) return; const h = src.getBoundingClientRect().height; draft.cropY = Math.max(0, Math.min(1, c0 + (e.clientY - y0) / (h * 0.6))); box.style.top = (draft.cropY * 60).toFixed(1) + '%'; clearTimeout(t); t = setTimeout(async () => { await autoCrop(); const a = $('#autoImg'); if (a) a.src = draft.auto; avRefresh(); }, 120); };
    box.onpointerup = () => box.classList.remove('drag');
  }
}
async function fetchImgs(a) {
  const g = async (k) => { try { return ((await db.collection('avisos').doc(a.id).collection('img').doc(k).get()).data() || {}).d || ''; } catch (e) { return ''; } };
  return DEMO ? [a._imgJ || '', a._imgN || '', a._imgB || ''] : Promise.all([g('janela'), g('notif'), g('bolha')]);
}
async function avAction(k, id) {
  if (k === 'novo') { draft = newDraft(); imJ = null; render(); return window.scrollTo(0, 0); }
  if (k === 'voltar') { if (draft && (draft.t || draft.imgJ) && !confirm('Sair sem salvar?')) return; draft = null; render(); return; }
  if (k === 'semN') { draft.imgN = ''; draft.wN = ''; render(); return; }
  if (k === 'fim') {
    if (!confirm('Encerrar este aviso agora? Ele some da janela de quem ainda não viu.')) return;
    if (!DEMO) { try { await db.collection('avisos').doc(id).update({ end: Date.now() }); } catch (e) { return toast('Não deu: ' + (e.code || e.message)); } }
    AV.forEach((a) => { if (a.id === id) a.end = Date.now(); }); plog('aviso', 'stop', 'encerrou o aviso “' + ((AV.find((a) => a.id === id) || {}).t || '') + '”'); render(); return toast('Aviso encerrado');
  }
  if (k === 'abrir' || k === 'dup') {
    const a = AV.find((x) => x.id === id); if (!a) return;
    const [j, n, bi] = await fetchImgs(a);
    draft = Object.assign(newDraft(), { id: k === 'abrir' ? a.id : null, t: a.t || '', tag: a.tag || '', d: a.d || '', btn: a.btn || '', actK: (a.act || {}).k || 'tela', actV: (a.act || {}).k === 'link' ? '' : (a.act || {}).v || '', link: (a.act || {}).k === 'link' ? a.act.v : '', janela: a.janela !== false, notif: !!a.notif, oferta: !!a.oferta, imgJ: j, imgN: a.notifArt ? n : '', cropY: a.cropY || 0, bolha: !!a.bolha, bF: Object.assign(newDraft().bF, a.bolha || {}), imgB: bi || '' });
    if (a.who) Object.assign(draft, { who: a.who.who || 'todos', f: Object.assign(newDraft().f, a.who.f || {}), pick: a.who.pick || [] });
    imJ = null; await autoCrop(); render(); return window.scrollTo(0, 0);
  }
  if (['rascunho', 'teste', 'enviar'].includes(k)) return avSave(k);
}
function whoTxt() { if (draft.who === 'todos') return 'Todos'; if (draft.who === 'pessoas') return 'Escolhidos'; const f = draft.f, p = []; if (f.a30) p.push('ativos 30d'); if (f.sum) p.push('sumidos 14d+'); if (f.and !== f.ios) p.push(f.and ? 'Android' : 'iPhone'); if (f.plan) p.push(f.plan); if (f.ver) p.push('v' + f.ver); return 'Filtro' + (p.length ? ': ' + p.join(', ') : ''); }
async function avSave(mode) {
  if (avBusy) return;
  const d = draft, start = d.start ? new Date(d.start).getTime() : Date.now(), end = d.end ? new Date(d.end).getTime() : Date.now() + 14 * D;
  if (mode !== 'rascunho') {
    if (!d.t.trim()) return toast('Falta o título.');
    if (!d.janela && !d.notif && !d.bolha) return toast('Escolha onde o aviso aparece.');
    if ((d.janela || d.bolha) && !d.imgJ) return toast('Falta a arte da janela (4:5).');
    if (d.bolha && !d.imgB) return toast('Falta a imagem da bolinha.');
    if (end <= Math.max(start, Date.now())) return toast('A data de fim precisa ser depois do início.');
    if (d.actK === 'link' && !/^https:\/\/\S+\.\S+/.test(d.link)) return toast('O link precisa começar com https://');
  }
  let L = avRecips(), all = d.who === 'todos' && !d.oferta;
  if (mode === 'teste') { L = U.filter((r) => (r.email || '').toLowerCase() === (me.email || '').toLowerCase()); all = false; if (!L.length && !DEMO) return toast('Sua conta (' + me.email + ') não aparece entre os usuários do app. Entre no app com ela e ligue o compartilhamento de treino.'); }
  if (mode === 'enviar') { if (!all && !L.length) return toast('Ninguém recebe com essa escolha.'); if (!confirm(`${d.bolha ? 'ATIVAÇÃO ESPECIAL: a bolinha aparece UMA ÚNICA VEZ para cada pessoa. Quem não tocar não verá de novo.\n\n' : ''}Enviar “${d.t}” para ${all ? 'todos (' + L.length + ' no painel)' : L.length + (L.length === 1 ? ' pessoa' : ' pessoas')}? Depois de enviado, dá para encerrar, mas não para editar.`)) return; }
  const doc = { t: d.t.trim(), tag: d.tag.trim(), d: d.d.trim(), btn: d.btn.trim(), act: d.actK === 'link' ? { k: 'link', v: d.link } : { k: 'tela', v: d.actV }, janela: d.bolha ? false : d.janela, notif: d.bolha ? false : d.notif, bolha: d.bolha ? Object.assign({}, d.bF) : null, oferta: d.oferta, all, n: L.length, start, end, status: mode === 'rascunho' ? 'rascunho' : 'enviado', teste: mode === 'teste', createdAt: Date.now(), by: me.email, notifArt: !!d.imgN, cropY: d.cropY, who: { who: d.who, f: d.f, pick: d.pick }, whoTxt: mode === 'teste' ? 'Teste' : whoTxt() };
  if (mode !== 'rascunho') doc.sentAt = Date.now();
  avBusy = true; toast(mode === 'rascunho' ? 'Salvando…' : 'Enviando…');
  try {
    if (DEMO) { const id = d.id || 'demo' + Date.now(); AV = AV.filter((a) => a.id !== id).concat(Object.assign({ id, _imgJ: d.imgJ, _imgN: d.imgN, _imgB: d.imgB }, doc)); avEv[id] = { seen: 0, tap: 0, close: 0, notif: 0 }; }
    else {
      const ref = d.id ? db.collection('avisos').doc(d.id) : db.collection('avisos').doc();
      // 1) quem recebe (antes do aviso ficar "enviado"), 2) imagens, 3) o aviso.
      if (mode !== 'rascunho' && !all) for (let i = 0; i < L.length; i += 400) { const b = db.batch(); L.slice(i, i + 400).forEach((r) => b.set(ref.collection('to').doc(r.uid), { t: Date.now() })); await b.commit(); }
      const b = db.batch();
      if (d.imgJ) b.set(ref.collection('img').doc('janela'), { d: d.imgJ });
      if (d.bolha && d.imgB) b.set(ref.collection('img').doc('bolha'), { d: d.imgB });
      const nImg = d.imgN || d.auto; if (nImg && !d.bolha) b.set(ref.collection('img').doc('notif'), { d: nImg });
      b.set(ref, doc); await b.commit();
      AV = AV.filter((a) => a.id !== ref.id).concat(Object.assign({ id: ref.id }, doc)); avEv[ref.id] = { seen: 0, tap: 0, close: 0, notif: 0 };
    }
    if (mode !== 'rascunho') plog('aviso', 'send', (mode === 'teste' ? 'enviou um teste do aviso “' : 'enviou o aviso “') + doc.t + '” para ' + (all ? 'todos' : L.length + (L.length === 1 ? ' pessoa' : ' pessoas')));
    draft = null; render(); window.scrollTo(0, 0);
    toast(mode === 'rascunho' ? 'Rascunho salvo' : mode === 'teste' ? 'Teste enviado para você. Abra o app (com internet) para ver.' : 'Aviso enviado' + (DEMO ? ' (exemplo: nada foi enviado de verdade)' : ''));
  } catch (e) { toast('Não deu: ' + (e.code === 'permission-denied' ? 'falta aplicar a regra nova do Firestore (avisos).' : e.code || e.message)); }
  finally { avBusy = false; }
}


// ---------- PRATICIDADES (itens 42 e 43, aprovados e publicados em 04/12) ----------
// Ícones: só o traço, colorido por tipo (estilo B escolhido pelo dono). Emoji só no texto do WhatsApp.
const LI = { send: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 9a3 3 0 0 1 0 6M18 6a7 7 0 0 1 0 12"/>', in: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>', down: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>', key: '<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 9.2-9.2M17 6l3 3M14 9l2 2"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>', swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>', copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>', refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36M21 4v5h-5"/>', present: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/>', chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 13v1M15 13v1"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>' };
const li = (k) => `<svg class="li" viewBox="0 0 24 24">${LI[k] || ''}</svg>`;
const hm = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const cmpV = (a, b) => { const x = String(a || '0').split('.').map(Number), y = String(b || '0').split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; };
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* segue */ } };
let lastLoad = Date.now(), refreshing = false, LOG = [], logFl = 'tudo', RULES = [], ruleEdit = null;

// ---------- 42 · Atualizar dados ----------
function updBtn() { const old = Date.now() - lastLoad > 3600e3; return `<button class="upd ${refreshing ? 'load' : old ? 'old' : ''}" data-upd title="Busca de novo tudo no Firebase, sem recarregar a página">${li('refresh')}<span><b>${refreshing ? 'Atualizando…' : 'Atualizar dados'}</b><small>${refreshing ? 'buscando no Firebase' : 'última: ' + (old ? when(lastLoad) === 'hoje' ? 'há ' + Math.floor((Date.now() - lastLoad) / 3600e3) + ' h' : when(lastLoad) : hm(lastLoad))}</small></span></button>`; }
const evTotal = () => sum(Object.values(avEv).map((c) => (c ? c.seen + c.tap + c.close : 0)));
async function refreshAll() {
  GY = null;
  if (refreshing) return;
  refreshing = true; render();
  const before = evTotal(), nBefore = U.length;
  try {
    if (DEMO) { await new Promise((r) => setTimeout(r, 700)); Object.values(avEv).forEach((c) => { if (c) c.seen += 1; }); }
    else { errs = []; H = {}; await load(true); }
    await runAuto();
  } catch (e) { toast('Não deu para atualizar: ' + (e.code || e.message)); }
  refreshing = false; lastLoad = Date.now();
  const nv = evTotal() - before, nu = U.length - nBefore;
  render(); toast('Dados atualizados · ' + hm(lastLoad) + (nv > 0 ? ' · ' + nv + (nv === 1 ? ' resposta nova' : ' respostas novas') + ' nos avisos' : '') + (nu > 0 ? ' · ' + nu + ' conta(s) nova(s)' : ''));
}
setInterval(() => { const b = $('[data-upd]'); if (b && !refreshing) b.outerHTML = updBtn(), bindUpd(); }, 60000);
function bindUpd() { document.querySelectorAll('[data-upd]').forEach((b) => (b.onclick = refreshAll)); }

// ---------- 43.2 · Contador no menu ----------
function badge(k) {
  if (k === 'usuarios') { const n = U.filter((r) => r.st === 's').length; return n ? `<span class="nbdg r" title="${n} sumindo (7 a 14 dias sem treinar)">${n}</span>` : ''; }
  if (k === 'avisos' && role === 'admin') { if (lsGet('gp-av-seen', null) == null) lsSet('gp-av-seen', evTotal()); const n = Math.max(0, evTotal() - lsGet('gp-av-seen', 0)); return n && page !== 'avisos' ? `<span class="nbdg g" title="${n} respostas novas desde a sua última visita">${n}</span>` : ''; }
  if (k === 'acesso' && role === 'admin') { if (lsGet('gp-ac-seen', null) == null) lsSet('gp-ac-seen', Date.now()); const t = lsGet('gp-ac-seen', 0), n = viewers.filter((v) => v.lastSeen && v.lastSeen > t).length; return n && page !== 'acesso' ? `<span class="nbdg g" title="${n} sócio(s) entraram desde a sua última visita">${n}</span>` : ''; }
  return '';
}
function markSeen() { if (page === 'avisos') lsSet('gp-av-seen', evTotal()); if (page === 'acesso') lsSet('gp-ac-seen', Date.now()); }

// ---------- 43.4 · Histórico do painel (painelLog) ----------
const LOGK = { aviso: ['Avisos', 'av'], acesso: ['Acessos', 'ac'], entrada: ['Entrada', 'en'], export: ['Exportação', 'ex'] };
function plog(kind, icon, txt) {
  const e = { t: Date.now(), by: (me && me.email || '').toLowerCase(), kind, icon, txt };
  LOG.unshift(e);
  if (!DEMO) db.collection('painelLog').add(e).catch(() => {});
}
async function loadLog() {
  if (role !== 'admin') return;
  try { LOG = (await db.collection('painelLog').orderBy('t', 'desc').limit(200).get()).docs.map((d) => d.data()); }
  catch (e) { LOG = []; errs.push('Histórico: falta aplicar a regra v5 do Firestore (painelLog e avisosAuto, docs/COWORK-REGRA-PAINEL.md).'); }
}
function histTile() {
  const L = LOG.filter((e) => logFl === 'tudo' || e.kind === logFl).slice(0, 60);
  const dt = (t) => (iso(t) === TODAY ? 'hoje ' : iso(t) === iso(Date.now() - D) ? 'ontem ' : ddmm(iso(t)) + ' ') + hm(t);
  return `<div class="tile s12 hist"><h3>Histórico do painel <small>tudo que foi feito no painel · só o dono vê · ninguém apaga</small></h3>
   <div class="chips" style="margin-bottom:6px">${[['tudo', 'Tudo'], ['aviso', 'Avisos'], ['acesso', 'Acessos'], ['entrada', 'Entradas'], ['export', 'Exportações']].map(([k, l]) => `<button class="${logFl === k ? 'on' : ''}" data-logf="${k}">${l}</button>`).join('')}</div>
   ${L.map((e) => { const [lab, c] = LOGK[e.kind] || ['', 'en']; return `<div class="it"><small>${dt(e.t)}</small><span class="ic ${c}">${li(e.icon)}</span><span>${e.by && e.by !== (me.email || '').toLowerCase() ? '<b>' + esc(e.by) + '</b> ' : 'Você '}${esc(e.txt)}</span><span class="pill">${lab}</span></div>`; }).join('') || '<div class="empty">Nada registrado ainda. A partir de agora, avisos, acessos, entradas e exportações aparecem aqui.</div>'}</div>`;
}

// ---------- 43.1 · Resumo para o WhatsApp ----------
let waOpt = { per: 7, names: true };
function waText() {
  const n = waOpt.per, names = waOpt.names && role !== 'semnomes', [f, t] = range(n), [fp, tp] = range(n, n);
  const act = U.filter((r) => [...r.days].some((d) => inR(d, f, t))).length;
  const tr = sum(U.map((r) => sessIn(r, f, t).length)), trp = sum(U.map((r) => sessIn(r, fp, tp).length));
  const novas = U.filter((r) => r.createdAt && r.createdAt >= dayMs(f) - 12 * 3600e3).length;
  const top = U.map((r) => [r, sessIn(r, f, t).length]).sort((a, b) => b[1] - a[1])[0];
  const sum_ = U.filter((r) => r.st === 's'), parados = U.filter((r) => r.st === 'p').length;
  const latest = VERS[VERS.length - 1][0], onLatest = U.filter((r) => r.app === latest).length;
  const av = AV.filter((a) => a.status === 'enviado' && !a.teste).sort((a, b) => (b.sentAt || 0) - (a.sentAt || 0))[0];
  const L = [`*Gravity · ${n === 7 ? 'semana' : 'mês'} ${ddmm(f)} a ${ddmm(t)}*`,
    `👥 ${U.length} contas${novas ? ' (+' + novas + (novas === 1 ? ' nova' : ' novas') + ')' : ''} · ${act} ativas`,
    `🏋️ ${tr} treinos${trp ? ' (' + (tr >= trp ? '+' : '') + Math.round(((tr - trp) / trp) * 100) + '% vs ' + (n === 7 ? 'semana' : 'mês') + ' anterior)' : ''}`];
  if (top && top[1]) L.push(`🔥 Mais treinou: ${names ? top[0].name : 'um usuário'} (${top[1]} treinos)`);
  if (sum_.length) L.push(`😴 Sumindo: ${names ? sum_.slice(0, 5).map((r) => r.name.split(' ')[0]).join(', ') + (sum_.length > 5 ? ' e mais ' + (sum_.length - 5) : '') : sum_.length + (sum_.length === 1 ? ' pessoa' : ' pessoas')}${parados ? ' · parados: ' + parados : ''}`);
  if (av && role === 'admin') { const e = avEv[av.id] || {}; L.push(`📣 Aviso "${av.t}": ${e.seen || 0} viram, ${e.tap || 0} tocaram`); }
  L.push(`📱 Versão ${latest} em ${onLatest} de ${U.length} celulares`);
  L.push('Painel: ' + URL_PAINEL.replace('https://', ''));
  return L.join('\n');
}
function waModal() {
  closeOv(); const o = document.createElement('div'); o.className = 'ov'; o.id = 'ov';
  const draw = () => { const tx = waText(); o.innerHTML = `<div class="modal"><div class="mh"><h3>Resumo para o WhatsApp</h3><button class="xb" data-ovx>${li('x')}</button></div><div class="sub">Texto curto, pronto para colar no grupo dos sócios.</div>
    <div class="chips opt"><button class="${waOpt.per === 7 ? 'on' : ''}" data-wp="7">Semana</button><button class="${waOpt.per === 30 ? 'on' : ''}" data-wp="30">Mês</button>${role !== 'semnomes' ? `<button class="${waOpt.names ? 'on' : ''}" data-wn="1">Com nomes</button><button class="${!waOpt.names ? 'on' : ''}" data-wn="0">Sem nomes</button>` : ''}</div>
    <div class="wa"><div class="msg">${esc(tx).replace(/\*(.+?)\*/g, '<b>$1</b>')}<span class="tm">${hm(Date.now())} ✓✓</span></div></div>
    <div class="mrow"><span class="mnote">Nada é enviado sozinho: você cola no grupo.</span><button class="btn" data-wcopy>${li('copy')}Copiar texto</button><a class="btn pri" target="_blank" rel="noopener" data-wopen href="https://wa.me/?text=${encodeURIComponent(tx)}">${li('chat')}Abrir no WhatsApp</a></div></div>`;
    o.querySelectorAll('[data-wp]').forEach((b) => (b.onclick = () => { waOpt.per = Number(b.dataset.wp); draw(); }));
    o.querySelectorAll('[data-wn]').forEach((b) => (b.onclick = () => { waOpt.names = b.dataset.wn === '1'; draw(); }));
    o.querySelector('[data-wcopy]').onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(tx) : Promise.reject()).then(() => toast('Texto copiado. Cole no grupo.')).catch(() => toast('Não deu para copiar; selecione o texto.')); plog('export', 'down', 'copiou o resumo ' + (waOpt.per === 7 ? 'da semana' : 'do mês') + ' para o WhatsApp'); };
    o.querySelector('[data-wopen]').onclick = () => plog('export', 'down', 'abriu o resumo ' + (waOpt.per === 7 ? 'da semana' : 'do mês') + ' no WhatsApp');
    o.querySelector('[data-ovx]').onclick = closeOv; };
  o.onclick = (e) => { if (e.target === o) closeOv(); };
  draw(); document.body.appendChild(o);
}
function closeOv() { const o = $('#ov'); if (o) o.remove(); const pr = $('#pres'); if (pr) { pr.remove(); document.removeEventListener('keydown', presKey); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } }

// ---------- 43.3 · Modo apresentação ----------
let presI = 0, PS = [];
function presSlides() {
  const [f, t] = range(7), [fp, tp] = range(7, 7), names = role !== 'semnomes';
  const act = (a, b) => U.filter((r) => [...r.days].some((d) => inR(d, a, b))).length, a7 = act(f, t), a7p = act(fp, tp);
  const tr = (a, b) => sum(U.map((r) => sessIn(r, a, b).length)), t7 = tr(f, t), t7p = tr(fp, tp);
  const novas = U.filter((r) => r.createdAt && Date.now() - r.createdAt < 7 * D).length;
  const wk = (fn) => weeklySeries(fn, 12);
  const dlt = (c, p, u) => (p || c ? `<b>${c - p >= 0 ? '+' : ''}${c - p}</b> ${u} em relação à semana passada.` : '');
  const sumi = U.filter((r) => r.st === 's' || r.st === 'p').sort((a, b) => (b.lastWorkout || 0) - (a.lastWorkout || 0));
  const latest = VERS[VERS.length - 1][0], vc = {}; U.forEach((r) => { vc[r.app || '?'] = (vc[r.app || '?'] || 0) + 1; });
  const av = AV.filter((a) => a.status === 'enviado' && !a.teste).sort((a, b) => (b.sentAt || 0) - (a.sentAt || 0))[0];
  const S = [
    ['Contas', 'Contas no Gravity', U.length, '', `${novas} ${novas === 1 ? 'conta nova' : 'contas novas'} nos últimos 7 dias.`, wk((a, b) => U.filter((r) => r.createdAt && iso(r.createdAt) <= b).length)],
    ['Ativos', 'Pessoas ativas nos últimos 7 dias', a7, 'de ' + U.length + ' contas', dlt(a7, a7p, a7 - a7p === 1 || a7 - a7p === -1 ? 'pessoa' : 'pessoas'), wk((a, b) => act(a, b))],
    ['Treinos', 'Treinos nos últimos 7 dias', t7, 'treinos', dlt(t7, t7p, 'treinos'), wk((a, b) => tr(a, b))],
    ['Quem sumiu', 'Sumindo ou parados', sumi.length, sumi.length === 1 ? 'pessoa' : 'pessoas', names ? sumi.slice(0, 6).map((r) => esc(r.name.split(' ')[0]) + ' <small>(' + (r.lastWorkout ? when(r.lastWorkout) : 'nunca treinou') + ')</small>').join(' · ') : 'Nomes escondidos pelo seu nível de acesso.', null],
  ];
  if (av && role === 'admin') { const e = avEv[av.id] || {}; S.push(['Avisos', 'Último aviso: ' + esc(av.t), e.seen || 0, 'de ' + (av.n || 0) + ' viram', `<b>${e.tap || 0}</b> tocaram no botão${e.notif ? ' (' + e.notif + ' pela notificação)' : ''} · ${e.close || 0} fecharam.`, null]); }
  S.push(['Versões', 'Na versão mais nova (' + latest + ')', vc[latest] || 0, 'de ' + U.length + ' celulares', Object.entries(vc).sort((a, b) => cmpV(b[0], a[0])).slice(0, 5).map(([v, n]) => 'v' + esc(v) + ': <b>' + n + '</b>').join(' · '), null]);
  return S;
}
function presDraw() {
  const o = $('#pres'); if (!o) return; const s = PS[presI];
  const sp = s[5] ? (() => { const v = s[5], mx = Math.max(1, ...v), pts = v.map((y, i) => [i * (520 / (v.length - 1)), 150 - (y / mx) * 130]); const d = smooth(pts); return `<svg class="psp" width="520" height="160" viewBox="0 0 520 160"><path d="${d} L520 160 L0 160Z" fill="rgba(141,179,138,.12)"/><path d="${d}" fill="none" stroke="#8db38a" stroke-width="5"/></svg>`; })() : '';
  o.innerHTML = `<div class="tp"><b>GRAVITY · REUNIÃO DE SÓCIOS</b><span>${ddmm(range(7)[0])} a ${ddmm(TODAY)}</span><button class="pclose" data-px>Esc para sair ${li('x')}</button></div>
   <div class="big"><div class="eb">${s[1]}</div><h1>${s[2]}<small>${esc(s[3])}</small></h1><p>${s[4]}</p></div>${sp}
   <div class="ft"><button class="k" data-pv>‹</button><div class="dots">${PS.map((_, i) => `<i class="${i <= presI ? 'on' : ''}"></i>`).join('')}</div><button class="k" data-pn>›</button><span>${presI + 1} de ${PS.length} · ${PS.map((x, i) => (i === presI ? '<b>' + x[0] + '</b>' : x[0])).join(' · ')}</span><span style="margin-left:auto">← → ou toque para passar</span></div>`;
  o.querySelector('[data-px]').onclick = (e) => { e.stopPropagation(); closeOv(); };
  o.querySelector('[data-pv]').onclick = (e) => { e.stopPropagation(); presGo(-1); };
  o.querySelector('[data-pn]').onclick = (e) => { e.stopPropagation(); presGo(1); };
}
function presGo(d) { presI = Math.max(0, Math.min(PS.length - 1, presI + d)); presDraw(); }
function presKey(e) { if (e.key === 'Escape') closeOv(); else if (e.key === 'ArrowRight' || e.key === ' ') presGo(1); else if (e.key === 'ArrowLeft') presGo(-1); }
function presOpen() {
  closeOv(); PS = presSlides(); presI = 0;
  const o = document.createElement('div'); o.className = 'pres'; o.id = 'pres'; o.onclick = () => presGo(1);
  document.body.appendChild(o); presDraw(); document.addEventListener('keydown', presKey);
  if (o.requestFullscreen) o.requestFullscreen().catch(() => {});
}

// ---------- 43.5 · Mandar aviso para estes ----------
function selBar(L, label) {
  if (role !== 'admin' || (fl === 'todos' && !q)) return '';
  return `<div class="selbar"><b>${L.length} ${L.length === 1 ? 'pessoa' : 'pessoas'}</b> neste filtro (${esc(label)})<span style="flex:1"></span><button class="btn" data-sel="mail">${li('copy')}Copiar e-mails</button><button class="btn pri" data-sel="aviso" ${L.length ? '' : 'disabled'}>${li('send')}Mandar aviso para estes</button></div>`;
}
function selLabel() { return (fl.startsWith('plan:') ? 'Plano ' + fl.slice(5) : fl === 'todos' ? 'Todos' : ST[fl] || fl) + (q ? ' · busca “' + q + '”' : ''); }
function selAction(k) {
  const L = filtered();
  if (k === 'mail') { const t = L.map((r) => r.email).filter(Boolean).join(', '); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(L.length + ' e-mails copiados')).catch(() => toast('Não deu para copiar')); plog('export', 'down', 'copiou ' + L.length + ' e-mails (' + selLabel() + ')'); return; }
  draft = newDraft(); imJ = null; draft.who = 'pessoas'; draft.pick = L.map((r) => r.uid); draft.from = 'Usuários › ' + selLabel();
  page = 'avisos'; openU = null; render(); window.scrollTo(0, 0);
}

// ---------- 43.6 · Avisos automáticos (avisosAuto) ----------
const COND = {
  parado: ['ficou <b>{n} dias sem treinar</b>', (r, n) => r.createdAt && Date.now() - r.createdAt > n * D && (!r.lastWorkout || Date.now() - r.lastWorkout > n * D) && (r.workouts || 0) > 0, 14],
  versao: ['está numa <b>versão antiga</b> do app', (r) => r.app && cmpV(r.app, VERS[VERS.length - 1][0]) < 0, 0],
  novo: ['criou a conta e <b>não treinou em {n} dias</b>', (r, n) => r.createdAt && Date.now() - r.createdAt > n * D && Date.now() - r.createdAt < 30 * D && !(r.workouts || 0), 3],
  mes: ['fez <b>{n} treinos no mês</b>', (r, n) => r.S.filter((s) => s.date.slice(0, 7) === TODAY.slice(0, 7)).length >= n, 10],
};
const REP = { d30: ['No máximo 1 vez a cada 30 dias', (r) => 'd' + Math.floor(Date.now() / (30 * D))], versao: ['1 vez por versão do app', () => VERS[VERS.length - 1][0]], uma: ['Só 1 vez', () => '1'], mes: ['1 vez por mês', () => TODAY.slice(0, 7)] };
const condTxt = (r) => (COND[r.cond] ? COND[r.cond][0].replace('{n}', r.n || COND[r.cond][2]) : r.cond);
async function loadRules() { if (role !== 'admin') return; try { RULES = (await db.collection('avisosAuto').get()).docs.map((d) => Object.assign({ id: d.id }, d.data())); } catch (e) { RULES = []; } }
function ruleWho(r) { const c = COND[r.cond]; if (!c) return []; const n = Number(r.n || c[2]), key = (REP[r.rep] || REP.d30)[1](); return U.filter((u) => c[1](u, n) && (r.sent || {})[u.uid] !== key); }
async function runAuto() {
  if (role !== 'admin' || !RULES.length) return;
  for (const r of RULES.filter((x) => x.on)) {
    const L = ruleWho(r), base = AV.find((a) => a.id === r.tpl);
    if (!L.length || !base) continue;
    const key = (REP[r.rep] || REP.d30)[1](), sent = Object.assign({}, r.sent || {}); L.forEach((u) => { sent[u.uid] = key; });
    const doc = Object.assign({}, base, { status: 'enviado', all: false, n: L.length, start: Date.now(), end: Date.now() + 7 * D, sentAt: Date.now(), createdAt: Date.now(), by: me.email, teste: false, auto: r.id, whoTxt: 'Automático: ' + condTxt(r).replace(/<[^>]+>/g, '') });
    delete doc.id; delete doc._imgJ; delete doc._imgN;
    try {
      if (DEMO) { const id = 'auto' + Date.now(); AV.push(Object.assign({ id }, doc)); avEv[id] = { seen: 0, tap: 0, close: 0, notif: 0 }; }
      else {
        const ref = db.collection('avisos').doc();
        for (let i = 0; i < L.length; i += 400) { const b = db.batch(); L.slice(i, i + 400).forEach((u) => b.set(ref.collection('to').doc(u.uid), { t: Date.now() })); await b.commit(); }
        const [j, n] = await fetchImgs(base); const b = db.batch(); if (j) b.set(ref.collection('img').doc('janela'), { d: j }); if (n) b.set(ref.collection('img').doc('notif'), { d: n }); b.set(ref, doc); await b.commit();
        AV.push(Object.assign({ id: ref.id }, doc)); avEv[ref.id] = { seen: 0, tap: 0, close: 0, notif: 0 };
        await db.collection('avisosAuto').doc(r.id).update({ sent, count: (r.count || 0) + L.length, lastRun: Date.now() });
      }
      r.sent = sent; r.count = (r.count || 0) + L.length; r.lastRun = Date.now();
      plog('aviso', 'bot', 'mandou automaticamente “' + (base.t || '') + '” para ' + L.length + (L.length === 1 ? ' pessoa' : ' pessoas') + ' (regra: ' + condTxt(r).replace(/<[^>]+>/g, '') + ')');
    } catch (e) { toast('Regra automática não rodou: ' + (e.code || e.message)); }
  }
}
function autoTile() {
  const tpls = AV.filter((a) => !a.auto && !a.teste);
  const form = ruleEdit ? `<div class="flow"><div class="box"><small>1. Quando a pessoa</small><select class="inp sm" id="rCond">${Object.entries(COND).map(([k, c]) => `<option value="${k}" ${ruleEdit.cond === k ? 'selected' : ''}>${c[0].replace(/<[^>]+>/g, '').replace('{n}', 'N')}</option>`).join('')}</select>${COND[ruleEdit.cond][2] ? ` <input class="inp sm" id="rN" type="number" min="1" max="90" value="${ruleEdit.n || COND[ruleEdit.cond][2]}" style="width:70px">` : ''}</div>→
     <div class="box"><small>2. Mandar o aviso (modelo)</small><select class="inp sm" id="rTpl"><option value="">Escolha…</option>${tpls.map((a) => `<option value="${a.id}" ${ruleEdit.tpl === a.id ? 'selected' : ''}>${esc(a.t || '(sem título)')}${a.status !== 'enviado' ? ' (rascunho)' : ''}</option>`).join('')}</select></div>→
     <div class="box"><small>3. Repetir</small><select class="inp sm" id="rRep">${Object.entries(REP).map(([k, [l]]) => `<option value="${k}" ${ruleEdit.rep === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
     <span style="flex:1"></span>${ruleEdit.id ? `<button class="btn" data-rule="del">${li('trash')}Apagar</button>` : ''}<button class="btn" data-rule="cancel">Cancelar</button><button class="btn pri" data-rule="save">Salvar regra</button></div>
     ${tpls.length ? '' : '<div class="note">Para usar de modelo, crie um aviso e salve como rascunho (ou use um já enviado).</div>'}` : `<div class="flow"><span class="note" style="margin:0">Exemplo: quando a pessoa ficar 14 dias sem treinar → mandar “Volta, que a barra sente sua falta” → no máximo 1 vez a cada 30 dias.</span><span style="flex:1"></span><button class="btn pri" data-rule="new">+ Nova regra</button></div>`;
  return `<div class="tile s12"><h3>Avisos automáticos <small>o painel manda sozinho para quem entrar na regra</small></h3>
   ${RULES.map((r) => { const base = AV.find((a) => a.id === r.tpl), w = ruleWho(r).length; return `<div class="rule"><button class="tg2 ${r.on ? '' : 'off'}" data-rtg="${r.id}" aria-label="Ligar ou desligar"></button><div class="when">Quando a pessoa ${condTxt(r)}<small>Manda “${esc(base ? base.t : 'modelo apagado')}” · ${(REP[r.rep] || REP.d30)[0].toLowerCase()}${w ? ' · ' + w + (w === 1 ? ' pessoa entra' : ' pessoas entram') + ' na próxima rodada' : ''}</small></div><span class="pill">${r.on ? (r.count || 0) + ' enviados' : 'desligada'}</span><button class="btn" data-redit="${r.id}">Editar</button></div>`; }).join('')}
   ${form}
   <div class="note">Como funciona sem servidor: as regras rodam quando o painel é aberto ou quando você toca em <b>Atualizar dados</b>. Se ninguém abrir o painel por dias, os avisos esperam. Cada aviso automático fica no ar por 7 dias e aparece na lista abaixo.</div></div>`;
}
async function ruleAction(k, id) {
  if (k === 'new') { ruleEdit = { cond: 'parado', n: 14, tpl: '', rep: 'd30', on: true }; return render(); }
  if (k === 'cancel') { ruleEdit = null; return render(); }
  if (k === 'edit') { ruleEdit = Object.assign({}, RULES.find((r) => r.id === id)); return render(); }
  const save = async (r) => { if (DEMO) { if (!r.id) r.id = 'r' + Date.now(); RULES = RULES.filter((x) => x.id !== r.id).concat(r); return; } const o = Object.assign({}, r); const rid = o.id; delete o.id; if (rid) await db.collection('avisosAuto').doc(rid).set(o); else r.id = (await db.collection('avisosAuto').add(o)).id; RULES = RULES.filter((x) => x.id !== r.id).concat(r); };
  try {
    if (k === 'tg') { const r = RULES.find((x) => x.id === id); r.on = !r.on; await save(r); plog('aviso', 'bot', (r.on ? 'ligou' : 'desligou') + ' a regra automática “' + condTxt(r).replace(/<[^>]+>/g, '') + '”'); render(); if (r.on) { await runAuto(); render(); } return; }
    if (k === 'del') { if (!confirm('Apagar esta regra?')) return; if (!DEMO) await db.collection('avisosAuto').doc(ruleEdit.id).delete(); RULES = RULES.filter((x) => x.id !== ruleEdit.id); plog('aviso', 'trash', 'apagou uma regra automática'); ruleEdit = null; return render(); }
    if (k === 'save') {
      const r = ruleEdit; r.cond = $('#rCond').value; r.tpl = $('#rTpl').value; r.rep = $('#rRep').value; const ni = $('#rN'); r.n = ni ? Math.max(1, Number(ni.value) || COND[r.cond][2]) : 0;
      if (!r.tpl) return toast('Escolha o aviso que vai de modelo.');
      const L = ruleWho(r);
      if (!r.id && r.on && L.length && !confirm(`Ao salvar, ${L.length} ${L.length === 1 ? 'pessoa já entra' : 'pessoas já entram'} na regra e ${L.length === 1 ? 'recebe' : 'recebem'} o aviso agora. Continuar?`)) return;
      r.createdAt = r.createdAt || Date.now(); r.sent = r.sent || {}; r.count = r.count || 0;
      await save(r); plog('aviso', 'bot', (ruleEdit.createdAt === r.createdAt ? 'salvou' : 'criou') + ' a regra automática “' + condTxt(r).replace(/<[^>]+>/g, '') + '”'); ruleEdit = null; render(); await runAuto(); render(); toast('Regra salva');
    }
  } catch (e) { toast('Não deu: ' + (e.code === 'permission-denied' ? 'falta aplicar a regra v5 do Firestore.' : e.code || e.message)); }
}
function bindExtras() {
  bindUpd();
  document.querySelectorAll('[data-logf]').forEach((b) => (b.onclick = () => { logFl = b.dataset.logf; render(); }));
  document.querySelectorAll('[data-wa]').forEach((b) => (b.onclick = waModal));
  document.querySelectorAll('[data-pres]').forEach((b) => (b.onclick = presOpen));
  document.querySelectorAll('[data-sel]').forEach((b) => (b.onclick = () => selAction(b.dataset.sel)));
  document.querySelectorAll('[data-rule]').forEach((b) => (b.onclick = () => ruleAction(b.dataset.rule)));
  document.querySelectorAll('[data-redit]').forEach((b) => (b.onclick = () => ruleAction('edit', b.dataset.redit)));
  document.querySelectorAll('[data-rtg]').forEach((b) => (b.onclick = () => ruleAction('tg', b.dataset.rtg)));
  const rc = $('#rCond'); if (rc) rc.onchange = () => { ruleEdit.cond = rc.value; ruleEdit.n = COND[rc.value][2]; ruleEdit.tpl = ($('#rTpl') || {}).value || ruleEdit.tpl; ruleEdit.rep = rc.value === 'versao' ? 'versao' : rc.value === 'mes' ? 'mes' : rc.value === 'novo' ? 'uma' : 'd30'; render(); };
}

// ---------- início ----------
if (DEMO) { me = { email: OWNER, displayName: 'Ricardo' }; role = 'admin'; demoData(); render(); }
else {
  firebase.initializeApp({ apiKey: 'AIzaSyCQ9vXmqoswdzpHjUy32XlH1rhjzhdo5Ww', authDomain: 'gravity-app-241d8.firebaseapp.com', projectId: 'gravity-app-241d8', appId: '1:966186252453:web:ba6b476625f56a13f8f54c' });
  auth = firebase.auth(); db = firebase.firestore();
  loginView('');
  auth.onAuthStateChanged(async (u) => { if (!u) return loginView(''); me = u; await load(); });
}

// ====================== ACADEMIAS E MURAL (v0.60, item 40 fase 1, 15/12) ======================
// O dono cria a academia (nome + código de entrada), liga/desliga o mural, comentários, "só instrutores postam" e
// "aprovar antes"; vê os membros (aprovar, instrutor, bloquear) e a fila de denúncias (remover o post ou manter).
// Firestore: gyms/{g}, gyms/{g}/members/{uid}, gyms/{g}/posts/{id}, gyms/{g}/reports/{id} (regra v7, docs/COWORK-REGRA-PAINEL.md).
var gyCode = (n) => (String(n || 'GYM').normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 5) || 'GYM') + '-' + String(1000 + Math.floor(Math.random() * 9000));
async function loadGyms() {
  if (gyLoading) return; gyLoading = true;
  if (DEMO) {
    GY = [{ id: 'g2', nome: 'Gaviões', code: 'GAVI-3307', on: true, comments: true, onlyInst: false, approve: true, at: Date.now() - 864e5 * 21, members: [], posts7: 41, reports: [] }, { id: 'g1', nome: 'Iromberg', code: 'IROM-4821', on: true, comments: true, onlyInst: false, approve: true, at: Date.now() - 864e5 * 9,
      members: [{ uid: 'a', nome: 'Carla', role: 'instrutor', status: 'ok' }, { uid: 'b', nome: 'Rafael', role: 'aluno', status: 'ok' }, { uid: 'c', nome: 'Juliana', role: 'aluno', status: 'ok' }, { uid: 'd', nome: 'Pedro', role: 'aluno', status: 'aguardando' }],
      posts7: 23, reports: [{ id: 'r1', post: 'p9', autor: 'b', txt: 'Quem ainda usa esse aparelho velho...', why: 'Ofensivo ou desrespeitoso', at: Date.now() - 3 * 36e5 }] }];
    gyLoading = false; return;
  }
  try {
    const snap = await db.collection('gyms').get();
    GY = await Promise.all(snap.docs.map(async (d) => {
      const g = Object.assign({ id: d.id }, d.data());
      try { g.members = (await d.ref.collection('members').get()).docs.map((m) => Object.assign({ uid: m.id }, m.data())); } catch (e) { g.members = []; }
      try { g.reports = (await d.ref.collection('reports').get()).docs.map((x) => Object.assign({ id: x.id }, x.data())); } catch (e) { g.reports = []; }
      try { g.posts7 = (await d.ref.collection('posts').where('at', '>', Date.now() - 7 * 864e5).get()).size; } catch (e) { g.posts7 = 0; }
      return g;
    }));
  } catch (e) { GY = []; errs.push('Academias: falta aplicar a regra v7 do Firestore (coleção gyms, docs/COWORK-REGRA-PAINEL.md).'); }
  gyLoading = false; render();
}
function academias() {
  if (role !== 'admin') return '<div class="tile s12"><div class="empty">Só o dono gerencia as academias.</div></div>';
  if (!GY) { loadGyms().then(() => DEMO && render()); return '<div class="tile s12"><div class="empty">Carregando academias…</div></div>'; }
  const sw = (g, k, l) => `<button class="avsw" data-gsw="${g.id}" data-k="${k}"><span class="tg3 ${g[k] !== false && (k === 'on' || k === 'comments' ? true : g[k]) ? 'on' : ''}"></span>${l}</button>`;
  const ST = { ok: 'com acesso', aguardando: 'aguardando', bloqueado: 'bloqueado' };
  return `${errs.filter((e) => e.startsWith('Academias')).map((e) => `<div class="banner">${esc(e)}</div>`).join('')}<div class="bento">
   <div class="tile s12 hero"><div class="eyebrow">Mural da academia</div><h2>A comunidade de cada academia</h2><p>Crie a academia e passe o <b>código de entrada</b> para a recepção. O aluno abre <b>Progresso › Explorar › Mural</b> no app, digita o código e participa: posta o treino, reage e comenta. Aqui você aprova membros, dá o selo de instrutor e cuida das denúncias.</p></div>
   <div class="tile s12"><h3>Nova academia</h3><div class="add"><input class="inp" id="gyn" placeholder="Nome da academia" value="${esc(gyName)}" autocomplete="off"><button class="btn pri" id="gyadd" style="padding:12px 18px;font-size:14px"${gyBusy ? ' disabled' : ''}>Criar academia</button></div>
    <div class="note">O código é gerado na hora (ex.: IRON-4821). Novos membros entram já aprovados ou aguardando você aprovar, conforme a chave "Aprovar antes".</div></div>
   ${GY.length ? GY.map((g) => { const M = g.members || [], ok = M.filter((m) => m.status === 'ok').length, wait = M.filter((m) => m.status === 'aguardando'), R = g.reports || [];
     return `<div class="tile s12"><h3>${esc(g.nome)} <small>código <b style="letter-spacing:1px;color:var(--g2)">${esc(g.code)}</b> · ${ok} ${ok === 1 ? 'membro' : 'membros'} · ${g.posts7 || 0} posts em 7 dias${R.length ? ' · <b style="color:var(--erp-danger,#fa8d70)">' + R.length + ' denúncia' + (R.length > 1 ? 's' : '') + '</b>' : ''}</small></h3>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">${sw(g, 'on', 'Mural ligado')}${sw(g, 'comments', 'Comentários')}${sw(g, 'onlyInst', 'Só instrutores postam')}${sw(g, 'approve', 'Aprovar antes')}<button class="btn" data-gcopy="${esc(g.code)}">Copiar código</button><button class="btn" data-gopen="${g.id}">${gyOpen === g.id ? 'Fechar membros' : 'Membros' + (wait.length ? ' (' + wait.length + ' aguardando)' : '')}</button></div>
      ${R.length ? `<div class="pnote"><b>Denúncias</b></div>${R.map((x) => `<div class="pr"><span class="av" style="background:#7a3b2b">!</span><div><b>${esc(x.why || 'Denúncia')}</b><small>"${esc((x.txt || '').slice(0, 90))}" · autor ${esc(((M.find((m) => m.uid === x.autor) || {}).nome) || x.autor || '?')}</small></div><button class="btn" data-grm="${g.id}" data-r="${x.id}" data-post="${esc(x.post)}">Remover post</button><button class="btn" data-gkeep="${g.id}" data-r="${x.id}">Manter</button><span></span></div>`).join('')}` : ''}
      ${gyOpen === g.id ? `<table class="avt"><tr><th>Membro</th><th>Situação</th><th>Selo</th><th></th></tr>${M.map((m) => `<tr><td><b>${esc(m.nome || m.uid)}</b></td><td>${ST[m.status] || esc(m.status)}</td><td>${m.role === 'instrutor' ? 'Instrutor(a)' : 'Aluno'}</td><td class="tact">
        ${m.status !== 'ok' ? `<button class="btn" data-gm="${g.id}" data-u="${m.uid}" data-set="status:ok">${m.status === 'aguardando' ? 'Aprovar' : 'Devolver acesso'}</button>` : `<button class="btn" data-gm="${g.id}" data-u="${m.uid}" data-set="status:bloqueado">Bloquear</button>`}
        <button class="btn" data-gm="${g.id}" data-u="${m.uid}" data-set="role:${m.role === 'instrutor' ? 'aluno' : 'instrutor'}">${m.role === 'instrutor' ? 'Tirar selo' : 'Dar selo'}</button></td></tr>`).join('') || '<tr><td colspan="4" class="empty">Ninguém entrou ainda.</td></tr>'}</table>` : ''}</div>`; }).join('') : '<div class="tile s12"><div class="empty">Nenhuma academia ainda. Crie a primeira acima.</div></div>'}</div>`;
}
function bindGyms() {
  const gid = (id) => GY.find((g) => g.id === id);
  const gref = (id) => db.collection('gyms').doc(id);
  const ok = (e) => toast('Não deu: ' + (e.code === 'permission-denied' ? 'falta aplicar a regra v7 do Firestore (academias).' : e.code || e.message));
  const n = $('#gyn'); if (n) n.oninput = () => { gyName = n.value; };
  const add = $('#gyadd'); if (add) add.onclick = async () => {
    const nome = gyName.trim(); if (nome.length < 3) return toast('Digite o nome da academia');
    const g = { nome, code: gyCode(nome), on: true, comments: true, onlyInst: false, approve: true, at: Date.now(), by: me.email };
    gyBusy = true; render();
    try { if (!DEMO) { const r = await db.collection('gyms').add(g); g.id = r.id; } else g.id = 'g' + Date.now(); } catch (e) { gyBusy = false; render(); return ok(e); }
    GY.unshift(Object.assign(g, { members: [], reports: [], posts7: 0 })); gyName = ''; gyBusy = false; plog('acesso', 'plus', 'criou a academia ' + nome + ' (' + g.code + ')'); render(); toast('Academia criada · código ' + g.code);
  };
  document.querySelectorAll('[data-gsw]').forEach((b) => (b.onclick = async () => {
    const g = gid(b.dataset.gsw), k = b.dataset.k, cur = k === 'on' || k === 'comments' ? g[k] !== false : !!g[k], v = !cur;
    try { if (!DEMO) await gref(g.id).update({ [k]: v }); } catch (e) { return ok(e); }
    g[k] = v; render();
  }));
  document.querySelectorAll('[data-gcopy]').forEach((b) => (b.onclick = () => { try { navigator.clipboard.writeText(b.dataset.gcopy); toast('Código copiado: ' + b.dataset.gcopy); } catch (e) { toast(b.dataset.gcopy); } }));
  document.querySelectorAll('[data-gopen]').forEach((b) => (b.onclick = () => { gyOpen = gyOpen === b.dataset.gopen ? null : b.dataset.gopen; render(); }));
  document.querySelectorAll('[data-gm]').forEach((b) => (b.onclick = async () => {
    const g = gid(b.dataset.gm), m = (g.members || []).find((x) => x.uid === b.dataset.u), [k, v] = b.dataset.set.split(':');
    try { if (!DEMO) await gref(g.id).collection('members').doc(m.uid).update({ [k]: v }); } catch (e) { return ok(e); }
    m[k] = v; render();
  }));
  document.querySelectorAll('[data-grm]').forEach((b) => (b.onclick = async () => {
    if (!confirm('Remover este post do mural?')) return;
    const g = gid(b.dataset.grm);
    try { if (!DEMO) { await gref(g.id).collection('posts').doc(b.dataset.post).delete(); await gref(g.id).collection('reports').doc(b.dataset.r).delete(); } } catch (e) { return ok(e); }
    g.reports = g.reports.filter((x) => x.id !== b.dataset.r); plog('acesso', 'trash', 'removeu um post denunciado em ' + g.nome); render(); toast('Post removido');
  }));
  document.querySelectorAll('[data-gkeep]').forEach((b) => (b.onclick = async () => {
    const g = gid(b.dataset.gkeep);
    try { if (!DEMO) await gref(g.id).collection('reports').doc(b.dataset.r).delete(); } catch (e) { return ok(e); }
    g.reports = g.reports.filter((x) => x.id !== b.dataset.r); render(); toast('Denúncia arquivada; o post continua');
  }));
}

// ====================== ERP · ESQUELETO (v0.64, 17/12) ======================
// O painel do dono vira a base do ERP/CRM do ecossistema. Mesmo sistema para os sócios (visão Sinapse, todas as
// academias) e para cada academia (só os próprios dados), mudando só os serviços ligados e o perfil de quem entra.
// O que já existia foi para "Marketing e Dados". Módulos novos começam como páginas de esqueleto (o que vai ter).
function erpCtx() { return erpCtxId && GY ? GY.find((g) => g.id === erpCtxId) || null : null; }
function erpTitle(k) { const g = erpGroupOf(k), lb = g && (g.sub.find(x => x[0] === k) || [])[1]; return lb || (ERP_SPEC[k] || [k])[0] || k; }
function erpGroupOf(k) { return ERP_MENU.find((g) => g.sub.some(([s]) => s === k)); }
function erpVisible(g, allowed) {
  const ctx = erpCtx();
  if (g.only === 'sinapse' && (ctx || role !== 'admin')) return [];
  if (ctx && g.svc && ctx.services && ctx.services[g.svc] === false) return [];
  return g.sub.filter(([k]) => (NAVS.some(([n]) => n === k) ? allowed.has(k) : true));
}
function erpNav(allowed) {
  const cur = erpGroupOf(page); if (erpOpen == null && cur) erpOpen = cur.k;
  return `<div class="erp-nav">${ERP_MENU.map((g) => { const subs = erpVisible(g, allowed); if (!subs.length) return '';
    const on = erpOpen === g.k, has = cur && cur.k === g.k;
    return `<div class="erp-g${on ? ' open' : ''}${has ? ' has' : ''}"><a class="erp-gh" data-erpg="${g.k}">${svgI(g.ic)}<span>${g.l}</span><i class="erp-ch">${svgI('chev')}</i></a>
      ${on ? `<div class="erp-sub">${subs.map(([k, l]) => `<a class="${page === k ? 'on' : ''}" data-p="${k}"><span>${l}</span>${NAVS.some(([n]) => n === k) ? badge(k) : ['servicos', 'perfis'].includes(k) || (typeof ERP_PAGES !== 'undefined' && ERP_PAGES[k]) ? '' : `<em class="erp-soon">em breve</em>`}</a>`).join('')}</div>` : ''}</div>`; }).join('')}</div>`;
}
function erpCtxPicker() {
  if (role !== 'admin') return '';
  if (!GY && !gyLoading) loadGyms();
  const L = GY || [];
  return `<label class="erp-ctx" title="Ver como Sinapse ou como uma academia"><select data-erpctx>${[`<option value="">Sinapse · todas as academias</option>`].concat(L.map((g) => `<option value="${g.id}"${g.id === erpCtxId ? ' selected' : ''}>${esc(g.nome)}</option>`)).join('')}</select></label>`;
}
function erpStub(k) {
  const g = erpGroupOf(k), ctx = erpCtx(), lb = g && (g.sub.find(x => x[0] === k) || [])[1], sp0 = ERP_SPEC[k] || ['', 'Módulo do ERP.'], sp = [lb || sp0[0] || k, sp0[1]];
  return `<div class="bento"><div class="tile s12 hero"><div class="eyebrow">${esc(g ? g.l : 'ERP')} · em construção</div><h2>${esc(sp[0])}</h2><p>${esc(sp[1])}</p>
    <div class="erp-note">${ctx ? `Vendo como <b>${esc(ctx.nome)}</b>: aqui vão aparecer só os dados desta academia.` : 'Vendo como <b>Sinapse</b>: aqui vai aparecer o total de todas as academias, com filtro por academia.'}</div></div>
    <div class="tile s12"><h3>Esqueleto do ERP</h3><div class="note" style="margin-top:0">Esta tela já tem lugar no menu e nas permissões. O conteúdo entra em fases: 1) Alunos e CRM, Planos e contratos, Cobrança recorrente · 2) Catraca e acesso, Wellhub e TotalPass, Agenda · 3) Fiscal, DRE, Equipe e comissões · 4) Retenção avançada e Rede.</div></div></div>`;
}
var ERP_ROLES = [
  ['socio', 'Sócio (total)', 'Sinapse'], ['socio-ss', 'Sócio sem saúde', 'Sinapse'], ['suporte', 'Suporte', 'Sinapse'],
  ['dono', 'Dono da academia', 'Academia'], ['gerente', 'Gerente', 'Academia'], ['recepcao', 'Recepção', 'Academia'], ['financeiro', 'Financeiro', 'Academia'], ['professor', 'Professor', 'Academia'], ['nutri', 'Nutricionista', 'Academia'],
];
var ERP_ACCESS = { // módulo → perfis com acesso (proposta inicial; o dono da academia ajusta por pessoa)
  'g-inicio': 'socio socio-ss suporte dono gerente recepcao financeiro professor nutri', 'g-alunos': 'socio socio-ss suporte dono gerente recepcao professor', 'g-planos': 'socio suporte dono gerente recepcao financeiro',
  'g-fin': 'socio dono gerente financeiro', 'g-recep': 'socio suporte dono gerente recepcao', 'g-agenda': 'socio suporte dono gerente recepcao professor nutri', 'g-treino': 'socio socio-ss dono gerente professor',
  'g-nutri': 'socio dono nutri', 'g-mkt': 'socio socio-ss dono gerente', 'g-loja': 'socio dono gerente recepcao', 'g-equipe': 'socio dono gerente', 'g-compras': 'socio dono gerente financeiro', 'g-patri': 'socio suporte dono gerente recepcao professor', 'g-docs': 'socio dono gerente recepcao financeiro', 'g-eco': 'socio', 'g-config': 'socio dono',
};
function erpPerfis() {
  return `<div class="bento"><div class="tile s12 hero"><div class="eyebrow">Equipe · permissões</div><h2>Perfis e permissões</h2><p>Quem entra vê só os menus do seu perfil. Proposta inicial: o <b>dono da academia</b> vê tudo da academia e pode liberar mais telas para alguém de confiança; dados de <b>saúde</b> só para quem tem permissão. Ainda não aplicado: hoje o painel usa os níveis de acesso dos sócios.</p></div>
    <div class="tile s12" style="overflow:auto"><table class="avt erp-mx"><tr><th>Módulo</th>${ERP_ROLES.map(([k, l, t]) => `<th title="${t}">${l}<small>${t}</small></th>`).join('')}</tr>
      ${ERP_MENU.map((g) => `<tr><td><b>${g.l}</b></td>${ERP_ROLES.map(([k]) => `<td class="c">${(ERP_ACCESS[g.k] || '').split(' ').includes(k) ? '<span class="erp-y">✓</span>' : '<span class="erp-n">–</span>'}</td>`).join('')}</tr>`).join('')}</table></div></div>`;
}
function erpServicos() {
  if (role !== 'admin') return '<div class="tile s12"><div class="empty">Só os sócios administradores ligam serviços.</div></div>';
  if (!GY) { if (!gyLoading) loadGyms(); return '<div class="tile s12"><div class="empty">Carregando academias…</div></div>'; }
  return `<div class="bento"><div class="tile s12 hero"><div class="eyebrow">Ecossistema</div><h2>Serviços por academia</h2><p>Ligue ou desligue os módulos de cada academia. O painel e o app da academia mostram só o que está ligado. Os módulos básicos (Início, Alunos, Planos, Financeiro, Equipe, Configurações) vêm sempre.</p></div>
    <div class="tile s12" style="overflow:auto">${GY.length ? `<table class="avt erp-mx"><tr><th>Academia</th>${ERP_SVC.map(([, l]) => `<th>${l}</th>`).join('')}</tr>
      ${GY.map((g) => `<tr><td><b>${esc(g.nome)}</b><small style="display:block;color:var(--t4)">${esc(g.code || '')}</small></td>${ERP_SVC.map(([k]) => { const on = !g.services || g.services[k] !== false;
        return `<td class="c"><button class="avsw" data-erpsvc="${g.id}" data-k="${k}" title="${on ? 'Ligado' : 'Desligado'}"><span class="tg3 ${on ? 'on' : ''}"></span></button></td>`; }).join('')}</tr>`).join('')}</table>` : '<div class="empty">Nenhuma academia ainda. Crie em Ecossistema › Academias e mural.</div>'}</div></div>`;
}
function bindErp() {
  document.querySelectorAll('[data-erpg]').forEach((b) => (b.onclick = () => { const k = b.dataset.erpg; erpOpen = erpOpen === k ? '' : k; const g = ERP_MENU.find((x) => x.k === k); if (erpOpen && g && g.sub.length === 1) page = g.sub[0][0]; render(); }));
  const sel = document.querySelector('[data-erpctx]'); if (sel) sel.onchange = () => { erpCtxId = sel.value; try { localStorage.setItem('gp-erp-ctx', erpCtxId); } catch (e) { /* ignora */ } const g = erpGroupOf(page); if (erpCtx() && g && g.only === 'sinapse') page = 'inicio'; render(); };
  document.querySelectorAll('[data-erpsvc]').forEach((b) => (b.onclick = async () => {
    const g = GY.find((x) => x.id === b.dataset.erpsvc), k = b.dataset.k; g.services = g.services || {}; const v = g.services[k] === false;
    try { if (!DEMO) await db.collection('gyms').doc(g.id).update({ ['services.' + k]: v }); } catch (e) { return toast('Não deu: ' + (e.code === 'permission-denied' ? 'sem permissão no Firestore.' : e.code || e.message)); }
    g.services[k] = v; plog('acesso', 'swap', (v ? 'ligou ' : 'desligou ') + k + ' em ' + g.nome); render();
  }));
  const tg = document.querySelector('[data-erpmenu]'); if (tg) tg.onclick = () => document.body.classList.toggle('erp-menu-open');
}
