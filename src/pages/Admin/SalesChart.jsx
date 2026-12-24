import React, { useState } from 'react';
import { formatPrice } from '../../utils/orders.js';
import styles from './SalesChart.module.css';

const niceCeiling = (value) => {
  if (value <= 0) return 100;
  const power = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 4, 5, 10].map((step) => step * power).find((step) => step >= value);
};

const formatAxis = (value) => {
  const [divisor, unit] = [[1e7, 'Cr'], [1e5, 'L'], [1e4, 'K']].find(([limit]) => value >= limit) || [1, ''];
  const amount = unit === 'K' ? value / 1000 : value / divisor;
  return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 1 })}${unit}`;
};

const formatDate = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const orderCount = (count) => `${count} ${count === 1 ? 'order' : 'orders'}`;

export default function SalesChart({ daily }) {
  const [active, setActive] = useState(null);
  const top = niceCeiling(Math.max(...daily.map((day) => day.sales)));
  const day = daily[active];
  const position = active === null ? 0 : ((active + 0.5) / daily.length) * 100;

  const followPointer = (event) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - left) / width) * daily.length);
    setActive(Math.min(daily.length - 1, Math.max(0, index)));
  };
  const followKeys = (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((current) => Math.min(daily.length - 1, Math.max(0, (current ?? daily.length) + step)));
  };

  return (
    <figure className={styles.chart}>
      <figcaption>Sales per day</figcaption>
      <div className={styles.frame}>
        <div className={styles.axis} aria-hidden="true">{[top, top / 2, 0].map((value) => <span key={value}>{formatAxis(value)}</span>)}</div>
        <div
          className={styles.plot}
          style={{ '--gap': daily.length > 45 ? '1px' : '2px' }}
          tabIndex={0}
          role="group"
          aria-label="Sales per day. Use the left and right arrow keys to read each day."
          onPointerMove={followPointer}
          onPointerDown={followPointer}
          onPointerLeave={() => setActive(null)}
          onKeyDown={followKeys}
          onBlur={() => setActive(null)}
        >
          {daily.map(({ date, sales }, index) => (
            <div key={date} className={styles.slot}>
              <div className={`${styles.bar} ${index === active ? styles.activeBar : ''}`} style={{ height: `${(sales / top) * 100}%` }} />
            </div>
          ))}
          {day && (
            <div className={styles.tooltip} role="status" style={{ left: `${position}%`, transform: `translateX(-${position}%)` }}>
              <strong>{formatPrice(day.sales)}</strong>
              <span>{formatDate(day.date)}, {orderCount(day.orders)}</span>
            </div>
          )}
        </div>
        <div className={styles.dates} aria-hidden="true">
          {[0, Math.floor((daily.length - 1) / 2), daily.length - 1].map((index) => <span key={index}>{formatDate(daily[index].date)}</span>)}
        </div>
      </div>
      <details className={styles.table}>
        <summary>Show as a table</summary>
        <div>
          <table>
            <thead><tr><th>Date</th><th>Orders</th><th>Sales</th></tr></thead>
            <tbody>{[...daily].reverse().map(({ date, orders, sales }) => <tr key={date}><td>{formatDate(date)}</td><td>{orders}</td><td>{formatPrice(sales)}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
