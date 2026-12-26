const coresPadrao = {
  urgente: "#F4A6A6",
  importanteBom: "#A8D8B9",
  importante: "#F7D774",
  adiavel: "#B9CDE8"
};

const nomesCategorias = {
  urgente: "Urgente",
  importanteBom: "Importante bom",
  importante: "Importante",
  adiavel: "Adiável"
};

const compromissoExemplo = {
  id: "compromisso-exemplo",
  data: "2026-12-22",
  inicio: "10:00",
  fim: "11:00",
  titulo: "Exemplo — clique para editar",
  categoria: "importanteBom",
  energia: 2,
  feito: false
};

function carregarCompromissos() {
  try {
    const salvo = localStorage.getItem("agendaNeurodivergenteCompromissos");
    if (!salvo) return [{ ...compromissoExemplo }];

    const lista = JSON.parse(salvo);
    return Array.isArray(lista) ? lista : [];
  } catch (erro) {
    console.warn("Não foi possível carregar os compromissos salvos.", erro);
    return [{ ...compromissoExemplo }];
  }
}

const dados = {
  cores: { ...coresPadrao },
  compromissos: carregarCompromissos()
};

const diasDaSemana = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
let inicioSemana = segundaDaSemana(new Date());
let compromissoEditandoId = null;
let dataSelecionada = dataISO(new Date());

function salvarCompromissos() {
  localStorage.setItem(
    "agendaNeurodivergenteCompromissos",
    JSON.stringify(dados.compromissos)
  );
}

