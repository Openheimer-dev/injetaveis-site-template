// ============================================================================
//  ARQUIVO CENTRAL DE CUSTOMIZAÇÃO — Nácar
// ----------------------------------------------------------------------------
//  Tudo o que é específico da marca/cliente/negócio fica AQUI:
//  nome, textos, cores, contatos, serviços (procedimentos e etapas), FAQ,
//  navegação e caminhos/dimensões das imagens.
//
//  Convenções:
//  • Textos com *asteriscos* viram itálico da fonte display (ex.: "*você*").
//  • Trechos entre [COLCHETES] são placeholders visíveis: troque pelos dados
//    reais antes de publicar. O template NÃO inventa registro profissional,
//    preços, prazos, números, depoimentos, antes/depois nem promessa de
//    resultado (área de saúde).
//  • As imagens ficam em /public/images e são lidas de `config.imagens` ou
//    dos itens que apontam para elas (sempre via objeto de imagem).
//  • Cores: os valores abaixo são aplicados como variáveis CSS ao carregar.
// ============================================================================

export const config = {
  // ------------------------------------------------------------------ Marca
  marca: {
    nome: 'Nácar',
    palavraGigante: 'NÁCAR',
    tagline: 'Estética injetável, feita com escuta.',
    // Usado em <title>, meta description e Open Graph
    tituloPagina: 'Nácar — Estética injetável, feita com escuta',
    descricaoSeo:
      'Nácar é um espaço de estética injetável conduzido com escuta e avaliação individual: toxina botulínica, preenchimento, bioestimuladores e skinbooster. Conteúdo informativo, sem promessa de resultado.',
    urlPublica: '', // ex.: "https://www.sua-clinica.com.br" (usado no canonical/OG)
    ogImagem: '/images/og-cover.jpg',
    favicon: '/favicon.svg',
  },

  // ------------------------------------------------------------------ Cores
  // Paleta Nácar: terrosa e editorial, com vinho profundo como acento.
  cores: {
    osso: '#F3EDE3', // fundo padrão
    papel: '#FAF6EF', // superfícies elevadas
    areia: '#E4D7C5', // fundo alternativo
    argila: '#D9B8A6', // painel 04 / washes
    vinho: '#5A1F2A', // acento principal
    tinta: '#1B1413', // texto e fundos escuros
    champanhe: '#C7A467', // só traço/brilho/detalhe (nunca texto pequeno em fundo claro)
  },

  // --------------------------------------------------------------- SEO / OG
  seo: {
    locale: 'pt_BR',
  },

  // ------------------------------------------------------------- Navegação
  // Ordem dos links no cabeçalho (desktop) e no menu (mobile).
  navegacao: [
    { rotulo: 'Sobre', href: '#sobre' },
    { rotulo: 'Procedimentos', href: '#procedimentos' },
    { rotulo: 'Consulta', href: '#consulta' },
    { rotulo: 'Profissional', href: '#profissional' },
    { rotulo: 'Espaço', href: '#espaco' },
    { rotulo: 'Dúvidas', href: '#duvidas' },
  ],

  // Chamada principal (cabeçalho, menu mobile, herói) — sempre leva ao contato.
  ctaAgendar: {
    rotulo: 'Agendar avaliação',
    href: '#contato',
  },

  // Interruptores técnicos de movimento (desligar aqui não exige mexer no código)
  efeitos: {
    gota3d: true, // gota líquida em Three.js no hero (desktop, sem reduce, com WebGL)
    lenis: true, // rolagem suave no desktop
  },

  // ------------------------------------------------------------------ HERO
  hero: {
    kicker: 'Estética injetável',
    cidade: '[CIDADE]',
    // Cada item do array é uma linha do título; *asteriscos* = itálico
    headlineLinhas: ['Feito para continuar', 'sendo *você*.'],
    paragrafo:
      'Toxina botulínica, preenchimento, bioestimuladores e skinbooster com avaliação individual, conversa honesta e respeito ao que já é seu.',
    ctaSecundario: { rotulo: 'Conhecer os procedimentos', href: '#procedimentos' },
    aviso: 'Cada procedimento exige avaliação individual.',
    indicadorRolagem: 'Role para descobrir',
    // Texto alternativo e legenda da imagem da gota (usada como fallback/estática)
    imagem: {
      rotuloAcessivel: 'Gota perolada de sérum',
      legenda: 'Imagem ilustrativa — gota de sérum.',
    },
  },

  // ----------------------------------------------------------------- SOBRE
  sobre: {
    indice: '01',
    rotulo: 'Sobre',
    headlineLinhas: ['Beleza não se impõe.', '*Se reconhece*.'],
    paragrafos: [
      'Nácar nasce de uma ideia simples: estética injetável não deveria apagar traços, e sim devolver a você a vontade de se olhar com calma. O nome vem da madrepérola — a camada que faz a pérola mudar de cor conforme a luz. É assim que entendemos cada rosto: único, mutável e cheio de camadas.',
      'Por isso, aqui nenhum procedimento começa pela agulha. Começa pela escuta. Entendemos sua história, o que te incomoda e o que você quer preservar antes de falar em qualquer conduta.',
    ],
    principios: [
      {
        titulo: 'Escuta',
        texto: 'Entender o que você quer — e o que quer manter — antes de qualquer indicação.',
      },
      {
        titulo: 'Individualidade',
        texto: 'Cada rosto tem anatomia, expressão e história próprias. Não existe receita pronta.',
      },
      {
        titulo: 'Transparência',
        texto: 'O que é recomendado, o que não é e por quê. Sem promessa de resultado.',
      },
      {
        titulo: 'Continuidade',
        texto: 'Acompanhar a evolução com calma e revisar o plano sempre que for necessário.',
      },
    ],
    palavraFundo: 'NÁCAR',
    imagemPrincipal: {
      legenda: 'Imagem ilustrativa — textura, luz e cuidado.',
    },
    imagemSecundaria: {
      legenda: 'Imagem ilustrativa — rotina de cuidado.',
    },
  },

  // ---------------------------------------------------------- PROCEDIMENTOS
  // Ordem dos painéis na travessia horizontal (desktop) e nos cartões (mobile).
  procedimentos: {
    indice: '02',
    rotulo: 'Procedimentos',
    headlineLinhas: ['Quatro procedimentos.', 'Nenhuma *receita pronta*.'],
    aviso: 'Cada procedimento exige avaliação individual. Conteúdo informativo, sem promessa de resultado.',
    dicaTravessia: 'Continue rolando para atravessar',
    rotuloOQueE: 'O que é',
    rotuloConversar: 'O que conversar na avaliação',
    itens: [
      {
        numero: '01',
        nome: 'Toxina botulínica',
        resumo: 'Relaxa temporariamente músculos que marcam linhas de expressão.',
        oQueE:
          'A toxina botulínica é aplicada em pontos específicos para reduzir a força de músculos responsáveis por rugas dinâmicas — aquelas que aparecem ao sorrir, franzir a testa ou erguer as sobrancelhas. O objetivo é suavizar linhas sem apagar a expressão.',
        conversar: [
          'Quais movimentos você quer suavizar e quais quer preservar',
          'Seu histórico de saúde, alergias e procedimentos anteriores',
          'Quantas sessões são necessárias e por quanto tempo o efeito costuma durar',
        ],
        tema: 'osso', // osso | areia | vinho | argila
        imagem: { rotulo: 'Toxina botulínica' },
      },
      {
        numero: '02',
        nome: 'Preenchimento',
        resumo: 'Repõe volume e dá contorno com gel de ácido hialurônico.',
        oQueE:
          'O preenchimento utiliza géis de ácido hialurônico para repor volume em áreas como lábios, maçãs do rosto, sulcos e contorno mandibular. O produto é temporário e absorvido pelo organismo com o passar do tempo; a indicação depende da anatomia e do objetivo de cada pessoa.',
        conversar: [
          'Que área te incomoda e o que você já tentou antes',
          'Seu histórico de alergias, doenças autoimunes ou herpes recorrente',
          'Quanto tempo o efeito pode durar e como é acompanhado',
          'Como reconhecer sinais de intercorrências e onde buscar atendimento',
        ],
        tema: 'areia',
        imagem: { rotulo: 'Preenchimento' },
      },
      {
        numero: '03',
        nome: 'Bioestimuladores',
        resumo: 'Estimulam o próprio organismo a produzir colágeno.',
        oQueE:
          'Bioestimuladores são substâncias injetadas que desencadeiam uma resposta de remodelação e estímulo de colágeno na pele. Costumam ser indicados para flacidez e perda de sustentação, e o resultado aparece de forma gradual, ao longo de semanas ou meses — por isso a avaliação precisa considerar expectativas realistas.',
        conversar: [
          'O que te incomoda: textura, flacidez ou perda de contorno',
          'Doenças de pele, alterações de coagulação e suplementos em uso',
          'Que tipo de produto será usado e quais os cuidados após a aplicação',
          'Qual o prazo esperado para perceber mudanças e como acompanhar',
        ],
        tema: 'vinho',
        imagem: { rotulo: 'Bioestimuladores' },
      },
      {
        numero: '04',
        nome: 'Skinbooster',
        resumo: 'Hidrata e melhora a qualidade da pele de dentro para fora.',
        oQueE:
          'Skinbooster é um protocolo de microinjeções superficiais de ácido hialurônico não reticulado, associado ou não a outros ativos, para hidratar e melhorar a textura da pele. É diferente do preenchimento: não serve para repor volume, e sim para cuidar da qualidade do tecido.',
        conversar: [
          'Sua rotina de cuidados com a pele e o que espera do tratamento',
          'Histórico de alergias, herpes e uso de isotretinoína',
          'Quantas sessões costumam ser sugeridas e o intervalo entre elas',
          'Quais cuidados e sinais devem ser observados depois',
        ],
        tema: 'argila',
        imagem: { rotulo: 'Skinbooster' },
      },
    ],
  },

  // ------------------------------------------------ COMO FUNCIONA A CONSULTA
  consulta: {
    indice: '03',
    rotulo: 'Como funciona a consulta',
    headlineLinhas: ['Uma consulta para', '*entender antes*.'],
    intro: 'Nenhuma aplicação acontece na primeira conversa. Primeiro, entendemos.',
    etapas: [
      {
        numero: '01',
        titulo: 'Escuta',
        texto:
          'Conversamos sobre o que te incomoda, o que você gosta no seu rosto e o que não quer mudar. Sem pressa e sem julgamento.',
        pontos: ['Objetivos e expectativas realistas', 'Rotina, histórico de saúde e procedimentos anteriores'],
        imagem: { rotulo: 'Sala de consulta' },
      },
      {
        numero: '02',
        titulo: 'Avaliação',
        texto:
          'Analisamos pele, expressão e anatomia, levando em conta o que você faz no dia a dia e sua história clínica.',
        pontos: ['Exame visual da pele e das linhas de expressão', 'Contraindicações e cuidados necessários'],
        imagem: { rotulo: 'Avaliação' },
      },
      {
        numero: '03',
        titulo: 'Plano',
        texto:
          'Você recebe uma proposta clara: o que faz sentido, o que pode esperar e o que não está indicado. Sem promessa de resultado.',
        pontos: ['O que está indicado, o que pode esperar e o que não faz sentido agora', 'Cuidados e orientações de cada etapa por escrito'],
        imagem: { rotulo: 'Plano' },
      },
      {
        numero: '04',
        titulo: 'Acompanhamento',
        texto:
          'Depois da aplicação, combinamos retornos para acompanhar a evolução e ajustar o que for necessário.',
        pontos: ['Orientações de cuidado e sinais de atenção', 'Retorno para revisão e próximos passos'],
        imagem: { rotulo: 'Acompanhamento' },
      },
    ],
  },

  // ----------------------------------------------------------- PROFISSIONAL
  // Dados reais SEMPRE entre colchetes até o cliente preencher.
  profissional: {
    indice: '04',
    rotulo: 'Profissional',
    nome: '[NOME DA PROFISSIONAL]',
    cargo: '[CARGO / ESPECIALIDADE]',
    registroRotulo: 'Registro profissional',
    registro: '[REGISTRO PROFISSIONAL]',
    bio: '[BREVE BIOGRAFIA — escreva aqui a trajetória, a formação e o olhar da profissional responsável técnica, em até quatro linhas.]',
    formacaoRotulo: 'Formação',
    formacao: ['[FORMAÇÃO / GRADUAÇÃO]', '[RESIDÊNCIA OU CURSO DE ESPECIALIZAÇÃO]', '[TÍTULOS E SOCIEDADES]'],
    abordagemRotulo: 'Abordagem',
    abordagem:
      'Avaliação cuidadosa, linguagem clara e decisões compartilhadas. Nenhum procedimento é indicado antes de entender o que faz sentido — e o que não faz — para cada pessoa.',
    legenda: 'Imagem ilustrativa — substitua pelo retrato real da profissional.',
    imagem: { rotulo: 'Profissional' },
  },

  // ----------------------------------------------------- GALERIA DO ESPAÇO
  galeria: {
    indice: '05',
    rotulo: 'O espaço',
    headlineLinhas: ['Um lugar para', '*desacelerar*.'],
    texto:
      'Luz suave, materiais naturais e silêncio na medida. O espaço foi pensado para que a consulta — e cada detalhe ao redor dela — aconteça com calma.',
    nota: 'Imagens ilustrativas — substitua pelas fotos reais do espaço.',
    // A ordem aqui é a ordem de leitura, do lightbox e da trilha no mobile.
    itens: [
      { id: 'recepcao', titulo: 'Recepção', descricao: 'Curvas suaves, pedra clara e um banco em vinho para esperar sem pressa.', imagem: { rotulo: 'Recepção' } },
      { id: 'detalhe-01', titulo: 'Detalhes que acalmam', descricao: 'Frascos âmbar, cerâmica fosca e linho: o cuidado também mora nos objetos.', imagem: { rotulo: 'Detalhe da bancada' } },
      { id: 'sala', titulo: 'Sala de procedimento', descricao: 'Maca em tom areia, madeira clara e luz filtrada por cortina de linho.', imagem: { rotulo: 'Sala de procedimento' } },
      { id: 'detalhe-02', titulo: 'Canto de espera', descricao: 'Uma poltrona, uma manta e um copo d\'água. O tempo necessário para respirar.', imagem: { rotulo: 'Canto de espera' } },
      { id: 'lounge', titulo: 'Lounge', descricao: 'Um sofá amplo e pé-direito alto para chegar, trocar ideia e sair com calma.', imagem: { rotulo: 'Lounge' } },
    ],
    rotuloAmpliar: 'Ampliar',
    rotuloFechar: 'Fechar',
    rotuloAnterior: 'Imagem anterior',
    rotuloProxima: 'Próxima imagem',
  },

  // --------------------------------------------------- PERGUNTAS FREQUENTES
  faq: {
    indice: '06',
    rotulo: 'Dúvidas',
    headlineLinhas: ['Perguntas que', 'valem uma *conversa*.'],
    intro: 'Respostas diretas e educativas. Cada caso, porém, só pode ser avaliado individualmente.',
    itens: [
      {
        pergunta: 'Preciso decidir o procedimento antes da consulta?',
        resposta:
          'Não. A consulta existe justamente para isso: entender seu caso, explicar as possibilidades e, se for o caso, indicar o que faz sentido. Se nenhum procedimento for adequado agora, essa também será a orientação.',
      },
      {
        pergunta: 'Qual a diferença entre toxina botulínica, preenchimento, bioestimulador e skinbooster?',
        resposta:
          'A toxina botulínica relaxa temporariamente músculos que formam linhas de expressão; os preenchimentos repõem volume e contorno com gel de ácido hialurônico; os bioestimuladores induzem o organismo a produzir colágeno aos poucos; e o skinbooster é voltado à hidratação e à qualidade da pele. Cada um responde a uma necessidade diferente — e só devem ser combinados quando há indicação.',
      },
      {
        pergunta: 'Todo procedimento estético tem resultado garantido?',
        resposta:
          'Não. A resposta varia de pessoa para pessoa, conforme anatomia, metabolismo, histórico de saúde e cuidados. Por isso não trabalhamos com promessa de resultado: trabalhamos com avaliação individual, técnica e acompanhamento.',
      },
      {
        pergunta: 'Quem pode aplicar esses procedimentos?',
        resposta:
          'Somente profissional habilitado e com registro ativo no conselho de sua área. Aqui, a responsável técnica é [NOME DA PROFISSIONAL] — [REGISTRO PROFISSIONAL], registro que pode ser conferido no site do conselho profissional.',
      },
      {
        pergunta: 'Existem riscos e efeitos indesejados?',
        resposta:
          'Todo procedimento invasivo pode causar efeitos esperados no pós, como vermelhidão, inchaço, dor local e hematomas e, com menos frequência, intercorrências como nódulos, assimetrias, infecções ou reações adversas. Na avaliação, você será informada sobre riscos, cuidados e sinais de alerta. Em caso de dúvida ou sintoma incomum, procure atendimento.',
      },
      {
        pergunta: 'Quantas sessões vou precisar e quanto tempo o efeito dura?',
        resposta:
          'Depende do procedimento, do produto, da área tratada e da sua resposta individual. Nenhum prazo é garantido antes da avaliação; na consulta, explicamos o que é possível esperar, por quanto tempo em média e o que pode influenciar a duração em cada caso.',
      },
      {
        pergunta: 'Posso fazer mais de um procedimento na mesma sessão?',
        resposta:
          'Depende. Às vezes é possível combinar procedimentos com segurança; em outros casos, o mais indicado é espaçar as aplicações para observar a resposta de cada etapa. A decisão é tomada após a avaliação, considerando suas prioridades e seu tempo de recuperação.',
      },
      {
        pergunta: 'Como agendar e quais são os canais de contato?',
        resposta:
          'O agendamento é feito pelo WhatsApp [TELEFONE / WHATSAPP] ou pelo e-mail [E-MAIL]. Atendemos em [ENDEREÇO COMPLETO], no horário [HORÁRIO DE ATENDIMENTO]. Envie sua dúvida e retornaremos dentro do horário de atendimento.',
      },
    ],
  },

  // --------------------------------------------------------------- CONTATO
  // Preencha os dados reais. Enquanto houver [colchetes], os botões levam à
  // própria seção de contato (nenhum link quebrado ou dados inventados).
  contato: {
    indice: '07',
    rotulo: 'Contato',
    headlineLinhas: ['Vamos marcar', 'uma *conversa?*'],
    texto:
      'Avaliação individual, sem compromisso de procedimento. Escolha o canal que preferir — respondemos no horário de atendimento.',
    ctaWhatsapp: 'Chamar no WhatsApp',
    ctaEmail: 'Enviar e-mail',
    dados: [
      { rotulo: 'WhatsApp', valor: '[TELEFONE / WHATSAPP]', href: '[LINK DO WHATSAPP]', tipo: 'whatsapp' },
      { rotulo: 'E-mail', valor: '[E-MAIL]', href: 'mailto:[E-MAIL]', tipo: 'email' },
      { rotulo: 'Endereço', valor: '[ENDEREÇO COMPLETO]' },
      { rotulo: 'Atendimento', valor: '[HORÁRIO DE ATENDIMENTO]' },
    ],
    seloTexto: 'Avaliação individual · Escuta · Critério · Cuidado · ',
  },

  // ---------------------------------------------------------------- RODAPÉ
  rodape: {
    avisoSaude:
      'Este site tem caráter informativo e não substitui uma consulta. Cada procedimento exige avaliação individual e os resultados variam de pessoa para pessoa; não há garantia de resultado. Procedimentos invasivos envolvem riscos.',
    responsavelTecnica: 'Responsável técnica: [NOME DA PROFISSIONAL] — [REGISTRO PROFISSIONAL]',
    cnpj: 'CNPJ [CNPJ]',
    ano: '[ANO]',
    creditoImagens:
      'Imagens ilustrativas criadas para este template — substitua pelas fotos reais do espaço e da profissional.',
    voltarAoTopo: 'Voltar ao topo',
    tituloNavegacao: 'Navegar',
    tituloProcedimentos: 'Procedimentos',
    tituloContato: 'Contato',
  },

  // ============================================================== IMAGENS
  // Cada imagem: base (sem sufixo de largura/extensão), larguras geradas pela
  // otimização (srcset), largura/altura do arquivo mestre e texto alternativo.
  // Os textos alternativos descrevem a cena; a identificação de "imagem
  // ilustrativa" aparece nas legendas e nos documentos.
  imagens: {
    heroGota: {
      base: '/images/hero-gota-fallback',
      larguras: [640, 896],
      largura: 896,
      altura: 1200,
      alt: 'Gota translúcida e perolada de sérum suspensa sobre uma superfície de papel cor osso, iluminada por luz natural suave.',
    },
    sobrePrincipal: {
      base: '/images/sobre-01',
      larguras: [640, 896],
      largura: 896,
      altura: 1200,
      alt: 'Close da pele do ombro e da clavícula de uma mulher com uma gota de sérum cristalino, e tecido vinho desfocado ao fundo.',
    },
    sobreSecundaria: {
      base: '/images/sobre-02',
      larguras: [640, 1200],
      largura: 1200,
      altura: 896,
      alt: 'Natureza-morta sobre bancada de travertino com frasco âmbar sem rótulo, gota de sérum, linho areia e uma pétala vinho.',
    },
    procToxina: {
      base: '/images/proc-toxina',
      larguras: [640, 896],
      largura: 896,
      altura: 1200,
      alt: 'Frasco de vidro transparente sem rótulo e uma seringa estéril dispostos em diagonal sobre placa de travertino bege, com fita de seda vinho.',
    },
    procPreenchimento: {
      base: '/images/proc-preenchimento',
      larguras: [640, 896],
      largura: 896,
      altura: 1200,
      alt: 'Macro de duas gotas cristalinas e espessas de gel translúcido sobre uma forma curva de cerâmica cor de creme, com fundo areia.',
    },
    procBioestimuladores: {
      base: '/images/proc-bioestimuladores',
      larguras: [640, 896],
      largura: 896,
      altura: 1200,
      alt: 'Frasco de vidro âmbar sem rótulo com líquido dourado e microbolhas sobre pedestal de travertino poroso, com tecido vinho desfocado ao fundo.',
    },
    procSkinbooster: {
      base: '/images/proc-skinbooster',
      larguras: [640, 896],
      largura: 896,
      altura: 1200,
      alt: 'Gotas cristalinas de tamanhos variados sobre placa de vidro fosco em tom nude quente, unidas por uma película fina de gel.',
    },
    consulta1: {
      base: '/images/consulta-01',
      larguras: [640, 896],
      largura: 896,
      altura: 1200,
      alt: 'Sala de consulta minimalista com mesa redonda de travertino, duas xícaras de chá, caderno em branco e poltronas em tom areia ao fundo.',
    },
    consulta2: {
      base: '/images/consulta-02',
      larguras: [640, 896],
      largura: 896,
      altura: 1200,
      alt: 'Close de perfil de uma mulher com olhos fechados e expressão serena, pele natural e cabelo preso, sobre fundo osso.',
    },
    consulta3: {
      base: '/images/consulta-03',
      larguras: [640, 896],
      largura: 896,
      altura: 1200,
      alt: 'Mesa de travertino com prancheta de papel em branco, lápis, pequeno espelho de latão e um frasco âmbar desfocado na borda.',
    },
    consulta4: {
      base: '/images/consulta-04',
      larguras: [640, 896],
      largura: 896,
      altura: 1200,
      alt: 'Xícara de vidro âmbar com chá e um fio de vapor, ao lado de um espelho de latão sobre linho osso e um ramo seco vinho.',
    },
    profissional: {
      base: '/images/profissional',
      larguras: [640, 896],
      largura: 896,
      altura: 1200,
      alt: 'Retrato editorial de uma mulher em pose calma, cabelo preso em coque baixo, jaleco branco minimalista sobre blusa de seda areia, diante de parede osso.',
    },
    espacoRecepcao: {
      base: '/images/espaco-recepcao',
      larguras: [640, 1200],
      largura: 1200,
      altura: 896,
      alt: 'Recepção de clínica de estética com balcão curvo em gesso osso, banco de veludo vinho, espelho orgânico de latão e vaso de cerâmica com ramos secos.',
    },
    espacoDetalhe1: {
      base: '/images/espaco-detalhe-01',
      larguras: [640, 1024],
      largura: 1024,
      altura: 1024,
      alt: 'Bancada de travertino com dois frascos de vidro âmbar sem rótulo, pote de cerâmica fosca e toalha de linho dobrada, sob uma sombra diagonal suave.',
    },
    espacoSala: {
      base: '/images/espaco-sala',
      larguras: [640, 896],
      largura: 896,
      altura: 1200,
      alt: 'Sala de procedimento com maca estofada em tom areia, cadeira de madeira clara e palha, bancada de travertino e cortina de linho filtrando a luz.',
    },
    espacoDetalhe2: {
      base: '/images/espaco-detalhe-02',
      larguras: [640, 896],
      largura: 896,
      altura: 1200,
      alt: 'Canto de espera com poltrona de bouclé tom areia, almofada vinho, mesa lateral de pedra bege, copo âmbar e manta de linho osso.',
    },
    espacoLounge: {
      base: '/images/espaco-lounge',
      larguras: [640, 1200],
      largura: 1200,
      altura: 670,
      alt: 'Lounge amplo com sofá modular claro, duas poltronas em tom areia, mesa de centro de travertino com ramos secos, tapete de lã cru, painel curvo iluminado indiretamente e janelas altas com cortina de linho à direita.',
    },
  },
};

export default config;
