# Cardápio digital — Self-service Comidaria

Cardápio online onde o cliente monta a marmita, vê o preço na hora e envia o pedido pronto pelo WhatsApp.
Site estático (HTML + CSS + JavaScript puro), sem build e sem servidor: é só subir os arquivos.

## O que tem

- Marmita com 1 ou 2 misturas, com grupos de escolha e regras (mínimo/máximo, obrigatório)
  - Guarnições (1 a 4) — "SEM GUARNIÇÕES" desmarca as outras
  - Misturas com adicional (+R$ 2, +R$ 10)
  - Saladas (até 2), talher, sobremesas e bebidas
- Itens **EM FALTA** aparecem bloqueados
- Sobremesas e bebidas também vendidas avulsas
- Busca (procurar "cupim" mostra as marmitas que têm cupim hoje)
- Sacola salva no navegador do cliente
- Status aberto/fechado pelo horário de Fortaleza (seg–sáb, 9h às 13h30)
- Checkout: nome, WhatsApp, entrega/retirada, endereço, forma de pagamento, troco
- Pedido enviado formatado para o WhatsApp da loja
- PIX "copia e cola" + QR Code automático (chave do CNPJ)
- Pedido mínimo, feriados/recessos e foto em cada opção
- Link direto para um produto: `.../comidaria/#marmita-2`

## Painel do administrador e contas

- Painel: `admin.html` (login `edduardodemolay@gmail.com`, com Google ou senha). Marca o que está em falta, muda preços, horários, feriados,
  "fechar agora", e mostra os pedidos do dia na hora, com som.
- Clientes podem criar conta (opcional) e acompanhar os pedidos em **Minha conta**.
- Ligado ao Firebase do EddFinança (projeto `eddfinanca`); login com a conta edduardodemolay@gmail.com. Falta colar as regras no console: `COMO-ATIVAR-PAINEL.md`.

## Atualizar o cardápio do dia

Com o Firebase ligado, pelo **painel**. Sem ele, tudo fica em **`js/cardapio.js`** (que também é a reserva):

```js
{ nome: "Frango à Parmegiana", esgotado: true },   // acabou
{ nome: "Maminha Grelhada", extra: 10 },            // adicional de R$ 10
```

Também é lá que ficam horários, WhatsApp, formas de pagamento, pedido mínimo (`pedidoMinimo`, hoje R$ 16), taxa de entrega e chave PIX (`loja.pix.chave`, hoje o CNPJ, a mesma do Cardápio Web).

### Feriados e recessos

Em `loja.datasEspeciais` (ou pelo painel, aba Funcionamento) (formato `AAAA-MM-DD`):

```js
datasEspeciais: {
  "2026-12-24": { horario: null, motivo: "Recesso de final de ano" },   // fechado
  "2026-12-31": { horario: ["09:00", "12:00"] }                          // horário diferente
},
```

### Fotos dos itens

Cada opção pode ter `foto: "img/itens/nome-do-item.jpg"`. Para um item novo, salve a foto (quadrada) em `img/itens/` e coloque o caminho na linha dele.

## Testar fora do horário

Fora do horário o botão de enviar fica bloqueado. Para testar, abra com `?teste=1` no endereço:
`.../comidaria/?teste=1`

## Estrutura

```
index.html        página
css/style.css     visual (cores vinho e ocre da marca)
js/cardapio.js    DADOS: cardápio padrão (loja, horários, listas de opções, marmitas)
js/modelo.js      lógica comum ao site e ao painel (montar cardápio, horários, status)
js/nuvem.js       Firebase (login, pedidos, cardápio na nuvem) e o modo de teste
js/firebase-config.js  configuração do Firebase (null = modo de teste)
js/app.js         site: montagem, sacola, checkout, WhatsApp, conta do cliente
admin.html        painel do administrador (js/admin.js, css/admin.css)
firestore.rules   regras de segurança do Firebase (projeto só do restaurante)
firestore-eddfinanca.rules  regras completas do projeto eddfinanca (EddFinança + cardápio), para colar no console
testes/           testes das regras
js/pix.js         gerador do PIX copia e cola (BR Code) + QR
img/              logo, capa e foto da marmita
img/itens/        fotos de cada opção (guarnições, misturas, saladas, sobremesas)
js/vendor/        biblioteca do QR Code (qrcodejs, MIT)
```

## Publicar

Ative o GitHub Pages em *Settings → Pages → Deploy from a branch → main / (root)*.
Todos os caminhos são relativos, então o site funciona em qualquer subpasta (ex.: `eddfin.com.br/comidaria`).

## Imagens

Logo, capa, foto da marmita e as fotos de cada item ficam em `img/` (não dependem mais do Cardápio Web).
Para trocar, substitua o arquivo mantendo o mesmo nome.

## Avisos

No começo de `js/cardapio.js`:

- `AVISO_CARNE`: o "Aviso importante" (reajuste da carne), que aparece na quentinha e dentro das marmitas
- `INFO_PEDIDO`: horários de pedido/preparo, entregas por rotas e comprovante do Pix

Para tirar um aviso, deixe o texto vazio: `""`.
