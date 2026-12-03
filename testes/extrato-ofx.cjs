// Testa a importação do extrato do banco (arquivo OFX): leitura dos dois formatos (OFX 1 em SGML, com ou sem
// tags fechadas, e OFX 2 em XML), acentos em Windows-1252 e UTF-8, valores com vírgula, banco que manda tudo
// positivo, extrato de cartão de crédito, a janela de conferência (marcar, categoria, importar), o que já está
// no app (importado antes, lançado à mão, agendado esperando o "Paguei", pedido do gerador), o desfazer e o
// selo "Banco" no extrato.
// Uso: node testes/extrato-ofx.cjs <index.html sem FIREBASE_CONFIG>
// (precisa de babel.js, react.js, scheduler.js e rtr.js nesta pasta, como os outros testes)
const fs = require('fs'), vm = require('vm'), path = require('path');
const dir = __dirname;
const html = fs.readFileSync(process.argv[2], 'utf8');
const src = html.match(/<script type="text\/babel">([\s\S]*?)<\/script>/)[1];

// ===== Extratos de exemplo (dados fictícios) =====
// Itaú: OFX 1 (SGML), tags de valor sem fechar, gravado em Windows-1252 (o "Á" é um byte só)
const ITAU = `OFXHEADER:100
DATA:OFXSGML
VERSION:102
SECURITY:NONE
ENCODING:USASCII
CHARSET:1252
COMPRESSION:NONE
OLDFILEUID:NONE
NEWFILEUID:NONE

<OFX>
<SIGNONMSGSRSV1>
<SONRS>
<STATUS>
<CODE>0
<SEVERITY>INFO
</STATUS>
<DTSERVER>20261130120000[-03:EST]
<LANGUAGE>POR
</SONRS>
</SIGNONMSGSRSV1>
<BANKMSGSRSV1>
<STMTTRNRS>
<TRNUID>1001
<STATUS>
<CODE>0
<SEVERITY>INFO
</STATUS>
<STMTRS>
<CURDEF>BRL
<BANKACCTFROM>
<BANKID>0341
<ACCTID>12345-6
<ACCTTYPE>CHECKING
</BANKACCTFROM>
<BANKTRANLIST>
<DTSTART>20261101
<DTEND>20261130
${[
  ['DEBIT', '20261103100000[-03:EST]', '-1800.00', '20261103001', 'PAG ALUGUEL LOJA'],
  ['DEBIT', '20261110100000[-03:EST]', '-182.40', '20261110001', 'PAGTO ENEL CEARÁ'],
  ['DEBIT', '20261107100000[-03:EST]', '-300.00', '20261107002', 'PIX ENVIADO JOAO DA SILVA'],
  ['CREDIT', '20261115100000[-03:EST]', '3500.00', '20261115001', 'SALÁRIO EMPRESA X'],
  ['DEBIT', '20261118100000[-03:EST]', '-89.90', '20261118001', 'COMPRA CARTAO DEB SUPERMERCADO SAO LUIZ'],
  ['DEBIT', '20261120100000[-03:EST]', '-45.00', '20261120001', 'UBER *TRIP'],
  ['DEBIT', '20261122100000[-03:EST]', '-500.00', '20261122001', 'APLICACAO CDB'],
  ['CREDIT', '20261125100000[-03:EST]', '939.10', '20261125001', 'CIELO VENDAS CREDITO'],
  ['CREDIT', '20261128100000[-03:EST]', '2400.00', '20261128001', 'PIX RECEBIDO MARCOS VIEIRA'],
  ['DEBIT', '20261129100000[-03:EST]', '-12.50', '20261129001', 'TAR PACOTE SERVICOS'],
  ['DEBIT', '20261130100000[-03:EST]', '-10.00', '20261130001', 'PIX ENVIADO LANCHE'],
  ['DEBIT', '20261130100000[-03:EST]', '-10.00', '20261130001', 'PIX ENVIADO LANCHE'],
  ['DEBIT', '20261126100000[-03:EST]', '-1250,00', '20261126001', 'PAGTO FATURA CARTAO'],
].map(([tipo, data, valor, fitid, memo]) => `<STMTTRN>
<TRNTYPE>${tipo}
<DTPOSTED>${data}
<TRNAMT>${valor}
<FITID>${fitid}
<CHECKNUM>000001
<MEMO>${memo}
</STMTTRN>`).join('\n')}
</BANKTRANLIST>
<LEDGERBAL>
<BALAMT>4321.00
<DTASOF>20261130
</LEDGERBAL>
</STMTRS>
</STMTTRNRS>
</BANKMSGSRSV1>
</OFX>
`.replace(/\n/g, '\r\n');
const bytesItau = Buffer.from(ITAU, 'latin1');

