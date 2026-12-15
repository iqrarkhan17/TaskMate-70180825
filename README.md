# TaskMate: To-Do List (DSA Project)

A browser-based to-do list with register/login, a separate task list per account, priorities, categories, search, sorting and undo. Built with HTML, CSS and JavaScript.

## Group Members

| Name | Roll No |
|------|---------|
| [Iqrar Umar] | [70180825] |
| [Zuhaib Nasir] | [70182587] |
| [Hafiza Sabiha Mobeen] | [70172539] |

## Data Structures and Algorithms

| Concept | Where it is used | Time |
|---------|------------------|------|
| Array | All tasks of the logged-in user | access O(1) |
| Stack (`dsa.js`) | Undo for add, complete, delete and clear all | push/pop O(1) |
| Queue (`dsa.js`) | Focus Queue: finish tasks in the order they were added | enqueue O(1), dequeue O(n) with a JavaScript array |
| Priority Queue, Min-Heap (`dsa.js`) | "Next up" shows the most urgent unfinished task | insert O(log n), peek O(1) |
| Merge Sort (`dsa.js`) | Orders tasks by priority, then date or name | O(n log n) |
| Linear Search (`dsa.js`) | Search and category filter | O(n) |

## Features

- Register and login, a separate list for each account
- Add, edit, complete, delete and undo tasks
- Priorities, categories, due dates and overdue labels
- Search, filter and sort
- Focus Queue, focus timer with custom minutes and statistics
- Export tasks to CSV, and dark mode

## How to Run

1. Download or clone this repository.
2. Open `index.html` in a browser (Chrome, Edge or Firefox). No installation or compiling is needed.
3. Click **Register**, create an account, then log in.

Data is saved in the browser (localStorage).

## Demo Code

With [Node.js](https://nodejs.org) installed, run this from the project folder:

```
node demo/demo.js
```

It runs `dsa.js` and `script.js` with test inputs (sort, next task, delete, undo, search) and prints the results.

## Demo Video

[Watch the demo video](demo/demo-video.mp4)

## Files

- `index.html`: page structure
- `style.css`: design and dark mode
- `dsa.js`: stack, queue, min-heap, merge sort, linear search
- `script.js`: login and task logic
- `demo/`: test program and demo video
