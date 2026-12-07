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
  const acoesAdmin = (typeof Dados !== "undefined" && Dados.estaLogadoAdmin())
    ? '<div class="card-admin-acoes">' +
        '<button type="button" class="card-admin-btn" data-admin-editar="' + escapar(p.id) + '">Editar</button>' +
        '<button type="button" class="card-admin-btn perigo" data-admin-excluir="' + escapar(p.id) + '">Excluir</button>' +
      '</div>'
    : "";

  return '<div class="card">' +
    '<a class="card-link-area" href="' + urlProduto(p) + '">' +
      htmlFoto(p, "card-foto") +
      '<div class="card-corpo">' +
        '<span class="card-cat">' + escapar(nomeCategoria(p.categoria)) + '</span>' +
        '<h3>' + escapar(p.nome) + '</h3>' +
        '<p>' + escapar(p.resumo) + '</p>' +
        '<span class="card-link">Ver detalhes →</span>' +
      '</div>' +
    '</a>' +
    acoesAdmin +
  '</div>';
}

/* ---------- partes comuns ---------- */
function montarComum() {
  document.querySelectorAll("[data-loja-nome]").forEach(el => el.textContent = LOJA.nome);
  // No topo, o nome completo some no celular e fica só o nome curto (ver .nome-resto no CSS).
  const topo = document.querySelector(".logo-texto strong");
  if (topo && LOJA.nomeCurto && LOJA.nome.startsWith(LOJA.nomeCurto)) {
    topo.innerHTML = escapar(LOJA.nomeCurto) +
      '<span class="nome-resto">' + escapar(LOJA.nome.slice(LOJA.nomeCurto.length)) + '</span>';
  }
  document.querySelectorAll("[data-loja-slogan]").forEach(el => el.textContent = LOJA.slogan);
  document.querySelectorAll("[data-ano]").forEach(el => el.textContent = new Date().getFullYear());

  const info = document.querySelector("[data-loja-info]");
  if (info) {
    const mapa = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(LOJA.endereco || "");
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

  // Ações de edição/exclusão dos cards (só existem no DOM quando logado no Modo Loja)
  document.addEventListener("click", e => {
    const btnEditar = e.target.closest("[data-admin-editar]");
    if (btnEditar && typeof Admin !== "undefined") {
      e.preventDefault();
      Admin.abrirEdicao(btnEditar.dataset.adminEditar);
      return;
    }
    const btnExcluir = e.target.closest("[data-admin-excluir]");
    if (btnExcluir && typeof Admin !== "undefined") {
      e.preventDefault();
      Admin.confirmarExclusao(btnExcluir.dataset.adminExcluir);
    }
  });
}

/* ---------- página inicial ---------- */
function iniciarInicio() {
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
}

function renderizarInicio() {
  const destaquesEl = document.getElementById("lista-destaques");
  if (!destaquesEl) return;
  const lista = Dados.obterProdutos().filter(p => p.destaque).slice(0, 6);
  destaquesEl.innerHTML = lista.length
    ? lista.map(htmlCard).join("")
    : '<p class="vazio">Nenhum produto em destaque no momento.</p>';
}

/* ---------- catálogo ---------- */
let catalogoAtual = "todos";
let catalogoIniciado = false;

function normalizarBusca(t) {
  return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function iniciarCatalogo() {
  const lista = document.getElementById("lista-produtos");
  if (!lista || catalogoIniciado) return;
  catalogoIniciado = true;

  const filtros = document.getElementById("filtros");
  const busca = document.getElementById("busca");
  catalogoAtual = new URLSearchParams(location.search).get("cat") || "todos";

  const opcoes = [{ id: "todos", nome: "Todos" }].concat(CATEGORIAS);
  filtros.innerHTML = opcoes.map(c =>
    '<button type="button" class="filtro" data-cat="' + c.id + '">' + escapar(c.nome) + '</button>'
  ).join("");

  filtros.addEventListener("click", e => {
    const b = e.target.closest(".filtro");
    if (!b) return;
    catalogoAtual = b.dataset.cat;
    const url = new URL(location.href);
    if (catalogoAtual === "todos") url.searchParams.delete("cat"); else url.searchParams.set("cat", catalogoAtual);
    history.replaceState(null, "", url);
    renderizarCatalogo();
  });
  busca.addEventListener("input", renderizarCatalogo);
}

function renderizarCatalogo() {
  const lista = document.getElementById("lista-produtos");
  if (!lista) return;
  const filtros = document.getElementById("filtros");
  const busca = document.getElementById("busca");

  filtros.querySelectorAll(".filtro").forEach(b => {
    const ativo = b.dataset.cat === catalogoAtual;
    b.classList.toggle("ativo", ativo);
    b.setAttribute("aria-pressed", ativo);
    if (ativo) filtros.scrollLeft = Math.max(0, b.offsetLeft - filtros.offsetLeft - 16);
  });

  const termo = normalizarBusca(busca.value.trim());
  const itens = Dados.obterProdutos().filter(p =>
    (catalogoAtual === "todos" || p.categoria === catalogoAtual) &&
    (!termo || normalizarBusca(p.nome + " " + p.resumo).includes(termo))
  );
  lista.innerHTML = itens.length
    ? itens.map(htmlCard).join("")
    : '<p class="vazio">Nenhum produto encontrado. Fale com a gente pelo WhatsApp que a gente ajuda.</p>';
  document.getElementById("contagem").textContent =
    itens.length + (itens.length === 1 ? " produto" : " produtos");
}

/* ---------- página do produto ---------- */
function renderizarProduto() {
  const area = document.getElementById("produto");
  if (!area) return;
  const id = new URLSearchParams(location.search).get("id");
  const todos = Dados.obterProdutos();
  const p = todos.find(x => x.id === id);

  if (!p) {
    area.innerHTML = '<div class="nao-achou"><h1>Produto não encontrado</h1>' +
      '<p><a class="botao" href="catalogo.html">Ver todos os produtos</a></p></div>';
    const secRel = document.getElementById("relacionados");
    if (secRel) secRel.hidden = true;
    return;
  }

  document.title = p.nome + " | " + LOJA.nome;

  const acoesAdmin = Dados.estaLogadoAdmin()
    ? '<div class="produto-admin-acoes">' +
        '<button type="button" class="admin-btn admin-btn-secundario" data-admin-editar="' + escapar(p.id) + '">Editar este produto</button>' +
        '<button type="button" class="admin-btn admin-btn-perigo-suave" data-admin-excluir="' + escapar(p.id) + '">Excluir produto</button>' +
      '</div>'
    : "";

  area.innerHTML =
    '<nav class="trilha"><a href="index.html">Início</a> › <a href="catalogo.html?cat=' + escapar(encodeURIComponent(p.categoria)) + '">' +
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
        acoesAdmin +
      '</div>' +
    '</div>';

  const relacionados = todos.filter(x => x.categoria === p.categoria && x.id !== p.id).slice(0, 3);
  const secRel = document.getElementById("relacionados");
  if (secRel) {
    if (relacionados.length) {
      secRel.hidden = false;
      document.getElementById("lista-relacionados").innerHTML = relacionados.map(htmlCard).join("");
    } else {
      secRel.hidden = true;
    }
  }
}

function renderizarPaginaAtual() {
  renderizarInicio();
  renderizarCatalogo();
  renderizarProduto();
}

function mostrarCarregandoSeNuvem() {
  if (!Dados.estaNaNuvem()) return;
  const msg = '<p class="vazio">Carregando produtos...</p>';
  const d = document.getElementById("lista-destaques");
  const l = document.getElementById("lista-produtos");
  const p = document.getElementById("produto");
  if (d) d.innerHTML = msg;
  if (l) l.innerHTML = msg;
  if (p) p.innerHTML = msg;
}

const ICONE_WHATS = '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" fill="currentColor">' +
  '<path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.8-1.6l-.4-.2-3.8 1.2 1.2-3.7-.3-.4c-1.2-1.8-1.8-3.8-1.8-5.9C5.1 9.9 10 5.2 16 5.2s10.9 4.7 10.9 10.6S22 26.4 16 26.4zm6-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.3-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.1 1.1-1.1 2.7s1.2 3.1 1.3 3.3c.2.2 2.3 3.5 5.6 4.9 2.8 1.1 3.3.9 3.9.8.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg>';

document.addEventListener("DOMContentLoaded", async () => {
  montarComum();
  iniciarInicio();
  iniciarCatalogo();
  mostrarCarregandoSeNuvem();

  Dados.aoMudarDados(renderizarPaginaAtual);
  Dados.aoMudarAuth(renderizarPaginaAtual);

  if (typeof Admin !== "undefined") {
    Admin.iniciar();
  }

  await Promise.all([
    Dados.verificarSessaoAdmin(),
    Dados.carregarProdutos()
  ]);
});
