// File: components/FiltersDropdown.jsx
// Purpose: Small UI component that shows a dropdown of dummy filters and allows applying/canceling them.
// Key features:
//  - Toggleable dropdown with click-outside to close.
//  - Renders several placeholder filter groups and options (Score Range, Added By, Last Message, Status).
//  - Emits console messages when filters are applied (placeholder behavior for integration with real filtering).
// Assumptions:
//  - Styling provided via project CSS; interactions are intentionally simple (no real filtering logic implemented).

import React, { useState, useRef, useEffect } from 'react';

export default function FiltersDropdown() {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const dummyFilters = [
    { label: 'Score Range', options: ['0-25', '26-50', '51-75', '76-100'] },
    {
      label: 'Added By',
      options: ['Kartikey Mishra', 'Neha Rao', 'Aditi Singh', 'Rahul Verma'],
    },
    {
      label: 'Last Message',
      options: ['Today', 'This Week', 'This Month', 'Older'],
    },
    { label: 'Status', options: ['Active', 'Inactive', 'Pending'] },
  ];

  return (
    <div className="filters" ref={dropdownRef}>
      <button
        className="filter-btn"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="dialog"
        type="button"
      >
        <img
          src={'/images/Test_Filter.svg'}
          alt="Filter icon"
          className="filter-icon"
        />
        <span className="label">Add Filters</span>
        <span className="arrow">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="dropdown-panel" role="dialog" aria-modal="false">
          <div className="dropdown-inner">
            {dummyFilters.map((filter, index) => (
              <div key={index} className="filter-group">
                <div className="filter-label">{filter.label}</div>
                <div className="filter-options">
                  {filter.options.map((option, optIndex) => (
                    <button
                      key={optIndex}
                      className="filter-option-btn"
                      onClick={() => {
                        console.log(
                          `Filter applied: ${filter.label} = ${option}`
                        );
                      }}
                      type="button"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div className="dropdown-actions">
              <button
                className="btn-cancel"
                onClick={() => setOpen(false)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="btn-apply"
                onClick={() => {
                  console.log('Apply filters clicked (dummy)');
                  setOpen(false);
                }}
                type="button"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
