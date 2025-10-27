// File: components/SearchBar.jsx
// Purpose: Controlled search input with debounced callback to trigger worker-based searching.
// Key features:
//  - Debounces user input (250ms) before calling onSearch to avoid excessive searches.
//  - Lightweight, controlled component suitable for integration with worker-based search.
//  - Clean separation: parent provides onSearch handler which typically forwards query to a search worker.
// Assumptions:
//  - onSearch is a function provided by parent (e.g., App) that handles empty queries appropriately.

import React, { useState, useEffect, useRef } from 'react';

export default function SearchBar({ onSearch }) {
  const [query, setQuery] = useState('');
  const debounceRef = useRef(null);

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      onSearch(query);
    }, 250);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [query, onSearch]);

  return (
    <div className="search-wrapper">
      <img
        src={'/images/Test_Search.svg'}
        alt="search icon"
        className="search-icon"
      />
      <input
        type="text"
        className="search-input with-icon"
        placeholder="Search Customers"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
    </div>
  );
}
