# Notas do projeto EddFinança (leia antes de mexer)

Este arquivo existe para que qualquer computador ou sessão do Claude saiba em que pé o app está.
**Sempre atualize este arquivo quando publicar algo.** Última atualização: 04/12/2026.

## O que é
- App de finanças pessoais em **um único arquivo** `index.html` (React 18 + Babel no navegador, Tailwind e Lucide por CDN).
- Funciona como app instalável (PWA): `sw.js` guarda o cache. **A cada publicação, aumente a versão em `sw.js`** (`edd-financas-vNN`), senão os celulares continuam com a versão antiga.
- Site no ar: **https://eddfin.com.br** (GitHub Pages, arquivo `CNAME`). O domínio está no Registro.br, com DNS no modo avançado.
- Os dados ficam no aparelho (`localStorage`, chaves `@finapp_*`). Quem faz login também tem os dados no Firebase (projeto `eddfinanca`).

## Login e nuvem (Firebase)
- O login é por Google ou por e-mail e senha. Cada conta tem o seu espaço individual em `usuarios/{uid}`.
- O cadastro e os acessos de cada pessoa ficam em `acessos/{uid}`. O administrador vê esses registros e pode bloquear pessoas. Os administradores ficam em `admins/{uid}` e só se criam pelo console.
- Gestões compartilhadas usam `espacos/{id}` com convites por código (`convites/`).
- **Regras de segurança:** o arquivo `firestore.rules` precisa ser colado no console do Firebase (Firestore > Regras > Publicar). O que está no console já é igual ao do GitHub, conferido em 03/10/2026.
- Os domínios autorizados no Firebase Auth já incluem `eddfin.com.br` e `www.eddfin.com.br`.

## Como publicar
> Atenção: no Edge, o GitHub costuma estar logado na conta **eddcortinas**, que **não** tem permissão. Em 07/10 publiquei pelo painel do navegador do app Claude (logado como edduardodemolay-bit), usando o editor web do GitHub (`/edit/main/<arquivo>`). Apliquei só as linhas que mudaram e conferi o SHA-256 antes do commit.
1. Antes de editar, **baixe a versão mais nova do GitHub** e veja o último commit, porque outra sessão pode ter publicado algo.
2. Teste.
3. Envie os arquivos pelo GitHub com "Add file > Upload files" na branch `main`.
4. Confira se o https://eddfin.com.br já mostra a mudança (leva de 1 a 2 minutos).

## Regras combinadas com o dono (Eduardo)
- Nunca digitar as senhas dele nem fazer login por ele. Ele mesmo faz o login.
- Nunca criar contas, colocar CPF ou documentos, nem fazer pagamentos por ele. Sempre confirmar antes de comprar ou de fazer algo que não dá para desfazer.
- Ele não é programador: explique em português simples.

## Histórico recente
- **28/12:** correções da revisão de segurança (OWASP Top 10).
  - **Gestão compartilhada:** ao tirar alguém, o app troca o código de convite junto (`tirarDaGestao`). Nas regras, só entra quem usa o código atual, criado pelo dono, e um convite não pode mais ser apontado para outra gestão.
  - **Cardápios (Comidaria e R&S Pizzaria):** o painel não mostra mais nada do pedido sem filtrar, e as regras só aceitam item com a quantidade em número.
  - **Ordem para publicar:** primeiro o site; depois colar `rspizzaria/firestore-eddfinanca.rules` (vale para o EddFinança e os dois cardápios) no console do Firebase.
  - Teste: `testes/regras-seguranca.cjs` (emulador do Firestore, precisa de Java).
