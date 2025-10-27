// File: services/dataService.js
// Purpose: In-memory placeholder data service that simulates a 1M-record dataset and exposes APIs for paging, sorting, searching, and worker integration.
// Key features:
//  - Lazily generates a deterministic 1,000,000 record dataset in memory for fast reads during development.
//  - Provides getRange, getSortedRange, getRecordsByIds, and getTotalCount (all return Promises to simulate async I/O).
//  - Integrates with data and search Web Workers (initGenerator/initSearchWorker, listeners, search dispatch).
//  - Supports sorting (stable slice returned via getSortedRange) and simple page-based caching for repeated reads.
// Assumptions:
//  - Consumers expect records shaped as: { id, name, phone, email, score, lastMessageAt, addedBy, avatar }.
//  - Worker files are available at /src/workers/dataWorker.js and /src/workers/searchWorker.js.

const PLACEHOLDER_TOTAL = 1000_000; // 1M records as required
const PAGE_SIZE = 30; // logical page size (used by caching)

let _seed = 123456789;
function _rand() {
  _seed = (_seed * 1664525 + 1013904223) >>> 0;
  return _seed / 0x100000000;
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
const ADDED_BY = [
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

let _data = null;
const pageCache = new Map();

function _randomFrom(arr) {
  return arr[Math.floor(_rand() * arr.length)];
}

function _genPhone(i) {
  return `+91${7600000000 + (i % 10000000)}`;
}

function _genEmail(first, last, i) {
  return `${first.toLowerCase()}.${last.toLowerCase()}${i % 10000}@example.com`;
}

function _genLastMessageAt() {
  const daysAgo = Math.floor(_rand() * 365);
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(Math.floor(_rand() * 24));
  d.setMinutes(Math.floor(_rand() * 60));
  return d.toISOString();
}

function _makeRecord(i) {
  const first = _randomFrom(FIRSTS);
  const last = _randomFrom(LASTS);
  return {
    id: i + 1,
    name: `${first} ${last}`,
    phone: _genPhone(i),
    email: _genEmail(first, last, i),
    score: Math.floor(_rand() * 101),
    lastMessageAt: _genLastMessageAt(),
    addedBy: _randomFrom(ADDED_BY),
    avatar: `${first[0]}${last[0]}`,
  };
}

function _ensureData() {
  if (_data) return;
  _data = new Array(PLACEHOLDER_TOTAL);
  for (let i = 0; i < PLACEHOLDER_TOTAL; i++) {
    _data[i] = _makeRecord(i);
  }
}

export async function getTotalCount() {
  _ensureData();
  return PLACEHOLDER_TOTAL;
}

export async function getRange(start, count) {
  _ensureData();
  const s = Math.max(0, Math.floor(start));
  const c = Math.max(0, Math.floor(count));
  if (s >= PLACEHOLDER_TOTAL) return [];
  const end = Math.min(PLACEHOLDER_TOTAL, s + c);

  const firstPage = Math.floor(s / PAGE_SIZE);
  const lastPage = Math.floor((end - 1) / PAGE_SIZE);

  if (firstPage === lastPage && pageCache.has(firstPage)) {
    const page = pageCache.get(firstPage);
    const pageStart = firstPage * PAGE_SIZE;
    const offset = s - pageStart;
    return page.slice(offset, offset + c);
  }

  const results = [];
  for (let p = firstPage; p <= lastPage; p++) {
    if (!pageCache.has(p)) {
      const pageStart = p * PAGE_SIZE;
      const pageEnd = Math.min(PLACEHOLDER_TOTAL, pageStart + PAGE_SIZE);
      const pageSlice = _data.slice(pageStart, pageEnd);
      pageCache.set(p, pageSlice);
    }
    const page = pageCache.get(p);
    const pageStart = p * PAGE_SIZE;
    const from = Math.max(s - pageStart, 0);
    const to = Math.min(end - pageStart, page.length);
    results.push(...page.slice(from, to));
  }

  return new Promise((resolve) => {
    setTimeout(() => resolve(results), 0);
  });
}

export function _clearCache() {
  pageCache.clear();
}

let worker = null;
const workerListeners = new Set();

export function initGenerator() {
  return new Promise((resolve, reject) => {
    try {
      worker = new Worker(
        new URL('../workers/dataWorker.js', import.meta.url),
        { type: 'module' }
      );

      worker.onmessage = (e) => {
        const { type } = e.data;
        if (type === 'done') {
          resolve();
        } else if (type === 'error') {
          reject(new Error(e.data.message));
        }
        workerListeners.forEach((listener) => listener(e.data));
      };

      worker.onerror = (error) => {
        reject(error);
      };

      worker.postMessage({ type: 'generate' });
    } catch (error) {
      reject(error);
    }
  });
}

export function addWorkerListener(listener) {
  workerListeners.add(listener);
}

export function removeWorkerListener(listener) {
  workerListeners.delete(listener);
}

let searchWorker = null;
const searchListeners = new Set();
let currentSearchQuery = '';
let currentMatchingRecords = null;

export function initSearchWorker() {
  if (searchWorker) return;

  try {
    searchWorker = new Worker(
      new URL('../workers/searchWorker.js', import.meta.url),
      { type: 'module' }
    );

    searchWorker.onmessage = (e) => {
      const { type } = e.data;
      if (type === 'search-complete') {
        currentMatchingRecords = e.data.matchingRecords;
        searchListeners.forEach((listener) => listener(e.data));
      } else if (type === 'search-progress') {
        searchListeners.forEach((listener) => listener(e.data));
      } else if (type === 'search-error') {
        console.error('Search worker error:', e.data.error);
        searchListeners.forEach((listener) => listener(e.data));
      }
    };

    searchWorker.onerror = (error) => {
      console.error('Search worker error:', error);
      searchListeners.forEach((listener) =>
        listener({ type: 'search-error', error: error.message })
      );
    };
  } catch (error) {
    console.error('Failed to create search worker:', error);
  }
}

export function searchCustomers(query) {
  if (!searchWorker) {
    initSearchWorker();
  }

  if (!searchWorker) {
    console.error('Search worker not available');
    return;
  }

  currentSearchQuery = query;
  searchWorker.postMessage({ type: 'search', query });
}

export function addSearchListener(listener) {
  searchListeners.add(listener);
}

export function removeSearchListener(listener) {
  searchListeners.delete(listener);
}

export function getCurrentMatchingRecords() {
  return currentMatchingRecords;
}

export function getCurrentSearchQuery() {
  return currentSearchQuery;
}

export function isSearching() {
  return currentSearchQuery !== '';
}

export function clearSearch() {
  currentSearchQuery = '';
  currentMatchingRecords = null;
}

let currentSortField = null;
let currentSortDirection = 'asc';
let sortedData = null;

export function sortData(field, direction = 'asc') {
  currentSortField = field;
  currentSortDirection = direction;

  _ensureData();

  const dataToSort = [..._data];

  dataToSort.sort((a, b) => {
    let aVal = a[field];
    let bVal = b[field];

    if (field === 'score') {
      aVal = Number(aVal);
      bVal = Number(bVal);
    } else if (field === 'lastMessageAt') {
      aVal = new Date(aVal).getTime();
      bVal = new Date(bVal).getTime();
    } else {
      aVal = String(aVal).toLowerCase();
      bVal = String(bVal).toLowerCase();
    }

    if (aVal < bVal) return direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return direction === 'asc' ? 1 : -1;
    return 0;
  });

  sortedData = dataToSort;
  pageCache.clear();

  return sortedData;
}

export function getSortedRange(start, count) {
  if (!sortedData) {
    return getRange(start, count);
  }

  const s = Math.max(0, Math.floor(start));
  const c = Math.max(0, Math.floor(count));
  if (s >= sortedData.length) return [];
  const end = Math.min(sortedData.length, s + c);

  return new Promise((resolve) => {
    setTimeout(() => resolve(sortedData.slice(s, end)), 0);
  });
}

export function getCurrentSort() {
  return {
    field: currentSortField,
    direction: currentSortDirection,
  };
}

export function clearSort() {
  currentSortField = null;
  currentSortDirection = 'asc';
  sortedData = null;
  pageCache.clear();
}

export async function getRecordsByIds(ids) {
  _ensureData();

  const sourceData = sortedData || _data;

  const dataMap = new Map();
  sourceData.forEach((record) => {
    dataMap.set(record.id, record);
  });

  const records = ids.map((id) => dataMap.get(id)).filter(Boolean);

  return new Promise((resolve) => {
    setTimeout(() => resolve(records), 0);
  });
}
