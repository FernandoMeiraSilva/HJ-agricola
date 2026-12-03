/* =========================================================
   PRODUTOS  —  TROQUE AQUI
   Itens baseados nas publicações do Instagram @hjagricola.

   Para cada produto:
     id        -> código único, sem espaço nem acento (vai no link)
     nome      -> nome que aparece no site
     categoria -> precisa ser igual a um "id" da lista CATEGORIAS
     foto      -> caminho da foto, ex.: "fotos/rocadeira.jpg"
                  (deixe "" para mostrar um quadro "foto em breve")
     resumo    -> uma frase curta
     ficha     -> lista de itens da ficha técnica (deixe [] para esconder)
     destaque  -> true para aparecer na página inicial
   ========================================================= */

const CATEGORIAS = [
  { id: "tratores",       nome: "Peças para tratores", icone: "🚜" },
  { id: "plantadeiras",   nome: "Plantadeiras",        icone: "🌱" },
  { id: "colheitadeiras", nome: "Colheitadeiras",      icone: "🌾" },
  { id: "pulverizadores", nome: "Pulverizadores",      icone: "💧" },
  { id: "implementos",    nome: "Implementos",         icone: "⚙️" },
  { id: "linha-amarela",  nome: "Linha amarela",       icone: "🏗️" }
];

const PRODUTOS = [
  {
    id: "filtro-motor-valtra-bm",
    nome: "Filtro de Motor Valtra Linha BM",
    categoria: "tratores",
    foto: "",
    resumo: "Filtro de motor para trator Valtra linha BM.",
    ficha: ["Aplicação: trator Valtra linha BM", "Pronta entrega"],
    destaque: true
  },
  {
    id: "filtro-combustivel-valtra-bm",
    nome: "Filtro de Combustível Valtra Linha BM",
    categoria: "tratores",
    foto: "",
    resumo: "Filtro de combustível para trator Valtra linha BM.",
    ficha: ["Aplicação: trator Valtra linha BM", "Pronta entrega"],
    destaque: false
  },
  {
    id: "filtro-ar-valtra-bm",
    nome: "Filtro de Ar Valtra Linha BM",
    categoria: "tratores",
    foto: "",
    resumo: "Filtro de ar para trator Valtra linha BM.",
    ficha: ["Aplicação: trator Valtra linha BM", "Pronta entrega"],
    destaque: true
  },
  {
    id: "filtro-hidraulico-valtra-bm",
    nome: "Filtro Hidráulico Valtra Linha BM",
    categoria: "tratores",
    foto: "",
    resumo: "Filtro hidráulico para trator Valtra linha BM.",
    ficha: ["Aplicação: trator Valtra linha BM", "Pronta entrega"],
    destaque: false
  },
  {
    id: "vidros-tratores",
    nome: "Vidros para Tratores",
    categoria: "tratores",
    foto: "",
    resumo: "Vidros de alta durabilidade para tratores.",
    ficha: [],
    destaque: true
  },
  {
    id: "pecas-tratores",
    nome: "Peças para Tratores (sob consulta)",
    categoria: "tratores",
    foto: "",
    resumo: "Informe o modelo do trator e a peça que precisa.",
    ficha: [],
    destaque: true
  },
  {
    id: "pecas-plantadeiras",
    nome: "Peças para Plantadeiras",
    categoria: "plantadeiras",
    foto: "",
    resumo: "Peças de reposição para as principais marcas.",
    ficha: [],
    destaque: true
  },
  {
    id: "revisao-plantadeiras",
    nome: "Revisão de Peças Programada para Plantadeiras",
    categoria: "plantadeiras",
    foto: "",
    resumo: "Manutenção preventiva para evitar paradas na safra.",
    ficha: [],
    destaque: true
  },
  {
    id: "vidros-colheitadeiras",
    nome: "Vidros para Colheitadeiras",
    categoria: "colheitadeiras",
    foto: "",
    resumo: "Vidros de alta durabilidade para colheitadeiras.",
    ficha: [],
    destaque: false
  },
  {
    id: "pecas-colheitadeiras",
    nome: "Peças para Colheitadeiras (sob consulta)",
    categoria: "colheitadeiras",
    foto: "",
    resumo: "Informe o modelo da máquina e a peça que precisa.",
    ficha: [],
    destaque: false
  },
  {
    id: "pulverizadores",
    nome: "Pulverizadores (sob consulta)",
    categoria: "pulverizadores",
    foto: "",
    resumo: "Fale com a gente sobre o que você precisa.",
    ficha: [],
    destaque: false
  },
  {
    id: "implementos",
    nome: "Implementos (sob consulta)",
    categoria: "implementos",
    foto: "",
    resumo: "Fale com a gente sobre o que você precisa.",
    ficha: [],
    destaque: false
  },
  {
    id: "vidros-linha-amarela",
    nome: "Vidros para Linha Amarela",
    categoria: "linha-amarela",
    foto: "",
    resumo: "Vidros de alta durabilidade para máquinas da linha amarela.",
    ficha: [],
    destaque: false
  }
];
