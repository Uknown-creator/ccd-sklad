(() => {
  const demo = document.querySelector('.storage-demo');
  const find = selector => demo.querySelector(selector);
  const warehouses = [
    {
      id: 'sokol', name: 'Сокол', address: 'Ленинградский проспект, район Сокол',
      coords: [55.8053, 37.5150], position: [24, 29], floor: 1,
      prefix: 'А', first: 21, demoIndex: 3, sizes: [2, 2, 3, 4, 4, 3, 2, 2],
      items: [
        ['Городской велосипед', 'Спорт и транспорт', 1],
        ['Коробка с зимней одеждой', 'Одежда', 2],
        ['Чемодан', 'Багаж', 1],
        ['Складные стулья', 'Мебель', 2]
      ]
    },
    {
      id: 'sokolniki', name: 'Сокольники', address: 'Сокольническая площадь, район Сокольники',
      coords: [55.7894, 37.6794], position: [74, 39], floor: 2,
      prefix: 'Б', first: 35, demoIndex: 6, sizes: [1, 2, 2, 3, 4, 4, 3, 2],
      items: [
        ['Сноуборд в чехле', 'Спортивный инвентарь', 1],
        ['Коробка с книгами', 'Книги', 2],
        ['Настольная лампа', 'Освещение', 1]
      ]
    },
    {
      id: 'paveletskaya', name: 'Павелецкая', address: 'Павелецкая площадь, Замоскворечье',
      coords: [55.7298, 37.6415], position: [62, 76], floor: 1,
      prefix: 'В', first: 11, demoIndex: 4, sizes: [2, 3, 3, 5, 4, 3, 2, 1],
      items: [
        ['Коробка с посудой', 'Для дома', 2],
        ['Напольный вентилятор', 'Техника', 1],
        ['Рулон ковра', 'Для дома', 1],
        ['Складной стол', 'Мебель', 1]
      ]
    }
  ];

  const headings = {
    map: find('#storage-map-title'),
    plan: find('#storage-plan-title'),
    cell: find('#storage-cell-title')
  };
  const steps = [...demo.querySelectorAll('[data-storage-step]')];
  const mapButtons = new Map();
  const schematic = find('[data-map-schematic]');
  const locations = find('[data-storage-locations]');
  const items = find('[data-storage-items]');
  const dialog = find('#storage-delivery');
  const form = find('#storage-delivery-form');
  const orderButton = find('[data-open-delivery]');
  const deliveryError = find('[data-delivery-error]');
  const selectedItems = new Set();
  const requestPrefix = 'veshnik.delivery-demo.';
  let current = warehouses[0];
  let reachedPlan = false;
  let reachedCell = false;

  const unitNumber = (warehouse, index) => warehouse.prefix + '-' +
    String(warehouse.first + index).padStart(3, '0');

  function button(className, label) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = className;
    element.textContent = label;
    return element;
  }

  function registerMapButton(element, warehouse) {
    element.dataset.warehouse = warehouse.id;
    element.addEventListener('click', () => chooseWarehouse(warehouse));
    if (!mapButtons.has(warehouse.id)) mapButtons.set(warehouse.id, []);
    mapButtons.get(warehouse.id).push(element);
  }

  for (const [index, warehouse] of warehouses.entries()) {
    const number = String(index + 1);
    const marker = button('storage-map-pin', number);
    marker.style.left = warehouse.position[0] + '%';
    marker.style.top = warehouse.position[1] + '%';
    marker.setAttribute('aria-label', 'Склад «' + warehouse.name + '»');
    marker.title = warehouse.name;
    schematic.append(marker);
    registerMapButton(marker, warehouse);

    const location = button('storage-location', '');
    const badge = document.createElement('span');
    badge.className = 'storage-location-number';
    badge.textContent = number;
    badge.setAttribute('aria-hidden', 'true');
    const copy = document.createElement('span');
    const title = document.createElement('strong');
    title.textContent = warehouse.name;
    const address = document.createElement('span');
    address.textContent = warehouse.address;
    copy.append(title, address);
    location.append(badge, copy);
    locations.append(location);
    registerMapButton(location, warehouse);
  }

  function syncMapButtons() {
    for (const [id, buttons] of mapButtons) {
      buttons.forEach(element => element.setAttribute('aria-pressed', String(id === current.id)));
    }
  }

  function syncSteps(step) {
    for (const element of steps) {
      const destination = element.dataset.storageStep;
      element.disabled = (destination === 'plan' && !reachedPlan) ||
        (destination === 'cell' && !reachedCell);
      if (destination === step) element.setAttribute('aria-current', 'step');
      else element.removeAttribute('aria-current');
    }
  }

  function chooseWarehouse(warehouse) {
    if (warehouse !== current) {
      current = warehouse;
      reachedPlan = false;
      reachedCell = false;
      selectedItems.clear();
      syncSteps('map');
    }
    syncMapButtons();
  }

  function showStep(step) {
    for (const pane of demo.querySelectorAll('[data-storage-pane]')) {
      pane.hidden = pane.dataset.storagePane !== step;
    }
    syncSteps(step);
    headings[step].focus({ preventScroll: true });
    const workspace = find('.storage-workspace');
    const bounds = workspace.getBoundingClientRect();
    if (bounds.top < 0 || bounds.top > window.innerHeight - 90) {
      workspace.scrollIntoView({ block: 'start' });
    }
  }

  function renderPlan() {
    headings.plan.textContent = current.name;
    find('[data-storage-address]').textContent = current.address;
    find('[data-storage-floor]').textContent = current.floor + ' этаж';
    const demoNumber = unitNumber(current, current.demoIndex);
    find('[data-storage-unit]').textContent =
      'Ячейка ' + demoNumber + ' · ' + current.sizes[current.demoIndex] + ' м²';

    const blueprint = document.createElement('div');
    blueprint.className = 'storage-blueprint';
    const corridor = document.createElement('div');
    corridor.className = 'storage-corridor';
    corridor.textContent = 'Вход / проход';
    current.sizes.forEach((size, index) => {
      if (index === current.sizes.length / 2) blueprint.append(corridor);
      const number = unitNumber(current, index);
      const isDemo = index === current.demoIndex;
      const unit = isDemo ? button('storage-unit is-demo', '') : document.createElement('div');
      unit.classList.add('storage-unit');
      const unitLabel = document.createElement('strong');
      unitLabel.textContent = number;
      const sizeLabel = document.createElement('span');
      sizeLabel.textContent = size + ' м²';
      unit.append(unitLabel, sizeLabel);
      if (isDemo) {
        unit.setAttribute('aria-label', 'Открыть мою ячейку ' + number);
        unit.addEventListener('click', openCell);
      }
      blueprint.append(unit);
    });
    find('[data-storage-plan]').replaceChildren(blueprint);
  }

  function openPlan() {
    reachedPlan = true;
    renderPlan();
    showStep('plan');
  }

  function updateSelection() {
    find('[data-storage-count]').textContent =
      'Выбрано позиций ' + selectedItems.size + ' из ' + current.items.length;
    orderButton.disabled = selectedItems.size === 0;
  }

  function requestKey(warehouse) {
    return requestPrefix + warehouse.id + '.';
  }

  function updateLastRequest() {
    const output = find('[data-last-request]');
    try {
      const prefix = requestKey(current);
      const keys = Object.keys(localStorage).filter(key => key.startsWith(prefix)).sort();
      const last = keys.at(-1);
      output.hidden = !last;
      if (last) output.textContent = 'Последняя заявка № ' + last.slice(-12);
    } catch {
      output.hidden = true;
    }
  }

  function openCell() {
    reachedCell = true;
    headings.cell.textContent = 'Моя ячейка ' + unitNumber(current, current.demoIndex);
    find('[data-storage-cell-context]').textContent = 'Склад «' + current.name + '»';
    items.replaceChildren(...current.items.map(([name, category, quantity], index) => {
      const row = document.createElement('label');
      row.className = 'storage-item';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = selectedItems.has(index);
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) selectedItems.add(index);
        else selectedItems.delete(index);
        updateSelection();
      });
      const copy = document.createElement('span');
      const title = document.createElement('strong');
      title.textContent = name;
      const description = document.createElement('small');
      description.textContent = category;
      copy.append(title, description);
      const count = document.createElement('span');
      count.className = 'storage-quantity';
      count.textContent = quantity + ' шт.';
      row.append(checkbox, copy, count);
      return row;
    }));
    updateSelection();
    updateLastRequest();
    showStep('cell');
  }

  const openStep = { map: () => showStep('map'), plan: openPlan, cell: openCell };
  steps.forEach(element => element.addEventListener('click', () => openStep[element.dataset.storageStep]()));
  demo.querySelectorAll('[data-storage-back]').forEach(element => {
    element.addEventListener('click', () => openStep[element.dataset.storageBack]());
  });
  find('[data-view-plan]').addEventListener('click', openPlan);
  find('[data-open-cell]').addEventListener('click', openCell);

  orderButton.addEventListener('click', () => {
    const names = current.items.filter((_, index) => selectedItems.has(index)).map(([name]) => name);
    find('[data-delivery-summary]').textContent = names.join(', ');
    find('[data-delivery-entry]').hidden = false;
    find('[data-delivery-success]').hidden = true;
    dialog.setAttribute('aria-labelledby', 'storage-delivery-title');
    deliveryError.hidden = true;
    dialog.showModal();
  });
  demo.querySelectorAll('[data-close-delivery]').forEach(element => {
    element.addEventListener('click', () => dialog.close());
  });
  dialog.addEventListener('close', () => {
    (orderButton.disabled ? headings.cell : orderButton).focus({ preventScroll: true });
  });

  form.addEventListener('input', () => { deliveryError.hidden = true; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!selectedItems.size) return;

    const fields = new FormData(form);
    const recipient = fields.get('recipient').trim();
    const phone = fields.get('phone').trim();
    const address = fields.get('address').trim();
    const validPhone = /^\+?[\d ()-]+$/.test(phone) && /^\d{10,15}$/.test(phone.replace(/\D/g, ''));
    const contactError = [
      [recipient, 'recipient', 'Укажите имя получателя.'],
      [validPhone, 'phone', 'Введите телефон с 10–15 цифрами.'],
      [address, 'address', 'Укажите адрес доставки.']
    ].find(([valid]) => !valid);

    if (contactError) {
      const [, field, message] = contactError;
      deliveryError.textContent = message;
      deliveryError.hidden = false;
      form.elements.namedItem(field).focus();
      return;
    }

    const id = Array.from(crypto.getRandomValues(new Uint8Array(6)), byte =>
      byte.toString(16).padStart(2, '0')).join('').toUpperCase();
    const time = new Date().toISOString();
    const request = {
      id, time, warehouse: current.id, cell: unitNumber(current, current.demoIndex),
      items: current.items.filter((_, index) => selectedItems.has(index)),
      recipient, phone, address, comment: fields.get('comment').trim()
    };
    try {
      localStorage.setItem(requestKey(current) + time + '.' + id, JSON.stringify(request));
    } catch {
      deliveryError.textContent = 'Браузер не смог сохранить заявку. Проверьте настройки хранения и попробуйте снова.';
      deliveryError.hidden = false;
      return;
    }

    form.reset();
    selectedItems.clear();
    items.querySelectorAll('input').forEach(checkbox => { checkbox.checked = false; });
    updateSelection();
    updateLastRequest();
    find('[data-delivery-entry]').hidden = true;
    find('[data-delivery-success]').hidden = false;
    find('[data-delivery-receipt]').textContent = 'Демо-заявка № ' + id + ' сохранена в этом браузере.';
    dialog.setAttribute('aria-labelledby', 'storage-success-title');
    find('#storage-success-title').focus();
  });

  syncMapButtons();

  function loadLiveMap() {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    stylesheet.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
    stylesheet.crossOrigin = 'anonymous';
    stylesheet.addEventListener('load', () => {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
      script.crossOrigin = 'anonymous';
      script.addEventListener('load', initLiveMap, { once: true });
      document.head.append(script);
    }, { once: true });
    document.head.append(stylesheet);
  }

  function initLiveMap() {
    const leaflet = window.L;
    if (!leaflet) return;
    const mapElement = find('[data-map-live]');
    const map = leaflet.map(mapElement, { scrollWheelZoom: false, minZoom: 10 });
    const bounds = leaflet.latLngBounds(warehouses.map(warehouse => warehouse.coords));
    map.fitBounds(bounds, { padding: [36, 44], maxZoom: 12 });
    const tiles = leaflet.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19
    });

    const liveButtons = new Map();
    warehouses.forEach((warehouse, index) => {
      const marker = leaflet.marker(warehouse.coords, {
        icon: leaflet.divIcon({
          className: 'storage-map-pin', html: String(index + 1),
          iconSize: [38, 38], iconAnchor: [19, 19]
        }),
        title: warehouse.name
      }).addTo(map);
      const element = marker.getElement();
      element.setAttribute('aria-label', 'Склад «' + warehouse.name + '»');
      liveButtons.set(warehouse.id, element);
      registerMapButton(element, warehouse);
      // Leaflet emits a click for Enter. Handle Space for the same button semantics.
      element.addEventListener('keydown', event => {
        if (event.key === ' ') {
          event.preventDefault();
          chooseWarehouse(warehouse);
        }
      });
    });
    syncMapButtons();

    for (const [label, text] of [['Zoom in', 'Приблизить'], ['Zoom out', 'Отдалить']]) {
      const control = mapElement.querySelector('[aria-label="' + label + '"]');
      control?.setAttribute('aria-label', text);
      control?.setAttribute('title', text);
    }

    tiles.once('tileload', () => {
      const focused = document.activeElement;
      const focusedWarehouse = schematic.contains(focused) && focused.dataset.warehouse;
      mapElement.classList.add('is-live');
      if (focusedWarehouse) liveButtons.get(focusedWarehouse)?.focus({ preventScroll: true });
      schematic.hidden = true;
      find('[data-map-label]').hidden = true;
    });
    tiles.addTo(map);

    new ResizeObserver(() => {
      if (mapElement.clientWidth) map.invalidateSize({ pan: false });
    }).observe(mapElement);
  }

  const mapPane = find('[data-storage-pane="map"]');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      loadLiveMap();
    }, { rootMargin: '200px' });
    observer.observe(mapPane);
  } else {
    loadLiveMap();
  }
})();
