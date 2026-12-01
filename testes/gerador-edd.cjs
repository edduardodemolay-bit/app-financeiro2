// Testa os recibos do gerador de orçamentos (o da EDD Cortinas e os dos sistemas das outras lojas): pacote no
// endereço (#gerador-edd=...), Importar, "Quitar no gerador" e "Registrar entrada" em Quem me deve (voltam ao
// gerador que mandou), entrada e o que falta na descrição, taxa da máquina no cartão de crédito, enviar de novo
// sem duplicar, quitação, pacote de gerador antigo, link estragado e o aviso na tela de login.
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
vm.runInContext(ctx.Babel.transform(src.replace(/const container = document[\s\S]*$/, ''), { presets: ['react'] }).code + '\n;Object.assign(globalThis, { App, TelaLogin, esperandoLoginEdd, lerPacoteEdd, linkGeradorEdd, tituloPacoteEdd, lancamentosEdd });', ctx);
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
const linkE = root.root.findAll(n => n.type === 'a' && typeof n.props.href === 'string' && n.props.href.endsWith('#doc=' + E))[0];
check(linkE && linkE.props.href === 'https://eddcortinas.com.br/orcamento.html#doc=' + E, 'Endereço de gerador estragado não vira link (usa o da EDD)');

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

// 3) Quem me deve: conta do gerador se quita no gerador
clicar('Quem me deve');
const links = root.root.findAll(n => n.type === 'a' && textoEl(n.props.children).includes('Quitar no gerador'));
check(links.length === 2 && links.every(a => a.props.href.startsWith('https://luxodecor.com.br/orcamento.html#doc=')) && links.some(a => a.props.href === 'https://luxodecor.com.br/orcamento.html#doc=' + A), 'Contas do gerador têm "Quitar no gerador", que abre o pedido no gerador da loja que mandou');
check(links.every(a => String(a.props.title).includes('(luxodecor.com.br)')), 'O link mostra o site do gerador ao passar o mouse');
check(!root.root.findAll(n => n.type === 'button').some(b => textoEl(b.props.children).includes('Recebi parte')), 'Contas do gerador não têm "Recebi parte"');
const entradas = root.root.findAll(n => n.type === 'a' && textoEl(n.props.children).includes('Registrar entrada'));
check(entradas.length === 1 && entradas[0].props.href === 'https://luxodecor.com.br/orcamento.html#entrada=' + G && String(entradas[0].props.title).includes('(luxodecor.com.br)'),
  'Só o pedido sem entrada tem "Registrar entrada", que abre o recibo de entrada no gerador da loja (' + entradas.map(a => a.props.href).join(', ') + ')');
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
process.exit(process.exitCode || 0);
