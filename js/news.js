// Novidades de cada versão: usadas no aviso de versão nova e no "O que há de novo".
// A primeira entrada é a versão deste app. plat: 'android', 'web' (iPhone/navegador) ou omitido (os dois).
// go: atalho do botão "Ver agora" (ver GO abaixo).
(function () {
  'use strict';
  const CHANGELOG = [
    { v: '0.65.0', date: '2026-12-17', items: [
      { icon: 'check', t: 'Melhorias internas', d: 'Mais preparação para as academias parceiras. Nada muda no seu treino.' },
    ] },
    { v: '0.64.0', date: '2026-12-17', items: [
      { icon: 'check', t: 'Melhorias internas', d: 'Ajustes nos bastidores para preparar a gestão das academias parceiras. Nada muda no seu treino.' },
    ] },
    { v: '0.63.0', date: '2026-12-16', items: [
      { icon: 'upload', t: 'Importe sua ficha do Excel ou PDF', d: 'Em Planos › Importar treino, escolha a planilha do Excel, o CSV ou o PDF que seu personal mandou. O app lê sem internet, mostra a prévia do plano e você confere antes de salvar.' },
      { icon: 'check', t: 'Entende fichas de verdade', d: 'Treinos lado a lado, 4x12, pirâmide 4x20.15.12.10, falha, bi-set com "+", drop-set, rest-pause, descanso e dias da semana.' },
    ] },
    { v: '0.62.0', date: '2026-12-16', items: [
      { icon: 'upload', t: 'Importar planilha ficou mais fácil', d: 'Quando a planilha tem exercícios que o app não conhece, ele sugere os músculos pelo parecido. Aceite todas as sugestões de uma vez ou confira um por um, tocando no músculo direto no corpo.' },
      { icon: 'check', t: 'Coluna "grupo" mais certeira', d: 'O bi-set só é montado quando a coluna se chama exatamente "grupo".' },
    ] },
    { v: '0.61.0', date: '2026-12-15', items: [
      { icon: 'cart', t: 'Loja com fotos', d: 'A prévia da Loja Gravity ganhou fotos dos produtos. Os pagamentos ainda estão sendo implantados.' },
    ] },
    { v: '0.60.0', date: '2026-12-15', items: [
      { icon: 'kettle', t: 'Treinos de CrossFit', d: 'WODs nos formatos AMRAP, EMOM, For Time e Tabata, com cronômetro de cada formato, versão completa ou adaptada e histórico dos seus resultados. Monte também o seu WOD. Em Planos › Criar novo plano ou Progresso › Explorar.' },
      { icon: 'users', t: 'Mural da academia', d: 'Entre com o código da sua academia e poste seus treinos, reaja e comente os da galera. Em Progresso › Explorar › Mural.' },
      { icon: 'bolt', t: 'Progresso por objetivo e Recuperação', d: 'Cartões separados de força e de explosão, e uma tela de recuperação com sono, energia e dados do relógio, sem nota de prontidão.' },
      { icon: 'cart', t: 'Loja Gravity (em breve)', d: 'Uma prévia da loja com suplementos, acessórios e roupas. Os pagamentos ainda estão sendo implantados.' },
    ] },
    { v: '0.59.0', date: '2026-12-07', items: [
      { icon: 'sparkle', t: 'Botão surpresa', d: 'De vez em quando, numa ação especial, uma bolinha sobe pela tela. Se tocar a tempo, ganha a surpresa. Ela aparece uma única vez: se passar, não volta.', main: true },
    ] },
    { v: '0.58.0', date: '2026-12-04', items: [
      { icon: 'bell', t: 'Avisos do Gravity', d: 'Recados, desafios e novidades aparecem numa janela ao abrir o app e, no Android, também como notificação. Escolha o que receber em Configurações › Seus dados.', main: true },
      { icon: 'info', t: 'Ofertas só se você quiser', d: 'Promoções do Gravity e de parceiros só chegam se você ligar "Receber ofertas e publicidade". Vem desligado. Política de Privacidade 1.3.' },
    ] },
    { v: '0.57.0', date: '2026-12-04', items: [
      { icon: 'download', t: 'Backup com conferência', d: 'Em Configurações › Seus dados, o backup mostra o andamento, o horário, o que foi conferido (treinos, planos, medidas, fotos) e onde ficou. Se der erro, diz o motivo e deixa tentar de novo.', main: true },
      { icon: 'upload', t: 'Nuvem conferida', d: 'Com a Conta Gravity, cada envio é lido de volta do servidor e conferido. Use "Sincronizar agora" para enviar na hora.' },
    ] },
    { v: '0.56.1', date: '2026-12-04', items: [
      { icon: 'bolt', t: 'Nível de poder até 8.001', d: 'O topo do nível de poder agora é 8.001, igual ao da abertura.', main: true, go: 'power' },
      { icon: 'check', t: 'Correções', d: 'A foto do perfil não fica mais esticada em nenhuma tela, e o resumo de uso volta a ser enviado normalmente.' },
    ] },
    { v: '0.56.0', date: '2026-12-03', items: [
      { icon: 'sparkle', t: 'Necrotério, Extrato e Resumo sempre à mão', d: 'Em Progresso › Explorar, três atalhos novos: Necrotério, Extrato de Desculpas e Resumo do mês. O Necrotério agora usa o boneco realista.', main: true, go: 'explore' },
      { icon: 'play', t: 'Linha do tempo das fotos', d: 'Em Corpo › Fotos, veja as fotos de uma posição passando em sequência, com data e peso.', go: 'body' },
      { icon: 'lock', t: 'Privacidade das fotos', d: 'Deixe as fotos borradas até tocar ou esconda da tela Corpo. No cadeado da galeria ou em Configurações › Seus dados.' },
      { icon: 'info', t: 'Política de Privacidade 1.2', d: 'Mais detalhes do treino ajudam a melhorar o Gravity, e sócios da Mercado de Quintal podem ver o resumo (alguns sem o seu nome). Você escolhe o que compartilhar em Configurações › Seus dados.' },
    ] },
    { v: '0.55.1', date: '2026-11-29', items: [
      { icon: 'minus', t: 'Excluir várias séries', d: 'No treino, segure uma série para selecionar várias e excluir de uma vez (com desfazer).', main: true },
      { icon: 'download', t: 'Atualização no iPhone mais segura', d: 'A versão nova instala mesmo com a internet instável.' },
    ] },
    { v: '0.55.0', date: '2026-11-27', items: [
      { icon: 'minus', t: 'Excluir séries', d: 'No treino, deslize a série para a esquerda para excluir (com desfazer). No fim do exercício, escolha se vale só hoje ou fica no plano.', main: true },
      { icon: 'info', t: 'Você escolhe o que compartilhar', d: 'Em Configurações › Seus dados: compartilhar dados de treino e, só se quiser, dados de saúde para ajudar a melhorar o Gravity. Política de Privacidade 1.1.' },
    ] },
    { v: '0.54.0', date: '2026-11-23', items: [
      { icon: 'camera', t: 'Fotos de progresso', d: 'Galeria por posição, escolha a foto “antes”, apague várias de uma vez, mude data e posição e gere a imagem antes e depois para postar (dá para esconder o rosto).', main: true, go: 'body' },
      { icon: 'alert', t: 'Necrotério Muscular', d: 'Em Músculos › Necrotério: o boneco afina nos músculos esquecidos. Toque na ficha e ressuscite com um exercício no próximo treino.' },
      { icon: 'download', t: 'Fotos no backup', d: 'Mais espaço para as fotos e opção de incluí-las no backup em Configurações › Seus dados.' },
    ] },
    { v: '0.53.1', date: '2026-11-23', items: [
      { icon: 'dumbbell', t: 'Carga com − e +', d: 'Na hora de digitar a carga, use − e + (segure para ir mais rápido) e veja a barra crescer e envergar.', main: true },
      { icon: 'check', t: 'Nada escondido', d: 'O cronômetro de descanso e o aviso de treino não cobrem mais os botões no fim das telas.' },
      { icon: 'trophy', t: 'Plano concluído', d: 'Quando o plano termina, um cartão oferece repetir ou criar o próximo. E a sequência de semanas agora é a mesma em todo o app.' },
    ] },
    { v: '0.53.0', date: '2026-11-22', items: [
      { icon: 'trophy', t: 'Extrato de Desculpas', d: 'Faltou no treino? O app pergunta o motivo no dia seguinte. No começo do mês, chega o seu extrato em stories para compartilhar: desculpa favorita, custo por treino e veredito.', main: true },
      { icon: 'weight', t: 'Quanto custa cada treino', d: 'Informe a mensalidade, Wellhub (Gympass) ou TotalPass e veja quanto saiu cada treino no Resumo do mês. Em Configurações › Treino.' },
    ] },
    { v: '0.52.1', date: '2026-11-22', items: [
      { icon: 'dumbbell', t: 'Barra que enverga', d: 'Ao digitar a carga, o app mostra a barra inteira e quantos kg vão de cada lado. Quanto mais peso, mais ela enverga.', main: true },
      { icon: 'sparkle', t: 'Miniaturas maiores', d: 'As ilustrações novas aparecem maiores nas listas de exercícios.' },
    ] },
    { v: '0.52.0', date: '2026-11-22', items: [
      { icon: 'trophy', t: 'Pontos fracos', d: 'O app olha suas últimas 6 semanas, mostra o que está para trás e reforça no seu plano. Em Planos › Criar novo plano.', main: true },
      { icon: 'plus', t: 'Fortalecer região', d: 'Joelho, ombro, lombar, pescoço e mais: exercícios baseados em diretrizes de fisioterapia, como bloco opcional no treino. Se uma região doer 2 vezes, o app sugere.' },
      { icon: 'sparkle', t: 'Temas novos', d: '"Sangue do inimigo" (vermelho) e "Pai de planta" (verde) no lugar de Galáxia e Titânio.', go: 'theme' },
      { icon: 'dumbbell', t: '61 exercícios com imagem nova', d: 'Ilustrações de bancos abertos, com os créditos em Configurações › App.' },
    ] },
    { v: '0.51.1', date: '2026-11-21', items: [
      { icon: 'note', t: 'Termos e Privacidade atualizados', d: 'O Gravity agora é oferecido pela Mercado de Quintal. Os textos estão em Configurações › App › Informações e no site gravityapp.com.br.' },
    ] },
    { v: '0.51.0', date: '2026-11-17', items: [
      { icon: 'target', t: 'Plano Longevidade 60+', d: 'Força, equilíbrio e potência para o dia a dia, em 2 ou 3 dias por semana, com aquecimento e descanso maior. Está em Planos › Criar novo plano › Modelo pronto.', main: true },
      { icon: 'dumbbell', t: '2 exercícios novos', d: 'Sentar e levantar da cadeira e Caminhada calcanhar-ponta (contada em passos).' },
    ] },
    { v: '0.50.0', date: '2026-11-17', items: [
      { icon: 'check', t: 'Conta Gravity', d: 'Entre com Google ou e-mail e seus treinos ficam guardados na nuvem: se trocar de celular, é só entrar e tudo volta. Fotos de progresso nunca sobem.', main: true },
      { icon: 'repeat', t: 'Sincronização', d: 'Em Perfil › Conta Gravity você sincroniza, traz da nuvem, sai ou exclui a conta quando quiser.' },
      { icon: 'play', t: 'Movimento na página do exercício', d: 'A foto do topo agora mostra o movimento, como no treino.' },
    ] },
    { v: '0.49.2', date: '2026-11-17', items: [
      { icon: 'dumbbell', t: '11 exercícios com foto nova', d: 'Elevação do tibial, Supino Larsen, Desenvolvimento Z, Encolhimento Kelso, V-squat, Agachamento com barra de segurança, Wall ball, Stir the pot, Escada vertical, Multi-hip e Puxar trenó com corda ganharam imagem com o movimento.' },
    ] },
    { v: '0.49.1', date: '2026-11-16', items: [
      { icon: 'dumbbell', t: 'Agachamento pêndulo com foto', d: 'O agachamento pêndulo ganhou imagem com o movimento. Mais exercícios sem foto vão ganhar a sua nas próximas versões.' },
    ] },
    { v: '0.49.0', date: '2026-11-16', items: [
      { icon: 'note', t: 'Sugestões e problemas', d: 'Tem uma ideia, achou um problema ou quer elogiar? Em Configurações › App, toque em Sugestões e problemas. Leva menos de 1 minuto.', main: true },
    ] },
    { v: '0.48.0', date: '2026-11-16', items: [
      { icon: 'gear', t: 'Configurações novas', d: 'Busca, atalhos para Descanso, Carga e Lembrete, e cada assunto na sua tela: Treino, Aparência, Voz, Lembretes, App e Seus dados.', main: true, go: 'theme' },
      { icon: 'trophy', t: 'Seu perfil', d: 'Toque na sua foto na tela inicial: nível, poder, sequência, plano atual e seus marcos. Em Editar perfil, nome, nascimento, altura, peso e objetivo.' },
      { icon: 'skip', t: 'Pular ou finalizar exercício', d: 'No fim das séries, pule o exercício ou finalize de uma vez. Dá para desfazer.' },
      { icon: 'flame', t: 'Técnicas no treino', d: 'Dá para tirar a técnica avançada no meio do treino, só hoje ou também do plano. E o "Como foi essa série?" agora espera o último drop.' },
    ] },
    { v: '0.47.0', date: '2026-11-13', items: [
      { icon: 'check', t: 'Série feita em destaque', d: 'Ao marcar a série, o ✓ e o número ficam cheios na cor do tema e a carga e as reps dela ficam apagadas: as séries que faltam aparecem primeiro.', main: true },
      { icon: 'sparkle', t: 'Todos os temas sem contorno', d: 'Galáxia, Titânio, Azul, Luana e Atelier também ficaram sem contorno nos quadros e botões, como o Dourado.', go: 'theme' },
    ] },
    { v: '0.46.0', date: '2026-11-13', items: [
      { icon: 'sparkle', t: 'Dourado novo', d: 'O tema Dourado ganhou um amarelo mais forte e ficou sem contorno nos quadros e botões: a tela ficou mais limpa.', main: true, go: 'theme' },
      { icon: 'dumbbell', t: 'Exercícios por músculo', d: 'A aba Exercícios abre nos músculos. Em cada um, filtros por aparelho e o que já está no seu plano. A ficha ganhou foto grande, abas e o erro mais comum de cada exercício.' },
      { icon: 'edit', t: 'Editar plano e treino', d: 'Telas novas para montar o plano: equilíbrio por músculo, dias de cada treino, técnica avançada com prévia de como fica e grade numerada para adicionar exercícios.' },
      { icon: 'chart', t: 'Progresso e Corpo', d: 'Destaques de recordes e sequência, Histórico novo, metas de peso, lembrete para se pesar e câmera com guia para as fotos de progresso.' },
    ] },
    { v: '0.45.0', date: '2026-11-13', items: [
      { icon: 'play', t: 'Treinar de cara nova', d: 'A tela do treino ganhou foto de capa, os atalhos lado a lado e o botão Começar grande. Depois do treino ela mostra os números do dia, os recordes e o próximo treino.', main: true },
      { icon: 'timer', t: 'Pouco tempo e descanso', d: 'Arraste a régua até o tempo que você tem e veja quantas séries ficam. O descanso virou uma barra que enche, com a próxima série e os botões −15, +15 e Pular.' },
      { icon: 'sparkle', t: 'Avisos mais claros', d: 'Um aviso por vez em cada exercício. Na hora de subir a carga, toque em Aplicar: a carga nova entra nas séries que faltam.' },
      { icon: 'check', t: 'Como você está? em um toque', d: 'Escolha entre Cansado, Normal e Ótimo. O app só pergunta uma vez por dia.' },
      { icon: 'trophy', t: 'Comemoração nova', d: 'No fim do treino, uma tela cheia com os números, os recordes e o botão Compartilhar. Aquecer, Trocar, Metrônomo, Nota fixa e Dor também ficaram mais rápidos de usar.' },
    ] },
    { v: '0.44.0', date: '2026-11-12', items: [
      { icon: 'plans', t: 'Planos mais simples', d: 'A aba Planos abre direto no seu plano: semana atual, os treinos com Feito e Hoje, e um toque para editar cada um. Para começar outro plano, toque em Criar novo plano: objetivo, esporte, modelo pronto, do zero ou planilha, tudo num lugar.', main: true },
    ] },
    { v: '0.43.0', date: '2026-11-12', items: [
      { icon: 'sparkle', t: 'Uma abertura só', d: 'O app agora abre sempre com a mira do Scouter e o som de leitura: ela procura o atleta, trava e o nível de poder sobe até 9.001.' },
    ] },
    { v: '0.42.0', date: '2026-11-12', items: [
      { icon: 'home', t: 'Tela inicial sem rolar', d: 'A sua foto foi para o topo e o Nível virou um quadro ao lado de Volume e Tempo (toque para ver as conquistas). Agora a tela inicial cabe inteira, sem rolar.', main: true },
      { icon: 'sparkle', t: 'Dourado mais leve', d: 'O tema Dourado trocou o preto puro por grafite: os quadros se destacam do fundo e os textos ficaram mais fáceis de ler.', go: 'theme' },
      { icon: 'target', t: 'Boneco sem o quadro preto', d: 'O boneco dos músculos agora aparece direto na cor de cada tema, sem o quadrado preto em volta.' },
    ] },
    { v: '0.41.0', date: '2026-11-11', items: [
      { icon: 'timer', t: 'Troca de exercício', d: 'Um descanso maior só depois da última série de cada exercício, para trocar de aparelho. Ligue para todos em Configurações › Treino (Troca de exercício) ou só em alguns, no editor de cada exercício do plano. No treino, o cronômetro mostra o próximo exercício.', main: true, go: 'swap' },
    ] },
    { v: '0.40.1', date: '2026-11-09', items: [
      { icon: 'check', t: 'Telas mais calmas', d: 'Ao trocar de aba, a tela chega inteira de uma vez, sem os blocos aparecendo um por um.' },
    ] },
    { v: '0.40.0', date: '2026-11-09', items: [
      { icon: 'repeat', t: 'Deslize entre as abas', d: 'Arraste a tela para o lado: Semana, Planos, Exercícios e Progresso, com a barra escorrendo junto. O Treinar continua no toque.', main: true, img: 'img/news/0.40.0.jpg' },
      { icon: 'info', t: 'Você sabia?', d: 'Uma função por dia, numa carta colecionável ou com um holofote na própria tela. Veja a coleção em Configurações › Você sabia?' },
      { icon: 'sparkle', t: 'Abertura nova', d: 'Fotos novas na abertura, com o logo oficial.' },
    ] },
    { v: '0.39.1', date: '2026-11-09', items: [
      { icon: 'sparkle', t: 'Ícone centralizado', d: 'O símbolo do ícone do app desceu um pouco e ficou mais centralizado.' },
    ] },
    { v: '0.39.0', date: '2026-11-09', items: [
      { icon: 'sparkle', t: 'Logo do manual da marca', d: 'O símbolo oficial (G branco com a barra cobre) agora está no ícone do app, no botão Treinar, no perfil e nas imagens de compartilhar, em todos os temas. Ícone novo com o brilho cobre nos cantos.', img: 'img/news/0.39.0.jpg', main: true },
      { icon: 'check', t: 'Compartilhar no Android', d: 'A imagem de compartilhar (resumo do mês e treino feito) voltou a funcionar no Android.' },
    ] },
    { v: '0.38.1', date: '2026-11-08', items: [
      { icon: 'clock', t: 'Tempo do treino corrigido', d: 'Continuar um treino de outro dia não soma mais as horas paradas: conta só o tempo treinando. Treinos antigos se corrigem sozinhos. Treino incompleto já salvo volta a mostrar "Trocar de treino".' },
    ] },
    { v: '0.38.0', date: '2026-11-08', items: [
      { icon: 'sparkle', t: 'Barra de baixo líquida', d: 'Ao trocar de aba, o item escolhido sobe numa bolinha e a barra "escorre" como líquido até ele. Funciona em todos os temas.', img: 'img/news/0.38.0.jpg', main: true },
    ] },
    { v: '0.37.0', date: '2026-11-07', items: [
      { icon: 'home', t: 'Tela inicial em blocos em todos os temas', d: 'O painel do tema Azul agora vale para todos: semana, treino do dia, nível de poder, músculos, volume e tempo. Toque no bloco Semana para ver a agenda.', img: 'img/news/0.37.0.jpg', main: true },
    ] },
    { v: '0.36.0', date: '2026-11-07', items: [
      { icon: 'sparkle', t: 'Logo novo', d: 'O Gravity tem um logo novo: o G de metal sobre a pedra escura. Ele aparece no ícone do app, no botão Treinar, no perfil e nas imagens de compartilhar, em todos os temas.', img: 'img/news/0.36.0.jpg', main: true },
    ] },
    { v: '0.35.0', date: '2026-11-07', items: [
      { icon: 'sparkle', t: 'Tema Atelier', d: 'Sexto tema em Configurações › Aparência: Atelier, claro, em creme e ameixa.', img: 'img/news/0.35.0.jpg', main: true, go: 'theme' },
      { icon: 'check', t: 'Todos os temas foscos', d: 'Sem brilho, sem halo e sem degradê metálico: botões e destaques em cor lisa, mais confortáveis na tela do celular.' },
      { icon: 'home', t: 'Tela inicial ajustada', d: 'Titânio e Azul voltaram a ter o nome GRAVITY no topo, e o aviso de versão nova aparece em cima, em destaque. A Luana ganhou o painel em blocos do Azul.' },
    ] },
    { v: '0.34.1', date: '2026-11-07', items: [
      { icon: 'sparkle', t: 'Luana mais suave', d: 'O tema Luana ficou fosco: sem brilho e sem degradê, fundo rosa pastel, quadros quase brancos e a série feita em rosa escuro no lugar do verde.', go: 'theme' },
    ] },
    { v: '0.34.0', date: '2026-11-07', items: [
      { icon: 'sparkle', t: 'Tema Luana', d: 'Quinto tema em Configurações › Aparência: Luana, claro, em rosa e branco, com botões e destaques em rosa chiclete.', img: 'img/news/0.34.0.jpg', main: true, go: 'theme' },
    ] },
    { v: '0.33.0', date: '2026-11-07', items: [
      { icon: 'sparkle', t: 'Tela inicial nova no Titânio e no Azul', d: 'No tema Titânio, a tela inicial abre direto no treino do dia, com a faixa da semana em cima e os atrasados numa linha. No tema Azul, ela vira um painel em blocos: semana, treino do dia, nível de poder, músculos, volume e tempo. Dourado e Galáxia continuam como antes.', img: 'img/news/0.33.0.jpg', main: true, go: 'theme' },
    ] },
    { v: '0.32.1', date: '2026-11-07', items: [
      { icon: 'check', t: 'Foto do perfil inteira', d: 'Na tela inicial, o círculo da foto do perfil não fica mais cortado pelo cabeçalho.' },
    ] },
    { v: '0.32.0', date: '2026-11-07', items: [
      { icon: 'sparkle', t: 'Botões de cantos retos', d: 'Os botões de cantos retos do tema Azul agora valem em todos os temas: Dourado, Galáxia e Titânio também. As cores de cada tema não mudam.', img: 'img/news/0.32.0.jpg', main: true },
    ] },
    { v: '0.31.0', date: '2026-11-07', items: [
      { icon: 'sparkle', t: 'Tema Azul', d: 'Tema novo em Configurações › Aparência: azul-marinho com azul elétrico, botões de cantos retos e o logo G na pedra no botão Treinar. Ele entra no lugar do tema Branco; quem usava o Branco já passa para o Azul.', go: 'theme', img: 'img/news/0.31.0.jpg', main: true },
    ] },
    { v: '0.30.4', date: '2026-11-07', items: [
      { icon: 'play', t: 'Sem "série feita por voz"', d: 'A função de marcar a série dizendo "feito" saiu do app: o reconhecimento de voz do celular apitava toda vez que voltava a escutar. O app também não pede mais acesso ao microfone.' },
    ] },
    { v: '0.30.3', date: '2026-11-07', items: [
      { icon: 'play', t: '"Feito" por voz sem apito', d: 'Com a tela bloqueada, o "feito" por voz agora pausa (antes ficava apitando) e volta sozinho quando você desbloqueia o celular no treino.' },
    ] },
    { v: '0.30.2', date: '2026-11-06', items: [
      { icon: 'camera', t: 'Fotos dos exercícios novos', d: '59 dos 134 exercícios novos ganharam foto, com as duas posições do movimento. Os outros chegam nas próximas versões.', go: 'libNew' },
    ] },
    { v: '0.30.1', date: '2026-11-06', items: [
      { icon: 'bolt', t: 'É mais de 9.000!', d: 'Na entrada, embaixo do 9.001, agora aparece “É mais de 9.000!”.' },
    ] },
    { v: '0.30.0', date: '2026-11-05', items: [
      { icon: 'sparkle', t: 'Nova entrada', d: 'A abertura ganhou a identidade nova (Obsidian Chrome): 10 fotos novas e duas animações que se alternam, o Eclipse e o Scouter cromado. O nível de poder continua passando de 9.000.', img: 'img/news/0.30.0.jpg', main: true },
    ] },
    { v: '0.29.4', date: '2026-11-05', items: [
      { icon: 'sparkle', t: 'Ícone ajustado', d: 'O ícone voltou a mostrar a pedra e o G de metal ocupando todo o espaço, sem a borda preta.' },
    ] },
    { v: '0.29.3', date: '2026-11-05', items: [
      { icon: 'sparkle', t: 'Ícone com a moldura brilhante', d: 'O ícone novo agora mostra a arte inteira, com a moldura de metal e o brilho dourado em volta.' },
    ] },
    { v: '0.29.2', date: '2026-11-05', items: [
      { icon: 'sparkle', t: 'Ícone novo', d: 'O app tem um ícone novo na tela de aplicativos do celular: o G de metal sobre pedra escura com brilho dourado.' },
    ] },
    { v: '0.29.1', date: '2026-11-04', items: [
      { icon: 'camera', t: 'Mapa com a sua foto corrigido', d: 'Na tela Músculos, a sua foto agora aparece com os músculos pintados, também no modo Recuperação.', go: 'myBody' },
    ] },
    { v: '0.29.0', date: '2026-11-04', items: [
      { icon: 'dumbbell', t: '134 exercícios novos', d: 'Agora são 326: máquinas novas (pêndulo, belt squat, hip thrust na máquina, remadas iso-laterais), exercícios em alta (rosca bayesiana, Kelso, tibial), HYROX, calistenia e mobilidade. Filtre por Novos, Máquinas, Em alta, HYROX ou Calistenia.', go: 'libNew', img: 'img/news/0.29.0.jpg', main: true },
      { icon: 'target', t: 'Minha academia', d: 'Desligue os aparelhos que a sua academia não tem: eles somem das trocas sugeridas e dos planos que o app monta.', go: 'gym', dot: { sel: '[data-a="gym"]' },
        tour: [['[data-a="gymOnly"]', 'Ligue para ver só o que tem na sua academia'], ['[data-a="gym"]', 'Toque aqui para marcar os aparelhos']] },
      { icon: 'play', t: 'Voz: escolha cada aviso', d: 'Em Voz no treino, cada aviso falado tem a sua chave: fim do descanso, próxima série, técnicas, 10 segundos finais, recordes e resumo.', go: 'voice' },
      { icon: 'check', t: 'Textos no lugar', d: 'Botões e seletores não deixam mais o texto sair do quadro em telas estreitas.' },
    ] },
    { v: '0.28.0', date: '2026-11-04', items: [
      { icon: 'layers', t: 'Equilíbrio entre os músculos', d: 'Empurrar × puxar e quadríceps × posterior: o app avisa quando um lado passa muito do outro e diz o que incluir. Os planos que o app monta já saem equilibrados.', go: 'balance', img: 'img/news/0.28.0.jpg', main: true, dot: { sel: '.muscle-card' } },
      { icon: 'camera', t: 'Mapa com a sua foto', d: 'Em Músculos, toque em Minha foto, escolha uma foto de frente e outra de costas e encaixe no desenho. Fica só no seu celular.', go: 'myBody', dot: { tab: 'progress', sel: '[data-a="bodyView"][data-v="foto"]' },
        tour: [['[data-a="bodyView"][data-v="foto"]', 'Toque em Minha foto para escolher suas fotos'], ['.mb-switch', 'Para voltar ao boneco, é só tocar em Boneco']] },
      { icon: 'timer', t: 'Metrônomo da cadência', d: 'No treino, toque em Metrônomo: bipes ou voz marcam “desce 3, segura 1, sobe 1”. Para sozinho quando você marca a série.' },
      { icon: 'camera', t: 'Fotos dos exercícios novos', d: 'Salto patinador, Y-T-W, burpee, flexão pike e mais 5 agora têm foto.' },
      { icon: 'sparkle', t: 'Novidades de um jeito novo', d: 'Um cartão por versão, depois do treino, e um ponto dourado no que mudou até você tocar.' },
    ] },
    { v: '0.27.0', date: '2026-11-04', items: [
      { icon: 'bolt', t: 'Treinos por esporte', d: '20 esportes: futebol, vôlei, corrida, jiu-jitsu, beach tennis e mais. Responda o questionário (posição, fase, lesões) ou pegue um treino pronto, na academia ou sem equipamento.', go: 'sports' },
      { icon: 'target', t: 'Meta de séries por músculo', d: 'A tela inicial avisa direto quem está faltando, ex.: “Posteriores de coxa: 4 de 10 séries”. Toque num músculo em Progresso → Músculos para mudar a meta.', go: 'muscles' },
    ] },
    { v: '0.26.0', date: '2026-11-03', items: [
      { icon: 'download', t: 'Atualização pelo próprio app', d: 'Quando sair versão nova, aparece um aviso na tela inicial. Toque em Atualizar e confirme: o app baixa e instala, sem perder nada.', go: 'settingsUpdate', plat: 'android' },
      { icon: 'download', t: 'Aviso de versão nova', d: 'Quando sair versão nova, aparece o aviso “Atualizar agora” e o app recarrega na hora.', go: 'settingsUpdate', plat: 'web' },
      { icon: 'sparkle', t: 'O que há de novo', d: 'A cada atualização, estes cartões mostram o que mudou. Para rever depois: Configurações → Novidades.', go: 'news' },
    ] },
    { v: '0.25.2', date: '2026-10-29', items: [
      { icon: 'timer', t: 'Fotos dos aeróbicos', d: 'Esteira, bicicleta, elíptico, pular corda e escada agora têm foto.' },
    ] },
    { v: '0.25.0', date: '2026-10-27', items: [
      { icon: 'calendar', t: 'Resumo do mês', d: 'Treinos, recordes, músculos e dias treinados do mês, com imagem para compartilhar.', go: 'month' },
      { icon: 'layers', t: 'Comparar fotos', d: 'Em Progresso → Corpo, arraste a linha dourada para ver o antes e o depois.', go: 'compare' },
      { icon: 'alert', t: 'Dor ou incômodo', d: 'No treino, toque em Dor para registrar. Se repetir no mesmo exercício, o app sugere alternativas.' },
      { icon: 'target', t: 'Porcentagens do 1RM', d: 'No detalhe do exercício e ao digitar a carga: 5×5 a 80%, 3×8 a 72,5% e outros atalhos.' },
      { icon: 'download', t: 'Backup semanal', d: 'Toda semana o app salva uma cópia em Downloads/Gravity.', plat: 'android' },
      { icon: 'download', t: 'Backup semanal', d: 'Toda semana o app lembra de salvar uma cópia dos seus treinos.', plat: 'web' },
      { icon: 'trash', t: 'Cancelar treino', d: 'Em Finalizar, dá para cancelar o treino sem salvar nada.' },
    ] },
    { v: '0.24.0', date: '2026-10-27', items: [
      { icon: 'bolt', t: 'Nível de poder de verdade', d: 'Sua força comparada ao peso do corpo, na tela inicial e em Progresso. 9.001 = elite.', go: 'power' },
      { icon: 'repeat', t: 'Reordenar arrastando', d: 'Em Editar plano e Editar treino, segure um cartão e arraste.' },
      { icon: 'check', t: 'Como você está hoje?', d: 'Sono, energia e dor antes do treino. Dia ruim, o app sugere aliviar.' },
      { icon: 'timer', t: 'Pouco tempo hoje?', d: 'Na tela do treino, escolha quantos minutos tem e o treino se encaixa.' },
    ] },
  ];
  const VERSION = CHANGELOG[0].v;
  const forMe = (it) => !it.plat || (it.plat === 'android') === !!window.Android;
  // Compara "0.25.2" com "0.26.0".
  const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };

  // ---------- destaque (balão + brilho pulsando) ----------
  function spotlight(sel, text, tries) {
    const els = [...document.querySelectorAll(sel)];
    const el = els[els.length - 1];
    if (!el) { if ((tries || 0) < 12) setTimeout(() => spotlight(sel, text, (tries || 0) + 1), 250); return; }
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    setTimeout(() => {
      el.classList.add('spot');
      const r = el.getBoundingClientRect(), b = document.createElement('div');
      b.className = 'spot-tip'; b.textContent = text || 'Novo';
      const top = r.top > 90 ? r.top - 46 : r.bottom + 10;
      b.style.top = top + 'px'; b.style.left = Math.max(12, Math.min(window.innerWidth - 232, r.left + r.width / 2 - 110)) + 'px';
      if (r.top <= 90) b.classList.add('below');
      document.body.appendChild(b);
      const off = () => { el.classList.remove('spot'); b.remove(); document.removeEventListener('pointerdown', off, true); };
      setTimeout(off, 4500); document.addEventListener('pointerdown', off, true);
    }, 450);
  }
  // Atalhos do "Ver agora".
  const GO = {
    libNew: () => { UI.switchTab('library', true); setTimeout(() => UI.push(Screens.Library({ group: 'Todos', kind: 'novo', title: 'Novos' })), 300); },
    gym: () => { UI.switchTab('library', true); },
    voice: () => Screens.settingsGo('voz', 'voice'),
    balance: () => { UI.switchTab('home', true); setTimeout(() => { UI.push(Screens.MuscleMap()); setTimeout(() => spotlight('.bal-card', 'Equilíbrio entre os músculos'), 450); }, 250); },
    myBody: () => { UI.switchTab('home', true); setTimeout(() => UI.push(Screens.MuscleMap()), 250); },
    sports: () => { UI.switchTab('plans', true); setTimeout(() => UI.push(Screens.SportList()), 250); },
    muscles: () => { UI.switchTab('home', true); setTimeout(() => UI.push(Screens.MuscleMap()), 250); },
    month: () => { UI.switchTab('progress', true); setTimeout(() => UI.push(Screens.MonthSummary()), 250); },
    body: () => { UI.switchTab('progress', true); setTimeout(() => UI.push(Screens.Body()), 250); },
    explore: () => { UI.switchTab('progress', true); setTimeout(() => spotlight('.pg-ex', 'Necrotério, Extrato e Resumo'), 350); },
    compare: () => { UI.switchTab('progress', true); setTimeout(() => { const b = document.querySelector('.screen [data-a="body"]'); if (b) b.click(); setTimeout(() => spotlight('[data-a="compare"]', 'Comparar fotos'), 500); }, 250); },
    power: () => { UI.switchTab('home', true); setTimeout(() => spotlight('.pw-card', 'Seu nível de poder'), 250); },
    settingsUpdate: () => Screens.settingsGo('app', 'checkUpdate', 'Verificar atualizações'),
    swap: () => Screens.settingsGo('treino', 'restSwap', 'Troca de exercício'),
    theme: () => Screens.settingsGo('aparencia', 'theme', 'Escolha o tema'),
    news: () => Screens.settingsGo('app', 'news', 'Todas as novidades'),
  };

  // ---------- tour guiado (balões em sequência, toque para avançar) ----------
  function tour(steps, k) {
    k = k || 0; const st = steps[k]; if (!st) return;
    const [sel, text] = st;
    const find = (tries) => {
      const els = [...document.querySelectorAll(sel)], el = els[els.length - 1];
      if (!el) { if (tries < 12) setTimeout(() => find(tries + 1), 250); return; }
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      setTimeout(() => {
        el.classList.add('spot');
        const r = el.getBoundingClientRect(), b = document.createElement('button');
        b.className = 'spot-tip tour'; b.innerHTML = `${UI.esc(text)}<small>${k < steps.length - 1 ? 'Toque para o próximo · ' + (k + 1) + '/' + steps.length : 'Toque para fechar'}</small>`;
        const top = r.top > 110 ? r.top - 66 : r.bottom + 10;
        b.style.top = top + 'px'; b.style.left = Math.max(12, Math.min(window.innerWidth - 232, r.left + r.width / 2 - 110)) + 'px';
        if (r.top <= 110) b.classList.add('below');
        document.body.appendChild(b);
        const end = (adv) => { el.classList.remove('spot'); b.remove(); document.removeEventListener('pointerdown', other, true); if (adv) setTimeout(() => tour(steps, k + 1), 250); };
        const other = (e) => { if (!b.contains(e.target)) end(false); };
        b.addEventListener('click', () => end(true));
        setTimeout(() => document.addEventListener('pointerdown', other, true), 50);
      }, 450);
    };
    find(0);
  }
  function goItem(it) {
    GO[it.go]();
    if (it.tour) setTimeout(() => tour(it.tour), 900);
  }

  // ---------- ponto "Novo" nas abas e botões que mudaram ----------
  // settings.newDots = { "0.28.0:1": true, … } enquanto a pessoa não tocar no lugar.
  const dotKey = (v, k) => v + ':' + k;
  function dotItems() {
    const on = Store.state.settings.newDots || {};
    const out = [];
    CHANGELOG.forEach((c) => c.items.forEach((it, k) => { if (it.dot && on[dotKey(c.v, k)] && forMe(it)) out.push({ key: dotKey(c.v, k), dot: it.dot }); }));
    return out;
  }
  let dotRaf = 0;
  function paintDots() {
    dotRaf = 0;
    const list = dotItems();
    document.querySelectorAll('.nd').forEach((e) => e.classList.remove('nd'));
    list.forEach(({ dot }) => {
      if (dot.tab) { const b = document.querySelector(`.nav button[data-tab="${dot.tab}"]`); if (b) b.classList.add('nd'); }
      if (dot.sel) document.querySelectorAll(dot.sel).forEach((e) => e.classList.add('nd'));
    });
  }
  function startDots() {
    new MutationObserver(() => { if (!dotRaf) dotRaf = requestAnimationFrame(paintDots); }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('click', (e) => {
      const list = dotItems(); if (!list.length) return;
      let changed = false;
      list.forEach(({ key, dot }) => { if (dot.sel && e.target.closest(dot.sel)) { delete Store.state.settings.newDots[key]; changed = true; } });
      if (changed) { Store.save(); paintDots(); }
    }, true);
    paintDots();
  }
  function addDots(sinceV) {
    const st = Store.state.settings; st.newDots = st.newDots || {};
    CHANGELOG.forEach((c) => { if (cmp(c.v, sinceV) > 0) c.items.forEach((it, k) => { if (it.dot && forMe(it)) st.newDots[dotKey(c.v, k)] = true; }); });
  }

  // ---------- "O que há de novo" (um cartão por versão) ----------
  // Cada versão vira um cartão: a novidade principal (a primeira, ou main: true) com print da tela,
  // e as outras numa lista curta embaixo. Quem pulou versões vê no máximo as 3 mais novas.
  function cardsSince(v, max) {
    // As correções (0.29.1, 0.29.2…) entram no cartão da versão principal (0.29), para não esconderem as novidades grandes.
    const groups = [];
    CHANGELOG.filter((c) => !v || cmp(c.v, v) > 0).forEach((c) => {
      const key = c.v.split('.').slice(0, 2).join('.');
      let g = groups.find((x) => x.key === key);
      if (!g) { g = { key, v: c.v, its: [] }; groups.push(g); }
      // A versão principal (x.y.0) vem primeiro; as correções, depois.
      if (/\.0$/.test(c.v)) { g.v = c.v; g.its = c.items.filter(forMe).concat(g.its); } else g.its.push(...c.items.filter(forMe));
    });
    return groups.filter((g) => g.its.length).map((g) => {
      const main = g.its.find((x) => x.main) || g.its[0];
      return { v: g.v, main, rest: g.its.filter((x) => x !== main) };
    }).slice(0, max || 3);
  }
  function show(cards, title) {
    if (!cards.length) return;
    const ov = document.createElement('div');
    ov.className = 'news-ov';
    const media = (it) => (it.img ? `<div class="news-img"><img src="${it.img}" alt="" onerror="this.parentNode.outerHTML='<div class=&quot;news-ic&quot;>${UI.icon(it.icon || 'sparkle', 'lg').replace(/"/g, '&quot;')}</div>'"></div>` : `<div class="news-ic">${UI.icon(it.icon || 'sparkle', 'lg')}</div>`);
    ov.innerHTML = `<div class="news-box"><div class="news-head"><span class="caps">${UI.esc(title || 'O que há de novo')}</span><button class="link small muted" data-n="skip">Pular</button></div>
      <div class="news-track">${cards.map((c, k) => `<div class="news-card">${media(c.main)}<small>Novo na v${c.v}</small><h3>${UI.esc(c.main.t)}</h3><p>${UI.esc(c.main.d)}</p>
        ${c.main.go && GO[c.main.go] ? `<button class="btn lime sm" data-n="go" data-k="${k}">${c.main.tour ? 'Me mostre como' : 'Ver agora'}</button>` : ''}
        ${c.rest.length ? `<div class="news-more"><span>E mais ${c.rest.length === 1 ? '1 novidade' : c.rest.length + ' novidades'}:</span>${c.rest.map((it, j) => `<button data-n="${it.go && GO[it.go] ? 'goR' : 'hist'}" data-k="${k}" data-j="${j}">${UI.icon(it.icon || 'sparkle', 'sm')}<span class="grow">${UI.esc(it.t)}</span>${it.go && GO[it.go] ? UI.icon('next', 'sm') : ''}</button>`).join('')}</div>` : ''}</div>`).join('')}</div>
      <div class="news-foot"><div class="news-dots">${cards.length > 1 ? cards.map((_, k) => `<i class="${k ? '' : 'on'}"></i>`).join('') : ''}</div><button class="btn ghost sm" data-n="next">${cards.length > 1 ? 'Próximo' : 'Fechar'}</button></div></div>`;
    document.body.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add('show'));
    const track = ov.querySelector('.news-track'), dots = ov.querySelectorAll('.news-dots i'), next = ov.querySelector('[data-n="next"]');
    const at = () => Math.round(track.scrollLeft / track.clientWidth);
    track.addEventListener('scroll', () => { const k = at(); dots.forEach((d, j) => d.classList.toggle('on', j === k)); next.textContent = k >= cards.length - 1 ? 'Fechar' : 'Próximo'; }, { passive: true });
    const close = () => { ov.classList.remove('show'); setTimeout(() => ov.remove(), 300); };
    ov.addEventListener('click', (e) => {
      const b = e.target.closest('[data-n]'); if (!b) return;
      const c = cards[Number(b.dataset.k)];
      if (b.dataset.n === 'skip') close();
      if (b.dataset.n === 'next') { const k = at(); if (k >= cards.length - 1) close(); else track.scrollTo({ left: (k + 1) * track.clientWidth, behavior: 'smooth' }); }
      if (b.dataset.n === 'go') { close(); setTimeout(() => goItem(c.main), 320); }
      if (b.dataset.n === 'goR') { close(); setTimeout(() => goItem(c.rest[Number(b.dataset.j)]), 320); }
      if (b.dataset.n === 'hist') { close(); setTimeout(() => UI.push(History()), 320); }
    });
  }
  const itemsSince = (v) => CHANGELOG.filter((c) => !v || cmp(c.v, v) > 0).flatMap((c) => c.items.filter(forMe).map((it) => Object.assign({ v: c.v }, it)));

  // Na abertura: decide se é instalação nova ou atualização (antes de qualquer plano ser criado).
  // Atualização: os pontos "Novo" aparecem na hora; os cartões ficam guardados para depois de finalizar
  // o próximo treino (settings.newsPending). Exceções: novidade que muda o próprio treino (now: true)
  // aparece já na abertura, e se a pessoa passar 3 dias sem treinar os cartões aparecem ao abrir.
  function maybeShow() {
    const st = Store.state.settings, S = Store.state;
    let seen = st.newsSeen;
    if (!seen) {
      const used = S.sessions.some((s) => !s.demo) || S.plans.length > 0;
      st.newsSeen = VERSION; Store.save();
      if (!used) { startDots(); return; }
      seen = '0.24.1';
    }
    if (cmp(VERSION, seen) > 0) {
      addDots(seen);
      if (!st.newsPending || cmp(st.newsPending, seen) > 0) st.newsPending = seen;
      if (!st.newsPendingAt) st.newsPendingAt = Store.iso(Store.today());
      st.newsSeen = VERSION; Store.save();
    }
    startDots();
    if (!st.newsPending) return;
    const urgent = itemsSince(st.newsPending).some((it) => it.now);
    const old = (Date.now() - new Date(st.newsPendingAt + 'T12:00:00').getTime()) / 864e5 >= 3;
    if (!urgent && !old) return;
    const wait = () => { if (document.getElementById('splash')) { setTimeout(wait, 600); return; } setTimeout(showPending, 500); };
    wait();
  }
  function showPending() {
    const st = Store.state.settings; if (!st.newsPending) return;
    const cards = cardsSince(st.newsPending);
    delete st.newsPending; delete st.newsPendingAt; Store.save();
    show(cards);
  }
  // Chamado ao fechar a tela de "Treino concluído".
  function afterWorkout() { if (Store.state.settings.newsPending) setTimeout(showPending, 450); }

  // Tela "Novidades" (Configurações): histórico por versão.
  // v0.49: no fim da versão atual, convite para dar a opinião (Sugestões e problemas).
  const fbBlock = () => (window.Feedback && (Store.state.settings.fbNewsNo || '') !== VERSION ? `<div class="card nw-fb"><span class="ic">${UI.icon('note')}</span><b>O que achou desta versão?</b><small>Conte o que funcionou bem ou o que pode melhorar na v${VERSION}.</small><button class="btn lime sm" data-a="fbYes">Enviar opinião</button><button class="link" data-a="fbNo">Agora não</button></div>` : '');
  function History() {
    return {
      hideNav: true,
      render: () => `<div class="topbar"><button class="icon-btn" data-a="back">${UI.icon('back')}</button><h1>Novidades</h1></div><div class="content">
        <div class="small muted" style="margin:0 2px 12px">Você está na versão <b class="gold">${VERSION}</b>.</div>
        ${CHANGELOG.map((c) => { const its = c.items.filter(forMe); return its.length ? `<div class="section-title"><h2>v${c.v}</h2><span class="small muted">${c.date.split('-').reverse().join('/')}</span></div>
          <div class="card" style="padding:4px 14px">${its.map((it, k) => `<div class="news-row">${UI.icon(it.icon || 'sparkle', 'sm')}<div class="grow"><b>${UI.esc(it.t)}</b><small>${UI.esc(it.d)}</small></div>${it.go && GO[it.go] ? `<button class="link small gold" data-a="go" data-g="${it.go}">Ver</button>` : ''}</div>`).join('')}</div>${c.v === VERSION ? fbBlock() : ''}` : ''; }).join('')}
        <button class="btn ghost block" style="margin-top:18px" data-a="replay">${UI.icon('play', 'sm')}Ver os cartões desta versão</button></div>`,
      actions: {
        back: UI.pop,
        go: (ds) => { UI.pop(); const it = CHANGELOG.flatMap((c) => c.items).find((x) => x.go === ds.g); setTimeout(() => (it ? goItem(it) : GO[ds.g]()), 300); },
        replay: () => show(cardsSince(CHANGELOG[1] && CHANGELOG[1].v, 1)),
        fbYes: () => Feedback.open('Novidades e atualizações', VERSION),
        fbNo: () => { Store.state.settings.fbNewsNo = VERSION; Store.save(); UI.refresh(); },
      },
    };
  }

  window.News = { GO, CHANGELOG, VERSION, cmp, show, cardsSince, maybeShow, showPending, afterWorkout, tour, paintDots, History, spotlight, forMe };
})();