// Nubank (conta): OFX 1 com as tags fechadas, em UTF-8, com CPF escondido, agência e conta na descrição
const NUBANK = `OFXHEADER:100
DATA:OFXSGML
VERSION:102
SECURITY:NONE
ENCODING:UTF-8
CHARSET:NONE
COMPRESSION:NONE
OLDFILEUID:NONE
NEWFILEUID:NONE

<OFX>
<SIGNONMSGSRSV1>
<SONRS>
<STATUS>
<CODE>0</CODE>
<SEVERITY>INFO</SEVERITY>
</STATUS>
<DTSERVER>20261130000000[-3:BRT]</DTSERVER>
<LANGUAGE>POR</LANGUAGE>
<FI>
<ORG>NU PAGAMENTOS S.A.</ORG>
<FID>260</FID>
</FI>
</SONRS>
</SIGNONMSGSRSV1>
<BANKMSGSRSV1>
<STMTTRNRS>
<TRNUID>1</TRNUID>
<STATUS>
<CODE>0</CODE>
<SEVERITY>INFO</SEVERITY>
</STATUS>
<STMTRS>
<CURDEF>BRL</CURDEF>
<BANKACCTFROM>
<BANKID>0260</BANKID>
<BRANCHID>1</BRANCHID>
<ACCTID>1234567-8</ACCTID>
<ACCTTYPE>CHECKING</ACCTTYPE>
</BANKACCTFROM>
<BANKTRANLIST>
<DTSTART>20261101000000[-3:BRT]</DTSTART>
<DTEND>20261130000000[-3:BRT]</DTEND>
${[
  ['DEBIT', '20261106', '-250.00', 'a1b2c3d4-0001', 'Transferência enviada pelo Pix - JOÃO DA SILVA - •••.123.456-•• - NU PAGAMENTOS - IP (0260) Agência: 1 Conta: 1234-5'],
  ['CREDIT', '20261110', '1500.00', 'a1b2c3d4-0002', 'Transferência recebida pelo Pix - MARIA OLIVEIRA - •••.987.654-•• - BCO BRADESCO S.A. (0237) Agência: 1234 Conta: 56789-0'],
  ['DEBIT', '20261112', '-200.00', 'a1b2c3d4-0003', 'Aplicação RDB'],
  ['CREDIT', '20261114', '0.85', 'a1b2c3d4-0004', 'Rendimento RDB'],
  ['DEBIT', '20261116', '-32.90', 'a1b2c3d4-0005', 'Compra no débito - DROGASIL 123'],
].map(([tipo, data, valor, fitid, memo]) => `<STMTTRN>
<TRNTYPE>${tipo}</TRNTYPE>
<DTPOSTED>${data}000000[-3:BRT]</DTPOSTED>
<TRNAMT>${valor}</TRNAMT>
<FITID>${fitid}</FITID>
<MEMO>${memo}</MEMO>
</STMTTRN>`).join('\n')}
</BANKTRANLIST>
<LEDGERBAL>
<BALAMT>1234.56</BALAMT>
<DTASOF>20261130000000[-3:BRT]</DTASOF>
</LEDGERBAL>
</STMTRS>
</STMTTRNRS>
</BANKMSGSRSV1>
</OFX>
`;
const bytesNubank = Buffer.from(NUBANK, 'utf8');

