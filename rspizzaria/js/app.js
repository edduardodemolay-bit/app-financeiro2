(function () {
  "use strict";

  const CM = window.Comidaria;
  const N = window.Nuvem;
  let L, C;                       // loja e categorias, montadas a partir do cardápio (nuvem ou arquivo)
  function usarModelo(modelo) { const m = CM.montar(modelo); L = m.LOJA; C = m.CARDAPIO; }
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MODO_TESTE = new URLSearchParams(location.search).has("teste");

  /* ---------------- armazenamento ---------------- */
  const store = {
    get(k, padrao) { try { const v = localStorage.getItem("rspizzaria:" + k); return v ? JSON.parse(v) : padrao; } catch { return padrao; } },
    set(k, v) { try { localStorage.setItem("rspizzaria:" + k, JSON.stringify(v)); } catch { /* sem storage */ } }
  };

  let pararPedidos = null;   // para de ouvir "Meus pedidos" quando a janela fecha
  let sacola = store.get("sacola", []);
  const salvarSacola = () => store.set("sacola", sacola);

  /* ---------------- horário (fuso de Fortaleza) ---------------- */
  const DIAS = CM.DIAS;
  const agora = CM.agora;
  const status = () => CM.status(L);

  /* ---------------- cabeçalho ---------------- */
  function montarCabecalho() {
    $("#nomeLoja").textContent = L.nome;
    $("#cidade").textContent = L.cidade;
    const logo = $("#logo");
    logo.src = L.logo;
    logo.onerror = () => { logo.style.visibility = "hidden"; };
    if (L.capa) $("#capa").style.backgroundImage = `url("${L.capa}")`;
    const st = status();
    const el = $("#status");
    el.textContent = st.texto + (MODO_TESTE ? " (modo teste)" : "");
    el.className = "status " + (st.aberto ? "aberto" : "fechado");
    $("#rodapeTexto").innerHTML =
      `${esc(L.nome)} · ${new Date().getFullYear()}<br>${L.cnpj ? `CNPJ ${esc(L.cnpj)} · ` : ""}${esc(L.telefoneExibicao)}` +
      (L.instagram ? ` · <a href="https://instagram.com/${esc(L.instagram)}" target="_blank" rel="noopener">@${esc(L.instagram)}</a>` : "");
    $("#btnInfo").onclick = abrirInfo;
    const bc = $("#btnConta");
    bc.hidden = !N.ligada;
    bc.onclick = abrirConta;
  }

  /* ---------------- cardápio ---------------- */
  const norm = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  function montarChips() {
    $("#chips").innerHTML = C.map((c, i) =>
      `<button class="chip${i === 0 ? " ativo" : ""}" data-alvo="${c.id}" type="button">${esc(c.nome)}</button>`).join("");
    $$("#chips .chip").forEach((b) => b.onclick = () => {
      document.getElementById("cat-" + b.dataset.alvo)?.scrollIntoView({ behavior: "smooth" });
    });
    const obs = new IntersectionObserver((ents) => {
      ents.forEach((e) => {
        if (e.isIntersecting) {
          $$("#chips .chip").forEach((b) => b.classList.toggle("ativo", "cat-" + b.dataset.alvo === e.target.id));
        }
      });
    }, { rootMargin: "-80px 0px -70% 0px" });
    $$(".categoria").forEach((s) => obs.observe(s));
  }

  function renderLista() {
    const q = norm($("#busca").value.trim());
    let html = "";

    C.forEach((cat) => {
      if (cat.produtos) {
        const prods = cat.produtos.map((p) => {
          if (!q) return { p };
          if (norm(p.nome + " " + p.desc).includes(q)) return { p };
          const achou = p.grupos.flatMap((g) => g.itens).find((it) => !it.esgotado && norm(it.nome).includes(q));
          return achou ? { p, dica: `Tem ${achou.nome} hoje` } : null;
        }).filter(Boolean);
        if (!prods.length) return;
        html += `<section class="categoria" id="cat-${cat.id}">
          <h2>${esc(cat.nome)}</h2>
          ${cat.desc && !q ? `<p>${esc(cat.desc)}</p>` : ""}
          ${cat.aviso && !q ? `<div class="aviso importante"><b>Aviso importante</b>${esc(cat.aviso)}</div>` : ""}
          ${cat.info && !q ? `<div class="aviso">${esc(cat.info)}</div>` : ""}
          <div class="grade">
            ${prods.map(({ p, dica }) => `
              <button class="card" type="button" data-produto="${p.id}">
                <div class="card-texto">
                  <h3>${esc(p.nome)}</h3>
                  <p>${esc(dica || p.desc)}</p>
                  <span class="preco">${brl(p.preco)}</span>
                </div>
                ${p.foto ? `<img src="${esc(p.foto)}" alt="" loading="lazy" onerror="this.remove()">` : ""}
              </button>`).join("")}
          </div>
        </section>`;
      } else if (cat.avulsos) {
        const itens = cat.avulsos.filter((it) => !q || norm(it.nome + " " + (it.desc || "")).includes(q));
        if (!itens.length) return;
        html += `<section class="categoria" id="cat-${cat.id}">
          <h2>${esc(cat.nome)}</h2>
          <div class="avulsos">
            ${itens.map((it) => `
              <div class="avulso${it.esgotado ? " esgotado" : ""}">
                ${it.foto ? `<img class="mini" src="${esc(it.foto)}" alt="" loading="lazy" onerror="this.remove()">` : ""}
                <div class="avulso-txt">
                  <div class="nome">${esc(it.nome)}</div>
                  ${it.desc ? `<div class="desc">${esc(it.desc)}</div>` : ""}
                  ${it.esgotado ? `<span class="tag-falta">EM FALTA</span>` : `<div class="valor">${brl(it.extra)}</div>`}
                </div>
                <button class="mais" type="button" aria-label="Adicionar ${esc(it.nome)}"
                  data-avulso="${esc(it.nome)}" data-cat="${cat.id}" ${it.esgotado ? "disabled" : ""}>+</button>
              </div>`).join("")}
          </div>
        </section>`;
      }
    });

    $("#lista").innerHTML = html || `<p class="vazio">Nada encontrado para “${esc($("#busca").value)}”.</p>`;
    $$("[data-produto]").forEach((b) => b.onclick = () => abrirProduto(b.dataset.produto));
    $$("[data-avulso]").forEach((b) => b.onclick = () => addAvulso(b.dataset.cat, b.dataset.avulso));
  }

  const acharProduto = (id) => C.flatMap((c) => c.produtos || []).find((p) => p.id === id);

  /* ---------------- modal ---------------- */
  const modal = $("#modal");
  function abrirModal(titulo, corpo, rodape = "") {
    $("#modalTitulo").textContent = titulo;
    delete $("#modalTitulo").dataset.conta;
    if (typeof pararPedidos === "function") { pararPedidos(); pararPedidos = null; }
    $("#modalCorpo").innerHTML = corpo;
    $("#modalRodape").innerHTML = rodape;
    $("#modalRodape").hidden = !rodape;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    $("#modalCorpo").scrollTop = 0;
  }
  function fecharModal() {
    modal.hidden = true;
    delete $("#modalTitulo").dataset.conta;
    if (typeof pararPedidos === "function") { pararPedidos(); pararPedidos = null; }
    document.body.style.overflow = "";
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  }
  $$("[data-fechar]").forEach((el) => el.addEventListener("click", fecharModal));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) fecharModal(); });

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 2200);
  }

  /* ---------------- montar marmita ---------------- */
  function regraTexto(g) {
    if (g.min === g.max) return g.max === 1 ? "Escolha 1 opção" : `Escolha ${g.max} opções`;
    if (g.min === 0) return `Escolha até ${g.max} ${g.max === 1 ? "opção" : "opções"}`;
    return `Escolha de ${g.min} a ${g.max} opções`;
  }

  function abrirProduto(id) {
    const p = acharProduto(id);
    if (!p) return;
    history.replaceState(null, "", "#" + p.id);
    const sel = {};          // grupoIdx -> Set(itemIdx)
    p.grupos.forEach((_, gi) => sel[gi] = new Set());
    let qtd = 1;

    const corpo = `
      <div class="prod-topo">
        ${p.foto ? `<img src="${esc(p.foto)}" alt="" onerror="this.remove()">` : ""}
        <p>${esc(p.desc)}</p>
        ${p.aviso ? `<div class="aviso importante"><b>Aviso importante</b>${esc(p.aviso)}</div>` : ""}
        <span class="preco">${brl(p.preco)}</span>
      </div>
      ${p.grupos.map((g, gi) => `
        <div class="grupo" data-g="${gi}">
          <div class="grupo-topo">
            <div><h4>${esc(g.nome)}</h4><small>${regraTexto(g)}</small></div>
            <div><span class="selo cont" data-cont="${gi}">0/${g.max}</span>${g.min > 0 ? `<span class="selo" data-selo="${gi}">OBRIGATÓRIO</span>` : ""}</div>
          </div>
          ${g.itens.map((it, ii) => `
            <label class="opcao${it.esgotado ? " desab" : ""}" data-gi="${gi}" data-ii="${ii}">
              ${it.foto ? `<img class="mini" src="${esc(it.foto)}" alt="" loading="lazy" onerror="this.remove()">` : ""}
              <span class="txt">
                <strong>${esc(it.nome)}</strong>
                ${it.desc ? `<small>${esc(it.desc)}</small>` : ""}
              </span>
              ${it.esgotado ? `<span class="tag-falta">EM FALTA</span>` : it.extra ? `<span class="add">+ ${brl(it.extra)}</span>` : ""}
              <input type="${g.max === 1 ? "radio" : "checkbox"}" name="g${gi}" ${it.esgotado ? "disabled" : ""}>
            </label>`).join("")}
        </div>`).join("")}
      <div class="obs-campo">
        <label for="obs">Alguma observação? <small><span id="obsCont">0</span>/140</small></label>
        <textarea id="obs" maxlength="140" placeholder="Ex.: pouco feijão, sem cebola…"></textarea>
      </div>`;

    const rodape = `
      <div class="qtd-grande">
        <button type="button" id="qMenos" aria-label="Diminuir">−</button>
        <span id="qVal">1</span>
        <button type="button" id="qMais" aria-label="Aumentar">+</button>
      </div>
      <button class="btn" type="button" id="btnAdd"><span>Adicionar</span><span id="btnAddValor"></span></button>`;

    abrirModal(p.nome, corpo, rodape);

    const unit = () => p.preco + p.grupos.reduce((s, g, gi) => s + [...sel[gi]].reduce((a, ii) => a + (g.itens[ii].extra || 0), 0), 0);

    function atualizar() {
      p.grupos.forEach((g, gi) => {
        const n = sel[gi].size;
        $(`[data-cont="${gi}"]`).textContent = `${n}/${g.max}`;
        const selo = $(`[data-selo="${gi}"]`);
        if (selo) { const ok = n >= g.min; selo.textContent = ok ? "✓" : "OBRIGATÓRIO"; selo.classList.toggle("ok", ok); }
        if (n >= g.min) $(`.grupo[data-g="${gi}"]`).classList.remove("erro");
        $$(`.opcao[data-gi="${gi}"]`).forEach((op) => {
          const ii = Number(op.dataset.ii);
          const it = g.itens[ii];
          const marcado = sel[gi].has(ii);
          const inp = $("input", op);
          inp.checked = marcado;
          const lotado = g.max > 1 && n >= g.max && !marcado;
          inp.disabled = it.esgotado || lotado;
          op.classList.toggle("desab", it.esgotado || lotado);
        });
      });
      $("#qVal").textContent = qtd;
      $("#btnAddValor").textContent = brl(unit() * qtd);
    }

    $$(".opcao").forEach((op) => op.addEventListener("click", (e) => {
      e.preventDefault();
      const gi = Number(op.dataset.gi), ii = Number(op.dataset.ii);
      const g = p.grupos[gi], it = g.itens[ii], s = sel[gi];
      if (it.esgotado) return;
      if (s.has(ii)) { s.delete(ii); }
      else {
        if (g.max === 1) s.clear();
        else if (s.size >= g.max) { toast(`Máximo de ${g.max} em ${g.nome}`); return; }
        if (it.exclusivo) s.clear();
        else g.itens.forEach((x, xi) => { if (x.exclusivo) s.delete(xi); });
        s.add(ii);
      }
      atualizar();
    }));

    $("#obs").addEventListener("input", (e) => $("#obsCont").textContent = e.target.value.length);
    $("#qMenos").onclick = () => { if (qtd > 1) { qtd--; atualizar(); } };
    $("#qMais").onclick = () => { if (qtd < 20) { qtd++; atualizar(); } };

    $("#btnAdd").onclick = () => {
      const faltando = p.grupos.findIndex((g, gi) => sel[gi].size < g.min);
      if (faltando >= 0) {
        const el = $(`.grupo[data-g="${faltando}"]`);
        el.classList.add("erro");
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        toast(`Escolha ${p.grupos[faltando].nome.toLowerCase()}`);
        return;
      }
      sacola.push({
        uid: Date.now() + Math.random(),
        nome: p.nome,
        unit: unit(),
        qtd,
        escolhas: p.grupos.map((g, gi) => ({
          grupo: g.nome,
          itens: [...sel[gi]].sort((a, b) => a - b).map((ii) => ({ nome: g.itens[ii].nome, extra: g.itens[ii].extra || 0 }))
        })).filter((e) => e.itens.length),
        obs: $("#obs").value.trim()
      });
      salvarSacola();
      renderSacola();
      fecharModal();
      toast("Adicionado à sacola");
    };

    atualizar();
  }

  function addAvulso(catId, nome) {
    const cat = C.find((c) => c.id === catId);
    const it = cat?.avulsos.find((x) => x.nome === nome);
    if (!it || it.esgotado) return;
    const ex = sacola.find((s) => s.avulso && s.nome === it.nome);
    if (ex) ex.qtd++;
    else sacola.push({ uid: Date.now() + Math.random(), avulso: true, nome: it.nome, unit: it.extra, qtd: 1, escolhas: [], obs: "" });
    salvarSacola();
    renderSacola();
    toast(`${it.nome} adicionado`);
  }

  /* ---------------- sacola ---------------- */
  const subtotal = () => sacola.reduce((s, i) => s + i.unit * i.qtd, 0);
  const qtdTotal = () => sacola.reduce((s, i) => s + i.qtd, 0);

  function htmlItens() {
    return sacola.map((i) => `
      <div class="item-sacola">
        <div class="linha1"><span>${i.qtd}× ${esc(i.nome)}</span><span>${brl(i.unit * i.qtd)}</span></div>
        ${i.escolhas.length ? `<ul>${i.escolhas.map((e) => `<li><b>${esc(e.grupo)}:</b> ${e.itens.map((x) => esc(x.nome) + (x.extra ? ` (+${brl(x.extra)})` : "")).join(", ")}</li>`).join("")}</ul>` : ""}
        ${i.obs ? `<p class="obs">Obs.: ${esc(i.obs)}</p>` : ""}
        <div class="acoes">
          <span class="qtd-mini">
            <button type="button" data-menos="${i.uid}" aria-label="Diminuir">−</button>
            <span>${i.qtd}</span>
            <button type="button" data-mais="${i.uid}" aria-label="Aumentar">+</button>
          </span>
          <button class="remover" type="button" data-remover="${i.uid}">Remover</button>
        </div>
      </div>`).join("");
  }

  function htmlTotais() {
    return `<div class="totais">
      <div><span>Subtotal</span><span>${brl(subtotal())}</span></div>
      <div><span>Entrega</span><span>${L.taxaEntrega == null ? "a combinar" : brl(L.taxaEntrega)}</span></div>
      <div class="total"><span>Total</span><span>${brl(subtotal() + (L.taxaEntrega || 0))}</span></div>
    </div>`;
  }

  function htmlSacola() {
    if (!sacola.length) {
      return `<div class="sacola-vazia">
        <svg viewBox="0 0 24 24"><path d="M7 7V6a5 5 0 0 1 10 0v1h3l-1 14H5L4 7h3zm2 0h6V6a3 3 0 0 0-6 0v1z"/></svg>
        <p>Sua sacola está vazia</p></div>`;
    }
    return htmlItens() + htmlTotais() + `<button class="btn" type="button" data-finalizar style="margin-top:12px">Finalizar pedido</button>`;
  }

  function ligarSacola(raiz) {
    $$("[data-mais]", raiz).forEach((b) => b.onclick = () => mudarQtd(b.dataset.mais, 1));
    $$("[data-menos]", raiz).forEach((b) => b.onclick = () => mudarQtd(b.dataset.menos, -1));
    $$("[data-remover]", raiz).forEach((b) => b.onclick = () => { sacola = sacola.filter((i) => String(i.uid) !== b.dataset.remover); salvarSacola(); renderSacola(); });
    $$("[data-finalizar]", raiz).forEach((b) => b.onclick = abrirCheckout);
  }

  function mudarQtd(uid, d) {
    const i = sacola.find((x) => String(x.uid) === uid);
    if (!i) return;
    i.qtd += d;
    if (i.qtd <= 0) sacola = sacola.filter((x) => x !== i);
    salvarSacola();
    renderSacola();
  }

  function renderSacola() {
    const lat = $("#sacolaLateral");
    lat.innerHTML = `<h3>Sua sacola</h3>` + htmlSacola();
    ligarSacola(lat);

    const barra = $("#barraSacola");
    barra.hidden = !sacola.length;
    $("#barraQtd").textContent = qtdTotal();
    $("#barraTotal").textContent = brl(subtotal());

    // se a sacola estiver aberta no modal (celular), atualiza também
    if (!modal.hidden && $("#modalTitulo").textContent === "Sua sacola") {
      if (!sacola.length) { fecharModal(); return; }
      $("#modalCorpo").innerHTML = `<div style="padding:4px 18px 12px">${htmlItens()}${htmlTotais()}</div>`;
      ligarSacola($("#modalCorpo"));
    }
  }

  $("#barraSacola").onclick = () => {
    abrirModal("Sua sacola", `<div style="padding:4px 18px 12px">${htmlItens()}${htmlTotais()}</div>`,
      `<button class="btn" type="button" data-finalizar>Finalizar pedido · ${brl(subtotal())}</button>`);
    ligarSacola($("#modalCorpo"));
    ligarSacola($("#modalRodape"));
  };

  /* ---------------- checkout ---------------- */
  function abrirCheckout() {
    if (!sacola.length) return;
    const st = status();
    const falta = (L.pedidoMinimo || 0) - subtotal();
    const podePedir = (st.aberto || MODO_TESTE) && falta <= 0;
    const cli = { ...store.get("cliente", {}), ...(perfilCache || {}) };
    if (N.ligada) N.preparar().catch(() => {});   // deixa o Firebase pronto para salvar o pedido
    const opPag = L.pagamentos.map((p) => `<option ${cli.pagamento === p ? "selected" : ""}>${esc(p)}</option>`).join("");

    const corpo = `
      <form class="form" id="formPedido" novalidate>
        ${!(st.aberto || MODO_TESTE) ? `<div class="aviso"><b>${esc(st.texto)}.</b> Veja os horários em Informações. Sua sacola fica salva até lá.</div>` : ""}
        ${falta > 0 ? `<div class="aviso"><b>Pedido mínimo de ${brl(L.pedidoMinimo)}.</b> Faltam ${brl(falta)} para fechar o pedido.</div>` : ""}
        <div class="duas">
          <div class="campo"><label for="fNome">Seu nome</label><input id="fNome" required value="${esc(cli.nome || "")}" autocomplete="name"></div>
          <div class="campo"><label for="fFone">WhatsApp</label><input id="fFone" type="tel" required inputmode="tel" placeholder="(85) 9 9999-9999" value="${esc(cli.fone || "")}" autocomplete="tel"></div>
        </div>
        ${L.permiteRetirada ? `
        <div class="campo"><label>Como quer receber?</label>
          <div class="opcoes-tipo">
            <label><input type="radio" name="tipo" value="entrega" ${cli.tipo !== "retirada" ? "checked" : ""}><span>Entrega</span></label>
            <label><input type="radio" name="tipo" value="retirada" ${cli.tipo === "retirada" ? "checked" : ""}><span>Retirada</span></label>
          </div>
        </div>` : ""}
        <div id="blocoEndereco">
          <div class="duas">
            <div class="campo"><label for="fRua">Rua</label><input id="fRua" value="${esc(cli.rua || "")}" autocomplete="address-line1"></div>
            <div class="campo"><label for="fNum">Número</label><input id="fNum" value="${esc(cli.num || "")}"></div>
          </div>
          <div class="duas" style="margin-top:10px">
            <div class="campo"><label for="fBairro">Bairro</label><input id="fBairro" value="${esc(cli.bairro || "")}"></div>
            <div class="campo"><label for="fRef">Complemento / referência</label><input id="fRef" value="${esc(cli.ref || "")}"></div>
          </div>
        </div>
        <div class="duas">
          <div class="campo"><label for="fPag">Pagamento</label><select id="fPag">${opPag}</select></div>
          <div class="campo" id="blocoTroco"><label for="fTroco">Troco para quanto?</label><input id="fTroco" inputmode="decimal" placeholder="Ex.: 50"></div>
        </div>
        <div class="resumo-final">
          <div><span>${qtdTotal()} ${qtdTotal() === 1 ? "item" : "itens"}</span><span>${brl(subtotal())}</span></div>
          <div><span>Entrega</span><span>${L.taxaEntrega == null ? "a combinar" : brl(L.taxaEntrega)}</span></div>
          <div><b>Total</b><b>${brl(subtotal() + (L.taxaEntrega || 0))}</b></div>
        </div>
        <p class="erro-msg" id="erroForm" hidden></p>
      </form>`;

    abrirModal("Finalizar pedido", corpo,
      `<button class="btn verde" type="submit" form="formPedido" ${podePedir ? "" : "disabled"}>Enviar pedido pelo WhatsApp</button>`);

    const tipo = () => ($("input[name=tipo]:checked") || { value: "entrega" }).value;
    const sinc = () => {
      $("#blocoEndereco").hidden = tipo() !== "entrega";
      $("#blocoTroco").style.visibility = $("#fPag").value === "Dinheiro" ? "visible" : "hidden";
    };
    $$("input[name=tipo]").forEach((r) => r.onchange = sinc);
    $("#fPag").onchange = sinc;
    sinc();

    $("#formPedido").onsubmit = (e) => {
      e.preventDefault();
      if (!podePedir) return;
      const dados = {
        nome: $("#fNome").value.trim(),
        fone: $("#fFone").value.trim(),
        tipo: tipo(),
        rua: $("#fRua").value.trim(),
        num: $("#fNum").value.trim(),
        bairro: $("#fBairro").value.trim(),
        ref: $("#fRef").value.trim(),
        pagamento: $("#fPag").value,
        troco: $("#fTroco").value.trim()
      };
      const erros = [];
      if (!dados.nome) erros.push("seu nome");
      if (dados.fone.replace(/\D/g, "").length < 10) erros.push("um WhatsApp válido");
      if (dados.tipo === "entrega" && (!dados.rua || !dados.num || !dados.bairro)) erros.push("rua, número e bairro");
      if (erros.length) {
        const el = $("#erroForm");
        el.textContent = "Preencha " + erros.join(", ") + ".";
        el.hidden = false;
        return;
      }
      store.set("cliente", { ...dados, troco: "" });
      enviarWhatsApp(dados);
      if (contaAtual) {
        perfilCache = { nome: dados.nome, fone: dados.fone, rua: dados.rua, num: dados.num, bairro: dados.bairro, ref: dados.ref };
        N.salvarPerfil(perfilCache).catch(() => {});
      }
    };
  }

  function montarMensagem(d) {
    const total = subtotal() + (L.taxaEntrega || 0);
    const linhas = [];
    linhas.push(`*NOVO PEDIDO #${d.codigo} - ${L.nome}*`);
    linhas.push("");
    linhas.push(`*Cliente:* ${d.nome}`);
    linhas.push(`*WhatsApp:* ${d.fone}`);
    if (d.tipo === "entrega") {
      linhas.push(`*Entrega:* ${d.rua}, ${d.num} - ${d.bairro}${d.ref ? ` (${d.ref})` : ""}`);
    } else {
      linhas.push(`*Retirada no local*`);
    }
    linhas.push("");
    linhas.push("*ITENS*");
    sacola.forEach((i) => {
      linhas.push(`${i.qtd}x ${i.nome} - ${brl(i.unit * i.qtd)}`);
      i.escolhas.forEach((e) => {
        linhas.push(`   - ${e.grupo}: ${e.itens.map((x) => x.nome + (x.extra ? ` (+${brl(x.extra)})` : "")).join(", ")}`);
      });
      if (i.obs) linhas.push(`   _Obs.: ${i.obs}_`);
    });
    linhas.push("");
    linhas.push(`Subtotal: ${brl(subtotal())}`);
    linhas.push(`Entrega: ${L.taxaEntrega == null ? "a combinar" : brl(L.taxaEntrega)}`);
    linhas.push(`*Total: ${brl(total)}*${L.taxaEntrega == null && d.tipo === "entrega" ? " + entrega" : ""}`);
    linhas.push("");
    let pag = `*Pagamento:* ${d.pagamento}`;
    if (d.pagamento === "Dinheiro" && d.troco) pag += ` (troco para R$ ${d.troco})`;
    if (d.pagamento === "Pix") pag += " - vou enviar o comprovante aqui";
    linhas.push(pag);
    return linhas.join("\n");
  }

  function enviarWhatsApp(d) {
    d.codigo = CM.codigoPedido();
    const msg = montarMensagem(d);
    const url = `https://wa.me/${L.whatsapp}?text=${encodeURIComponent(msg)}`;
    const total = subtotal() + (L.taxaEntrega || 0);
    // Sem "noopener" no window.open: com ele o navegador sempre devolve null e a página
    // atual também ia para o WhatsApp, sumindo com a tela do Pix.
    const janela = window.open(url, "_blank");
    if (janela) janela.opener = null;
    else location.href = url;

    if (N.ligada) {
      const doc = {
        codigo: d.codigo,
        dia: CM.hojeISO(),
        cliente: { nome: d.nome.slice(0, 80), fone: d.fone.slice(0, 30) },
        tipo: d.tipo,
        pagamento: d.pagamento,
        troco: d.pagamento === "Dinheiro" ? (d.troco || "").slice(0, 20) : "",
        itens: sacola.map((i) => ({ nome: i.nome, qtd: i.qtd, unit: i.unit, escolhas: i.escolhas, obs: i.obs || "" })),
        subtotal: subtotal(),
        taxaEntrega: L.taxaEntrega == null ? null : L.taxaEntrega,
        total
      };
      if (d.tipo === "entrega") doc.endereco = { rua: d.rua.slice(0, 120), num: d.num.slice(0, 20), bairro: d.bairro.slice(0, 80), ref: d.ref.slice(0, 140) };
      N.criarPedido(doc).catch((e) => console.warn("Pedido não foi salvo na nuvem:", e));
    }

    const usarPix = d.pagamento === "Pix" && L.pix.chave;
    const codigo = usarPix
      ? Pix.payload({ chave: L.pix.chave, nome: L.pix.nomeRecebedor, cidade: L.pix.cidade, valor: L.taxaEntrega == null && d.tipo === "entrega" ? null : total, txid: "RSPIZZARIA" + Date.now().toString().slice(-8) })
      : "";

    sacola = [];
    salvarSacola();
    renderSacola();

    abrirModal("Pedido enviado!", `
      <div class="pix">
        <p>Pedido <b>#${esc(d.codigo)}</b>. Ele abriu no WhatsApp: <b>confirme o envio da mensagem</b> por lá para o pedido chegar até nós.</p>
        ${contaAtual ? `<p class="nota">Você acompanha o andamento em <b>Minha conta › Meus pedidos</b>.</p>` : ""}
        ${usarPix ? `
          <h3>Pague com Pix</h3>
          <div id="qr"></div>
          <code id="pixCodigo">${esc(codigo)}</code>
          <button class="btn claro" type="button" id="copiarPix">Copiar código Pix</button>
          <p class="nota">Depois de pagar, envie o comprovante no WhatsApp.</p>` :
          d.pagamento === "Pix" ? `<p class="nota">Vamos te mandar a chave Pix pelo WhatsApp. Depois é só enviar o comprovante por lá.</p>` : ""}
        <p class="nota" style="margin-top:14px"><a href="${esc(url)}" target="_blank" rel="noopener">O WhatsApp não abriu? Toque aqui.</a></p>
      </div>`,
      `<button class="btn" type="button" data-fechar-ok>Fazer outro pedido</button>`);

    $("[data-fechar-ok]").onclick = fecharModal;
    if (usarPix) {
      Pix.desenharQR($("#qr"), codigo);
      $("#copiarPix").onclick = async () => {
        try { await navigator.clipboard.writeText(codigo); toast("Código Pix copiado"); }
        catch { const r = document.createRange(); r.selectNode($("#pixCodigo")); getSelection().removeAllRanges(); getSelection().addRange(r); toast("Selecione e copie o código"); }
      };
    }
  }

  /* ---------------- info ---------------- */
  function abrirInfo() {
    const { dia } = agora();
    const ordem = [1, 2, 3, 4, 5, 6, 0];
    abrirModal(L.nome, `
      <div class="info">
        ${L.sobre.map((s) => `<p>${esc(s)}</p>`).join("")}
        ${L.pausa && L.pausa.ativo ? `<div class="aviso"><b>Fechado agora.</b> ${esc(L.pausa.motivo || "")}</div>` : ""}
        <h4>Horário de pedidos</h4>
        <table>${ordem.map((d) => `<tr class="${d === dia ? "hoje" : ""}"><td>${DIAS[d]}</td><td>${L.horarios[d] ? `${L.horarios[d][0]} às ${L.horarios[d][1]}` : "Fechado"}</td></tr>`).join("")}</table>
        <h4>Formas de pagamento</h4>
        <div class="pagtos">${L.pagamentos.map((p) => `<span>${esc(p)}</span>`).join("")}</div>
        ${L.pedidoMinimo ? `<p>Pedido mínimo: <b>${brl(L.pedidoMinimo)}</b></p>` : ""}
        <h4>Contato</h4>
        <p><a href="https://wa.me/${esc(L.whatsapp)}" target="_blank" rel="noopener">${esc(L.telefoneExibicao)}</a>${L.instagram ? ` · <a href="https://instagram.com/${esc(L.instagram)}" target="_blank" rel="noopener">@${esc(L.instagram)}</a>` : ""}<br>${esc(L.cidade)}</p>
      </div>`);
  }

  /* ---------------- conta do cliente ---------------- */
  let contaAtual = null;     // usuário do Firebase (ou null)
  let perfilCache = null;    // cadastro do cliente (nome, WhatsApp, endereço)

  function ligarConta() {
    if (!N.ligada) return;
    N.aoMudarConta(async (u) => {
      const trocou = (u && u.uid) !== (contaAtual && contaAtual.uid);
      contaAtual = u;
      $("#btnConta").textContent = u ? "Minha conta" : "Entrar";
      $("#btnConta").classList.toggle("logado", !!u);
      if (trocou) perfilCache = null;
      if (u) {
        try {
          const p = await N.lerPerfil();
          // não apaga um cadastro que acabou de ser salvo (ao criar a conta)
          if (p && contaAtual && contaAtual.uid === u.uid) perfilCache = p;
        } catch { /* */ }
      }
      if (!modal.hidden && $("#modalTitulo").dataset.conta) abrirConta();
    }).catch(() => {});
  }

  function abrirConta() {
    if (!N.ligada) return;
    if (pararPedidos) { pararPedidos(); pararPedidos = null; }
    if (!contaAtual) return telaEntrar("entrar");
    const nome = (perfilCache && perfilCache.nome) || contaAtual.displayName || "";
    const p = perfilCache || {};
    const e = p.endereco || {};
    abrirModal("Minha conta", `
      <div class="conta">
        <p class="ola">Olá${nome ? ", <b>" + esc(nome.split(" ")[0]) + "</b>" : ""}! <small>${esc(contaAtual.email || "")}</small></p>
        <h4>Meus pedidos</h4>
        <div id="meusPedidos" class="meus-pedidos"><p class="nota">Carregando…</p></div>
        <details class="meus-dados">
          <summary>Meus dados (preenchem o pedido sozinhos)</summary>
          <form class="form" id="formDados" novalidate>
            <div class="duas">
              <div class="campo"><label for="dNome">Nome</label><input id="dNome" value="${esc(p.nome || nome)}" autocomplete="name"></div>
              <div class="campo"><label for="dFone">WhatsApp</label><input id="dFone" type="tel" value="${esc(p.fone || "")}" autocomplete="tel"></div>
            </div>
            <div class="duas">
              <div class="campo"><label for="dRua">Rua</label><input id="dRua" value="${esc(e.rua || "")}"></div>
              <div class="campo"><label for="dNum">Número</label><input id="dNum" value="${esc(e.num || "")}"></div>
            </div>
            <div class="duas">
              <div class="campo"><label for="dBairro">Bairro</label><input id="dBairro" value="${esc(e.bairro || "")}"></div>
              <div class="campo"><label for="dRef">Complemento / referência</label><input id="dRef" value="${esc(e.ref || "")}"></div>
            </div>
            <button class="btn claro" type="submit">Salvar meus dados</button>
          </form>
        </details>
        <div class="conta-acoes">
          <button class="link" type="button" id="btnSair">Sair da conta</button>
          <button class="link perigo" type="button" id="btnExcluir">Excluir minha conta</button>
        </div>
      </div>`);
    $("#modalTitulo").dataset.conta = "1";

    $("#formDados").onsubmit = async (ev) => {
      ev.preventDefault();
      const d = { nome: $("#dNome").value.trim(), fone: $("#dFone").value.trim(), rua: $("#dRua").value.trim(), num: $("#dNum").value.trim(), bairro: $("#dBairro").value.trim(), ref: $("#dRef").value.trim() };
      try { await N.salvarPerfil(d); perfilCache = await N.lerPerfil(); toast("Dados salvos"); }
      catch (err) { toast(N.msgErro(err)); }
    };
    $("#btnSair").onclick = async () => { await N.sair(); fecharModal(); toast("Você saiu da conta"); };
    $("#btnExcluir").onclick = async () => {
      if (!confirm("Excluir sua conta e seus dados? Os pedidos já feitos continuam registrados no restaurante.")) return;
      try { await N.excluirConta(); fecharModal(); toast("Conta excluída"); }
      catch (err) { alert(N.msgErro(err)); }
    };

    N.ouvirMeusPedidos((lista) => {
      const el = $("#meusPedidos");
      if (!el) return;
      if (!lista.length) { el.innerHTML = `<p class="nota">Você ainda não fez pedidos com esta conta.</p>`; return; }
      el.innerHTML = lista.map((p) => {
        const quando = p.criadoEm && p.criadoEm.toDate ? p.criadoEm.toDate().toLocaleString("pt-BR", { timeZone: "America/Fortaleza", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "agora";
        return `<div class="meu-pedido">
          <div class="linha1"><b>#${esc(p.codigo)}</b><span class="st st-${esc(p.status)}">${esc(CM.STATUS_PEDIDO[p.status] || p.status)}</span></div>
          <div class="sub">${esc(quando)} · ${brl(Number(p.total) || 0)}${p.taxaEntrega == null && p.tipo === "entrega" ? " + entrega" : ""}</div>
          <div class="sub">${(p.itens || []).map((i) => `${Number(i.qtd) || 0}× ${esc(i.nome)}`).join(", ")}</div>
          <button class="link" type="button" data-repetir="${esc(p.id)}">Pedir de novo</button>
        </div>`;
      }).join("");
      $$("[data-repetir]", el).forEach((b) => b.onclick = () => {
        const p = lista.find((x) => x.id === b.dataset.repetir);
        (p.itens || []).forEach((i) => sacola.push({ uid: Date.now() + Math.random(), avulso: !(i.escolhas || []).length, nome: i.nome, unit: i.unit, qtd: i.qtd, escolhas: i.escolhas || [], obs: i.obs || "" }));
        salvarSacola(); renderSacola(); fecharModal(); toast("Itens colocados na sacola. Confira antes de enviar.");
      });
    }, () => { const el = $("#meusPedidos"); if (el) el.innerHTML = `<p class="nota">Não foi possível carregar seus pedidos agora.</p>`; })
      .then((f) => { pararPedidos = f; }).catch(() => {});
  }

  function telaEntrar(modo) {
    const criar = modo === "criar";
    abrirModal(criar ? "Criar conta" : "Entrar", `
      <form class="form" id="formEntrar" novalidate>
        <p class="nota" style="text-align:left;margin:0">A conta é opcional: serve para guardar seus pedidos e preencher seus dados sozinhos.${N.modo === "teste" ? " <b>Versão de teste:</b> a conta fica salva só neste aparelho." : ""}</p>
        <button class="btn claro btn-google" type="button" id="btnGoogle">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg>
          Continuar com Google
        </button>
        <div class="ou"><span>ou com e-mail</span></div>
        ${criar ? `<div class="campo"><label for="eNome">Seu nome</label><input id="eNome" autocomplete="name"></div>
        <div class="campo"><label for="eFone">WhatsApp</label><input id="eFone" type="tel" inputmode="tel" placeholder="(85) 9 9999-9999" autocomplete="tel"></div>` : ""}
        <div class="campo"><label for="eEmail">E-mail</label><input id="eEmail" type="email" autocomplete="email"></div>
        <div class="campo"><label for="eSenha">Senha${criar ? " (mínimo 6 caracteres)" : ""}</label><input id="eSenha" type="password" autocomplete="${criar ? "new-password" : "current-password"}"></div>
        <p class="erro-msg" id="erroEntrar" hidden></p>
        <button class="btn" type="submit" id="btnEntrarOk">${criar ? "Criar conta" : "Entrar"}</button>
        <div class="conta-acoes">
          ${criar ? `<button class="link" type="button" data-modo="entrar">Já tenho conta</button>`
                  : `<button class="link" type="button" data-modo="criar">Criar conta</button><button class="link" type="button" id="btnEsqueci">Esqueci a senha</button>`}
        </div>
      </form>`);
    $("#modalTitulo").dataset.conta = "1";
    // (a janela pode trocar para "Minha conta" no meio do caminho: por isso os "if")
    const erro = (m) => { const el = $("#erroEntrar"); if (el) { el.textContent = m; el.hidden = !m; } else if (m) toast(m); };
    const ocupado = (sim) => { if ($("#btnEntrarOk")) $("#btnEntrarOk").disabled = sim; if ($("#btnGoogle")) $("#btnGoogle").disabled = sim; };
    $$("[data-modo]").forEach((b) => b.onclick = () => telaEntrar(b.dataset.modo));
    $("#btnGoogle").onclick = async () => {
      ocupado(true); erro("");
      try { const u = await N.entrarGoogle(); if (u) { toast("Você entrou na sua conta"); } }
      catch (e) { erro(N.msgErro(e)); }
      finally { ocupado(false); }
    };
    if ($("#btnEsqueci")) $("#btnEsqueci").onclick = async () => {
      const email = $("#eEmail").value.trim();
      if (!email) return erro("Digite seu e-mail acima e toque de novo em \"Esqueci a senha\".");
      try { await N.recuperarSenha(email); erro(""); toast("Enviamos um e-mail para criar uma senha nova"); }
      catch (e) { erro(N.msgErro(e)); }
    };
    $("#formEntrar").onsubmit = async (ev) => {
      ev.preventDefault();
      const email = $("#eEmail").value.trim(), senha = $("#eSenha").value;
      const nome = criar ? $("#eNome").value.trim() : "", fone = criar ? $("#eFone").value.trim() : "";
      erro("");
      if (criar && !nome) return erro("Digite seu nome.");
      ocupado(true);
      try {
        if (criar) {
          await N.criarConta(email, senha, nome);
          await N.salvarPerfil({ nome, fone });
          perfilCache = await N.lerPerfil();
          if (!modal.hidden && $("#modalTitulo").dataset.conta) abrirConta();
          toast("Conta criada!");
        } else {
          await N.entrarEmail(email, senha);
          toast("Você entrou na sua conta");
        }
      } catch (e) { erro(N.msgErro(e)); }
      finally { ocupado(false); }
    };
  }

  /* ---------------- início ---------------- */
  function iniciar(modelo) {
    usarModelo(modelo);
    montarCabecalho();
    renderLista();
    montarChips();
    renderSacola();
  }

  $("#busca").addEventListener("input", () => { renderLista(); });

  (async () => {
    let modelo = null;
    if (N.ligada) modelo = await N.lerCardapio();
    iniciar(modelo || window.CARDAPIO_PADRAO);
    document.body.classList.remove("carregando");

    // abre direto um produto pelo link: /rspizzaria/#combo-3-pizzas
    const alvo = location.hash.slice(1);
    if (alvo && acharProduto(alvo)) abrirProduto(alvo);
    else if (alvo === "info") abrirInfo();
    else if (alvo === "conta" && N.ligada) abrirConta();

    // quem já entrou antes: carrega a conta em segundo plano
    if (N.ligada && (N.lembraLogado() || alvo === "conta")) ligarConta();
    else if (N.ligada) $("#btnConta").addEventListener("click", ligarConta, { once: true });
  })();
})();
