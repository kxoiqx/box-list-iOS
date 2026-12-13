(function(){
  let boxes = [];
  let items = [];
  let currentBoxId = null;
  let pollTimer = null;

  const $ = (sel, root) => (root||document).querySelector(sel);
  const viewList = $('#view-list');
  const viewBox = $('#view-box');
  const syncStamp = $('#sync-stamp');
  const roomsContainer = $('#rooms-container');

  function escapeHtml(s){
    return String(s==null?'':s).replace(/[&<>"']/g, c => ({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    }[c]));
  }

  function boxUrl(id){
    return location.origin + location.pathname + '?box=' + encodeURIComponent(id);
  }

  function itemCount(boxId){
    return items.filter(i => i.box_id === boxId).length;
  }

  function uniqueSorted(values){
    return Array.from(new Set(values.filter(Boolean))).sort((a,b)=>a.localeCompare(b,'pl'));
  }

  function route(){
    const params = new URLSearchParams(location.search);
    currentBoxId = params.get('box');
    render();
  }

  function goTo(boxId){
    if(boxId){
      history.pushState(null, '', '?box=' + encodeURIComponent(boxId));
    } else {
      history.pushState(null, '', location.pathname);
    }
    route();
  }

  window.addEventListener('popstate', route);

  function render(){
    if(currentBoxId){
      viewList.hidden = true;
      viewBox.hidden = false;
      renderBoxView();
    } else {
      viewList.hidden = false;
      viewBox.hidden = true;
      renderListView();
    }
  }

 /* API */
  const SERVER_URL = 'http://YOUR_IP:3000';

  async function api(path, options){
   const res = await fetch(SERVER_URL + '/api/' + path, Object.assign({
     headers: { 'Content-Type': 'application/json' }
   }, options));

    if(!res.ok){
      syncStamp.textContent = 'błąd';
      throw new Error('API error: ' + res.status);
    }
    return res.json();
  }

  async function loadBoxes(){
    boxes = await api('boxes');
    syncStamp.textContent = 'zsynchronizowano';
    render();
  }

  async function loadItems(){
    items = await api('items');
    render();
  }

  async function refreshAll(){
    try{
      await Promise.all([loadBoxes(), loadItems()]);
    } catch(e){ console.error(e); }
  }

/* filters */

function populateFilterOptions(){
    const roomSel = $('#filter-room');
    const catSel = $('#filter-category');
    const rooms = uniqueSorted(boxes.map(b => b.room));
    const cats = uniqueSorted(boxes.map(b => b.category));

    const curRoom = roomSel.value;
    const curCat = catSel.value;
    roomSel.innerHTML = '<option value="">Wszystkie pomieszczenia</option>' +
      rooms.map(r => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`).join('');
    catSel.innerHTML = '<option value="">Wszystkie kategorie</option>' +
      cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    if(rooms.includes(curRoom)) roomSel.value = curRoom;
    if(cats.includes(curCat)) catSel.value = curCat;

    $('#room-options').innerHTML = rooms.map(r => `<option value="${escapeHtml(r)}">`).join('');
    $('#category-options').innerHTML = cats.map(c => `<option value="${escapeHtml(c)}">`).join('');
  }

  function boxCardHtml(b){
    return `
      <div class="box-card">
        ${b.category ? `<span class="badge">${escapeHtml(b.category)}</span>` : ''}
        <h3>${escapeHtml(b.name)}</h3>
        <div class="count">${itemCount(b.id)} ${itemCount(b.id) === 1 ? 'przedmiot' : 'przedmiotów'}</div>
        <div class="actions">
          <button class="small" data-open="${b.id}">Otwórz</button>
        </div>
      </div>
    `;
  }

  function renderListView(){
    populateFilterOptions();

    const roomFilter = $('#filter-room').value;
    const catFilter = $('#filter-category').value;

    const filtered = boxes.filter(b =>
      (!roomFilter || b.room === roomFilter) &&
      (!catFilter || b.category === catFilter)
    );

    if(!boxes.length){
      roomsContainer.innerHTML = '<div class="empty-state">Brak pudełek. Dodaj pierwsze powyżej.</div>';
      return;
    }
    if(!filtered.length){
      roomsContainer.innerHTML = '<div class="empty-state">Brak pudełek pasujących do filtrów.</div>';
      return;
    }

    const rooms = uniqueSorted(filtered.map(b => b.room));
    const noRoom = filtered.filter(b => !b.room);
    let html = '';
    rooms.forEach(room => {
      const inRoom = filtered.filter(b => b.room === room);
      html += `
        <div class="room-group">
          <h2>${escapeHtml(room)}</h2>
          <div class="boxes-grid">${inRoom.map(boxCardHtml).join('')}</div>
        </div>
      `;
    });
    if(noRoom.length){
      html += `
        <div class="room-group">
          <h2>Bez przypisanego pomieszczenia</h2>
          <div class="boxes-grid">${noRoom.map(boxCardHtml).join('')}</div>
        </div>
      `;
    }
    roomsContainer.innerHTML = html;
    roomsContainer.querySelectorAll('[data-open]').forEach(btn=>{
      btn.addEventListener('click', () => goTo(btn.dataset.open));
    });
  }

  $('#filter-room').addEventListener('change', renderListView);
  $('#filter-category').addEventListener('change', renderListView);

  /* about boxes */

  function renderBoxView(){
    const box = boxes.find(b => b.id === currentBoxId);
    const titleRow = $('#box-title-row');
    const metaRow = $('#box-meta');
    const itemsList = $('#items-list');

    if(!box){
      titleRow.innerHTML = '';
      metaRow.innerHTML = '';
      itemsList.innerHTML = '<div class="notice">Nie znaleziono tego pudełka (mogło zostać usunięte).</div>';
      $('.qr-section').style.display = 'none';
      return;
    }
    $('.qr-section').style.display = '';

    titleRow.innerHTML = `
      <h2>${escapeHtml(box.name)}</h2>
      <div class="actions" style="display:flex; gap:0.5rem;">
        <button class="ghost small" id="edit-toggle">Edytuj</button>
        <button class="danger small" id="delete-box-btn">Usuń pudełko</button>
      </div>
    `;
    metaRow.innerHTML = `
      ${box.room ? `<span class="badge" style="background:var(--bg-card); border:1px solid var(--line); color:var(--ink-soft);">📍 ${escapeHtml(box.room)}</span>` : ''}
      ${box.category ? `<span class="badge">${escapeHtml(box.category)}</span>` : ''}
    `;
    $('#edit-toggle').addEventListener('click', () => showEditForm(box));
    $('#delete-box-btn').addEventListener('click', () => showDeleteBoxConfirm(box));

    const boxItems = items.filter(i => i.box_id === box.id);
    if(!boxItems.length){
      itemsList.innerHTML = '<div class="empty-state">To pudełko jest puste. Dodaj przedmiot powyżej.</div>';
    } else {
      itemsList.innerHTML = boxItems.map(it => `
        <div class="item-row" data-item="${it.id}">
          <div class="item-row-top">
            <div class="name">${escapeHtml(it.name)}</div>
            <div class="qty">${it.qty && it.qty > 1 ? '×' + escapeHtml(it.qty) : ''}</div>
            <button class="ghost small" data-del="${it.id}">Usuń</button>
          </div>
          ${it.note ? `<div class="note">${escapeHtml(it.note)}</div>` : ''}
        </div>
      `).join('');
      itemsList.querySelectorAll('[data-del]').forEach(btn=>{
        btn.addEventListener('click', () => deleteItem(btn.dataset.del));
      });
    }

    renderQr(box.id);
  }

  function showEditForm(box){
    const titleRow = $('#box-title-row');
    const metaRow = $('#box-meta');
    titleRow.innerHTML = `
      <form class="edit-form" id="edit-form" style="width:100%;">
        <div class="field">
          <label for="edit-name">Nazwa</label>
          <input type="text" id="edit-name" value="${escapeHtml(box.name)}" maxlength="80" required>
        </div>
        <div class="field">
          <label for="edit-room">Pomieszczenie</label>
          <input type="text" id="edit-room" list="room-options" value="${escapeHtml(box.room || '')}" maxlength="60">
        </div>
        <div class="field">
          <label for="edit-category">Kategoria</label>
          <input type="text" id="edit-category" list="category-options" value="${escapeHtml(box.category || '')}" maxlength="60">
        </div>
        <button type="submit" class="small">Zapisz</button>
        <button type="button" class="ghost small" id="edit-cancel">Anuluj</button>
      </form>
    `;
    metaRow.innerHTML = '';
    $('#edit-name').focus();
    $('#edit-form').addEventListener('submit', async (e)=>{
      e.preventDefault();
      const name = $('#edit-name').value.trim();
      const room = $('#edit-room').value.trim();
      const category = $('#edit-category').value.trim();
      if(!name) return;
      await api('boxes/' + box.id, { method:'PATCH', body: JSON.stringify({ name, room, category }) });
      await loadBoxes();
    });
    $('#edit-cancel').addEventListener('click', () => renderBoxView());
  }

  function showDeleteBoxConfirm(box){
    const titleRow = $('#box-title-row');
    const actions = titleRow.querySelector('.actions');
    actions.innerHTML = `
      <span class="confirm-row">
        Usunąć „${escapeHtml(box.name)}” i ${itemCount(box.id)} przedmiotów?
        <button class="danger small" id="confirm-delete-box">Tak, usuń</button>
        <button class="ghost small" id="cancel-delete-box">Anuluj</button>
      </span>
    `;
    $('#cancel-delete-box').addEventListener('click', () => renderBoxView());
    $('#confirm-delete-box').addEventListener('click', async () => {
      await api('boxes/' + box.id, { method:'DELETE' });
      goTo(null);
    });
  }

  async function deleteItem(id){
    await api('items/' + id, { method:'DELETE' });
    await loadItems();
  }

  function renderQr(boxId){
    const holder = $('#qr-box');
    holder.innerHTML = '';
    const url = boxUrl(boxId);
    new QRCode(holder, {
      text: url, width: 148, height: 148,
      colorDark: '#2a2318', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M
    });
    const dl = $('#download-qr');
    setTimeout(() => {
      const img = holder.querySelector('img');
      const canvas = holder.querySelector('canvas');
      let dataUrl = null;
      if(canvas) dataUrl = canvas.toDataURL('image/png');
      else if(img) dataUrl = img.src;
      if(dataUrl){
        dl.href = dataUrl;
        dl.download = 'kod-qr-' + boxId + '.png';
      }
    }, 60);
  }

/* qr code print */

 $('#open-print-picker').addEventListener('click', () => {
    const panel = $('#print-picker-panel');
    const list = $('#print-picker-list');
    const rooms = uniqueSorted(boxes.map(b => b.room));
    const noRoom = boxes.filter(b => !b.room);
    let html = '';
    rooms.forEach(room => {
      html += `<div class="room-label">${escapeHtml(room)}</div>`;
      boxes.filter(b => b.room === room).forEach(b => {
        html += `<label><input type="checkbox" class="print-check" value="${b.id}" checked> ${escapeHtml(b.name)}</label>`;
      });
    });
    if(noRoom.length){
      html += `<div class="room-label">Bez pomieszczenia</div>`;
      noRoom.forEach(b => {
        html += `<label><input type="checkbox" class="print-check" value="${b.id}" checked> ${escapeHtml(b.name)}</label>`;
      });
    }
    list.innerHTML = html || '<div class="empty-state">Brak pudełek do wydrukowania.</div>';
    panel.hidden = false;
    panel.scrollIntoView({ behavior:'smooth', block:'nearest' });
  });

  $('#close-print-picker').addEventListener('click', () => {
    $('#print-picker-panel').hidden = true;
  });

  $('#do-print-btn').addEventListener('click', () => {
    const checked = Array.from(document.querySelectorAll('.print-check:checked')).map(c => c.value);
    if(!checked.length) return;
    buildPrintSheet(checked);
  });

  function buildPrintSheet(boxIds){
    const sheet = $('#print-sheet');
    sheet.innerHTML = '';
    boxIds.forEach(id => {
      const box = boxes.find(b => b.id === id);
      if(!box) return;
      const cell = document.createElement('div');
      cell.className = 'print-label';
      const qrHolder = document.createElement('div');
      cell.appendChild(qrHolder);
      const nameEl = document.createElement('div');
      nameEl.className = 'p-name';
      nameEl.textContent = box.name;
      cell.appendChild(nameEl);
      if(box.room || box.category){
        const metaEl = document.createElement('div');
        metaEl.className = 'p-meta';
        metaEl.textContent = [box.room, box.category].filter(Boolean).join(' · ');
        cell.appendChild(metaEl);
      }
      sheet.appendChild(cell);
      new QRCode(qrHolder, {
        text: boxUrl(box.id), width: 120, height: 120,
        colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M
      });
    });
    setTimeout(() => { window.print(); }, 150);
  }

/* forms */

 $('#add-box-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nameInput = $('#new-box-name');
    const roomInput = $('#new-box-room');
    const catInput = $('#new-box-category');
    const name = nameInput.value.trim();
    if(!name) return;
    const room = roomInput.value.trim();
    const category = catInput.value.trim();
    nameInput.disabled = true;
    try{
      await api('boxes', { method:'POST', body: JSON.stringify({ name, room, category }) });
      nameInput.value = ''; roomInput.value = ''; catInput.value = '';
      await loadBoxes();
    } finally {
      nameInput.disabled = false;
      nameInput.focus();
    }
  });

  $('#add-item-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if(!currentBoxId) return;
    const nameInput = $('#new-item-name');
    const qtyInput = $('#new-item-qty');
    const noteInput = $('#new-item-note');
    const name = nameInput.value.trim();
    if(!name) return;
    const qty = parseInt(qtyInput.value, 10) || 1;
    const note = noteInput.value.trim();
    await api('items', { method:'POST', body: JSON.stringify({ boxId: currentBoxId, name, qty, note }) });
    nameInput.value = ''; noteInput.value = ''; qtyInput.value = '1';
    nameInput.focus();
    await loadItems();
  });

  $('#back-btn').addEventListener('click', () => goTo(null));

  async function init(){
    await refreshAll();
    route();
    pollTimer = setInterval(refreshAll, 4000);
  }

  init();
})();