- **30/11:** pedido do Eduardo: **recibos do gerador de orçamento da EDD Cortinas** (eddcortinas.com.br/orcamento.html, repositório `eddcortinas/eddcortinas.github.io`) entram no app. Ele escolheu o jeito sem servidor: um botão no gerador.
  - No gerador, aba Financeiro do painel (só o administrador), o botão **Enviar ao EddFinança** abre este app em outra aba com um pacote no endereço: `#gerador-edd=` + base64url de um JSON `{ app: "gerador-edd", v: 1, em, de, docs: [{ id, n, tp, c, tel, v, s, dt, pv, r: [{ id, p, v, d, f }], falta }] }`. Vão os recibos dos últimos 90 dias (`de`) e o que falta receber de cada pedido. Nada passa por servidor.
  - O app tira o pacote do endereço (fica na aba em `sessionStorage`, chave `@finapp_pacoteEdd`, até importar) e mostra o cartão **Recibos do gerador da EDD** com o resumo. Com **Importar**, os lançamentos ficam iguais aos do gerador: cada recibo vira receita em Vendas; o que falta receber vira conta em **Quem me deve** (`aConfirmar: true`, `devedor`, `telefone`), na data da previsão de entrega (ou na data do pedido).
  - Cada lançamento guarda `eddId` (`<documento>:<recibo>` ou `<documento>:falta`). Enviar de novo atualiza em vez de duplicar; recibo tirado no gerador sai; conta quitada sai. Recibos do gerador com data antes de `de` ficam como estão. Funções: `lerPacoteEdd`, `lancamentosEdd`, `planoEdd`, `importarPacoteEdd`.
  - Contas do gerador não têm Recebi nem Recebi parte: têm **Quitar no gerador**, que abre `orcamento.html#doc=<id>` já no recibo do que falta. Apagar um lançamento do gerador avisa que ele volta no próximo envio. Na gestão compartilhada, quem é convidado não tira lançamentos (as regras não deixam).
  - Teste: `node testes/gerador-edd.cjs <index.html sem FIREBASE_CONFIG>` (mesmas bibliotecas dos outros testes).
- **01/12:** o Eduardo vai vender o site com sistema (gerador) para outras lojas, e cada cliente cria a própria conta no EddFinança (cadastro aberto, como antes). Para isso:
  - O pacote ganhou `nome` (nome da loja, do `EMPRESA.nome` do gerador) e `g` (endereço do gerador que mandou). O cartão diz **Recibos do gerador da <loja>**; a conta a receber guarda `eddGerador` e o **Quitar no gerador** volta para o gerador daquela loja (só https, conferido de novo na hora de mostrar o link: `linkGeradorEdd`). Sem `g`, usa o da EDD. Os textos não falam mais "EDD" (selo **Gerador**, autor `Gerador <loja>`).
  - Quem chega pelo botão sem estar com a conta aberta vê, na tela de login (entrar ou criar conta), o aviso **Recibos do gerador da <loja>: chegaram N recibos e M valores a receber** (`esperandoLoginEdd`). Depois de entrar, o cartão de importar aparece (o pacote fica na aba, mesmo com o login do Google por redirecionamento).
  - **Regras (`firestore.rules`):** conta bloqueada não apaga mais o próprio cadastro em `acessos`. Antes, apagando, ela voltava a entrar, porque o app cria um cadastro novo, já liberado. Quem não está bloqueado continua apagando (Excluir minha conta). Testado no emulador do Firestore. Precisa colar no console do Firebase (Firestore > Regras > Publicar).
- **01/12 (tarde):** pedidos do Eduardo: poder dizer que o cliente deu **entrada**, **taxa da máquina do cartão de crédito** e o EddFinança mostrar **que teve entrada e quanto ficou pendente**.
  - No gerador: o recibo ganhou **Parcelas no cartão** (aparece quando a forma é Cartão de crédito) com a taxa da máquina: 1x 3,09%, 2x 5,79%, 3x 6,09%, 4x 7,99%, 5x 8,09%, 6x 8,19%, 7x 9,49%, 8x 9,68%, 9x 10,37%, 10x 11,05% (`TAXAS_CARTAO` no `js/orcamento.js`). O recibo do cliente sai com o valor cheio; a taxa só desconta no Financeiro do gerador e aqui. Cada recibo guarda `parcelas` e `taxa` do dia. Também ganhou **Só guardar** (guarda o recebimento sem baixar o PDF) e, na lista **Falta receber** da aba Financeiro, **Registrar entrada** / **Registrar pagamento**, que abre o pedido já no recibo.
  - Pacote (continua `v: 1`, os campos novos são opcionais): recibo pode ter `x` (parcelas), `t` (taxa em %) e `l` (o que entrou no caixa, sem a taxa); pedido com saldo pode ter `rc` (quanto já recebeu) e `re` (quanto disso foi entrada). Pacote de gerador antigo (sem `rc`) soma os recibos que vieram.
  - Aqui: recibo no cartão entra com o valor **sem a taxa** (`amount` = `l`), e a descrição diz parcelas e taxa: `Pedido nº 1243 · Joana (entrada, Cartão de crédito 2x, taxa R$ 57,90 · falta R$ 2.000,00)`. A entrada de um pedido com saldo diz o que falta. A conta a receber diz a entrada: `Pedido nº 1243 · entrada de R$ 1.000,00 · falta R$ 2.000,00` (ou `já recebeu ...`, ou `sem entrada · falta receber`) e guarda `eddRecebido`.
  - Quem me deve: conta do gerador sem entrada ganha **Registrar entrada** (`orcamento.html#entrada=<id>`, abre o recibo de entrada com o cursor no valor), além do **Quitar no gerador** (`#doc=<id>`). O cartão de importar diz quanto foi de taxa do cartão no envio.
