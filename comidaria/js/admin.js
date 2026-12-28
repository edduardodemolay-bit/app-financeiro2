/* =====================================================================
   Painel do administrador — Self-service Comidaria
   Abas: Pedidos · Cardápio · Funcionamento · Clientes
   ===================================================================== */
(function () {
  "use strict";

  const N = window.Nuvem;
  const CM = window.Comidaria;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const brl = (v) => (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const PAGAMENTOS = ["Pix", "Dinheiro", "Cartão de crédito", "Cartão de débito", "Vale refeição"];
  const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0];

  let modelo = null;        // cardápio sendo editado
  let salvo = "";           // JSON do último salvo (para saber se tem alteração)
  let pararPedidos = null;

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 2600);
  }

  /* ---------------- telas ---------------- */
  function mostrar(id) {
    ["telaLogin", "telaSemPermissao", "telaPainel"].forEach((t) => $("#" + t).hidden = t !== id);
    $("#btnSair").hidden = id !== "telaPainel";
  }

  async function iniciar() {
    $("#avisoTeste").hidden = N.modo !== "teste";
    $("#btnLoginGoogle").hidden = $("#ouGoogle").hidden = N.modo !== "firebase";
    if (N.modo === "firebase") {
      // Firebase: espera saber quem está logado
      N.aoMudarConta(async (u) => {
        if (!u) return telaLogin();
        if (await N.ehAdmin()) abrirPainel();
        else { $("#uidConta").textContent = u.uid; mostrar("telaSemPermissao"); }
      }).catch((e) => { telaLogin(); erroLogin(N.msgErro(e)); });
    } else {
      if (await N.ehAdmin()) abrirPainel(); else telaLogin();
    }
  }

  function erroLogin(m) { const el = $("#erroLogin"); el.textContent = m || ""; el.hidden = !m; }
  function telaLogin() {
    if (pararPedidos) { pararPedidos(); pararPedidos = null; }
    mostrar("telaLogin");
    setTimeout(() => $("#lUsuario").focus(), 50);
  }

  $("#formLogin").onsubmit = async (e) => {
    e.preventDefault();
    erroLogin("");
    const usuario = $("#lUsuario").value.trim(), senha = $("#lSenha").value;
    if (!usuario || !senha) return erroLogin("Digite o e-mail e a senha.");
    $("#btnLogin").disabled = true;
    try {
      await N.entrarAdmin(usuario, senha);
      $("#lSenha").value = "";
      if (N.modo === "teste") abrirPainel();          // no Firebase, aoMudarConta abre o painel
    } catch (err) {
      erroLogin(err && /credential|password|user-not-found|invalid-email/.test(err.code || "") ? "E-mail ou senha incorretos." : N.msgErro(err));
    } finally { $("#btnLogin").disabled = false; }
  };

  $("#btnLoginGoogle").onclick = async () => {
    erroLogin("");
    $("#btnLoginGoogle").disabled = true;
    try { await N.entrarGoogle(); }                     // aoMudarConta abre o painel
    catch (err) { erroLogin(N.msgErro(err)); }
    finally { $("#btnLoginGoogle").disabled = false; }
  };

  async function sair() {
    if (sujo() && !confirm("Você tem alterações não salvas. Sair mesmo assim?")) return;
    await N.sairAdmin();
    modelo = null; salvo = "";
    atualizarBarra();
    if (N.modo === "teste") telaLogin();
  }
  $("#btnSair").onclick = sair;
  $("#btnSairSemPerm").onclick = () => N.sairAdmin();

  /* ---------------- painel ---------------- */
  let painelAberto = false;
  async function abrirPainel() {
    mostrar("telaPainel");
    if (painelAberto) return;
    painelAberto = true;
    try {
      const info = await N.infoCardapio();
      modelo = info ? info.modelo : CM.copia(window.CARDAPIO_PADRAO);
      modelo.loja.datasEspeciais = modelo.loja.datasEspeciais || {};
      modelo.loja.pausa = modelo.loja.pausa || { ativo: false, motivo: "" };
      salvo = JSON.stringify(modelo);
      renderTudo();
    } catch (e) {
      toast("Não foi possível carregar o cardápio: " + N.msgErro(e));
    }
    ouvirPedidos(CM.hojeISO());
  }

  $$(".aba").forEach((b) => b.onclick = () => {
    $$(".aba").forEach((x) => x.classList.toggle("ativa", x === b));
    $$(".adm-sec").forEach((s) => s.hidden = s.id !== "sec-" + b.dataset.aba);
    if (b.dataset.aba === "clientes") renderClientes();
    window.scrollTo({ top: 0 });
  });

  function renderTudo() {
    renderCardapio();
    renderFuncionamento();
    atualizarBarra();
  }

  /* ---------------- salvar ---------------- */
  const sujo = () => modelo && JSON.stringify(modelo) !== salvo;
  function atualizarBarra() { $("#barraSalvar").hidden = !sujo(); }
  function mudou() { atualizarBarra(); }

  $("#btnSalvar").onclick = async () => {
    const erro = validar(modelo);
    if (erro) { toast(erro); return; }
    $("#btnSalvar").disabled = true;
    try {
      await N.salvarCardapio(modelo);
      salvo = JSON.stringify(modelo);
      atualizarBarra();
      toast(N.modo === "teste" ? "Salvo! (neste navegador)" : "Salvo! O cardápio do site já foi atualizado.");
    } catch (e) {
      toast("Não salvou: " + N.msgErro(e));
    } finally { $("#btnSalvar").disabled = false; }
  };
  $("#btnDescartar").onclick = () => {
    if (!confirm("Desfazer as alterações que ainda não foram salvas?")) return;
    modelo = salvo ? JSON.parse(salvo) : CM.copia(window.CARDAPIO_PADRAO);
    renderTudo();
  };
  window.addEventListener("beforeunload", (e) => { if (sujo()) { e.preventDefault(); e.returnValue = ""; } });

  function validar(m) {
    for (const [id, l] of Object.entries(m.listas)) {
      if (l.itens.some((it) => !String(it.nome || "").trim())) return `Tem item sem nome em ${l.nome}.`;
    }
    for (const c of m.categorias) for (const p of (c.produtos || [])) {
      if (!(Number(p.preco) > 0)) return `Preço inválido em ${p.nome}.`;
    }
    for (const d of Object.keys(m.loja.horarios)) {
      const h = m.loja.horarios[d];
      if (h && (!h[0] || !h[1] || CM.minutos(h[0]) >= CM.minutos(h[1]))) return `Horário de ${CM.DIAS[d]}: o fim precisa ser depois do início.`;
    }
    if (!/^\d{12,13}$/.test(String(m.loja.whatsapp))) return "WhatsApp que recebe pedidos: use DDI + DDD + número, só números (ex.: 5585999041980).";
    return "";
  }

  /* ---------------- campos ligados ao cardápio ---------------- */
  // data-campo="loja.pedidoMinimo" data-tipo="num|txt|numOuNulo|bool|linhas"
  function pegar(caminho) { return caminho.split(".").reduce((o, k) => (o == null ? o : o[k]), modelo); }
  function por(caminho, valor) {
    const ks = caminho.split(".");
    const ult = ks.pop();
    const alvo = ks.reduce((o, k) => o[k], modelo);
    if (valor === undefined) delete alvo[ult]; else alvo[ult] = valor;
  }
  function lerCampo(el) {
    const t = el.dataset.tipo || "txt";
    if (t === "bool") return el.checked;
    if (t === "esgotado") return el.checked ? undefined : true;   // "Tem hoje" marcado = não esgotado
    if (t === "num") return Number(String(el.value).replace(",", ".")) || 0;
    if (t === "extra") { const v = Number(String(el.value).replace(",", ".")); return v > 0 ? v : undefined; }
    if (t === "numOuNulo") { const v = String(el.value).trim(); return v === "" ? null : (Number(v.replace(",", ".")) || 0); }
    if (t === "linhas") return el.value.split("\n").map((x) => x.trim()).filter(Boolean);
    return el.value;
  }
  function ligarCampos(raiz) {
    $$("[data-campo]", raiz).forEach((el) => {
      const ev = el.type === "checkbox" ? "change" : "input";
      el.addEventListener(ev, () => {
        por(el.dataset.campo, lerCampo(el));
        if (el.dataset.tipo === "esgotado") el.closest(".item-linha")?.classList.toggle("falta", !el.checked);
        mudou();
      });
    });
  }

  /* =====================================================================
     ABA PEDIDOS
     ===================================================================== */
  let diaPedidos = CM.hojeISO();
  let pedidosCache = [];
  let filtroPedidos = "ativos";
  let conhecidos = null;   // ids já vistos (para tocar o aviso só nos novos)

  function ouvirPedidos(dia) {
    diaPedidos = dia;
    conhecidos = null;
    if (pararPedidos) { pararPedidos(); pararPedidos = null; }
    renderPedidos();
    N.ouvirPedidosDoDia(dia, (lista) => {
      const novos = conhecidos ? lista.filter((p) => !conhecidos.has(p.id)) : [];
      conhecidos = new Set(lista.map((p) => p.id));
      pedidosCache = lista;
      if (novos.length) { tocarAviso(); toast(novos.length === 1 ? `Pedido novo: #${novos[0].codigo}` : `${novos.length} pedidos novos`); }
      renderPedidos();
    }, (e) => toast("Erro ao carregar pedidos: " + N.msgErro(e))).then((f) => { pararPedidos = f; });
  }

  function tocarAviso() {
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.18].forEach((t) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(ac.destination);
        g.gain.setValueAtTime(0.25, ac.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + t + 0.15);
        o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 0.16);
      });
    } catch { /* sem som */ }
  }

  function botoesStatus(p) {
    const bts = [];
    if (p.status === "novo") bts.push(["preparo", "Começar preparo"]);
    if (p.status === "preparo") bts.push(p.tipo === "entrega" ? ["saiu", "Saiu para entrega"] : ["pronto", "Pronto para retirar"]);
    if (p.status === "saiu" || p.status === "pronto") bts.push(["entregue", "Entregue"]);
    return bts;
  }

  function renderPedidos() {
    const sec = $("#sec-pedidos");
    const ativos = pedidosCache.filter((p) => !["entregue", "cancelado"].includes(p.status));
    const lista = filtroPedidos === "ativos" ? ativos : pedidosCache;
    const validos = pedidosCache.filter((p) => p.status !== "cancelado");
    const totalDia = validos.reduce((s, p) => s + (Number(p.total) || 0), 0);
    const novos = pedidosCache.filter((p) => p.status === "novo").length;
    const bol = $("#contNovos");
    bol.hidden = !novos; bol.textContent = novos;

    sec.innerHTML = `
      <div class="adm-barra">
        <label class="campo-inline">Dia <input type="date" id="pDia" value="${esc(diaPedidos)}"></label>
        <div class="seg">
          <button type="button" class="${filtroPedidos === "ativos" ? "ativo" : ""}" data-filtro="ativos">Em andamento (${ativos.length})</button>
          <button type="button" class="${filtroPedidos === "todos" ? "ativo" : ""}" data-filtro="todos">Todos (${pedidosCache.length})</button>
        </div>
      </div>
      <div class="resumo-dia">
        <div><b>${validos.length}</b><span>pedidos</span></div>
        <div><b>${brl(totalDia)}</b><span>vendido${validos.some((p) => p.taxaEntrega == null && p.tipo === "entrega") ? " (sem as entregas)" : ""}</span></div>
        <div><b>${novos}</b><span>aguardando</span></div>
      </div>
      ${N.modo === "teste" ? `<p class="nota" style="text-align:left">No modo de teste aparecem os pedidos feitos <b>neste navegador</b>. Abra o cardápio em outra aba, faça um pedido e ele aparece aqui na hora.</p>` : ""}
      <div class="pedidos">
        ${lista.length ? lista.map(cartaoPedido).join("") : `<p class="vazio">${filtroPedidos === "ativos" ? "Nenhum pedido em andamento." : "Nenhum pedido neste dia."}</p>`}
      </div>`;

    $("#pDia").onchange = (e) => ouvirPedidos(e.target.value || CM.hojeISO());
    $$("[data-filtro]", sec).forEach((b) => b.onclick = () => { filtroPedidos = b.dataset.filtro; renderPedidos(); });
    $$("[data-status]", sec).forEach((b) => b.onclick = async () => {
      const [id, st] = b.dataset.status.split("|");
      if (st === "cancelado" && !confirm("Cancelar este pedido?")) return;
      b.disabled = true;
      try { await N.mudarStatus(id, st); } catch (e) { toast(N.msgErro(e)); b.disabled = false; }
    });
  }

  // O pedido vem de qualquer visitante: nada dele entra na tela sem esc() ou Number()
  const comoLista = (v) => (Array.isArray(v) ? v : []);
  function cartaoPedido(p) {
    const hora = p.criadoEm && p.criadoEm.toDate ? p.criadoEm.toDate().toLocaleTimeString("pt-BR", { timeZone: "America/Fortaleza", hour: "2-digit", minute: "2-digit" }) : "agora";
    const fone = String(p.cliente?.fone || "").replace(/\D/g, "");
    const wa = fone ? `https://wa.me/${fone.length <= 11 ? "55" + fone : fone}` : "";
    const e = p.endereco || {};
    return `<article class="pedido st-borda-${esc(p.status)}">
      <header>
        <div><b class="cod">#${esc(p.codigo)}</b> <span class="hora">${esc(hora)}</span></div>
        <span class="st st-${esc(p.status)}">${esc(CM.STATUS_PEDIDO[p.status] || p.status)}</span>
      </header>
      <div class="cli">
        <b>${esc(p.cliente?.nome)}</b> ${wa ? `· <a href="${esc(wa)}" target="_blank" rel="noopener">${esc(p.cliente.fone)}</a>` : ""}
        ${p.uid ? `<span class="tag-conta">tem conta</span>` : ""}
      </div>
      <div class="end">${p.tipo === "entrega" ? `Entrega: ${esc(e.rua)}, ${esc(e.num)} - ${esc(e.bairro)}${e.ref ? ` (${esc(e.ref)})` : ""}` : "<b>Retirada no local</b>"}</div>
      <ul class="itens">
        ${comoLista(p.itens).map((i) => `<li><b>${Number(i.qtd) || 0}× ${esc(i.nome)}</b> <span>${brl(i.unit * i.qtd)}</span>
          ${comoLista(i.escolhas).map((g) => `<div class="esc"><i>${esc(g.grupo)}:</i> ${comoLista(g.itens).map((x) => esc(x.nome)).join(", ")}</div>`).join("")}
          ${i.obs ? `<div class="esc obs">Obs.: ${esc(i.obs)}</div>` : ""}</li>`).join("")}
      </ul>
      <div class="rodape-ped">
        <span>${esc(p.pagamento || "")}${p.troco ? ` · troco p/ R$ ${esc(p.troco)}` : ""}</span>
        <b>${brl(p.total)}${p.taxaEntrega == null && p.tipo === "entrega" ? " + entrega" : ""}</b>
      </div>
      ${["entregue", "cancelado"].includes(p.status) ? "" : `<div class="acoes-ped">
        ${botoesStatus(p).map(([st, txt]) => `<button class="btn" type="button" data-status="${esc(p.id)}|${st}">${txt}</button>`).join("")}
        <button class="btn claro" type="button" data-status="${esc(p.id)}|cancelado">Cancelar</button>
      </div>`}
    </article>`;
  }

  /* =====================================================================
     ABA CARDÁPIO
     ===================================================================== */
  let filtroItens = "";
  const listasAvulsas = () => new Set(modelo.categorias.filter((c) => c.lista).map((c) => c.lista));

  function renderCardapio() {
    const sec = $("#sec-cardapio");
    const avulsas = listasAvulsas();
    const q = filtroItens.trim().toLowerCase();
    const norm = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

    sec.innerHTML = `
      <div class="bloco">
        <h2>Marmitas</h2>
        ${modelo.categorias.map((c, ci) => (c.produtos || []).map((p, pi) => `
          <div class="produto-linha">
            <div class="campo"><label>Nome</label><input data-campo="categorias.${ci}.produtos.${pi}.nome" value="${esc(p.nome)}"></div>
            <div class="campo preco"><label>Preço (R$)</label><input data-campo="categorias.${ci}.produtos.${pi}.preco" data-tipo="num" inputmode="decimal" value="${esc(p.preco)}"></div>
            <div class="campo largo"><label>Descrição</label><input data-campo="categorias.${ci}.produtos.${pi}.desc" value="${esc(p.desc)}"></div>
            <label class="chk"><input type="checkbox" data-campo="categorias.${ci}.produtos.${pi}.oculto" data-tipo="bool" ${p.oculto ? "checked" : ""}> Esconder do cardápio</label>
          </div>`).join("")).join("")}
      </div>

      <div class="bloco">
        <h2>Avisos</h2>
        <div class="campo"><label>Aviso importante (em destaque nas marmitas). Vazio = sem aviso</label>
          <textarea data-campo="avisos.importante" rows="3">${esc(modelo.avisos.importante)}</textarea></div>
        <div class="campo"><label>Informações do pedido (horários, entrega, Pix)</label>
          <textarea data-campo="avisos.info" rows="2">${esc(modelo.avisos.info)}</textarea></div>
      </div>

      <div class="bloco">
        <div class="bloco-topo">
          <h2>Itens do dia</h2>
          <input type="search" id="buscaItens" placeholder="Procurar item…" value="${esc(filtroItens)}">
        </div>
        <p class="nota" style="text-align:left">Desmarque <b>Tem hoje</b> para mostrar o item como <b>EM FALTA</b>. Lembre de tocar em <b>Salvar e publicar</b> no fim.</p>
        ${Object.entries(modelo.listas).map(([id, l]) => {
          const itens = l.itens.map((it, ii) => ({ it, ii })).filter(({ it }) => !q || norm(it.nome).includes(norm(q)));
          if (q && !itens.length) return "";
          const emFalta = l.itens.filter((it) => it.esgotado).length;
          return `<details class="lista-adm" ${q ? "open" : ""} data-lista="${id}">
            <summary><b>${esc(l.nome)}</b> <span>${l.itens.length} itens${emFalta ? ` · <em>${emFalta} em falta</em>` : ""}</span></summary>
            <div class="itens-adm">
              ${itens.map(({ it, ii }) => linhaItem(id, it, ii, avulsas.has(id))).join("")}
              <button class="btn claro mini-btn" type="button" data-add="${id}">+ Adicionar item em ${esc(l.nome)}</button>
            </div>
          </details>`;
        }).join("")}
      </div>

      ${N.modo === "teste" ? `<div class="bloco"><h2>Teste</h2>
        <button class="btn claro" type="button" id="btnRestaurar">Voltar ao cardápio original do site</button></div>` : ""}`;

    ligarCampos(sec);
    const busca = $("#buscaItens");
    busca.oninput = () => { filtroItens = busca.value; const pos = busca.selectionStart; renderCardapio(); const b = $("#buscaItens"); b.focus(); b.setSelectionRange(pos, pos); };
    // abrir/fechar as listas é lembrado
    $$(".lista-adm", sec).forEach((d) => { if (abertas.has(d.dataset.lista)) d.open = true; d.ontoggle = () => d.open ? abertas.add(d.dataset.lista) : abertas.delete(d.dataset.lista); });
    $$("[data-add]", sec).forEach((b) => b.onclick = () => {
      const id = b.dataset.add;
      modelo.listas[id].itens.push({ nome: "" });
      abertas.add(id); filtroItens = "";
      renderCardapio(); mudou();
      const ins = $$(`.lista-adm[data-lista="${id}"] .item-linha input[data-campo$=".nome"]`);
      ins[ins.length - 1]?.focus();
    });
    $$("[data-acao]", sec).forEach((b) => b.onclick = () => {
      const [acao, id, ii] = b.dataset.acao.split("|");
      const itens = modelo.listas[id].itens, i = Number(ii);
      if (acao === "apagar") {
        if (!confirm(`Apagar "${itens[i].nome || "item sem nome"}" de ${modelo.listas[id].nome}?`)) return;
        itens.splice(i, 1);
      }
      if (acao === "subir" && i > 0) [itens[i - 1], itens[i]] = [itens[i], itens[i - 1]];
      if (acao === "descer" && i < itens.length - 1) [itens[i + 1], itens[i]] = [itens[i], itens[i + 1]];
      renderCardapio(); mudou();
    });
    if ($("#btnRestaurar")) $("#btnRestaurar").onclick = async () => {
      if (!confirm("Apagar as mudanças de teste e voltar ao cardápio original do site?")) return;
      await N.apagarCardapio();
      modelo = CM.copia(window.CARDAPIO_PADRAO); salvo = JSON.stringify(modelo);
      renderTudo(); toast("Cardápio original restaurado");
    };
  }
  const abertas = new Set();

  function linhaItem(id, it, ii, avulsa) {
    const base = `listas.${id}.itens.${ii}`;
    return `<div class="item-linha${it.esgotado ? " falta" : ""}">
      <label class="tem-hoje" title="Tem hoje"><input type="checkbox" data-campo="${base}.esgotado" data-tipo="esgotado" ${it.esgotado ? "" : "checked"}><span>Tem hoje</span></label>
      ${it.foto ? `<img class="mini" src="${esc(it.foto)}" alt="" loading="lazy" onerror="this.remove()">` : `<span class="mini sem-foto"></span>`}
      <div class="item-campos">
        <input class="nome" data-campo="${base}.nome" value="${esc(it.nome)}" placeholder="Nome do item" aria-label="Nome">
        <input class="desc" data-campo="${base}.desc" value="${esc(it.desc || "")}" placeholder="Descrição (opcional)" aria-label="Descrição">
      </div>
      <label class="item-preco"><span>${avulsa ? "Preço" : "Adicional"}</span><input data-campo="${base}.extra" data-tipo="extra" inputmode="decimal" value="${it.extra ? esc(it.extra) : ""}" placeholder="${avulsa ? "0,00" : "—"}"></label>
      <div class="item-acoes">
        <button type="button" data-acao="subir|${id}|${ii}" aria-label="Subir">↑</button>
        <button type="button" data-acao="descer|${id}|${ii}" aria-label="Descer">↓</button>
        <button type="button" class="apagar" data-acao="apagar|${id}|${ii}" aria-label="Apagar">✕</button>
      </div>
    </div>`;
  }

  /* =====================================================================
     ABA FUNCIONAMENTO
     ===================================================================== */
  function renderFuncionamento() {
    const L = modelo.loja;
    const sec = $("#sec-funcionamento");
    const st = CM.status(L);
    const hoje = CM.hojeISO();
    const datas = Object.entries(L.datasEspeciais || {}).sort(([a], [b]) => a.localeCompare(b));
    const fmtData = (iso) => { const [a, m, d] = iso.split("-"); return `${d}/${m}/${a}`; };

    sec.innerHTML = `
      <div class="bloco agora ${st.aberto ? "aberto" : "fechado"}">
        <div><span class="nota">Como o site está agora (com as alterações desta tela):</span><b>${esc(st.texto)}</b></div>
      </div>

      <div class="bloco">
        <h2>Fechar agora</h2>
        <label class="chave"><input type="checkbox" id="pausaAtiva" ${L.pausa.ativo ? "checked" : ""}><span></span> Loja fechada agora (não recebe pedidos, mesmo dentro do horário)</label>
        <div class="campo"><label for="pausaMotivo">Motivo (aparece para o cliente)</label><input id="pausaMotivo" value="${esc(L.pausa.motivo)}" placeholder="Ex.: acabou a comida de hoje"></div>
      </div>

      <div class="bloco">
        <h2>Horário de pedidos</h2>
        <div class="horarios">
          ${ORDEM_DIAS.map((d) => { const h = L.horarios[d]; return `<div class="hor-linha">
            <label class="chk"><input type="checkbox" data-dia="${d}" class="hAberto" ${h ? "checked" : ""}> ${CM.DIAS[d]}</label>
            <input type="time" data-dia="${d}" class="hIni" value="${h ? esc(h[0]) : "09:00"}" ${h ? "" : "disabled"}>
            <span>às</span>
            <input type="time" data-dia="${d}" class="hFim" value="${h ? esc(h[1]) : "13:30"}" ${h ? "" : "disabled"}>
          </div>`; }).join("")}
        </div>
      </div>

      <div class="bloco">
        <h2>Feriados e datas especiais</h2>
        ${datas.length ? `<ul class="datas">${datas.map(([iso, v]) => `<li class="${iso < hoje ? "passada" : ""}">
            <b>${fmtData(iso)}</b> <span>${v.horario ? `${esc(v.horario[0])} às ${esc(v.horario[1])}` : "Fechado"}${v.motivo ? ` · ${esc(v.motivo)}` : ""}</span>
            <button type="button" class="link perigo" data-tirar-data="${iso}">Tirar</button></li>`).join("")}</ul>`
          : `<p class="nota" style="text-align:left">Nenhuma data especial.</p>`}
        <div class="nova-data">
          <div class="campo"><label for="dData">Data</label><input type="date" id="dData" min="${hoje}"></div>
          <div class="campo"><label for="dTipo">Nesse dia</label><select id="dTipo"><option value="fechado">Fechado</option><option value="horario">Horário diferente</option></select></div>
          <div class="campo dHor" hidden><label>Das</label><input type="time" id="dIni" value="09:00"></div>
          <div class="campo dHor" hidden><label>Até</label><input type="time" id="dFim" value="13:00"></div>
          <div class="campo largo"><label for="dMotivo">Motivo</label><input id="dMotivo" placeholder="Ex.: Feriado de Natal"></div>
          <button class="btn claro" type="button" id="btnAddData">Adicionar data</button>
        </div>
      </div>

      <div class="bloco">
        <h2>Pedidos e entrega</h2>
        <div class="grade-campos">
          <div class="campo"><label>Pedido mínimo (R$, 0 = sem mínimo)</label><input data-campo="loja.pedidoMinimo" data-tipo="num" inputmode="decimal" value="${esc(L.pedidoMinimo || 0)}"></div>
          <div class="campo"><label>Taxa de entrega (R$, vazio = a combinar)</label><input data-campo="loja.taxaEntrega" data-tipo="numOuNulo" inputmode="decimal" value="${L.taxaEntrega == null ? "" : esc(L.taxaEntrega)}"></div>
        </div>
        <label class="chk"><input type="checkbox" data-campo="loja.permiteRetirada" data-tipo="bool" ${L.permiteRetirada ? "checked" : ""}> Aceita retirada no local</label>
        <h3>Formas de pagamento</h3>
        <div class="pagtos-adm">${PAGAMENTOS.map((p) => `<label class="chk"><input type="checkbox" class="pagto" value="${esc(p)}" ${L.pagamentos.includes(p) ? "checked" : ""}> ${esc(p)}</label>`).join("")}</div>
      </div>

      <div class="bloco">
        <h2>Contato e Pix</h2>
        <div class="grade-campos">
          <div class="campo"><label>WhatsApp que recebe os pedidos (55 + DDD + número)</label><input data-campo="loja.whatsapp" inputmode="numeric" value="${esc(L.whatsapp)}"></div>
          <div class="campo"><label>Telefone mostrado no site</label><input data-campo="loja.telefoneExibicao" value="${esc(L.telefoneExibicao)}"></div>
          <div class="campo"><label>Chave Pix (vazio = sem QR Code)</label><input data-campo="loja.pix.chave" value="${esc(L.pix.chave)}"></div>
          <div class="campo"><label>Nome no Pix (até 25 letras, sem acento)</label><input data-campo="loja.pix.nomeRecebedor" maxlength="25" value="${esc(L.pix.nomeRecebedor)}"></div>
          <div class="campo"><label>Instagram (sem @)</label><input data-campo="loja.instagram" value="${esc(L.instagram)}"></div>
        </div>
        <div class="campo"><label>Sobre o restaurante ("Mais informações", uma frase por linha)</label>
          <textarea data-campo="loja.sobre" data-tipo="linhas" rows="5">${esc(L.sobre.join("\n"))}</textarea></div>
      </div>`;

    ligarCampos(sec);
    const refazer = () => { mudou(); renderFuncionamento(); };
    $("#pausaAtiva").onchange = (e) => { L.pausa.ativo = e.target.checked; refazer(); };
    $("#pausaMotivo").oninput = (e) => { L.pausa.motivo = e.target.value; mudou(); };
    $$(".hAberto", sec).forEach((c) => c.onchange = () => {
      const d = c.dataset.dia;
      L.horarios[d] = c.checked ? [$(`.hIni[data-dia="${d}"]`).value || "09:00", $(`.hFim[data-dia="${d}"]`).value || "13:30"] : null;
      refazer();
    });
    $$(".hIni, .hFim", sec).forEach((inp) => inp.onchange = () => {
      const d = inp.dataset.dia;
      if (!L.horarios[d]) return;
      L.horarios[d] = [$(`.hIni[data-dia="${d}"]`).value, $(`.hFim[data-dia="${d}"]`).value];
      refazer();
    });
    $("#dTipo").onchange = () => $$(".dHor", sec).forEach((x) => x.hidden = $("#dTipo").value !== "horario");
    $("#btnAddData").onclick = () => {
      const iso = $("#dData").value;
      if (!iso) return toast("Escolha a data.");
      const horario = $("#dTipo").value === "horario" ? [$("#dIni").value, $("#dFim").value] : null;
      if (horario && CM.minutos(horario[0]) >= CM.minutos(horario[1])) return toast("O fim precisa ser depois do início.");
      L.datasEspeciais[iso] = { horario, motivo: $("#dMotivo").value.trim() };
      refazer();
    };
    $$("[data-tirar-data]", sec).forEach((b) => b.onclick = () => { delete L.datasEspeciais[b.dataset.tirarData]; refazer(); });
    $$(".pagto", sec).forEach((c) => c.onchange = () => { L.pagamentos = PAGAMENTOS.filter((p) => $(`.pagto[value="${p}"]`).checked); mudou(); });
  }

  /* =====================================================================
     ABA CLIENTES
     ===================================================================== */
  async function renderClientes() {
    const sec = $("#sec-clientes");
    sec.innerHTML = `<p class="vazio">Carregando…</p>`;
    try {
      const lista = (await N.listarClientes()).sort((a, b) => String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR"));
      sec.innerHTML = `
        <div class="bloco">
          <h2>Clientes com conta (${lista.length})</h2>
          ${N.modo === "teste" ? `<p class="nota" style="text-align:left">No modo de teste aparecem as contas criadas neste navegador.</p>` : ""}
          ${lista.length ? `<div class="tabela"><table>
            <thead><tr><th>Nome</th><th>WhatsApp</th><th>E-mail</th><th>Endereço</th></tr></thead>
            <tbody>${lista.map((c) => { const e = c.endereco || {}; const f = String(c.fone || "").replace(/\D/g, "");
              return `<tr><td>${esc(c.nome || "—")}</td>
                <td>${f ? `<a href="https://wa.me/${f.length <= 11 ? "55" + f : f}" target="_blank" rel="noopener">${esc(c.fone)}</a>` : "—"}</td>
                <td>${esc(c.email || "")}</td>
                <td>${e.rua ? `${esc(e.rua)}, ${esc(e.num)} - ${esc(e.bairro)}` : "—"}</td></tr>`; }).join("")}</tbody>
          </table></div>` : `<p class="vazio">Nenhum cliente criou conta ainda.</p>`}
        </div>`;
    } catch (e) {
      sec.innerHTML = `<p class="vazio">Não foi possível carregar: ${esc(N.msgErro(e))}</p>`;
    }
  }

  iniciar();
})();
