// ===== HELPERS =====
const $ = id => document.getElementById(id);
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch (e) { return fallback; }
}
function write(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
// Stops text typed by a user from running as HTML
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ===== AUTH: REGISTER + LOGIN =====
// Passwords are stored as a salted SHA-256 hash, not as plain text.
// (Good for a class demo; a real website would check passwords on a server.)
async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(salt + password);
  const bytes = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}
const getUsers = () => read('tm_users', []);
const findUser = email => getUsers().find(u => u.email === email);

function switchTab(mode) {
  const login = mode === 'login';
  $('tabLogin').classList.toggle('active', login);
  $('tabRegister').classList.toggle('active', !login);
  $('loginForm').classList.toggle('hidden', !login);
  $('registerForm').classList.toggle('hidden', login);
  $('authTitle').innerText = login ? 'Welcome back.' : 'Create your account.';
  $('authSub').innerText = login ? 'Sign in to pick up where you left off.' : 'It takes less than a minute.';
  $('loginError').innerText = $('regError').innerText = $('regSuccess').innerText = '';
}

function checkStrength(v) {
  const w = v.length === 0 ? 0 : v.length < 6 ? 30 : v.length < 8 ? 70 : 100;
  $('strengthBar').style.width = w + '%';
  $('strengthText').innerText = w === 0 ? 'Use 6+ characters.' : w < 70 ? 'Too short.' : w < 100 ? 'Good password.' : 'Strong password.';
}

async function doRegister() {
  const name = $('regName').value.trim();
  const email = $('regEmail').value.trim().toLowerCase();
  const p1 = $('regPass').value, p2 = $('regPass2').value;
  const err = $('regError');
  err.innerText = '';
  if (!name || !email || !p1) { err.innerText = 'Please fill all fields.'; return; }
  if (!/^\S+@\S+\.\S+$/.test(email)) { err.innerText = 'Please enter a valid email.'; return; }
  if (p1.length < 6) { err.innerText = 'Password must be at least 6 characters.'; return; }
  if (p1 !== p2) { err.innerText = 'Passwords do not match.'; return; }
  if (findUser(email)) { err.innerText = 'This email is already registered. Please log in.'; return; }
  const salt = String(Date.now()) + Math.random();
  const hash = await hashPassword(p1, salt);
  write('tm_users', getUsers().concat({ name, email, salt, hash }));
  $('loginEmail').value = email;
  $('regSuccess').innerText = 'Account created! Now log in.';
  setTimeout(() => switchTab('login'), 900);
}

async function doLogin() {
  const email = $('loginEmail').value.trim().toLowerCase();
  const pass = $('loginPass').value;
  const err = $('loginError');
  err.innerText = '';
  if (!email || !pass) { err.innerText = 'Please enter email and password.'; return; }
  const user = findUser(email);
  if (!user || await hashPassword(pass, user.salt) !== user.hash) {
    err.innerText = 'Wrong email or password.'; return;
  }
  write('tm_current', email);
  $('loginPass').value = '';
  showApp();
}

function logout() { localStorage.removeItem('tm_current'); location.reload(); }

// ===== TASKS =====
let tasks = [];                  // ARRAY: all tasks of the logged-in user
let undoStack = new Stack();     // STACK: actions that can be undone
let nextId = 1;
let category = 'all';
let sortMode = 'date';           // order inside each priority: 'date', 'name' or 'due'
let focusQueue = new Queue();    // QUEUE: ids of tasks to work on, in order
let editingId = null;
let userEmail = null;

const byPriority = (a, b) => a.priority - b.priority || a.id - b.id;
const byPriorityThenName = (a, b) => a.priority - b.priority || a.name.localeCompare(b.name);
// Earliest due date first; tasks without a date go last
const byPriorityThenDue = (a, b) => a.priority - b.priority || (a.due || '9999').localeCompare(b.due || '9999');
const sorters = { date: byPriority, name: byPriorityThenName, due: byPriorityThenDue };

function loadTasks(email) {
  userEmail = email;             // every account has its own task list
  tasks = read('tm_tasks_' + email, []);
  nextId = read('tm_next_' + email, tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1);
  focusQueue = new Queue(read('tm_queue_' + email, []));
  undoStack = new Stack();
}
function save() {
  write('tm_tasks_' + userEmail, tasks);
  write('tm_queue_' + userEmail, focusQueue.items);
  write('tm_next_' + userEmail, nextId);
}

function showApp() {
  const user = findUser(read('tm_current', null));
  if (!user) return;
  loadTasks(user.email);
  $('authPage').classList.add('hidden');
  $('navbar').classList.remove('hidden');
  $('appPage').classList.remove('hidden');
  $('navUserName').innerText = user.name;
  $('navAvatar').innerText = user.name.charAt(0).toUpperCase();
  render();
}