- **03/12:** pedido do Eduardo: **dar baixa aqui** nos pedidos do gerador (antes a baixa só existia no gerador, como recibo, e o EddFinança não registrava o dinheiro que entrou).
  - Quem me deve: as contas do gerador voltaram a ter **Recebi** e **Recebi parte** (saíram os links **Quitar no gerador** e **Registrar entrada**). Os dois abrem a janela **Recebi · Pedido nº X**: valor recebido, forma de pagamento e, no cartão de crédito, **Parcelas no cartão** com a taxa de cada uma. A janela faz a conta: `Taxa da máquina em 2x: R$ 57,90 (5,79%). Entra no saldo R$ 942,10. Fica faltando R$ 2.000,00 em Quem me deve.` Embaixo tem o link **Fazer o recibo no gerador** (PDF para o cliente).
  - A tabela de taxas vem do gerador: o pacote ganhou `tx` (taxas de 1x a 10x, de `TAXAS_CARTAO`), guardada na conta a receber em `eddTaxas`. Pacote de gerador antigo (sem `tx`) não mostra as parcelas e avisa para enviar de novo.
  - Baixa de **uma parte**: vira uma receita nova, já confirmada, com `eddBaixa` (id do pedido no gerador), `eddBruto` (valor cheio), `eddBaixaRc` (quanto o gerador dizia que já tinha recebido), `eddParte` (`entrada`, `parte`, `restante`, `total`), `eddForma`, `eddParcelas`, `eddTaxa`; o valor (`amount`) é o que entrou no caixa, sem a taxa. A conta em Quem me deve diminui. Baixa do **total** transforma a própria conta em receita confirmada e guarda a conta antiga em `eddPendente`, para o **desfazer** voltar como era.
  - Quando o gerador manda de novo, `conciliarBaixasEdd` compara: se o pedido já está quitado lá, as baixas daqui saem (os recibos do gerador tomam o lugar); se não, o que o gerador recebeu a mais desde a baixa (`eddBaixaRc`) apaga as baixas mais antigas primeiro, e o resto das baixas continua descontando do que falta. O cartão de importar diz `N baixa daqui trocada pelo recibo do gerador`. Nada é contado duas vezes.
  - Desfazer (selo **desfazer** ou apagar a baixa no extrato) devolve o valor para Quem me deve. Na gestão compartilhada, só o dono desfaz ou apaga baixas (as regras não deixam o convidado apagar).
  - O gerador continua mostrando o pedido em **Falta receber** até alguém fazer o recibo lá: sem servidor, o EddFinança não consegue mexer no gerador.
  - Teste: `node testes/gerador-edd.cjs <index.html sem FIREBASE_CONFIG>` (seção 9 é a baixa).
