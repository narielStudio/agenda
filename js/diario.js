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
  botaoExportar.textContent = "Exportar PDF";
  const botaoCopiaSeguranca = document.createElement("button");
  botaoCopiaSeguranca.type = "button";
  botaoCopiaSeguranca.className = "diario-copia-seguranca";
  botaoCopiaSeguranca.textContent = "Cópia de segurança .txt";

  const lista = document.createElement("div");
  lista.className = "diario-lista";

  cabecalhoLista.append(tituloLista, botaoExportar, botaoCopiaSeguranca);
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

  function escaparHtml(texto) {
    return texto
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function formatarDataHora(iso) {
    const data = new Date(iso);
    return {
      data: new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(data),
      hora: new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(data)
    };
  }

  function exportarPdf() {
    if (campo.value.trim()) salvarAtual(false);
    const item = carregarTextos().find((texto) => texto.id === textoAtualId);
    if (!item) {
      status.textContent = "Abra um texto salvo para exportar só ele em PDF.";
      return;
    }

    const titulo = trecho(item.texto);
    const { data: dataTexto, hora: horaTexto } = formatarDataHora(item.criadoEm);
    const paragrafos = item.texto
      .split(/\n{2,}/)
      .map((paragrafo) => `<p>${escaparHtml(paragrafo).replaceAll("\n", "<br>")}</p>`)
      .join("\n");

    const conteudo = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>${escaparHtml(titulo)}</title>
<style>
  @page { size: A4; margin: 2.5cm; }
  body { font-family: Georgia, serif; font-size: 12pt; line-height: 1.6; color: #263238; margin: 40px; }
  h1 { font-size: 20pt; line-height: 1.25; margin-bottom: 8px; }
  .meta { font-family: Arial, sans-serif; font-size: 10pt; color: #607d8b; margin-bottom: 28px; }
  p { margin: 0 0 14px; text-align: justify; }
  .aviso { font-family: Arial, sans-serif; font-size: 11pt; background: #fff7e6; border: 1px solid #d9a441; border-radius: 10px; padding: 12px; margin-bottom: 24px; }
  @media print { body { margin: 0; } .aviso { display: none; } }
</style>
</head>
<body>
  <div class="aviso">Para guardar em PDF, use Imprimir e escolha “Salvar como PDF”. Para editar, volte para a agenda.</div>
  <h1>${escaparHtml(titulo)}</h1>
  <div class="meta">${dataTexto} às ${horaTexto} · Assunto: ${escaparHtml(item.assunto)}</div>
  ${paragrafos}
  <script>window.addEventListener("load", () => setTimeout(() => window.print(), 300));<\/script>
</body>
</html>`;

    const janela = window.open("", "_blank");
    if (!janela) {
      status.textContent = "O navegador bloqueou a janela do PDF. Permita pop-ups para a agenda e tente de novo.";
      return;
    }
    janela.document.open();
    janela.document.write(conteudo);
    janela.document.close();
    status.textContent = "Página do texto aberta. Salve como PDF para guardar ou compartilhar.";
  }

  function baixarCopiaSeguranca() {
    if (campo.value.trim()) salvarAtual(false);
    const textos = carregarTextos().sort((a, b) => new Date(a.criadoEm) - new Date(b.criadoEm));
    const conteudo = textos.length
      ? textos.map((item) => {
          const { data, hora } = formatarDataHora(item.criadoEm);
          return `${trecho(item.texto)}\n${data} às ${hora} · Assunto: ${item.assunto}\n\n${item.texto}`;
        }).join("\n\n---\n\n")
      : "Diário ainda vazio.";
    const arquivo = new Blob([conteudo], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(arquivo);
    link.download = "diario-agenda-copia-seguranca.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    status.textContent = "Cópia de segurança baixada com todos os textos.";
  }

  function excluirTextoAtual() {
    if (!textoAtualId) {
      status.textContent = "Abra um texto salvo para poder excluir.";
      return;
    }
    const item = carregarTextos().find((texto) => texto.id === textoAtualId);
    const nome = item ? trecho(item.texto) : "este texto";
    if (!confirm(`Excluir "${nome}"?\n\nEle sai da lista e não volta.`)) return;
    clearTimeout(temporizador);
    guardarTextos(carregarTextos().filter((texto) => texto.id !== textoAtualId));
    textoAtualId = null;
    criadoEmAtual = new Date().toISOString();
    seletorAssunto.value = "Livre";
    campo.value = "";
    mostrarData();
    desenharLista();
    status.textContent = "Texto excluído e retirado da lista.";
    campo.focus();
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
  const botaoExcluir = document.createElement("button");
  botaoExcluir.type = "button";
  botaoExcluir.textContent = "Excluir";
  botaoExcluir.title = "Apaga o texto aberto e retira ele da lista";
  botaoAtualizar.insertAdjacentElement("afterend", botaoExcluir);

  botaoSalvar.addEventListener("click", (evento) => {
    evento.preventDefault();
    salvarAtual(true);
  });

  botaoAtualizar.addEventListener("click", (evento) => {
    evento.preventDefault();
    comecarOutroTexto();
  });

  botaoExportar.addEventListener("click", exportarPdf);
  botaoCopiaSeguranca.addEventListener("click", baixarCopiaSeguranca);
  botaoExcluir.addEventListener("click", excluirTextoAtual);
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
