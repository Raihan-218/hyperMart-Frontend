import React from 'react';
import styles from './Pagination.module.css';

export default function Pagination({ page, pages, onChange, label }) {
  if (!(pages > 1)) return null;
  return (
    <nav className={styles.pagination} aria-label={label}>
      <button type="button" onClick={() => onChange(page - 1)} disabled={page <= 1}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button type="button" onClick={() => onChange(page + 1)} disabled={page >= pages}>Next</button>
    </nav>
  );
}
