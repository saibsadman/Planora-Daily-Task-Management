import './style.css';
import * as Store from './store.js';

// ===== APP STATE =====
let currentUser = null;
let currentView = 'today';
let sidebarOpen = false;

const app = document.getElementById('app');

// ===== DATE HELPERS =====
function formatDate(d) {
  return new Date(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}
function isToday(dateStr) {
  if (!dateStr) return false;
  const d = new Date(dateStr), t = new Date();
  return d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth() && d.getDate() === t.getDate();
}
function isTomorrow(dateStr) {
  if (!dateStr) return false;
  const d = new Date(dateStr), t = new Date();
  t.setDate(t.getDate() + 1);
  return d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth() && d.getDate() === t.getDate();
}
function isPast(dateStr) {
  if (!dateStr) return false;
  const d = new Date(dateStr); d.setHours(23,59,59);
  return d < new Date();
}
function getTagClass(dateStr) {
  if (isToday(dateStr)) return 'tag-today';
  if (isTomorrow(dateStr)) return 'tag-tomorrow';
  if (isPast(dateStr)) return 'tag-overdue';
  return 'tag-future';
}
function getTagLabel(dateStr) {
  if (isToday(dateStr)) return 'Today';
  if (isTomorrow(dateStr)) return 'Tomorrow';
  if (isPast(dateStr)) return 'Overdue';
  return new Date(dateStr).toLocaleDateString('en-US', { month:'short', day:'numeric' });
}
function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

// ===== TOAST =====
function showToast(msg, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) { container = document.createElement('div'); container.className = 'toast-container'; document.body.appendChild(container); }
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  t.innerHTML = `<span>${icons[type] || ''}</span><span>${msg}</span>`;
  container.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateY(10px)'; setTimeout(() => t.remove(), 300); }, 3000);
}

// ===== RENDER LOGIN =====
function renderLogin() {
  app.innerHTML = `
    <div class="bg-orbs"><div class="orb"></div><div class="orb"></div><div class="orb"></div></div>
    <div class="login-screen">
      <div class="login-card">
        <div class="logo">✦ Planora</div>
        <p class="tagline">Plan your day. Own your future.</p>
        <div class="login-error" id="loginError"></div>
        <div id="loginForm">
          <label for="loginUsername">Username</label>
          <input type="text" id="loginUsername" placeholder="Enter your username" autocomplete="off" />
          <label for="loginPassword">Password</label>
          <input type="password" id="loginPassword" placeholder="Enter your password" />
          <button class="btn-primary" id="loginBtn">Sign In</button>
          <button class="btn-secondary" id="switchToRegister">Create new account</button>
        </div>
        <div id="registerForm" style="display:none">
          <label for="regUsername">Choose Username</label>
          <input type="text" id="regUsername" placeholder="Pick a username" autocomplete="off" />
          <label for="regPassword">Choose Password</label>
          <input type="password" id="regPassword" placeholder="Create a password" />
          <button class="btn-primary" id="registerBtn">Create Account</button>
          <button class="btn-secondary" id="switchToLogin">Back to Sign In</button>
        </div>
      </div>
    </div>`;

  document.getElementById('switchToRegister').onclick = () => {
    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('registerForm').style.display = 'block';
    document.getElementById('loginError').textContent = '';
  };
  document.getElementById('switchToLogin').onclick = () => {
    document.getElementById('loginForm').style.display = 'block';
    document.getElementById('registerForm').style.display = 'none';
    document.getElementById('loginError').textContent = '';
  };
  document.getElementById('loginBtn').onclick = () => {
    const u = document.getElementById('loginUsername').value.trim();
    const p = document.getElementById('loginPassword').value;
    if (!u || !p) { document.getElementById('loginError').textContent = 'Please fill in all fields'; return; }
    const result = Store.loginUser(u, p);
    if (result) { currentUser = result; sessionStorage.setItem('planora_session', result); renderApp(); }
    else { document.getElementById('loginError').textContent = 'Invalid username or password'; }
  };
  document.getElementById('registerBtn').onclick = () => {
    const u = document.getElementById('regUsername').value.trim();
    const p = document.getElementById('regPassword').value;
    if (!u || !p) { document.getElementById('loginError').textContent = 'Please fill in all fields'; return; }
    if (u.length < 3) { document.getElementById('loginError').textContent = 'Username must be at least 3 characters'; return; }
    if (p.length < 4) { document.getElementById('loginError').textContent = 'Password must be at least 4 characters'; return; }
    if (Store.createUser(u, p)) { currentUser = u.toLowerCase(); sessionStorage.setItem('planora_session', currentUser); renderApp(); showToast('Welcome to Planora! 🎉'); }
    else { document.getElementById('loginError').textContent = 'Username already taken'; }
  };
  // Enter key support
  ['loginUsername','loginPassword'].forEach(id => {
    document.getElementById(id).addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('loginBtn').click(); });
  });
  ['regUsername','regPassword'].forEach(id => {
    document.getElementById(id).addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('registerBtn').click(); });
  });
}

