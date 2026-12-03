/* Funções usadas pela API de produtos e de fotos. */
import { getStore } from "@netlify/blobs";
import { getUser } from "@netlify/identity";

export const loja = nome => getStore({ name: nome, consistency: "strong" });

export function resposta(dados, status = 200, cabecalhos = {}) {
  return Response.json(dados, { status, headers: { "Cache-Control": "no-store", ...cabecalhos } });
}

export const erro = (mensagem, status) => resposta({ erro: mensagem }, status);

/* Devolve null se a requisição pode alterar dados; senão, a resposta de recusa. */
export async function recusar(req) {
  // Só aceita alterações vindas do próprio site (proteção contra CSRF).
  if (req.headers.get("origin") !== new URL(req.url).origin) return erro("Origem não permitida.", 403);
  const usuario = await getUser();
  if (!usuario) return erro("Entre com seu e-mail e senha.", 401);
  if (!(usuario.roles || []).includes("admin")) return erro("Sua conta não tem permissão para alterar produtos.", 403);
  return null;
}