function dataISO(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

function segundaDaSemana(data) {
  const copia = new Date(data.getFullYear(), data.getMonth(), data.getDate());
  const diferenca = (copia.getDay() + 6) % 7;
  copia.setDate(copia.getDate() - diferenca);
  return copia;
}

function formatarDataLonga(iso) {
  const [ano, mes, dia] = iso.split("-").map(Number);
  const data = new Date(ano, mes - 1, dia);
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(data);
}

function atualizarTitulo(inicio) {
  const fim = new Date(inicio);
  fim.setDate(inicio.getDate() + 6);

  const formato = new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  document.querySelector("#titulo-semana").textContent =
    `${inicio.getDate()} a ${formato.format(fim)}`;
}

function criarFormularioDoPainel() {
  const painel = document.querySelector("#painel-dia");
  if (!painel) return;

  if (!painel.querySelector("#painel-dia-titulo")) {
    const titulo = document.createElement("h3");
    titulo.id = "painel-dia-titulo";
    painel.appendChild(titulo);
  }

  if (!painel.querySelector("#painel-dia-lista")) {
    const lista = document.createElement("div");
    lista.id = "painel-dia-lista";
    painel.appendChild(lista);
  }

  if (painel.querySelector("#form-compromisso")) return;

  const formulario = document.createElement("form");
  formulario.id = "form-compromisso";
  formulario.className = "form-compromisso";
  formulario.innerHTML = `
    <label>
      Título
      <input id="campo-titulo" type="text" placeholder="Ex.: consulta, estudo, descanso" required>
    </label>

    <label>
      Detalhes
      <textarea id="campo-detalhes" rows="3" placeholder="Anotações completamentares"></textarea>
    </label>

    <div class="form-compromisso-linha">
      <label>
        Início
        <input id="campo-inicio" type="time" value="09:00" required>
      </label>
      <label>
        Fim
        <input id="campo-fim" type="time" value="10:00">
      </label>
    </div>

    <label>
      Categoria
      <select id="campo-categoria">
        <option value="urgente">Urgente</option>
        <option value="importanteBom">Importante bom</option>
        <option value="importante">Importante</option>
        <option value="adiavel">Adiável</option>
      </select>
    </label>

    <label>
      Energia necessária (1 a 5)
      <input id="campo-energia" type="number" min="1" max="5" value="3">
    </label>

    <label class="campo-feito">
      <input id="campo-feito" type="checkbox">
      Já fiz
    </label>

    <div class="form-compromisso-botoes">
      <button type="submit" id="btn-salvar-compromisso">Salvar compromisso</button>
      <button type="button" id="btn-excluir-compromisso" hidden>Excluir</button>
      <button type="button" id="btn-fechar-painel">Fechar</button>
    </div>
  `;

  painel.appendChild(formulario);

  formulario.addEventListener("submit", salvarFormulario);
  formulario.querySelector("#btn-excluir-compromisso").addEventListener("click", excluirCompromisso);
  formulario.querySelector("#btn-fechar-painel").addEventListener("click", () => painel.close());
}

function preencherFormulario(item) {
  document.querySelector("#campo-titulo").value = item?.titulo || "";
  document.querySelector("#campo-detalhes").value = item?.detalhes || "";
  document.querySelector("#campo-inicio").value = item?.inicio || "09:00";
  document.querySelector("#campo-fim").value = item?.fim || "10:00";
  document.querySelector("#campo-categoria").value = item?.categoria || "importante";
  document.querySelector("#campo-energia").value = item?.energia || 3;
  document.querySelector("#campo-feito").checked = Boolean(item?.feito);
  document.querySelector("#btn-excluir-compromisso").hidden = !item;
  document.querySelector("#btn-salvar-compromisso").textContent = item
    ? "Salvar alterações"
    : "Adicionar compromisso";
}

function abrirPainelDoDia(data, item = null) {
  criarFormularioDoPainel();

  const painel = document.querySelector("#painel-dia");
  const titulo = document.querySelector("#painel-dia-titulo");
  const lista = document.querySelector("#painel-dia-lista");

  dataSelecionada = data;
  compromissoEditandoId = item?.id || null;
  titulo.textContent = item
    ? `Editar compromisso · ${formatarDataLonga(data)}`
    : `Novo compromisso · ${formatarDataLonga(data)}`;

  const compromissosDoDia = dados.compromissos
    .filter((compromisso) => compromisso.data === data)
    .sort((a, b) => a.inicio.localeCompare(b.inicio));

  lista.innerHTML = "";
  if (compromissosDoDia.length === 0) {
    const vazio = document.createElement("p");
    vazio.className = "painel-dia-vazio";
    vazio.textContent = "Nenhum compromisso neste dia ainda.";
    lista.appendChild(vazio);
  } else {
    compromissosDoDia.forEach((compromisso) => {
      const linha = document.createElement("button");
      linha.type = "button";
      linha.className = "painel-dia-item";
      linha.style.backgroundColor = dados.cores[compromisso.categoria];
      linha.textContent = `${compromisso.inicio} · ${compromisso.titulo}`;
      linha.addEventListener("click", () => abrirPainelDoDia(data, compromisso));
      lista.appendChild(linha);
    });
  }

  preencherFormulario(item);

  if (!painel.open) painel.showModal();
  document.querySelector("#campo-titulo").focus();
}

function salvarFormulario(evento) {
  evento.preventDefault();

  const titulo = document.querySelector("#campo-titulo").value.trim();
  if (!titulo) return;

  const compromisso = {
    id: compromissoEditandoId || `compromisso-${Date.now()}`,
    data: dataSelecionada,
    inicio: document.querySelector("#campo-inicio").value || "09:00",
    fim: document.querySelector("#campo-fim").value || "",
    titulo,
    detalhes: document.querySelector("#campo-detalhes").value.trim(),
    categoria: document.querySelector("#campo-categoria").value,
    energia: Number(document.querySelector("#campo-energia").value || 3),
    feito: document.querySelector("#campo-feito").checked
  };

  if (compromissoEditandoId) {
    dados.compromissos = dados.compromissos.map((item) =>
      item.id === compromissoEditandoId ? compromisso : item
    );
  } else {
    dados.compromissos.push(compromisso);
  }

  salvarCompromissos();
  document.querySelector("#painel-dia").close();
  desenharSemana();
}

function excluirCompromisso() {
  if (!compromissoEditandoId) return;

  dados.compromissos = dados.compromissos.filter(
    (item) => item.id !== compromissoEditandoId
  );
  salvarCompromissos();
  document.querySelector("#painel-dia").close();
  desenharSemana();
}

function criarCard(item) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = `compromisso categoria-${item.categoria}${item.feito ? " compromisso-feito" : ""}`;
  card.style.backgroundColor = dados.cores[item.categoria];

  const horario = document.createElement("span");
  horario.className = "compromisso-horario";
  horario.textContent = item.fim ? `${item.inicio}–${item.fim}` : item.inicio;

  const titulo = document.createElement("strong");
  titulo.textContent = item.titulo;

  const categoria = document.createElement("span");
  categoria.className = "compromisso-categoria";
  categoria.textContent = `${nomesCategorias[item.categoria]} · energia ${item.energia || 3}`;


  card.append(horario, titulo);
  
  if (item.detalhes) {
    const detalhes = document.createElement("span");
    detalhes.className = "compromisso-detalhes";
    detalhes.textContent = item.detalhes;
    card.appendChild(detalhes);
  }

  card.appendChild(categoria);
  card.addEventListener("click", () => abrirPainelDoDia(item.data, item));
  return card;

  
}

