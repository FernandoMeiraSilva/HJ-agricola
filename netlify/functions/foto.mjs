/* API de fotos.
   POST /api/foto          -> só admin. Corpo = a imagem. Devolve { foto: "/api/foto/<chave>" }.
   GET  /api/foto/<chave>  -> público. */
import { loja, resposta, erro, recusar } from "../lib/comum.mjs";

const LIMITE = 2 * 1024 * 1024; // o painel já reduz a foto antes de enviar
const TIPOS = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const CHAVE = /^[a-f0-9-]{36}\.(jpg|png|webp)$/;

/* Descobre o tipo pelo conteúdo do arquivo, não pelo que o navegador diz. */
function extensao(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  const ascii = (i, j) => String.fromCharCode(...b.slice(i, j));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  return "";
}

export default async (req, context) => {
  const chave = context.params?.chave;

  if (req.method === "GET" && chave) {
    if (!CHAVE.test(chave)) return erro("Foto não encontrada.", 404);
    const arquivo = await loja("fotos").get(chave, { type: "arrayBuffer" });
    if (!arquivo) return erro("Foto não encontrada.", 404);
    return new Response(arquivo, {
      headers: {
        "Content-Type": TIPOS[chave.split(".").pop()],
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
        "Netlify-CDN-Cache-Control": "public, max-age=31536000, durable"
      }
    });
  }

  if (req.method !== "POST" || chave) return erro("Método não permitido.", 405);
  const recusa = await recusar(req);
  if (recusa) return recusa;

  if (Number(req.headers.get("content-length")) > LIMITE) return erro("Foto grande demais.", 413);
  const arquivo = await req.arrayBuffer();
  if (arquivo.byteLength > LIMITE) return erro("Foto grande demais.", 413);
  const ext = extensao(new Uint8Array(arquivo.slice(0, 12)));
  if (!ext) return erro("O arquivo não é uma foto JPG, PNG ou WebP.", 415);

  const nova = crypto.randomUUID() + "." + ext;
  await loja("fotos").set(nova, arquivo);
  return resposta({ foto: "/api/foto/" + nova });
};

export const config = { path: ["/api/foto", "/api/foto/:chave"] };
