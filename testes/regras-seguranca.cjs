// Testa as regras completas (rspizzaria/ e comidaria/firestore-eddfinanca.rules) no emulador do Firestore.
// Rodar (precisa de Java):  npx firebase emulators:exec --only firestore "node testes/regras-seguranca.cjs"
const fs = require("fs");
const path = require("path");
const { initializeTestEnvironment, assertSucceeds, assertFails } = require("@firebase/rules-unit-testing");
const { doc, setDoc, updateDoc, deleteDoc, getDoc, collection, addDoc, serverTimestamp, deleteField, writeBatch, setLogLevel } = require("firebase/firestore");
setLogLevel("silent");

let ok = 0;
async function t(nome, fn) {
  try { await fn(); ok++; console.log("  ok  " + nome); }
  catch (e) { console.log("  ERRO " + nome + "\n       " + e.message); process.exitCode = 1; }
}

async function testar(arquivo) {
  console.log(arquivo);
  const env = await initializeTestEnvironment({
    projectId: "seguranca-" + arquivo.split("/")[0],
    firestore: { rules: fs.readFileSync(path.join(__dirname, "..", arquivo), "utf8") }
  });
  await env.clearFirestore();
  const dona = env.authenticatedContext("DONA", { email: "d@x.com" }).firestore();
  const bia = env.authenticatedContext("BIA", { email: "b@x.com" }).firestore();
  const visitante = env.unauthenticatedContext().firestore();
  const convite = (espaco, criadoPor) => ({ espaco, nomeEspaco: "g", nomeDono: "n", criadoPor, ativo: true, criadoEm: "2026-12-28" });
  const entrar = (codigoUsado) => updateDoc(doc(bia, "espacos/CASA"), { "membros.BIA": "convidado", "nomes.BIA": "Bia", codigoUsado });
  const lancamento = () => getDoc(doc(bia, "espacos/CASA/transacoes/1"));

  await t("dona cria a gestão, o convite e um lançamento", async () => {
    await assertSucceeds(setDoc(doc(dona, "espacos/CASA"), { nome: "Casa", dono: "DONA", membros: { DONA: "dono" }, nomes: { DONA: "Dona" }, codigo: "EDD-AAAAAA" }));
    await assertSucceeds(setDoc(doc(dona, "convites/EDD-AAAAAA"), convite("CASA", "DONA")));
    await assertSucceeds(setDoc(doc(dona, "espacos/CASA/transacoes/1"), { valor: 1, autorUid: "DONA" }));
  });
  await t("convidada entra com o código atual e lê", async () => { await assertSucceeds(entrar("EDD-AAAAAA")); await assertSucceeds(lancamento()); });
  await t("dona tira a convidada e troca o código no mesmo lote", async () => {
    const lote = writeBatch(dona);
    lote.set(doc(dona, "convites/EDD-BBBBBB"), convite("CASA", "DONA"));
    lote.update(doc(dona, "espacos/CASA"), { "membros.BIA": deleteField(), "nomes.BIA": deleteField(), codigo: "EDD-BBBBBB" });
    await assertSucceeds(lote.commit());
  });
  await t("quem saiu NÃO volta com o código antigo, mesmo se ele não foi apagado", async () => { await assertFails(entrar("EDD-AAAAAA")); await assertFails(lancamento()); });
  await t("dona apaga o código antigo", () => assertSucceeds(deleteDoc(doc(dona, "convites/EDD-AAAAAA"))));
  await t("convite NÃO pode ser apontado para a gestão de outra pessoa", async () => {
    await assertSucceeds(setDoc(doc(bia, "espacos/DELA"), { nome: "Dela", dono: "BIA", membros: { BIA: "dono" }, nomes: { BIA: "Bia" }, codigo: "EDD-CCCCCC" }));
    await assertSucceeds(setDoc(doc(bia, "convites/EDD-CCCCCC"), convite("DELA", "BIA")));
    await assertFails(updateDoc(doc(bia, "convites/EDD-CCCCCC"), { espaco: "CASA" }));
    await assertSucceeds(updateDoc(doc(bia, "convites/EDD-CCCCCC"), { ativo: false }));
  });
  await t("convite já apontado para outra gestão (de antes desta regra) NÃO deixa entrar", async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), "convites/EDD-DDDDDD"), convite("CASA", "BIA")));
    await assertFails(entrar("EDD-DDDDDD"));
  });
  await t("com o código novo, a dona pode chamar de volta", async () => { await assertSucceeds(entrar("EDD-BBBBBB")); await assertSucceeds(lancamento()); });

  const item = (extra) => ({ nome: "Pizza", qtd: 2, unit: 39.9, escolhas: [], obs: "", ...extra });
  const pedido = (itens) => ({ codigo: "A1", criadoEm: serverTimestamp(), dia: "2026-12-28", uid: null, cliente: { nome: "Ana", fone: "85" }, tipo: "retirada", itens, total: 79.8, status: "novo" });
  for (const col of ["comidariaPedidos", "rspizzariaPedidos"]) {
    const criar = (itens) => addDoc(collection(visitante, col), pedido(itens));
    await t(col + ": pedido normal e pedido completo com 50 itens passam", async () => { await assertSucceeds(criar([item()])); await assertSucceeds(addDoc(collection(bia, col), {
      ...pedido(Array.from({ length: 50 }, () => item({ escolhas: [{ grupo: "g", itens: [{ nome: "s", extra: 0 }] }] }))), uid: "BIA", tipo: "entrega",
      endereco: { rua: "r", num: "1", bairro: "b", ref: "x" }, pagamento: "Pix", troco: "", subtotal: 1, taxaEntrega: 5 })); });
    await t(col + ": quantidade em texto NÃO passa, nem no 50º item", async () => {
      await assertFails(criar([item({ qtd: "<img src=x>" })]));
      await assertFails(criar([...Array.from({ length: 49 }, () => item()), item({ qtd: "<img src=x>" })]));
    });
    await t(col + ": item vazio NÃO passa", () => assertFails(criar([{}])));
  }
  await env.cleanup();
}

(async () => {
  for (const a of ["rspizzaria/firestore-eddfinanca.rules", "comidaria/firestore-eddfinanca.rules"]) await testar(a);
  console.log(ok + " testes certos");
  process.exit();
})();
