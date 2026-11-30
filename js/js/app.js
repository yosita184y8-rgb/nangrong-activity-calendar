const STORAGE_KEY = 'nangrong_college_events_v1';

const THAI_MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
];

const CATEGORY_LABELS = {
  academic: 'วิชาการ / สอบ / แข่งขันทักษะ',
  activity: 'กิจกรรมวิทยาลัย / ชมรม',
  meeting: 'ประชุม / อบรม',
  holiday: 'วันหยุดราชการ / ปิดภาคเรียน'
};

const AUDIENCE_LABELS = {
  all: 'ทุกกลุ่ม (ครูและนักศึกษา)',
  students: 'นักศึกษา (ปวช. - ปวส.)',
  staff: 'ครูและบุคลากร'
};

let state = {
  events: [],
  currentDate: new Date(),
  isAdmin: false,
  viewMode: window.innerWidth <= 600 ? 'list' : 'grid',
  searchQuery: '',
  filterAudience: 'all',
  filterCategory: 'all'
};

document.addEventListener('DOMContentLoaded', () => {
  loadEvents();
  bindEvents();
  syncViewButtons();
  renderAll();
});

function loadEvents() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      state.events = JSON.parse(saved);
    } catch (e) {
      state.events = [...window.INITIAL_EVENTS];
    }
  } else {
    state.events = [...window.INITIAL_EVENTS];
    saveEvents();
  }
}

function saveEvents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.events));
}

function bindEvents() {
  document.getElementById('btnPublicMode').addEventListener('click', () => setAdminMode(false));
  document.getElementById('btnAdminMode').addEventListener('click', () => setAdminMode(true));

  document.getElementById('btnPrevMonth').addEventListener('click', () => {
    state.currentDate.setMonth(state.currentDate.getMonth() - 1);
    renderAll();
  });

  document.getElementById('btnNextMonth').addEventListener('click', () => {
    state.currentDate.setMonth(state.currentDate.getMonth() + 1);
    renderAll();
  });

  document.getElementById('btnToday').addEventListener('click', () => {
    state.currentDate = new Date();
    renderAll();
  });

  document.getElementById('btnGridView').addEventListener('click', () => {
    state.viewMode = 'grid';
    syncViewButtons();
    renderAll();
  });

  document.getElementById('btnListView').addEventListener('click', () => {
    state.viewMode = 'list';
    syncViewButtons();
    renderAll();
  });

  document.getElementById('searchInput').addEventListener('input', (e) => {
    state.searchQuery = e.target.value.trim().toLowerCase();
    renderAll();
  });

  document.getElementById('filterAudience').addEventListener('change', (e) => {
    state.filterAudience = e.target.value;
    renderAll();
  });

  document.getElementById('filterCategory').addEventListener('change', (e) => {
    state.filterCategory = e.target.value;
    renderAll();
  });

  document.getElementById('btnOpenAddModal').addEventListener('click', () => openFormModal());
  document.getElementById('btnResetData').addEventListener('click', () => {
    if (confirm('ต้องการล้างข้อมูลที่เพิ่ม/แก้ไขทั้งหมด และกลับไปใช้ข้อมูลเริ่มต้นหรือไม่?')) {
      state.events = [...window.INITIAL_EVENTS];
      saveEvents();
      renderAll();
    }
  });

  document.getElementById('eventForm').addEventListener('submit', handleFormSubmit);

  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close')));
  });

  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.add('hidden');
    });
  });
}

function setAdminMode(isAdmin) {
  state.isAdmin = isAdmin;
  document.getElementById('btnPublicMode').classList.toggle('active', !isAdmin);
  document.getElementById('btnAdminMode').classList.toggle('active', isAdmin);
  document.getElementById('adminBar').classList.toggle('hidden', !isAdmin);
  renderAll();
}

function syncViewButtons() {
  const isGrid = state.viewMode === 'grid';
  document.getElementById('btnGridView').classList.toggle('active', isGrid);
  document.getElementById('btnListView').classList.toggle('active', !isGrid);
  document.getElementById('calendarGridSection').classList.toggle('hidden', !isGrid);
  document.getElementById('calendarListSection').classList.toggle('hidden', isGrid);
}