// Cartão de crédito: OFX 2 (XML), tudo numa linha, com &amp; e o pagamento da fatura
const CARTAO = '<?xml version="1.0" encoding="UTF-8" standalone="no"?><?OFX OFXHEADER="200" VERSION="211" SECURITY="NONE" OLDFILEUID="NONE" NEWFILEUID="NONE"?>'
  + '<OFX><SIGNONMSGSRSV1><SONRS><STATUS><CODE>0</CODE><SEVERITY>INFO</SEVERITY></STATUS><DTSERVER>20261130</DTSERVER><LANGUAGE>POR</LANGUAGE><FI><ORG>NU PAGAMENTOS S.A.</ORG><FID>260</FID></FI></SONRS></SIGNONMSGSRSV1>'
  + '<CREDITCARDMSGSRSV1><CCSTMTTRNRS><TRNUID>1</TRNUID><STATUS><CODE>0</CODE><SEVERITY>INFO</SEVERITY></STATUS><CCSTMTRS><CURDEF>BRL</CURDEF><CCACCTFROM><ACCTID>cartao-9999</ACCTID></CCACCTFROM>'
  + '<BANKTRANLIST><DTSTART>20261101000000[-3:BRT]</DTSTART><DTEND>20261130000000[-3:BRT]</DTEND>'
  + [
    ['DEBIT', '20261103', '-55.90', 'c1', 'Netflix.com'],
    ['DEBIT', '20261104', '-78.50', 'c2', 'Ifood *Restaurante Sabor'],
    ['CREDIT', '20261105', '1350.00', 'c3', 'Pagamento recebido'],
    ['CREDIT', '20261106', '20.00', 'c4', 'Estorno de compra'],
    ['DEBIT', '20261107', '-120.00', 'c5', 'C&amp;A MODAS - Parcela 2/3'],
  ].map(([tipo, data, valor, fitid, memo]) => `<STMTTRN><TRNTYPE>${tipo}</TRNTYPE><DTPOSTED>${data}000000[-3:BRT]</DTPOSTED><TRNAMT>${valor}</TRNAMT><FITID>${fitid}</FITID><MEMO>${memo}</MEMO></STMTTRN>`).join('')
  + '</BANKTRANLIST><BALAMT>0</BALAMT></CCSTMTRS></CCSTMTTRNRS></CREDITCARDMSGSRSV1></OFX>';
const bytesCartao = Buffer.from(CARTAO, 'utf8');

// Banco do Brasil: tudo numa linha, sem fechar as tags de valor, NAME e MEMO
const BB = 'OFXHEADER:100\nDATA:OFXSGML\n\n<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKACCTFROM><BANKID>001<ACCTID>99999-9</BANKACCTFROM><BANKTRANLIST>'
  + '<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261101<TRNAMT>-5.00<FITID>1<NAME>Pix - Enviado<MEMO>01/11 10:30 Maria Souza</STMTTRN></BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>';
// Banco que manda os valores todos positivos: o tipo (DEBIT/CREDIT) diz o que saiu
const POSITIVO = '<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKACCTFROM><BANKID>104<ACCTID>1</BANKACCTFROM><BANKTRANLIST>'
  + '<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261102<TRNAMT>100.00<FITID>p1<MEMO>SAQUE</STMTTRN>'
  + '<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261103<TRNAMT>50.00<FITID>p2<MEMO>DEPOSITO</STMTTRN></BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>';

// ===== O app =====
const existentes = [
  // Lançado à mão: o aluguel que o banco mostra 2 dias antes (parece já lançado)
  { id: 1, description: 'Aluguel da loja', amount: 1800, category: 'Moradia', type: 'despesa', date: '2026-11-05' },
  // Agendado esperando o "Paguei": a conta de luz que o banco pagou em 10/11
  { id: 2, description: 'Conta de luz', amount: 182.4, category: 'Moradia', type: 'despesa', date: '2026-11-12', aConfirmar: true },
  // Veio de um extrato antes, com a categoria que a pessoa escolheu: vale para o próximo com o mesmo nome
  { id: 'ofx-antigo', ofxId: 'antigo', description: 'Pix Enviado Joao da Silva', amount: 300, category: 'Moradia', type: 'despesa', date: '2026-10-07' },
  // Pedido do gerador esperando pagamento (tem baixa própria em Quem me deve)
  { id: 'edd-x-falta', eddId: 'x0000000000000xx:falta', eddRotulo: 'Pedido nº 1250', description: 'Pedido nº 1250 · sem entrada · falta receber', amount: 2400, category: 'Vendas', type: 'receita', date: '2026-12-12', aConfirmar: true, devedor: 'Marcos Vieira' },
];

const memoria = (inicial) => ({ _d: { ...inicial }, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } });
const ouvintes = {};
const ctx = { console, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON, Number, String, Array, Object, Set, Map, Promise, isNaN, Blob: function () {}, URL, MessageChannel, TextDecoder };
ctx.navigator = { userAgent: 'node', platform: 'x', maxTouchPoints: 0 }; ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; ctx.innerWidth = 1300;
ctx.addEventListener = (tipo, fn) => { (ouvintes[tipo] = ouvintes[tipo] || []).push(fn); };
ctx.removeEventListener = (tipo, fn) => { ouvintes[tipo] = (ouvintes[tipo] || []).filter(f => f !== fn); };
ctx.atob = (s) => Buffer.from(s, 'base64').toString('latin1');
ctx.location = { hash: '', pathname: '/', search: '' };
ctx.history = { replaceState() {} };
ctx.localStorage = memoria({ '@finapp_metas_zeradas': '1', '@finapp_transacoes': JSON.stringify(existentes) });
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
  + '\n;Object.assign(globalThis, { App, textoDoOfx, lerOfx, valorOfx, dataOfx, descricaoOfx, categoriaOfx, montarExtratoOfx, contasExtratoOfx, codigoOfx });', ctx);
