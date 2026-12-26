/* =====================================================================
   CARDÁPIO PADRÃO — R&S Pizzaria (Jereissati 3, Pacatuba)
   ---------------------------------------------------------------------
   Com o painel (admin.html) ligado ao Firebase, o cardápio é editado
   por lá e este arquivo vira só a RESERVA.
   - Para marcar algo que acabou:  esgotado: true
   - extra: preço do item (nas listas vendidas avulsas) ou adicional
   - semExtra: true num grupo = escolher da lista sem cobrar o preço
     (usado nos combos, que já têm preço fechado)
   ===================================================================== */

window.CARDAPIO_PADRAO = {
  "loja": {
    "nome": "R&S Pizzaria",
    "slogan": "Sabor que derrete, qualidade que fica!",
    "cidade": "Av. F, 25A · Jereissati 3 · Pacatuba - CE",
    "instagram": "",
    "whatsapp": "5585991413387",
    "telefoneExibicao": "(85) 99141-3387",
    "cnpj": "",
    "logo": "img/logo.jpg",
    "capa": "img/capa.jpg",
    "sobre": [
      "Pizzas, hambúrgueres, pastéis, sucos e batata-frita.",
      "Endereço: Av. F, 25A, Jereissati 3, Pacatuba.",
      "Funcionamos das 18h às 23h.",
      "Peça pelo WhatsApp: (85) 99141-3387."
    ],
    "pedidoMinimo": 0,
    "horarios": {
      "0": [
        "18:00",
        "23:00"
      ],
      "1": [
        "18:00",
        "23:00"
      ],
      "2": [
        "18:00",
        "23:00"
      ],
      "3": [
        "18:00",
        "23:00"
      ],
      "4": [
        "18:00",
        "23:00"
      ],
      "5": [
        "18:00",
        "23:00"
      ],
      "6": [
        "18:00",
        "23:00"
      ]
    },
    "datasEspeciais": {},
    "pausa": {
      "ativo": false,
      "motivo": ""
    },
    "pagamentos": [
      "Pix",
      "Dinheiro",
      "Cartão de crédito",
      "Cartão de débito"
    ],
    "pix": {
      "chave": "",
      "nomeRecebedor": "",
      "cidade": "PACATUBA"
    },
    "taxaEntrega": null,
    "permiteRetirada": true
  },
  "avisos": {
    "importante": "",
    "info": "Funcionamos das 18h às 23h. Pagamento no Pix: a chave é enviada pelo WhatsApp, e o comprovante deve ser mandado por lá."
  },
  "listas": {
    "pizzasTradicionais": {
      "nome": "Pizzas tradicionais (G) — R$ 25",
      "itens": [
        {
          "nome": "Calabresa",
          "desc": "Molho de tomate, mussarela, calabresa, cebola e orégano.",
          "extra": 25,
        },
        {
          "nome": "Portuguesa",
          "desc": "Molho de tomate, mussarela, presunto, ovo, cebola e orégano.",
          "extra": 25,
        },
        {
          "nome": "Mussarela",
          "desc": "Molho de tomate, mussarela, tomate e orégano.",
          "extra": 25,
        },
        {
          "nome": "2 Queijos",
          "desc": "Molho de tomate, mussarela, catupiry e orégano.",
          "extra": 25,
        },
        {
          "nome": "3 Queijos",
          "desc": "Molho de tomate, mussarela, catupiry, cheddar e orégano.",
          "extra": 25,
        },
        {
          "nome": "Calamista",
          "desc": "Mussarela, calabresa, presunto, cebola e orégano.",
          "extra": 25,
        },
        {
          "nome": "Bacon",
          "desc": "Molho de tomate, mussarela, bacon, cebola e orégano.",
          "extra": 25,
        },
        {
          "nome": "Calabresa c/ Catupiry",
          "desc": "Molho de tomate, mussarela, calabresa, catupiry, cebola e orégano.",
          "extra": 25,
        },
        {
          "nome": "Calacheddar",
          "desc": "Molho de tomate, mussarela, calabresa, cheddar, cebola e orégano.",
          "extra": 25,
        }
      ]
    },
    "pizzasEspeciais": {
      "nome": "Pizzas especiais (G) — R$ 35",
      "itens": [
        {
          "nome": "Frango c/ Catupiry",
          "desc": "Molho de tomate, mussarela, frango, catupiry, tomate, cebola, azeitona, milho e orégano.",
          "extra": 35,
        },
        {
          "nome": "Frango c/ Calabresa",
          "desc": "Molho de tomate, mussarela, frango, calabresa, catupiry, tomate, cebola, azeitona, milho e orégano.",
          "extra": 35,
        },
        {
          "nome": "Frango c/ Bacon",
          "desc": "Molho de tomate, mussarela, frango, bacon, catupiry, tomate, cebola, azeitona, milho e orégano.",
          "extra": 35,
        },
        {
          "nome": "Carne do Sol",
          "desc": "Molho de tomate, mussarela, carne do sol, tomate, cebola, azeitona, milho e orégano.",
          "extra": 35,
        },
        {
          "nome": "Bacon c/ Cheddar",
          "desc": "Molho de tomate, mussarela, bacon, cheddar, tomate, cebola, azeitona, milho e orégano.",
          "extra": 35,
        },
        {
          "nome": "Chocolate",
          "desc": "Chocolate e M&Ms.",
          "extra": 35,
        },
        {
          "nome": "À Moda da Casa",
          "desc": "Molho de tomate, mussarela, presunto, frango, tomate, cebola, azeitona, milho e orégano.",
          "extra": 35,
        },
        {
          "nome": "À Moda do Chef",
          "desc": "Molho de tomate, mussarela, carne do sol, calabresa, tomate, cebola, azeitona, milho e orégano.",
          "extra": 35,
        },
        {
          "nome": "Super Mista",
          "desc": "Molho de tomate, mussarela, presunto, calabresa, bacon, ovo, tomate, cebola, azeitona, milho e orégano.",
          "extra": 35,
        },
        {
          "nome": "Super Portuguesa",
          "extra": 35,
        }
      ]
    },
    "refri1l": {
      "nome": "Refrigerante 1L (combos)",
      "itens": [
        {
          "nome": "Pepsi 1L"
        },
        {
          "nome": "Guaraná Antarctica 1L"
        }
      ]
    },
    "pao15": {
      "nome": "Pão — hambúrguer de R$ 15",
      "itens": [
        {
          "nome": "Pão bola"
        },
        {
          "nome": "Pão árabe",
          "extra": 3
        }
      ]
    },
    "pao18": {
      "nome": "Pão — hambúrguer de R$ 18",
      "itens": [
        {
          "nome": "Pão bola"
        },
        {
          "nome": "Pão árabe",
          "extra": 4
        }
      ]
    },
    "pao19": {
      "nome": "Pão — hambúrguer de R$ 19",
      "itens": [
        {
          "nome": "Pão bola"
        },
        {
          "nome": "Pão árabe",
          "extra": 6
        }
      ]
    },
    "tamPastel8": {
      "nome": "Tamanho — pastel de R$ 8",
      "itens": [
        {
          "nome": "Pequeno"
        },
        {
          "nome": "Grande",
          "extra": 7
        }
      ]
    },
    "tamPastel10": {
      "nome": "Tamanho — pastel de R$ 10",
      "itens": [
        {
          "nome": "Pequeno"
        },
        {
          "nome": "Grande",
          "extra": 10
        }
      ]
    },
    "acrescimos": {
      "nome": "Acréscimos",
      "itens": [
        {
          "nome": "Cebola caramelizada",
          "extra": 3
        },
        {
          "nome": "Ovo",
          "extra": 3
        },
        {
          "nome": "Calabresa",
          "extra": 3
        },
        {
          "nome": "Bacon",
          "extra": 3
        },
        {
          "nome": "Queijo",
          "extra": 3
        },
        {
          "nome": "Cheddar",
          "extra": 3
        }
      ]
    },
    "sabSuco": {
      "nome": "Sabores de suco",
      "itens": [
        {
          "nome": "Manga"
        },
        {
          "nome": "Goiaba"
        },
        {
          "nome": "Maracujá"
        },
        {
          "nome": "Graviola"
        },
        {
          "nome": "Cajá"
        },
        {
          "nome": "Morango"
        }
      ]
    },
    "sabVitamina": {
      "nome": "Sabores de vitamina",
      "itens": [
        {
          "nome": "Manga"
        },
        {
          "nome": "Goiaba"
        },
        {
          "nome": "Maracujá"
        },
        {
          "nome": "Graviola"
        },
        {
          "nome": "Cajá"
        },
        {
          "nome": "Morango"
        }
      ]
    },
    "tamSuco": {
      "nome": "Tamanho do suco",
      "itens": [
        {
          "nome": "Copo"
        },
        {
          "nome": "Jarra",
          "extra": 7
        }
      ]
    },
    "tamVitamina": {
      "nome": "Tamanho da vitamina",
      "itens": [
        {
          "nome": "Copo"
        },
        {
          "nome": "Jarra",
          "extra": 10
        }
      ]
    },
    "batatas": {
      "nome": "Batata-frita (porção 300 g)",
      "itens": [
        {
          "nome": "Batata simples",
          "extra": 15,
          "foto": "img/batata.jpg"
        },
        {
          "nome": "Batata c/ cheddar",
          "extra": 17,
          "foto": "img/batata.jpg"
        },
        {
          "nome": "Batata c/ cheddar e calabresa",
          "extra": 20,
          "foto": "img/batata.jpg"
        },
        {
          "nome": "Batata c/ cheddar e bacon",
          "extra": 20,
          "foto": "img/batata.jpg"
        }
      ]
    }
  },
  "categorias": [
    {
      "id": "promocoes",
      "nome": "Promoções",
      "desc": "Combos com pizzas grandes (G). Escolha os sabores de cada pizza.",
      "produtos": [
        {
          "id": "combo-3-pizzas",
          "nome": "3 Pizzas (G)",
          "desc": "3 pizzas grandes nos sabores de R$ 25,00.",
          "preco": 60,
          "foto": "img/promo-3-pizzas.jpg",
          "grupos": [
            {
              "lista": "pizzasTradicionais",
              "nome": "1ª pizza",
              "min": 1,
              "max": 1,
              "semExtra": true
            },
            {
              "lista": "pizzasTradicionais",
              "nome": "2ª pizza",
              "min": 1,
              "max": 1,
              "semExtra": true
            },
            {
              "lista": "pizzasTradicionais",
              "nome": "3ª pizza",
              "min": 1,
              "max": 1,
              "semExtra": true
            }
          ]
        },
        {
          "id": "combo-2-pizzas-refri",
          "nome": "2 Pizzas (G) + Refrigerante 1L",
          "desc": "2 pizzas grandes nos sabores de R$ 25,00 + 1 refrigerante 1L (Pepsi ou Guaraná).",
          "preco": 50,
          "foto": "img/promo-2-pizzas-refri.jpg",
          "grupos": [
            {
              "lista": "pizzasTradicionais",
              "nome": "1ª pizza",
              "min": 1,
              "max": 1,
              "semExtra": true
            },
            {
              "lista": "pizzasTradicionais",
              "nome": "2ª pizza",
              "min": 1,
              "max": 1,
              "semExtra": true
            },
            {
              "lista": "refri1l",
              "nome": "Refrigerante",
              "min": 1,
              "max": 1,
              "semExtra": true
            }
          ]
        },
        {
          "id": "combo-1-pizza-refri",
          "nome": "1 Pizza especial (G) + Refrigerante 1L",
          "desc": "1 pizza grande nos sabores de R$ 35,00 + 1 refrigerante 1L (Pepsi ou Guaraná).",
          "preco": 40,
          "foto": "img/promo-1-pizza-refri.jpg",
          "grupos": [
            {
              "lista": "pizzasEspeciais",
              "nome": "Pizza",
              "min": 1,
              "max": 1,
              "semExtra": true
            },
            {
              "lista": "refri1l",
              "nome": "Refrigerante",
              "min": 1,
              "max": 1,
              "semExtra": true
            }
          ]
        }
      ]
    },
    {
      "id": "pizzas-tradicionais",
      "nome": "Pizzas tradicionais (G) — R$ 25",
      "lista": "pizzasTradicionais"
    },
    {
      "id": "pizzas-especiais",
      "nome": "Pizzas especiais (G) — R$ 35",
      "lista": "pizzasEspeciais"
    },
    {
      "id": "hamburgueres",
      "nome": "Hambúrgueres",
      "desc": "Escolha o pão: bola ou árabe. Acréscimos a R$ 3,00 cada.",
      "produtos": [
        {
          "id": "hb-bauru",
          "nome": "Bauru",
          "desc": "Carne artesanal, ovo, queijo, presunto, alface, tomate e molho especial.",
          "preco": 15,
          "foto": "img/hamburguer.jpg",
          "grupos": [
            {
              "lista": "pao15",
              "nome": "Pão",
              "min": 1,
              "max": 1
            },
            {
              "lista": "acrescimos",
              "nome": "Acréscimos",
              "min": 0,
              "max": 6
            }
          ]
        },
        {
          "id": "hb-x-burguer",
          "nome": "X-Burguer",
          "desc": "Carne artesanal, queijo, presunto, alface, tomate e molho especial.",
          "preco": 15,
          "foto": "img/hamburguer.jpg",
          "grupos": [
            {
              "lista": "pao15",
              "nome": "Pão",
              "min": 1,
              "max": 1
            },
            {
              "lista": "acrescimos",
              "nome": "Acréscimos",
              "min": 0,
              "max": 6
            }
          ]
        },
        {
          "id": "hb-x-bacon",
          "nome": "X-Bacon",
          "desc": "Carne artesanal, queijo, bacon, alface, tomate e molho especial.",
          "preco": 15,
          "foto": "img/hamburguer.jpg",
          "grupos": [
            {
              "lista": "pao15",
              "nome": "Pão",
              "min": 1,
              "max": 1
            },
            {
              "lista": "acrescimos",
              "nome": "Acréscimos",
              "min": 0,
              "max": 6
            }
          ]
        },
        {
          "id": "hb-x-calabresa",
          "nome": "X-Calabresa",
          "desc": "Carne artesanal, queijo, calabresa, alface, tomate e molho especial.",
          "preco": 15,
          "foto": "img/hamburguer.jpg",
          "grupos": [
            {
              "lista": "pao15",
              "nome": "Pão",
              "min": 1,
              "max": 1
            },
            {
              "lista": "acrescimos",
              "nome": "Acréscimos",
              "min": 0,
              "max": 6
            }
          ]
        },
        {
          "id": "hb-x-frango",
          "nome": "X-Frango",
          "desc": "Frango, queijo, alface, tomate e molho especial.",
          "preco": 18,
          "foto": "img/hamburguer.jpg",
          "grupos": [
            {
              "lista": "pao18",
              "nome": "Pão",
              "min": 1,
              "max": 1
            },
            {
              "lista": "acrescimos",
              "nome": "Acréscimos",
              "min": 0,
              "max": 6
            }
          ]
        },
        {
          "id": "hb-x-carne-do-sol",
          "nome": "X-Carne do Sol",
          "desc": "Carne do sol, queijo, alface, tomate e molho especial.",
          "preco": 18,
          "foto": "img/hamburguer.jpg",
          "grupos": [
            {
              "lista": "pao18",
              "nome": "Pão",
              "min": 1,
              "max": 1
            },
            {
              "lista": "acrescimos",
              "nome": "Acréscimos",
              "min": 0,
              "max": 6
            }
          ]
        },
        {
          "id": "hb-big-burguer",
          "nome": "Big Burguer",
          "desc": "Carne artesanal, ovo, bacon, queijo, alface, tomate e molho especial.",
          "preco": 19,
          "foto": "img/hamburguer.jpg",
          "grupos": [
            {
              "lista": "pao19",
              "nome": "Pão",
              "min": 1,
              "max": 1
            },
            {
              "lista": "acrescimos",
              "nome": "Acréscimos",
              "min": 0,
              "max": 6
            }
          ]
        },
        {
          "id": "hb-burguer-da-casa",
          "nome": "Burguer da Casa",
          "desc": "Carne artesanal, queijo, bacon, frango, alface, tomate e molho especial.",
          "preco": 19,
          "foto": "img/hamburguer.jpg",
          "grupos": [
            {
              "lista": "pao19",
              "nome": "Pão",
              "min": 1,
              "max": 1
            },
            {
              "lista": "acrescimos",
              "nome": "Acréscimos",
              "min": 0,
              "max": 6
            }
          ]
        }
      ]
    },
    {
      "id": "pasteis",
      "nome": "Pastéis",
      "desc": "Pequeno ou grande.",
      "produtos": [
        {
          "id": "pastel-queijo",
          "nome": "Pastel de Queijo",
          "desc": "Queijo.",
          "preco": 8,
          "foto": "img/pastel.jpg",
          "grupos": [
            {
              "lista": "tamPastel8",
              "nome": "Tamanho",
              "min": 1,
              "max": 1
            }
          ]
        },
        {
          "id": "pastel-misto",
          "nome": "Pastel de Misto",
          "desc": "Queijo e presunto.",
          "preco": 8,
          "foto": "img/pastel.jpg",
          "grupos": [
            {
              "lista": "tamPastel8",
              "nome": "Tamanho",
              "min": 1,
              "max": 1
            }
          ]
        },
        {
          "id": "pastel-calabresa",
          "nome": "Pastel de Calabresa",
          "desc": "Queijo e calabresa.",
          "preco": 8,
          "foto": "img/pastel.jpg",
          "grupos": [
            {
              "lista": "tamPastel8",
              "nome": "Tamanho",
              "min": 1,
              "max": 1
            }
          ]
        },
        {
          "id": "pastel-bacon",
          "nome": "Pastel de Bacon",
          "desc": "Queijo e bacon.",
          "preco": 8,
          "foto": "img/pastel.jpg",
          "grupos": [
            {
              "lista": "tamPastel8",
              "nome": "Tamanho",
              "min": 1,
              "max": 1
            }
          ]
        },
        {
          "id": "pastel-portuguesa",
          "nome": "Pastel de Portuguesa",
          "desc": "Queijo, presunto, ovo, milho e orégano.",
          "preco": 10,
          "foto": "img/pastel.jpg",
          "grupos": [
            {
              "lista": "tamPastel10",
              "nome": "Tamanho",
              "min": 1,
              "max": 1
            }
          ]
        },
        {
          "id": "pastel-mistao",
          "nome": "Pastel de Mistão",
          "desc": "Queijo, presunto, frango, calabresa, bacon e milho.",
          "preco": 10,
          "foto": "img/pastel.jpg",
          "grupos": [
            {
              "lista": "tamPastel10",
              "nome": "Tamanho",
              "min": 1,
              "max": 1
            }
          ]
        },
        {
          "id": "pastel-frango",
          "nome": "Pastel de Frango",
          "desc": "Queijo, frango e milho.",
          "preco": 10,
          "foto": "img/pastel.jpg",
          "grupos": [
            {
              "lista": "tamPastel10",
              "nome": "Tamanho",
              "min": 1,
              "max": 1
            }
          ]
        },
        {
          "id": "pastel-frango-catupiry",
          "nome": "Pastel de Frango Catupiry",
          "desc": "Queijo, frango, catupiry e milho.",
          "preco": 10,
          "foto": "img/pastel.jpg",
          "grupos": [
            {
              "lista": "tamPastel10",
              "nome": "Tamanho",
              "min": 1,
              "max": 1
            }
          ]
        },
        {
          "id": "pastel-carne-do-sol",
          "nome": "Pastel de Carne do Sol",
          "desc": "Queijo, carne do sol e milho.",
          "preco": 10,
          "foto": "img/pastel.jpg",
          "grupos": [
            {
              "lista": "tamPastel10",
              "nome": "Tamanho",
              "min": 1,
              "max": 1
            }
          ]
        },
        {
          "id": "pastel-chocolate",
          "nome": "Pastel de Chocolate",
          "desc": "Chocolate e M&M's.",
          "preco": 10,
          "foto": "img/pastel.jpg",
          "grupos": [
            {
              "lista": "tamPastel10",
              "nome": "Tamanho",
              "min": 1,
              "max": 1
            }
          ]
        }
      ]
    },
    {
      "id": "bebidas",
      "nome": "Sucos e vitaminas",
      "desc": "Copo ou jarra.",
      "produtos": [
        {
          "id": "suco",
          "nome": "Suco",
          "desc": "Manga, goiaba, maracujá, graviola, cajá ou morango. Copo R$ 7,00 · Jarra R$ 14,00.",
          "preco": 7,
          "foto": "img/suco.jpg",
          "grupos": [
            {
              "lista": "sabSuco",
              "nome": "Sabor",
              "min": 1,
              "max": 1
            },
            {
              "lista": "tamSuco",
              "nome": "Tamanho",
              "min": 1,
              "max": 1
            }
          ]
        },
        {
          "id": "vitamina",
          "nome": "Vitamina",
          "desc": "Manga, goiaba, maracujá, graviola, morango ou cajá. Copo R$ 10,00 · Jarra R$ 20,00.",
          "preco": 10,
          "foto": "img/vitamina.jpg",
          "grupos": [
            {
              "lista": "sabVitamina",
              "nome": "Sabor",
              "min": 1,
              "max": 1
            },
            {
              "lista": "tamVitamina",
              "nome": "Tamanho",
              "min": 1,
              "max": 1
            }
          ]
        }
      ]
    },
    {
      "id": "batata-frita",
      "nome": "Batata-frita (porção 300 g)",
      "lista": "batatas"
    }
  ]
};