// ===== RENDER MAIN APP =====
function renderApp() {
  const userData = Store.getUserData(currentUser);
  if (!userData) { renderLogin(); return; }

  const tasks = userData.tasks || [];
  const todayTasks = tasks.filter(t => isToday(t.dueDate));
  const completedToday = todayTasks.filter(t => t.completed).length;
  const totalTasks = tasks.length;
  const completedAll = tasks.filter(t => t.completed).length;
  const pendingReminders = (userData.reminders || []).length;

  app.innerHTML = `
    <div class="bg-orbs"><div class="orb"></div><div class="orb"></div><div class="orb"></div></div>
    <button class="mobile-toggle" id="mobileToggle">☰</button>
    <div class="app-layout">
      <aside class="sidebar" id="sidebar">
        <div class="brand">✦ Planora</div>
        <nav>
          <button class="nav-item ${currentView==='today'?'active':''}" data-view="today">
            <span class="icon">📋</span> Today's Tasks
            ${todayTasks.length ? `<span class="badge">${todayTasks.length}</span>` : ''}
          </button>
          <button class="nav-item ${currentView==='all'?'active':''}" data-view="all">
            <span class="icon">📁</span> All Tasks
            ${totalTasks ? `<span class="badge">${totalTasks}</span>` : ''}
          </button>
          <button class="nav-item ${currentView==='reminders'?'active':''}" data-view="reminders">
            <span class="icon">🔔</span> Reminders
            ${pendingReminders ? `<span class="badge">${pendingReminders}</span>` : ''}
          </button>
          <button class="nav-item ${currentView==='plans'?'active':''}" data-view="plans">
            <span class="icon">🚀</span> Future Plans
          </button>
        </nav>
        <div class="sidebar-footer">
          <div class="user-info">
            <div class="user-avatar">${userData.displayName.charAt(0).toUpperCase()}</div>
            <div>
              <div class="user-name">${userData.displayName}</div>
              <div class="user-role">Member</div>
            </div>
          </div>
          <button class="logout-btn" id="logoutBtn">🚪 Sign Out</button>
        </div>
      </aside>
      <main class="main-content" id="mainContent"></main>
    </div>`;

  // Nav events
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.onclick = () => { currentView = btn.dataset.view; renderApp(); };
  });
  document.getElementById('logoutBtn').onclick = () => {
    currentUser = null; sessionStorage.removeItem('planora_session'); renderLogin();
  };
  document.getElementById('mobileToggle').onclick = () => {
    document.getElementById('sidebar').classList.toggle('open');
  };

  renderMainContent(userData);
}

// ===== RENDER MAIN CONTENT BASED ON VIEW =====
function renderMainContent(userData) {
  const main = document.getElementById('mainContent');
  const tasks = userData.tasks || [];
  const todayTasks = tasks.filter(t => isToday(t.dueDate));
  const tomorrowTasks = tasks.filter(t => isTomorrow(t.dueDate));
  const completedToday = todayTasks.filter(t => t.completed).length;
  const totalCompleted = tasks.filter(t => t.completed).length;

  // Header
  let html = `<div class="page-header">
    <h1 class="greeting">${getGreeting()}, <span>${userData.displayName}</span> 👋</h1>
    <p class="date-display">${formatDate(new Date())}</p>
  </div>`;

  // Stats
  html += `<div class="stats-row">
    <div class="stat-card"><div class="stat-label">Today's Tasks</div>
      <div class="stat-value">${todayTasks.length}</div>
      <div class="stat-sub">${completedToday} completed</div></div>
    <div class="stat-card"><div class="stat-label">Tomorrow</div>
      <div class="stat-value">${tomorrowTasks.length}</div>
      <div class="stat-sub">tasks scheduled</div></div>
    <div class="stat-card"><div class="stat-label">Total Done</div>
      <div class="stat-value">${totalCompleted}</div>
      <div class="stat-sub">of ${tasks.length} tasks</div></div>
    <div class="stat-card"><div class="stat-label">Reminders</div>
      <div class="stat-value">${(userData.reminders||[]).length}</div>
      <div class="stat-sub">active reminders</div></div>
  </div>`;

  if (currentView === 'today') html += renderTaskSection(todayTasks, 'Today\'s Tasks', '📋', 'today');
  else if (currentView === 'all') html += renderAllTasks(tasks);
  else if (currentView === 'reminders') html += renderReminders(userData.reminders || []);
  else if (currentView === 'plans') html += renderPlans(userData.plans || []);

  main.innerHTML = html;
  attachMainEvents();
}

