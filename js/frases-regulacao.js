// Frases de regulação da agenda neurodivergente.
// Para adicionar uma frase nova, copie uma linha, troque o texto e mantenha a vírgula no fim.
// As frases são pessoais e editáveis: o que ajuda uma pessoa pode não ajudar outra.

const frasesRegulacao = [
  "Você não precisa resolver o dia inteiro agora. Só o próximo passo.",
  "Pausa também faz parte do plano.",
  "Se a bateria social estiver acabando, você pode se retirar por alguns minutos.",
  "Um imprevisto muda o caminho, não apaga o que você já fez.",
  "Respire, tome água e confira o corpo antes de se cobrar.",
  "Descansar sem culpa também é cuidar de você.",
  "Se estiver sobrecarregado, diminua o estímulo antes de decidir.",
  "Você pode pedir licença, tomar um ar e voltar quando der.",
  "Nem tudo que é importante precisa ser feito hoje.",
  "Comece pequeno: abrir, separar ou escrever a primeira linha já conta.",
  "Seu ritmo não precisa acompanhar o ritmo dos outros.",
  "Você pode mudar o plano sem transformar isso em fracasso."
];

function numeroDoDia(data = new Date()) {
  const inicioAno = new Date(data.getFullYear(), 0, 0);
  const diferenca = data - inicioAno;
  return Math.floor(diferenca / 86400000);
}

function fraseDoDia() {
  const indice = numeroDoDia() % frasesRegulacao.length;
  return frasesRegulacao[indice];
}

function mostrarFrase(texto) {
  const elemento = document.querySelector("#frase-regulacao");
  if (elemento) elemento.textContent = texto;
}

function sortearOutraFrase() {
  if (frasesRegulacao.length < 2) return;

  const atual = document.querySelector("#frase-regulacao")?.textContent;
  let novaFrase = atual;

  while (novaFrase === atual) {
    const indice = Math.floor(Math.random() * frasesRegulacao.length);
    novaFrase = frasesRegulacao[indice];
  }

  mostrarFrase(novaFrase);
}

mostrarFrase(fraseDoDia());

const botaoOutraFrase = document.querySelector("#btn-outra-frase");
if (botaoOutraFrase) {
  botaoOutraFrase.addEventListener("click", sortearOutraFrase);
}
