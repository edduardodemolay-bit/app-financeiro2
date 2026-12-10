(function () {
  "use strict";

  const L = window.LOJA;
  const C = window.CARDAPIO;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MODO_TESTE = new URLSearchParams(location.search).has("teste");

  /* ---------------- armazenamento ---------------- */
  const store = {
    get(k, padrao) { try { const v = localStorage.getItem("comidaria:" + k); return v ? JSON.parse(v) : padrao; } catch { return padrao; } },
    set(k, v) { try { localStorage.setItem("comidaria:" + k, JSON.stringify(v)); } catch { /* sem storage */ } }
  };

  let sacola = store.get("sacola", []);
  const salvarSacola = () => store.set("sacola", sacola);

  /* ---------------- horário (fuso de Fortaleza) ---------------- */
  const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  const minutos = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

  function agora() {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", { timeZone: "America/Fortaleza", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
        .formatToParts(new Date()).map((x) => [x.type, x.value])
    );
    const dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
    return { dia, min: Number(p.hour) * 60 + Number(p.minute) };
  }

  // Horário de um dia (i = 0 hoje, 1 amanhã...), já considerando LOJA.datasEspeciais
  function diaInfo(i) {
    const d = new Date(Date.now() + i * 864e5);
    const iso = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza" }).format(d);
    const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
      .indexOf(new Intl.DateTimeFormat("en-US", { timeZone: "America/Fortaleza", weekday: "short" }).format(d));
    const esp = (L.datasEspeciais || {})[iso];
    return { dia: wd, h: esp ? esp.horario : L.horarios[wd], motivo: esp ? esp.motivo : "" };
  }

  function status() {
    const { min } = agora();
    const hoje = diaInfo(0);
    const h = hoje.h;
    if (h && min >= minutos(h[0]) && min < minutos(h[1])) {
      return { aberto: true, texto: `Aberto agora · recebendo pedidos até ${h[1].replace(":", "h")}` };
    }
    const fechado = hoje.motivo && !h ? `Fechado hoje (${hoje.motivo})` : "Fechado";
    for (let i = 0; i < 31; i++) {
      const { dia: d, h: hd } = diaInfo(i);
      if (!hd) continue;
      if (i === 0 && min >= minutos(hd[0])) continue;
      const quando = i === 0 ? "hoje" : i === 1 ? "amanhã" : i < 7 ? DIAS[d].toLowerCase() : "em breve";
      return { aberto: false, texto: `${fechado} · abrimos ${quando} às ${hd[0].replace(":", "h")}` };
    }
    return { aberto: false, texto: fechado };
  }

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
      `${esc(L.nome)} · ${new Date().getFullYear()}<br>CNPJ ${esc(L.cnpj)} · ${esc(L.telefoneExibicao)} · ` +
      `<a href="https://instagram.com/${esc(L.instagram)}" target="_blank" rel="noopener">@${esc(L.instagram)}</a>`;
    $("#btnInfo").onclick = abrirInfo;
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
        const itens = cat.avulsos.filter((it) => !q || norm(it.nome).includes(q));
        if (!itens.length) return;
        html += `<section class="categoria" id="cat-${cat.id}">
          <h2>${esc(cat.nome)}</h2>
          <div class="avulsos">
            ${itens.map((it) => `
              <div class="avulso${it.esgotado ? " esgotado" : ""}">
                ${it.foto ? `<img class="mini" src="${esc(it.foto)}" alt="" loading="lazy" onerror="this.remove()">` : ""}
                <div class="avulso-txt">
                  <div class="nome">${esc(it.nome)}</div>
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
    $("#modalCorpo").innerHTML = corpo;
    $("#modalRodape").innerHTML = rodape;
    $("#modalRodape").hidden = !rodape;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    $("#modalCorpo").scrollTop = 0;
  }
  function fecharModal() {
    modal.hidden = true;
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
      toast("Marmita adicionada à sacola");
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
    const cli = store.get("cliente", {});
    const opPag = L.pagamentos.map((p) => `<option ${cli.pagamento === p ? "selected" : ""}>${esc(p)}</option>`).join("");

    const corpo = `
      <form class="form" id="formPedido" novalidate>
        ${!(st.aberto || MODO_TESTE) ? `<div class="aviso"><b>${esc(st.texto)}.</b> Recebemos pedidos de segunda a sábado, das 9h às 13h30. Sua sacola fica salva até lá.</div>` : ""}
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
          <div><span>Entrega</span><span>${L.taxaEntrega == null ? "a combinar (por rota)" : brl(L.taxaEntrega)}</span></div>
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
    };
  }

  function montarMensagem(d) {
    const total = subtotal() + (L.taxaEntrega || 0);
    const linhas = [];
    linhas.push(`*NOVO PEDIDO - ${L.nome}*`);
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
    const msg = montarMensagem(d);
    const url = `https://wa.me/${L.whatsapp}?text=${encodeURIComponent(msg)}`;
    const total = subtotal() + (L.taxaEntrega || 0);
    // Sem "noopener" no window.open: com ele o navegador sempre devolve null e a página
    // atual também ia para o WhatsApp, sumindo com a tela do Pix.
    const janela = window.open(url, "_blank");
    if (janela) janela.opener = null;
    else location.href = url;

    const usarPix = d.pagamento === "Pix" && L.pix.chave;
    const codigo = usarPix
      ? Pix.payload({ chave: L.pix.chave, nome: L.pix.nomeRecebedor, cidade: L.pix.cidade, valor: L.taxaEntrega == null && d.tipo === "entrega" ? null : total, txid: "COMIDARIA" + Date.now().toString().slice(-8) })
      : "";

    sacola = [];
    salvarSacola();
    renderSacola();

    abrirModal("Pedido enviado!", `
      <div class="pix">
        <p>Seu pedido abriu no WhatsApp. <b>Confirme o envio da mensagem</b> por lá para o pedido chegar até nós.</p>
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
        <h4>Horário de pedidos</h4>
        <table>${ordem.map((d) => `<tr class="${d === dia ? "hoje" : ""}"><td>${DIAS[d]}</td><td>${L.horarios[d] ? `${L.horarios[d][0]} às ${L.horarios[d][1]}` : "Fechado"}</td></tr>`).join("")}</table>
        <h4>Formas de pagamento</h4>
        <div class="pagtos">${L.pagamentos.map((p) => `<span>${esc(p)}</span>`).join("")}</div>
        ${L.pedidoMinimo ? `<p>Pedido mínimo: <b>${brl(L.pedidoMinimo)}</b></p>` : ""}
        <h4>Contato</h4>
        <p><a href="https://wa.me/${esc(L.whatsapp)}" target="_blank" rel="noopener">${esc(L.telefoneExibicao)}</a> · <a href="https://instagram.com/${esc(L.instagram)}" target="_blank" rel="noopener">@${esc(L.instagram)}</a><br>${esc(L.cidade)}</p>
      </div>`);
  }

  /* ---------------- início ---------------- */
  montarCabecalho();
  renderLista();
  montarChips();
  renderSacola();
  $("#busca").addEventListener("input", () => { renderLista(); });

  // abre direto um produto pelo link: /comidaria/#marmita-2
  const alvo = location.hash.slice(1);
  if (alvo && acharProduto(alvo)) abrirProduto(alvo);
  else if (alvo === "info") abrirInfo();
})();