const TR = ctx.ReactTestRenderer;
const act = (fn) => TR.act(() => { fn(); });
let root;
act(() => { root = TR.create(ctx.React.createElement(ctx.App)); });

const esp = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
const txt = (n) => (n == null ? '' : typeof n === 'string' ? n : (n.children || []).map(txt).join(''));
const tela = () => esp(txt({ children: [].concat(root.toJSON()) }));
const textoEl = (c) => (c == null || c === false ? '' : typeof c === 'string' || typeof c === 'number' ? String(c) : Array.isArray(c) ? c.map(textoEl).join('') : c.props ? textoEl(c.props.children) : '');
const clicar = (t) => { const b = root.root.findAll(n => n.type === 'button').find(x => textoEl(x.props.children).includes(t)); if (!b) throw new Error('Botão não achado: ' + t); act(() => b.props.onClick({ preventDefault() {} })); };
const lsTrans = () => JSON.parse(ctx.localStorage.getItem('@finapp_transacoes') || '[]');
const hist = () => JSON.parse(ctx.localStorage.getItem('@finapp_historico') || '[]');
const check = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALHA') + ' - ' + msg); if (!cond) process.exitCode = 1; };
const buffer = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);

// Janela de conferência
const janela = () => root.root.findAll(n => n.props && n.props.role === 'dialog' && n.props['aria-labelledby'] === 'titulo-extrato-ofx')[0];
const resumo = () => { const j = janela(); const p = j && j.findAll(n => n.props && n.props.id === 'resumo-extrato-ofx')[0]; return p ? esp(textoEl(p.props.children)) : ''; };
const subtitulo = () => { const j = janela(); const p = j && j.findAll(n => n.type === 'p')[0]; return p ? esp(textoEl(p.props.children)) : ''; };
const linhas = () => { const j = janela(); return j ? j.findAll(n => n.type === 'li') : []; };
const linha = (desc) => linhas().find(li => esp(textoEl(li.props.children)).includes(desc));
const textoLinha = (desc) => { const li = linha(desc); return li ? esp(textoEl(li.props.children)) : ''; };
const marcada = (desc) => { const li = linha(desc); return !!(li && li.findAll(n => n.type === 'input' && n.props.type === 'checkbox')[0].props.checked); };
const marcar = (desc, v) => { const cb = linha(desc).findAll(n => n.type === 'input' && n.props.type === 'checkbox')[0]; act(() => cb.props.onChange({ target: { checked: v } })); };
const categoria = (desc) => { const s = linha(desc).findAll(n => n.type === 'select')[0]; return s ? s.props.value : null; };
const trocarCategoria = (desc, v) => { const s = linha(desc).findAll(n => n.type === 'select')[0]; act(() => s.props.onChange({ target: { value: v } })); };
const botaoJanela = (t) => { const b = janela().findAll(n => n.type === 'button').find(x => esp(textoEl(x.props.children)).startsWith(t)); if (!b) throw new Error('Botão não achado na janela: ' + t); return b; };
// Escolher o arquivo: o campo escondido recebe o arquivo como o navegador entrega
const abrirArquivo = async (nome, bytes) => {
  const campo = root.root.findAll(n => n.type === 'input' && n.props.type === 'file' && String(n.props.accept || '').includes('.ofx'))[0];
  if (!campo) throw new Error('Campo do arquivo OFX não achado');
  const evento = { target: { files: [{ name: nome, arrayBuffer: async () => buffer(bytes) }], value: 'C:\\fakepath\\' + nome } };
  await TR.act(async () => { await campo.props.onChange(evento); });
  return evento;
};

