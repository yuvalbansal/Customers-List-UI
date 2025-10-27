// File: App.jsx
// Purpose: Main entry point for the Customers List UI. Manages data generation, search initialization, and renders the core UI layout.
// Key features:
//  - Initializes data generator and search workers on mount.
//  - Displays generation progress bar until all 1M records are ready.
//  - Handles search queries using debounced worker-based search.
//  - Renders SearchBar, FiltersDropdown, and CustomersTable components after data generation completes.
//  - Maintains smooth UI updates without blocking the main thread.

import React, { useEffect, useState } from 'react';
import SearchBar from './components/SearchBar';
import FiltersDropdown from './components/FiltersDropdown';
import CustomersTable from './components/CustomersTable';
import './styles/table.css';

import {
  initGenerator,
  addWorkerListener,
  removeWorkerListener,
  getTotalCount,
  searchCustomers,
  initSearchWorker,
} from './services/dataService';

export default function App() {
  const [progress, setProgress] = useState({ done: 0, total: 0, percent: 0 });
  const [generating, setGenerating] = useState(false);
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState(null);

  useEffect(() => {
    setGenerating(true);

    const handler = (msg) => {
      if (msg.type === 'progress') {
        setProgress({ done: msg.done, total: msg.total, percent: msg.percent });
      } else if (msg.type === 'done') {
        setProgress({ done: msg.total, total: msg.total, percent: 100 });
        setGenerating(false);
        setReady(true);
        getTotalCount()
          .then((c) => setCount(c))
          .catch(() => {});
      } else if (msg.type === 'error') {
        setGenerating(false);
        console.error('Worker error:', msg.message);
      }
    };
    addWorkerListener(handler);

    initGenerator().catch((err) => {
      console.error('init generator failed', err);
      setGenerating(false);
    });

    initSearchWorker();

    return () => removeWorkerListener(handler);
  }, []);

  const handleSearch = (query) => {
    if (query.trim() === '') {
      return;
    }
    searchCustomers(query);
  };

  return (
    <div className="app-container">
      <header className="header">
        <img
          src={'/images/Doubletick_Logo.png'}
          alt="DoubleTick"
          className="doubletick-icon"
          style={{ width: '250px', height: '60px', objectFit: 'contain' }}
        />
        <div className="sub-header">
          <h2>
            All Customers{' '}
            <span className="count">{count ?? (progress.total || '...')}</span>
          </h2>
          <div className="controls">
            <SearchBar onSearch={handleSearch} />
            <FiltersDropdown />
          </div>
        </div>

        {generating && (
          <div style={{ marginTop: 12 }}>
            <div>
              Generating data... {progress.percent}% ({progress.done}/
              {progress.total})
            </div>
            <div
              style={{
                width: '100%',
                height: 8,
                background: '#eee',
                borderRadius: 4,
                overflow: 'hidden',
                marginTop: 6,
              }}
            >
              <div
                style={{
                  width: `${progress.percent}%`,
                  height: '100%',
                  background: '#4caf50',
                }}
              />
            </div>
          </div>
        )}
      </header>

      <main>
        {ready ? (
          <CustomersTable />
        ) : (
          <div style={{ padding: 24 }}>
            <p>Preparing dataset. Please wait for generation to complete.</p>
          </div>
        )}
      </main>
    </div>
  );
}
