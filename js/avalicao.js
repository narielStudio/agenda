
Nariel
16:33 (há 4 minutos)
para mim

/* Avaliação de ritmo
   Salva no navegador, por data. Fontes criadas pela pessoa entram na lista. */

(function () {
  const raiz = document.querySelector(".avaliacao-ritmo");
  if (!raiz) return;

  const CHAVE_REGISTROS = "agendaNeurodivergenteAvaliacoes";
  const CHAVE_FONTES = "agendaNeurodivergenteFontesRegulacao";
  const CHAVE_FONTES_EXCLUIDAS = "agendaNeurodivergenteFontesExcluidas";
  const CHAVE_FEEDBACK = "agendaNeurodivergenteFeedback";
  const CHAVE_COMPROMISSOS = "agendaNeurodivergenteCompromissos";
  const CHAVE_BASE_COMPROMISSOS = "agendaNeurodivergenteBaseCompromissos";
  const CHAVE_GASTO_ADIADO = "agendaNeurodivergenteGastoAdiado";

  const fontesPadrao = [
    "Fone",
    "Óculos escuros",
    "Meditação",
    "Banho",
    "Série",
    "Música",
    "Respiração",
    "Arte",
    "Passear",
    "Abraço",
    "Dormir",
    "Medicação"
  ];

  const rotulos = {
    dia: {
      titulo: "Como foi o dia",
      opcoes: {
        feliz: "Feliz",
        leve: "Leve",
        cansado: "Cansado",
        exausto: "Exausto"
      }
    },
    sobrecarga: {
      titulo: "Sobrecarga",
      opcoes: {
        nenhuma: "Nenhuma",
        pouca: "Pouca",
        muita: "Muita",
        transbordou: "Transbordou"
      }
    },
    ritmo: {
      titulo: "Ritmo",
      opcoes: {
        lento: "Lento",
        equilibrado: "Equilibrado",
        acelerado: "Acelerado",
        travado: "Travado"
      }
    }
  };

  const caixaFontes = raiz.querySelector(".avaliacao-fontes");
  const campoNovaFonte = raiz.querySelector("#avaliacao-nova-fonte");
  const botaoAdicionarFonte = raiz.querySelector(".avaliacao-adicionar-fonte");
  const modalFerramentas = raiz.querySelector(".avaliacao-modal-ferramentas");
  const botaoAbrirFerramentas = raiz.querySelector(".avaliacao-abrir-ferramentas");
  const botaoFecharFerramentas = raiz.querySelector(".avaliacao-fechar-ferramentas");
  const botaoConcluirFerramentas = raiz.querySelector(".avaliacao-concluir-ferramentas");
  const fontesHoje = raiz.querySelector(".avaliacao-fontes-hoje");
  const campoExcluirFonte = raiz.querySelector("#avaliacao-excluir-fonte");
  const botaoExcluirFonte = raiz.querySelector(".avaliacao-excluir-fonte");
  const status = raiz.querySelector(".avaliacao-status");
  const graficos = raiz.querySelector(".avaliacao-graficos");
  const botoesPeriodo = raiz.querySelectorAll(".avaliacao-periodo");
  const modalResumo = raiz.querySelector(".avaliacao-modal:not(.avaliacao-modal-ferramentas)");
  const botaoAbrirResumo = raiz.querySelector(".avaliacao-abrir-resumo");
  const botaoFecharResumo = raiz.querySelector(".avaliacao-fechar-resumo");
  const campoMes = raiz.querySelector(".avaliacao-mes");
  const botoesNotaAgenda = raiz.querySelectorAll(".agenda-nota");
  const campoSugestao = raiz.querySelector("#agenda-sugestao");
  const botaoSalvarFeedback = raiz.querySelector(".agenda-salvar-feedback");
  const botaoExportarFeedback = raiz.querySelector(".agenda-exportar-feedback");
  const statusFeedback = raiz.querySelector(".agenda-feedback-status");

  let periodoAtual = "semana";
  let notaAgendaAtual = 0;

  function hojeISO() {
    const agora = new Date();
    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, "0");
    const dia = String(agora.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
  }

  function lerJSON(chave, padrao) {
    try {
      const valor = localStorage.getItem(chave);
      return valor ? JSON.parse(valor) : padrao;
    } catch (erro) {
      return padrao;
    }
  }

  function salvarJSON(chave, valor) {
    localStorage.setItem(chave, JSON.stringify(valor));
  }

  function normalizar(texto) {
    return texto
      .trim()
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function fontesPersonalizadas() {
    const fontes = lerJSON(CHAVE_FONTES, []);
    return Array.isArray(fontes) ? fontes.filter(Boolean) : [];
  }

  function fontesExcluidas() {
    const fontes = lerJSON(CHAVE_FONTES_EXCLUIDAS, []);
    return Array.isArray(fontes) ? fontes.filter(Boolean) : [];
  }

  function todasAsFontes() {
    const excluidas = new Set(fontesExcluidas().map(normalizar));
    const vistas = new Set();
    return [...fontesPadrao, ...fontesPersonalizadas()].filter((fonte) => {
      const chave = normalizar(fonte);
      if (excluidas.has(chave) || vistas.has(chave)) return false;
      vistas.add(chave);
      return true;
    });
  }

  function registros() {
    const dados = lerJSON(CHAVE_REGISTROS, {});
    return dados && typeof dados === "object" && !Array.isArray(dados) ? dados : {};
  }

  function registroDeHoje() {
    const dados = registros();
    const registro = dados[hojeISO()] || {};
    return {
      dia: registro.dia || "",
      sobrecarga: registro.sobrecarga || "",
      ritmo: registro.ritmo || "",
      fontes: Array.isArray(registro.fontes) ? registro.fontes : []
    };
  }

  function salvarRegistro(registro) {
    const dados = registros();
    dados[hojeISO()] = registro;
    salvarJSON(CHAVE_REGISTROS, dados);
    status.textContent = "Avaliação de hoje salva.";
    desenharResumo();
  }

  function marcarBotoes() {
    const registro = registroDeHoje();

    raiz.querySelectorAll("[data-grupo]").forEach((grupo) => {
      const nomeGrupo = grupo.dataset.grupo;
      grupo.querySelectorAll(".avaliacao-opcao").forEach((botao) => {
        const selecionado = registro[nomeGrupo] === botao.dataset.valor;
        botao.setAttribute("aria-pressed", String(selecionado));
      });
    });

    caixaFontes.querySelectorAll(".avaliacao-opcao").forEach((botao) => {
      const selecionado = registro.fontes.some(
        (fonte) => normalizar(fonte) === normalizar(botao.dataset.valor)
      );
      botao.setAttribute("aria-pressed", String(selecionado));
    });

    if (fontesHoje) {
      fontesHoje.textContent = registro.fontes.length
        ? `Marcadas hoje: ${registro.fontes.join(", ")}`
        : "Nenhuma ferramenta marcada hoje.";
    }
  }

  function desenharFontes() {
    caixaFontes.innerHTML = "";

    todasAsFontes().forEach((fonte) => {
      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "avaliacao-opcao";
      botao.dataset.valor = fonte;
      botao.textContent = fonte;
      botao.setAttribute("aria-pressed", "false");

      botao.addEventListener("click", () => {
        const registro = registroDeHoje();
        const jaEstava = registro.fontes.some(
          (item) => normalizar(item) === normalizar(fonte)
        );

        registro.fontes = jaEstava
          ? registro.fontes.filter((item) => normalizar(item) !== normalizar(fonte))
          : [...registro.fontes, fonte];

        salvarRegistro(registro);
        marcarBotoes();
      });

      caixaFontes.appendChild(botao);
    });

    if (campoExcluirFonte) {
      const selecionada = campoExcluirFonte.value;
      campoExcluirFonte.innerHTML = "";
      todasAsFontes().forEach((fonte) => {
        const opcao = document.createElement("option");
        opcao.value = fonte;
        opcao.textContent = fonte;
        campoExcluirFonte.appendChild(opcao);
      });
      if ([...campoExcluirFonte.options].some((opcao) => opcao.value === selecionada)) {
        campoExcluirFonte.value = selecionada;
      }
      campoExcluirFonte.disabled = campoExcluirFonte.options.length === 0;
      if (botaoExcluirFonte) botaoExcluirFonte.disabled = campoExcluirFonte.disabled;
    }

    marcarBotoes();
  }

  function adicionarFonte() {
    const nome = campoNovaFonte.value.trim().replace(/\s+/g, " ");
    if (!nome) {
      status.textContent = "Escreva o nome da sua fonte primeiro.";
      campoNovaFonte.focus();
      return;
    }

    const existente = todasAsFontes().find(
      (fonte) => normalizar(fonte) === normalizar(nome)
    );
    const fonteFinal = existente || nome;

    const excluidas = fontesExcluidas();
    if (excluidas.some((fonte) => normalizar(fonte) === normalizar(nome))) {
      salvarJSON(
        CHAVE_FONTES_EXCLUIDAS,
        excluidas.filter((fonte) => normalizar(fonte) !== normalizar(nome))
      );
    }

    if (!existente && !fontesPadrao.some((fonte) => normalizar(fonte) === normalizar(nome))) {
      salvarJSON(CHAVE_FONTES, [...fontesPersonalizadas(), nome]);
    }

    const registro = registroDeHoje();
    if (!registro.fontes.some((fonte) => normalizar(fonte) === normalizar(fonteFinal))) {
      registro.fontes = [...registro.fontes, fonteFinal];
    }

    campoNovaFonte.value = "";
    salvarRegistro(registro);
    desenharFontes();

    const botaoNovo = [...caixaFontes.querySelectorAll(".avaliacao-opcao")].find(
      (botao) => normalizar(botao.dataset.valor) === normalizar(fonteFinal)
    );
    if (botaoNovo) {
      botaoNovo.classList.add("fonte-recem-adicionada");
      botaoNovo.focus();
      setTimeout(() => botaoNovo.classList.remove("fonte-recem-adicionada"), 2500);
    }

    status.textContent = existente
      ? `✓ ${fonteFinal} marcada para hoje.`
      : `✓ ${fonteFinal} adicionada à sua lista e marcada para hoje.`;
  }

  function datasDoPeriodo() {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const datas = [];

    if (periodoAtual === "mes") {
      const [anoSelecionado, mesSelecionado] = (campoMes.value || "").split("-").map(Number);
      const ano = anoSelecionado || hoje.getFullYear();
      const mes = mesSelecionado ? mesSelecionado - 1 : hoje.getMonth();
      const ultimoDia = new Date(ano, mes + 1, 0).getDate();

      for (let dia = 1; dia <= ultimoDia; dia += 1) {
        datas.push(new Date(ano, mes, dia));
      }
    } else {
      const diaSemana = hoje.getDay();
      const diferencaParaSegunda = diaSemana === 0 ? -6 : 1 - diaSemana;
      const segunda = new Date(hoje);
      segunda.setDate(hoje.getDate() + diferencaParaSegunda);

      for (let i = 0; i < 7; i += 1) {
        const data = new Date(segunda);
        data.setDate(segunda.getDate() + i);
        datas.push(data);
      }
    }

    return datas.map((data) => {
      const ano = data.getFullYear();
      const mes = String(data.getMonth() + 1).padStart(2, "0");
      const dia = String(data.getDate()).padStart(2, "0");
      return `${ano}-${mes}-${dia}`;
    });
  }

  function criarGrafico(titulo, contagens, total) {
    const secao = document.createElement("section");
    secao.className = "avaliacao-grafico";

    const cabecalho = document.createElement("h5");
    cabecalho.textContent = titulo;
    secao.appendChild(cabecalho);

    Object.entries(contagens).forEach(([rotulo, quantidade]) => {
      const porcentagem = total ? Math.round((quantidade / total) * 100) : 0;

      const linha = document.createElement("div");
      linha.className = "avaliacao-barra-linha";

      const nome = document.createElement("span");
      nome.textContent = rotulo;

      const fundo = document.createElement("div");
      fundo.className = "avaliacao-barra-fundo";

      const barra = document.createElement("div");
      barra.className = "avaliacao-barra";
      barra.style.width = `${porcentagem}%`;
      fundo.appendChild(barra);

      const valor = document.createElement("span");
      valor.className = "avaliacao-barra-valor";
      valor.textContent = `${porcentagem}%`;

      linha.append(nome, fundo, valor);
      secao.appendChild(linha);
    });

    return secao;
  }


  function criarRelatorioEnergia(datas) {
    const compromissos = lerJSON(CHAVE_COMPROMISSOS, []);
    const lista = Array.isArray(compromissos) ? compromissos : [];
    const hoje = hojeISO();
    const baseSalva = Number(localStorage.getItem(CHAVE_BASE_COMPROMISSOS));
    const base = Number.isFinite(baseSalva) && baseSalva > 0 ? baseSalva : 5;
    const gastoAdiadoSalvo = Number(localStorage.getItem(CHAVE_GASTO_ADIADO));
    const gastoAdiado = Number.isFinite(gastoAdiadoSalvo) && gastoAdiadoSalvo >= 0 ? gastoAdiadoSalvo : 2;
    const capacidadeDia = base * 3;

    const porDia = datas.map((data) => {
      const doDia = lista.filter((item) => item.data === data);
      const feitos = doDia.filter((item) => item.feito && data <= hoje);
      const adiados = doDia.filter((item) => !item.feito && data < hoje);
      const gastoFeitos = feitos.reduce((soma, item) => soma + (Number(item.energia) || 3), 0);
      return {
        data,
        feitos,
        adiados,
        gasto: gastoFeitos + adiados.length * gastoAdiado
      };
    });

    const feitos = porDia.flatMap((dia) => dia.feitos);
    const adiados = porDia.flatMap((dia) => dia.adiados);
    const gastoTotal = porDia.reduce((soma, dia) => soma + dia.gasto, 0);
    const totais = [1, 2, 3, 4, 5].map((energia) =>
      feitos.filter((item) => (Number(item.energia) || 3) === energia).length
    );

    const secao = document.createElement("section");
    secao.className = "avaliacao-energia";

    const titulo = document.createElement("h5");
    const rotuloMes = periodoAtual === "mes" && campoMes.value
      ? new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(
          new Date(`${campoMes.value}-02T12:00:00`)
        )
      : "da semana";
    titulo.textContent = periodoAtual === "mes"
      ? `Energia total do mês · ${rotuloMes}`
      : "Energia total da semana";
    secao.appendChild(titulo);

    const baseArea = document.createElement("div");
    baseArea.className = "avaliacao-energia-base";
    baseArea.innerHTML = `
      <label>
        Sua base de compromissos:
        <input class="avaliacao-base-compromissos" type="number" min="1" max="12" step="1" value="${base}">
        por dia
      </label>
      <p>média calculada em cima da sua rotina</p>
      <p>
        <label>
          Compromissos adiados gasto de energia:
          <input class="avaliacao-gasto-adiado" type="number" min="0" max="5" step="0.5" value="${gastoAdiado}">
        </label>
      </p>
    `;
    secao.appendChild(baseArea);

    const campoBase = baseArea.querySelector(".avaliacao-base-compromissos");
    const campoGastoAdiado = baseArea.querySelector(".avaliacao-gasto-adiado");
    campoGastoAdiado.addEventListener("change", () => {
      const novoGasto = Math.min(5, Math.max(0, Number(campoGastoAdiado.value) || 0));
      localStorage.setItem(CHAVE_GASTO_ADIADO, String(novoGasto));
      desenharResumo();
    });

    campoBase.addEventListener("change", () => {
      const novaBase = Math.min(12, Math.max(1, Number(campoBase.value) || 5));
      localStorage.setItem(CHAVE_BASE_COMPROMISSOS, String(novaBase));
      desenharResumo();
    });

    const linhas = [
      `Gasto total de energia: ${gastoTotal}`,
      ...totais.map((total, indice) => `Total de ${indice + 1}: ${total}`),
      `Compromissos adiados: ${adiados.length}`
    ];
    const listaTotais = document.createElement("ul");
    listaTotais.className = "avaliacao-energia-totais";
    linhas.forEach((linha) => {
      const item = document.createElement("li");
      item.textContent = linha;
      listaTotais.appendChild(item);
    });
    secao.appendChild(listaTotais);

    const largura = 640;
    const altura = 260;
    const margem = { topo: 18, direita: 18, baixo: 34, esquerda: 86 };
    const larguraGrafico = largura - margem.esquerda - margem.direita;
    const alturaGrafico = altura - margem.topo - margem.baixo;
    const maiorGasto = Math.max(...porDia.map((dia) => dia.gasto), 0);
    const teto = Math.max(capacidadeDia * 1.4, maiorGasto * 1.15, 10);
    const y = (valor) => margem.topo + alturaGrafico - (valor / teto) * alturaGrafico;
    const x = (indice) => margem.esquerda + (porDia.length === 1 ? larguraGrafico / 2 : (indice / (porDia.length - 1)) * larguraGrafico);
    const limiteVivendo = capacidadeDia * 0.7;
    const limiteAtencao = capacidadeDia;

    const pontos = porDia.map((dia, indice) => `${x(indice)},${y(dia.gasto)}`).join(" ");
    const rotulosDias = porDia.map((dia, indice) => {
      const numeroDia = Number(dia.data.slice(-2));
      const mostrar = periodoAtual === "semana" || numeroDia === 1 || numeroDia % 5 === 0 || indice === porDia.length - 1;
      return mostrar ? `<text x="${x(indice)}" y="${altura - 10}" text-anchor="middle">${numeroDia}</text>` : "";
    }).join("");

    const grafico = document.createElement("div");
    grafico.className = "avaliacao-energia-grafico";
    grafico.innerHTML = `
      <svg viewBox="0 0 ${largura} ${altura}" role="img" aria-label="Gráfico de energia por dia, com faixas vivendo, atenção e sobrecarga">
        <rect x="${margem.esquerda}" y="${y(teto)}" width="${larguraGrafico}" height="${y(limiteAtencao) - y(teto)}" class="faixa-sobrecarga"></rect>
        <rect x="${margem.esquerda}" y="${y(limiteAtencao)}" width="${larguraGrafico}" height="${y(limiteVivendo) - y(limiteAtencao)}" class="faixa-atencao"></rect>
        <rect x="${margem.esquerda}" y="${y(limiteVivendo)}" width="${larguraGrafico}" height="${y(0) - y(limiteVivendo)}" class="faixa-vivendo"></rect>
        <text x="8" y="${(y(teto) + y(limiteAtencao)) / 2}">Sobrecarga</text>
        <text x="8" y="${(y(limiteAtencao) + y(limiteVivendo)) / 2}">Atenção</text>
        <text x="8" y="${(y(limiteVivendo) + y(0)) / 2}">Vivendo</text>
        <polyline points="${pontos}" fill="none" class="linha-energia"></polyline>
        ${porDia.map((dia, indice) => `<circle cx="${x(indice)}" cy="${y(dia.gasto)}" r="3.5" class="ponto-energia"><title>Dia ${Number(dia.data.slice(-2))}: ${dia.gasto} de energia</title></circle>`).join("")}
        ${rotulosDias}
      </svg>
    `;
    secao.appendChild(grafico);
    return secao;
  }

  function desenharResumo() {
    const dados = registros();
    const lista = datasDoPeriodo()
      .map((data) => dados[data])
      .filter(Boolean);

    graficos.innerHTML = "";

    if (!lista.length) {
      const aviso = document.createElement("p");
      aviso.className = "avaliacao-sem-registro";
      aviso.textContent = "Ainda não há avaliação registrada neste período.";
      graficos.appendChild(aviso);
      graficos.appendChild(criarRelatorioEnergia(datasDoPeriodo()));
      return;
    }

    Object.entries(rotulos).forEach(([grupo, definicao]) => {
      const respostas = lista.filter((registro) => registro[grupo]);
      if (!respostas.length) return;

      const contagens = {};
      Object.entries(definicao.opcoes).forEach(([valor, rotulo]) => {
        contagens[rotulo] = respostas.filter(
          (registro) => registro[grupo] === valor
        ).length;
      });

      graficos.appendChild(criarGrafico(definicao.titulo, contagens, respostas.length));
    });

    const contagensFontes = {};
    const fontesDoHistorico = [...new Set(
      lista.flatMap((registro) => Array.isArray(registro.fontes) ? registro.fontes : [])
    )];
    fontesDoHistorico.forEach((fonte) => {
      contagensFontes[fonte] = lista.filter((registro) =>
        Array.isArray(registro.fontes) &&
        registro.fontes.some((item) => normalizar(item) === normalizar(fonte))
      ).length;
    });

    const fontesUsadas = Object.fromEntries(
      Object.entries(contagensFontes).filter(([, quantidade]) => quantidade > 0)
    );

    if (Object.keys(fontesUsadas).length) {
      graficos.appendChild(
        criarGrafico("Fontes de regulação", fontesUsadas, lista.length)
      );
    }

    graficos.appendChild(criarRelatorioEnergia(datasDoPeriodo()));
  }

  raiz.querySelectorAll("[data-grupo]").forEach((grupo) => {
    const nomeGrupo = grupo.dataset.grupo;

    grupo.querySelectorAll(".avaliacao-opcao").forEach((botao) => {
      botao.addEventListener("click", () => {
        const registro = registroDeHoje();
        registro[nomeGrupo] =
          registro[nomeGrupo] === botao.dataset.valor ? "" : botao.dataset.valor;
        salvarRegistro(registro);
        marcarBotoes();
      });
    });
  });

  function excluirFonte() {
    const fonte = campoExcluirFonte?.value;
    if (!fonte) return;

    if (!confirm(`Excluir "${fonte}" da sua lista?

Os dias já registrados continuam guardados.`)) {
      return;
    }

    salvarJSON(
      CHAVE_FONTES,
      fontesPersonalizadas().filter((item) => normalizar(item) !== normalizar(fonte))
    );
    salvarJSON(CHAVE_FONTES_EXCLUIDAS, [
      ...fontesExcluidas().filter((item) => normalizar(item) !== normalizar(fonte)),
      fonte
    ]);

    desenharFontes();
    desenharResumo();
    status.textContent = `${fonte} saiu da sua lista. O histórico foi preservado.`;
  }

  function abrirFerramentas() {
    desenharFontes();
    modalFerramentas.hidden = false;
    botaoFecharFerramentas.focus();
  }

  function fecharFerramentas() {
    modalFerramentas.hidden = true;
    botaoAbrirFerramentas.focus();
  }

  botaoAbrirFerramentas.addEventListener("click", abrirFerramentas);
  botaoFecharFerramentas.addEventListener("click", fecharFerramentas);
  botaoConcluirFerramentas.addEventListener("click", fecharFerramentas);
  modalFerramentas.addEventListener("click", (evento) => {
    if (evento.target === modalFerramentas) fecharFerramentas();
  });
  botaoExcluirFonte.addEventListener("click", excluirFonte);
  botaoAdicionarFonte.addEventListener("click", adicionarFonte);
  campoNovaFonte.addEventListener("keydown", (evento) => {
    if (evento.key === "Enter") {
      evento.preventDefault();
      adicionarFonte();
    }
  });

  botoesPeriodo.forEach((botao) => {
    botao.addEventListener("click", () => {
      periodoAtual = botao.dataset.periodo;
      botoesPeriodo.forEach((item) => {
        item.setAttribute("aria-pressed", String(item === botao));
      });
      desenharResumo();
    });
  });

  function feedbacksSalvos() {
    const lista = lerJSON(CHAVE_FEEDBACK, []);
    return Array.isArray(lista) ? lista : [];
  }

  function marcarNotaAgenda() {
    botoesNotaAgenda.forEach((botao) => {
      botao.setAttribute(
        "aria-pressed",
        String(Number(botao.dataset.nota) === notaAgendaAtual)
      );
    });
  }

  botoesNotaAgenda.forEach((botao) => {
    botao.addEventListener("click", () => {
      notaAgendaAtual = Number(botao.dataset.nota);
      marcarNotaAgenda();
      statusFeedback.textContent = `Nota ${notaAgendaAtual} selecionada.`;
    });
  });

  botaoSalvarFeedback.addEventListener("click", () => {
    const sugestao = campoSugestao.value.trim();

    if (!notaAgendaAtual && !sugestao) {
      statusFeedback.textContent = "Escolha uma nota ou escreva uma sugestão primeiro.";
      return;
    }

    const lista = feedbacksSalvos();
    lista.push({
      data: new Date().toISOString(),
      nota: notaAgendaAtual || null,
      sugestao
    });
    salvarJSON(CHAVE_FEEDBACK, lista);

    campoSugestao.value = "";
    notaAgendaAtual = 0;
    marcarNotaAgenda();
    statusFeedback.textContent = "✓ Avaliação da agenda salva. Obrigada pelo feedback!";
  });

  botaoExportarFeedback.addEventListener("click", () => {
    const lista = feedbacksSalvos();
    if (!lista.length) {
      statusFeedback.textContent = "Ainda não há feedback salvo para exportar.";
      return;
    }

    const texto = lista.map((item) => {
      const data = new Date(item.data).toLocaleString("pt-BR");
      return `Data: ${data}
Nota: ${item.nota || "sem nota"}
Sugestão: ${item.sugestao || "sem sugestão"}`;
    }).join("\n\n---\n\n");

    const arquivo = new Blob([texto], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(arquivo);
    link.download = "feedback-agenda-neurodivergente.txt";
    link.click();
    URL.revokeObjectURL(link.href);
    statusFeedback.textContent = "✓ Feedback exportado em arquivo de texto.";
  });

  function abrirResumo() {
    desenharResumo();
    modalResumo.hidden = false;
    botaoFecharResumo.focus();
  }

  function fecharResumo() {
    modalResumo.hidden = true;
    botaoAbrirResumo.focus();
  }

  botaoAbrirResumo.addEventListener("click", abrirResumo);
  botaoFecharResumo.addEventListener("click", fecharResumo);
  modalResumo.addEventListener("click", (evento) => {
    if (evento.target === modalResumo) fecharResumo();
  });
  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && !modalFerramentas.hidden) fecharFerramentas();
    else if (evento.key === "Escape" && !modalResumo.hidden) fecharResumo();
  });

  campoMes.value = hojeISO().slice(0, 7);
  campoMes.addEventListener("change", () => {
    periodoAtual = "mes";
    botoesPeriodo.forEach((item) => {
      item.setAttribute("aria-pressed", String(item.dataset.periodo === "mes"));
    });
    desenharResumo();
  });

  desenharFontes();
  desenharResumo();
})();
