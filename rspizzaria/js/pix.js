/* Gera o "PIX copia e cola" (BR Code estático, padrão EMV do Banco Central). */
window.Pix = (function () {
  function campo(id, valor) {
    const v = String(valor);
    return id + String(v.length).padStart(2, "0") + v;
  }

  function semAcento(s, max) {
    return String(s || "")
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^A-Za-z0-9 ]/g, "")
      .toUpperCase().slice(0, max);
  }

  function crc16(str) {
    let crc = 0xffff;
    for (let i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) {
        crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
        crc &= 0xffff;
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, "0");
  }

  function payload({ chave, nome, cidade, valor, txid }) {
    const conta = campo("00", "br.gov.bcb.pix") + campo("01", chave);
    let p =
      campo("00", "01") +
      campo("26", conta) +
      campo("52", "0000") +
      campo("53", "986") +
      (valor ? campo("54", Number(valor).toFixed(2)) : "") +
      campo("58", "BR") +
      campo("59", semAcento(nome, 25) || "RECEBEDOR") +
      campo("60", semAcento(cidade, 15) || "CIDADE") +
      campo("62", campo("05", (semAcento(txid, 25).replace(/ /g, "") || "***")));
    p += "6304";
    return p + crc16(p);
  }

  // Carrega a biblioteca de QR Code só quando precisar
  let carregando = null;
  function carregarQR() {
    if (window.QRCode) return Promise.resolve();
    if (!carregando) {
      carregando = new Promise((ok, falha) => {
        const s = document.createElement("script");
        s.src = "js/vendor/qrcode.min.js";   // qrcodejs 1.0.0 (MIT), salvo no próprio site
        s.onload = ok; s.onerror = falha;
        document.head.appendChild(s);
      });
    }
    return carregando;
  }

  async function desenharQR(elemento, texto) {
    try {
      await carregarQR();
      new window.QRCode(elemento, { text: texto, width: 200, height: 200, correctLevel: window.QRCode.CorrectLevel.M });
    } catch (e) {
      elemento.textContent = "";
    }
  }

  return { payload, desenharQR };
})();
