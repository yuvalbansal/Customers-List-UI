// File: workers/dataWorker.js
// Purpose: Web Worker that deterministically generates synthetic customer records and writes them to IndexedDB in chunks.
// Key features:
//  - Produces TOTAL records (default 1,000,000) in CHUNK_SIZE transactions to avoid blocking.
//  - Posts progress messages: { type: 'progress', done, total, percent } and final { type: 'done', total }.
//  - Detects existing dataset and skips or clears partial data to keep behavior consistent.
//  - Uses a deterministic pseudo-random generator so dataset is repeatable across runs.
// Assumptions:
//  - Runs in a Worker context with access to indexedDB and postMessage/self messaging.

const TOTAL = 1_000_000; // total records to create
const CHUNK_SIZE = 10_000; // number of records per write transaction

let seed = 42;
function rand() {
  seed = (1664525 * seed + 1013904223) % 0xffffffff;
  return seed / 0xffffffff;
}

const FIRSTS = [
  'John',
  'Jane',
  'Alex',
  'Priya',
  'Kartik',
  'Maya',
  'Liam',
  'Olivia',
  'Noah',
  'Ava',
];
const LASTS = [
  'Doe',
  'Sharma',
  'Patel',
  'Singh',
  'Khan',
  'Smith',
  'Johnson',
  'Brown',
  'Gupta',
  'Lee',
];
const ADDED_BY_POOL = [
  'Kartikey Mishra',
  'Neha Rao',
  'Aditi Singh',
  'Rahul Verma',
];

function openDB(dbName = 'customersDB', version = 1) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(dbName, version);
    req.onupgradeneeded = (ev) => {
      const db = ev.target.result;
      if (!db.objectStoreNames.contains('customers')) {
        const store = db.createObjectStore('customers', { keyPath: 'id' });
        store.createIndex('name', 'name', { unique: false });
        store.createIndex('email', 'email', { unique: false });
        store.createIndex('phone', 'phone', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function randomFrom(arr) {
  return arr[Math.floor(rand() * arr.length)];
}

function genPhone(i) {
  const base = 7600000000 + (i % 10000000);
  return `+91${base}`;
}

function genEmail(first, last, i) {
  const domain = 'example.com';
  return `${first.toLowerCase()}.${last.toLowerCase()}${i % 10000}@${domain}`;
}

function genLastMessageAt(i) {
  const daysAgo = Math.floor(rand() * 730);
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(Math.floor(rand() * 24));
  date.setMinutes(Math.floor(rand() * 60));
  return date.toISOString();
}

function makeRecord(i) {
  const first = randomFrom(FIRSTS);
  const last = randomFrom(LASTS);
  const name = `${first} ${last}`;
  return {
    id: i,
    name,
    phone: genPhone(i),
    email: genEmail(first, last, i),
    score: Math.floor(rand() * 101),
    lastMessageAt: genLastMessageAt(i),
    addedBy: randomFrom(ADDED_BY_POOL),
    avatar: `${first[0]}${last[0]}`,
  };
}

async function writeChunk(db, start, chunkSize) {
  const tx = db.transaction('customers', 'readwrite');
  const store = tx.objectStore('customers');
  for (let i = start; i < Math.min(start + chunkSize, TOTAL); i++) {
    const rec = makeRecord(i + 1);
    store.put(rec);
  }
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function generateAndStore() {
  const db = await openDB();
  const countReq = db
    .transaction('customers', 'readonly')
    .objectStore('customers')
    .count();
  const existing = await new Promise((res, rej) => {
    countReq.onsuccess = () => res(countReq.result);
    countReq.onerror = () => rej(countReq.error);
  });

  if (existing >= TOTAL) {
    postMessage({ type: 'progress', done: TOTAL, total: TOTAL, percent: 100 });
    postMessage({ type: 'done', total: TOTAL });
    return;
  }

  if (existing > 0 && existing < TOTAL) {
    await new Promise((resolve, reject) => {
      const tx = db.transaction('customers', 'readwrite');
      tx.objectStore('customers').clear();
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }

  const chunks = Math.ceil(TOTAL / CHUNK_SIZE);
  for (let c = 0; c < chunks; c++) {
    const startId = c * CHUNK_SIZE;
    await writeChunk(db, startId, CHUNK_SIZE);

    const done = Math.min((c + 1) * CHUNK_SIZE, TOTAL);
    const percent = Math.round((done / TOTAL) * 100);
    postMessage({ type: 'progress', done, total: TOTAL, percent });
    await new Promise((r) => setTimeout(r, 10));
  }

  postMessage({ type: 'done', total: TOTAL });
}

self.addEventListener('message', (e) => {
  const { type } = e.data || {};
  if (type === 'generate') {
    generateAndStore().catch((err) => {
      postMessage({ type: 'error', message: String(err) });
    });
  } else if (type === 'ping') {
    postMessage({ type: 'pong' });
  }
});
