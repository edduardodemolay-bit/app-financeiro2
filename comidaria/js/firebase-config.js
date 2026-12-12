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
// HOJE: Firebase DESLIGADO = modo de teste.
//   Login do painel: edduardodemolay@gmail.com / 123123 (tudo fica salvo só no navegador).
// Para ligar no projeto "eddfinanca" (o mesmo do EddFinança, em coleções separadas: comidaria...):
//   1) faça os 2 passos no console (COMO-ATIVAR-PAINEL.md)
//   2) troque  null  por  FIREBASE_EDDFINANCA  na última linha deste arquivo.
const FIREBASE_EDDFINANCA = {
  apiKey: "AIzaSyCPcpIwAHllAwPhB05Sss5PqTUI4v_f400",
  authDomain: "eddfinanca.firebaseapp.com",
  projectId: "eddfinanca",
  storageBucket: "eddfinanca.firebasestorage.app",
  messagingSenderId: "859974679118",
  appId: "1:859974679118:web:6d736679be96935ece611f"
};

window.COMIDARIA_FIREBASE = null;
