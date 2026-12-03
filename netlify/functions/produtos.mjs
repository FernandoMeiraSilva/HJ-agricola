/* API de produtos.
   GET  /api/produtos  -> público. { produtos: [...] } ou { produtos: null } se nada foi salvo ainda.
   POST /api/produtos  -> só admin. { acao: "salvar" | "excluir", produto | id, inicial }  */
import { loja, resposta, erro, recusar } from "../lib/comum.mjs";

const CHAVE = "lista";
const FOTO_ENVIADA = /^\/api\/foto\/[a-f0-9-]{36}\.(jpg|png|webp)$/;
const FOTO_DO_SITE = /^fotos\/[\w-]+\.(jpg|jpeg|png|webp)$/i;
const ID = /^[a-z0-9-]{1,80}$/;

const texto = (valor, max) => (typeof valor === "string" ? valor.trim().slice(0, max) : "");

function criarId(nome) {
  return nome.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "produto";
}

/* Confere e limpa os campos. Devolve null se faltar algo obrigatório. */
function limpar(p) {
  if (!p || typeof p !== "object") return null;
  const nome = texto(p.nome, 120);
  const categoria = texto(p.categoria, 40);
  if (!nome || !/^[a-z0-9-]+$/.test(categoria)) return null;
  const foto = texto(p.foto, 200);
  return {
    id: ID.test(p.id || "") ? p.id : "",
    nome,
    categoria,
    foto: FOTO_ENVIADA.test(foto) || FOTO_DO_SITE.test(foto) ? foto : "",
    resumo: texto(p.resumo, 200),
    ficha: (Array.isArray(p.ficha) ? p.ficha : []).map(f => texto(f, 160)).filter(Boolean).slice(0, 30),
    destaque: p.destaque === true
  };
}

async function apagarFotoSemUso(foto, lista) {
  if (FOTO_ENVIADA.test(foto) && !lista.some(p => p.foto === foto)) {
    await loja("fotos").delete(foto.split("/").pop());
  }
}

export default async req => {
  const dados = loja("catalogo");

  if (req.method === "GET") {
    const lista = await dados.get(CHAVE, { type: "json" });
    // Guarda por 60 s na rede do Netlify para gastar menos créditos.
    return resposta({ produtos: lista }, 200, {
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Netlify-CDN-Cache-Control": "public, max-age=60"
    });
  }

  if (req.method !== "POST") return erro("Método não permitido.", 405);
  const recusa = await recusar(req);
  if (recusa) return recusa;

  const corpo = await req.json().catch(() => null);
  if (!corpo) return erro("Dados inválidos.", 400);

  const atual = await dados.getWithMetadata(CHAVE, { type: "json" });
  // No primeiro salvamento, a lista começa com os produtos que já estavam no site.
  const lista = atual ? atual.data
    : (Array.isArray(corpo.inicial) ? corpo.inicial : []).slice(0, 500).map(limpar).filter(p => p && p.id);

  let fotoAntiga = "";

  if (corpo.acao === "salvar") {
    const produto = limpar(corpo.produto);
    if (!produto) return erro("Preencha o nome e a categoria.", 400);
    if (produto.id) {
      const posicao = lista.findIndex(p => p.id === produto.id);
      if (posicao < 0) return erro("Esse produto não existe mais. Atualize a página.", 404);
      fotoAntiga = lista[posicao].foto;
      lista[posicao] = produto;
    } else {
      if (lista.length >= 500) return erro("Limite de 500 produtos atingido.", 400);
      const base = criarId(produto.nome);
      let id = base;
      for (let n = 2; lista.some(p => p.id === id); n++) id = base + "-" + n;
      lista.unshift({ ...produto, id });
    }
  } else if (corpo.acao === "excluir") {
    const posicao = lista.findIndex(p => p.id === corpo.id);
    if (posicao < 0) return erro("Esse produto não existe mais. Atualize a página.", 404);
    fotoAntiga = lista[posicao].foto;
    lista.splice(posicao, 1);
  } else {
    return erro("Ação desconhecida.", 400);
  }

  // Não sobrescreve se alguém salvou ao mesmo tempo.
  const gravacao = await dados.setJSON(CHAVE, lista, atual ? { onlyIfMatch: atual.etag } : { onlyIfNew: true });
  if (gravacao && gravacao.modified === false) {
    return erro("A lista mudou enquanto você salvava. Atualize a página e tente de novo.", 409);
  }
  await apagarFotoSemUso(fotoAntiga, lista);
  return resposta({ produtos: lista });
};

export const config = { path: "/api/produtos" };
