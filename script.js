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
const chat = document.querySelector('#chat');
const openChat = () => chat.classList.add('open');
document.querySelector('#chatLaunch').addEventListener('click', openChat);
document.querySelector('#openChat').addEventListener('click', openChat);
document.querySelector('#closeChat').addEventListener('click', () => chat.classList.remove('open'));
const seasonalRate = priceByItem.seasonal;
const answers = [
  [/сколько.*сто(ит|ить)|стоимост|(?:^|[\s,.?!])цен[аеуы]|тариф/iu,
    `Хранение сезонных вещей в боксе ${seasonalRate.size} м² стоит от ${formatPrice(seasonalRate.monthly)} ₽ в месяц. Три месяца по этому тарифу обойдутся в ${formatPrice(seasonalRate.monthly * 3)} ₽. В калькуляторе можно посмотреть цены для других вещей и сроков.`],
  [/размер|сколько места|площад/iu,
    'Выберите в калькуляторе, что будете хранить. Он покажет подходящий размер бокса и примерную стоимость.'],
  [/забрать|достав|получить вещ|доступ/iu,
    'За вещами можно приехать с 8:00 до 22:00. Чтобы заказать доставку, откройте свою ячейку и отметьте нужные вещи.'],
  [/хранить|хранен/iu,
    'Можно хранить одежду, мебель, технику, книги и велосипеды. Продукты, животных, оружие и опасные материалы хранить нельзя.']
];

function botAnswer(text) {
  const answer = answers.find(([pattern]) => pattern.test(text));
  return answer?.[1] ?? 'Я могу подсказать стоимость, помочь выбрать бокс и рассказать, как забрать вещи. Попробуйте один из вариантов выше.';
}
const messages = document.querySelector('#messages');
function addMessage(text, type) { const div = document.createElement('div'); div.className = `message ${type}`; div.textContent = text; messages.appendChild(div); messages.scrollTop = messages.scrollHeight; }
function ask(text) { if (!text.trim()) return; addMessage(text, 'user'); setTimeout(() => addMessage(botAnswer(text), 'bot'), 520); }
document.querySelectorAll('.quick button').forEach(button => button.addEventListener('click', () => ask(button.textContent)));
document.querySelector('#chatForm').addEventListener('submit', event => { event.preventDefault(); const input = document.querySelector('#chatInput'); ask(input.value); input.value = ''; });
updateEstimate();

const demoRequests = {
  isValidPhone(phone) {
    return /^\+?[\d ()-]+$/.test(phone) && /^\d{10,15}$/.test(phone.replace(/\D/g, ''));
  },
  save(prefix, fields) {
    const id = Array.from(crypto.getRandomValues(new Uint8Array(6)), byte =>
      byte.toString(16).padStart(2, '0')).join('').toUpperCase();
    const time = new Date().toISOString();
    localStorage.setItem(prefix + time + '.' + id, JSON.stringify({ id, time, ...fields }));
    return id;
  },
  latestId(prefix) {
    return Object.keys(localStorage).filter(key => key.startsWith(prefix)).sort().at(-1)?.slice(-12);
  }
};

const storageRequestForm = document.querySelector('#storage-request-form');
const storageRequestError = storageRequestForm.querySelector('[data-storage-request-error]');
const storageRequestReceipt = storageRequestForm.querySelector('[data-storage-request-receipt]');
const storageRequestPrefix = 'veshnik.storage-demo.';

try {
  const lastRequestId = demoRequests.latestId(storageRequestPrefix);
  if (lastRequestId) {
    storageRequestReceipt.textContent = 'Последняя заявка на хранение № ' + lastRequestId;
    storageRequestReceipt.hidden = false;
  }
} catch {
  // The form remains available and reports storage errors on submission.
}

storageRequestForm.addEventListener('input', () => { storageRequestError.hidden = true; });
storageRequestForm.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(storageRequestForm);
  const name = fields.get('name').trim();
  const phone = fields.get('phone').trim();
  if (!name || !demoRequests.isValidPhone(phone)) {
    storageRequestError.textContent = name ? 'Введите телефон с 10–15 цифрами.' : 'Укажите ваше имя.';
    storageRequestError.hidden = false;
    storageRequestForm.elements.namedItem(name ? 'phone' : 'name').focus();
    return;
  }

  let id;
  try {
    id = demoRequests.save(storageRequestPrefix, {
      name, phone, area: fields.get('area').trim(), items: fields.get('items').trim()
    });
  } catch {
    storageRequestError.textContent = 'Браузер не смог сохранить заявку. Проверьте настройки хранения и попробуйте снова.';
    storageRequestError.hidden = false;
    return;
  }

  storageRequestError.hidden = true;
  storageRequestForm.reset();
  storageRequestReceipt.textContent = 'Демо-заявка на хранение № ' + id + ' сохранена в этом браузере.';
  storageRequestReceipt.hidden = false;
  storageRequestReceipt.focus();
});
storageRequestForm.querySelector('fieldset').disabled = false;
