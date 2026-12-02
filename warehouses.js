(() => {
  const demo = document.querySelector('.storage-demo');
  const find = selector => demo.querySelector(selector);
  const warehouses = [
    {
      id: 'sokol', name: 'Сокол', address: 'Ленинградский проспект, район Сокол',
      coords: [37.5150, 55.8053], position: [24, 29], floor: 1,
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
      coords: [37.6794, 55.7894], position: [74, 39], floor: 2,
      prefix: 'Б', first: 35, demoIndex: 6, sizes: [1, 2, 2, 3, 4, 4, 3, 2],
      items: [
        ['Сноуборд в чехле', 'Спортивный инвентарь', 1],
        ['Коробка с книгами', 'Книги', 2],
        ['Настольная лампа', 'Освещение', 1]
      ]
    },
    {
      id: 'paveletskaya', name: 'Павелецкая', address: 'Павелецкая площадь, Замоскворечье',
      coords: [37.6415, 55.7298], position: [62, 76], floor: 1,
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

  function warehousePin(warehouse, number) {
    const pin = button('storage-map-pin', number);
    pin.setAttribute('aria-label', 'Склад «' + warehouse.name + '»');
    pin.title = warehouse.name;
    registerMapButton(pin, warehouse);
    return pin;
  }

  for (const [index, warehouse] of warehouses.entries()) {
    const number = String(index + 1);
    const marker = warehousePin(warehouse, number);
    marker.style.left = warehouse.position[0] + '%';
    marker.style.top = warehouse.position[1] + '%';
    schematic.append(marker);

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
      const last = demoRequests.latestId(requestKey(current));
      output.hidden = !last;
      if (last) output.textContent = 'Последняя заявка № ' + last;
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
    const contactError = [
      [recipient, 'recipient', 'Укажите имя получателя.'],
      [demoRequests.isValidPhone(phone), 'phone', 'Введите телефон с 10–15 цифрами.'],
      [address, 'address', 'Укажите адрес доставки.']
    ].find(([valid]) => !valid);

    if (contactError) {
      const [, field, message] = contactError;
      deliveryError.textContent = message;
      deliveryError.hidden = false;
      form.elements.namedItem(field).focus();
      return;
    }

    let id;
    try {
      id = demoRequests.save(requestKey(current), {
        warehouse: current.id, cell: unitNumber(current, current.demoIndex),
        items: current.items.filter((_, index) => selectedItems.has(index)),
        recipient, phone, address, comment: fields.get('comment').trim()
      });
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

  async function loadLiveMap() {
    const mapElement = find('[data-map-live]');
    let apiKey = mapElement.dataset.yandexKey;
    if (!apiKey && ['localhost', '127.0.0.1'].includes(location.hostname)) {
      try {
        apiKey = (await import('./yandex.local.js')).default;
      } catch {
        return;
      }
    }
    if (!apiKey) return;

    const apiUrl = new URL('https://api-maps.yandex.ru/v3/');
    apiUrl.searchParams.set('apikey', apiKey);
    apiUrl.searchParams.set('lang', 'ru_RU');

    const script = document.createElement('script');
    script.src = apiUrl.href;
    script.addEventListener('load', async () => {
      const api = window.ymaps3;
      if (!api?.ready) return;
      try {
        await api.ready;
      } catch {
        return; // Keep the clickable schematic when the provider is unavailable.
      }

      const observer = new ResizeObserver(([{ contentRect }]) => {
        if (!contentRect.width || !contentRect.height) return;
        observer.disconnect();
        initLiveMap(api, mapElement);
      });
      observer.observe(mapElement);
    }, { once: true });
    document.head.append(script);
  }

  function initLiveMap(api, mapElement) {
    const {
      YMap, YMapDefaultSchemeLayer, YMapDefaultFeaturesLayer, YMapMarker,
      YMapControls, YMapControl, YMapListener
    } = api;
    const map = new YMap(mapElement, {
      location: { bounds: [[37.49, 55.83], [37.70, 55.71]] },
      margin: [24, 24, 24, 24],
      behaviors: ['drag', 'pinchZoom', 'dblClick'],
      mode: 'raster'
    });

    const groundLayer = YMapDefaultSchemeLayer.defaultProps.source + ':ground';
    map.addChild(new YMapDefaultSchemeLayer());
    map.addChild(new YMapDefaultFeaturesLayer());

    const liveButtons = new Map();
    for (const [index, warehouse] of warehouses.entries()) {
      const marker = warehousePin(warehouse, String(index + 1));
      liveButtons.set(warehouse.id, marker);
      map.addChild(new YMapMarker({ coordinates: warehouse.coords, blockBehaviors: true }, marker));
    }
    syncMapButtons();

    const zoom = document.createElement('div');
    zoom.className = 'storage-map-zoom';
    for (const [symbol, label, delta] of [['+', 'Приблизить', 1], ['−', 'Отдалить', -1]]) {
      const control = button('storage-map-zoom-button', symbol);
      control.setAttribute('aria-label', label);
      control.addEventListener('click', () => map.setLocation({ zoom: map.zoom + delta }));
      zoom.append(control);
    }
    map.addChild(new YMapControls({ position: 'top left' }, [new YMapControl({}, zoom)]));

    map.addChild(new YMapListener({
      onStateChanged(state) {
        if (mapElement.classList.contains('is-live')) return;
        const tiles = state.getLayerState(groundLayer, 'tile');
        if (!tiles?.tilesReady) return;

        const focused = document.activeElement;
        const focusedWarehouse = schematic.contains(focused) && focused.dataset.warehouse;
        mapElement.classList.add('is-live');
        if (focusedWarehouse) liveButtons.get(focusedWarehouse)?.focus({ preventScroll: true });
        schematic.hidden = true;
        find('[data-map-label]').hidden = true;
      }
    }));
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
