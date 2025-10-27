// File: components/CustomerRow.jsx
// Purpose: Renders a single customer's data row inside the table, showing basic info and metadata.
// Key features:
//  - Displays customer details: avatar, name, phone, email, score, last message date, and addedBy.
//  - Uses a helper to format dates and generate fallback avatar initials.
//  - Designed to be lightweight for efficient rendering with large datasets (supports infinite scroll).
// Assumptions:
//  - Props correspond to a single record: { id, name, phone, email, score, lastMessageAt, addedBy, avatar }.

import React from 'react';

export default function CustomerRow({
  id,
  name,
  phone,
  email,
  score,
  lastMessageAt,
  addedBy,
  avatar,
}) {
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getAvatar = () => {
    if (avatar) return avatar;
    const nameParts = name.split(' ');
    return nameParts
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  };

  return (
    <tr className="customer-row">
      <td>
        <input type="checkbox" />
      </td>
      <td>
        <div className="customer-info">
          <div className="avatar">
            <img src={`/images/Test_User.svg`} alt={name} />
          </div>
          <div>
            <div className="customer-name">{name}</div>
            <div className="customer-phone">{phone}</div>
          </div>
        </div>
      </td>
      <td className="score-cell">{score}</td>
      <td className="email-cell">{email}</td>
      <td className="date-cell">{formatDate(lastMessageAt)}</td>
      <td className="added-by-cell">{addedBy}</td>
    </tr>
  );
}
