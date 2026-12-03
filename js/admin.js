/* Painel da loja: entrar, cadastrar, editar e excluir produtos.
   A permissão é conferida no servidor (netlify/functions). */
const $ = id => document.getElementById(id);
const TELAS = ["tela-entrar", "tela-senha", "tela-lista", "tela-produto"];

let auth;               // biblioteca do Netlify Identity
let salvos = null;      // lista gravada no Netlify (null = nada salvo ainda)
let editando = null;    // produto aberto no formulário
let fotoAtual = "";     // foto já gravada do produto aberto
let fotoNova = null;    // foto escolhida e ainda não enviada
let convite = "";       // código do convite, até a senha ser criada

const lista = () => salvos || PRODUTOS;

function aviso(mensagem, tipo = "") {
  const el = $("aviso");
  el.textContent = mensagem;
  el.className = "aviso " + tipo;
  el.hidden = !mensagem;
}

function mostrar(tela) {
  TELAS.forEach(t => $(t).hidden = t !== tela);
  window.scrollTo(0, 0);
}

/* Desliga os botões enquanto a ação roda e mostra o erro, se houver. */
async function executar(elemento, acao) {
  const botoes = [...elemento.querySelectorAll("button")];
  botoes.forEach(b => b.disabled = true);
  try {
    await acao();
  } catch (e) {
    aviso(e.message || "Algo deu errado. Tente de novo.", "erro");
  } finally {
    botoes.forEach(b => b.disabled = false);
  }
}

async function chamar(url, opcoes) {
  const r = await fetch(url, opcoes);
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(dados.erro || "Não foi possível falar com o servidor (" + r.status + ").");
  return dados;
}

async function gravar(pedido) {
  const dados = await chamar("/api/produtos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...pedido, inicial: salvos ? undefined : PRODUTOS })
  });
  salvos = dados.produtos;
}

/* ---------- lista ---------- */
function criar(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto) el.textContent = texto;
  return el;
}

function desenharLista() {
  const termo = $("busca").value.trim().toLowerCase();
  const itens = lista().filter(p => p.nome.toLowerCase().includes(termo));
  $("itens").replaceChildren(...itens.map(p => {
    const li = criar("li", "item");
    if (p.foto) {
      const img = criar("img", "item-foto");
      img.src = p.foto;
      img.alt = "";
      li.append(img);
    } else {
      li.append(criar("span", "item-foto item-sem-foto", "sem foto"));
    }
    const texto = criar("div", "item-texto");
    const categoria = CATEGORIAS.find(c => c.id === p.categoria);
    texto.append(criar("strong", "", p.nome),
      criar("small", "", (categoria ? categoria.nome : p.categoria) + (p.destaque ? " · página inicial" : "")));
    const editar = criar("button", "filtro", "Editar");
    editar.type = "button";
    editar.onclick = () => abrirProduto(p);
    const excluir = criar("button", "filtro perigo", "Excluir");
    excluir.type = "button";
    // Pede um segundo toque antes de excluir.
    excluir.onclick = () => {
      if (!excluir.dataset.confirmar) {
        excluir.dataset.confirmar = "1";
        excluir.textContent = "Confirmar exclusão";
        excluir.classList.add("ativo");
        setTimeout(() => {
          delete excluir.dataset.confirmar;
          excluir.textContent = "Excluir";
          excluir.classList.remove("ativo");
        }, 5000);
        return;
      }
      executar(li, async () => {
        aviso("Excluindo...");
        await gravar({ acao: "excluir", id: p.id });
        desenharLista();
        aviso("Produto excluído. O site atualiza em cerca de 1 minuto.", "ok");
      });
    };
    li.append(texto, editar, excluir);
    return li;
  }));
}

/* ---------- formulário do produto ---------- */
function mostrarPrevia(src) {
  $("previa").hidden = !src;
  $("tirar-foto").hidden = !src;
  if (src) $("previa").src = src; else $("previa").removeAttribute("src");
}

function abrirProduto(p) {
  const f = $("tela-produto");
  f.reset();
  editando = p;
  fotoAtual = p ? p.foto : "";
  fotoNova = null;
  $("titulo-produto").textContent = p ? "Editar produto" : "Novo produto";
  if (p) {
    f.elements.nome.value = p.nome;
    f.elements.categoria.value = p.categoria;
    f.elements.resumo.value = p.resumo;
    f.elements.ficha.value = (p.ficha || []).join("\n");
    f.elements.destaque.checked = p.destaque;
  }
  mostrarPrevia(fotoAtual);
  aviso("");
  mostrar("tela-produto");
}

/* Reduz a foto no próprio aparelho: envia mais rápido e gasta menos créditos. */
async function reduzirFoto(arquivo) {
  let imagem;
  try {
    imagem = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  } catch {
    throw new Error("Não consegui abrir essa foto. Use uma imagem JPG ou PNG.");
  }
  const escala = Math.min(1, 1200 / Math.max(imagem.width, imagem.height));
  const tela = document.createElement("canvas");
  tela.width = Math.round(imagem.width * escala);
  tela.height = Math.round(imagem.height * escala);
  const desenho = tela.getContext("2d");
  desenho.fillStyle = "#fff";
  desenho.fillRect(0, 0, tela.width, tela.height);
  desenho.drawImage(imagem, 0, 0, tela.width, tela.height);
  return new Promise(ok => tela.toBlob(ok, "image/jpeg", 0.82));
}