- **04/12:** pedido do Eduardo: **categorias de empresa** (para a conta da loja).
  - Botão **Usar categorias de empresa** no Planejamento, no quadro de saídas, ao lado de "Nova categoria de gasto". Só aparece para quem pode gerenciar (o dono). Pergunta antes e cria de uma vez as que faltam (`CATEGORIAS_EMPRESA`): saídas Fornecedores e materiais, Aluguel, Água, luz e internet, Salários e comissões, Instalação e fretes, Impostos, Tarifas do banco e da maquininha, Marketing, Retirada do dono; entradas Serviços e manutenção, Rendimentos.
  - Entram como categorias criadas, já com `confirmada: true` (não aparece "estas categorias continuam?"). Nome que já existe em qualquer grupo fica como está; a que tinha ficado só num mês (`ate`) volta a valer. O botão some quando não falta nenhuma. O histórico anota "Adicionou categorias de empresa". Os lançamentos que já existiam não mudam de categoria.
  - `PALAVRAS_EMPRESA` vem antes das outras palavras no extrato OFX (`categoriaOfx`) e no lançamento rápido, mas só vale para quem tem a categoria: Enel vai para Água, luz e internet, tarifa do banco para Tarifas, aluguel para Aluguel. Nas contas pessoais nada muda.
  - Lançamento rápido: frase com "paguei", "gastei" ou "comprei" é sempre saída ("paguei 640 de comissão" virava ganho).
  - Nome com mais de 30 letras que já existia (ex.: "Tarifas do banco e da maquininha") pode ter o valor ajustado sem trocar o nome.
  - Teste: `node testes/categorias-empresa.cjs <index.html sem FIREBASE_CONFIG>`.
- **03/12 (noite):** pedido do Eduardo: **importar o extrato do banco (arquivo OFX)**.
  - Botão **Importar extrato do banco (OFX)** no Extrato (embaixo dos filtros) e no menu, junto do backup. O arquivo é lido só no aparelho (`textoDoOfx`, `lerOfx`): OFX de conta corrente e de cartão, em SGML ou XML, UTF-8, Windows-1252 ou UTF-16. Valor com vírgula ou com ponto.
  - Antes de entrar, a janela **Extrato do banco · <banco>** mostra cada lançamento com a categoria sugerida (`categoriaOfx`: palavras como Cielo, Enel, Uber, e a categoria de um lançamento importado antes com a mesma descrição). Dá para desmarcar e trocar a categoria. Nada muda até tocar em **Importar N**.
  - Para não contar duas vezes (`montarExtratoOfx`):
    - Cada lançamento importado guarda `ofxId` (código feito com banco, conta, FITID, data e valor; o número da conta não fica guardado). Importar o mesmo arquivo de novo deixa de fora o que já entrou.
    - Agendado (`aConfirmar: true`) com o mesmo valor e a mesma direção, até 5 dias de diferença, fica **pago/recebido** na data do banco (`ofxConfirmou: true`), sem lançar outro. O **desfazer** solta o `ofxId`, e o lançamento do banco pode ser importado de novo.
    - Lançamento já confirmado com o mesmo valor (até 3 dias) vem desmarcado, com o aviso "Parece já estar no app".
    - Também vêm desmarcados, com o motivo escrito: pagamento da fatura no extrato do cartão, investimento (aplicação, resgate, CDB, RDB, poupança) e entrada que parece pagamento de um pedido do gerador (essa baixa se dá em Quem me deve, no **Recebi**). Pagamento de fatura no extrato da conta vem marcado, com um aviso.
  - Entrada vira receita; saída vira despesa (contas fixas e Moradia) ou gasto. Os importados ganham o selo **Banco**. O histórico anota "Importou extrato do banco".
  - Teste: `node testes/extrato-ofx.cjs <index.html sem FIREBASE_CONFIG>`.
