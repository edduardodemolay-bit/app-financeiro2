// Testa as categorias de empresa: o botão "Usar categorias de empresa" no Planejamento (cria as que faltam, já
// confirmadas, sem repetir nome que já existe e trazendo de volta a que tinha ficado só num mês), o histórico,
// o ajuste do valor de uma categoria de nome longo, e as palavras que levam o extrato (OFX) e o lançamento
// rápido para essas categorias (só em quem usa as categorias de empresa).
// Uso: node testes/categorias-empresa.cjs <index.html sem FIREBASE_CONFIG>
// (precisa de babel.js, react.js, scheduler.js e rtr.js nesta pasta, como os outros testes)
const fs = require('fs'), vm = require('vm'), path = require('path');
const dir = __dirname;
const html = fs.readFileSync(process.argv[2], 'utf8');
const src = html.match(/<script type="text\/babel">([\s\S]*?)<\/script>/)[1];

const MES = new Date().toISOString().slice(0, 7);
// Conta que já tinha: "Pets" (gasto, confirmada), "Marketing" (gasto, ficou só em outubro),
// "Rendimentos" (ganho) e "Aluguel" como ganho (aluguel recebido: o gasto "Aluguel" não pode repetir o nome)
const extrasAntes = {
  entrada: ['Rendimentos', 'Aluguel'],
  saida: ['Pets', 'Marketing'],
  info: {
    'entrada:Rendimentos': { criadaEm: '2026-09', confirmada: true },
    'entrada:Aluguel': { criadaEm: '2026-09', confirmada: true },
    'saida:Pets': { criadaEm: '2026-09', confirmada: true },
    'saida:Marketing': { criadaEm: '2026-10', confirmada: false, ate: '2026-10' },
  },
};
const existentes = [{ id: 1, description: 'Ração', amount: 120, category: 'Pets', type: 'gasto', date: MES + '-02' }];

