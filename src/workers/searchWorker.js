// File: workers/searchWorker.js
// Purpose: Web Worker that performs deterministic, chunked search over generated customer-like records.
// Key features:
//  - Scans a synthetic dataset of TOTAL records in CHUNK_SIZE batches to avoid blocking.
//  - Matches queries against name, email, and phone (case-insensitive, partial matches).
//  - Posts incremental 'search-progress' messages and a final 'search-complete' with matchingRecords.
//  - Treats empty/whitespace queries as cleared and notifies the main thread.
// Assumptions:
//  - Uses deterministic pseudo-random generation to reproduce records on demand (no IndexedDB reads here).
//  - Runs in a Worker context with postMessage/self available.

const TOTAL = 1_000_000;
const CHUNK_SIZE = 50_000;

let seed = 123456789;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 0x100000000;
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
  'Emma',
  'William',
  'Sophia',
  'James',
  'Isabella',
  'Benjamin',
  'Charlotte',
  'Lucas',
  'Amelia',
  'Henry',
  'Evelyn',
  'Alexander',
  'Abigail',
  'Mason',
  'Emily',
  'Michael',
  'Elizabeth',
  'Ethan',
  'Mila',
  'Daniel',
  'Ella',
  'Jacob',
  'Avery',
  'Logan',
  'Sofia',
  'Jackson',
  'Camila',
  'Levi',
  'Aria',
  'Sebastian',
  'Scarlett',
  'Mateo',
  'Victoria',
  'Jack',
  'Madison',
  'Owen',
  'Luna',
  'Theodore',
  'Grace',
  'Aiden',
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
  'Wilson',
  'Miller',
  'Davis',
  'Garcia',
  'Rodriguez',
  'Martinez',
  'Hernandez',
  'Lopez',
  'Gonzalez',
  'Perez',
  'Taylor',
  'Anderson',
  'Thomas',
  'Jackson',
  'White',
  'Harris',
  'Martin',
  'Thompson',
  'Garcia',
  'Martinez',
  'Robinson',
  'Clark',
  'Rodriguez',
  'Lewis',
  'Lee',
  'Walker',
  'Hall',
  'Allen',
  'Young',
  'Hernandez',
  'King',
  'Wright',
  'Lopez',
  'Hill',
  'Scott',
  'Green',
  'Adams',
  'Baker',
  'Gonzalez',
  'Nelson',
];

const ADDED_BY_POOL = [
  'Kartikey Mishra',
  'Neha Rao',
  'Aditi Singh',
  'Rahul Verma',
  'Priya Patel',
  'Arjun Kumar',
  'Sneha Sharma',
  'Vikram Singh',
  'Ananya Gupta',
  'Rohit Jain',
  'Kavya Reddy',
  'Rajesh Mehta',
  'Pooja Agarwal',
  'Amit Shah',
  'Deepika Joshi',
  'Suresh Pandey',
  'Meera Desai',
  'Vishal Nair',
];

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
    id: i + 1,
    name,
    phone: genPhone(i),
    email: genEmail(first, last, i),
    score: Math.floor(rand() * 101),
    lastMessageAt: genLastMessageAt(i),
    addedBy: randomFrom(ADDED_BY_POOL),
    avatar: `${first[0]}${last[0]}`,
  };
}

function matchesQuery(record, query) {
  if (!query || query.trim() === '') return true;
  const searchTerm = query.toLowerCase().trim();
  const searchableFields = [record.name, record.email, record.phone];
  return searchableFields.some((field) =>
    field.toLowerCase().includes(searchTerm)
  );
}

async function searchRecords(query) {
  const matchingRecords = [];
  const chunks = Math.ceil(TOTAL / CHUNK_SIZE);

  for (let c = 0; c < chunks; c++) {
    const startId = c * CHUNK_SIZE;
    const endId = Math.min(startId + CHUNK_SIZE, TOTAL);

    for (let i = startId; i < endId; i++) {
      const record = makeRecord(i);
      if (matchesQuery(record, query)) {
        matchingRecords.push(record);
      }
    }

    const progress = Math.round(((c + 1) / chunks) * 100);
    postMessage({
      type: 'search-progress',
      progress,
      chunk: c + 1,
      totalChunks: chunks,
    });

    await new Promise((r) => setTimeout(r, 10));
  }

  return matchingRecords;
}

self.addEventListener('message', async (e) => {
  const { type, query } = e.data || {};

  if (type === 'search') {
    if (!query || query.trim() === '') {
      postMessage({ type: 'search-cleared' });
      return;
    }

    try {
      const matchingRecords = await searchRecords(query);
      postMessage({
        type: 'search-complete',
        matchingRecords,
        query,
        totalMatches: matchingRecords.length,
      });
    } catch (error) {
      postMessage({
        type: 'search-error',
        error: error && error.message ? error.message : String(error),
      });
    }
  } else if (type === 'ping') {
    postMessage({ type: 'pong' });
  }
});
