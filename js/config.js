/* =========================================================
   CONFIGURAÇÃO DA LOJA  —  TROQUE AQUI
   Este é o único arquivo que precisa ser editado para
   mudar o nome da loja e o número do WhatsApp.
   ========================================================= */

const LOJA = {
  // TROQUE AQUI: nome da loja
  nome: "HJ Agrícola Peças e Implementos",
  nomeCurto: "HJ Agrícola", // aparece no topo do site no celular

  // TROQUE AQUI: frase curta que aparece embaixo do nome
  slogan: "Qualidade e confiança no campo",

  // TROQUE AQUI: número do WhatsApp só com números, com 55 + DDD + número.
  // Exemplo: (34) 99999-1234  ->  "5534999991234"
  whatsapp: "5562981375247",

  // TROQUE AQUI: frase de destaque da página inicial
  destaque: "Máquina parada é prejuízo.",
  subdestaque:
    "Peças e implementos agrícolas com atendimento rápido. Peça seu orçamento pelo WhatsApp.",

  // TROQUE AQUI: informações do rodapé (deixe "" para esconder)
  endereco: "Rua Francisco Fontes, 866, Maracanã, Anápolis-GO, CEP 75040-070",
  envio: "Enviamos para todo o Brasil",
  horario: "",
  instagram: "https://www.instagram.com/hjagricola/",

  // TROQUE AQUI: marcas mostradas na página inicial
  marcas: [
    "Tatu",
    "Momentum",
    "John Deere",
    "Jumil",
    "Vence Tudo",
    "Planti Center",
    "KF",
    "Stara",
    "Baldan",
    "CNH",
  ],

  // Mensagem do botão flutuante (sem produto)
  mensagemGeral: "Olá! Vim pelo site e gostaria de um orçamento.",
};

/* =========================================================
   BANCO DE DADOS NA NUVEM (SUPABASE) — GRATUITO
   Preencha url e anonKey abaixo para que os produtos
   cadastrados apareçam na hora para todos os clientes.
   Veja o passo a passo completo no arquivo LEIA-ME.txt.
   ========================================================= */
const SUPABASE_CONFIG = {
  url: "https://xpxygiwkuzoxnntqywbo.supabase.co",
  anonKey: "sb_publishable_NKi7BGqHhvFS3clZMp4f6w_1RhpVfQX",
};

/* =========================================================
   MODO TESTE LOCAL (usado apenas enquanto o Supabase acima
   estiver vazio). Quando o Supabase for preenchido, o login
   passa a usar o e-mail e senha reais cadastrados lá.
   ========================================================= */
const ADMIN_LOCAL = {
  senhaTeste: "1234",
};
