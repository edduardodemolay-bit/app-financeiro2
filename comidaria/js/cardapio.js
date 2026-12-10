/* =====================================================================
   CARDÁPIO PADRÃO — Self-service Comidaria
   ---------------------------------------------------------------------
   Quando o painel (admin.html) estiver ligado ao Firebase, o cardápio
   passa a ser editado por lá e este arquivo vira só a RESERVA: é usado
   se a nuvem não responder, e para carregar o cardápio na nuvem da
   primeira vez ("Carregar cardápio do site" no painel).

   Sem Firebase, é aqui que se atualiza o cardápio:
   - Para marcar algo que acabou:  esgotado: true
   - Para cobrar um adicional:     extra: 2
   ===================================================================== */

window.CARDAPIO_PADRAO = {
  loja: {
    nome: "Self-service Comidaria",
    slogan: "Peça sua marmita de um jeito rápido e descomplicado.",
    cidade: "Fortaleza - CE",
    instagram: "selfservicecomidaria",
    whatsapp: "5585999041980",           // número que recebe os pedidos (DDI+DDD+número)
    telefoneExibicao: "(85) 99904-1980",
    cnpj: "51.458.823/0001-04",
    logo: "img/logo.jpg",
    capa: "img/capa.jpg",

    sobre: [
      "Peça agora sua marmita de um jeito rápido e descomplicado.",
      "Recebemos pedidos a partir das 9 da manhã, mas as quentinhas começam a ser preparadas apenas próximo das 11 horas.",
      "Nossas entregas funcionam por rotas!",
      "São muitas opções todos os dias, com sabor e qualidade incomparáveis!",
      "Este cardápio é atualizado todos os dias no mesmo link!"
    ],

    pedidoMinimo: 16,            // valor mínimo do pedido (R$). 0 = sem mínimo

    // 0 = domingo ... 6 = sábado. null = fechado
    horarios: {
      0: null,
      1: ["09:00","13:30"],
      2: ["09:00","13:30"],
      3: ["09:00","13:30"],
      4: ["09:00","13:30"],
      5: ["09:00","13:30"],
      6: ["09:00","13:30"]
    },

    // Datas especiais (feriados, recessos, horário diferente). Formato "AAAA-MM-DD".
    //   horario: null = fechado o dia todo     ["09:00", "13:00"] = horário diferente
    //   Exemplo:  "2026-12-24": { horario: null, motivo: "Recesso de final de ano" }
    datasEspeciais: {},

    // Fechar agora (pausa), sem mexer nos horários. O painel liga e desliga.
    pausa: { ativo: false, motivo: "" },

    pagamentos: ["Pix","Dinheiro","Cartão de crédito","Cartão de débito","Vale refeição"],

    // PIX: gera o QR Code / "copia e cola" no fim do pedido. chave "" = sem QR Code
    pix: {
      chave: "51458823000104",   // CNPJ (mesma chave do Cardápio Web)
      nomeRecebedor: "AZS FLORES COMERCIO",  // até 25 caracteres, sem acento (A Z S FLORES COMERCIO DE ALIMENTOS LTDA)
      cidade: "FORTALEZA"        // até 15 caracteres, sem acento
    },

    taxaEntrega: null,          // número = taxa fixa; null = "a combinar" (entregas por rotas)
    permiteRetirada: true
  },

  // Avisos em destaque nas categorias de marmitas. Texto vazio "" = sem aviso
  avisos: {
    importante: "Devido aos recentes e significativos aumentos no preço da carne bovina, precisamos reajustar o preço dessa opção. Essa medida visa manter a qualidade, evitando aumentos nos valores das outras opções de peixe, suíno e frango.",
    info: "Pedidos a partir das 9h · preparo a partir das 11h · entregas por rotas. Pagamentos no Pix: o comprovante deve ser enviado para o nosso WhatsApp."
  },

  // Listas de opções. Uma lista pode aparecer em vários lugares
  // (ex.: as sobremesas aparecem dentro das marmitas e também vendidas avulsas).
  listas: {
    guarnicoes: {
      nome: "Guarnições",
      itens: [
        { nome: "Arroz à Grega", desc: "Arroz com pedaços de presunto, pimentão e cenoura", foto: "img/itens/arroz-a-grega.jpg" },
        { nome: "Arroz Branco", desc: "Arroz branco soltinho", foto: "img/itens/arroz-branco.jpg" },
        { nome: "Arroz Integral", foto: "img/itens/arroz-integral.jpg" },
        { nome: "Farofa de Soja", desc: "Farinha de mandioca temperadinha, com uma soja super crocante", foto: "img/itens/farofa-de-soja.jpg" },
        { nome: "Farofa de Carne", desc: "Farinha de mandioca com carne frita", foto: "img/itens/farofa-de-carne.jpg" },
        { nome: "Feijão Carioca", desc: "Feijão carioquinha, fresquinho e caldoso", foto: "img/itens/feijao-carioca.jpg" },
        { nome: "Feijão Preto", desc: "Feijão preto com calabresa", foto: "img/itens/feijao-preto.jpg" },
        { nome: "Macarrão Espaguete", desc: "Com alho e óleo, leve toque de molho vermelho", foto: "img/itens/macarrao-espaguete.jpg" },
        { nome: "Macarrão Cremoso com Frango", foto: "img/itens/macarrao-cremoso-com-frango.jpg", esgotado: true },
        { nome: "SEM GUARNIÇÕES", desc: "Escolha SOMENTE se não quiser nenhuma das opções acima. As demais porções continuam nas mesmas quantidades.", exclusivo: true }
      ]
    },
    misturas: {
      nome: "Misturas",
      itens: [
        { nome: "Bife Suíno Grelhado", foto: "img/itens/bife-suino-grelhado.jpg" },
        { nome: "Bife Acebolado", desc: "Bife de patinho, suculento e magro, pedaço com média de 90 g", foto: "img/itens/bife-acebolado.jpg", extra: 2 },
        { nome: "Bife de Fígado Acebolado", foto: "img/itens/bife-de-figado-acebolado.jpg" },
        { nome: "Carne de Sol Acebolada", desc: "Cubos de carne de sol feita na casa, com manteiga da terra e cebola", foto: "img/itens/carne-de-sol-acebolada.jpg", extra: 2 },
        { nome: "Carne de Sol Cremosa", foto: "img/itens/carne-de-sol-cremosa.jpg" },
        { nome: "Carne Moída", desc: "Carne moída de primeira, refogadinha", foto: "img/itens/carne-moida.jpg" },
        { nome: "Cozido de Boi", foto: "img/itens/cozido-de-boi.jpg" },
        { nome: "Cupim ao Molho", desc: "Fatias desmanchando de cupim em um delicioso molho de carne", foto: "img/itens/cupim-ao-molho.jpg", extra: 2 },
        { nome: "Empadão de Frango", foto: "img/itens/empadao-de-frango.jpg" },
        { nome: "Filé de Frango Grelhado", desc: "Filé de frango grelhado e acebolado", foto: "img/itens/file-de-frango-grelhado.jpg" },
        { nome: "Frango à Milanesa", desc: "Filé de frango empanado na farinha panko, super crocante", foto: "img/itens/frango-a-milanesa.jpg", esgotado: true },
        { nome: "Frango à Parmegiana", foto: "img/itens/frango-a-parmegiana.jpg", esgotado: true },
        { nome: "Frango ao Forno", desc: "Suculento pedaço de sobrecoxa assado no forno", foto: "img/itens/frango-ao-forno.jpg" },
        { nome: "Frango ao Molho", foto: "img/itens/frango-ao-molho.jpg" },
        { nome: "Frango Gratinado com Camarão", foto: "img/itens/frango-gratinado-com-camarao.jpg" },
        { nome: "Frango Xadrez", foto: "img/itens/frango-xadrez.jpg" },
        { nome: "Lagarto ao Molho Madeira", desc: "Lagarto com delicioso molho feito pela casa", foto: "img/itens/lagarto-ao-molho-madeira.jpg", extra: 2 },
        { nome: "Lasanha de Carne", foto: "img/itens/lasanha-de-carne.jpg", esgotado: true },
        { nome: "Linguiça Grelhada", foto: "img/itens/linguica-grelhada.jpg" },
        { nome: "Peixe à Delícia", desc: "Pescada branca empanada, com molho branco, queijo e banana, gratinada no forno", foto: "img/itens/peixe-a-delicia.jpg" },
        { nome: "Peixe à Milanesa", desc: "Pescada branca empanada na farinha panko, super crocante", foto: "img/itens/peixe-a-milanesa.jpg" },
        { nome: "Peixe Grelhado", desc: "Filé de pescada branca grelhado", foto: "img/itens/peixe-grelhado.jpg" },
        { nome: "Maminha Grelhada", foto: "img/itens/maminha-grelhada.jpg", extra: 10 },
        { nome: "Pernil à Carioca", desc: "Cubos de pernil suíno fritos, cobertos com farofa", foto: "img/itens/pernil-a-carioca.jpg" },
        { nome: "Picanha Suína ao Barbecue", foto: "img/itens/picanha-suina-ao-barbecue.jpg" },
        { nome: "Sobrecoxa Desossada Grelhada", foto: "img/itens/sobrecoxa-desossada-grelhada.jpg" },
        { nome: "Strogonoff de Carne", foto: "img/itens/strogonoff-de-carne.jpg", extra: 2 }
      ]
    },
    saladas: {
      nome: "Saladas",
      itens: [
        { nome: "Alface", desc: "Folhas inteiras de alface", foto: "img/itens/alface.jpg" },
        { nome: "Batata Doce", foto: "img/itens/batata-doce.jpg" },
        { nome: "Beterraba com Maionese", foto: "img/itens/beterraba-com-maionese.jpg" },
        { nome: "Beterraba Cozida", desc: "Cozida e picada em cubos", foto: "img/itens/beterraba-cozida.jpg" },
        { nome: "Beterraba Ralada", desc: "Beterraba crua ralada", foto: "img/itens/beterraba-ralada.jpg" },
        { nome: "Cenoura Ralada", foto: "img/itens/cenoura-ralada.jpg" },
        { nome: "Legumes ao Forno", desc: "Pimentão, abobrinha, berinjela, cebola, cenoura e brócolis assados com azeite, azeitonas e lemon pepper", foto: "img/itens/legumes-ao-forno.jpg" },
        { nome: "Legumes Cozidos", foto: "img/itens/legumes-cozidos.jpg" },
        { nome: "Macarrão Vegano (cenoura e abobrinha)", foto: "img/itens/macarrao-vegano-cenoura-e-abobrinha.jpg" },
        { nome: "Purê de Batatas", foto: "img/itens/pure-de-batatas.jpg" },
        { nome: "Repolho Refogado", desc: "Repolho bem fininho refogado com cenoura", foto: "img/itens/repolho-refogado.jpg" },
        { nome: "Salada de Batata com Maionese", desc: "Batata em cubinhos com maionese (sem cebola)", foto: "img/itens/salada-de-batata-com-maionese.jpg", esgotado: true },
        { nome: "Salada de Macarrão", desc: "Macarrão parafuso, cenoura, salsicha, ovos, milho, ervilha e molho de maionese", foto: "img/itens/salada-de-macarrao.jpg" },
        { nome: "Salada de Pepino", desc: "Pepino picadinho com tomate", foto: "img/itens/salada-de-pepino.jpg" },
        { nome: "Salada Verde de Folhas", foto: "img/itens/salada-verde-de-folhas.jpg" },
        { nome: "Salpicão", foto: "img/itens/salpicao.jpg" },
        { nome: "Tabule", desc: "Trigo integral, tomate, cebola e pimentão, com limão e azeite", foto: "img/itens/tabule.jpg" },
        { nome: "Vinagrete", desc: "Cebola, tomate, pimentão e cebolinha, com vinagre e azeite", foto: "img/itens/vinagrete.jpg" }
      ]
    },
    talher: {
      nome: "Talher descartável",
      itens: [
        { nome: "Sim, gostaria de talher" },
        { nome: "Não, sem talher por favor" }
      ]
    },
    sobremesas: {
      nome: "Sobremesas",
      itens: [
        { nome: "Baton Garoto ao Leite", foto: "img/itens/baton-garoto-ao-leite.jpg", extra: 2.5 },
        { nome: "Brigadeiro Gourmet", foto: "img/itens/brigadeiro-gourmet.jpg", extra: 3 },
        { nome: "Brownie Recheado Kakau - Brigadeiro", foto: "img/itens/brownie-recheado-kakau-brigadeiro.jpg", extra: 6 },
        { nome: "Brownie Recheado Kakau - Ninho", foto: "img/itens/brownie-recheado-kakau-ninho.jpg", extra: 6 },
        { nome: "Chiclete Mentos Menta Verde (5 un.)", foto: "img/itens/chiclete-mentos-menta-verde-5-un.jpg", extra: 4, esgotado: true },
        { nome: "Chiclete Mentos Morango (5 un.)", foto: "img/itens/chiclete-mentos-morango-5-un.jpg", extra: 4 },
        { nome: "Cocadinha Branca", foto: "img/itens/cocadinha-branca.jpg", extra: 2 },
        { nome: "Cocadinha Morena", foto: "img/itens/cocadinha-morena.jpg", extra: 2 },
        { nome: "Delícia de Abacaxi", foto: "img/itens/delicia-de-abacaxi.jpg", extra: 10 },
        { nome: "Delícia de Ovomaltine", foto: "img/itens/delicia-de-ovomaltine.jpg", extra: 10, esgotado: true },
        { nome: "Mentos Fruit", foto: "img/itens/mentos-fruit.jpg", extra: 3, esgotado: true },
        { nome: "Mentos Mint", foto: "img/itens/mentos-mint.jpg", extra: 3 },
        { nome: "Palha Italiana Kakau", foto: "img/itens/palha-italiana-kakau.jpg", extra: 6 },
        { nome: "Palha Italiana Ninho Kakau", foto: "img/itens/palha-italiana-ninho-kakau.jpg", extra: 6 },
        { nome: "Pote Casadinho de Brownie", foto: "img/itens/pote-casadinho-de-brownie.jpg", extra: 10, esgotado: true },
        { nome: "Pote Ninho com Geleia de Morango e Chantilly", foto: "img/itens/pote-ninho-com-geleia-de-morango-e-chantilly.jpg", extra: 10, esgotado: true },
        { nome: "Pote Mousse de Limão", foto: "img/itens/pote-mousse-de-limao.jpg", extra: 10, esgotado: true },
        { nome: "Pudim de Leite", foto: "img/itens/pudim-de-leite.jpg", extra: 8 }
      ]
    },
    bebidas: {
      nome: "Bebidas",
      itens: [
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
      ]
    }
  },

  categorias: [
    {
      id: "quentinhas",
      nome: "Quentinha 700 ml",
      desc: "Quentinha tamanho padrão, com 1 ou 2 porções de proteína. Escolha e monte sua marmita! Todos os dias o cardápio do dia é atualizado neste mesmo link.",
      produtos: [
        {
          id: "marmita-1",
          nome: "Marmita com uma mistura",
          desc: "Monte do seu jeito: guarnições, 1 mistura e saladas.",
          preco: 22,
          foto: "img/marmita.jpg",
          grupos: [
            { lista: "guarnicoes", nome: "Guarnições", min: 1, max: 4 },
            { lista: "misturas", nome: "Mistura", min: 1, max: 1 },
            { lista: "saladas", nome: "Saladas", min: 0, max: 2 },
            { lista: "talher", nome: "Talher descartável", min: 1, max: 1 },
            { lista: "sobremesas", nome: "Sobremesas", min: 0, max: 10 },
            { lista: "bebidas", nome: "Bebidas", min: 0, max: 10 }
          ]
        },
        {
          id: "marmita-2",
          nome: "Marmita com duas misturas",
          desc: "Monte do seu jeito: guarnições, até 2 misturas e saladas.",
          preco: 27,
          foto: "img/marmita.jpg",
          grupos: [
            { lista: "guarnicoes", nome: "Guarnições", min: 1, max: 4 },
            { lista: "misturas", nome: "Misturas", min: 1, max: 2 },
            { lista: "saladas", nome: "Saladas", min: 0, max: 2 },
            { lista: "talher", nome: "Talher descartável", min: 1, max: 1 },
            { lista: "sobremesas", nome: "Sobremesas", min: 0, max: 10 },
            { lista: "bebidas", nome: "Bebidas", min: 0, max: 10 }
          ]
        }
      ]
    },
    { id: "sobremesas", nome: "Sobremesas", lista: "sobremesas" },   // vendidas avulsas, com botão +
    { id: "bebidas", nome: "Bebidas", lista: "bebidas" }
  ]
};
