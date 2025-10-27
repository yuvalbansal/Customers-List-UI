// File: components/CustomersTable.jsx
// Purpose: Virtualized, infinite-scrolling table for displaying the (1M) customers dataset with search, sort, and incremental loading.
// Key features:
//  - Virtualized rendering using top/bottom spacers to handle very large datasets without DOM bloat.
//  - Integrates with search worker results and supports showing filteredRecords when a search is active.
//  - Supports sorting via service.sortData and returns sorted slices via getSortedRange.
//  - Implements incremental "load more" and buffered rendering to keep scrolling smooth.
// Assumptions:
//  - Row height must match CSS (ROW_HEIGHT) for correct virtualization calculations.
//  - Relies on dataService APIs: getTotalCount, getRange, getSortedRange, addSearchListener, removeSearchListener, sortData, and search-related getters.

import React, { useEffect, useRef, useState } from 'react';
import CustomerRow from './CustomerRow';
import TableHeader from './TableHeader';
import {
  getTotalCount,
  getRange,
  getSortedRange,
  getCurrentMatchingRecords,
  getCurrentSearchQuery,
  getCurrentSort,
  addSearchListener,
  removeSearchListener,
  sortData,
} from '../services/dataService';

const ROW_HEIGHT = 64;
const ROWS_PER_PAGE = 30;
const BUFFER_ROWS = 10;

export default function CustomersTable() {
  const containerRef = useRef(null);
  const [total, setTotal] = useState(0);
  const [visibleRows, setVisibleRows] = useState([]);
  const [range, setRange] = useState({ start: 0, end: ROWS_PER_PAGE });
  const [filteredRecords, setFilteredRecords] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchProgress, setSearchProgress] = useState(0);
  const [currentSort, setCurrentSort] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const tickingRef = useRef(false);

  useEffect(() => {
    const handleSearchResult = (data) => {
      if (data.type === 'search-complete') {
        setFilteredRecords(data.matchingRecords);
        setSearchProgress(100);
        setRange({
          start: 0,
          end: Math.min(ROWS_PER_PAGE, data.matchingRecords.length),
        });
      } else if (data.type === 'search-progress') {
        setSearchProgress(data.progress);
      } else if (data.type === 'search-error') {
        console.error('Search error:', data.error);
        setSearchProgress(0);
      }
    };

    addSearchListener(handleSearchResult);
    return () => removeSearchListener(handleSearchResult);
  }, []);

  useEffect(() => {
    let mounted = true;
    getTotalCount().then((c) => {
      if (!mounted) return;
      setTotal(c);
      setRange({ start: 0, end: ROWS_PER_PAGE });
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const currentQuery = getCurrentSearchQuery();
    setSearchQuery(currentQuery);

    if (!currentQuery) {
      setFilteredRecords(null);
      setSearchProgress(0);
    }
  }, [filteredRecords]);

  useEffect(() => {
    const sort = getCurrentSort();
    setCurrentSort(sort);
  }, []);

  const handleSort = (field, direction) => {
    setIsLoading(true);
    sortData(field, direction);
    setCurrentSort({ field, direction });
    setRange({ start: 0, end: ROWS_PER_PAGE });
    setIsLoading(false);
  };

  const loadMoreData = () => {
    if (isLoading) return;

    setIsLoading(true);
    const currentEnd = range.end;
    const newEnd = Math.min(
      filteredRecords ? filteredRecords.length : total,
      currentEnd + ROWS_PER_PAGE
    );

    setRange((prev) => ({
      start: prev.start,
      end: newEnd,
    }));

    setIsLoading(false);
  };

  useEffect(() => {
    let cancelled = false;
    const s = Math.max(0, range.start);
    const cnt = Math.max(0, range.end - range.start);

    if (cnt === 0) {
      setVisibleRows([]);
      return;
    }

    if (filteredRecords && filteredRecords.length > 0) {
      const recordsToShow = filteredRecords.slice(s, s + cnt);
      if (!cancelled) {
        setVisibleRows(recordsToShow);
      }
    } else {
      const fetchFunction = currentSort ? getSortedRange : getRange;
      fetchFunction(s, cnt).then((rows) => {
        if (cancelled) return;
        setVisibleRows(rows);
      });
    }

    return () => {
      cancelled = true;
    };
  }, [range, filteredRecords, currentSort]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    function onScroll() {
      if (tickingRef.current) return;
      tickingRef.current = true;
      requestAnimationFrame(() => {
        const scrollTop = container.scrollTop;
        const containerHeight = container.clientHeight;
        const scrollHeight = container.scrollHeight;

        const isNearBottom = scrollTop + containerHeight >= scrollHeight - 100;
        if (isNearBottom && !isLoading) {
          loadMoreData();
        }

        const firstVisible = Math.floor(scrollTop / ROW_HEIGHT);
        const visibleCount = Math.ceil(containerHeight / ROW_HEIGHT);
        const totalCount = filteredRecords ? filteredRecords.length : total;

        const start = Math.max(0, firstVisible - BUFFER_ROWS);
        const end = Math.min(
          totalCount,
          firstVisible + visibleCount + BUFFER_ROWS
        );

        setRange((prev) => {
          if (start !== prev.start || end !== prev.end) {
            return { start, end };
          }
          return prev;
        });

        tickingRef.current = false;
      });
    }

    container.addEventListener('scroll', onScroll, { passive: true });
    return () => container.removeEventListener('scroll', onScroll);
  }, [total, filteredRecords, isLoading]);

  const totalCount = filteredRecords ? filteredRecords.length : total;
  const topSpacerHeight = range.start * ROW_HEIGHT;
  const bottomSpacerHeight = Math.max(0, (totalCount - range.end) * ROW_HEIGHT);

  return (
    <div className="table-container">
      <div
        style={{
          width: '100%',
          overflow: 'hidden',
        }}
      >
        {searchQuery && searchProgress < 100 && (
          <div
            style={{
              padding: '8px 16px',
              background: '#f0f0f0',
              borderBottom: '1px solid #ddd',
              fontSize: '14px',
            }}
          >
            Searching... {searchProgress}%
          </div>
        )}

        {isLoading && (
          <div
            style={{
              padding: '8px 16px',
              background: '#f8f9fa',
              borderBottom: '1px solid #ddd',
              fontSize: '14px',
              textAlign: 'center',
            }}
          >
            Loading more data...
          </div>
        )}
      </div>

      <div
        ref={containerRef}
        className="table-scroll-container"
        style={{
          height: '740px',
          overflowY: 'auto',
          overflowX: 'auto',
          borderTop: '1px solid #eee',
          position: 'relative',
        }}
      >
        <table
          className="customers-table"
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            tableLayout: 'fixed',
          }}
        >
          <TableHeader onSort={handleSort} currentSort={currentSort} />

          <tbody>
            <tr style={{ height: topSpacerHeight }}>
              <td colSpan={6} style={{ padding: 0, border: 'none' }} />
            </tr>

            {visibleRows.map((r) => (
              <CustomerRow
                key={r.id}
                id={r.id}
                name={r.name}
                phone={r.phone}
                email={r.email}
                score={r.score}
                lastMessageAt={r.lastMessageAt}
                addedBy={r.addedBy}
              />
            ))}

            <tr style={{ height: bottomSpacerHeight }}>
              <td colSpan={6} style={{ padding: 0, border: 'none' }} />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
