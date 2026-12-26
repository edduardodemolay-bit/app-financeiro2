# R&S Pizzaria — cardápio digital

Publicado em **eddfin.com.br/rspizzaria** (painel: **eddfin.com.br/rspizzaria/admin.html**).
Feito a partir do cardápio da Comidaria (mesma estrutura, pasta separada).

- `js/cardapio.js` — cardápio padrão (reserva): promoções, pizzas tradicionais (R$ 25) e especiais (R$ 35),
  hambúrgueres (pão bola/árabe + acréscimos), pastéis (pequeno/grande), sucos e vitaminas (copo/jarra), batata-frita.
- Combos usam `semExtra: true` no grupo: escolhe o sabor sem cobrar o preço da pizza (o combo tem preço fechado).
- WhatsApp (85) 99141-3387 · Av. F, 25A, Jereissati 3, Pacatuba · 18h às 23h, todos os dias.
- Pix: sem chave cadastrada (a chave é enviada pelo WhatsApp). Para gerar QR Code, preencha `loja.pix` no painel (Funcionamento).

## Firebase
Projeto **eddfinanca**, coleções `rspizzariaConfig`, `rspizzariaPedidos`, `rspizzariaClientes`, `rspizzariaAdmins`.
Regras: `firestore-eddfinanca.rules` (o mesmo arquivo da Comidaria, que já inclui os dois cardápios e o EddFinança).
Administradores: eddcortinas@gmail.com e edduardodemolay@gmail.com (login com Google), admins do EddFinança
e quem estiver em `rspizzariaAdmins`.
Modo de teste (sem Firebase): `window.COMIDARIA_FIREBASE = null;` em `js/firebase-config.js`.
