// ===== LOCAL STORAGE PERSISTENCE LAYER =====
const STORE_KEY = 'planora_data';

function getStore() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || { users: {} };
  } catch { return { users: {} }; }
}

function saveStore(store) {
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

export function getUsers() {
  return Object.keys(getStore().users);
}

export function createUser(username, password) {
  const store = getStore();
  if (store.users[username.toLowerCase()]) return false;
  store.users[username.toLowerCase()] = {
    password,
    displayName: username,
    tasks: [],
    reminders: [],
    plans: [],
    createdAt: new Date().toISOString()
  };
  saveStore(store);
  return true;
}

export function loginUser(username, password) {
  const store = getStore();
  const user = store.users[username.toLowerCase()];
  if (!user || user.password !== password) return null;
  return username.toLowerCase();
}

export function getUserData(username) {
  const store = getStore();
  return store.users[username] || null;
}

function updateUserData(username, updater) {
  const store = getStore();
  if (!store.users[username]) return;
  updater(store.users[username]);
  saveStore(store);
}

// TASKS
export function addTask(username, task) {
  updateUserData(username, u => {
    u.tasks.push({ ...task, id: Date.now() + Math.random(), completed: false, createdAt: new Date().toISOString() });
  });
}

export function toggleTask(username, taskId) {
  updateUserData(username, u => {
    const t = u.tasks.find(t => t.id === taskId);
    if (t) t.completed = !t.completed;
  });
}

export function deleteTask(username, taskId) {
  updateUserData(username, u => {
    u.tasks = u.tasks.filter(t => t.id !== taskId);
  });
}

// REMINDERS
export function addReminder(username, reminder) {
  updateUserData(username, u => {
    u.reminders.push({ ...reminder, id: Date.now() + Math.random(), createdAt: new Date().toISOString() });
  });
}

export function deleteReminder(username, remId) {
  updateUserData(username, u => {
    u.reminders = u.reminders.filter(r => r.id !== remId);
  });
}

// PLANS
export function addPlan(username, plan) {
  updateUserData(username, u => {
    u.plans.push({ ...plan, id: Date.now() + Math.random(), createdAt: new Date().toISOString() });
  });
}

export function deletePlan(username, planId) {
  updateUserData(username, u => {
    u.plans = u.plans.filter(p => p.id !== planId);
  });
}