// Tasks to show: filter by category and search text, then sort
function visibleTasks() {
  const s = $('search').value.trim().toLowerCase();
  const found = linearSearch(tasks, t =>
    (category === 'all' || t.cat === category) &&
    (t.name.toLowerCase().includes(s) || t.cat.toLowerCase().includes(s)));
  return mergeSort(found, sorters[sortMode]);
}

// The most urgent unfinished task, taken from the top of the heap
function nextTask() {
  const heap = new MinHeap(byPriority);
  tasks.filter(t => !t.done).forEach(t => heap.insert(t));
  return heap.peek();
}

function render() {
  const done = tasks.filter(t => t.done).length;
  const percent = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  $('countBig').innerHTML = `${done}<span>/${tasks.length}</span>`;
  $('heroCount').innerText = `${done}/${tasks.length}`;
  $('heroLabel').innerText = tasks.length ? percent + '% done' : 'tasks completed';
  $('bar').style.width = percent + '%';
  $('progressText').innerText = tasks.length ? percent + '% completed' : 'No tasks yet';
  $('leftCount').innerText = (tasks.length - done) + ' tasks';
  $('cAll').innerText = tasks.length;
  ['Study', 'Personal', 'Work'].forEach(c =>
    $('c' + c).innerText = tasks.filter(t => t.cat === c).length);
  const next = nextTask();
  $('nextUp').innerText = next ? next.name : 'Nothing pending';

  renderQueue();
  renderStats();
  const list = visibleTasks();
  $('status').innerText = $('search').value.trim() ? list.length + ' result(s) found' : '';
  const labels = { 1: ['high', 'High'], 2: ['med', 'Medium'], 3: ['low', 'Low'] };
  $('list').innerHTML = list.length ? list.map(t => `
    <div class="task ${t.done ? 'done' : ''}">
      <input type="checkbox" class="chk" ${t.done ? 'checked' : ''} onchange="toggleDone(${t.id})">
      <div style="flex:1"><div class="tt">${escapeHtml(t.name)}</div>
        <div class="tm"><span class="tag tag-${labels[t.priority][0]}">${labels[t.priority][1]}</span><span class="tag tag-cat">${escapeHtml(t.cat)}</span>${dueLabel(t)}</div></div>
      <button class="x" title="Add to Focus Queue" onclick="addToQueue(${t.id})">＋</button>
      <button class="x" title="Edit" onclick="editTask(${t.id})">✎</button>
      <button class="x" title="Delete" onclick="deleteTask(${t.id})">×</button>
    </div>`).join('')
    : '<div class="empty"><b>All clear.</b><p>No tasks here. Add one and tick it off.</p></div>';
}

function addTask() {
  const name = $('task').value.trim();
  if (!name) { alert('Please write a task first.'); return; }
  const fields = { name, cat: $('cat').value, priority: Number($('priority').value), due: $('due').value };
  const old = tasks.find(t => t.id === editingId);
  if (old) {
    undoStack.push({ type: 'edit', old: { ...old } });
    Object.assign(old, fields);
  } else {
    const task = { id: nextId++, ...fields, done: false };
    tasks.push(task);
    undoStack.push({ type: 'add', id: task.id });
  }
  resetForm();
  save(); render();
}

function resetForm() {
  editingId = null;
  $('task').value = '';
  $('due').value = '';
  $('addBtn').innerText = '+ Add Task';
}

function editTask(id) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  editingId = id;
  $('task').value = t.name;
  $('cat').value = t.cat;
  $('priority').value = t.priority;
  $('due').value = t.due || '';
  $('addBtn').innerText = 'Save changes';
}

// Today's date as YYYY-MM-DD in local time
function today() {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}
function dueLabel(t) {
  if (!t.due) return '';
  const late = !t.done && t.due < today();
  return `<span class="tag ${late ? 'tag-high' : 'tag-cat'}">${late ? 'Overdue' : 'Due'} ${escapeHtml(t.due)}</span>`;
}

// ===== FOCUS QUEUE =====
const pending = id => tasks.find(t => t.id === id && !t.done);

function addToQueue(id) {
  if (!pending(id)) { alert('This task is already done.'); return; }
  if (focusQueue.items.includes(id)) { alert('Already in the Focus Queue.'); return; }
  focusQueue.enqueue(id);
  save(); render();
}

function finishFocus() {
  const old = focusQueue.items.slice();
  while (!focusQueue.isEmpty() && !pending(focusQueue.peek())) focusQueue.dequeue();
  if (focusQueue.isEmpty()) return;
  const id = focusQueue.dequeue();          // first in, first out
  pending(id).done = true;
  undoStack.push({ type: 'focus', id, old });
  save(); render();
}

