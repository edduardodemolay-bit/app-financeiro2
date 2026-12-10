# Painel do administrador e contas dos clientes

- **Painel:** `eddfin.com.br/comidaria/admin.html`
- **Conta do cliente:** botão **Entrar** no topo do cardápio (é opcional: dá para pedir sem conta)

## Como funciona hoje: MODO DE TESTE

Enquanto o Firebase não estiver ligado (`js/firebase-config.js` com `null`), tudo funciona em **modo de teste**:

- Login do painel: usuário **edduardo**, senha **123123**
- O que se muda no painel (em falta, preços, horários, feriados, "fechar agora"), as contas e os pedidos
  ficam salvos **só no navegador onde foram feitos**. Outra pessoa, em outro celular, continua vendo o
  cardápio do arquivo `js/cardapio.js`.
- Para testar: abra o painel numa aba e o cardápio em outra, **no mesmo navegador**. Mude algo no painel,
  toque em **Salvar e publicar** e recarregue o cardápio. Faça um pedido: ele aparece no painel na hora (com som).
- No painel, aba Cardápio, **Voltar ao cardápio original do site** desfaz as mudanças de teste.

## Para valer de verdade (todos os clientes): ligar o Firebase

O Firebase é do Google e tem plano grátis (Spark), suficiente para o restaurante.
Recomendado: um projeto **novo**, só do restaurante (separado do EddFinança).

1. **Criar o projeto:** <https://console.firebase.google.com> > Adicionar projeto > nome `comidaria` >
   pode desligar o Google Analytics > Criar.
2. **Login:** Build > Authentication > Vamos começar > Método de login: ative **E-mail/senha** e **Google**.
   - Em Authentication > Configurações > Domínios autorizados, adicione `eddfin.com.br`.
3. **Banco de dados:** Build > Firestore Database > Criar banco de dados > local **southamerica-east1 (São Paulo)**
   > modo de produção.
   - Aba **Regras**: apague tudo, cole o conteúdo do arquivo `comidaria/firestore.rules` e toque em **Publicar**.
4. **Conta do administrador** (login `edduardo`):
   - Authentication > Users > **Adicionar usuário** > e-mail `edduardo@admin.comidaria` e a senha
     (o painel completa o "@admin.comidaria" sozinho: basta digitar `edduardo`).
   - Copie o **UID do usuário** dessa conta.
   - Firestore Database > Dados > **Iniciar coleção** > ID `comidariaAdmins` > ID do documento: cole o UID >
     campo `nome` (string) = `Eduardo` > Salvar.
   - Recomendação: use uma senha mais forte que 123123 (quem entra no painel vê nome, telefone e endereço dos clientes).
5. **Ligar no site:** Configurações do projeto (engrenagem) > Seus apps > ícone **</>** (Web) > registrar >
   copie o `firebaseConfig` e cole em `comidaria/js/firebase-config.js` (instruções no próprio arquivo).
   Esses valores não são senha.
6. Publique. Entre no painel com `edduardo`, confira o cardápio e toque em **Salvar e publicar** uma vez:
   a partir daí o cardápio de todos os clientes vem do painel.

Se usar o **mesmo projeto do EddFinança**, junte os blocos `match /comidaria...` do `comidaria/firestore.rules`
às regras de lá (antes do bloco final que fecha tudo) e pule os passos 1 a 3.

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

- Regras de segurança (32 testes, precisa de Java):
  `npx firebase emulators:exec --only firestore "node testes/regras.test.cjs"`
  (com `firebase-tools` e `@firebase/rules-unit-testing` instalados)
