# Painel do administrador e contas dos clientes

- **Painel:** `eddfin.com.br/comidaria/admin.html`
- **Conta do cliente:** botão **Entrar** no topo do cardápio (é opcional: dá para pedir sem conta)

## Situação atual: MODO DE TESTE

- Login do painel: **edduardodemolay@gmail.com**, senha **123123**
- O que se muda no painel, as contas e os pedidos ficam salvos **só no navegador onde foram feitos**.
  Para testar, abra o painel e o cardápio em duas abas do mesmo navegador.

## Para valer para todos: ligar o Firebase do EddFinança (projeto "eddfinanca")

O cardápio usa o mesmo Firebase do EddFinança, em coleções separadas (`comidaria...`).
Com o Firebase ligado, o login do painel é a sua conta **edduardodemolay@gmail.com** de verdade
(botão **Entrar com Google**, ou a senha que você usa no EddFinança; a 123123 é só do modo de teste).

### Passos (uma vez só)

1. **Regras:** Firebase (projeto eddfinanca) > Firestore Database > **Regras** > apague tudo > cole TODO o
   conteúdo de `comidaria/firestore-eddfinanca.rules` > **Publicar**.
   (É o firestore.rules do EddFinança sem nenhuma mudança + o bloco do cardápio no fim.)
2. **Virar administrador do cardápio:** Firestore Database > Dados > **Iniciar coleção** > ID `comidariaAdmins` >
   ID do documento: o seu **UID** > campo `nome` (string) = `Eduardo` > Salvar.
   - O UID é o mesmo do seu documento na coleção `admins` (do EddFinança). Depois do passo 3, ele também
     aparece no painel: entre em `admin.html` com o Google e a tela "Sem permissão" mostra o código.

3. **Ligar no site:** em `comidaria/js/firebase-config.js`, troque `null` por `FIREBASE_EDDFINANCA` na última linha
   e publique (ou peça para o Claude fazer).

Depois: entre no painel, confira o cardápio e toque em **Salvar e publicar** uma vez. A partir daí o cardápio
de todos os clientes vem do painel.

Se o site for ligado antes dos passos 1 e 2, ele continua funcionando (cardápio do arquivo e pedido pelo WhatsApp),
mas os pedidos não ficam salvos e o painel mostra "Sem permissão".

### Observações

- O `firestore.rules` da raiz (EddFinança) não foi mudado no GitHub. Depois de colar as regras no console,
  o console passa a ter o bloco do cardápio a mais: se um dia mexer nas regras do EddFinança, gere de novo o
  `comidaria/firestore-eddfinanca.rules` (ou junte os dois) antes de colar.
- Clientes do cardápio que criam conta ficam no mesmo login (Authentication) do EddFinança.
- Para separar no futuro: crie um projeto novo e siga a seção abaixo; só muda o `js/firebase-config.js`.

## Projeto novo, só do restaurante (opcional)

O Firebase é do Google e tem plano grátis (Spark), suficiente para o restaurante.

1. **Criar o projeto:** <https://console.firebase.google.com> > Adicionar projeto > nome `comidaria` >
   pode desligar o Google Analytics > Criar.
2. **Login:** Build > Authentication > Vamos começar > Método de login: ative **E-mail/senha** e **Google**.
   - Em Authentication > Configurações > Domínios autorizados, adicione `eddfin.com.br`.
3. **Banco de dados:** Build > Firestore Database > Criar banco de dados > local **southamerica-east1 (São Paulo)**
   > modo de produção.
   - Aba **Regras**: apague tudo, cole o conteúdo do arquivo `comidaria/firestore.rules` e toque em **Publicar**.
4. **Administrador:** entre no painel com o Google (edduardodemolay@gmail.com), copie o código da tela
   "Sem permissão" e crie o documento `comidariaAdmins/<código>` com o campo `nome`.
5. **Ligar no site:** Configurações do projeto (engrenagem) > Seus apps > ícone **</>** (Web) > registrar >
   copie o `firebaseConfig` e cole em `comidaria/js/firebase-config.js`. Esses valores não são senha.
6. Publique, entre no painel e toque em **Salvar e publicar** uma vez.

## O que fica guardado (Firebase)

| Coleção | O que é | Quem vê |
|---|---|---|
| `comidariaConfig/cardapio` | o cardápio | todo mundo lê; só administrador grava |
| `comidariaPedidos` | pedidos (com e sem conta) | o cliente vê os dele; o administrador vê todos e muda o andamento |
| `comidariaClientes` | nome, WhatsApp, endereço de quem criou conta | o próprio cliente e o administrador |
| `comidariaAdmins` | quem é administrador | só se cria pelo console |

O pedido continua indo pelo **WhatsApp** como antes; a nuvem guarda uma cópia para o painel e para o
"Meus pedidos" do cliente.

## Testes

- Regras de segurança (32 testes do cardápio; com `firestore-eddfinanca.rules` também valem; precisa de Java):
  `npx firebase emulators:exec --only firestore "node testes/regras.test.cjs"`
  (com `firebase-tools` e `@firebase/rules-unit-testing` instalados)