function renderQueue() {
  const items = focusQueue.items.map(pending).filter(Boolean);
  $('queueList').innerHTML = items.length
    ? items.map(t => `<li>${escapeHtml(t.name)}</li>`).join('')
    : '<li class="muted">Press ＋ on a task to line it up.</li>';
}

// ===== STATISTICS =====
function renderStats() {
  const open = tasks.filter(t => !t.done);
  $('stats').innerHTML = ['High', 'Medium', 'Low'].map((label, i) => {
    const n = open.filter(t => t.priority === i + 1).length;
    const width = open.length ? n / open.length * 100 : 0;
    return `<div class="stat"><span>${label}</span><div><i style="width:${width}%"></i></div><b>${n}</b></div>`;
  }).join('') + `<p class="muted">Overdue: ${open.filter(t => t.due && t.due < today()).length}</p>`;
}

// ===== FOCUS TIMER (user chooses the minutes) =====
let minutes = read('tm_minutes', 25);
let seconds = minutes * 60;
let timer = null;
function showTime() {
  $('time').innerText = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
}
function setMinutes(value) {
  const n = Math.round(Number(value));
  if (!(n >= 1 && n <= 180)) { alert('Enter minutes from 1 to 180.'); $('minutes').value = minutes; return; }
  minutes = n;
  write('tm_minutes', n);
  $('minutes').value = n;
  resetTimer();
}
function toggleTimer() {
  if (timer) { clearInterval(timer); timer = null; }
  else timer = setInterval(() => {
    seconds--; showTime();
    if (seconds <= 0) { resetTimer(); alert('Time is up. Take a short break.'); }
  }, 1000);
  $('timerBtn').innerText = timer ? 'Pause' : 'Start';
}
function resetTimer() {
  clearInterval(timer); timer = null;
  seconds = minutes * 60; showTime();
  $('timerBtn').innerText = 'Start';
}

// ===== EXPORT TO CSV (opens in Excel) =====
function exportTasks() {
  const cell = v => {
    let s = String(v);
    if (/^[=+\-@]/.test(s)) s = "'" + s;      // stop Excel running it as a formula
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const rows = [['Task', 'Category', 'Priority', 'Due', 'Done']].concat(
    tasks.map(t => [t.name, t.cat, ['High', 'Medium', 'Low'][t.priority - 1], t.due || '', t.done ? 'Yes' : 'No']));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
  link.download = 'my-tasks.csv';
  link.click();
}

function toggleDone(id) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  t.done = !t.done;
  undoStack.push({ type: 'toggle', id });
  save(); render();
}

function deleteTask(id) {
  const index = tasks.findIndex(t => t.id === id);
  if (index === -1) return;
  const [task] = tasks.splice(index, 1);
  undoStack.push({ type: 'delete', task, index });
  if (editingId === id) resetForm();
  save(); render();
}

function clearAll() {
  if (!tasks.length || !confirm('Delete all tasks?')) return;
  undoStack.push({ type: 'clear', old: tasks });
  tasks = [];
  save(); render();
}

// Pop the last action from the stack and reverse it
function undoTask() {
  if (undoStack.isEmpty()) { alert('Nothing to undo'); return; }
  const a = undoStack.pop();
  if (a.type === 'add') tasks = tasks.filter(t => t.id !== a.id);
  if (a.type === 'toggle') { const t = tasks.find(x => x.id === a.id); t.done = !t.done; }
  if (a.type === 'delete') tasks.splice(a.index, 0, a.task);   // back to the same place
  if (a.type === 'clear') tasks = a.old;
  if (a.type === 'edit') Object.assign(tasks.find(t => t.id === a.old.id), a.old);
  if (a.type === 'focus') { tasks.find(t => t.id === a.id).done = false; focusQueue = new Queue(a.old); }
  save(); render();
}

function setSort(mode) {
  sortMode = mode;
  render();
}

function filterCat(cat, el) {
  category = cat;
  document.querySelectorAll('.cat').forEach(x => x.classList.remove('active'));
  if (el) el.classList.add('active');
  render();
}

function showAll() {
  $('search').value = '';
  filterCat('all', document.querySelector('.cat'));
}

function toggleDark() {
  write('tm_dark', document.body.classList.toggle('dark'));
}

// ===== START =====
$('minutes').value = minutes;
showTime();
if (read('tm_dark', false)) document.body.classList.add('dark');
if (findUser(read('tm_current', null))) showApp();
else $('navbar').classList.add('hidden');
