# Painel do administrador e contas dos clientes


> **Administradores por e-mail:** as contas Google **eddcortinas@gmail.com** e **edduardodemolay@gmail.com** já entram no painel (lista em `js/nuvem.js` → `EMAILS_ADMIN` e em `firestore-eddfinanca.rules` → `adminComidaria`). Para trocar, edite os dois lugares e cole as regras de novo.

- **Painel:** `eddfin.com.br/comidaria/admin.html`
- **Conta do cliente:** botão **Entrar** no topo do cardápio (é opcional: dá para pedir sem conta)

## Situação atual: Firebase LIGADO (projeto "eddfinanca")

O cardápio usa o mesmo Firebase do EddFinança, em coleções separadas (`comidaria...`).
Login do painel: a sua conta **edduardodemolay@gmail.com** (botão **Entrar com Google**, ou a senha dessa conta).
Quem já é **administrador do EddFinança** (coleção `admins`) também é administrador do cardápio.

### O único passo que falta (uma vez só)

**Colar as regras:** Firebase (projeto eddfinanca) > Firestore Database > **Regras** > apague tudo > cole TODO o
conteúdo de `comidaria/firestore-eddfinanca.rules` > **Publicar**.
(É o firestore.rules do EddFinança sem nenhuma mudança + o bloco do cardápio no fim.)

Depois: entre no painel, confira o cardápio e toque em **Salvar e publicar** uma vez. A partir daí o cardápio
de todos os clientes vem do painel.

Se o painel mostrar "Sem permissão", a sua conta não está em `admins`: em Firestore Database > Dados, crie a
coleção `comidariaAdmins` com um documento cujo ID é o código mostrado nessa tela, campo `nome` = `Eduardo`.

Enquanto as regras não forem coladas, o site continua funcionando (cardápio do arquivo e pedido pelo WhatsApp),
mas os pedidos não ficam salvos e o painel mostra "Sem permissão".

Para voltar ao **modo de teste** (salvo só no navegador, login edduardodemolay@gmail.com / 123123):
em `js/firebase-config.js`, troque `FIREBASE_EDDFINANCA` por `null` na última linha.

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
