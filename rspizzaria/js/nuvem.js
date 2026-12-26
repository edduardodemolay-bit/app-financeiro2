/* =====================================================================
   Ligação com o Firebase (login, pedidos, cardápio na nuvem).
   - Sem configuração em js/firebase-config.js, nada aqui é usado e o
     site funciona só com o js/cardapio.js, como antes.
   - O cardápio é lido pela API REST (rápido, sem baixar o Firebase).
   - A biblioteca do Firebase só é baixada quando precisa (entrar na
     conta, enviar pedido, painel).
   ===================================================================== */
(function () {
  "use strict";

  const CFG = window.COMIDARIA_FIREBASE || null;
  const EMU = window.COMIDARIA_FIREBASE_EMULADOR || null;   // só para testes
  const VERSAO = "10.12.2";
  const BASE_SDK = window.COMIDARIA_FIREBASE_SDK || `https://www.gstatic.com/firebasejs/${VERSAO}/`;
  const COL = { config: "rspizzariaConfig", pedidos: "rspizzariaPedidos", clientes: "rspizzariaClientes", admins: "rspizzariaAdmins" };
  const ligada = !!(CFG && CFG.apiKey && CFG.projectId);

  /* ---------- cardápio pela API REST ---------- */
  async function lerCardapio(tempoMax = 2500) {
    if (!ligada) return null;
    const caminho = `projects/${CFG.projectId}/databases/(default)/documents/${COL.config}/cardapio`;
    const url = EMU ? `http://${EMU.firestore}/v1/${caminho}` : `https://firestore.googleapis.com/v1/${caminho}?key=${CFG.apiKey}`;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), tempoMax);
    try {
      const r = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
      if (!r.ok) return null;                       // 404 = ainda não foi salvo pelo painel
      const d = await r.json();
      const json = d.fields && d.fields.json && d.fields.json.stringValue;
      return json ? JSON.parse(json) : null;
    } catch (e) {
      return null;
    } finally {
      clearTimeout(t);
    }
  }

  /* ---------- biblioteca do Firebase, sob demanda ---------- */
  let promessa = null;
  function script(nome) {
    return new Promise((ok, falha) => {
      const s = document.createElement("script");
      s.src = BASE_SDK + nome + ".js";
      s.onload = ok;
      s.onerror = () => falha(new Error("Não foi possível carregar o Firebase (" + nome + ")"));
      document.head.appendChild(s);
    });
  }
  function sdk() {
    if (!ligada) return Promise.reject(new Error("Firebase não configurado"));
    if (!promessa) {
      promessa = script("firebase-app-compat")
        .then(() => Promise.all([script("firebase-auth-compat"), script("firebase-firestore-compat")]))
        .then(() => {
          const fb = window.firebase;
          const app = fb.apps.length ? fb.app() : fb.initializeApp(CFG);
          const auth = app.auth();
          const db = app.firestore();
          if (EMU) {
            auth.useEmulator(EMU.auth, { disableWarnings: true });
            const [h, p] = EMU.firestore.split(":");
            db.useEmulator(h, Number(p));
          }
          auth.languageCode = "pt";
          return { fb, auth, db };
        })
        .catch((e) => { promessa = null; throw e; });
    }
    return promessa;
  }

  /* ---------- conta ---------- */
  const ERROS = {
    "auth/invalid-email": "E-mail inválido.",
    "auth/missing-password": "Digite a senha.",
    "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
    "auth/email-already-in-use": "Já existe uma conta com esse e-mail. Use \"Entrar\".",
    "auth/user-not-found": "E-mail ou senha incorretos.",
    "auth/wrong-password": "E-mail ou senha incorretos.",
    "auth/invalid-credential": "E-mail ou senha incorretos.",
    "auth/invalid-login-credentials": "E-mail ou senha incorretos.",
    "auth/too-many-requests": "Muitas tentativas. Espere alguns minutos e tente de novo.",
    "auth/network-request-failed": "Sem internet. Confira a conexão e tente de novo.",
    "auth/popup-closed-by-user": "A janela do Google foi fechada antes de terminar.",
    "auth/cancelled-popup-request": "A janela do Google foi fechada antes de terminar.",
    "auth/unauthorized-domain": "Este endereço ainda não foi autorizado no Firebase (Authentication > Configurações > Domínios autorizados).",
    "auth/operation-not-allowed": "Esse jeito de entrar ainda não foi ativado no Firebase (Authentication > Método de login).",
    "auth/requires-recent-login": "Por segurança, saia e entre de novo antes de excluir a conta.",
    "permission-denied": "Sem permissão para isso."
  };
  const msgErro = (e) => ERROS[e && e.code] || (e && e.message) || "Algo deu errado. Tente de novo.";

  function marcarLogado(sim) { try { sim ? localStorage.setItem("rspizzaria:logado", "1") : localStorage.removeItem("rspizzaria:logado"); } catch { /* */ } }
  const lembraLogado = () => { try { return localStorage.getItem("rspizzaria:logado") === "1"; } catch { return false; } };

  async function aoMudarConta(cb) {
    const { auth } = await sdk();
    return auth.onAuthStateChanged((u) => { marcarLogado(!!u); cb(u); });
  }
  async function usuario() {
    const { auth } = await sdk();
    if (auth.currentUser) return auth.currentUser;
    return new Promise((ok) => { const des = auth.onAuthStateChanged((u) => { des(); ok(u); }); });
  }
  async function entrarGoogle() {
    const { fb, auth } = await sdk();
    const prov = new fb.auth.GoogleAuthProvider();
    try { return (await auth.signInWithPopup(prov)).user; }
    catch (e) {
      if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")) {
        await auth.signInWithRedirect(prov);
        return null;
      }
      throw e;
    }
  }
  async function entrarEmail(email, senha) { const { auth } = await sdk(); return (await auth.signInWithEmailAndPassword(email.trim(), senha)).user; }
  async function criarConta(email, senha, nome) {
    const { auth } = await sdk();
    const cred = await auth.createUserWithEmailAndPassword(email.trim(), senha);
    if (nome) await cred.user.updateProfile({ displayName: nome });
    return cred.user;
  }
  async function recuperarSenha(email) { const { auth } = await sdk(); await auth.sendPasswordResetEmail(email.trim()); }
  async function sair() { const { auth } = await sdk(); marcarLogado(false); await auth.signOut(); }

  /* ---------- cadastro do cliente ---------- */
  async function lerPerfil() {
    const { db } = await sdk();
    const u = await usuario();
    if (!u) return null;
    const s = await db.collection(COL.clientes).doc(u.uid).get();
    return s.exists ? s.data() : null;
  }
  async function salvarPerfil(dados) {
    const { fb, db } = await sdk();
    const u = await usuario();
    if (!u) return;
    const ref = db.collection(COL.clientes).doc(u.uid);
    const existe = (await ref.get()).exists;
    const limpo = {
      nome: String(dados.nome || "").slice(0, 80),
      fone: String(dados.fone || "").slice(0, 30),
      email: String(u.email || "").slice(0, 120),
      endereco: {
        rua: String(dados.rua || "").slice(0, 120), num: String(dados.num || "").slice(0, 20),
        bairro: String(dados.bairro || "").slice(0, 80), ref: String(dados.ref || "").slice(0, 140)
      },
      atualizadoEm: fb.firestore.FieldValue.serverTimestamp()
    };
    if (!existe) limpo.criadoEm = fb.firestore.FieldValue.serverTimestamp();
    await ref.set(limpo, { merge: true });
  }
  async function excluirConta() {
    const { db } = await sdk();
    const u = await usuario();
    if (!u) return;
    await db.collection(COL.clientes).doc(u.uid).delete();
    await u.delete();
    marcarLogado(false);
  }

  /* ---------- pedidos ---------- */
  async function criarPedido(p) {
    const { fb, db } = await sdk();
    const u = (await sdk()).auth.currentUser;
    const doc = { ...p, uid: u ? u.uid : null, status: "novo", criadoEm: fb.firestore.FieldValue.serverTimestamp() };
    const ref = await db.collection(COL.pedidos).add(doc);
    return ref.id;
  }
  const ordenar = (lista) => lista.sort((a, b) => (b.criadoEm?.toMillis?.() || Date.now()) - (a.criadoEm?.toMillis?.() || Date.now()));
  async function ouvirMeusPedidos(cb, erro) {
    const { db } = await sdk();
    const u = await usuario();
    if (!u) { cb([]); return () => {}; }
    return db.collection(COL.pedidos).where("uid", "==", u.uid).limit(100)
      .onSnapshot((s) => cb(ordenar(s.docs.map((d) => ({ id: d.id, ...d.data() })))), erro);
  }

  /* ---------- painel do administrador ---------- */
  const EMAILS_ADMIN = ["eddcortinas@gmail.com", "edduardodemolay@gmail.com"];
  async function ehAdmin() {
    const { db } = await sdk();
    const u = await usuario();
    if (!u) return false;
    // e-mails de administrador (conta Google/Firebase com e-mail confirmado)
    if (u.emailVerified && EMAILS_ADMIN.includes(String(u.email || "").toLowerCase())) return true;
    // administrador do cardápio (rspizzariaAdmins) ou do EddFinança (admins), no projeto eddfinanca
    for (const col of [COL.admins, "admins"]) {
      try { if ((await db.collection(col).doc(u.uid).get()).exists) return true; } catch (e) { /* sem permissão = não é */ }
    }
    return false;
  }
  async function salvarCardapio(modelo) {
    const { fb, db } = await sdk();
    const u = await usuario();
    await db.collection(COL.config).doc("cardapio").set({
      json: JSON.stringify(modelo),
      atualizadoEm: fb.firestore.FieldValue.serverTimestamp(),
      atualizadoPor: u.uid
    });
  }
  async function infoCardapio() {
    const { db } = await sdk();
    const s = await db.collection(COL.config).doc("cardapio").get();
    if (!s.exists) return null;
    const d = s.data();
    return { modelo: JSON.parse(d.json), atualizadoEm: d.atualizadoEm && d.atualizadoEm.toDate() };
  }
  async function ouvirPedidosDoDia(dia, cb, erro) {
    const { db } = await sdk();
    return db.collection(COL.pedidos).where("dia", "==", dia)
      .onSnapshot((s) => cb(ordenar(s.docs.map((d) => ({ id: d.id, ...d.data() }))), s), erro);
  }
  async function mudarStatus(id, status) {
    const { fb, db } = await sdk();
    await db.collection(COL.pedidos).doc(id).update({ status, atualizadoEm: fb.firestore.FieldValue.serverTimestamp() });
  }
  async function listarClientes() {
    const { db } = await sdk();
    const s = await db.collection(COL.clientes).limit(1000).get();
    return s.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  /* ---------- login do administrador ----------
     É o e-mail da conta no Firebase (ex.: edduardodemolay@gmail.com).
     Sem "@", completa com @admin.rspizzaria. */
  const emailAdmin = (usuario) => (usuario.includes("@") ? usuario.trim() : usuario.trim().toLowerCase() + "@admin.rspizzaria");
  async function entrarAdmin(usuario, senha) { return entrarEmail(emailAdmin(usuario), senha); }

  const FIREBASE = {
    modo: "firebase", ligada, lembraLogado, msgErro, preparar: sdk, lerCardapio,
    aoMudarConta, usuario, entrarGoogle, entrarEmail, criarConta, recuperarSenha, sair,
    lerPerfil, salvarPerfil, excluirConta,
    criarPedido, ouvirMeusPedidos,
    entrarAdmin, sairAdmin: sair, ehAdmin, salvarCardapio, infoCardapio, ouvirPedidosDoDia, mudarStatus, listarClientes
  };

  /* =====================================================================
     MODO DE TESTE (sem Firebase)
     Tudo fica salvo NO NAVEGADOR (localStorage): contas, pedidos e o
     cardápio editado no painel. Serve para ver o sistema funcionando;
     outra pessoa, em outro aparelho, não vê o que foi feito aqui.
     Login do painel no modo de teste: edduardodemolay@gmail.com / 123123
     (Com o Firebase ligado, este login some: vale o do Firebase.)
     ===================================================================== */
  const ADMIN_TESTE = { usuario: "edduardodemolay@gmail.com", senha: "123123" };
  const K = (k) => "rspizzaria:teste:" + k;
  const ler = (k, padrao) => { try { const v = localStorage.getItem(K(k)); return v ? JSON.parse(v) : padrao; } catch { return padrao; } };
  const gravar = (k, v) => { try { localStorage.setItem(K(k), JSON.stringify(v)); } catch { /* */ } };
  const apagar = (k) => { try { localStorage.removeItem(K(k)); } catch { /* */ } };
  const carimbo = (ms) => ms == null ? null : { toMillis: () => ms, toDate: () => new Date(ms) };
  const comCarimbo = (p) => ({ ...p, criadoEm: carimbo(p.criadoEm), atualizadoEm: carimbo(p.atualizadoEm) });
  const erroT = (code, message) => Object.assign(new Error(message || code), { code });
  async function hash(txt) {
    try {
      const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("rspizzaria:" + txt));
      return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
    } catch { return "x" + txt.split("").reverse().join(""); }
  }

  const ouvintesConta = new Set();
  const ouvintesPedidos = new Set();
  const usuarioT = () => { const id = ler("sessao", null); const us = ler("usuarios", {}); const u = id && Object.values(us).find((x) => x.uid === id); return u ? { uid: u.uid, email: u.email, displayName: u.nome } : null; };
  const avisarConta = () => { const u = usuarioT(); ouvintesConta.forEach((cb) => cb(u)); };
  const avisarPedidos = () => ouvintesPedidos.forEach((cb) => cb());
  // outra aba do mesmo navegador mudou algo (ex.: cliente fez pedido com o painel aberto)
  window.addEventListener("storage", (e) => {
    if (!e.key || !e.key.startsWith("rspizzaria:teste:")) return;
    if (e.key === K("pedidos")) avisarPedidos();
    if (e.key === K("sessao")) avisarConta();
  });

  const TESTE = {
    modo: "teste", ligada: true, msgErro,
    lembraLogado: () => !!ler("sessao", null),
    preparar: () => Promise.resolve(),
    async lerCardapio() { return ler("cardapio", null); },

    async aoMudarConta(cb) { ouvintesConta.add(cb); setTimeout(() => cb(usuarioT()), 0); return () => ouvintesConta.delete(cb); },
    async usuario() { return usuarioT(); },
    async entrarGoogle() { throw erroT("teste", "No modo de teste, entre com e-mail e senha. (O Google funciona quando o Firebase for ligado.)"); },
    async entrarEmail(email, senha) {
      const us = ler("usuarios", {});
      const u = us[String(email).trim().toLowerCase()];
      if (!u || u.senha !== await hash(senha)) throw erroT("auth/invalid-credential");
      gravar("sessao", u.uid); avisarConta(); return usuarioT();
    },
    async criarConta(email, senha, nome) {
      email = String(email).trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw erroT("auth/invalid-email");
      if (String(senha).length < 6) throw erroT("auth/weak-password");
      const us = ler("usuarios", {});
      if (us[email]) throw erroT("auth/email-already-in-use");
      const uid = "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      us[email] = { uid, email, nome: nome || "", senha: await hash(senha), criadoEm: Date.now() };
      gravar("usuarios", us); gravar("sessao", uid); avisarConta(); return usuarioT();
    },
    async recuperarSenha() { throw erroT("teste", "No modo de teste não há envio de e-mail. Crie outra conta para testar."); },
    async sair() { apagar("sessao"); avisarConta(); },

    async lerPerfil() { const u = usuarioT(); return u ? (ler("clientes", {})[u.uid] || null) : null; },
    async salvarPerfil(d) {
      const u = usuarioT(); if (!u) return;
      const cs = ler("clientes", {});
      cs[u.uid] = { ...(cs[u.uid] || { criadoEm: Date.now() }), nome: d.nome || "", fone: d.fone || "", email: u.email,
        endereco: { rua: d.rua || "", num: d.num || "", bairro: d.bairro || "", ref: d.ref || "" }, atualizadoEm: Date.now() };
      gravar("clientes", cs);
    },
    async excluirConta() {
      const u = usuarioT(); if (!u) return;
      const cs = ler("clientes", {}); delete cs[u.uid]; gravar("clientes", cs);
      const us = ler("usuarios", {}); delete us[String(u.email).toLowerCase()]; gravar("usuarios", us);
      apagar("sessao"); avisarConta();
    },

    async criarPedido(p) {
      const u = usuarioT();
      const lista = ler("pedidos", []);
      const id = "p" + Date.now().toString(36);
      lista.push({ ...p, id, uid: u ? u.uid : null, status: "novo", criadoEm: Date.now() });
      gravar("pedidos", lista.slice(-500)); avisarPedidos(); return id;
    },
    async ouvirMeusPedidos(cb) {
      const enviar = () => { const u = usuarioT(); cb(u ? ordenar(ler("pedidos", []).filter((p) => p.uid === u.uid).map(comCarimbo)) : []); };
      ouvintesPedidos.add(enviar); enviar(); return () => ouvintesPedidos.delete(enviar);
    },

    async entrarAdmin(usuario, senha) {
      if (String(usuario).trim().toLowerCase() !== ADMIN_TESTE.usuario || senha !== ADMIN_TESTE.senha) throw erroT("auth/invalid-credential");
      gravar("admin", Date.now()); return { uid: "admin-teste", email: ADMIN_TESTE.usuario, displayName: "Administrador" };
    },
    async sairAdmin() { apagar("admin"); },
    async ehAdmin() { const t = ler("admin", 0); return !!t && Date.now() - t < 12 * 3600e3; },   // sessão de 12 h
    async adminAtual() { return (await TESTE.ehAdmin()) ? { uid: "admin-teste", email: ADMIN_TESTE.usuario, displayName: "Administrador" } : null; },
    async salvarCardapio(modelo) { gravar("cardapio", modelo); gravar("cardapioEm", Date.now()); },
    async infoCardapio() { const m = ler("cardapio", null); return m ? { modelo: m, atualizadoEm: new Date(ler("cardapioEm", Date.now())) } : null; },
    async apagarCardapio() { apagar("cardapio"); apagar("cardapioEm"); },
    async ouvirPedidosDoDia(dia, cb) {
      const enviar = () => cb(ordenar(ler("pedidos", []).filter((p) => p.dia === dia).map(comCarimbo)));
      ouvintesPedidos.add(enviar); enviar(); return () => ouvintesPedidos.delete(enviar);
    },
    async mudarStatus(id, status) {
      const lista = ler("pedidos", []);
      const p = lista.find((x) => x.id === id); if (p) { p.status = status; p.atualizadoEm = Date.now(); }
      gravar("pedidos", lista); avisarPedidos();
    },
    async listarClientes() {
      const cs = ler("clientes", {}), us = ler("usuarios", {});
      return Object.values(us).map((u) => ({ id: u.uid, nome: u.nome, email: u.email, criadoEm: carimbo(u.criadoEm), ...(cs[u.uid] || {}), criadoEmMs: u.criadoEm }));
    }
  };

  // Firebase: o administrador atual é o usuário logado (se for admin)
  FIREBASE.adminAtual = async () => ((await ehAdmin()) ? usuario() : null);
  FIREBASE.apagarCardapio = async () => { throw new Error("Use o console do Firebase para apagar."); };

  window.Nuvem = ligada ? FIREBASE : TESTE;
})();