const memoria = (inicial) => ({ _d: { ...inicial }, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } });
const ouvintes = {};
const ctx = { console, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON, Number, String, Array, Object, Set, Map, Promise, isNaN, Blob: function () {}, URL, MessageChannel, TextDecoder };
ctx.navigator = { userAgent: 'node', platform: 'x', maxTouchPoints: 0 }; ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; ctx.innerWidth = 1300;
ctx.addEventListener = (tipo, fn) => { (ouvintes[tipo] = ouvintes[tipo] || []).push(fn); };
ctx.removeEventListener = (tipo, fn) => { ouvintes[tipo] = (ouvintes[tipo] || []).filter(f => f !== fn); };
ctx.atob = (s) => Buffer.from(s, 'base64').toString('latin1');
ctx.location = { hash: '', pathname: '/', search: '' };
ctx.history = { replaceState() {} };
ctx.localStorage = memoria({ '@finapp_metas_zeradas': '1', '@finapp_transacoes': JSON.stringify(existentes), '@finapp_categorias': JSON.stringify(extrasAntes) });
ctx.sessionStorage = memoria({});
ctx.document = { addEventListener() {}, removeEventListener() {}, querySelector: () => null, visibilityState: 'visible', documentElement: { setAttribute() {}, style: { setProperty() {} } }, getElementById: () => null };
ctx.matchMedia = () => ({ matches: false });
ctx.lucide = { icons: {} };
const perguntas = [];
let resposta = false;
ctx.confirm = (m) => { perguntas.push(m); return resposta; };
ctx.IS_REACT_ACT_ENVIRONMENT = true;
vm.createContext(ctx);
for (const f of ['babel.js', 'react.js', 'scheduler.js', 'rtr.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx);
vm.runInContext(ctx.Babel.transform(src.replace(/const container = document[\s\S]*$/, ''), { presets: ['react'] }).code
  + '\n;Object.assign(globalThis, { App, categoriaOfx, interpretarTexto, montarCategorias, CATEGORIAS_ENTRADA, CATEGORIAS_SAIDA, CATEGORIAS_EMPRESA });', ctx);
const TR = ctx.ReactTestRenderer;
const act = (fn) => TR.act(() => { fn(); });

const esp = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
const textoEl = (c) => (c == null || c === false ? '' : typeof c === 'string' || typeof c === 'number' ? String(c) : Array.isArray(c) ? c.map(textoEl).join('') : c.props ? textoEl(c.props.children) : '');
const check = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALHA') + ' - ' + msg); if (!cond) process.exitCode = 1; };
const lsJSON = (k, padrao) => JSON.parse(ctx.localStorage.getItem(k) || padrao);

// ===== 1) Palavras do extrato e do lançamento rápido =====
const E_EMPRESA = ctx.montarCategorias(ctx.CATEGORIAS_ENTRADA, ctx.CATEGORIAS_EMPRESA.entrada);
const S_EMPRESA = ctx.montarCategorias(ctx.CATEGORIAS_SAIDA, ctx.CATEGORIAS_EMPRESA.saida);
const E_PESSOAL = ctx.montarCategorias(ctx.CATEGORIAS_ENTRADA, []);
const S_PESSOAL = ctx.montarCategorias(ctx.CATEGORIAS_SAIDA, []);
check(ctx.CATEGORIAS_EMPRESA.saida.length === 9 && ctx.CATEGORIAS_EMPRESA.entrada.length === 2, 'Lista: 9 categorias de saída e 2 de entrada');

const extrato = [
  // [texto do banco, entrada?, categoria na conta de empresa, categoria na conta pessoal]
  ['PAGTO ENEL CEARÁ', false, 'Água, luz e internet', 'Moradia'],
  ['TAR PACOTE SERVICOS', false, 'Tarifas do banco e da maquininha', 'Outros'],
  ['CIELO TAXA EQUIPAMENTO', false, 'Tarifas do banco e da maquininha', 'Outros'],
  ['PAG ALUGUEL LOJA', false, 'Aluguel', 'Moradia'],
  ['PIX ENVIADO TECIDOS NORDESTE LTDA', false, 'Fornecedores e materiais', 'Outros'],
  ['PIX ENVIADO JOSE CARLOS INSTALADOR', false, 'Instalação e fretes', 'Outros'],
  ['PAGTO BOLETO GRAFICA RAPIDA', false, 'Marketing', 'Outros'],
  ['FACEBK *ANUNCIOS', false, 'Marketing', 'Outros'],
  ['PAGAMENTO DAS SIMPLES NACIONAL', false, 'Impostos', 'Outros'],
  ['PIX ENVIADO COMISSAO VENDEDOR', false, 'Salários e comissões', 'Outros'],
  ['COMPRA CARTAO DEB POSTO IPIRANGA', false, 'Transporte', 'Transporte'],
  ['SUPERMERCADO ATACADAO', false, 'Alimentação', 'Alimentação'],
  ['RENDIMENTO APLICACAO', true, 'Rendimentos', 'Outros'],
  ['CIELO VENDAS CREDITO', true, 'Vendas', 'Vendas'],
  ['PIX RECEBIDO MANUTENCAO PERSIANAS', true, 'Serviços e manutenção', 'Outros'],
];
const errosEmpresa = extrato.filter(([d, ent, cat]) => ctx.categoriaOfx(d, ent, E_EMPRESA, S_EMPRESA).categoria !== cat)
  .map(([d, ent]) => d + ' -> ' + ctx.categoriaOfx(d, ent, E_EMPRESA, S_EMPRESA).categoria);
check(!errosEmpresa.length, 'Extrato, conta de empresa: cada linha vai para a categoria de empresa certa' + (errosEmpresa.length ? ' (' + errosEmpresa.join('; ') + ')' : ''));
const errosPessoal = extrato.filter(([d, ent, , cat]) => ctx.categoriaOfx(d, ent, E_PESSOAL, S_PESSOAL).categoria !== cat)
  .map(([d, ent]) => d + ' -> ' + ctx.categoriaOfx(d, ent, E_PESSOAL, S_PESSOAL).categoria);
check(!errosPessoal.length, 'Extrato, conta pessoal: continua como antes' + (errosPessoal.length ? ' (' + errosPessoal.join('; ') + ')' : ''));

const frases = [
  // [frase, categoria na conta de empresa, categoria na conta pessoal]
  ['paguei 1800 de aluguel', 'Aluguel', 'Moradia'],
  ['paguei 182 de luz', 'Água, luz e internet', 'Moradia'],
  ['paguei 640 de comissão do vendedor', 'Salários e comissões', 'Outros'],
  ['paguei 1200 de salário do funcionário', 'Salários e comissões', 'Outros'],
  ['paguei 612 de imposto', 'Impostos', 'Outros'],
  ['gastei 350 de frete', 'Instalação e fretes', 'Outros'],
  ['comprei 950 de tecido', 'Fornecedores e materiais', 'Outros'],
  ['gastei 200 de anúncio no instagram', 'Marketing', 'Outros'],
  ['gastei 46 na padaria', 'Alimentação', 'Alimentação'],
];
const HOJE = '2026-12-04';
const errosFrase = [];
frases.forEach(([f, catEmp, catPes]) => {
  const emp = ctx.interpretarTexto(f, E_EMPRESA, S_EMPRESA, HOJE);
  const pes = ctx.interpretarTexto(f, E_PESSOAL, S_PESSOAL, HOJE);
  if (!emp || emp.category !== catEmp) errosFrase.push(f + ' (empresa) -> ' + (emp && emp.category));
  if (!emp || emp.type === 'receita') errosFrase.push(f + ' (empresa) virou ganho');
  if (!pes || pes.category !== catPes) errosFrase.push(f + ' (pessoal) -> ' + (pes && pes.category));
});
const manut = ctx.interpretarTexto('recebi 280 da manutenção do condomínio', E_EMPRESA, S_EMPRESA, HOJE);
if (!manut || manut.type !== 'receita' || manut.category !== 'Serviços e manutenção') errosFrase.push('manutenção -> ' + (manut && manut.type + '/' + manut.category));
check(!errosFrase.length, 'Lançamento rápido: frases de empresa vão para as categorias de empresa; na conta pessoal nada muda' + (errosFrase.length ? ' (' + errosFrase.join('; ') + ')' : ''));

// ===== 2) Botão no Planejamento =====
let root;
act(() => { root = TR.create(ctx.React.createElement(ctx.App)); });
const botoes = () => root.root.findAll(n => n.type === 'button');
const botao = (t) => botoes().find(x => esp(textoEl(x.props.children)).includes(t));
const clicar = (t) => { const b = botao(t); if (!b) throw new Error('Botão não achado: ' + t); act(() => b.props.onClick({ preventDefault() {} })); };
const tela = () => esp(textoEl(root.toJSON() ? [].concat(root.toJSON()).map(function j(n) { return n == null ? '' : typeof n === 'string' ? n : (n.children || []).map(j).join(' '); }).join(' ') : ''));

check(!botao('Usar categorias de empresa'), 'Fora do Planejamento o botão não aparece');
clicar('Planejamento');
check(!!botao('Usar categorias de empresa'), 'No Planejamento aparece "Usar categorias de empresa"');

// Cancelar não muda nada
resposta = false;
clicar('Usar categorias de empresa');
check(perguntas.length === 1, 'Pergunta antes de criar');
const p = perguntas[0] || '';
check(p.includes('Saídas: Fornecedores e materiais, Água, luz e internet, Salários e comissões, Instalação e fretes, Impostos, Tarifas do banco e da maquininha, Retirada do dono, Marketing.'),
  'A pergunta lista as saídas que vão entrar (sem "Aluguel", que já existe como ganho; "Marketing" volta)');
check(p.includes('Entradas: Serviços e manutenção.') && !p.includes('Rendimentos'), 'A pergunta lista só a entrada que falta ("Rendimentos" já existe)');
check(JSON.stringify(lsJSON('@finapp_categorias', '{}')) === JSON.stringify(extrasAntes), 'Cancelar não muda as categorias');
check(!!botao('Usar categorias de empresa'), 'Depois de cancelar, o botão continua');

// Confirmar
resposta = true;
clicar('Usar categorias de empresa');
const depois = lsJSON('@finapp_categorias', '{}');
const novasSaida = ['Fornecedores e materiais', 'Água, luz e internet', 'Salários e comissões', 'Instalação e fretes', 'Impostos', 'Tarifas do banco e da maquininha', 'Retirada do dono'];
check(JSON.stringify(depois.saida) === JSON.stringify(['Pets', 'Marketing', ...novasSaida]), 'Saídas guardadas: as de antes e as 7 novas (' + (depois.saida || []).join(', ') + ')');
check(JSON.stringify(depois.entrada) === JSON.stringify(['Rendimentos', 'Aluguel', 'Serviços e manutenção']), 'Entradas guardadas: as de antes e "Serviços e manutenção"');
check([...novasSaida.map(n => 'saida:' + n), 'entrada:Serviços e manutenção'].every(k => depois.info[k] && depois.info[k].confirmada === true && depois.info[k].criadaEm === MES),
  'As novas já ficam confirmadas para os próximos meses (não aparece "estas categorias continuam?")');
check(depois.info['saida:Marketing'].confirmada === true && depois.info['saida:Marketing'].ate === null, '"Marketing", que tinha ficado só em outubro, volta a valer');
check(JSON.stringify(depois.info['saida:Pets']) === JSON.stringify(extrasAntes.info['saida:Pets']), 'As categorias que já existiam ficam como estavam');
const h = lsJSON('@finapp_historico', '[]')[0] || {};
check(h.acao === 'Adicionou categorias de empresa' && h.detalhe.includes('Tarifas do banco e da maquininha') && h.detalhe.includes('Marketing'), 'Fica no histórico');
check(tela().includes('9 categorias de empresa adicionadas'), 'Aviso: "9 categorias de empresa adicionadas"');
check(!botao('Usar categorias de empresa'), 'Com todas as categorias, o botão some');
check(['Fornecedores e materiais', 'Tarifas do banco e da maquininha', 'Retirada do dono', 'Marketing', 'Serviços e manutenção'].every(n => tela().includes(n)), 'As categorias aparecem no Planejamento');
check(lsJSON('@finapp_transacoes', '[]').length === 1 && lsJSON('@finapp_transacoes', '[]')[0].category === 'Pets', 'Os lançamentos não mudam');

// Ajustar o valor da categoria de nome longo (32 letras) funciona sem trocar o nome
const chip = root.root.findAll(n => n.type === 'span' && esp(textoEl(n.props.children)) === 'Tarifas do banco e da maquininha')[0];
const editar = chip && chip.parent.findAll(n => n.type === 'button')[0];
check(!!editar && esp(textoEl(editar.props.children)) === 'Editar', 'A categoria nova tem "Editar" (é uma categoria criada)');
act(() => editar.props.onClick());
const campoValor = root.root.findAll(n => n.type === 'input' && n.props.id === 'valor-categoria')[0];
act(() => campoValor.props.onChange({ target: { value: '80,00' } }));
const form = root.root.findAll(n => n.type === 'form' && n.props.onSubmit && n.findAll(x => x.type === 'input' && x.props.id === 'valor-categoria').length)[0];
act(() => form.props.onSubmit({ preventDefault() {} }));
check(!root.root.findAll(n => n.type === 'input' && n.props.id === 'valor-categoria').length, 'Salvou e fechou a janela (sem pedir nome menor)');
check(lsJSON('@finapp_limitesCategorias', '{}')['Tarifas do banco e da maquininha'] === 80, 'Limite de R$ 80,00 guardado na categoria');

console.log(process.exitCode ? 'ALGUMA FALHA' : 'TUDO OK');
process.exit(process.exitCode || 0);
