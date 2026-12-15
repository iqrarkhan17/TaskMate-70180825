// ===== DATA STRUCTURES AND ALGORITHMS (written from scratch) =====

// STACK (Last In, First Out): used for Undo
class Stack {
  constructor() { this.items = []; }
  push(item) { this.items.push(item); }
  pop() { return this.items.pop(); }
  isEmpty() { return this.items.length === 0; }
}

// QUEUE (First In, First Out): used for the Focus Queue
class Queue {
  constructor(items = []) { this.items = items; }
  enqueue(item) { this.items.push(item); }
  dequeue() { return this.items.shift(); }
  peek() { return this.items[0]; }
  isEmpty() { return this.items.length === 0; }
}

// PRIORITY QUEUE using a MIN-HEAP: used to find the "Next up" task
class MinHeap {
  constructor(compare) { this.items = []; this.compare = compare; }
  peek() { return this.items[0]; }
  size() { return this.items.length; }

  insert(item) {                       // O(log n): add at end, move up
    const a = this.items;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (this.compare(a[i], a[parent]) >= 0) break;
      [a[i], a[parent]] = [a[parent], a[i]];
      i = parent;
    }
  }

  extractMin() {                       // O(log n): remove top, move down
    const a = this.items;
    if (a.length === 0) return undefined;
    const top = a[0];
    const last = a.pop();
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      while (true) {
        let small = i;
        const left = 2 * i + 1, right = 2 * i + 2;
        if (left < a.length && this.compare(a[left], a[small]) < 0) small = left;
        if (right < a.length && this.compare(a[right], a[small]) < 0) small = right;
        if (small === i) break;
        [a[i], a[small]] = [a[small], a[i]];
        i = small;
      }
    }
    return top;
  }
}

// MERGE SORT: O(n log n), stable (equal items keep their order)
function mergeSort(arr, compare) {
  if (arr.length <= 1) return arr.slice();
  const mid = Math.floor(arr.length / 2);
  const left = mergeSort(arr.slice(0, mid), compare);
  const right = mergeSort(arr.slice(mid), compare);
  const result = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) {
    result.push(compare(left[i], right[j]) <= 0 ? left[i++] : right[j++]);
  }
  return result.concat(left.slice(i), right.slice(j));
}

// LINEAR SEARCH: O(n), returns every item that matches
function linearSearch(arr, matches) {
  const found = [];
  for (let i = 0; i < arr.length; i++) {
    if (matches(arr[i])) found.push(arr[i]);
  }
  return found;
}
