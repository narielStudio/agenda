// Checklist da agenda neurodivergente — v2.
// Usa a estrutura que já existe: .col3 ul li, com textarea e checkbox em cada item.
// O botão .btncheck limpa os concluídos, mantendo os que ainda não foram feitos.
// Correções da v2: desfazer a limpeza também tira do histórico (não duplica
// no relatório depois), e caixinha marcada sem texto volta desmarcada ao limpar.

const CHAVE_CHECKLIST = "agendaNeurodivergenteChecklist";
const CHAVE_CONCLUIDOS = "agendaNeurodivergenteChecklistConcluidos";

const listaChecklist = document.querySelector(".col3 ul");
const botaoLimparChecklist = document.querySelector(".btncheck");

let ultimoEstadoAntesDeLimpar = null;
let ultimoLoteDeLimpeza = null;

function itensDoChecklist() {
  if (!listaChecklist) return [];
  return [...listaChecklist.querySelectorAll(":scope > li")];
}

function lerItensDaTela() {
  return itensDoChecklist().map((item) => {
    const campo = item.querySelector("textarea");
    const caixa = item.querySelector('input[type="checkbox"]');
    return {
      texto: campo ? campo.value : "",
      feito: caixa ? caixa.checked : false
    };
  });
}

function salvarChecklist() {
  localStorage.setItem(CHAVE_CHECKLIST, JSON.stringify(lerItensDaTela()));
}

function carregarChecklist() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_CHECKLIST) || "[]");
    if (!Array.isArray(salvo)) return;

    itensDoChecklist().forEach((item, indice) => {
      const dados = salvo[indice];
      if (!dados) return;

      const campo = item.querySelector("textarea");
      const caixa = item.querySelector('input[type="checkbox"]');
      if (campo) campo.value = dados.texto || "";
      if (caixa) caixa.checked = Boolean(dados.feito);
    });
  } catch {
    // Se o dado salvo estiver quebrado, a agenda continua abrindo normalmente.
  }
}

function atualizarVisualDoItem(item) {
  const caixa = item.querySelector('input[type="checkbox"]');
  item.classList.toggle("check-feito", Boolean(caixa && caixa.checked));
}

function atualizarVisualDoChecklist() {
  itensDoChecklist().forEach(atualizarVisualDoItem);
}

function lerHistoricoDeConcluidos() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_CONCLUIDOS) || "[]");
    return Array.isArray(salvo) ? salvo : [];
  } catch {
    return [];
  }
}

function guardarConcluidos(itensConcluidos) {
  if (!itensConcluidos.length) return null;

  const agora = new Date().toISOString();
  // Cada limpeza ganha um lote, para o "Desfazer" conseguir
  // tirar exatamente esses itens do histórico, sem duplicar depois.
  const lote = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const novos = itensConcluidos.map((item) => ({
    texto: item.texto,
    concluidoEm: agora,
    lote
  }));

  localStorage.setItem(
    CHAVE_CONCLUIDOS,
    JSON.stringify([...lerHistoricoDeConcluidos(), ...novos])
  );
  return lote;
}

function removerLoteDoHistorico(lote) {
  if (!lote) return;
  const restantes = lerHistoricoDeConcluidos().filter(
    (item) => item.lote !== lote
  );
  localStorage.setItem(CHAVE_CONCLUIDOS, JSON.stringify(restantes));
}

function aplicarItensNaTela(itens) {
  itensDoChecklist().forEach((item, indice) => {
    const dados = itens[indice] || { texto: "", feito: false };
    const campo = item.querySelector("textarea");
    const caixa = item.querySelector('input[type="checkbox"]');

    if (campo) campo.value = dados.texto || "";
    if (caixa) caixa.checked = Boolean(dados.feito);
  });

  atualizarVisualDoChecklist();
  salvarChecklist();
}

function limparConcluidos() {
  const atuais = lerItensDaTela();
  const concluidos = atuais.filter(
    (item) => item.feito && item.texto.trim() !== ""
  );
  const restantes = atuais
    .filter((item) => !(item.feito && item.texto.trim() !== ""))
    // Caixinha marcada sem texto não é tarefa feita: volta desmarcada,
    // para a linha em branco não ficar riscada depois da limpeza.
    .map((item) =>
      item.texto.trim() === "" ? { texto: item.texto, feito: false } : item
    );

  if (!concluidos.length) return;

  ultimoEstadoAntesDeLimpar = atuais;
  ultimoLoteDeLimpeza = guardarConcluidos(concluidos);
  aplicarItensNaTela(restantes);
  mostrarBotaoDesfazer();
}

function mostrarBotaoDesfazer() {
  if (!botaoLimparChecklist || !ultimoEstadoAntesDeLimpar) return;

  let botaoDesfazer = document.querySelector(".btncheck-desfazer");

  if (!botaoDesfazer) {
    botaoDesfazer = document.createElement("button");
    botaoDesfazer.type = "button";
    botaoDesfazer.className = "btncheck-desfazer";
    botaoDesfazer.textContent = "Desfazer";
    botaoLimparChecklist.insertAdjacentElement("afterend", botaoDesfazer);

    botaoDesfazer.addEventListener("click", () => {
      if (!ultimoEstadoAntesDeLimpar) return;
      aplicarItensNaTela(ultimoEstadoAntesDeLimpar);
      removerLoteDoHistorico(ultimoLoteDeLimpeza);
      ultimoEstadoAntesDeLimpar = null;
      ultimoLoteDeLimpeza = null;
      botaoDesfazer.remove();
    });
  }

  // Se a pessoa não quiser desfazer, o botão some sozinho depois de 12 segundos.
  clearTimeout(botaoDesfazer._tempoParaSumir);
  botaoDesfazer._tempoParaSumir = setTimeout(() => {
    ultimoEstadoAntesDeLimpar = null;
    ultimoLoteDeLimpeza = null;
    botaoDesfazer.remove();
  }, 12000);
}

if (listaChecklist) {
  carregarChecklist();
  atualizarVisualDoChecklist();

  listaChecklist.addEventListener("input", (evento) => {
    const item = evento.target.closest("li");
    if (item) atualizarVisualDoItem(item);
    salvarChecklist();
  });

  listaChecklist.addEventListener("change", (evento) => {
    const item = evento.target.closest("li");
    if (item) atualizarVisualDoItem(item);
    salvarChecklist();
  });
}

if (botaoLimparChecklist) {
  botaoLimparChecklist.title = "Limpar concluídos";
  botaoLimparChecklist.setAttribute("aria-label", "Limpar concluídos do checklist");
  botaoLimparChecklist.addEventListener("click", limparConcluidos);
}
