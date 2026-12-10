/* =====================================================================
   CARDÁPIO — Self-service Comidaria
   ---------------------------------------------------------------------
   É AQUI que o cardápio do dia é atualizado.
   - Para marcar algo que acabou:  esgotado: true
   - Para cobrar um adicional:     extra: 2.00
   - Para tirar um item do dia:    apague a linha (ou coloque esgotado)
   ===================================================================== */

window.LOJA = {
  nome: "Self-service Comidaria",
  slogan: "Peça sua marmita de um jeito rápido e descomplicado.",
  cidade: "Fortaleza - CE",
  instagram: "selfservicecomidaria",
  whatsapp: "5585999041980",          // número que recebe os pedidos (DDI+DDD+número)
  telefoneExibicao: "(85) 99904-1980",
  cnpj: "51.458.823/0001-04",
  logo: "img/logo.jpg",
  capa: "img/capa.jpg",

  sobre: [
    "Recebemos pedidos a partir das 9h, mas as quentinhas começam a ser preparadas por volta das 11h.",
    "Nossas entregas funcionam por rotas!",
    "São muitas opções todos os dias, com sabor e qualidade. Este cardápio é atualizado diariamente no mesmo link."
  ],

  // 0 = domingo ... 6 = sábado. null = fechado
  horarios: {
    0: null,
    1: ["09:00", "13:30"],
    2: ["09:00", "13:30"],
    3: ["09:00", "13:30"],
    4: ["09:00", "13:30"],
    5: ["09:00", "13:30"],
    6: ["09:00", "13:30"]
  },

  pagamentos: ["Pix", "Dinheiro", "Cartão de crédito", "Cartão de débito", "Vale refeição"],

  // PIX: preencha para gerar o QR Code / "copia e cola" automaticamente no fim do pedido.
  // Se ficar vazio, o cliente recebe a chave pelo WhatsApp, como hoje.
  pix: {
    chave: "",                 // ex.: "51458823000104" (CNPJ), e-mail, telefone ou chave aleatória
    nomeRecebedor: "COMIDARIA",// até 25 caracteres, sem acento
    cidade: "FORTALEZA"        // até 15 caracteres, sem acento
  },

  // Entrega por rotas: taxa fixa (número) ou null para "a combinar pelo WhatsApp"
  taxaEntrega: null,
  permiteRetirada: true
};

/* ---------- Avisos (aparecem em destaque no cardápio) ----------
   Para tirar um aviso, deixe o texto vazio: ""                          */
const AVISO_CARNE = "Devido aos recentes e significativos aumentos no preço da carne bovina, precisamos reajustar o preço dessa opção. Essa medida visa manter a qualidade, evitando aumentos nos valores das outras opções de peixe, suíno e frango.";
const INFO_PEDIDO = "Pedidos a partir das 9h · preparo a partir das 11h · entregas por rotas. Pagamentos no Pix: o comprovante deve ser enviado para o nosso WhatsApp.";

/* ---------- Grupos reutilizados nas duas marmitas ---------- */

const GUARNICOES = {
  id: "guarnicoes", nome: "Guarnições", min: 1, max: 4,
  itens: [
    { nome: "Arroz à Grega", desc: "Arroz com pedaços de presunto, pimentão e cenoura" },
    { nome: "Arroz Branco", desc: "Arroz branco soltinho" },
    { nome: "Arroz Integral" },
    { nome: "Farofa de Soja", desc: "Farinha de mandioca temperadinha, com uma soja super crocante" },
    { nome: "Farofa de Carne", desc: "Farinha de mandioca com carne frita" },
    { nome: "Feijão Carioca", desc: "Feijão carioquinha, fresquinho e caldoso" },
    { nome: "Feijão Preto", desc: "Feijão preto com calabresa" },
    { nome: "Macarrão Espaguete", desc: "Com alho e óleo, leve toque de molho vermelho" },
    { nome: "Macarrão Cremoso com Frango", esgotado: true },
    { nome: "SEM GUARNIÇÕES", exclusivo: true,
      desc: "Escolha SOMENTE se não quiser nenhuma das opções acima. As demais porções continuam nas mesmas quantidades." }
  ]
};