- **06/10:** pedido do Eduardo: aba **Quem me deve** e botão de confirmação de recebimento/pagamento.
  - Lançamentos ganharam o campo `aConfirmar`: `true` = ainda não conta no saldo; `false` = confirmado; `undefined` = lançamento antigo, que conta pela data.
  - Ficam `aConfirmar: true`: todo lançamento novo com data futura (formulário, parcelas, repetições, lançamento rápido) e as contas fixas geradas para o mês atual (salário, aluguel). Os ligados a metas ficam de fora.
  - `ehFuturo(t)` agora é `data futura OU aConfirmar === true`.
  - O Dashboard tem o cartão **Para confirmar** (o dia chegou e falta confirmar, de qualquer mês) e botões **Recebi** / **Paguei** nos agendados, no extrato e no calendário. Confirmar antes do dia muda a data para hoje (a data combinada fica em `dataPrevista`). Ao tocar no botão, o app pergunta "Deu certo? Confirmar que você RECEBEU/PAGOU R$ X?". Depois de confirmado, aparece o selo "✓ Recebido em dd/mm" / "✓ Pago em dd/mm" com o link **desfazer** (`desfazerConfirmacao`), que volta para a data combinada e para `aConfirmar: true`.
  - **Quem me deve** (aba `devedores`): as dívidas são receitas com `devedor`, `aConfirmar: true` e `telefone` opcional. Dá para receber tudo ou só uma parte (a parte vira uma receita separada e a dívida fica com o que falta) e para cobrar pelo WhatsApp (link wa.me). A caixinha "Saiu dinheiro do meu saldo" já vem **marcada** (pedido do Eduardo): cria também um gasto hoje (`emprestimoPara`), e o valor volta como receita quando a pessoa paga. Para venda fiado, basta desmarcar.
  - Teste: `node testes/dividas.cjs <index.html sem FIREBASE_CONFIG>` (precisa de babel.js, react.js, scheduler.js e rtr.js na mesma pasta).
- **06/10:** vídeos feitos com HyperFrames (github.com/heygen-com/hyperframes), na vertical (1080x1920), com narração da voz "Maria" do Windows: **apresentação** (63 s) e **tutorial de como preencher** (2min15). Os roteiros e scripts estão em `videos/`:
  - `capturar.cjs` tira fotos das telas reais com dados de exemplo (precisa do app rodando em http://localhost:5178);
  - `narrar.ps1` grava a narração de cada cena;
  - `gerar.cjs` monta um projeto HyperFrames por vídeo;
  - para renderizar: `npx hyperframes@0.8.136 render <pasta>`.
  - Para mudar um texto, edite `roteiros.json` e rode de novo narrar → gerar → render. Os MP4 foram entregues ao Eduardo e não ficam no repositório.
- **03/10 (2):** correção da transcrição do 🎤 (o Eduardo relatou "está bugando"). No Android, cada pedaço do reconhecimento repete a frase inteira, e o app somava tudo ("gastei gastei 30 gastei 30 no..."). Agora a função `juntarTranscricao` junta os pedaços sem repetir. A gravação é contínua (não corta na primeira pausa), para sozinha depois de ~2 s de silêncio (máximo de 20 s; desliga em 7 s se ninguém falar) e usa o último texto ouvido mesmo que o celular não o marque como final.
- **03/10:** o app passou a entender melhor as frases faladas no lançamento rápido (função `interpretarTexto` e a nova `numerosPorExtenso`):
  - números por extenso ("trinta e cinco reais", "dois mil e quinhentos") e centavos ("30 reais e 50 centavos", "12 reais e 90");
  - "2 mil e 500";
  - escolhe o maior número da frase ("2 pizzas por 80" vira 80) e ignora o "99" do aplicativo de corrida;
  - datas: "na sexta", "sábado passado", "semana passada", "dia 5 de setembro";
  - mais palavras de receita (me mandou, reembolso, freela…), muitas palavras novas de categoria e plural ("pizzas").
  - Teste: `node testes/frases.cjs index.html`.
- **03/10:** trocar de conta no mesmo aparelho, ou sair sem internet, agora salva um arquivo de backup antes de apagar dados que ainda não foram para a nuvem.
- **03/10:** regras do WhatsApp adicionadas em `firestore.rules` e publicadas no console.
- **02/10:** barra de rolagem no menu lateral; domínio eddfin.com.br ligado.

## Pendências (aguardando o Eduardo)
1. **Voz:** hoje o botão 🎤 usa o reconhecimento de voz do navegador, que **pede permissão do microfone**. O Eduardo já pediu "sem pergunta de permissão". Ele precisa escolher:
   - (a) só o 🎤 do teclado, que nunca pede permissão;
   - (b) deixar como está;
   - (c) o teclado como padrão e um botão "Transcrever" à parte.
2. **Login com Google no app instalado** (ícone na tela inicial do celular): falta testar. O `authDomain` é `eddfinanca.firebaseapp.com` e, em app instalado, o redirecionamento pode falhar.
3. **WhatsApp:** está desligado (`WHATSAPP_NUMERO = null`) até existir um servidor para receber as mensagens.