function criarEspacoVazio(data, numero) {
  const espaco = document.createElement("button");
  espaco.type = "button";
  espaco.className = "espaco-compromisso";
  espaco.innerHTML = `<span>+</span><small>Adicionar</small>`;
  espaco.setAttribute("aria-label", `Adicionar compromisso ${numero} em ${formatarDataLonga(data)}`);
  espaco.addEventListener("click", () => abrirPainelDoDia(data));
  return espaco;
}

function desenharSemana() {
  const semana = document.querySelector("#semana");
  const hojeISO = dataISO(new Date());
  semana.innerHTML = "";
  atualizarTitulo(inicioSemana);

  diasDaSemana.forEach((nomeDia, indice) => {
    const data = new Date(inicioSemana);
    data.setDate(inicioSemana.getDate() + indice);
    const iso = dataISO(data);
    const compromissosDoDia = dados.compromissos
      .filter((item) => item.data === iso)
      .sort((a, b) => a.inicio.localeCompare(b.inicio));

    const coluna = document.createElement("section");
    coluna.className = `dia-semana${iso === hojeISO ? " dia-hoje" : ""}`;
    coluna.dataset.data = iso;

    const titulo = document.createElement("h4");
    titulo.innerHTML = `${nomeDia}<span>${data.getDate()}</span>${iso === hojeISO ? "<small>Hoje</small>" : ""}`;

    const lista = document.createElement("div");
    lista.className = "lista-compromissos";

    compromissosDoDia.forEach((item) => lista.appendChild(criarCard(item)));

    const espacosVisiveis = Math.max(0, 5 - compromissosDoDia.length);
    for (let i = 0; i < espacosVisiveis; i += 1) {
      lista.appendChild(criarEspacoVazio(iso, compromissosDoDia.length + i + 1));
    }

    const adicionar = document.createElement("button");
    adicionar.type = "button";
    adicionar.className = "btn-adicionar-dia";
    adicionar.textContent = "+ Novo compromisso";
    adicionar.setAttribute("aria-label", `Adicionar compromisso em ${formatarDataLonga(iso)}`);
    adicionar.addEventListener("click", () => abrirPainelDoDia(iso));

    coluna.append(titulo, lista, adicionar);
    semana.appendChild(coluna);
  });
}

document.querySelector("#semana-anterior").addEventListener("click", () => {
  inicioSemana.setDate(inicioSemana.getDate() - 7);
  desenharSemana();
});

document.querySelector("#semana-seguinte").addEventListener("click", () => {
  inicioSemana.setDate(inicioSemana.getDate() + 7);
  desenharSemana();
});

document.querySelector("#voltar-hoje").addEventListener("click", () => {
  inicioSemana = segundaDaSemana(new Date());
  desenharSemana();

  if (window.innerWidth <= 768) {
    const colunaHoje = document.querySelector(".dia-hoje");
    if (colunaHoje) {
      colunaHoje.scrollIntoView({
        behavior: "smooth", 
        block: "nearest",
        inline: "center"
      });
    }
  }
});

criarFormularioDoPainel();
desenharSemana();