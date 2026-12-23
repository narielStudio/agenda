(() => {
  const CHAVE = "agendaNeurodivergenteDiarioTextos";
  const CHAVE_ANTIGA = "agendaNeurodivergenteDiario";
  const ASSUNTOS = ["Livre", "Desabafo", "Escrita", "Ideia", "Projeto"];

  const secao =
    document.querySelector(".seccaderno") ||
    document.querySelector(".caderno") ||
    document.querySelector(".diario") ||
    document.querySelector("#diario");

  if (!secao) return;

  const campo =
    secao.querySelector("textarea") ||
    document.querySelector("#diario textarea") ||
    document.querySelector("textarea[name='diario']");

  if (!campo) return;

  let textoAtualId = null;
  let criadoEmAtual = new Date().toISOString();
  let temporizador = null;

  const controles = document.createElement("div");
  controles.className = "diario-controles";

  const dataVisivel = document.createElement("p");
  dataVisivel.className = "diario-data";

  const rotuloAssunto = document.createElement("label");
  rotuloAssunto.className = "diario-assunto-rotulo";
  rotuloAssunto.textContent = "Assunto";

  const seletorAssunto = document.createElement("select");
  seletorAssunto.className = "diario-assunto";
  seletorAssunto.setAttribute("aria-label", "Assunto do texto");

  ASSUNTOS.forEach((assunto) => {
    const opcao = document.createElement("option");
    opcao.value = assunto;
    opcao.textContent = assunto;
    seletorAssunto.appendChild(opcao);
  });

  rotuloAssunto.appendChild(seletorAssunto);
  controles.append(dataVisivel, rotuloAssunto);
  campo.insertAdjacentElement("beforebegin", controles);

  const status = document.createElement("p");
  status.className = "diario-status";
  status.setAttribute("aria-live", "polite");

  const areaBotoes = secao.querySelector(".btndiariopai");
  if (areaBotoes) {
    areaBotoes.insertAdjacentElement("afterend", status);
  } else {
    campo.insertAdjacentElement("afterend", status);
  }

  const areaLista = document.createElement("div");
  areaLista.className = "diario-lista-area";

  const cabecalhoLista = document.createElement("div");
  cabecalhoLista.className = "diario-lista-cabecalho";

  const tituloLista = document.createElement("h4");
  tituloLista.textContent = "Meus textos";

  const botaoExportar = document.createElement("button");
  botaoExportar.type = "button";
  botaoExportar.className = "diario-exportar";
  botaoExportar.textContent = "Exportar .txt";

  const lista = document.createElement("div");
  lista.className = "diario-lista";

  cabecalhoLista.append(tituloLista, botaoExportar);
  areaLista.append(cabecalhoLista, lista);
  status.insertAdjacentElement("afterend", areaLista);

  function novoId() {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    return `texto-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function formatarData(iso) {
    const data = new Date(iso);
    if (Number.isNaN(data.getTime())) return "";
    return new Intl.DateTimeFormat("pt-BR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(data);
  }

  function formatarDataCurta(iso) {
    const data = new Date(iso);
    if (Number.isNaN(data.getTime())) return "";
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    }).format(data);
  }

  function normalizarTexto(item) {
    if (!item || typeof item.texto !== "string" || !item.texto.trim()) {
      return null;
    }

    const agora = new Date().toISOString();
    return {
      id: item.id || novoId(),
      assunto: ASSUNTOS.includes(item.assunto) ? item.assunto : "Livre",
      texto: item.texto,
      criadoEm: item.criadoEm || item.atualizadoEm || agora,
      atualizadoEm: item.atualizadoEm || item.criadoEm || agora
    };
  }

  function migrarDiarioAntigo() {
    try {
      const antigo = JSON.parse(localStorage.getItem(CHAVE_ANTIGA) || "{}");
      if (!antigo || typeof antigo !== "object" || Array.isArray(antigo)) {
        return [];
      }

      return Object.entries(antigo)
        .map(([data, item]) =>
          normalizarTexto({
            id: `antigo-${data}`,
            assunto: "Livre",
            texto: item?.texto,
            criadoEm: `${data}T12:00:00`,
            atualizadoEm: item?.atualizadoEm || `${data}T12:00:00`
          })
        )
        .filter(Boolean);
    } catch {
      return [];
    }
  }

  function carregarTextos() {
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE) || "null");
      if (Array.isArray(salvo)) {
        return salvo.map(normalizarTexto).filter(Boolean);
      }
    } catch {
      return [];
    }

    const migrados = migrarDiarioAntigo();
    if (migrados.length) {
      localStorage.setItem(CHAVE, JSON.stringify(migrados));
    }
    return migrados;
  }

  function guardarTextos(textos) {
    localStorage.setItem(CHAVE, JSON.stringify(textos));
  }

  function mostrarData() {
    dataVisivel.textContent = textoAtualId
      ? `Criado em ${formatarData(criadoEmAtual)}`
      : formatarData(criadoEmAtual);
  }

  function trecho(texto) {
    const primeiraLinha = texto
      .split(/\n+/)
      .map((linha) => linha.trim())
      .find(Boolean);

    if (!primeiraLinha) return "Texto sem título";
    return primeiraLinha.length > 72
      ? `${primeiraLinha.slice(0, 72).trim()}…`
      : primeiraLinha;
  }

  function desenharLista() {
    const textos = carregarTextos().sort(
      (a, b) => new Date(b.atualizadoEm) - new Date(a.atualizadoEm)
    );

    lista.innerHTML = "";

    if (!textos.length) {
      const vazio = document.createElement("p");
      vazio.className = "diario-lista-vazia";
      vazio.textContent = "Nenhum texto guardado ainda.";
      lista.appendChild(vazio);
      return;
    }

    textos.forEach((item) => {
      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "diario-lista-item";
      if (item.id === textoAtualId) botao.classList.add("ativo");

      const titulo = document.createElement("strong");
      titulo.textContent = trecho(item.texto);

      const detalhes = document.createElement("span");
      detalhes.textContent = `${item.assunto} · ${formatarDataCurta(item.criadoEm)}`;

      botao.append(titulo, detalhes);
      botao.addEventListener("click", () => abrirTexto(item.id));
      lista.appendChild(botao);
    });
  }

  function salvarAtual(avisar = true) {
    const texto = campo.value;

    if (!texto.trim()) {
      if (avisar) status.textContent = "Escreva alguma coisa antes de salvar.";
      return false;
    }

    const textos = carregarTextos();
    const agora = new Date().toISOString();
    const indice = textos.findIndex((item) => item.id === textoAtualId);

    if (indice >= 0) {
      textos[indice] = {
        ...textos[indice],
        assunto: seletorAssunto.value,
        texto,
        atualizadoEm: agora
      };
    } else {
      textoAtualId = novoId();
      textos.push({
        id: textoAtualId,
        assunto: seletorAssunto.value,
        texto,
        criadoEm: criadoEmAtual,
        atualizadoEm: agora
      });
    }

    guardarTextos(textos);
    desenharLista();
    mostrarData();

    if (avisar) {
      status.textContent = "Salvo. O texto continua na tela para você seguir escrevendo.";
    }

    return true;
  }

  function agendarSalvamento() {
    if (!campo.value.trim()) return;
    status.textContent = "Salvando...";
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      salvarAtual(false);
      status.textContent = "Salvo automaticamente neste navegador.";
    }, 600);
  }

  function abrirTexto(id) {
    if (id === textoAtualId) return;

    if (campo.value.trim()) salvarAtual(false);

    const item = carregarTextos().find((texto) => texto.id === id);
    if (!item) return;

    textoAtualId = item.id;
    criadoEmAtual = item.criadoEm;
    seletorAssunto.value = item.assunto;
    campo.value = item.texto;
    mostrarData();
    desenharLista();
    status.textContent = "Texto aberto. Você pode continuar de onde parou.";
    campo.focus();
  }

  function comecarOutroTexto() {
    if (campo.value.trim()) salvarAtual(false);

    textoAtualId = null;
    criadoEmAtual = new Date().toISOString();
    seletorAssunto.value = "Livre";
    campo.value = "";
    mostrarData();
    desenharLista();
    status.textContent = "Espaço limpo. O texto anterior ficou guardado na lista.";
    campo.focus();
  }

  function baixarTxt() {
    if (campo.value.trim()) salvarAtual(false);

    const textos = carregarTextos().sort(
      (a, b) => new Date(a.criadoEm) - new Date(b.criadoEm)
    );

    const conteudo = textos.length
      ? textos
          .map(
            (item) =>
              `${formatarData(item.criadoEm)}\nAssunto: ${item.assunto}\n\n${item.texto}`
          )
          .join("\n\n---\n\n")
      : "Diário ainda vazio.";

    const arquivo = new Blob([conteudo], {
      type: "text/plain;charset=utf-8"
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(arquivo);
    link.download = "diario-agenda.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  const botoes = [...secao.querySelectorAll("button")];
  let botaoSalvar = botoes.find((botao) => /salvar/i.test(botao.textContent));
  let botaoAtualizar = botoes.find((botao) =>
    /atualizar|limpar/i.test(botao.textContent)
  );

  if (!botaoSalvar) {
    botaoSalvar = document.createElement("button");
    botaoSalvar.type = "button";
    botaoSalvar.textContent = "Salvar";
    status.insertAdjacentElement("beforebegin", botaoSalvar);
  }

  if (!botaoAtualizar) {
    botaoAtualizar = document.createElement("button");
    botaoAtualizar.type = "button";
    botaoAtualizar.textContent = "Atualizar";
    botaoSalvar.insertAdjacentElement("afterend", botaoAtualizar);
  }

  botaoSalvar.textContent = "Salvar";
  botaoSalvar.title = "Guarda o texto e mantém ele na tela";
  botaoAtualizar.textContent = "Atualizar";
  botaoAtualizar.title = "Guarda o texto atual e limpa o espaço para outro";

  botaoSalvar.addEventListener("click", (evento) => {
    evento.preventDefault();
    salvarAtual(true);
  });

  botaoAtualizar.addEventListener("click", (evento) => {
    evento.preventDefault();
    comecarOutroTexto();
  });

  botaoExportar.addEventListener("click", baixarTxt);
  campo.addEventListener("input", agendarSalvamento);
  seletorAssunto.addEventListener("change", () => {
    if (campo.value.trim()) salvarAtual(false);
  });
  window.addEventListener("beforeunload", () => {
    if (campo.value.trim()) salvarAtual(false);
  });

  seletorAssunto.value = "Livre";
  mostrarData();
  desenharLista();
  status.textContent = "Novo texto em Livre. A data entra sozinha.";
})();