const MISTURAS_ITENS = [
  { nome: "Bife Suíno Grelhado" },
  { nome: "Bife Acebolado", desc: "Bife de patinho, suculento e magro, pedaço com média de 90 g", extra: 2 },
  { nome: "Bife de Fígado Acebolado" },
  { nome: "Carne de Sol Acebolada", desc: "Cubos de carne de sol feita na casa, com manteiga da terra e cebola", extra: 2 },
  { nome: "Carne de Sol Cremosa" },
  { nome: "Carne Moída", desc: "Carne moída de primeira, refogadinha" },
  { nome: "Cozido de Boi" },
  { nome: "Cupim ao Molho", desc: "Fatias desmanchando de cupim em um delicioso molho de carne", extra: 2 },
  { nome: "Empadão de Frango" },
  { nome: "Filé de Frango Grelhado", desc: "Filé de frango grelhado e acebolado" },
  { nome: "Frango à Milanesa", desc: "Filé de frango empanado na farinha panko, super crocante", esgotado: true },
  { nome: "Frango à Parmegiana", esgotado: true },
  { nome: "Frango ao Forno", desc: "Suculento pedaço de sobrecoxa assado no forno" },
  { nome: "Frango ao Molho" },
  { nome: "Frango Gratinado com Camarão" },
  { nome: "Frango Xadrez" },
  { nome: "Lagarto ao Molho Madeira", desc: "Lagarto com delicioso molho feito pela casa", extra: 2 },
  { nome: "Lasanha de Carne", esgotado: true },
  { nome: "Linguiça Grelhada" },
  { nome: "Peixe à Delícia", desc: "Pescada branca empanada, com molho branco, queijo e banana, gratinada no forno" },
  { nome: "Peixe à Milanesa", desc: "Pescada branca empanada na farinha panko, super crocante" },
  { nome: "Peixe Grelhado", desc: "Filé de pescada branca grelhado" },
  { nome: "Maminha Grelhada", extra: 10 },
  { nome: "Pernil à Carioca", desc: "Cubos de pernil suíno fritos, cobertos com farofa" },
  { nome: "Picanha Suína ao Barbecue" },
  { nome: "Sobrecoxa Desossada Grelhada" },
  { nome: "Strogonoff de Carne", extra: 2 }
];

const SALADAS = {
  id: "saladas", nome: "Saladas", min: 0, max: 2,
  itens: [
    { nome: "Alface", desc: "Folhas inteiras de alface" },
    { nome: "Batata Doce" },
    { nome: "Beterraba com Maionese" },
    { nome: "Beterraba Cozida", desc: "Cozida e picada em cubos" },
    { nome: "Beterraba Ralada", desc: "Beterraba crua ralada" },
    { nome: "Cenoura Ralada" },
    { nome: "Legumes ao Forno", desc: "Pimentão, abobrinha, berinjela, cebola, cenoura e brócolis assados com azeite, azeitonas e lemon pepper" },
    { nome: "Legumes Cozidos" },
    { nome: "Macarrão Vegano (cenoura e abobrinha)" },
    { nome: "Purê de Batatas" },
    { nome: "Repolho Refogado", desc: "Repolho bem fininho refogado com cenoura" },
    { nome: "Salada de Batata com Maionese", desc: "Batata em cubinhos com maionese (sem cebola)", esgotado: true },
    { nome: "Salada de Macarrão", desc: "Macarrão parafuso, cenoura, salsicha, ovos, milho, ervilha e molho de maionese" },
    { nome: "Salada de Pepino", desc: "Pepino picadinho com tomate" },
    { nome: "Salada Verde de Folhas" },
    { nome: "Salpicão" },
    { nome: "Tabule", desc: "Trigo integral, tomate, cebola e pimentão, com limão e azeite" },
    { nome: "Vinagrete", desc: "Cebola, tomate, pimentão e cebolinha, com vinagre e azeite" }
  ]
};

const TALHER = {
  id: "talher", nome: "Talher descartável", min: 1, max: 1,
  itens: [
    { nome: "Sim, gostaria de talher" },
    { nome: "Não, sem talher por favor" }
  ]
};

const SOBREMESAS_ITENS = [
  { nome: "Baton Garoto ao Leite", extra: 2.5 },
  { nome: "Brigadeiro Gourmet", extra: 3 },
  { nome: "Brownie Recheado Kakau - Brigadeiro", extra: 6 },
  { nome: "Brownie Recheado Kakau - Ninho", extra: 6 },
  { nome: "Chiclete Mentos Menta Verde (5 un.)", extra: 4, esgotado: true },
  { nome: "Chiclete Mentos Morango (5 un.)", extra: 4 },
  { nome: "Cocadinha Branca", extra: 2 },
  { nome: "Cocadinha Morena", extra: 2 },
  { nome: "Delícia de Abacaxi", extra: 10 },
  { nome: "Delícia de Ovomaltine", extra: 10, esgotado: true },
  { nome: "Mentos Fruit", extra: 3, esgotado: true },
  { nome: "Mentos Mint", extra: 3 },
  { nome: "Palha Italiana Kakau", extra: 6 },
  { nome: "Palha Italiana Ninho Kakau", extra: 6 },
  { nome: "Pote Casadinho de Brownie", extra: 10, esgotado: true },
  { nome: "Pote Ninho com Geleia de Morango e Chantilly", extra: 10, esgotado: true },
  { nome: "Pote Mousse de Limão", extra: 10, esgotado: true },
  { nome: "Pudim de Leite", extra: 8 }
];