(async () => {
  // ===== 1) Leitura do arquivo =====
  const texto = ctx.textoDoOfx(buffer(bytesItau));
  check(texto.includes('PAGTO ENEL CEARÁ') && texto.includes('SALÁRIO'), 'Windows-1252: os acentos chegam certos');
  check(ctx.textoDoOfx(buffer(bytesNubank)).includes('JOÃO DA SILVA - •••'), 'UTF-8: acentos e o "•" chegam certos');
  check(ctx.textoDoOfx(buffer(Buffer.concat([Buffer.from([0xEF, 0xBB, 0xBF]), Buffer.from('<OFX>', 'utf8')]))) === '<OFX>', 'UTF-8 com BOM: o BOM sai');
  check(ctx.lerOfx('Data;Descrição;Valor\n01/11/2026;Mercado;-50,00') === null, 'Planilha CSV não passa por OFX');
  const valores = [['-50.00', -50], ['-50,00', -50], ['1.234,56', 1234.56], ['1,234.56', 1234.56], ['+200', 200], ['-.5', -0.5], ['abc', NaN], ['', NaN]];
  check(valores.every(([v, e]) => Object.is(ctx.valorOfx(v), e) || ctx.valorOfx(v) === e), 'Valores com ponto, vírgula, sinal e milhar (' + valores.map(([v]) => ctx.valorOfx(v)).join(' ') + ')');
  check(ctx.dataOfx('20261130120000[-3:BRT]') === '2026-11-30' && ctx.dataOfx('20261301') === '' && ctx.dataOfx('') === '', 'Datas do banco (com hora e fuso) e data errada');

  const itau = ctx.lerOfx(texto);
  const cItau = itau.contas[0];
  check(itau.contas.length === 1 && cItau.banco === 'Itaú' && cItau.conta === '12345-6' && !cItau.cartao && cItau.de === '2026-11-01' && cItau.ate === '2026-11-30', 'Itaú: banco, conta e período (' + [cItau.banco, cItau.conta, cItau.de, cItau.ate].join(' ') + ')');
  check(cItau.linhas.length === 13 && cItau.linhas[1].valor === -182.4 && cItau.linhas[1].memo === 'PAGTO ENEL CEARÁ' && cItau.linhas[12].valor === -1250, 'Itaú: 13 lançamentos, valor com vírgula lido (' + cItau.linhas.length + ')');
  const nu = ctx.lerOfx(ctx.textoDoOfx(buffer(bytesNubank))).contas[0];
  check(nu.banco === 'Nubank' && nu.linhas.length === 5 && nu.linhas[0].valor === -250 && nu.linhas[1].valor === 1500, 'Nubank (tags fechadas): banco e valores');
  const cartao = ctx.lerOfx(CARTAO).contas[0];
  check(cartao.cartao && cartao.banco === 'Cartão Nubank' && cartao.linhas.length === 5 && cartao.linhas[4].memo === 'C&A MODAS - Parcela 2/3', 'Cartão (XML numa linha): é cartão, do Nubank, e o &amp; vira & (' + cartao.banco + ')');
  const bb = ctx.lerOfx(BB).contas[0];
  check(bb.banco === 'Banco do Brasil' && bb.linhas.length === 1 && bb.linhas[0].nome === 'Pix - Enviado' && bb.linhas[0].memo === '01/11 10:30 Maria Souza', 'Banco do Brasil (tudo numa linha, sem fechar): NAME e MEMO');
  const pos = ctx.lerOfx(POSITIVO).contas[0];
  check(pos.banco === 'Caixa' && pos.linhas[0].valor === -100 && pos.linhas[1].valor === 50, 'Banco que manda tudo positivo: o DEBIT vira saída');

  // Descrições e categorias
  const desc = (m, n) => ctx.descricaoOfx(n || '', m);
  check(desc(nu.linhas[0].memo) === 'Transferência enviada pelo Pix - João da Silva', 'Nubank: sem CPF, agência, conta e o banco do outro lado (' + desc(nu.linhas[0].memo) + ')');
  check(desc(nu.linhas[1].memo) === 'Transferência recebida pelo Pix - Maria Oliveira', 'Pix recebido também (' + desc(nu.linhas[1].memo) + ')');
  check(desc('01/11 10:30 Maria Souza', 'Pix - Enviado') === 'Pix - Enviado - Maria Souza', 'BB: junta NAME e MEMO, sem data e hora (' + desc('01/11 10:30 Maria Souza', 'Pix - Enviado') + ')');
  check(desc('PIX ENVIADO JOAO DA SILVA') === 'Pix Enviado Joao da Silva' && desc('UBER *TRIP') === 'Uber *Trip' && desc('Netflix.com') === 'Netflix.com', 'Maiúsculas ficam fáceis de ler; o resto fica como veio');
  check(desc('C&A MODAS - Parcela 2/3') === 'C&A Modas - Parcela 2/3', 'A parcela (2/3) fica na descrição (' + desc('C&A MODAS - Parcela 2/3') + ')');
  const CE = ['Salário', 'Vendas', 'Outros'], CS = ['Alimentação', 'Transporte', 'Moradia', 'Lazer', 'Saúde', 'Educação', 'Pets', 'Outros'];
  const cat = (d, entrada) => { const r = ctx.categoriaOfx(d, entrada, CE, CS); return r.categoria + (r.fixa ? '/fixa' : ''); };
  const casos = [
    ['Pagto Enel Ceará', false, 'Moradia'], ['Compra Cartao Deb Supermercado Sao Luiz', false, 'Alimentação'], ['Uber *Trip', false, 'Transporte'],
    ['Netflix.com', false, 'Lazer/fixa'], ['Ifood *Restaurante Sabor', false, 'Alimentação'], ['Compra no débito - Drogasil 123', false, 'Saúde'],
    ['Salário Empresa X', true, 'Salário'], ['Cielo Vendas Credito', true, 'Vendas'], ['Pix Recebido Marcos Vieira', true, 'Outros'],
    ['Pagto Fatura Cartao', false, 'Outros/fixa'], ['Pix Enviado Mercado Pago', false, 'Outros'], ['Mercado Pago Repasse', true, 'Vendas'],
    ['Petshop Pets e Cia', false, 'Pets'], ['Tar Pacote Servicos', false, 'Outros'], ['Compra 99 Lojas', false, 'Outros'],
  ];
  const erradas = casos.filter(([d, e, esperado]) => cat(d, e) !== esperado);
  check(!erradas.length, 'Categoria pelo texto do banco, inclusive a criada pela pessoa (' + (erradas.map(([d, e]) => d + ' = ' + cat(d, e)).join('; ') || casos.length + ' casos') + ')');
  check(ctx.codigoOfx('abc') === ctx.codigoOfx('abc') && ctx.codigoOfx('abc') !== ctx.codigoOfx('abd') && /^[0-9a-z]+$/.test(ctx.codigoOfx('abc')), 'Código do lançamento: sempre o mesmo para o mesmo texto');

  // ===== 2) A janela de conferência =====
  clicar('Extrato');
  check(tela().includes('Importar extrato do banco (OFX)'), 'O extrato tem o botão para importar o extrato do banco');
  check(root.root.findAll(n => n.type === 'button' && esp(textoEl(n.props.children)) === '🏦 Importar extrato do banco (OFX)').length === 1, 'O menu também tem o botão');
  const ev = await abrirArquivo('itau.ofx', bytesItau);
  check(ev.target.value === '', 'O campo do arquivo fica limpo (dá para escolher o mesmo arquivo de novo)');
  check(!!janela(), 'Abriu a janela de conferência');
  check(subtitulo() === '01/11/2026 a 30/11/2026 · 13 lançamentos no arquivo', 'Período e quantidade (' + subtitulo() + ')');
  check(linhas().length === 13, 'Todas as linhas do arquivo aparecem (' + linhas().length + ')');
  check(!marcada('Pag Aluguel Loja') && textoLinha('Pag Aluguel Loja').includes('Parece já estar no app: "Aluguel da loja" de 05/11. Por isso veio desmarcado.'), 'O aluguel lançado à mão vem desmarcado, dizendo por quê');
  check(marcada('Pagto Enel Ceará') && textoLinha('Pagto Enel Ceará').includes('Fica pago o agendado "Conta de luz" de 12/11, sem lançar outro.') && categoria('Pagto Enel Ceará') === null, 'A conta de luz agendada fica paga, sem lançar outra (e sem escolher categoria)');
  check(!marcada('Aplicacao Cdb') && textoLinha('Aplicacao Cdb').includes('investimento'), 'Aplicação vem desmarcada (não é gasto)');
  check(!marcada('Pix Recebido Marcos Vieira') && textoLinha('Pix Recebido Marcos Vieira').includes('Pode ser o pagamento do Pedido nº 1250 (Marcos Vieira). Se for, dê baixa lá em Quem me deve'), 'Pix do valor de um pedido do gerador: desmarcado, aponta para a baixa');
  check(marcada('Pagto Fatura Cartao') && textoLinha('Pagto Fatura Cartao').includes('se também importar o extrato do cartão, desmarque'), 'Fatura no extrato da conta: marcada, com o aviso');
  check(categoria('Pix Enviado Joao da Silva') === 'Moradia', 'Mesmo nome de um lançamento do banco de antes: usa a categoria que a pessoa deixou');
  check(categoria('Compra Cartao Deb Supermercado Sao Luiz') === 'Alimentação' && categoria('Uber *Trip') === 'Transporte' && categoria('Salário Empresa X') === 'Salário' && categoria('Cielo Vendas Credito') === 'Vendas', 'Categorias adivinhadas');
  check(linhas().filter(li => esp(textoEl(li.props.children)).includes('Pix Enviado Lanche')).length === 2, 'Dois lançamentos iguais no mesmo dia: os dois aparecem');
  check(resumo() === 'Vão entrar 9 lançamentos: R$ 4.439,10 de entradas e R$ 1.717,40 de saídas. 1 agendado fica confirmado.', 'Resumo do que vai entrar (' + resumo() + ')');
  check(esp(textoEl(botaoJanela('Importar').props.children)) === 'Importar 10', 'Botão diz quantos (' + esp(textoEl(botaoJanela('Importar').props.children)) + ')');
  // A pessoa desmarca a tarifa e troca a categoria do Uber
  marcar('Tar Pacote Servicos', false);
  trocarCategoria('Uber *Trip', 'Lazer');
  check(resumo() === 'Vão entrar 8 lançamentos: R$ 4.439,10 de entradas e R$ 1.704,90 de saídas. 1 agendado fica confirmado.', 'O resumo acompanha o que é desmarcado (' + resumo() + ')');
  check(lsTrans().length === existentes.length, 'Nada muda antes de importar');
  act(() => botaoJanela('Importar').props.onClick());
  check(!janela(), 'A janela fecha depois de importar');
  const depois = lsTrans();
  const doBanco = depois.filter(t => typeof t.ofxId === 'string' && t.ofxId !== 'antigo');
  check(depois.length === existentes.length + 8 && doBanco.length === 9, 'Entraram 8 lançamentos novos e 1 agendado ficou confirmado (' + (depois.length - existentes.length) + ' novos, ' + doBanco.length + ' com ofxId)');
  const luz = depois.find(t => t.id === 2);
  check(luz && luz.aConfirmar === false && luz.date === '2026-11-10' && luz.dataPrevista === '2026-11-12' && luz.confirmadoEm === '2026-11-10' && luz.ofxConfirmou === true && typeof luz.ofxId === 'string', 'A conta de luz ficou paga na data do banco, guardando a combinada');
  const uber = depois.find(t => t.description === 'Uber *Trip');
  check(uber && uber.category === 'Lazer' && uber.type === 'gasto' && uber.amount === 45 && uber.date === '2026-11-20' && /^ofx-/.test(String(uber.id)) && uber.autor, 'Uber entrou como gasto, com a categoria escolhida (' + JSON.stringify(uber) + ')');
  const salario = depois.find(t => t.description === 'Salário Empresa X');
  check(salario && salario.type === 'receita' && salario.category === 'Salário' && salario.amount === 3500 && salario.aConfirmar === undefined, 'Salário entrou como receita, já contando no saldo');
  const joao = depois.find(t => t.description === 'Pix Enviado Joao da Silva' && t.id !== 'ofx-antigo');
  check(joao && joao.type === 'despesa' && joao.category === 'Moradia', 'O Pix do João seguiu o tipo e a categoria de antes');
  const fatura = depois.find(t => t.description === 'Pagto Fatura Cartao');
  check(fatura && fatura.type === 'despesa' && fatura.amount === 1250, 'Fatura do cartão entrou como despesa (valor com vírgula: 1.250)');
  const lanches = depois.filter(t => t.description === 'Pix Enviado Lanche');
  check(lanches.length === 2 && lanches[0].ofxId !== lanches[1].ofxId && lanches.every(t => t.category === 'Alimentação'), 'Os dois lanches iguais entraram, cada um com o seu código');
  check(!depois.some(t => t.description === 'Pag Aluguel Loja' || t.description === 'Aplicacao Cdb' || t.description === 'Pix Recebido Marcos Vieira' || t.description === 'Tar Pacote Servicos'), 'O que estava desmarcado não entrou');
  check(depois.find(t => t.id === 'edd-x-falta').aConfirmar === true, 'O pedido do gerador continua esperando a baixa');
  check(tela().includes('Extrato importado: 8 lançamentos (R$ 4.439,10 de entradas, R$ 1.704,90 de saídas) e 1 agendado confirmado'), 'Aviso do que entrou');
  check(hist()[0] && hist()[0].acao === 'Importou extrato do banco' && esp(hist()[0].detalhe).startsWith('Itaú · 8 lançamentos'), 'O histórico registra a importação (' + (hist()[0] && hist()[0].detalhe) + ')');
  const selos = root.root.findAll(n => n.type === 'span' && n.props.title === 'Veio do extrato do banco (arquivo OFX)');
  check(selos.length === 10, 'No extrato, o que veio do banco tem o selo "Banco" (' + selos.length + ')');

  // ===== 3) O mesmo arquivo de novo =====
  await abrirArquivo('itau.ofx', bytesItau);
  check(subtitulo() === '01/11/2026 a 30/11/2026 · 13 lançamentos no arquivo · 9 já estavam no app e ficaram de fora', 'O que já entrou fica de fora (' + subtitulo() + ')');
  check(linhas().length === 4 && !marcada('Pag Aluguel Loja') && !marcada('Aplicacao Cdb') && !marcada('Pix Recebido Marcos Vieira'), 'Só voltam os 4 que não entraram (' + linhas().length + ')');
  check(marcada('Tar Pacote Servicos'), 'A tarifa, que foi desmarcada à mão, volta marcada');
  act(() => botaoJanela('Cancelar').props.onClick());
  check(!janela() && lsTrans().length === depois.length, 'Cancelar fecha sem mudar nada');

  // ===== 4) Outro banco e o cartão =====
  await abrirArquivo('nubank.ofx', bytesNubank);
  check(janela() && esp(textoEl(janela().findAll(n => n.type === 'h3')[0].props.children)) === 'Extrato do banco · Nubank', 'Título com o banco');
  check(!!linha('Transferência enviada pelo Pix - João da Silva') && !!linha('Transferência recebida pelo Pix - Maria Oliveira'), 'Descrições limpas do Nubank');
  check(!marcada('Aplicação RDB') && marcada('Rendimento RDB'), 'Aplicação fica de fora, rendimento entra');
  check(categoria('Compra no débito - Drogasil 123') === 'Saúde', 'Drogasil é Saúde (' + categoria('Compra no débito - Drogasil 123') + ')');
  act(() => botaoJanela('Importar').props.onClick());
  const nubank = lsTrans().filter(t => /^Transferência|^Rendimento|^Compra no débito/.test(t.description));
  check(nubank.length === 4, 'Nubank: entraram 4 (' + nubank.length + ')');
  await abrirArquivo('cartao.ofx', bytesCartao);
  check(!marcada('Pagamento recebido') && textoLinha('Pagamento recebido').includes('Pagamento da fatura: fica de fora para não contar duas vezes'), 'Cartão: o pagamento da fatura vem desmarcado');
  check(marcada('Estorno de compra') && marcada('C&A Modas - Parcela 2/3') && categoria('Netflix.com') === 'Lazer', 'Cartão: estorno entra, compras com categoria');
  check(resumo() === 'Vão entrar 4 lançamentos: R$ 20,00 de entradas e R$ 254,40 de saídas.', 'Resumo do cartão (' + resumo() + ')');
  act(() => botaoJanela('Importar').props.onClick());
  const netflix = lsTrans().find(t => t.description === 'Netflix.com');
  check(netflix && netflix.type === 'despesa' && netflix.category === 'Lazer', 'Netflix entra como despesa fixa');

  // ===== 5) Desfazer a conta de luz paga pelo extrato =====
  resposta = true;
  const desfazer = root.root.findAll(n => n.type === 'button' && textoEl(n.props.children) === 'desfazer');
  check(desfazer.length === 1, 'Só a conta de luz tem "desfazer" (' + desfazer.length + ')');
  act(() => desfazer[0].props.onClick());
  const luz2 = lsTrans().find(t => t.id === 2);
  check(luz2.aConfirmar === true && luz2.date === '2026-11-12' && luz2.ofxId === undefined && luz2.ofxConfirmou === undefined, 'Desfazer: volta a esperar o "Paguei" e solta o lançamento do banco');
  await abrirArquivo('itau.ofx', bytesItau);
  check(marcada('Pagto Enel Ceará') && textoLinha('Pagto Enel Ceará').includes('Fica pago o agendado "Conta de luz"'), 'Importando de novo, a conta de luz volta a ser oferecida');
  act(() => botaoJanela('Cancelar').props.onClick());
  resposta = false;

  // ===== 6) Arquivo errado =====
  await abrirArquivo('planilha.csv', Buffer.from('Data;Descrição;Valor\n01/11/2026;Mercado;-50,00', 'utf8'));
  check(!janela() && tela().includes('Este arquivo não é um extrato OFX'), 'Arquivo que não é OFX: avisa e não abre a janela');
  await abrirArquivo('vazio.ofx', Buffer.from('<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST></BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>', 'utf8'));
  check(!janela() && tela().includes('O extrato não tem lançamentos nesse período'), 'Extrato sem lançamentos: avisa');

  // ===== 7) O que fica guardado =====
  check(!JSON.stringify(lsTrans()).includes('12345-6') && !JSON.stringify(lsTrans()).includes('1234567-8'), 'O número da conta não fica guardado nos lançamentos');
  process.exit(process.exitCode || 0);
})().catch((e) => { console.error(e); process.exit(2); });