// ===== TASK RENDERING =====
function renderTaskItem(task) {
  return `<div class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
    <button class="task-check ${task.completed ? 'checked' : ''}" data-action="toggle" data-id="${task.id}" title="Toggle complete"></button>
    <div class="task-body">
      <div class="task-text">${escapeHtml(task.text)}</div>
      <div class="task-meta">
        ${task.dueDate ? `<span class="task-tag ${getTagClass(task.dueDate)}">${getTagLabel(task.dueDate)}</span>` : ''}
        ${task.time ? `<span class="task-time">🕐 ${task.time}</span>` : ''}
      </div>
    </div>
    <div class="task-priority priority-${task.priority || 'low'}"></div>
    <button class="task-delete" data-action="delete-task" data-id="${task.id}" title="Delete">✕</button>
  </div>`;
}

function renderTaskSection(tasks, title, icon, filterType) {
  return `<div class="section">
    <div class="section-header">
      <h2 class="section-title"><span class="icon">${icon}</span>${title}</h2>
      <button class="add-btn" data-action="add-task" data-default-date="${filterType}">+ Add Task</button>
    </div>
    <div class="task-list">
      ${tasks.length ? tasks.map(renderTaskItem).join('') : `<div class="empty-state"><div class="empty-icon">🎯</div><p>No tasks here yet. Add one to get started!</p></div>`}
    </div>
  </div>`;
}

function renderAllTasks(tasks) {
  const filters = ['all','active','completed'];
  let filtered = tasks;
  const activeFilter = document.querySelector('.tab-btn.active')?.dataset?.filter || 'all';

  let html = `<div class="section">
    <div class="section-header">
      <h2 class="section-title"><span class="icon">📁</span>All Tasks</h2>
      <button class="add-btn" data-action="add-task">+ Add Task</button>
    </div>
    <div class="tab-filters">
      ${filters.map(f => `<button class="tab-btn ${f==='all'?'active':''}" data-filter="${f}">${f.charAt(0).toUpperCase()+f.slice(1)}</button>`).join('')}
    </div>
    <div class="task-list" id="filteredTasks">
      ${tasks.length ? tasks.map(renderTaskItem).join('') : `<div class="empty-state"><div class="empty-icon">📭</div><p>No tasks yet. Start planning your day!</p></div>`}
    </div>
  </div>`;
  return html;
}

function renderReminders(reminders) {
  return `<div class="section">
    <div class="section-header">
      <h2 class="section-title"><span class="icon">🔔</span>Reminders</h2>
      <button class="add-btn" data-action="add-reminder">+ Add Reminder</button>
    </div>
    <div class="reminder-list">
      ${reminders.length ? reminders.map(r => `
        <div class="reminder-card">
          <button class="reminder-delete" data-action="delete-reminder" data-id="${r.id}" title="Delete">✕</button>
          <div class="reminder-time">⏰ ${r.dateTime ? new Date(r.dateTime).toLocaleString('en-US', {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}) : 'No time set'}</div>
          <div class="reminder-title">${escapeHtml(r.title)}</div>
          <div class="reminder-desc">${escapeHtml(r.description || '')}</div>
        </div>`).join('') : `<div class="empty-state"><div class="empty-icon">🔕</div><p>No reminders set. Never forget what matters!</p></div>`}
    </div>
  </div>`;
}

