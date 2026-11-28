const priceByItem = { seasonal: { size: 2, monthly: 1490 }, move: { size: 4, monthly: 2490 }, hobby: { size: 2, monthly: 1790 }, furniture: { size: 6, monthly: 3490 } };
const termInput = document.querySelector('#term');
const termValue = document.querySelector('#termValue');
const priceOutput = document.querySelector('#price');
const sizeOutput = document.querySelector('#size');
let selectedItem = 'seasonal';
const formatPrice = value => new Intl.NumberFormat('ru-RU').format(value);
function updateEstimate() {
  const term = Number(termInput.value), option = priceByItem[selectedItem];
  termValue.textContent = `${term} ${term === 1 ? 'месяц' : term < 5 ? 'месяца' : 'месяцев'}`;
  priceOutput.textContent = formatPrice(option.monthly * term);
  sizeOutput.textContent = `${option.size} м²`;
}
document.querySelectorAll('.choice').forEach(button => button.addEventListener('click', () => {
  document.querySelector('.choice.active')?.classList.remove('active'); button.classList.add('active'); selectedItem = button.dataset.item; updateEstimate();
}));
termInput.addEventListener('input', updateEstimate);
const toast = document.querySelector('#toast');
document.querySelector('#reserveButton').addEventListener('click', () => { toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 3500); });
const chat = document.querySelector('#chat');
const openChat = () => chat.classList.add('open');
document.querySelector('#chatLaunch').addEventListener('click', openChat);
document.querySelector('#openChat').addEventListener('click', openChat);
document.querySelector('#closeChat').addEventListener('click', () => chat.classList.remove('open'));
const answers = {
  'стоимость': 'Стоимость зависит от размера бокса и срока аренды Примерную цену можно рассчитать в калькуляторе на сайте',
  'размер': 'Выберите тип вещей в калькуляторе Мы покажем ориентировочную площадь и стоимость хранения',
  'хранить': 'Обычно хранят одежду, мебель, технику, книги, велосипеды и сезонные вещи Продукты, животных, оружие и опасные материалы хранить нельзя',
  'забрать': 'Вы можете приехать к боксу в часы доступа и забрать нужные вещи Доступ предоставляется по персональному ключу'
};
function botAnswer(text) { const key = Object.keys(answers).find(k => text.toLowerCase().includes(k)); return key ? answers[key] : 'Я пока отвечаю только на основные вопросы о хранении Попробуйте спросить о стоимости, размере бокса, доступных вещах или получении доступа'; }
const messages = document.querySelector('#messages');
function addMessage(text, type) { const div = document.createElement('div'); div.className = `message ${type}`; div.textContent = text; messages.appendChild(div); messages.scrollTop = messages.scrollHeight; }
function ask(text) { if (!text.trim()) return; addMessage(text, 'user'); setTimeout(() => addMessage(botAnswer(text), 'bot'), 520); }
document.querySelectorAll('.quick button').forEach(button => button.addEventListener('click', () => ask(button.textContent)));
document.querySelector('#chatForm').addEventListener('submit', event => { event.preventDefault(); const input = document.querySelector('#chatInput'); ask(input.value); input.value = ''; });
updateEstimate();
