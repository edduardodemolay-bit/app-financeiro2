// Testa os recibos do gerador da EDD Cortinas: pacote no endereço (#gerador-edd=...), Importar,
// "Quitar no gerador" em Quem me deve, enviar de novo sem duplicar, quitação e link estragado.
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
  { id: 'edd-' + E + '-falta', eddId: E + ':falta', description: 'Pedido nº 1235 · falta receber', amount: 600, category: 'Vendas', type: 'receita', date: '2026-11-25', aConfirmar: true, devedor: 'Eva', autor: 'Gerador EDD' },
];
const pacote = {
  app: 'gerador-edd', v: 1, em: '2026-11-30T18:00:00.000Z', de: '2026-11-01',
  docs: [
    { id: A, n: '1240', tp: 'Pedido', c: 'Ana Souza', tel: '85999990000', v: 1000, s: 'Em produção', dt: '2026-11-27', pv: '2026-12-10', r: [{ id: 'r1', p: 'entrada', v: 500, d: '2026-11-28', f: 'Pix' }], falta: 500 },
    { id: B, n: '1241', tp: 'Pedido', c: 'Bruno Lima', tel: '', v: 2000, s: 'Instalado', dt: '2026-11-09', pv: '', r: [{ id: 'r2', p: 'entrada', v: 1000, d: '2026-11-10', f: 'Pix' }, { id: 'r3', p: 'restante', v: 1000, d: '2026-11-29', f: 'Cartão de crédito' }], falta: 0 },
    { id: G, n: '1250', tp: 'Pedido', c: 'Gustavo Nunes', tel: '85988887777', v: 3000, s: 'Aprovado', dt: '2026-11-30', pv: '', r: [], falta: 3000 },
    // Formato errado: fica de fora
    { id: 'id ruim!', n: '1', tp: 'Pedido', c: 'X', r: [{ id: 'rx', p: 'total', v: 10, d: '2026-11-30' }], falta: 0 },
  ],
};

const memoria = (inicial) => ({ _d: { ...inicial }, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } });
const ouvintes = {};
const ctx = { console, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON, Number, String, Array, Object, Set, Map, Promise, isNaN, Blob: function () {}, URL: {}, MessageChannel, TextDecoder };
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
vm.runInContext(ctx.Babel.transform(src.replace(/const container = document[\s\S]*$/, ''), { presets: ['react'] }).code + '\n;globalThis.App = App;', ctx);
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

// 1) O pacote chega pelo endereço
check(ctx.location.hash === '', 'O endereço fica limpo depois de ler o pacote');
check(!!ctx.sessionStorage.getItem('@finapp_pacoteEdd'), 'O pacote fica guardado na aba até importar');
check(resumo() === 'Vai entrar nas suas finanças pessoais: 1 recibo novo (R$ 1.000,00), 2 valores a receber (R$ 3.500,00), 1 lançamento atualizado, 2 lançamentos tirados.', 'Resumo antes de importar (' + resumo() + ')');
check(lsTrans().length === existentes.length, 'Nada muda antes de tocar em Importar');

// 2) Importar
act(() => botaoDoCartao('Importar').props.onClick());
check(!cartao(), 'O cartão some depois de importar');
check(lsTrans().length === 7, 'Lançamentos depois de importar: ' + lsTrans().length + ' (esperado 7)');
check(por(B + ':r2').amount === 1000, 'Recibo com valor diferente no gerador é atualizado');
const r3 = por(B + ':r3');
check(r3 && r3.type === 'receita' && r3.category === 'Vendas' && r3.date === '2026-11-29' && r3.autor === 'Gerador EDD' && r3.description === 'Pedido nº 1241 · Bruno Lima (quitação, Cartão de crédito)', 'Recibo novo vira receita em Vendas, na data do recibo');
const fa = por(A + ':falta');
check(fa && fa.aConfirmar === true && fa.devedor === 'Ana Souza' && fa.telefone === '85999990000' && fa.date === '2026-12-10' && fa.amount === 500, 'O que falta vira conta em Quem me deve, na previsão de entrega');
const fg = por(G + ':falta');
check(fg && fg.amount === 3000 && fg.date === '2026-11-30', 'Pedido aprovado sem recibo entra inteiro, na data do pedido');
check(!por(C + ':r9') && !por(E + ':falta'), 'Recibo tirado no gerador e conta já quitada saem');
check(!!por(D + ':r0'), 'Recibo de antes do período enviado fica como está');
check(!lsTrans().some(t => /ruim/.test(String(t.eddId))), 'Item com formato errado fica de fora');
check(lsTrans().some(t => t.id === 1), 'Lançamentos da pessoa continuam');
check(!ctx.sessionStorage.getItem('@finapp_pacoteEdd'), 'O pacote sai da aba depois de importar');
check(tela().includes('Gerador EDD: 1 recibo novo'), 'Aviso depois de importar');

// 3) Quem me deve: conta do gerador se quita no gerador
clicar('Quem me deve');
const links = root.root.findAll(n => n.type === 'a' && textoEl(n.props.children).includes('Quitar no gerador'));
check(links.length === 2 && links.some(a => a.props.href === 'https://eddcortinas.com.br/orcamento.html#doc=' + A), 'Contas do gerador têm "Quitar no gerador", que abre o pedido no gerador');
check(!root.root.findAll(n => n.type === 'button').some(b => textoEl(b.props.children).includes('Recebi parte')), 'Contas do gerador não têm "Recebi parte"');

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
check(resumo() === 'Vai entrar nas suas finanças pessoais: 1 recibo novo (R$ 500,00), 1 lançamento tirado.', 'Quitação: resumo (' + resumo() + ')');
act(() => botaoDoCartao('Importar').props.onClick());
check(!por(A + ':falta') && por(A + ':r4') && por(A + ':r4').amount === 500, 'Depois da quitação, Ana sai de Quem me deve');

// 6) Link estragado
mudarEndereco('#gerador-edd=bmFkYQ');
check(tela().includes('O link do gerador da EDD veio incompleto') && !cartao(), 'Link estragado mostra aviso e nenhum cartão');
check(ctx.location.hash === '', 'Link estragado também sai do endereço');
process.exit(process.exitCode || 0);
