// Testa os recibos do gerador de orçamentos (o da EDD Cortinas e os dos sistemas das outras lojas): pacote no
// endereço (#gerador-edd=...), Importar, entrada e o que falta na descrição, taxa da máquina no cartão de crédito,
// enviar de novo sem duplicar, quitação, pacote de gerador antigo, link estragado, o aviso na tela de login e a
// baixa dada aqui ("Recebi" / "Recebi parte" em Quem me deve, com a taxa do cartão): o recibo do gerador toma
// o lugar dela, sem contar duas vezes, e o link "Fazer o recibo no gerador" volta ao gerador que mandou.
// Uso: node testes/gerador-edd.cjs <index.html sem FIREBASE_CONFIG>
// (precisa de babel.js, react.js, scheduler.js e rtr.js nesta pasta, como os outros testes)
const fs = require('fs'), vm = require('vm'), path = require('path');
const dir = __dirname;
const html = fs.readFileSync(process.argv[2], 'utf8');
const src = html.match(/<script type="text\/babel">([\s\S]*?)<\/script>/)[1];
const codificar = (obj) => Buffer.from(JSON.stringify(obj), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// Pedidos fictícios: A já tem o recibo da entrada no app; B tem o recibo com valor errado e a quitação nova;
// C teve o recibo tirado no gerador; D é de antes do período enviado; E já foi quitado; G é aprovado sem recibo
const A = 'a0000000000000aa', B = 'b0000000000000bb', C = 'c0000000000000cc', D = 'd0000000000000dd', E = 'e0000000000000ee', G = 'f0000000000000ab';
const existentes = [
  { id: 1, description: 'Mercado', amount: 200, category: 'Alimentação', type: 'gasto', date: '2026-11-20' },
  { id: 'edd-' + A + '-r1', eddId: A + ':r1', description: 'Pedido nº 1240 · Ana Souza (entrada, Pix)', amount: 500, category: 'Vendas', type: 'receita', date: '2026-11-28', autor: 'Gerador EDD' },
  { id: 'edd-' + B + '-r2', eddId: B + ':r2', description: 'Pedido nº 1241 · Bruno Lima (entrada, Pix)', amount: 900, category: 'Vendas', type: 'receita', date: '2026-11-10', autor: 'Gerador EDD' },
  { id: 'edd-' + C + '-r9', eddId: C + ':r9', description: 'Pedido nº 1239 · Carla (entrada, Pix)', amount: 400, category: 'Vendas', type: 'receita', date: '2026-11-15', autor: 'Gerador EDD' },
  { id: 'edd-' + D + '-r0', eddId: D + ':r0', description: 'Pedido nº 1200 · Davi (entrada, Pix)', amount: 700, category: 'Vendas', type: 'receita', date: '2026-10-15', autor: 'Gerador EDD' },
  // Endereço estragado de propósito (como se outra pessoa da gestão compartilhada tivesse gravado): não vira link
  { id: 'edd-' + E + '-falta', eddId: E + ':falta', description: 'Pedido nº 1235 · falta receber', amount: 600, category: 'Vendas', type: 'receita', date: '2026-11-25', aConfirmar: true, devedor: 'Eva', autor: 'Gerador EDD', eddGerador: 'javascript:alert(1)' },
];
const pacote = {
  app: 'gerador-edd', v: 1, em: '2026-11-30T18:00:00.000Z', de: '2026-11-01',
  // Sistema de outra loja: o nome aparece no cartão e o "Quitar no gerador" volta para lá (sem o ? e o #)
  nome: 'Luxo Decor', g: 'https://luxodecor.com.br/orcamento.html?x=1#y',
  // Taxas da máquina do cartão de crédito em 1x a 10x (a baixa daqui usa)
  tx: [3.09, 5.79, 6.09, 7.99, 8.09, 8.19, 9.49, 9.68, 10.37, 11.05],
  docs: [
    // Entrada de 500 e falta 500: o pacote diz quanto já veio (rc) e quanto foi entrada (re)
    { id: A, n: '1240', tp: 'Pedido', c: 'Ana Souza', tel: '85999990000', v: 1000, s: 'Em produção', dt: '2026-11-27', pv: '2026-12-10', r: [{ id: 'r1', p: 'entrada', v: 500, d: '2026-11-28', f: 'Pix' }], falta: 500, rc: 500, re: 500 },
    // Quitação no cartão de crédito em 3x: 1000 do cliente, taxa de 6,09% (60,90), entram 939,10
    { id: B, n: '1241', tp: 'Pedido', c: 'Bruno Lima', tel: '', v: 2000, s: 'Instalado', dt: '2026-11-09', pv: '', r: [{ id: 'r2', p: 'entrada', v: 1000, d: '2026-11-10', f: 'Pix' }, { id: 'r3', p: 'restante', v: 1000, d: '2026-11-29', f: 'Cartão de crédito', x: 3, t: 6.09, l: 939.1 }], falta: 0 },
    { id: G, n: '1250', tp: 'Pedido', c: 'Gustavo Nunes', tel: '85988887777', v: 3000, s: 'Aprovado', dt: '2026-11-30', pv: '', r: [], falta: 3000 },
    // Formato errado: fica de fora
    { id: 'id ruim!', n: '1', tp: 'Pedido', c: 'X', r: [{ id: 'rx', p: 'total', v: 10, d: '2026-11-30' }], falta: 0 },
  ],
};

const memoria = (inicial) => ({ _d: { ...inicial }, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } });
const ouvintes = {};
const ctx = { console, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON, Number, String, Array, Object, Set, Map, Promise, isNaN, Blob: function () {}, URL, MessageChannel, TextDecoder };
ctx.navigator = { userAgent: 'node', platform: 'x', maxTouchPoints: 0 }; ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; ctx.innerWidth = 1300;
ctx.addEventListener = (tipo, fn) => { (ouvintes[tipo] = ouvintes[tipo] || []).push(fn); };
ctx.removeEventListener = (tipo, fn) => { ouvintes[tipo] = (ouvintes[tipo] || []).filter(f => f !== fn); };
ctx.atob = (s) => Buffer.from(s, 'base64').toString('latin1');
ctx.location = { hash: '#gerador-edd=' + codificar(pacote), pathname: '/', search: '' };
ctx.history = { replaceState: (estado, titulo, url) => { ctx.location.hash = String(url).includes('#') ? String(url).slice(String(url).indexOf('#')) : ''; } };
ctx.localStorage = memoria({ '@finapp_metas_zeradas': '1', '@finapp_transacoes': JSON.stringify(existentes) });
ctx.sessionStorage = memoria({});
ctx.document = { addEventListener() {}, removeEventListener() {}, querySelector: () => null, visibilityState: 'visible', documentElement: { setAttribute() {}, style: { setProperty() {} } }, getElementById: () => null };
ctx.matchMedia = () => ({ matches: false });
ctx.lucide = { icons: {} };
const perguntas = [];
ctx.confirm = (m) => { perguntas.push(m); return false; };
ctx.IS_REACT_ACT_ENVIRONMENT = true;
vm.createContext(ctx);
for (const f of ['babel.js', 'react.js', 'scheduler.js', 'rtr.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx);
vm.runInContext(ctx.Babel.transform(src.replace(/const container = document[\s\S]*$/, ''), { presets: ['react'] }).code + '\n;Object.assign(globalThis, { App, TelaLogin, esperandoLoginEdd, lerPacoteEdd, linkGeradorEdd, tituloPacoteEdd, lancamentosEdd, planoEdd, resumoPlanoEdd });', ctx);
const TR = ctx.ReactTestRenderer;
const act = (fn) => TR.act(() => { fn(); });
let root;
act(() => { root = TR.create(ctx.React.createElement(ctx.App)); });

const txt = (n) => (n == null ? '' : typeof n === 'string' ? n : (n.children || []).map(txt).join(''));
const tela = () => txt({ children: [].concat(root.toJSON()) }).replace(/\s/g, ' ');
const textoEl = (c) => (c == null || c === false ? '' : typeof c === 'string' || typeof c === 'number' ? String(c) : Array.isArray(c) ? c.map(textoEl).join('') : c.props ? textoEl(c.props.children) : '');
const cartao = () => root.root.findAll(n => n.type === 'section' && n.props['aria-labelledby'] === 'titulo-pacote-edd')[0];
const resumo = () => { const c = cartao(); const p = c && c.findAll(n => n.type === 'p' && n.props.id === 'resumo-pacote-edd')[0]; return p ? textoEl(p.props.children).replace(/\s+/g, ' ').trim() : ''; };
const botaoDoCartao = (t) => { const c = cartao(); const b = c && c.findAll(n => n.type === 'button').find(x => textoEl(x.props.children).includes(t)); if (!b) throw new Error('Botão não achado no cartão: ' + t); return b; };
const clicar = (t) => { const b = root.root.findAll(n => n.type === 'button').find(x => textoEl(x.props.children).includes(t)); if (!b) throw new Error('Botão não achado: ' + t); act(() => b.props.onClick({ preventDefault() {} })); };
const lsTrans = () => JSON.parse(ctx.localStorage.getItem('@finapp_transacoes') || '[]');
const por = (eddId) => lsTrans().find(t => t.eddId === eddId);
const mudarEndereco = (hash) => { ctx.location.hash = hash; act(() => { (ouvintes.hashchange || []).forEach(f => f()); }); };
// Janela da baixa: abre pelo "Recebi" (ou "Recebi parte") da conta do pedido, muda campos e confirma
const abrirBaixa = (rotulo, soParte) => {
  const titulo = soParte ? 'Recebeu só uma parte do ' + rotulo : 'Dar baixa no ' + rotulo + ': quanto recebeu e como';
  const b = root.root.findAll(n => n.type === 'button' && n.props.title === titulo)[0];
  if (!b) throw new Error('Botão não achado: ' + titulo);
  act(() => b.props.onClick());
};
const botoesDeBaixa = (comeco) => root.root.findAll(n => n.type === 'button' && String(n.props.title || '').startsWith(comeco));
const janela = () => root.root.findAll(n => n.props && n.props.role === 'dialog' && n.props['aria-labelledby'] === 'titulo-baixa-edd')[0];
const naJanela = (id) => { const j = janela(); const el = j && j.findAll(n => n.props && n.props.id === id)[0]; if (!el) throw new Error('Campo não achado na janela: ' + id); return el; };
const mudarNaJanela = (id, valor) => act(() => naJanela(id).props.onChange({ target: { value: valor } }));
const textoJanela = () => { const j = janela(); return j ? esp(textoEl(j.props.children)).trim() : ''; };
const contaJanela = () => esp(textoEl(naJanela('conta-baixa-edd').props.children)).trim();
const linkJanela = () => { const j = janela(); return j && j.findAll(n => n.type === 'a')[0]; };
const confirmarJanela = () => { const f = janela().findAll(n => n.type === 'form')[0]; act(() => f.props.onSubmit({ preventDefault() {} })); };
const fecharJanela = () => { const b = janela().findAll(n => n.type === 'button' && textoEl(n.props.children).includes('Cancelar'))[0]; act(() => b.props.onClick()); };
const baixasDe = (doc) => lsTrans().filter(t => t.eddBaixa === doc);
const check = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALHA') + ' - ' + msg); if (!cond) process.exitCode = 1; };
const esp = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ');

// 1) O pacote chega pelo endereço
check(ctx.location.hash === '', 'O endereço fica limpo depois de ler o pacote');
check(!!ctx.sessionStorage.getItem('@finapp_pacoteEdd'), 'O pacote fica guardado na aba até importar');
check(resumo() === 'Vai entrar nas suas finanças pessoais: 1 recibo novo (R$ 939,10), 2 valores a receber (R$ 3.500,00), 2 lançamentos atualizados, 2 lançamentos tirados.', 'Resumo antes de importar (' + resumo() + ')');
const notaCartao = (() => { const c = cartao(); const p = c && c.findAll(n => n.type === 'p').find(x => textoEl(x.props.children).includes('Vendas')); return p ? esp(textoEl(p.props.children)) : ''; })();
check(notaCartao.includes('os do cartão de crédito já sem a taxa da máquina (R$ 60,90 neste envio)') && notaCartao.includes('dizendo a entrada que já veio'), 'O cartão explica a taxa do cartão e a entrada (' + notaCartao + ')');
check(lsTrans().length === existentes.length, 'Nada muda antes de tocar em Importar');
const titulo = () => { const c = cartao(); const h = c && c.findAll(n => n.type === 'h3')[0]; return h ? textoEl(h.props.children).trim() : ''; };
check(titulo() === 'Recibos do gerador da Luxo Decor', 'O cartão diz de qual loja veio (' + titulo() + ')');
clicar('Quem me deve');
abrirBaixa('Pedido nº 1235');
const linkE = linkJanela();
check(linkE && linkE.props.href === 'https://eddcortinas.com.br/orcamento.html#doc=' + E, 'Endereço de gerador estragado não vira link (usa o da EDD) (' + (linkE && linkE.props.href) + ')');
fecharJanela();
check(!janela(), 'Cancelar fecha a janela da baixa');

// 2) Importar
act(() => botaoDoCartao('Importar').props.onClick());
check(!cartao(), 'O cartão some depois de importar');
check(lsTrans().length === 7, 'Lançamentos depois de importar: ' + lsTrans().length + ' (esperado 7)');
check(por(B + ':r2').amount === 1000, 'Recibo com valor diferente no gerador é atualizado');
const r3 = por(B + ':r3');
check(r3 && r3.type === 'receita' && r3.category === 'Vendas' && r3.date === '2026-11-29' && r3.autor === 'Gerador Luxo Decor', 'Recibo novo vira receita em Vendas, na data do recibo');
check(r3 && r3.amount === 939.1 && esp(r3.description) === 'Pedido nº 1241 · Bruno Lima (quitação, Cartão de crédito 3x, taxa R$ 60,90)', 'Cartão de crédito: entra o valor sem a taxa da máquina, e a descrição diz parcelas e taxa (' + (r3 && r3.amount) + ' · ' + esp(r3 && r3.description) + ')');
check(esp(por(A + ':r1').description) === 'Pedido nº 1240 · Ana Souza (entrada, Pix · falta R$ 500,00)' && por(A + ':r1').amount === 500, 'A entrada diz quanto ficou faltando (' + esp(por(A + ':r1').description) + ')');
const fa = por(A + ':falta');
check(fa && fa.aConfirmar === true && fa.devedor === 'Ana Souza' && fa.telefone === '85999990000' && fa.date === '2026-12-10' && fa.amount === 500, 'O que falta vira conta em Quem me deve, na previsão de entrega');
check(fa && fa.eddGerador === 'https://luxodecor.com.br/orcamento.html', 'A conta guarda o endereço do gerador que mandou (' + (fa && fa.eddGerador) + ')');
check(fa && esp(fa.description) === 'Pedido nº 1240 · entrada de R$ 500,00 · falta R$ 500,00' && fa.eddRecebido === 500, 'A conta a receber diz a entrada que veio e o que falta (' + esp(fa && fa.description) + ')');
const fg = por(G + ':falta');
check(fg && fg.amount === 3000 && fg.date === '2026-11-30', 'Pedido aprovado sem recibo entra inteiro, na data do pedido');
check(fg && esp(fg.description) === 'Pedido nº 1250 · sem entrada · falta receber' && fg.eddRecebido === undefined, 'Pedido sem entrada diz que não teve entrada (' + esp(fg && fg.description) + ')');
check(!por(C + ':r9') && !por(E + ':falta'), 'Recibo tirado no gerador e conta já quitada saem');
check(!!por(D + ':r0'), 'Recibo de antes do período enviado fica como está');
check(!lsTrans().some(t => /ruim/.test(String(t.eddId))), 'Item com formato errado fica de fora');
check(lsTrans().some(t => t.id === 1), 'Lançamentos da pessoa continuam');
check(!ctx.sessionStorage.getItem('@finapp_pacoteEdd'), 'O pacote sai da aba depois de importar');
check(tela().includes('Importado: 1 recibo novo'), 'Aviso depois de importar');

// 3) Quem me deve: a conta do gerador tem "Recebi" e "Recebi parte", como as outras dívidas
clicar('Quem me deve');
check(botoesDeBaixa('Dar baixa no Pedido nº').length === 2 && botoesDeBaixa('Recebeu só uma parte do Pedido nº').length === 2, 'Contas do gerador têm "Recebi" e "Recebi parte"');
check(!root.root.findAll(n => n.type === 'a' && /Quitar no gerador|Registrar entrada/.test(textoEl(n.props.children))).length, 'A lista não manda mais para o gerador');
abrirBaixa('Pedido nº 1240');
check(textoJanela().startsWith('Recebi · Pedido nº 1240Ana Souza · falta R$ 500,00 (já recebeu R$ 500,00)'), 'Janela da baixa: pedido, cliente, o que falta e o que já veio (' + textoJanela().slice(0, 90) + ')');
check(naJanela('valor-baixa-edd').props.value === '500,00' && naJanela('forma-baixa-edd').props.value === 'Pix', '"Recebi" já vem com o que falta e Pix');
check(contaJanela() === 'Entra no saldo R$ 500,00. O pedido sai de Quem me deve.', 'A janela diz o que entra e que o pedido sai (' + contaJanela() + ')');
const linkA = linkJanela();
check(linkA && linkA.props.href === 'https://luxodecor.com.br/orcamento.html#doc=' + A && String(linkA.props.title).includes('(luxodecor.com.br)'), '"Fazer o recibo no gerador" abre o pedido no gerador da loja que mandou (' + (linkA && linkA.props.href) + ')');
fecharJanela();
abrirBaixa('Pedido nº 1250', true);
check(naJanela('valor-baixa-edd').props.value === '' && linkJanela().props.href === 'https://luxodecor.com.br/orcamento.html#entrada=' + G, '"Recebi parte" vem em branco, e o recibo de um pedido sem entrada é o de entrada');
fecharJanela();
check(esp(tela()).includes('Pedido nº 1240 · entrada de R$ 500,00 · falta R$ 500,00'), 'Quem me deve mostra a entrada e o que falta');

// 4) Mandar de novo o mesmo pacote: nada duplica
mudarEndereco('#gerador-edd=' + codificar(pacote));
check(resumo().startsWith('Já está tudo igual ao gerador'), 'Mesmo pacote de novo: tudo igual (' + resumo() + ')');
act(() => botaoDoCartao('Fechar').props.onClick());
check(lsTrans().length === 7, 'Continuam 7 lançamentos');

// 5) Quitação da Ana no gerador: entra o recibo e sai a conta
const pacote2 = JSON.parse(JSON.stringify(pacote));
pacote2.docs[0].r.push({ id: 'r4', p: 'restante', v: 500, d: '2026-11-30', f: 'Pix' });
pacote2.docs[0].falta = 0;
mudarEndereco('#gerador-edd=' + codificar(pacote2));
check(resumo() === 'Vai entrar nas suas finanças pessoais: 1 recibo novo (R$ 500,00), 1 lançamento atualizado, 1 lançamento tirado.', 'Quitação: resumo (' + resumo() + ')');
act(() => botaoDoCartao('Importar').props.onClick());
check(!por(A + ':falta') && por(A + ':r4') && por(A + ':r4').amount === 500, 'Depois da quitação, Ana sai de Quem me deve');
check(esp(por(A + ':r1').description) === 'Pedido nº 1240 · Ana Souza (entrada, Pix)', 'Quitado: a entrada não fala mais do que falta');

// 5b) Entrada no cartão e pacote de um gerador antigo (sem rc, re, x, t e l)
const H = 'f0000000000000hh';
const lanc = (docs) => ctx.lancamentosEdd(ctx.lerPacoteEdd(codificar({ app: 'gerador-edd', v: 1, em: '2026-11-30T18:00:00.000Z', de: '2026-11-01', docs })), '2026-11-30');
const novoCartao = lanc([{ id: H, n: '1260', tp: 'Pedido', c: 'Helena', v: 2000, dt: '2026-11-30', r: [{ id: 'r7', p: 'entrada', v: 1000, d: '2026-11-30', f: 'Cartão de crédito', x: 2, t: 5.79, l: 942.1 }], falta: 1000, rc: 1000, re: 1000 }]);
check(novoCartao.length === 2 && novoCartao[0].amount === 942.1 && esp(novoCartao[0].description) === 'Pedido nº 1260 · Helena (entrada, Cartão de crédito 2x, taxa R$ 57,90 · falta R$ 1.000,00)'
  && esp(novoCartao[1].description) === 'Pedido nº 1260 · entrada de R$ 1.000,00 · falta R$ 1.000,00' && novoCartao[1].amount === 1000 && novoCartao[1].eddRecebido === 1000,
  'Entrada no cartão 2x: entra 942,10, e a conta a receber diz a entrada cheia (' + novoCartao.map(t => t.amount + ' ' + esp(t.description)).join(' | ') + ')');
const antigo = lanc([{ id: H, n: '1260', tp: 'Pedido', c: 'Helena', v: 2000, dt: '2026-11-30', r: [{ id: 'r7', p: 'entrada', v: 1000, d: '2026-11-30', f: 'Cartão de crédito' }], falta: 1000 }]);
check(antigo[0].amount === 1000 && esp(antigo[1].description) === 'Pedido nº 1260 · entrada de R$ 1.000,00 · falta R$ 1.000,00' && antigo[1].eddRecebido === 1000,
  'Pacote de gerador antigo: soma a entrada pelos recibos que vieram (' + antigo.map(t => t.amount + ' ' + esp(t.description)).join(' | ') + ')');
const misto = lanc([{ id: H, n: '1260', tp: 'Pedido', c: 'Helena', v: 2000, dt: '2026-11-30', r: [], falta: 500, rc: 1500, re: 1000 }]);
check(esp(misto[0].description) === 'Pedido nº 1260 · já recebeu R$ 1.500,00 · falta R$ 500,00', 'Entrada e outro pagamento: "já recebeu" (' + esp(misto[0].description) + ')');
const taxaRuim = lanc([{ id: H, n: '1260', tp: 'Pedido', c: 'Helena', v: 2000, dt: '2026-11-30', r: [{ id: 'r8', p: 'total', v: 100, d: '2026-11-30', f: 'Pix', l: 900, x: 'muitas' }], falta: 0 }]);
check(taxaRuim[0].amount === 100 && esp(taxaRuim[0].description) === 'Pedido nº 1260 · Helena (pagamento, Pix)', 'Líquido maior que o valor ou parcelas estranhas: ficam de fora (' + esp(taxaRuim[0].description) + ')');

// 6) Link estragado
mudarEndereco('#gerador-edd=bmFkYQ');
check(tela().includes('O link do gerador veio incompleto') && !cartao(), 'Link estragado mostra aviso e nenhum cartão');
check(ctx.location.hash === '', 'Link estragado também sai do endereço');

// 7) Endereço do gerador: só https, sem usuário e senha, sem ? nem #
check(ctx.linkGeradorEdd('javascript:alert(1)') === '' && ctx.linkGeradorEdd('http://loja.com.br/orcamento.html') === '' && ctx.linkGeradorEdd('https://a:b@loja.com.br/x') === '' && ctx.linkGeradorEdd('') === '', 'Endereço de gerador que não é https fica de fora');
check(ctx.linkGeradorEdd('https://loja.com.br/orcamento.html?a=1#doc=x') === 'https://loja.com.br/orcamento.html', 'Endereço de gerador fica sem ? e #');
check(ctx.tituloPacoteEdd({ nome: '' }) === 'Recibos do gerador', 'Pacote sem nome da loja: "Recibos do gerador"');

// 8) Tela de login com recibos esperando (quem ainda não entrou na conta)
const esperando = ctx.esperandoLoginEdd(ctx.lerPacoteEdd(codificar(pacote)));
let login;
const nada = () => {};
act(() => { login = TR.create(ctx.React.createElement(ctx.TelaLogin, { estado: 'fora', aoGoogle: nada, aoEntrar: nada, aoCriar: nada, aoEsqueci: nada, traduzir: () => '', aoTentarDeNovo: nada, avisoExterno: '', recibosEsperando: esperando })); });
const caixa = login.root.findAll(n => n.props && n.props.id === 'login-recibos-edd')[0];
const textoCaixa = caixa ? textoEl(caixa.props.children).replace(/\s+/g, ' ').trim() : '';
check(textoCaixa === 'Recibos do gerador da Luxo DecorChegaram 3 recibos e 2 valores a receber. Entre na sua conta, ou crie uma, para conferir e importar.', 'Login avisa o que chegou do gerador (' + textoCaixa + ')');
const um = ctx.esperandoLoginEdd({ nome: 'EDD Cortinas', docs: [{ recibos: [{}], falta: 0 }] });
check(um.titulo === 'Recibos do gerador da EDD Cortinas' && um.texto.startsWith('Chegou 1 recibo. Entre'), 'Um recibo só: "Chegou 1 recibo"');
act(() => { login.update(ctx.React.createElement(ctx.TelaLogin, { estado: 'fora', aoGoogle: nada, aoEntrar: nada, aoCriar: nada, aoEsqueci: nada, traduzir: () => '', aoTentarDeNovo: nada, avisoExterno: '', recibosEsperando: null })); });
check(!login.root.findAll(n => n.props && n.props.id === 'login-recibos-edd').length, 'Sem recibos esperando, o login fica como sempre');
// 9) Baixa dada aqui: entrada no cartão, o mesmo envio de novo, o recibo do gerador no lugar dela, quitação
const confirmarSempre = (fn) => { const antes = ctx.confirm; ctx.confirm = (m) => { perguntas.push(m); return true; }; try { fn(); } finally { ctx.confirm = antes; } };
clicar('Quem me deve');
abrirBaixa('Pedido nº 1250', true);
confirmarJanela();
check(textoJanela().includes('Digite quanto recebeu') && !baixasDe(G).length, 'Sem valor: a janela pede o valor e nada muda');
mudarNaJanela('valor-baixa-edd', '3.500,00');
confirmarJanela();
check(textoJanela().includes('O valor passa do que falta receber deste pedido (R$ 3.000,00).') && !baixasDe(G).length, 'Mais do que falta: a janela avisa e nada muda');
mudarNaJanela('valor-baixa-edd', '1000');
mudarNaJanela('forma-baixa-edd', 'Cartão de crédito');
mudarNaJanela('parcelas-baixa-edd', '3');
check(contaJanela() === 'Taxa da máquina em 3x: R$ 60,90 (6,09%). Entra no saldo R$ 939,10. Fica faltando R$ 2.000,00 em Quem me deve.', 'Cartão 3x: a janela mostra a taxa da máquina e o que entra (' + contaJanela() + ')');
const opcoes = naJanela('parcelas-baixa-edd').findAll(n => n.type === 'option').map(o => textoEl(o.props.children));
check(opcoes.length === 10 && opcoes[0] === '1x (taxa 3,09%)' && opcoes[9] === '10x (taxa 11,05%)', 'Parcelas de 1x a 10x com as taxas que vieram do gerador (' + opcoes[0] + ' … ' + opcoes[9] + ')');
confirmarJanela();
check(!janela(), 'Confirmar fecha a janela');
const bG = baixasDe(G)[0];
check(bG && bG.amount === 939.1 && bG.eddBruto === 1000 && bG.eddParte === 'entrada' && bG.eddForma === 'Cartão de crédito' && bG.eddParcelas === 3 && bG.eddTaxa === 6.09 && bG.eddBaixaRc === 0,
  'A baixa entra com o que caiu no caixa e guarda o valor cheio, a parte e a taxa (' + (bG && [bG.amount, bG.eddBruto, bG.eddParte, bG.eddParcelas, bG.eddTaxa].join(' ')) + ')');
check(bG && bG.type === 'receita' && bG.category === 'Vendas' && bG.aConfirmar === false && !!bG.confirmadoEm && bG.devedor === 'Gustavo Nunes' && bG.eddId === undefined, 'A baixa é receita em Vendas, já confirmada e no nome do cliente');
check(bG && esp(bG.description) === 'Pedido nº 1250 (entrada, Cartão de crédito 3x, taxa R$ 60,90, baixa no EddFinança · falta R$ 2.000,00)', 'Descrição da baixa (' + esp(bG && bG.description) + ')');
const fG = por(G + ':falta');
check(fG && fG.amount === 2000 && esp(fG.description) === 'Pedido nº 1250 · entrada de R$ 1.000,00 · falta R$ 2.000,00' && fG.eddRecebido === 1000 && fG.eddEntrada === 1000,
  'A conta fica com o que falta e diz a entrada (' + (fG && fG.amount + ' · ' + esp(fG.description)) + ')');
check(tela().includes('Recebido: R$ 939,10 entrou no saldo. Falta R$ 2.000,00 do Pedido nº 1250'), 'Aviso depois da baixa');

// O gerador ainda não sabe: mandar de novo não muda nada
mudarEndereco('#gerador-edd=' + codificar(pacote2));
check(resumo().startsWith('Já está tudo igual ao gerador'), 'Mesmo envio depois da baixa: tudo igual, a baixa daqui vale (' + resumo() + ')');
act(() => botaoDoCartao('Fechar').props.onClick());

// O mesmo recibo feito no gerador: ele toma o lugar da baixa daqui
const pacote3 = JSON.parse(JSON.stringify(pacote2));
const gDoc = pacote3.docs.find(d => d.id === G);
gDoc.r = [{ id: 'r10', p: 'entrada', v: 1000, d: '2026-12-01', f: 'Cartão de crédito', x: 3, t: 6.09, l: 939.1 }];
Object.assign(gDoc, { falta: 2000, rc: 1000, re: 1000 });
mudarEndereco('#gerador-edd=' + codificar(pacote3));
check(resumo() === 'Vai entrar nas suas finanças pessoais: 1 recibo novo (R$ 939,10), 1 baixa daqui trocada pelo recibo do gerador.', 'Recibo do gerador da mesma entrada: resumo (' + resumo() + ')');
act(() => botaoDoCartao('Importar').props.onClick());
const somaG = lsTrans().filter(t => (t.eddId && t.eddId.startsWith(G + ':') && !t.aConfirmar) || t.eddBaixa === G).reduce((a, t) => a + t.amount, 0);
check(!baixasDe(G).length && por(G + ':r10') && por(G + ':r10').amount === 939.1 && Math.abs(somaG - 939.1) < 0.001, 'A baixa sai e fica o recibo do gerador: a entrada conta uma vez só (' + somaG + ')');
check(por(G + ':falta') && por(G + ':falta').amount === 2000 && esp(por(G + ':falta').description) === 'Pedido nº 1250 · entrada de R$ 1.000,00 · falta R$ 2.000,00', 'A conta continua com o que falta');

// O resto, tudo de uma vez, no Pix
clicar('Quem me deve');
abrirBaixa('Pedido nº 1250');
check(naJanela('valor-baixa-edd').props.value === '2.000,00' && contaJanela() === 'Entra no saldo R$ 2.000,00. O pedido sai de Quem me deve.', '"Recebi" com o resto (' + contaJanela() + ')');
confirmarJanela();
const inteira = lsTrans().find(t => t.id === 'edd-' + G + '-falta');
check(!por(G + ':falta') && inteira && inteira.eddBaixa === G && inteira.eddParte === 'restante' && inteira.amount === 2000 && inteira.eddBaixaRc === 1000 && inteira.eddPendente && inteira.eddPendente.eddId === G + ':falta',
  'Recebido tudo: a conta vira a baixa e guarda como era (' + (inteira && [inteira.eddParte, inteira.amount, inteira.eddBaixaRc].join(' ')) + ')');
check(inteira && esp(inteira.description) === 'Pedido nº 1250 (quitação, Pix, baixa no EddFinança)', 'Descrição da quitação dada aqui (' + esp(inteira && inteira.description) + ')');
check(!botoesDeBaixa('Dar baixa no Pedido nº 1250').length && esp(tela()).includes('Gustavo Nunes · Pedido nº 1250 (quitação, Pix, baixa no EddFinança)'), 'O pedido sai de Quem me deve e aparece em Já recebidos');

// Desfazer: a conta volta como estava
clicar('Extrato');
const desfazer = root.root.findAll(n => n.type === 'button' && textoEl(n.props.children) === 'desfazer');
check(desfazer.length === 1, 'No extrato, a baixa tem "desfazer" (' + desfazer.length + ')');
confirmarSempre(() => act(() => desfazer[0].props.onClick()));
check(esp(perguntas[perguntas.length - 1]).startsWith('Desfazer a baixa de "Pedido nº 1250 (quitação, Pix, baixa no EddFinança)" (R$ 2.000,00)?'), 'Pergunta antes de desfazer');
const voltou = por(G + ':falta');
check(voltou && voltou.id === 'edd-' + G + '-falta' && voltou.aConfirmar === true && voltou.amount === 2000 && !baixasDe(G).length && esp(voltou.description) === 'Pedido nº 1250 · entrada de R$ 1.000,00 · falta R$ 2.000,00',
  'Desfeita: a conta volta para Quem me deve como estava');

// Baixa de tudo de novo e, depois, a quitação feita no gerador
clicar('Quem me deve');
abrirBaixa('Pedido nº 1250');
confirmarJanela();
const pacote4 = JSON.parse(JSON.stringify(pacote3));
const gDoc4 = pacote4.docs.find(d => d.id === G);
gDoc4.r.push({ id: 'r11', p: 'restante', v: 2000, d: '2026-12-03', f: 'Pix' });
gDoc4.falta = 0; delete gDoc4.rc; delete gDoc4.re;
mudarEndereco('#gerador-edd=' + codificar(pacote4));
check(resumo() === 'Vai entrar nas suas finanças pessoais: 1 recibo novo (R$ 2.000,00), 1 lançamento atualizado, 1 baixa daqui trocada pelo recibo do gerador.', 'Quitação feita no gerador depois da baixa: resumo (' + resumo() + ')');
act(() => botaoDoCartao('Importar').props.onClick());
check(!baixasDe(G).length && !por(G + ':falta') && por(G + ':r11') && por(G + ':r11').id === 'edd-' + G + '-r11', 'Fica o recibo de quitação do gerador, sem a baixa daqui');

// Pedido inteiro com baixa aqui, e o gerador aumenta o pedido: a conta nova não repete o id da baixa
const K = 'f0000000000000kk';
const pacote5 = JSON.parse(JSON.stringify(pacote4));
pacote5.docs.push({ id: K, n: '1270', tp: 'Pedido', c: 'Karina Dias', v: 800, dt: '2026-12-02', r: [], falta: 800 });
mudarEndereco('#gerador-edd=' + codificar(pacote5));
act(() => botaoDoCartao('Importar').props.onClick());
clicar('Quem me deve');
abrirBaixa('Pedido nº 1270');
confirmarJanela();
check(baixasDe(K).length === 1 && baixasDe(K)[0].eddParte === 'total' && esp(baixasDe(K)[0].description) === 'Pedido nº 1270 (pagamento, Pix, baixa no EddFinança)', 'Pedido sem entrada pago de uma vez: "pagamento"');
const pacote6 = JSON.parse(JSON.stringify(pacote5));
pacote6.docs.find(d => d.id === K).falta = 1000;
mudarEndereco('#gerador-edd=' + codificar(pacote6));
check(resumo() === 'Vai entrar nas suas finanças pessoais: 1 valor a receber (R$ 200,00).', 'Pedido aumentou no gerador: só a diferença volta a faltar (' + resumo() + ')');
act(() => botaoDoCartao('Importar').props.onClick());
const ids = lsTrans().map(t => String(t.id));
const novaK = por(K + ':falta');
check(new Set(ids).size === ids.length && novaK && novaK.id !== 'edd-' + K + '-falta' && novaK.amount === 200 && esp(novaK.description) === 'Pedido nº 1270 · já recebeu R$ 800,00 · falta R$ 200,00' && baixasDe(K).length === 1,
  'A conta nova tem outro id e diz o que já veio (' + (novaK && novaK.id + ' · ' + esp(novaK.description)) + ')');

// Apagar a baixa: o valor volta para a conta
clicar('Extrato');
const lixo = root.root.findAll(n => n.type === 'button' && n.props['aria-label'] === 'Excluir ' + baixasDe(K)[0].description)[0];
confirmarSempre(() => act(() => lixo.props.onClick()));
check(esp(perguntas[perguntas.length - 1]).startsWith('Apagar esta baixa de pedido do gerador?') && !baixasDe(K).length && por(K + ':falta').amount === 1000 && esp(por(K + ':falta').description) === 'Pedido nº 1270 · sem entrada · falta receber',
  'Apagada a baixa, o valor volta para a conta (' + esp(por(K + ':falta').description) + ')');

// Baixa maior que o recibo que veio do gerador: ela diminui (e a taxa do cartão é refeita)
const M = 'f0000000000000mm';
const baixaM = { id: 77, type: 'receita', category: 'Vendas', amount: 2817.3, date: '2026-12-01', aConfirmar: false, confirmadoEm: '2026-12-01', devedor: 'Marta', eddBaixa: M, eddBruto: 3000, eddBaixaRc: 0, eddParte: 'total', eddRotulo: 'Pedido nº 1280', eddForma: 'Cartão de crédito', eddParcelas: 3, eddTaxa: 6.09 };
const pacoteM = ctx.lerPacoteEdd(codificar({ app: 'gerador-edd', v: 1, em: '2026-12-02T18:00:00.000Z', de: '2026-11-01', docs: [{ id: M, n: '1280', tp: 'Pedido', c: 'Marta', v: 3000, dt: '2026-11-30', r: [{ id: 'r1', p: 'entrada', v: 1000, d: '2026-12-01', f: 'Pix' }], falta: 2000, rc: 1000, re: 1000 }] }));
const planoM = ctx.planoEdd([baixaM], pacoteM, '2026-12-02');
const mudouM = planoM.baixasAlteradas[0];
check(!planoM.baixasTiradas.length && mudouM && mudouM.d.eddBruto === 2000 && mudouM.d.amount === 1878.2 && mudouM.d.eddBaixaRc === 1000 && esp(mudouM.d.description) === 'Pedido nº 1280 (pagamento, Cartão de crédito 3x, taxa R$ 121,80, baixa no EddFinança)',
  'Baixa de 3.000 e recibo de 1.000 no gerador: a baixa fica com 2.000 (' + (mudouM && [mudouM.d.eddBruto, mudouM.d.amount].join(' ')) + ')');
check(!planoM.novos.some(d => d.aConfirmar) && planoM.novos.length === 1 && esp(ctx.resumoPlanoEdd(planoM)) === '1 recibo novo (R$ 1.000,00), 1 baixa daqui trocada pelo recibo do gerador', 'Nada volta a faltar, e o resumo conta a troca (' + ctx.resumoPlanoEdd(planoM) + ')');

process.exit(process.exitCode || 0);
