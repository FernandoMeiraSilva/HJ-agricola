/* =========================================================
   CAMADA DE DADOS E AUTENTICAÇÃO (Supabase + fallback local)
   ========================================================= */

const CHAVE_PRODUTOS_LOCAL = "site_loja_produtos_v1";
const CHAVE_AUTH_LOCAL = "site_loja_admin_local_v1";
const BUCKET_FOTOS = "fotos-produtos";

const Dados = (() => {
  function produtosPadrao() {
    return (typeof PRODUTOS !== "undefined" && Array.isArray(PRODUTOS)) ? PRODUTOS : [];
  }

  let cliente = null;
  let produtos = produtosPadrao().slice();
  let carregado = false;
  let logado = false;
  let usuarioEmail = "";
  const ouvintesDados = [];
  const ouvintesAuth = [];

  function configSupabaseValida() {
    return typeof SUPABASE_CONFIG !== "undefined" &&
      Boolean(SUPABASE_CONFIG.url && SUPABASE_CONFIG.url.trim()) &&
      Boolean(SUPABASE_CONFIG.anonKey && SUPABASE_CONFIG.anonKey.trim());
  }

  function obterCliente() {
    if (cliente) return cliente;
    if (configSupabaseValida() && window.supabase && typeof window.supabase.createClient === "function") {
      cliente = window.supabase.createClient(
        SUPABASE_CONFIG.url.trim(),
        SUPABASE_CONFIG.anonKey.trim()
      );
    }
    return cliente;
  }

  function estaNaNuvem() {
    return Boolean(obterCliente());
  }

  function notificarDados() {
    ouvintesDados.forEach(fn => {
      try { fn(produtos); } catch (e) { console.error(e); }
    });
  }

  function notificarAuth() {
    ouvintesAuth.forEach(fn => {
      try { fn({ logado, email: usuarioEmail }); } catch (e) { console.error(e); }
    });
  }

  function aoMudarDados(fn) {
    ouvintesDados.push(fn);
  }

  function aoMudarAuth(fn) {
    ouvintesAuth.push(fn);
  }

  function normalizarProduto(p) {
    return {
      id: String(p.id || "").trim(),
      nome: String(p.nome || "").trim(),
      categoria: String(p.categoria || (CATEGORIAS[0] ? CATEGORIAS[0].id : "")).trim(),
      foto: fotoSegura(p.foto || ""),
      resumo: String(p.resumo || "").trim(),
      ficha: Array.isArray(p.ficha) ? p.ficha.map(x => String(x).trim()).filter(Boolean) : [],
      destaque: Boolean(p.destaque)
    };
  }

  function fotoSegura(url) {
    const u = String(url || "").trim();
    if (!u) return "";
    if (/^(https?:\/\/|data:image\/|fotos\/|\.?\/)/i.test(u)) return u;
    if (!/^[a-z]+:/i.test(u)) return u;
    return "";
  }

  function gerarSlug(texto) {
    const base = String(texto || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return base || ("produto-" + Date.now());
  }

  function garantirIdUnico(slugBase, ignorarId) {
    let candidato = slugBase;
    let contador = 2;
    while (produtos.some(p => p.id === candidato && p.id !== ignorarId)) {
      candidato = slugBase + "-" + contador;
      contador++;
    }
    return candidato;
  }

  function lerProdutosLocais() {
    try {
      const salvo = localStorage.getItem(CHAVE_PRODUTOS_LOCAL);
      if (salvo) {
        const parsed = JSON.parse(salvo);
        if (Array.isArray(parsed)) return parsed.map(normalizarProduto);
      }
    } catch (e) {
      console.warn("Não foi possível ler produtos locais:", e);
    }
    return produtosPadrao().map(normalizarProduto);
  }

  function gravarProdutosLocais(lista) {
    try {
      localStorage.setItem(CHAVE_PRODUTOS_LOCAL, JSON.stringify(lista));
    } catch (e) {
      throw new Error("Espaço local cheio. Use uma foto menor ou configure o Supabase na nuvem.");
    }
  }

  function comprimirImagemParaDataUrl(arquivo, maxLado = 800, qualidade = 0.78) {
    return new Promise((resolve, reject) => {
      const leitor = new FileReader();
      leitor.onerror = () => reject(new Error("Não foi possível ler a imagem selecionada."));
      leitor.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Arquivo de imagem inválido."));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxLado || height > maxLado) {
            if (width >= height) {
              height = Math.round((height * maxLado) / width);
              width = maxLado;
            } else {
              width = Math.round((width * maxLado) / height);
              height = maxLado;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", qualidade));
        };
        img.src = leitor.result;
      };
      leitor.readAsDataURL(arquivo);
    });
  }

  async function enviarFotoNuvem(arquivo, slug) {
    const sb = obterCliente();
    const ext = (arquivo.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const caminho = Date.now() + "-" + slug + "." + ext;
    const { error } = await sb.storage
      .from(BUCKET_FOTOS)
      .upload(caminho, arquivo, { cacheControl: "3600", upsert: false });
    if (error) {
      throw new Error("Erro ao enviar foto: " + error.message);
    }
    const { data } = sb.storage.from(BUCKET_FOTOS).getPublicUrl(caminho);
    return data.publicUrl;
  }

  async function carregarProdutos() {
    const sb = obterCliente();
    if (sb) {
      const { data, error } = await sb
        .from("produtos")
        .select("id, nome, categoria, foto, resumo, ficha, destaque")
        .order("criado_em", { ascending: false });
      if (error) {
        console.error("Erro ao carregar produtos do Supabase:", error);
        if (!carregado) {
          produtos = lerProdutosLocais();
        }
      } else {
        produtos = (data || []).map(normalizarProduto);
      }
    } else {
      produtos = lerProdutosLocais();
    }
    carregado = true;
    notificarDados();
    return produtos;
  }

  function obterProdutos() {
    return produtos;
  }

  async function salvarProduto(dadosForm, arquivoFoto, editandoId) {
    const slugBase = dadosForm.id ? gerarSlug(dadosForm.id) : gerarSlug(dadosForm.nome);
    const idFinal = editandoId || garantirIdUnico(slugBase, editandoId);
    let urlFoto = fotoSegura(dadosForm.foto || "");

    const sb = obterCliente();
    if (arquivoFoto) {
      if (sb) {
        urlFoto = await enviarFotoNuvem(arquivoFoto, idFinal);
      } else {
        urlFoto = await comprimirImagemParaDataUrl(arquivoFoto);
      }
    }

    const registro = normalizarProduto({
      id: idFinal,
      nome: dadosForm.nome,
      categoria: dadosForm.categoria,
      foto: urlFoto,
      resumo: dadosForm.resumo,
      ficha: dadosForm.ficha,
      destaque: dadosForm.destaque
    });

    if (sb) {
      const { error } = await sb
        .from("produtos")
        .upsert(registro, { onConflict: "id" });
      if (error) {
        throw new Error("Erro ao salvar no banco: " + error.message);
      }
      await carregarProdutos();
    } else {
      const idx = produtos.findIndex(p => p.id === idFinal);
      if (idx >= 0) {
        produtos[idx] = registro;
      } else {
        produtos.unshift(registro);
      }
      gravarProdutosLocais(produtos);
      notificarDados();
    }
    return registro;
  }

  async function excluirProduto(id) {
    const sb = obterCliente();
    if (sb) {
      const { error } = await sb.from("produtos").delete().eq("id", id);
      if (error) {
        throw new Error("Erro ao excluir produto: " + error.message);
      }
      await carregarProdutos();
    } else {
      produtos = produtos.filter(p => p.id !== id);
      gravarProdutosLocais(produtos);
      notificarDados();
    }
  }

  async function importarExemplosParaNuvem() {
    const sb = obterCliente();
    if (!sb) return;
    const base = produtosPadrao().map(normalizarProduto);
    if (!base.length) return;
    const { error } = await sb.from("produtos").upsert(base, { onConflict: "id" });
    if (error) throw new Error("Erro ao importar exemplos: " + error.message);
    await carregarProdutos();
  }

  async function verificarSessaoAdmin() {
    const sb = obterCliente();
    if (sb) {
      const { data } = await sb.auth.getSession();
      logado = Boolean(data && data.session);
      usuarioEmail = data && data.session && data.session.user ? data.session.user.email : "";
      sb.auth.onAuthStateChange((_event, session) => {
        logado = Boolean(session);
        usuarioEmail = session && session.user ? session.user.email : "";
        notificarAuth();
      });
    } else {
      logado = sessionStorage.getItem(CHAVE_AUTH_LOCAL) === "1";
      usuarioEmail = logado ? "Modo teste local" : "";
    }
    notificarAuth();
    return logado;
  }

  async function entrarAdmin({ email, senha }) {
    const sb = obterCliente();
    if (sb) {
      const { data, error } = await sb.auth.signInWithPassword({
        email: String(email || "").trim(),
        password: String(senha || "")
      });
      if (error) {
        throw new Error("E-mail ou senha incorretos.");
      }
      logado = Boolean(data && data.session);
      usuarioEmail = data && data.session && data.session.user ? data.session.user.email : "";
      notificarAuth();
      return true;
    }

    const senhaEsperada = (typeof ADMIN_LOCAL !== "undefined" && ADMIN_LOCAL.senhaTeste)
      ? String(ADMIN_LOCAL.senhaTeste)
      : "1234";
    if (String(senha || "") !== senhaEsperada) {
      throw new Error("Senha incorreta.");
    }
    sessionStorage.setItem(CHAVE_AUTH_LOCAL, "1");
    logado = true;
    usuarioEmail = "Modo teste local";
    notificarAuth();
    return true;
  }

  async function sairAdmin() {
    const sb = obterCliente();
    if (sb) {
      await sb.auth.signOut();
    } else {
      sessionStorage.removeItem(CHAVE_AUTH_LOCAL);
    }
    logado = false;
    usuarioEmail = "";
    notificarAuth();
  }

  function estaLogadoAdmin() {
    return logado;
  }

  function obterUsuarioEmail() {
    return usuarioEmail;
  }

  return {
    estaNaNuvem,
    carregarProdutos,
    obterProdutos,
    salvarProduto,
    excluirProduto,
    importarExemplosParaNuvem,
    verificarSessaoAdmin,
    entrarAdmin,
    sairAdmin,
    estaLogadoAdmin,
    obterUsuarioEmail,
    aoMudarDados,
    aoMudarAuth,
    gerarSlug,
    fotoSegura
  };
})();