function renderPlans(plans) {
  return `<div class="section">
    <div class="section-header">
      <h2 class="section-title"><span class="icon">🚀</span>Future Plans</h2>
      <button class="add-btn" data-action="add-plan">+ Add Plan</button>
    </div>
    <div class="plan-list">
      ${plans.length ? plans.map(p => `
        <div class="plan-item">
          <div class="plan-header">
            <div class="plan-title">${escapeHtml(p.title)}</div>
            <div style="display:flex;align-items:center;">
              <span class="plan-date">📅 ${p.targetDate ? new Date(p.targetDate).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : 'No deadline'}</span>
              <button class="plan-delete" data-action="delete-plan" data-id="${p.id}" title="Delete">✕</button>
            </div>
          </div>
          <div class="plan-desc">${escapeHtml(p.description || '')}</div>
        </div>`).join('') : `<div class="empty-state"><div class="empty-icon">🌟</div><p>No future plans yet. Dream big!</p></div>`}
    </div>
  </div>`;
}

// ===== ATTACH EVENTS =====
function attachMainEvents() {
  // Toggle / Delete tasks
  document.querySelectorAll('[data-action="toggle"]').forEach(btn => {
    btn.onclick = () => { Store.toggleTask(currentUser, Number(btn.dataset.id)); renderApp(); };
  });
  document.querySelectorAll('[data-action="delete-task"]').forEach(btn => {
    btn.onclick = () => { Store.deleteTask(currentUser, Number(btn.dataset.id)); renderApp(); showToast('Task deleted', 'info'); };
  });
  document.querySelectorAll('[data-action="delete-reminder"]').forEach(btn => {
    btn.onclick = () => { Store.deleteReminder(currentUser, Number(btn.dataset.id)); renderApp(); showToast('Reminder deleted', 'info'); };
  });
  document.querySelectorAll('[data-action="delete-plan"]').forEach(btn => {
    btn.onclick = () => { Store.deletePlan(currentUser, Number(btn.dataset.id)); renderApp(); showToast('Plan deleted', 'info'); };
  });

  // Add buttons
  document.querySelectorAll('[data-action="add-task"]').forEach(btn => {
    btn.onclick = () => showAddTaskModal(btn.dataset.defaultDate);
  });
  document.querySelectorAll('[data-action="add-reminder"]').forEach(btn => {
    btn.onclick = () => showAddReminderModal();
  });
  document.querySelectorAll('[data-action="add-plan"]').forEach(btn => {
    btn.onclick = () => showAddPlanModal();
  });

  // Tab filters
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      const userData = Store.getUserData(currentUser);
      let tasks = userData.tasks || [];
      if (filter === 'active') tasks = tasks.filter(t => !t.completed);
      else if (filter === 'completed') tasks = tasks.filter(t => t.completed);
      const list = document.getElementById('filteredTasks');
      if (list) {
        list.innerHTML = tasks.length ? tasks.map(renderTaskItem).join('') : `<div class="empty-state"><div class="empty-icon">📭</div><p>No tasks match this filter.</p></div>`;
        // Re-attach events for new items
        list.querySelectorAll('[data-action="toggle"]').forEach(b => {
          b.onclick = () => { Store.toggleTask(currentUser, Number(b.dataset.id)); renderApp(); };
        });
        list.querySelectorAll('[data-action="delete-task"]').forEach(b => {
          b.onclick = () => { Store.deleteTask(currentUser, Number(b.dataset.id)); renderApp(); showToast('Task deleted','info'); };
        });
      }
    };
  });
}

// ===== MODALS =====
function showModal(content) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `<div class="modal">${content}</div>`;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
  return overlay;
}

