/* =====================================================================
   Configuração do Firebase do cardápio (login, pedidos, painel).

   Enquanto estiver null, o site funciona como antes (só o js/cardapio.js,
   sem contas e sem painel).

   Para ligar: Firebase > Configurações do projeto > Seus apps > App da Web
   > copie o "firebaseConfig" e cole aqui, assim:

   window.COMIDARIA_FIREBASE = {
     apiKey: "AIza...",
     authDomain: "seu-projeto.firebaseapp.com",
     projectId: "seu-projeto",
     appId: "1:123:web:abc"
   };

   Esses valores NÃO são senha: foram feitos para ficar no site.
   Quem protege os dados são as regras (comidaria/firestore.rules).
   Passo a passo completo: comidaria/COMO-ATIVAR-PAINEL.md
   ===================================================================== */
// HOJE: Firebase LIGADO no projeto "eddfinanca" (o mesmo do EddFinança, em coleções separadas: comidaria...).
//   Login do painel: a conta edduardodemolay@gmail.com (Google ou a senha dela).
//   Para voltar ao modo de teste (salvo só no navegador, login edduardodemolay@gmail.com / 123123),
//   troque  FIREBASE_EDDFINANCA  por  null  na última linha.
const FIREBASE_EDDFINANCA = {
  apiKey: "AIzaSyCPcpIwAHllAwPhB05Sss5PqTUI4v_f400",
  authDomain: "eddfinanca.firebaseapp.com",
  projectId: "eddfinanca",
  storageBucket: "eddfinanca.firebasestorage.app",
  messagingSenderId: "859974679118",
  appId: "1:859974679118:web:6d736679be96935ece611f"
};

window.COMIDARIA_FIREBASE = FIREBASE_EDDFINANCA;
