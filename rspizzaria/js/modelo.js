/* =====================================================================
   Lógica comum ao site (index.html) e ao painel (admin.html):
   - montar(): transforma o cardápio salvo (listas reutilizáveis) no
     formato que a página usa
   - horários, status aberto/fechado, feriados e pausa
   ===================================================================== */
(function () {
  "use strict";

  const FUSO = "America/Fortaleza";
  const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  const SEMANA_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const minutos = (hhmm) => { const [h, m] = String(hhmm).split(":").map(Number); return h * 60 + m; };
  const copia = (o) => JSON.parse(JSON.stringify(o));

  /* ---------- montar o cardápio ---------- */
  function montar(modelo) {
    const m = copia(modelo);
    const L = m.loja;
    L.horarios = L.horarios || {};
    L.datasEspeciais = L.datasEspeciais || {};
    L.pausa = L.pausa || { ativo: false, motivo: "" };
    L.pix = L.pix || { chave: "" };
    L.sobre = L.sobre || [];
    L.pagamentos = L.pagamentos || [];
    const avisos = m.avisos || {};
    const lista = (id) => (m.listas[id] && m.listas[id].itens) || [];

    let primeira = true;   // avisos só na primeira categoria de produtos
    const CARDAPIO = (m.categorias || []).map((cat) => {
      if (cat.produtos) {
        const av = primeira ? avisos : {}; primeira = false;
        return {
          id: cat.id,
          nome: cat.nome,
          desc: cat.desc || "",
          aviso: av.importante || "",
          info: av.info || "",
          produtos: cat.produtos.filter((p) => !p.oculto).map((p) => ({
            id: p.id,
            nome: p.nome,
            desc: p.desc || "",
            preco: Number(p.preco) || 0,
            foto: p.foto || "",
            aviso: avisos.importante || "",
            grupos: p.grupos.map((g) => ({ id: g.lista, nome: g.nome, min: Number(g.min) || 0, max: Number(g.max) || 1, itens: lista(g.lista).filter((it) => !it.oculto).map((it) => (g.semExtra ? { ...it, extra: 0 } : it)) }))
          }))
        };
      }
      return { id: cat.id, nome: cat.nome, avulsos: lista(cat.lista).filter((it) => !it.oculto) };
    }).filter((c) => (c.produtos ? c.produtos.length : c.avulsos.length));

    return { LOJA: L, CARDAPIO };
  }

  /* ---------- datas e horários (sempre no fuso de Fortaleza) ---------- */
  function dataISO(d) { return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(d); }
  function hojeISO(offsetDias = 0) { return dataISO(new Date(Date.now() + offsetDias * 864e5)); }

  function agora() {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", { timeZone: FUSO, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
        .formatToParts(new Date()).map((x) => [x.type, x.value])
    );
    return { dia: SEMANA_EN.indexOf(p.weekday), min: Number(p.hour) * 60 + Number(p.minute) };
  }

  // Horário de um dia (i = 0 hoje, 1 amanhã...), considerando as datas especiais
  function diaInfo(L, i) {
    const d = new Date(Date.now() + i * 864e5);
    const iso = dataISO(d);
    const wd = SEMANA_EN.indexOf(new Intl.DateTimeFormat("en-US", { timeZone: FUSO, weekday: "short" }).format(d));
    const esp = (L.datasEspeciais || {})[iso];
    return { dia: wd, iso, h: esp ? esp.horario : L.horarios[wd], motivo: esp ? (esp.motivo || "") : "" };
  }

  function status(L) {
    const { min } = agora();
    const hoje = diaInfo(L, 0);
    if (L.pausa && L.pausa.ativo) {
      return { aberto: false, pausa: true, texto: "Fechado agora" + (L.pausa.motivo ? ` (${L.pausa.motivo})` : "") };
    }
    const h = hoje.h;
    if (h && min >= minutos(h[0]) && min < minutos(h[1])) {
      return { aberto: true, texto: `Aberto agora · recebendo pedidos até ${h[1].replace(":", "h")}` };
    }
    const fechado = hoje.motivo && !h ? `Fechado hoje (${hoje.motivo})` : "Fechado";
    for (let i = 0; i < 31; i++) {
      const { dia: d, h: hd } = diaInfo(L, i);
      if (!hd) continue;
      if (i === 0 && min >= minutos(hd[0])) continue;
      const quando = i === 0 ? "hoje" : i === 1 ? "amanhã" : i < 7 ? DIAS[d].toLowerCase() : "em breve";
      return { aberto: false, texto: `${fechado} · abrimos ${quando} às ${hd[0].replace(":", "h")}` };
    }
    return { aberto: false, texto: fechado };
  }

  // Código curto do pedido (sem letras que confundem: 0/O, 1/I)
  function codigoPedido() {
    const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "";
    const r = new Uint32Array(6);
    (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(r) : r.forEach((_, i) => r[i] = Math.random() * 1e9);
    r.forEach((n) => s += A[n % A.length]);
    return s;
  }

  const STATUS_PEDIDO = {
    novo: "Recebido",
    preparo: "Em preparo",
    saiu: "Saiu para entrega",
    pronto: "Pronto para retirar",
    entregue: "Entregue",
    cancelado: "Cancelado"
  };

  window.Comidaria = { montar, status, diaInfo, agora, hojeISO, dataISO, minutos, DIAS, codigoPedido, STATUS_PEDIDO, copia };
})();
