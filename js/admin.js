/* =========================================================
   PAINEL OCULTO DA LOJA (cadastro, edição e exclusão)
   Invisível para clientes. Liberado por:
   - Link direto: ?admin=1 ou #admin
   - Atalho de teclado: Ctrl + Shift + L (L de Loja)
   - Atalho secreto na tela: 5 cliques rápidos na logo ou no rodapé
   ========================================================= */

const Admin = (() => {
  let barraEl = null;
  let modalEl = null;
  let toastEl = null;
  let toastTimer = null;
  let arquivoFotoSelecionado = null;
  let fotoAtualUrl = "";
  let editandoId = null;

  function mostrarToast(mensagem, tipo = "sucesso") {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "admin-toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = mensagem;
    toastEl.className = "admin-toast visivel " + tipo;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("visivel");
    }, 3500);
  }

  function fecharModal() {
    if (modalEl) {
      modalEl.remove();
      modalEl = null;
    }
    document.body.classList.remove("admin-modal-aberto");
    arquivoFotoSelecionado = null;
    fotoAtualUrl = "";
    editandoId = null;
  }

  function criarModal(titulo, corpoHtml) {
    fecharModal();
    const fundo = document.createElement("div");
    fundo.className = "admin-modal-fundo";
    fundo.innerHTML =
      '<div class="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-modal-titulo">' +
        '<div class="admin-modal-topo">' +
          '<h2 id="admin-modal-titulo">' + escapar(titulo) + '</h2>' +
          '<button type="button" class="admin-fechar" aria-label="Fechar">×</button>' +
        '</div>' +
        '<div class="admin-modal-corpo">' + corpoHtml + '</div>' +
      '</div>';

    fundo.addEventListener("click", e => {
      if (e.target === fundo || e.target.closest(".admin-fechar")) {
        fecharModal();
      }
    });

    document.body.appendChild(fundo);
    document.body.classList.add("admin-modal-aberto");
    modalEl = fundo;
    return fundo;
  }

  function abrirLogin() {
    const nuvem = Dados.estaNaNuvem();
    const corpo =
      '<form id="form-admin-login" class="admin-form">' +
        (nuvem
          ? '<p class="admin-dica">Entre com o e-mail e a senha da loja para gerenciar os produtos.</p>' +
            '<label class="admin-campo"><span>E-mail</span><input type="email" name="email" required autocomplete="username" placeholder="loja@exemplo.com"></label>'
          : '<p class="admin-dica admin-dica-aviso">Modo teste local ativo (Supabase ainda não configurado em <code>js/config.js</code>). Os produtos ficam salvos apenas neste navegador até você ativar a nuvem.</p>'
        ) +
        '<label class="admin-campo"><span>Senha</span><input type="password" name="senha" required autocomplete="current-password" placeholder="Digite a senha"></label>' +
        '<p id="admin-login-erro" class="admin-erro" hidden></p>' +
        '<div class="admin-acoes-form">' +
          '<button type="button" class="admin-btn admin-btn-secundario" data-fechar-modal>Cancelar</button>' +
          '<button type="submit" class="admin-btn admin-btn-primario">Entrar</button>' +
        '</div>' +
      '</form>';

    const modal = criarModal("Área da Loja", corpo);
    const form = modal.querySelector("#form-admin-login");
    const erroEl = modal.querySelector("#admin-login-erro");
    const btnCancelar = modal.querySelector("[data-fechar-modal]");
    const btnEntrar = form.querySelector('button[type="submit"]');

    btnCancelar.addEventListener("click", fecharModal);

    const primeiroInput = form.querySelector("input");
    if (primeiroInput) primeiroInput.focus();

    form.addEventListener("submit", async e => {
      e.preventDefault();
      erroEl.hidden = true;
      btnEntrar.disabled = true;
      btnEntrar.textContent = "Entrando...";
      try {
        const fd = new FormData(form);
        await Dados.entrarAdmin({
          email: fd.get("email") || "",
          senha: fd.get("senha") || ""
        });
        fecharModal();
        mostrarToast("Modo loja ativado!");
      } catch (err) {
        erroEl.textContent = err.message || "Não foi possível entrar.";
        erroEl.hidden = false;
        btnEntrar.disabled = false;
        btnEntrar.textContent = "Entrar";
      }
    });
  }

  function atualizarPreviewFoto(modal) {
    const preview = modal.querySelector("#admin-foto-preview");
    const btnRemover = modal.querySelector("#admin-remover-foto");
    if (!preview) return;
    if (fotoAtualUrl) {
      preview.innerHTML = '<img src="' + escapar(fotoAtualUrl) + '" alt="Prévia da foto">';
      preview.hidden = false;
      if (btnRemover) btnRemover.hidden = false;
    } else {
      preview.innerHTML = "";
      preview.hidden = true;
      if (btnRemover) btnRemover.hidden = true;
    }
  }

  function abrirFormularioProduto(produtoExistente) {
    if (!Dados.estaLogadoAdmin()) {
      abrirLogin();
      return;
    }

    const editando = Boolean(produtoExistente);
    editandoId = editando ? produtoExistente.id : null;
    arquivoFotoSelecionado = null;
    fotoAtualUrl = editando ? (produtoExistente.foto || "") : "";

    const opcoesCat = CATEGORIAS.map(c =>
      '<option value="' + escapar(c.id) + '"' +
      (editando && produtoExistente.categoria === c.id ? " selected" : "") + '>' +
      escapar(c.nome) + '</option>'
    ).join("");

    const fichaTexto = editando && Array.isArray(produtoExistente.ficha)
      ? produtoExistente.ficha.join("\n")
      : "";

    const corpo =
      '<form id="form-admin-produto" class="admin-form">' +
        '<label class="admin-campo">' +
          '<span>Nome do produto *</span>' +
          '<input type="text" name="nome" required maxlength="120" placeholder="Ex.: Pulverizador Costal 20 L" value="' + escapar(editando ? produtoExistente.nome : "") + '">' +
        '</label>' +

        '<label class="admin-campo">' +
          '<span>Categoria *</span>' +
          '<select name="categoria" required>' + opcoesCat + '</select>' +
        '</label>' +

        '<div class="admin-campo">' +
          '<span>Foto do produto</span>' +
          '<div id="admin-foto-preview" class="admin-foto-preview" hidden></div>' +
          '<div class="admin-foto-controles">' +
            '<label class="admin-btn admin-btn-secundario admin-btn-arquivo">' +
              'Escolher foto do computador/celular' +
              '<input type="file" id="admin-foto-arquivo" accept="image/*" hidden>' +
            '</label>' +
            '<button type="button" id="admin-remover-foto" class="admin-btn admin-btn-perigo-suave" hidden>Remover foto</button>' +
          '</div>' +
          '<input type="text" name="foto" id="admin-foto-url" placeholder="Ou cole o link da foto (opcional)" value="' + escapar(editando && !String(produtoExistente.foto || "").startsWith("data:") ? (produtoExistente.foto || "") : "") + '">' +
        '</div>' +

        '<label class="admin-campo">' +
          '<span>Resumo curto *</span>' +
          '<textarea name="resumo" rows="2" required maxlength="240" placeholder="Uma frase direta explicando para que serve o produto.">' + escapar(editando ? produtoExistente.resumo : "") + '</textarea>' +
        '</label>' +

        '<label class="admin-campo">' +
          '<span>Ficha técnica <small>(um item por linha)</small></span>' +
          '<textarea name="ficha" rows="4" placeholder="Capacidade: 20 litros&#10;Bomba de pistão&#10;Garantia: 12 meses">' + escapar(fichaTexto) + '</textarea>' +
        '</label>' +

        '<label class="admin-check">' +
          '<input type="checkbox" name="destaque"' + (editando && produtoExistente.destaque ? " checked" : "") + '>' +
          '<span>Mostrar em "Produtos em destaque" na página inicial</span>' +
        '</label>' +

        '<p id="admin-produto-erro" class="admin-erro" hidden></p>' +

        '<div class="admin-acoes-form">' +
          '<button type="button" class="admin-btn admin-btn-secundario" data-fechar-modal>Cancelar</button>' +
          '<button type="submit" class="admin-btn admin-btn-primario">' + (editando ? "Salvar alterações" : "Cadastrar produto") + '</button>' +
        '</div>' +
      '</form>';

    const modal = criarModal(editando ? "Editar produto" : "Cadastrar novo produto", corpo);
    const form = modal.querySelector("#form-admin-produto");
    const inputArquivo = modal.querySelector("#admin-foto-arquivo");
    const inputUrl = modal.querySelector("#admin-foto-url");
    const btnRemover = modal.querySelector("#admin-remover-foto");
    const erroEl = modal.querySelector("#admin-produto-erro");
    const btnSalvar = form.querySelector('button[type="submit"]');

    atualizarPreviewFoto(modal);

    modal.querySelector("[data-fechar-modal]").addEventListener("click", fecharModal);

    inputArquivo.addEventListener("change", () => {
      const arq = inputArquivo.files && inputArquivo.files[0];
      if (!arq) return;
      arquivoFotoSelecionado = arq;
      inputUrl.value = "";
      const leitor = new FileReader();
      leitor.onload = () => {
        fotoAtualUrl = leitor.result;
        atualizarPreviewFoto(modal);
      };
      leitor.readAsDataURL(arq);
    });

    inputUrl.addEventListener("input", () => {
      arquivoFotoSelecionado = null;
      inputArquivo.value = "";
      fotoAtualUrl = Dados.fotoSegura(inputUrl.value);
      atualizarPreviewFoto(modal);
    });

    btnRemover.addEventListener("click", () => {
      arquivoFotoSelecionado = null;
      inputArquivo.value = "";
      inputUrl.value = "";
      fotoAtualUrl = "";
      atualizarPreviewFoto(modal);
    });

    form.querySelector('input[name="nome"]').focus();

    form.addEventListener("submit", async e => {
      e.preventDefault();
      erroEl.hidden = true;
      btnSalvar.disabled = true;
      btnSalvar.textContent = "Salvando...";

      try {
        const fd = new FormData(form);
        const linhasFicha = String(fd.get("ficha") || "")
          .split(/\r?\n/)
          .map(l => l.trim())
          .filter(Boolean);

        const urlDigitada = String(fd.get("foto") || "").trim();
        const fotoFinal = arquivoFotoSelecionado ? "" : (urlDigitada || fotoAtualUrl);

        await Dados.salvarProduto({
          nome: String(fd.get("nome") || "").trim(),
          categoria: String(fd.get("categoria") || "").trim(),
          foto: fotoFinal,
          resumo: String(fd.get("resumo") || "").trim(),
          ficha: linhasFicha,
          destaque: form.querySelector('input[name="destaque"]').checked
        }, arquivoFotoSelecionado, editandoId);

        const eraEdicao = Boolean(editandoId);
        fecharModal();
        mostrarToast(eraEdicao ? "Produto atualizado com sucesso!" : "Produto cadastrado com sucesso!");
      } catch (err) {
        erroEl.textContent = err.message || "Não foi possível salvar o produto.";
        erroEl.hidden = false;
        btnSalvar.disabled = false;
        btnSalvar.textContent = editando ? "Salvar alterações" : "Cadastrar produto";
      }
    });
  }

  function abrirCadastro() {
    abrirFormularioProduto(null);
  }

  function abrirEdicao(id) {
    const p = Dados.obterProdutos().find(x => x.id === id);
    if (!p) return;
    abrirFormularioProduto(p);
  }

  async function confirmarExclusao(id) {
    if (!Dados.estaLogadoAdmin()) return;
    const p = Dados.obterProdutos().find(x => x.id === id);
    if (!p) return;
    if (!window.confirm('Excluir o produto "' + p.nome + '"? Essa ação não pode ser desfeita.')) {
      return;
    }
    try {
      await Dados.excluirProduto(id);
      mostrarToast("Produto excluído.");
    } catch (err) {
      mostrarToast(err.message || "Erro ao excluir produto.", "erro");
    }
  }

  function renderizarBarra() {
    if (!Dados.estaLogadoAdmin()) {
      if (barraEl) {
        barraEl.remove();
        barraEl = null;
      }
      document.body.classList.remove("modo-admin");
      return;
    }

    document.body.classList.add("modo-admin");

    if (!barraEl) {
      barraEl = document.createElement("div");
      barraEl.className = "admin-barra";
      const header = document.querySelector(".topo");
      if (header && header.parentNode) {
        header.parentNode.insertBefore(barraEl, header.nextSibling);
      } else {
        document.body.prepend(barraEl);
      }
    }

    const nuvem = Dados.estaNaNuvem();
    const semProdutos = Dados.obterProdutos().length === 0;

    barraEl.innerHTML =
      '<div class="container admin-barra-linha">' +
        '<div class="admin-barra-info">' +
          '<span class="admin-tag">Modo Loja</span>' +
          '<span class="admin-status ' + (nuvem ? "nuvem" : "local") + '">' +
            (nuvem ? "Nuvem ativa" : "Teste local") +
          '</span>' +
        '</div>' +
        '<div class="admin-barra-acoes">' +
          '<button type="button" class="admin-btn admin-btn-primario" id="admin-btn-novo">+ Cadastrar produto</button>' +
          (nuvem && semProdutos
            ? '<button type="button" class="admin-btn admin-btn-secundario" id="admin-btn-importar">Importar exemplos</button>'
            : '') +
          '<button type="button" class="admin-btn admin-btn-sair" id="admin-btn-sair">Sair</button>' +
        '</div>' +
      '</div>';

    barraEl.querySelector("#admin-btn-novo").addEventListener("click", abrirCadastro);

    const btnImportar = barraEl.querySelector("#admin-btn-importar");
    if (btnImportar) {
      btnImportar.addEventListener("click", async () => {
        btnImportar.disabled = true;
        btnImportar.textContent = "Importando...";
        try {
          await Dados.importarExemplosParaNuvem();
          mostrarToast("Produtos de exemplo importados!");
        } catch (err) {
          mostrarToast(err.message || "Erro ao importar.", "erro");
          btnImportar.disabled = false;
          btnImportar.textContent = "Importar exemplos";
        }
      });
    }

    barraEl.querySelector("#admin-btn-sair").addEventListener("click", async () => {
      await Dados.sairAdmin();
      mostrarToast("Você saiu do modo loja.");
    });
  }

  function acionarAcessoSecreto() {
    if (Dados.estaLogadoAdmin()) {
      abrirCadastro();
    } else {
      abrirLogin();
    }
  }

  function configurarAtalhosSecretos() {
    // 1) Link direto: ?admin=1 ou #admin
    const params = new URLSearchParams(location.search);
    const temParamAdmin = params.get("admin") === "1" || location.hash === "#admin";
    if (temParamAdmin) {
      const url = new URL(location.href);
      url.searchParams.delete("admin");
      if (url.hash === "#admin") url.hash = "";
      history.replaceState(null, "", url);
      setTimeout(() => {
        if (!Dados.estaLogadoAdmin()) {
          abrirLogin();
        } else {
          mostrarToast("Modo loja já está ativo.");
        }
      }, 150);
    }

    // 2) Atalho de teclado: Ctrl + Shift + L (L de Loja; usa Control no Mac para não conflitar com o Chrome)
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && modalEl) {
        fecharModal();
        return;
      }
      if (e.ctrlKey && e.shiftKey && !e.metaKey && (e.code === "KeyL" || e.key.toLowerCase() === "l")) {
        e.preventDefault();
        acionarAcessoSecreto();
      }
    });

    // 3) Atalho secreto na tela: 5 cliques rápidos na logo ou no texto de copyright do rodapé
    function registrarCincoCliques(seletor, evitarNavegacao) {
      const el = document.querySelector(seletor);
      if (!el) return;
      let cliques = 0;
      let timer = null;
      el.addEventListener("click", e => {
        cliques++;
        clearTimeout(timer);
        timer = setTimeout(() => { cliques = 0; }, 2200);
        if (evitarNavegacao && cliques >= 2) {
          e.preventDefault();
        }
        if (cliques >= 5) {
          cliques = 0;
          e.preventDefault();
          acionarAcessoSecreto();
        }
      });
    }

    registrarCincoCliques(".logo", true);
    registrarCincoCliques(".rodape-copy", false);
  }

  function iniciar() {
    Dados.aoMudarAuth(() => {
      renderizarBarra();
    });
    Dados.aoMudarDados(() => {
      if (Dados.estaLogadoAdmin()) renderizarBarra();
    });
    configurarAtalhosSecretos();
  }

  return {
    iniciar,
    abrirCadastro,
    abrirEdicao,
    confirmarExclusao,
    abrirLogin
  };
})();
