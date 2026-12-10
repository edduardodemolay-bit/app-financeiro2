// Testa comidaria/firestore.rules no emulador do Firestore.
// Rodar (precisa de Java):  npx firebase emulators:exec --only firestore "node testes/regras.test.cjs"
const fs = require("fs");
const path = require("path");
const { initializeTestEnvironment, assertSucceeds, assertFails } = require("@firebase/rules-unit-testing");
const { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, getDocs, serverTimestamp } = require("firebase/firestore");

let ok = 0;
async function t(nome, fn) {
  try { await fn(); ok++; console.log("  ok  " + nome); }
  catch (e) { console.log("  ERRO " + nome + "\n       " + e.message); process.exitCode = 1; }
}

const pedido = (extra = {}) => ({
  codigo: "ABC123", criadoEm: serverTimestamp(), dia: "2026-12-10", uid: null,
  cliente: { nome: "Ana", fone: "85999999999" }, tipo: "entrega",
  endereco: { rua: "Rua A", num: "1", bairro: "Centro", ref: "" },
  pagamento: "Pix", troco: "", itens: [{ nome: "Marmita", qtd: 1, unit: 22 }],
  subtotal: 22, taxaEntrega: null, total: 22, status: "novo", ...extra
});

(async () => {
  const env = await initializeTestEnvironment({
    projectId: "comidaria-teste",
    firestore: { rules: fs.readFileSync(path.join(__dirname, "..", "firestore.rules"), "utf8") }
  });
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, "comidariaAdmins/ADM"), { nome: "Dono" });
    await setDoc(doc(db, "comidariaPedidos/p-ana"), { ...pedido({ uid: "ANA" }), criadoEm: new Date() });
    await setDoc(doc(db, "comidariaPedidos/p-bia"), { ...pedido({ uid: "BIA" }), criadoEm: new Date() });
    await setDoc(doc(db, "comidariaConfig/cardapio"), { json: "{}", atualizadoEm: new Date(), atualizadoPor: "ADM" });
  });
  const visitante = env.unauthenticatedContext().firestore();
  const ana = env.authenticatedContext("ANA").firestore();
  const adm = env.authenticatedContext("ADM").firestore();

  console.log("Cardápio");
  await t("visitante lê o cardápio", () => assertSucceeds(getDoc(doc(visitante, "comidariaConfig/cardapio"))));
  await t("visitante NÃO grava o cardápio", () => assertFails(setDoc(doc(visitante, "comidariaConfig/cardapio"), { json: "{}", atualizadoEm: serverTimestamp(), atualizadoPor: "x" })));
  await t("cliente NÃO grava o cardápio", () => assertFails(setDoc(doc(ana, "comidariaConfig/cardapio"), { json: "{}", atualizadoEm: serverTimestamp(), atualizadoPor: "ANA" })));
  await t("admin grava o cardápio", () => assertSucceeds(setDoc(doc(adm, "comidariaConfig/cardapio"), { json: "{\"a\":1}", atualizadoEm: serverTimestamp(), atualizadoPor: "ADM" })));
  await t("admin NÃO grava outro documento de config", () => assertFails(setDoc(doc(adm, "comidariaConfig/outro"), { json: "{}", atualizadoEm: serverTimestamp(), atualizadoPor: "ADM" })));

  console.log("Pedidos");
  await t("visitante cria pedido sem conta", () => assertSucceeds(setDoc(doc(visitante, "comidariaPedidos/v1"), pedido())));
  await t("visitante NÃO cria pedido em nome de outra conta", () => assertFails(setDoc(doc(visitante, "comidariaPedidos/v2"), pedido({ uid: "ANA" }))));
  await t("visitante NÃO cria pedido já 'entregue'", () => assertFails(setDoc(doc(visitante, "comidariaPedidos/v3"), pedido({ status: "entregue" }))));
  await t("visitante NÃO cria pedido com campo estranho", () => assertFails(setDoc(doc(visitante, "comidariaPedidos/v4"), pedido({ hack: true }))));
  await t("visitante NÃO cria pedido sem itens", () => assertFails(setDoc(doc(visitante, "comidariaPedidos/v5"), pedido({ itens: [] }))));
  await t("cliente cria pedido com a própria conta", () => assertSucceeds(setDoc(doc(ana, "comidariaPedidos/a1"), pedido({ uid: "ANA" }))));
  await t("cliente NÃO cria pedido em nome de outra", () => assertFails(setDoc(doc(ana, "comidariaPedidos/a2"), pedido({ uid: "BIA" }))));
  await t("cliente lê o próprio pedido", () => assertSucceeds(getDoc(doc(ana, "comidariaPedidos/p-ana"))));
  await t("cliente NÃO lê pedido de outra", () => assertFails(getDoc(doc(ana, "comidariaPedidos/p-bia"))));
  await t("cliente lista só os próprios pedidos", () => assertSucceeds(getDocs(query(collection(ana, "comidariaPedidos"), where("uid", "==", "ANA")))));
  await t("cliente NÃO lista todos os pedidos", () => assertFails(getDocs(collection(ana, "comidariaPedidos"))));
  await t("visitante NÃO lê pedidos", () => assertFails(getDoc(doc(visitante, "comidariaPedidos/p-ana"))));
  await t("cliente NÃO muda o andamento", () => assertFails(updateDoc(doc(ana, "comidariaPedidos/p-ana"), { status: "entregue" })));
  await t("admin lista os pedidos do dia", () => assertSucceeds(getDocs(query(collection(adm, "comidariaPedidos"), where("dia", "==", "2026-12-10")))));
  await t("admin muda o andamento", () => assertSucceeds(updateDoc(doc(adm, "comidariaPedidos/p-ana"), { status: "preparo", atualizadoEm: serverTimestamp() })));
  await t("admin NÃO muda o valor do pedido", () => assertFails(updateDoc(doc(adm, "comidariaPedidos/p-ana"), { total: 1 })));
  await t("admin NÃO usa andamento inventado", () => assertFails(updateDoc(doc(adm, "comidariaPedidos/p-ana"), { status: "xyz" })));
  await t("admin apaga pedido", () => assertSucceeds(deleteDoc(doc(adm, "comidariaPedidos/p-bia"))));

  console.log("Clientes");
  await t("cliente cria o próprio cadastro", () => assertSucceeds(setDoc(doc(ana, "comidariaClientes/ANA"), { nome: "Ana", fone: "85999999999", email: "a@a.com", endereco: { rua: "Rua A" }, criadoEm: serverTimestamp() })));
  await t("cliente NÃO cria cadastro de outra", () => assertFails(setDoc(doc(ana, "comidariaClientes/BIA"), { nome: "x" })));
  await t("cliente NÃO põe campo estranho no cadastro", () => assertFails(setDoc(doc(ana, "comidariaClientes/ANA"), { nome: "Ana", admin: true })));
  await t("admin lê cadastro do cliente", () => assertSucceeds(getDoc(doc(adm, "comidariaClientes/ANA"))));
  await t("visitante NÃO lê cadastro", () => assertFails(getDoc(doc(visitante, "comidariaClientes/ANA"))));
  await t("cliente apaga o próprio cadastro", () => assertSucceeds(deleteDoc(doc(ana, "comidariaClientes/ANA"))));

  console.log("Administradores");
  await t("ninguém vira admin pelo site", () => assertFails(setDoc(doc(ana, "comidariaAdmins/ANA"), { nome: "Ana" })));
  await t("admin confere a si mesmo", () => assertSucceeds(getDoc(doc(adm, "comidariaAdmins/ADM"))));
  await t("cliente NÃO lê a lista de admins", () => assertFails(getDoc(doc(ana, "comidariaAdmins/ADM"))));

  await env.cleanup();
  console.log(`\n${ok} testes passaram` + (process.exitCode ? " — HÁ ERROS" : ""));
})();