function getFilteredEvents() {
  return state.events.filter(evt => {
    const matchAudience = state.filterAudience === 'all' || evt.audience === 'all' || evt.audience === state.filterAudience;
    const matchCategory = state.filterCategory === 'all' || evt.category === state.filterCategory;
    const matchSearch = !state.searchQuery ||
      evt.title.toLowerCase().includes(state.searchQuery) ||
      evt.location.toLowerCase().includes(state.searchQuery) ||
      evt.organizer.toLowerCase().includes(state.searchQuery) ||
      (evt.description && evt.description.toLowerCase().includes(state.searchQuery));

    return matchAudience && matchCategory && matchSearch;
  });
}

function renderAll() {
  const year = state.currentDate.getFullYear();
  const month = state.currentDate.getMonth();
  document.getElementById('currentMonthYear').textContent = `${THAI_MONTHS[month]} ${year + 543}`;

  const filteredEvents = getFilteredEvents();
  if (state.viewMode === 'grid') {
    renderCalendarGrid(year, month, filteredEvents);
  } else {
    renderListView(year, month, filteredEvents);
  }
}

function renderCalendarGrid(year, month, events) {
  const container = document.getElementById('calendarDays');
  container.innerHTML = '';

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();
  const todayStr = formatDateISO(new Date());

  for (let i = firstDayOfMonth - 1; i >= 0; i--) {
    container.appendChild(createDayCell(daysInPrevMonth - i, null, true, false, []));
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateObj = new Date(year, month, day);
    const dateStr = formatDateISO(dateObj);
    const isToday = dateStr === todayStr;
    const dayEvents = events.filter(e => e.date === dateStr);
    container.appendChild(createDayCell(day, dateStr, false, isToday, dayEvents));
  }

  const totalCells = firstDayOfMonth + daysInMonth;
  const remainingCells = totalCells <= 35 ? 35 - totalCells : 42 - totalCells;
  for (let day = 1; day <= remainingCells; day++) {
    container.appendChild(createDayCell(day, null, true, false, []));
  }
}

function createDayCell(dayNum, dateStr, isOtherMonth, isToday, dayEvents) {
  const cell = document.createElement('div');
  cell.className = 'day-cell';
  if (isOtherMonth) cell.classList.add('other-month');
  if (isToday) cell.classList.add('today');

  const header = document.createElement('div');
  header.className = 'day-header';
  const numSpan = document.createElement('span');
  numSpan.className = 'day-number';
  numSpan.textContent = dayNum;
  header.appendChild(numSpan);

  if (!isOtherMonth && state.isAdmin) {
    const quickAddBtn = document.createElement('button');
    quickAddBtn.type = 'button';
    quickAddBtn.className = 'btn-quick-add';
    quickAddBtn.title = 'เพิ่มกิจกรรมในวันนี้';
    quickAddBtn.textContent = '+';
    quickAddBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openFormModal(null, dateStr);
    });
    header.appendChild(quickAddBtn);
  }
  cell.appendChild(header);

  dayEvents.forEach(evt => {
    const badge = document.createElement('div');
    badge.className = `event-badge cat-${evt.category}`;
    badge.textContent = evt.title;
    badge.title = `${evt.title} (${evt.time})`;
    badge.addEventListener('click', (e) => {
      e.stopPropagation();
      openDetailModal(evt);
    });
    cell.appendChild(badge);
  });

  return cell;
}

