// File: components/TableHeader.jsx
// Purpose: Renders the table header row with sortable column controls for customer data.
// Key features:
//  - Provides clickable headers that toggle ascending/descending sort order.
//  - Displays neutral, ascending, or descending sort icons based on currentSort state.
//  - Works with sortData via onSort callback passed from parent (CustomersTable).
// Assumptions:
//  - Parent component manages sorting state and re-fetches sorted data via dataService.

import React from 'react';

export default function TableHeader({ onSort, currentSort }) {
  const handleSort = (field) => {
    if (!onSort) return;

    let direction = 'asc';
    if (
      currentSort &&
      currentSort.field === field &&
      currentSort.direction === 'asc'
    ) {
      direction = 'desc';
    }

    onSort(field, direction);
  };

  const getSortIcon = (field) => {
    if (!currentSort || currentSort.field !== field) {
      return '↕️';
    }
    return currentSort.direction === 'asc' ? '⬇️' : '⬆️';
  };

  return (
    <thead className="table-header">
      <tr>
        <th>
          <input type="checkbox" />
        </th>
        <th className="sortable-header" onClick={() => handleSort('name')}>
          Customer {getSortIcon('name')}
        </th>
        <th className="sortable-header" onClick={() => handleSort('score')}>
          Score {getSortIcon('score')}
        </th>
        <th className="sortable-header" onClick={() => handleSort('email')}>
          Email {getSortIcon('email')}
        </th>
        <th
          className="sortable-header"
          onClick={() => handleSort('lastMessageAt')}
        >
          Last message sent at {getSortIcon('lastMessageAt')}
        </th>
        <th className="sortable-header" onClick={() => handleSort('addedBy')}>
          Added by {getSortIcon('addedBy')}
        </th>
      </tr>
    </thead>
  );
}
