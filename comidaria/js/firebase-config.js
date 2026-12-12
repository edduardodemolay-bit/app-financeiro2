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
// Ligado ao projeto "eddfinanca" (o mesmo Firebase do EddFinança, em coleções separadas: comidaria...).
// As regras completas desse projeto estão em comidaria/firestore-eddfinanca.rules.
window.COMIDARIA_FIREBASE = {
  apiKey: "AIzaSyCPcpIwAHllAwPhB05Sss5PqTUI4v_f400",
  authDomain: "eddfinanca.firebaseapp.com",
  projectId: "eddfinanca",
  storageBucket: "eddfinanca.firebasestorage.app",
  messagingSenderId: "859974679118",
  appId: "1:859974679118:web:6d736679be96935ece611f"
};