function showAddTaskModal(defaultDate) {
  let dateVal = '';
  if (defaultDate === 'today') dateVal = new Date().toISOString().split('T')[0];
  else if (defaultDate === 'tomorrow') { const d = new Date(); d.setDate(d.getDate()+1); dateVal = d.toISOString().split('T')[0]; }

  const overlay = showModal(`
    <h2>✨ New Task</h2>
    <label for="taskText">What do you need to do?</label>
    <input type="text" id="taskText" placeholder="e.g. Finish project report" autofocus />
    <label for="taskDate">Due Date</label>
    <input type="date" id="taskDate" value="${dateVal}" />
    <label for="taskTime">Time (optional)</label>
    <input type="time" id="taskTime" />
    <label for="taskPriority">Priority</label>
    <select id="taskPriority">
      <option value="low">🟢 Low</option>
      <option value="medium">🟡 Medium</option>
      <option value="high">🔴 High</option>
    </select>
    <div class="modal-actions">
      <button class="btn-cancel" id="modalCancel">Cancel</button>
      <button class="btn-primary" id="modalSave">Add Task</button>
    </div>
  `);
  overlay.querySelector('#modalCancel').onclick = () => overlay.remove();
  overlay.querySelector('#modalSave').onclick = () => {
    const text = overlay.querySelector('#taskText').value.trim();
    if (!text) { overlay.querySelector('#taskText').style.borderColor = '#f87171'; return; }
    Store.addTask(currentUser, {
      text,
      dueDate: overlay.querySelector('#taskDate').value || null,
      time: overlay.querySelector('#taskTime').value || null,
      priority: overlay.querySelector('#taskPriority').value
    });
    overlay.remove(); renderApp(); showToast('Task added! 🎯');
  };
  overlay.querySelector('#taskText').addEventListener('keydown', e => { if (e.key === 'Enter') overlay.querySelector('#modalSave').click(); });
}

function showAddReminderModal() {
  const overlay = showModal(`
    <h2>🔔 New Reminder</h2>
    <label for="remTitle">Title</label>
    <input type="text" id="remTitle" placeholder="e.g. Team meeting at 3pm" autofocus />
    <label for="remDateTime">Date & Time</label>
    <input type="datetime-local" id="remDateTime" />
    <label for="remDesc">Description (optional)</label>
    <textarea id="remDesc" rows="3" placeholder="Any extra details..."></textarea>
    <div class="modal-actions">
      <button class="btn-cancel" id="modalCancel">Cancel</button>
      <button class="btn-primary" id="modalSave">Add Reminder</button>
    </div>
  `);
  overlay.querySelector('#modalCancel').onclick = () => overlay.remove();
  overlay.querySelector('#modalSave').onclick = () => {
    const title = overlay.querySelector('#remTitle').value.trim();
    if (!title) { overlay.querySelector('#remTitle').style.borderColor = '#f87171'; return; }
    Store.addReminder(currentUser, {
      title,
      dateTime: overlay.querySelector('#remDateTime').value || null,
      description: overlay.querySelector('#remDesc').value.trim()
    });
    overlay.remove(); renderApp(); showToast('Reminder set! 🔔');
  };
  overlay.querySelector('#remTitle').addEventListener('keydown', e => { if (e.key === 'Enter') overlay.querySelector('#modalSave').click(); });
}

function showAddPlanModal() {
  const overlay = showModal(`
    <h2>🚀 New Future Plan</h2>
    <label for="planTitle">Plan Title</label>
    <input type="text" id="planTitle" placeholder="e.g. Learn React by December" autofocus />
    <label for="planDate">Target Date (optional)</label>
    <input type="date" id="planDate" />
    <label for="planDesc">Details</label>
    <textarea id="planDesc" rows="4" placeholder="Describe your plan..."></textarea>
    <div class="modal-actions">
      <button class="btn-cancel" id="modalCancel">Cancel</button>
      <button class="btn-primary" id="modalSave">Add Plan</button>
    </div>
  `);
  overlay.querySelector('#modalCancel').onclick = () => overlay.remove();
  overlay.querySelector('#modalSave').onclick = () => {
    const title = overlay.querySelector('#planTitle').value.trim();
    if (!title) { overlay.querySelector('#planTitle').style.borderColor = '#f87171'; return; }
    Store.addPlan(currentUser, {
      title,
      targetDate: overlay.querySelector('#planDate').value || null,
      description: overlay.querySelector('#planDesc').value.trim()
    });
    overlay.remove(); renderApp(); showToast('Plan added! 🚀');
  };
  overlay.querySelector('#planTitle').addEventListener('keydown', e => { if (e.key === 'Enter') overlay.querySelector('#modalSave').click(); });
}

// ===== UTILITIES =====
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ===== INIT =====
function init() {
  const session = sessionStorage.getItem('planora_session');
  if (session && Store.getUserData(session)) {
    currentUser = session;
    renderApp();
  } else {
    renderLogin();
  }
}

init();
