// Demo code: tests the data structures and task features with sample inputs.
// Run from the project folder:  node demo/demo.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

// Minimal stand-in for the browser, so no extra packages are needed.
const elements = {};
const element = () => ({ value: '', innerText: '', innerHTML: '', style: {},
  classList: { add() {}, remove() {}, toggle() {}, contains() {} } });
const store = {};
const context = {
  document: {
    getElementById: id => elements[id] || (elements[id] = element()),
    querySelectorAll: () => [], querySelector: () => element(), body: element()
  },
  localStorage: {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: k => { delete store[k]; }
  },
  alert: msg => console.log('  alert:', msg),
  confirm: () => true,
  setInterval: () => 1, clearInterval: () => {}
};
vm.createContext(context);
for (const file of ['dsa.js', 'script.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context);
}
const run = code => vm.runInContext(code, context);
const $ = id => context.document.getElementById(id);
const shown = () => run('visibleTasks().map(t => t.name)').join(' | ');
const next = () => run('nextTask().name');
function add(name, cat, priority) {
  $('task').value = name; $('cat').value = cat; $('priority').value = priority;
  run('addTask()');
}
function step(title) { console.log('\n' + title + '\n  ' + shown()); }

run("loadTasks('demo@example.com')");
add('Buy notebook', 'Personal', '3');
add('Prepare slides', 'Work', '2');
add('Submit lab report', 'Study', '1');
add('Attend quiz', 'Study', '1');
step('1. Merge sort: High, then Medium, then Low');
assert.strictEqual(shown(), 'Submit lab report | Attend quiz | Prepare slides | Buy notebook');
assert.strictEqual(next(), 'Submit lab report');
console.log('  Min-heap "Next up":', next());

run("setSort('name')");
step('2. Sort A-Z inside each priority');
assert.strictEqual(shown(), 'Attend quiz | Submit lab report | Prepare slides | Buy notebook');
run("setSort('date')");

run('deleteTask(3)');
step('3. Delete "Submit lab report" (pushed to stack)');
assert.strictEqual(next(), 'Attend quiz');
run('undoTask()');
step('4. Undo (popped from stack, back in its place)');
assert.strictEqual(next(), 'Submit lab report');

$('search').value = 'study';
step('5. Linear search for "study"');
assert.strictEqual(run('visibleTasks().length'), 2);
$('search').value = '';

run('clearAll()'); run('undoTask()');
step('6. Clear all, then Undo');
assert.strictEqual(run('tasks.length'), 4);

run('addToQueue(2); addToQueue(1); finishFocus()');
assert.strictEqual(run('tasks.find(t => t.id === 2).done'), true);
assert.strictEqual(run('focusQueue.peek()'), 1);
run('undoTask()');
assert.strictEqual(run('focusQueue.peek()'), 2);
step('7. Focus Queue: first in, first out (and Undo)');

run('editTask(1)'); $('task').value = 'Buy two notebooks'; $('due').value = '2020-01-01'; run('addTask()');
assert.strictEqual(run('tasks.find(t => t.id === 1).name'), 'Buy two notebooks');
step('8. Edit a task and give it a due date');
run('undoTask()');
assert.strictEqual(run('tasks.find(t => t.id === 1).name'), 'Buy notebook');

run('setMinutes(10)');
assert.strictEqual($('time').innerText, '10:00');
console.log('\n  Custom timer set to', $('time').innerText);

run("loadTasks('other@example.com')");
assert.strictEqual(run('tasks.length'), 0);
console.log('\n9. A second account starts with its own empty list');
console.log('\nAll tests passed.');
