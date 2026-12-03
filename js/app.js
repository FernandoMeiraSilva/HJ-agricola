/* Lógica do site. Não precisa mexer aqui para trocar produtos ou número. */

function linkWhatsApp(mensagem) {
  return "https://wa.me/" + LOJA.whatsapp + "?text=" + encodeURIComponent(mensagem);
}

function nomeCategoria(id) {
  const c = CATEGORIAS.find(c => c.id === id);
  return c ? c.nome : "";
}

function urlProduto(p) {
  return "produto.html?id=" + encodeURIComponent(p.id);
}

function urlAbsoluta(caminho) {
  return new URL(caminho, location.href).href;
}

function mensagemProduto(p) {
  return "Olá! Tenho interesse neste produto e gostaria de um orçamento:\n\n" +
    "*" + p.nome + "*\n" +
    "Categoria: " + nomeCategoria(p.categoria) + "\n" +
    "Link: " + urlAbsoluta(urlProduto(p));
}

function escapar(t) {
  return String(t).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function htmlFoto(p, classe) {
  if (p.foto) {
    return '<img class="' + classe + '" src="' + escapar(p.foto) + '" alt="' + escapar(p.nome) + '" loading="lazy">';
  }
  const cat = CATEGORIAS.find(c => c.id === p.categoria);
  return '<div class="' + classe + ' foto-exemplo" role="img" aria-label="Foto em breve">' +
    '<span class="foto-icone">' + (cat ? cat.icone : "📦") + '</span>' +
    '<span class="foto-aviso">Foto em breve</span></div>';
}

function htmlCard(p) {
  return '<a class="card" href="' + urlProduto(p) + '">' +
    htmlFoto(p, "card-foto") +
    '<div class="card-corpo">' +
      '<span class="card-cat">' + escapar(nomeCategoria(p.categoria)) + '</span>' +
      '<h3>' + escapar(p.nome) + '</h3>' +
      '<p>' + escapar(p.resumo) + '</p>' +
      '<span class="card-link">Ver detalhes →</span>' +
    '</div></a>';
}

/* ---------- partes comuns ---------- */
function montarComum() {
  document.querySelectorAll("[data-loja-nome]").forEach(el => el.textContent = LOJA.nome);
  const topo = document.querySelector(".logo-texto strong");
  if (topo && LOJA.nomeCurto && LOJA.nome.startsWith(LOJA.nomeCurto)) {
    topo.innerHTML = escapar(LOJA.nomeCurto) +
      '<span class="nome-resto">' + escapar(LOJA.nome.slice(LOJA.nomeCurto.length)) + '</span>';
  }
  document.querySelectorAll("[data-loja-slogan]").forEach(el => el.textContent = LOJA.slogan);
  document.querySelectorAll("[data-ano]").forEach(el => el.textContent = new Date().getFullYear());

  const info = document.querySelector("[data-loja-info]");
  if (info) {
    const mapa = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(LOJA.endereco);
    const externo = (url, texto) => '<a target="_blank" rel="noopener" href="' + escapar(url) + '">' + texto + '</a>';
    info.innerHTML = [LOJA.endereco, LOJA.envio, LOJA.horario].filter(Boolean).map(escapar).join("<br>") +
      '<span class="rodape-links">' +
        (LOJA.endereco ? externo(mapa, "Ver no mapa") : "") +
        (LOJA.instagram ? externo(LOJA.instagram, "Instagram") : "") +
      '</span>';
  }

  document.querySelectorAll("[data-whats-geral]").forEach(a => {
    a.href = linkWhatsApp(LOJA.mensagemGeral);
    a.target = "_blank";
    a.rel = "noopener";
  });

  // Botão flutuante
  const flut = document.createElement("a");
  flut.className = "whats-flutuante";
  flut.href = linkWhatsApp(LOJA.mensagemGeral);
  flut.target = "_blank";
  flut.rel = "noopener";
  flut.setAttribute("aria-label", "Falar no WhatsApp");
  flut.innerHTML = ICONE_WHATS;
  document.body.appendChild(flut);

  // Menu do celular
  const botaoMenu = document.querySelector(".menu-botao");
  const nav = document.querySelector(".nav");
  if (botaoMenu && nav) {
    botaoMenu.addEventListener("click", () => {
      const aberto = nav.classList.toggle("aberto");
      botaoMenu.setAttribute("aria-expanded", aberto);
    });
  }

  document.title = document.title.replace("{loja}", LOJA.nome);
}

/* ---------- produtos cadastrados no painel ---------- */
/* Troca a lista de js/produtos.js pela que a loja salvou. Se não houver
   nada salvo, ou a busca falhar, o site continua com a lista do arquivo. */
async function carregarProdutos() {
  try {
    const r = await fetch("/api/produtos", { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return;
    const { produtos } = await r.json();
    if (Array.isArray(produtos)) PRODUTOS.splice(0, PRODUTOS.length, ...produtos);
  } catch (e) {
    console.warn("Usando a lista de produtos do arquivo.", e);
  }
}

/* ---------- página inicial ---------- */
function montarInicio() {
  const h = document.getElementById("destaque-titulo");
  if (!h) return;
  h.textContent = LOJA.destaque;
  document.getElementById("destaque-sub").textContent = LOJA.subdestaque;

  document.getElementById("lista-categorias").innerHTML = CATEGORIAS.map(c =>
    '<a class="categoria" href="catalogo.html?cat=' + c.id + '">' +
      '<span class="categoria-icone">' + c.icone + '</span>' +
      '<span>' + escapar(c.nome) + '</span></a>'
  ).join("");

  document.getElementById("lista-marcas").innerHTML =
    LOJA.marcas.map(m => '<li>' + escapar(m) + '</li>').join("");

  document.getElementById("lista-destaques").innerHTML =
    PRODUTOS.filter(p => p.destaque).slice(0, 6).map(htmlCard).join("");
}

/* ---------- catálogo ---------- */
function montarCatalogo() {
  const lista = document.getElementById("lista-produtos");
  if (!lista) return;
  const filtros = document.getElementById("filtros");
  const busca = document.getElementById("busca");
  let atual = new URLSearchParams(location.search).get("cat") || "todos";

  const opcoes = [{ id: "todos", nome: "Todos" }].concat(CATEGORIAS);
  filtros.innerHTML = opcoes.map(c =>
    '<button type="button" class="filtro" data-cat="' + c.id + '">' + escapar(c.nome) + '</button>'
  ).join("");

  function normal(t) { return t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }

  function render() {
    filtros.querySelectorAll(".filtro").forEach(b => {
      const ativo = b.dataset.cat === atual;
      b.classList.toggle("ativo", ativo);
      b.setAttribute("aria-pressed", ativo);
      if (ativo) filtros.scrollLeft = Math.max(0, b.offsetLeft - filtros.offsetLeft - 16);
    });
    const termo = normal(busca.value.trim());
    const itens = PRODUTOS.filter(p =>
      (atual === "todos" || p.categoria === atual) &&
      (!termo || normal(p.nome + " " + p.resumo).includes(termo))
    );
    lista.innerHTML = itens.length
      ? itens.map(htmlCard).join("")
      : '<p class="vazio">Nenhum produto encontrado. Fale com a gente pelo WhatsApp que a gente ajuda.</p>';
    document.getElementById("contagem").textContent =
      itens.length + (itens.length === 1 ? " produto" : " produtos");
  }

  filtros.addEventListener("click", e => {
    const b = e.target.closest(".filtro");
    if (!b) return;
    atual = b.dataset.cat;
    const url = new URL(location.href);
    if (atual === "todos") url.searchParams.delete("cat"); else url.searchParams.set("cat", atual);
    history.replaceState(null, "", url);
    render();
  });
  busca.addEventListener("input", render);
  render();
}

/* ---------- página do produto ---------- */
function montarProduto() {
  const area = document.getElementById("produto");
  if (!area) return;
  const id = new URLSearchParams(location.search).get("id");
  const p = PRODUTOS.find(x => x.id === id);

  if (!p) {
    area.innerHTML = '<div class="nao-achou"><h1>Produto não encontrado</h1>' +
      '<p><a class="botao" href="catalogo.html">Ver todos os produtos</a></p></div>';
    return;
  }

  document.title = p.nome + " | " + LOJA.nome;

  area.innerHTML =
    '<nav class="trilha"><a href="index.html">Início</a> › <a href="catalogo.html?cat=' + p.categoria + '">' +
      escapar(nomeCategoria(p.categoria)) + '</a> › <span>' + escapar(p.nome) + '</span></nav>' +
    '<div class="produto-grade">' +
      htmlFoto(p, "produto-foto") +
      '<div class="produto-info">' +
        '<span class="card-cat">' + escapar(nomeCategoria(p.categoria)) + '</span>' +
        '<h1>' + escapar(p.nome) + '</h1>' +
        '<p class="produto-resumo">' + escapar(p.resumo) + '</p>' +
        (p.ficha && p.ficha.length
          ? '<h2>Ficha técnica</h2><ul class="ficha">' + p.ficha.map(f => '<li>' + escapar(f) + '</li>').join("") + '</ul>'
          : '') +
        '<a class="botao botao-whats" target="_blank" rel="noopener" href="' + linkWhatsApp(mensagemProduto(p)) + '">' +
          ICONE_WHATS + '<span>Orçamento pelo WhatsApp</span></a>' +
        '<p class="nota">Você será levado ao WhatsApp com o nome do produto já escrito na mensagem.</p>' +
      '</div>' +
    '</div>';

  const relacionados = PRODUTOS.filter(x => x.categoria === p.categoria && x.id !== p.id).slice(0, 3);
  const secRel = document.getElementById("relacionados");
  if (relacionados.length) {
    secRel.hidden = false;
    document.getElementById("lista-relacionados").innerHTML = relacionados.map(htmlCard).join("");
  }
}

const ICONE_WHATS = '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" fill="currentColor">' +
  '<path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.8-1.6l-.4-.2-3.8 1.2 1.2-3.7-.3-.4c-1.2-1.8-1.8-3.8-1.8-5.9C5.1 9.9 10 5.2 16 5.2s10.9 4.7 10.9 10.6S22 26.4 16 26.4zm6-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.3-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.1 1.1-1.1 2.7s1.2 3.1 1.3 3.3c.2.2 2.3 3.5 5.6 4.9 2.8 1.1 3.3.9 3.9.8.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg>';

/* Links de convite e de nova senha chegam na página inicial: leva ao painel. */
if (/(invite|recovery|confirmation|email_change)_token=/.test(location.hash)) {
  location.replace("admin.html" + location.hash);
}

document.addEventListener("DOMContentLoaded", async () => {
  montarComum();
  await carregarProdutos();
  montarInicio();
  montarCatalogo();
  montarProduto();
});
