// File: services/idb.js
// Purpose: Minimal promise-based IndexedDB helper used by the app for storing and reading customer records.
// Key features:
//  - Provides openDB to create/open the database and object store.
//  - putMany to write multiple records in a single transaction.
//  - countAll to count records in a store.
// Assumptions:
//  - Consumers expect an object store named 'customers' with keyPath 'id'.
//  - Runs in a browser Worker or main thread with indexedDB available.

export function openDB(dbName = 'customersDB', version = 1) {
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

export function putMany(db, storeName, records) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const rec of records) store.put(rec);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function countAll(db, storeName = 'customers') {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.count();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
