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
- PIX "copia e cola" + QR Code automático (quando a chave for configurada)
- Link direto para um produto: `.../comidaria/#marmita-2`

## Atualizar o cardápio do dia

Tudo fica em **`js/cardapio.js`**:

```js
{ nome: "Frango à Parmegiana", esgotado: true },   // acabou
{ nome: "Maminha Grelhada", extra: 10 },            // adicional de R$ 10
```

Também é lá que ficam horários, WhatsApp, formas de pagamento, taxa de entrega e chave PIX (`LOJA.pix.chave`).

## Testar fora do horário

Fora do horário o botão de enviar fica bloqueado. Para testar, abra com `?teste=1` no endereço:
`.../comidaria/?teste=1`

## Estrutura

```
index.html        página
css/style.css     visual (cores vinho e ocre da marca)
js/cardapio.js    DADOS: loja, horários, produtos, opções
js/app.js         lógica: montagem, sacola, checkout, WhatsApp
js/pix.js         gerador do PIX copia e cola (BR Code) + QR
```

## Publicar

Ative o GitHub Pages em *Settings → Pages → Deploy from a branch → main / (root)*.
Todos os caminhos são relativos, então o site funciona em qualquer subpasta (ex.: `eddfin.com.br/comidaria`).

> As imagens (logo, capa e foto da marmita) ainda vêm do servidor do Cardápio Web.
> Quando possível, salve-as em `img/` e troque os links em `js/cardapio.js`.