function ligarFormularios() {
  const form = $("tela-produto");
  form.elements.categoria.replaceChildren(...CATEGORIAS.map(c => new Option(c.nome, c.id)));

  form.elements.arquivo.onchange = () => executar(form, async () => {
    const arquivo = form.elements.arquivo.files[0];
    if (!arquivo) return;
    fotoNova = await reduzirFoto(arquivo);
    mostrarPrevia(URL.createObjectURL(fotoNova));
    aviso("");
  });

  $("tirar-foto").onclick = () => {
    fotoAtual = "";
    fotoNova = null;
    form.elements.arquivo.value = "";
    mostrarPrevia("");
  };

  form.onsubmit = e => {
    e.preventDefault();
    executar(form, async () => {
      aviso("Salvando...");
      if (fotoNova) {
        fotoAtual = (await chamar("/api/foto", {
          method: "POST", headers: { "Content-Type": "image/jpeg" }, body: fotoNova
        })).foto;
        fotoNova = null;
      }
      const v = form.elements;
      await gravar({
        acao: "salvar",
        produto: {
          id: editando ? editando.id : "",
          nome: v.nome.value,
          categoria: v.categoria.value,
          resumo: v.resumo.value,
          ficha: v.ficha.value.split("\n"),
          destaque: v.destaque.checked,
          foto: fotoAtual
        }
      });
      $("busca").value = "";
      desenharLista();
      mostrar("tela-lista");
      aviso("Produto salvo. O site atualiza em cerca de 1 minuto.", "ok");
    });
  };

  $("novo").onclick = () => abrirProduto(null);
  $("cancelar").onclick = () => { aviso(""); mostrar("tela-lista"); };
  $("busca").oninput = desenharLista;

  $("tela-entrar").onsubmit = e => {
    e.preventDefault();
    const f = e.target;
    executar(f, async () => {
      aviso("Entrando...");
      const usuario = await auth.login(f.elements.email.value, f.elements.senha.value)
        .catch(() => { throw new Error("E-mail ou senha incorretos."); });
      f.reset();
      await abrirPainel(usuario);
    });
  };

  $("esqueci").onclick = () => executar($("tela-entrar"), async () => {
    const email = $("tela-entrar").elements.email.value.trim();
    if (!email) throw new Error("Escreva seu e-mail e toque de novo em “Esqueci minha senha”.");
    await auth.requestPasswordRecovery(email);
    aviso("Se o e-mail estiver cadastrado, você vai receber um link para criar outra senha.", "ok");
  });

  $("tela-senha").onsubmit = e => {
    e.preventDefault();
    const f = e.target;
    executar(f, async () => {
      const senha = f.elements.senha.value;
      if (senha !== f.elements.repete.value) throw new Error("As duas senhas estão diferentes.");
      aviso("Salvando...");
      const usuario = convite
        ? await auth.acceptInvite(convite, senha)
        : await auth.updateUser({ password: senha });
      convite = "";
      f.reset();
      await abrirPainel(usuario);
    });
  };

  $("sair").onclick = async () => {
    await auth.logout();
    $("sair").hidden = true;
    aviso("");
    mostrar("tela-entrar");
  };
}

async function abrirPainel(usuario) {
  $("sair").hidden = false;
  if (!(usuario.roles || []).includes("admin")) {
    TELAS.forEach(t => $(t).hidden = true);
    aviso("Sua conta ainda não tem permissão para alterar produtos. Se acabou de receber a permissão, saia e entre de novo.", "erro");
    return;
  }
  // O "?agora=" evita receber uma lista guardada em cache.
  salvos = (await chamar("/api/produtos?agora=" + Date.now(), { cache: "no-store" })).produtos;
  desenharLista();
  mostrar("tela-lista");
  aviso("");
}

async function iniciar() {
  try {
    auth = await import("https://cdn.jsdelivr.net/npm/@netlify/identity@2.0.1/+esm");
    ligarFormularios();
    const retorno = await auth.handleAuthCallback();
    if (location.hash) history.replaceState(null, "", location.pathname);
    if (retorno && retorno.type === "invite") {
      convite = retorno.token;
      aviso("");
      return mostrar("tela-senha");
    }
    if (retorno && retorno.type === "recovery") {
      $("sair").hidden = false;
      aviso("");
      return mostrar("tela-senha");
    }
    const usuario = await auth.getUser();
    if (usuario) return await abrirPainel(usuario);
    aviso("");
    mostrar("tela-entrar");
  } catch (e) {
    console.error(e);
    aviso("O painel não abriu. Ele só funciona no site publicado no Netlify, com o login ativado. Se o link do e-mail já foi usado ou venceu, peça outro.", "erro");
  }
}

iniciar();