const BEBIDAS_ITENS = [
  { nome: "Água com Gás 500ml", extra: 3 },
  { nome: "Água Mineral 500ml", extra: 2.5 },
  { nome: "Coca-Cola 1L", extra: 9 },
  { nome: "Coca-Cola Lata 350ml", extra: 6 },
  { nome: "Coca-Cola Mini 250ml", extra: 4 },
  { nome: "Coca-Cola Zero 1L", extra: 9 },
  { nome: "Coca-Cola Zero Lata 350ml", extra: 6 },
  { nome: "Coca-Cola Zero Mini 250ml", extra: 4 },
  { nome: "Fanta Laranja Lata 350ml", extra: 6 },
  { nome: "Fanta Uva Lata 350ml", extra: 6 },
  { nome: "Guaraná Antarctica Lata 350ml", extra: 6 },
  { nome: "Guaraná Antarctica Zero Lata 350ml", extra: 6 },
  { nome: "São Geraldo 1L", extra: 9 },
  { nome: "São Geraldo Mini 200ml", extra: 3 },
  { nome: "Sprite Lata 350ml", extra: 6 },
  { nome: "Sprite Lemon Fresh 510ml", extra: 7 },
  { nome: "Suco de Acerola 400ml", extra: 8 },
  { nome: "Suco de Cajá 400ml", extra: 10 },
  { nome: "Suco de Caju 400ml", extra: 8 },
  { nome: "Suco de Goiaba 400ml", extra: 8 },
  { nome: "Suco de Graviola 400ml", extra: 10 },
  { nome: "Suco de Limão 400ml", extra: 7 },
  { nome: "Suco de Manga 400ml", extra: 8 }
];

const FOTO_MARMITA = "img/marmita.jpg";

/* ---------- Categorias e produtos ---------- */

window.CARDAPIO = [
  {
    id: "quentinhas",
    nome: "Quentinha 700 ml",
    desc: "Quentinha tamanho padrão, com 1 ou 2 porções de proteína. Escolha e monte sua marmita! Todos os dias o cardápio do dia é atualizado neste mesmo link.",
    aviso: AVISO_CARNE,          // "Aviso importante" em destaque
    info: INFO_PEDIDO,
    produtos: [
      {
        id: "marmita-1",
        nome: "Marmita com uma mistura",
        desc: "Monte do seu jeito: guarnições, 1 mistura e saladas.",
        preco: 22,
        foto: FOTO_MARMITA,
        aviso: AVISO_CARNE,
        grupos: [
          GUARNICOES,
          { id: "misturas", nome: "Mistura", min: 1, max: 1, itens: MISTURAS_ITENS },
          SALADAS,
          TALHER,
          { id: "sobremesas", nome: "Sobremesas", min: 0, max: 10, itens: SOBREMESAS_ITENS },
          { id: "bebidas", nome: "Bebidas", min: 0, max: 10, itens: BEBIDAS_ITENS }
        ]
      },
      {
        id: "marmita-2",
        nome: "Marmita com duas misturas",
        desc: "Monte do seu jeito: guarnições, até 2 misturas e saladas.",
        preco: 27,
        foto: FOTO_MARMITA,
        aviso: AVISO_CARNE,
        grupos: [
          GUARNICOES,
          { id: "misturas", nome: "Misturas", min: 1, max: 2, itens: MISTURAS_ITENS },
          SALADAS,
          TALHER,
          { id: "sobremesas", nome: "Sobremesas", min: 0, max: 10, itens: SOBREMESAS_ITENS },
          { id: "bebidas", nome: "Bebidas", min: 0, max: 10, itens: BEBIDAS_ITENS }
        ]
      }
    ]
  },
  {
    id: "sobremesas",
    nome: "Sobremesas",
    avulsos: SOBREMESAS_ITENS     // vendidos separados, com botão +
  },
  {
    id: "bebidas",
    nome: "Bebidas",
    avulsos: BEBIDAS_ITENS
  }
];
