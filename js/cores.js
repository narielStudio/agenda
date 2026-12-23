(() => {
  const CHAVE = "agendaNeurodivergenteCores";

  const paleta = [
    { nome: "Vermelho claro", valor: "#F6B8B8" },
    { nome: "Amarelo bebê", valor: "#FFF3B0" },
    { nome: "Verde claro", valor: "#BFE3C0" },
    { nome: "Roxo claro", valor: "#DCCBF2" },
    { nome: "Laranja claro", valor: "#FFD2A8" },
    { nome: "Azul claro", valor: "#BFDDF2" },
    { nome: "Marrom claro", valor: "#D8BFA8" },
    { nome: "Terracota claro", valor: "#E7B29A" },
    { nome: "Bege", valor: "#EFE3CC" }
  ];

  const categorias = [
    { chave: "urgente", nome: "Urgente", padrao: "#F6B8B8" },
    { chave: "importanteBom", nome: "Importante bom", padrao: "#BFE3C0" },
    { chave: "importante", nome: "Importante", padrao: "#FFF3B0" },
    { chave: "adiavel", nome: "Adiável", padrao: "#BFDDF2" }
  ];

  const secao =
    document.querySelector(".seccores") ||
    document.querySelector("#cores") ||
    document.querySelector(".tabela-cores");

  if (!secao) return;

  let lista = secao.querySelector(".lista-cores");
  if (!lista) {
    lista = document.createElement("div");
    lista.className = "lista-cores";
    secao.appendChild(lista);
  }

  let status = secao.querySelector(".cores-status");
  if (!status) {
    status = document.createElement("p");
    status.className = "cores-status";
    status.setAttribute("aria-live", "polite");
    secao.appendChild(status);
  }

  function coresPadrao() {
    return Object.fromEntries(
      categorias.map((categoria) => [categoria.chave, categoria.padrao])
    );
  }

  function carregarCores() {
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE) || "{}");
      return {
        ...coresPadrao(),
        ...(salvo && typeof salvo === "object" ? salvo : {})
      };
    } catch {
      return coresPadrao();
    }
  }

  let cores = carregarCores();
  const controles = new Map();

  function nomeDaCor(valor) {
    const encontrada = paleta.find(
      (cor) => cor.valor.toLowerCase() === String(valor).toLowerCase()
    );
    return encontrada ? encontrada.nome : "Cor atual";
  }

  function aplicarCores() {
    categorias.forEach(({ chave }) => {
      document.documentElement.style.setProperty(
        `--cor-${chave}`,
        cores[chave]
      );

      document
        .querySelectorAll(`.categoria-${chave}`)
        .forEach((elemento) => {
          elemento.style.backgroundColor = cores[chave];
        });
    });

    window.dispatchEvent(
      new CustomEvent("agenda-cores-atualizadas", {
        detail: { ...cores }
      })
    );
  }

  function atualizarControle(categoria) {
    const controle = controles.get(categoria.chave);
    if (!controle) return;

    controle.botao.style.backgroundColor = cores[categoria.chave];
    controle.textoBotao.textContent = nomeDaCor(cores[categoria.chave]);
    controle.botao.setAttribute(
      "aria-label",
      `Cor de ${categoria.nome}: ${nomeDaCor(cores[categoria.chave])}. Abrir lista de cores`
    );

    controle.opcoes.forEach((opcao) => {
      const selecionada =
        opcao.dataset.valor.toLowerCase() ===
        String(cores[categoria.chave]).toLowerCase();
      opcao.setAttribute("aria-selected", String(selecionada));
    });
  }

  function fecharMenus(exceto = null) {
    controles.forEach((controle) => {
      if (controle.menu === exceto) return;
      controle.menu.hidden = true;
      controle.botao.setAttribute("aria-expanded", "false");
    });
  }

  function escolherCor(categoria, cor) {
    cores[categoria.chave] = cor.valor;
    localStorage.setItem(CHAVE, JSON.stringify(cores));
    atualizarControle(categoria);
    aplicarCores();
    fecharMenus();
    status.textContent = `${categoria.nome} ficou ${cor.nome.toLowerCase()}.`;
    controles.get(categoria.chave)?.botao.focus();
  }

  lista.innerHTML = "";

  categorias.forEach((categoria) => {
    const linha = document.createElement("div");
    linha.className = "linha-cor";

    const nome = document.createElement("span");
    nome.className = "nome-categoria";
    nome.textContent = categoria.nome;

    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "botao-cor";
    botao.setAttribute("aria-haspopup", "listbox");
    botao.setAttribute("aria-expanded", "false");

    const textoBotao = document.createElement("span");
    const seta = document.createElement("span");
    seta.className = "seta-cor";
    seta.textContent = "▾";
    seta.setAttribute("aria-hidden", "true");
    botao.append(textoBotao, seta);

    const menu = document.createElement("div");
    menu.className = "menu-cores";
    menu.hidden = true;
    menu.setAttribute("role", "listbox");
    menu.setAttribute("aria-label", `Cores para ${categoria.nome}`);

    const opcoes = paleta.map((cor) => {
      const opcao = document.createElement("button");
      opcao.type = "button";
      opcao.className = "opcao-cor";
      opcao.dataset.valor = cor.valor;
      opcao.style.backgroundColor = cor.valor;
      opcao.textContent = cor.nome;
      opcao.setAttribute("role", "option");
      opcao.setAttribute("aria-selected", "false");
      opcao.addEventListener("click", () => escolherCor(categoria, cor));
      menu.appendChild(opcao);
      return opcao;
    });

    botao.addEventListener("click", () => {
      const vaiAbrir = menu.hidden;
      fecharMenus(menu);
      menu.hidden = !vaiAbrir;
      botao.setAttribute("aria-expanded", String(vaiAbrir));

      if (vaiAbrir) {
        const selecionada =
          opcoes.find(
            (opcao) => opcao.getAttribute("aria-selected") === "true"
          ) || opcoes[0];
        selecionada.focus();
      }
    });

    menu.addEventListener("keydown", (evento) => {
      const indiceAtual = opcoes.indexOf(document.activeElement);

      if (evento.key === "Escape") {
        fecharMenus();
        botao.focus();
      }

      if (evento.key === "ArrowDown") {
        evento.preventDefault();
        opcoes[(indiceAtual + 1) % opcoes.length].focus();
      }

      if (evento.key === "ArrowUp") {
        evento.preventDefault();
        opcoes[
          (indiceAtual - 1 + opcoes.length) % opcoes.length
        ].focus();
      }
    });

    linha.append(nome, botao, menu);
    lista.appendChild(linha);
    controles.set(categoria.chave, { botao, textoBotao, menu, opcoes });
    atualizarControle(categoria);
  });

  const botaoRestaurar = document.createElement("button");
  botaoRestaurar.type = "button";
  botaoRestaurar.className = "cores-restaurar";
  botaoRestaurar.textContent = "Voltar às cores originais";
  botaoRestaurar.addEventListener("click", () => {
    cores = coresPadrao();
    localStorage.setItem(CHAVE, JSON.stringify(cores));
    categorias.forEach(atualizarControle);
    aplicarCores();
    fecharMenus();
    status.textContent = "Cores originais restauradas.";
  });
  lista.appendChild(botaoRestaurar);

  document.addEventListener("click", (evento) => {
    if (!secao.contains(evento.target)) fecharMenus();
  });

  aplicarCores();
})();
