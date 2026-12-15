// Loja Gravity (v0.60, item 30; implementado em 15/12). Ainda não há produtos à venda: são produtos de DEMONSTRAÇÃO
// com o fluxo completo (vitrine → produto → carrinho → endereço → entrega → pagamento). Ao finalizar, aparece o aviso
// de que os módulos de pagamento ainda estão sendo implementados (nenhuma cobrança é feita). Entrada em Progresso › Explorar
// (não mexe na barra de baixo). Carrinho e endereço ficam no celular: Store.state.cart, Store.state.shipTo.
// Pagamento real (quando entrar): produto físico usa Mercado Pago/Pix/cartão, não o Google Play (ver item 30 da especificação).
(function () {
  'use strict';
  const { icon, esc, toast, push, pop, popTo, refresh, sheet, closeSheet, confirmSheet } = UI;
  const S = () => Store.state;
  const brl = (v) => 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const topbar = (t, right) => `<div class="topbar"><button class="icon-btn" data-a="back">${icon('back')}</button><h1>${t}</h1>${right || ''}</div>`;

  // Arte dos produtos: desenho em linha (SVG) sobre fundo em degradê, sem fotos de terceiros.
  const ART = {
    pote: '<path d="M30 26h40v6H30z"/><path d="M27 32h46l-3 46a6 6 0 0 1-6 5H36a6 6 0 0 1-6-5z"/><path d="M36 48h28M36 60h28"/><circle cx="50" cy="54" r="0"/>',
    pote2: '<path d="M33 24h34v8H33z"/><path d="M30 32h40v44a7 7 0 0 1-7 7H37a7 7 0 0 1-7-7z"/><path d="M38 50h24M38 58h16"/>',
    shaker: '<path d="M38 18h24l2 10H36z"/><path d="M35 28h30l-4 54a5 5 0 0 1-5 4H44a5 5 0 0 1-5-4z"/><path d="M38 44h24M39 56h22M40 68h20"/>',
    strap: '<path d="M24 62c10-22 42-22 52 0"/><path d="M30 64c8-14 32-14 40 0"/><rect x="42" y="56" width="16" height="12" rx="3"/><path d="M24 62v12M76 62v12"/>',
    cinto: '<path d="M14 46h72v16H14z"/><rect x="40" y="42" width="20" height="24" rx="3"/><path d="M46 54h8"/>',
    camiseta: '<path d="M36 20l-16 8-8 16 12 6 4-8v40h44V42l4 8 12-6-8-16-16-8c-2 6-8 10-14 10s-12-4-14-10z"/>',
    toalha: '<rect x="24" y="22" width="52" height="58" rx="4"/><path d="M24 34h52M24 70h52"/><path d="M34 22v-4h32v4"/>',
    garrafa: '<path d="M42 14h16v8H42z"/><path d="M40 22h20l4 10v48a6 6 0 0 1-6 6H42a6 6 0 0 1-6-6V32z"/><path d="M36 46h28"/>',
    elastico: '<path d="M20 50c0-14 14-22 30-22s30 8 30 22-14 22-30 22-30-8-30-22z"/><path d="M28 50c0-9 10-15 22-15s22 6 22 15-10 15-22 15-22-6-22-15z"/>',
  };
  const P = [
    { id: 'whey', img: 'img/loja/lj-whey.jpg', cat: 'sup', nome: 'Whey Protein Concentrado', sub: 'Pote 900 g · 30 doses', price: 149.9, old: 179.9, art: 'pote', g: ['#2a2318', '#7a5a22'], tag: 'Mais vendido', var: { nome: 'Sabor', op: ['Baunilha', 'Chocolate', 'Morango'] }, desc: '24 g de proteína por dose. Ótimo para completar a proteína do dia, depois do treino ou num lanche.', info: [['Proteína', '24 g por dose'], ['Doses', '30'], ['Peso', '900 g']] },
    { id: 'creatina', img: 'img/loja/lj-creatina.jpg', cat: 'sup', nome: 'Creatina Monohidratada', sub: 'Pote 300 g · 100 doses', price: 89.9, art: 'pote2', g: ['#1b2330', '#35557d'], var: null, desc: 'A suplementação mais estudada para força. 3 g por dia, todos os dias, no horário que preferir.', info: [['Dose', '3 g por dia'], ['Doses', '100'], ['Pureza', '100% monohidratada']] },
    { id: 'shaker', img: 'img/loja/lj-coqueteleira.jpg', cat: 'ace', nome: 'Coqueteleira Gravity', sub: '700 ml · com mola', price: 39.9, art: 'shaker', g: ['#262626', '#5e5e5e'], tag: 'Novo', var: { nome: 'Cor', op: ['Preto', 'Grafite', 'Dourado'] }, desc: 'Tampa com trava, mola de inox para misturar sem grumos e marcação de medida.', info: [['Capacidade', '700 ml'], ['Material', 'Plástico sem BPA'], ['Lava-louças', 'Sim']] },
    { id: 'strap', img: 'img/loja/lj-strap.jpg', cat: 'ace', nome: 'Strap de Puxada', sub: 'Par · algodão reforçado', price: 49.9, art: 'strap', g: ['#24201b', '#6b5236'], var: null, desc: 'Segura a barra quando a pegada cansa antes das costas. Para remadas, puxadas e terra.', info: [['Comprimento', '55 cm'], ['Material', 'Algodão e neoprene'], ['Unidades', '2']] },
    { id: 'cinto', img: 'img/loja/lj-cinto.jpg', cat: 'ace', nome: 'Cinto de Levantamento', sub: 'Couro · 10 cm', price: 189.9, old: 219.9, art: 'cinto', g: ['#2a1b17', '#7a3b2b'], var: { nome: 'Tamanho', op: ['P', 'M', 'G', 'GG'] }, desc: 'Ajuda a manter o tronco firme nas cargas altas de agachamento e terra.', info: [['Largura', '10 cm'], ['Fecho', 'Fivela dupla'], ['Material', 'Couro']] },
    { id: 'camiseta', img: 'img/loja/lj-camiseta.jpg', cat: 'rou', nome: 'Camiseta Dry Gravity', sub: 'Tecido leve · secagem rápida', price: 79.9, art: 'camiseta', g: ['#1d1d1d', '#3d3d3d'], tag: 'Coleção', var: { nome: 'Tamanho', op: ['P', 'M', 'G', 'GG'] }, desc: 'Tecido que respira e seca rápido, com o G da Gravity no peito.', info: [['Tecido', 'Poliamida'], ['Modelagem', 'Regular'], ['Cor', 'Preta']] },
    { id: 'toalha', img: 'img/loja/lj-toalha.jpg', cat: 'ace', nome: 'Toalha de Treino', sub: 'Microfibra · 80 × 40 cm', price: 34.9, art: 'toalha', g: ['#18241f', '#2f6151'], var: null, desc: 'Leve, seca rápido e cabe em qualquer mochila.', info: [['Tamanho', '80 × 40 cm'], ['Material', 'Microfibra']] },
    { id: 'garrafa', img: 'img/loja/lj-garrafa.jpg', cat: 'ace', nome: 'Garrafa Térmica', sub: '1 litro · inox', price: 99.9, art: 'garrafa', g: ['#1a1f29', '#46536b'], var: { nome: 'Cor', op: ['Preto', 'Grafite'] }, desc: 'Água gelada o treino inteiro. Parede dupla de inox.', info: [['Capacidade', '1 L'], ['Gelada por', 'até 24 h']] },
    { id: 'elastico', img: 'img/loja/lj-elasticos.jpg', cat: 'ace', nome: 'Kit de Elásticos', sub: '5 intensidades', price: 69.9, art: 'elastico', g: ['#291b25', '#6d3c62'], var: null, desc: 'Para aquecer, fortalecer ombro e quadril e treinar em casa ou viajando.', info: [['Peças', '5 elásticos'], ['Bolsa', 'Inclusa']] },
  ];
  const CATS = [['all', 'Tudo'], ['sup', 'Suplementos'], ['ace', 'Acessórios'], ['rou', 'Roupas']];
  const prod = (id) => P.find((p) => p.id === id);
  const cart = () => (S().cart = S().cart || []);
  const count = () => cart().reduce((a, i) => a + i.q, 0);
  const subtotal = () => cart().reduce((a, i) => a + prod(i.id).price * i.q, 0);
  const SHIP = [{ id: 'eco', nome: 'Econômica', dias: '6 a 9 dias úteis', v: 19.9 }, { id: 'exp', nome: 'Expressa', dias: '2 a 4 dias úteis', v: 34.9 }, { id: 'ret', nome: 'Retirar na academia', dias: 'quando ficar pronto', v: 0 }];
  const FREE = 299;
  const art = (p, cls) => p.img ? `<div class="lj-art ph ${cls || ''}"><img src="${p.img}" alt="${esc(p.nome)}" loading="lazy"></div>` : `<div class="lj-art ${cls || ''}" style="--g1:${p.g[0]};--g2:${p.g[1]}"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ART[p.art]}</svg><span class="lj-g">G</span></div>`;
  const cartBtn = () => `<button class="icon-btn lj-cartbtn" data-a="cart" aria-label="Carrinho">${icon('cart', 'sm')}${count() ? `<i>${count()}</i>` : ''}</button>`;
  const demoBar = `<div class="lj-demo">${icon('info', 'sm')} Loja em preparação: produtos de demonstração, nenhuma compra é cobrada.</div>`;

  function Home() {
    let cat = 'all';
    return {
      hideNav: true,
      render() {
        const L = P.filter((p) => cat === 'all' || p.cat === cat), hero = prod('whey');
        return topbar('Loja Gravity', cartBtn()) + `<div class="content">${demoBar}
          <button class="lj-hero ph press" data-a="open" data-id="whey" style="--g1:${hero.g[0]};--g2:${hero.g[1]};background-image:url(img/loja/lj-oferta.jpg)"><div><span class="k">Oferta da semana</span><b>Whey 900 g</b><small>de <s>${brl(hero.old)}</s> por <em>${brl(hero.price)}</em></small><span class="lj-cta">Ver produto ${icon('next', 'sm')}</span></div></button>
          <div class="lj-free">${icon('bolt', 'sm')} Frete grátis acima de ${brl(FREE)} · retire grátis na sua academia</div>
          <div class="cf-fmts">${CATS.map(([k, l]) => `<button class="${cat === k ? 'on' : ''}" data-a="cat" data-k="${k}">${l}</button>`).join('')}</div>
          <div class="lj-grid">${L.map((p) => `<button class="lj-card press" data-a="open" data-id="${p.id}">${art(p)}${p.tag ? `<span class="lj-tag">${esc(p.tag)}</span>` : ''}<b>${esc(p.nome)}</b><small>${esc(p.sub)}</small><span class="lj-pr">${p.old ? `<s>${brl(p.old)}</s>` : ''}${brl(p.price)}</span></button>`).join('')}</div>
          <div class="tiny faint" style="margin-top:16px">Sugestão do app: quem treina força com frequência costuma usar creatina, coqueteleira e strap. Consulte um nutricionista antes de suplementar.</div></div>`;
      },
      actions: { back: pop, cat: (ds) => { cat = ds.k; refresh(); }, open: (ds) => push(Product(ds.id)), cart: () => push(Cart()) },
    };
  }

  function Product(id) {
    const p = prod(id); let v = p.var ? p.var.op[0] : '', q = 1;
    return {
      hideNav: true,
      render: () => topbar('', cartBtn()) + `<div class="content lj-pd">${art(p, 'big')}
        ${p.tag ? `<span class="lj-tag in">${esc(p.tag)}</span>` : ''}<h2>${esc(p.nome)}</h2><div class="small muted">${esc(p.sub)}</div>
        <div class="lj-price">${p.old ? `<s>${brl(p.old)}</s>` : ''}<b>${brl(p.price)}</b><small>ou 3× de ${brl(p.price / 3)} sem juros</small></div>
        ${p.var ? `<div class="cf-lab">${esc(p.var.nome)}</div><div class="cf-fmts">${p.var.op.map((o) => `<button class="${v === o ? 'on' : ''}" data-a="v" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : ''}
        <div class="cf-lab">Quantidade</div><div class="cf-stp lj-q"><button data-a="qm">${icon('minus', 'sm')}</button><b class="num">${q}</b><button data-a="qp">${icon('plus', 'sm')}</button></div>
        <div class="card" style="margin-top:14px"><div class="small">${esc(p.desc)}</div><div style="margin-top:10px">${p.info.map(([k, x]) => `<div class="kv"><span>${esc(k)}</span><b>${esc(x)}</b></div>`).join('')}</div></div>
        <div class="lj-trust">${[['bolt', 'Entrega para todo o Brasil'], ['repeat', 'Troca em até 7 dias'], ['lock', 'Compra segura']].map(([i, t]) => `<span>${icon(i, 'sm')}${t}</span>`).join('')}</div></div>
        <div class="lj-bar"><button class="btn ghost" data-a="add">${icon('plus', 'sm')}Carrinho</button><button class="btn primary" data-a="buy">Comprar agora</button></div>`,
      actions: {
        back: pop, cart: () => push(Cart()), v: (ds) => { v = ds.v; refresh(); },
        qm: () => { q = Math.max(1, q - 1); refresh(); }, qp: () => { q = Math.min(10, q + 1); refresh(); },
        add: () => { addToCart(p, v, q); toast('Adicionado ao carrinho'); refresh(); },
        buy: () => { addToCart(p, v, q); push(Cart()); },
      },
    };
  }
  function addToCart(p, v, q) { const it = cart().find((i) => i.id === p.id && i.v === v); if (it) it.q = Math.min(10, it.q + q); else cart().push({ id: p.id, v, q }); Store.save(); }

  function Cart() {
    let coupon = '', ship = 'eco';
    return {
      hideNav: true,
      render() {
        const C = cart(), sub = subtotal(), sh = SHIP.find((s) => s.id === ship), frete = sub >= FREE && ship === 'eco' ? 0 : sh.v;
        if (!C.length) return topbar('Carrinho') + `<div class="content"><div class="card empty"><div class="ic">${icon('cart', 'lg')}</div><h3>Seu carrinho está vazio</h3><p>Dê uma olhada nos produtos da loja.</p><button class="btn primary" data-a="shop">Ver produtos</button></div></div>`;
        return topbar('Carrinho') + `<div class="content">${demoBar}<div class="list">${C.map((i, k) => { const p = prod(i.id);
            return `<div class="card lj-ci">${art(p, 'sm')}<div class="grow"><b>${esc(p.nome)}</b><small>${i.v ? esc(p.var.nome + ': ' + i.v) : esc(p.sub)}</small><span class="lj-pr">${brl(p.price * i.q)}</span></div><div class="cf-stp sm"><button data-a="m" data-k="${k}">${icon(i.q > 1 ? 'minus' : 'trash', 'sm')}</button><b class="num">${i.q}</b><button data-a="p" data-k="${k}">${icon('plus', 'sm')}</button></div></div>`; }).join('')}</div>
          ${sub < FREE ? `<div class="lj-free">${icon('bolt', 'sm')} Faltam <b>${brl(FREE - sub)}</b> para o frete grátis</div>` : `<div class="lj-free on">${icon('check', 'sm')} Você ganhou frete grátis na entrega econômica</div>`}
          <div class="cf-lab">Cupom</div><div class="mu-cin"><input class="input" placeholder="Código do cupom" value="${esc(coupon)}" data-in="cp"><button class="btn ghost" data-a="cpok">Aplicar</button></div>
          <div class="card lj-sum"><div class="kv"><span>Subtotal</span><b>${brl(sub)}</b></div><div class="kv"><span>Frete (estimado)</span><b>${frete ? brl(frete) : 'Grátis'}</b></div><div class="kv tot"><span>Total</span><b>${brl(sub + frete)}</b></div></div></div>
          <div class="lj-bar one"><button class="btn primary block" data-a="go">Continuar · ${brl(sub + frete)}</button></div>`;
      },
      actions: {
        back: pop, shop: () => { pop(); }, cp: (ds, t) => { coupon = t.value; },
        cpok: () => toast(coupon.trim() ? 'Cupom inválido ou expirado' : 'Digite o código do cupom'),
        m: (ds) => { const i = cart()[ds.k]; if (i.q > 1) i.q--; else cart().splice(Number(ds.k), 1); Store.save(); refresh(); },
        p: (ds) => { const i = cart()[ds.k]; i.q = Math.min(10, i.q + 1); Store.save(); refresh(); },
        go: () => push(Checkout()),
      },
    };
  }

  function Checkout() {
    let step = 0, ship = 'eco', pay = 'pix';
    const a = S().shipTo = Object.assign({ nome: S().settings.name || '', cep: '', rua: '', num: '', comp: '', bairro: '', cidade: '', uf: '', tel: '' }, S().shipTo || {});
    const F = [['nome', 'Nome completo', 'text', 'full'], ['tel', 'Celular', 'tel', 'half'], ['cep', 'CEP', 'numeric', 'half'], ['rua', 'Rua', 'text', 'full'], ['num', 'Número', 'numeric', 'half'], ['comp', 'Complemento', 'text', 'half'], ['bairro', 'Bairro', 'text', 'full'], ['cidade', 'Cidade', 'text', 'half'], ['uf', 'UF', 'text', 'q']];
    const STEPS = ['Endereço', 'Entrega', 'Pagamento'];
    const totals = () => { const sub = subtotal(), sh = SHIP.find((s) => s.id === ship), frete = sub >= FREE && ship === 'eco' ? 0 : sh.v; return { sub, frete, tot: sub + frete }; };
    return {
      hideNav: true,
      render() {
        const T = totals();
        const head = `<div class="lj-steps">${STEPS.map((s, i) => `<span class="${i < step ? 'ok' : i === step ? 'on' : ''}"><i>${i < step ? '✓' : i + 1}</i>${s}</span>`).join('')}</div>`;
        let body = '';
        if (step === 0) body = `<div class="lj-form">${F.map(([k, l, t, w]) => `<label class="${w}"><span>${l}</span><input class="input" inputmode="${t === 'numeric' ? 'numeric' : t === 'tel' ? 'tel' : 'text'}" value="${esc(a[k])}" data-in="f" data-k="${k}"${k === 'uf' ? ' maxlength="2"' : ''}></label>`).join('')}</div>`;
        if (step === 1) body = `<div class="list">${SHIP.map((s) => { const v = T.sub >= FREE && s.id === 'eco' ? 0 : s.v; return `<button class="card lj-opt ${ship === s.id ? 'on' : ''}" data-a="ship" data-k="${s.id}"><i></i><div class="grow"><b>${s.nome}</b><small>${s.dias}</small></div><b>${v ? brl(v) : 'Grátis'}</b></button>`; }).join('')}</div><div class="tiny faint" style="margin-top:8px">Prazos e valores de exemplo. O cálculo real do frete entra com o módulo de entregas.</div>`;
        if (step === 2) body = `<div class="list">${[['pix', 'Pix', '5% de desconto · aprovação na hora'], ['card', 'Cartão de crédito', 'até 3× sem juros'], ['boleto', 'Boleto', 'aprovação em até 2 dias úteis']].map(([k, n, d]) => `<button class="card lj-opt ${pay === k ? 'on' : ''}" data-a="pay" data-k="${k}"><i></i><div class="grow"><b>${n}</b><small>${d}</small></div></button>`).join('')}</div>
          <div class="card lj-sum" style="margin-top:12px"><div class="kv"><span>Produtos (${count()})</span><b>${brl(T.sub)}</b></div><div class="kv"><span>Frete</span><b>${T.frete ? brl(T.frete) : 'Grátis'}</b></div>${pay === 'pix' ? `<div class="kv"><span>Desconto Pix</span><b class="up">− ${brl(T.tot * 0.05)}</b></div>` : ''}<div class="kv tot"><span>Total</span><b>${brl(pay === 'pix' ? T.tot * 0.95 : T.tot)}</b></div>
          <div class="small muted" style="margin-top:8px">${icon('dumbbell', 'sm')} Entregar para ${esc(a.nome || '—')} · ${esc([a.rua, a.num].filter(Boolean).join(', '))}${a.cidade ? ' · ' + esc(a.cidade) : ''}</div></div>`;
        return topbar('Finalizar compra') + `<div class="content">${head}${body}</div>
          <div class="lj-bar one"><button class="btn primary block" data-a="next">${step < 2 ? 'Continuar' : 'Finalizar pedido · ' + brl(pay === 'pix' ? T.tot * 0.95 : T.tot)}</button></div>`;
      },
      actions: {
        back: () => { if (step) { step--; refresh(); } else pop(); },
        f: (ds, t) => { a[ds.k] = ds.k === 'uf' ? t.value.toUpperCase() : t.value; Store.save(); },
        ship: (ds) => { ship = ds.k; refresh(); }, pay: (ds) => { pay = ds.k; refresh(); },
        next: () => {
          if (step === 0) { const need = ['nome', 'cep', 'rua', 'num', 'cidade', 'uf'].filter((k) => !String(a[k] || '').trim()); if (need.length) { toast('Preencha nome, CEP, rua, número, cidade e UF'); return; } }
          if (step < 2) { step++; refresh(); return; }
          sheet({
            render: () => `<div class="lj-wip"><div class="ic">${icon('lock', 'lg')}</div><h3>Pagamento em implantação</h3>
              <p>Os módulos de pagamento ainda estão sendo implementados. <b>Nenhuma cobrança foi feita</b> e nenhum pedido foi criado.</p>
              <p class="small muted">Seu carrinho e seu endereço ficam salvos. Assim que a loja abrir, avisamos você por aqui.</p>
              <button class="btn primary block" data-a="ok">Entendi</button><button class="btn ghost block" style="margin-top:8px" data-a="shop">Voltar para a loja</button></div>`,
            actions: { ok: closeSheet, shop: () => { closeSheet(); popTo(2); } },
          });
        },
      },
    };
  }

  window.Loja = { Home, Product, Cart, PRODUCTS: P, count };
})();