function renderListView(year, month, events) {
  const container = document.getElementById('eventListContainer');
  container.innerHTML = '';

  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const monthEvents = events.filter(e => e.date.startsWith(monthPrefix)).sort((a, b) => a.date.localeCompare(b.date));

  if (monthEvents.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>📭 ไม่พบรายการกิจกรรมในเดือนนี้ตามเงื่อนไขที่เลือก</p></div>`;
    return;
  }

  monthEvents.forEach(evt => {
    const [, m, d] = evt.date.split('-');
    const card = document.createElement('div');
    card.className = `list-card cat-${evt.category}`;
    card.innerHTML = `
      <div class="list-date-box">
        <div class="list-date-day">${parseInt(d, 10)}</div>
        <div class="list-date-month">${THAI_MONTHS[parseInt(m, 10) - 1]}</div>
      </div>
      <div class="list-info">
        <span class="event-badge cat-${evt.category}" style="display:inline-block; margin-bottom:6px;">${CATEGORY_LABELS[evt.category]}</span>
        <h4>${escapeHTML(evt.title)}</h4>
        <div class="list-meta">
          <span>⏰ ${escapeHTML(evt.time)}</span>
          <span>📍 ${escapeHTML(evt.location)}</span>
          <span>👥 ${AUDIENCE_LABELS[evt.audience]}</span>
        </div>
      </div>
    `;
    card.addEventListener('click', () => openDetailModal(evt));
    container.appendChild(card);
  });
}

function openDetailModal(evt) {
  const badge = document.getElementById('detailBadge');
  badge.className = `event-badge cat-${evt.category}`;
  badge.textContent = CATEGORY_LABELS[evt.category];

  document.getElementById('detailTitle').textContent = evt.title;
  document.getElementById('detailDate').textContent = formatThaiDateFull(evt.date);
  document.getElementById('detailTime').textContent = evt.time;
  document.getElementById('detailLocation').textContent = evt.location;
  document.getElementById('detailAudience').textContent = AUDIENCE_LABELS[evt.audience];
  document.getElementById('detailOrganizer').textContent = evt.organizer;
  document.getElementById('detailDescription').textContent = evt.description || 'ไม่มีรายละเอียดเพิ่มเติม';

  const footer = document.getElementById('detailAdminActions');
  footer.innerHTML = '';

  if (state.isAdmin) {
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-outline';
    editBtn.textContent = '✏️ แก้ไขกิจกรรม';
    editBtn.addEventListener('click', () => {
      closeModal('detailModal');
      openFormModal(evt);
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-outline-danger';
    deleteBtn.textContent = '🗑️ ลบกิจกรรม';
    deleteBtn.addEventListener('click', () => {
      if (confirm(`ยืนยันการลบกิจกรรม "${evt.title}" ใช่หรือไม่?`)) {
        state.events = state.events.filter(item => item.id !== evt.id);
        saveEvents();
        closeModal('detailModal');
        renderAll();
      }
    });

    footer.appendChild(editBtn);
    footer.appendChild(deleteBtn);
  }

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn btn-primary';
  closeBtn.textContent = 'ปิดหน้าต่าง';
  closeBtn.addEventListener('click', () => closeModal('detailModal'));
  footer.appendChild(closeBtn);

  document.getElementById('detailModal').classList.remove('hidden');
}

function openFormModal(evt = null, defaultDate = null) {
  const form = document.getElementById('eventForm');
  form.reset();

  if (evt) {
    document.getElementById('formModalTitle').textContent = '✏️ แก้ไขข้อมูลกิจกรรม';
    document.getElementById('eventId').value = evt.id;
    document.getElementById('eventTitle').value = evt.title;
    document.getElementById('eventDate').value = evt.date;
    document.getElementById('eventTime').value = evt.time;
    document.getElementById('eventCategory').value = evt.category;
    document.getElementById('eventAudience').value = evt.audience;
    document.getElementById('eventLocation').value = evt.location;
    document.getElementById('eventOrganizer').value = evt.organizer;
    document.getElementById('eventDescription').value = evt.description || '';
  } else {
    document.getElementById('formModalTitle').textContent = '➕ เพิ่มกิจกรรมใหม่';
    document.getElementById('eventId').value = '';
    document.getElementById('eventDate').value = defaultDate || formatDateISO(state.currentDate);
  }

  document.getElementById('formModal').classList.remove('hidden');
}

function handleFormSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('eventId').value;
  const eventData = {
    id: id || 'evt-' + Date.now(),
    title: document.getElementById('eventTitle').value.trim(),
    date: document.getElementById('eventDate').value,
    time: document.getElementById('eventTime').value.trim(),
    category: document.getElementById('eventCategory').value,
    audience: document.getElementById('eventAudience').value,
    location: document.getElementById('eventLocation').value.trim(),
    organizer: document.getElementById('eventOrganizer').value.trim(),
    description: document.getElementById('eventDescription').value.trim()
  };

  if (id) {
    const index = state.events.findIndex(item => item.id === id);
    if (index !== -1) state.events[index] = eventData;
  } else {
    state.events.push(eventData);
  }

  saveEvents();
  closeModal('formModal');
  const [y, m] = eventData.date.split('-');
  state.currentDate = new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
  renderAll();
}

function closeModal(modalId) {
  document.getElementById(modalId).classList.add('hidden');
}

function formatDateISO(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatThaiDateFull(isoStr) {
  const [y, m, d] = isoStr.split('-');
  return `${parseInt(d, 10)} ${THAI_MONTHS[parseInt(m, 10) - 1]} พ.ศ. ${parseInt(y, 10) + 543}`;
}

function escapeHTML(str) {
  return str.replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}