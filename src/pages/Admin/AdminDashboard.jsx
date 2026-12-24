import React from 'react';
import { Link } from 'react-router-dom';
import { getShopStats } from '../../services/adminService.js';
import { formatPrice } from '../../utils/orders.js';
import { useLoad } from '../../utils/useLoad.js';
import { useUrlFilters } from '../../utils/useUrlFilters.js';
import SalesChart from './SalesChart.jsx';
import styles from './AdminDashboard.module.css';

const PERIODS = ['7', '30', '90'];

const Change = ({ now, before, days }) => {
  if (!before) return <span className={styles.note}>Nothing to compare in the previous {days} days</span>;
  const percent = Math.round(((now - before) / before) * 100);
  const direction = percent > 0 ? styles.up : percent < 0 ? styles.down : '';
  return (
    <span className={styles.note}>
      <strong className={direction}>{percent > 0 ? '▲ ' : percent < 0 ? '▼ ' : ''}{Math.abs(percent)}%</strong> vs previous {days} days
    </span>
  );
};

const Tile = ({ label, value, children }) => (
  <div className={styles.tile}><span className={styles.tileLabel}>{label}</span><span className={styles.tileValue}>{value}</span>{children}</div>
);

const AdminDashboard = () => {
  const { get, setFilters } = useUrlFilters();
  const days = PERIODS.includes(get('days')) ? get('days') : '30';
  const { data: stats, loading, error } = useLoad(() => getShopStats(days), days);

  return (
    <div className={`${styles.dashboardContainer} container`}>
      <div className={styles.headerRow}>
        <h1 className={styles.pageTitle}>Overview</h1>
        <Link to="/admin/add-product" className={styles.addButton}>+ Add product</Link>
      </div>

      {error && <p className={styles.errorText} role="alert">{error}</p>}
      {!stats && loading && <p role="status">Loading your shop’s numbers…</p>}

      {stats && !error && (
        <div className={loading ? styles.refreshing : undefined} aria-busy={loading}>
          <div className={styles.tiles}>
            <Tile label="Orders to confirm" value={stats.toConfirm}><Link to="/admin/orders?status=Pending">View orders</Link></Tile>
            <Tile label="Refunds to finish" value={stats.refundsDue}><Link to="/admin/orders?refund=due">View refunds</Link></Tile>
            <Tile label={`Sizes with ${stats.lowStock.limit} or fewer left`} value={stats.lowStock.total}><a href="#low-stock">View stock</a></Tile>
            <Tile label="Customers" value={stats.customers.toLocaleString('en-IN')}><Link to="/admin/users?role=user">View people</Link></Tile>
          </div>

          <div className={styles.periods} role="group" aria-label="Period">
            {PERIODS.map((period) => (
              <button key={period} type="button" aria-pressed={period === days} onClick={() => setFilters({ days: period })}>Last {period} days</button>
            ))}
          </div>

          <div className={styles.tiles}>
            <Tile label="Sales" value={formatPrice(stats.sales)}><Change now={stats.sales} before={stats.previous.sales} days={days} /></Tile>
            <Tile label="Orders" value={stats.orders.toLocaleString('en-IN')}><Change now={stats.orders} before={stats.previous.orders} days={days} /></Tile>
            <Tile label="Average order" value={formatPrice(stats.averageOrder)}><Change now={stats.averageOrder} before={stats.previous.averageOrder} days={days} /></Tile>
          </div>
          <p className={styles.note}>Sales include cash orders that are not paid yet, and leave out cancelled orders.</p>

          <section className={styles.panel}><SalesChart daily={stats.daily} /></section>

          <div className={styles.columns}>
            <section className={styles.panel}>
              <h2>Best sellers, last {days} days</h2>
              {stats.topProducts.length ? (
                <ol className={styles.list}>
                  {stats.topProducts.map((product) => (
                    <li key={product._id}><Link to={`/product/${product._id}`}>{product.name}</Link><span>{product.quantity} sold, {formatPrice(product.sales)}</span></li>
                  ))}
                </ol>
              ) : <p className={styles.note}>No sales in this period.</p>}
            </section>
            <section className={styles.panel} id="low-stock">
              <h2>Running low</h2>
              {stats.lowStock.items.length ? (
                <ul className={styles.list}>
                  {stats.lowStock.items.map((item) => (
                    <li key={`${item._id}-${item.color}-${item.size}`}>
                      <Link to={`/admin/products/${item._id}/edit`}>{item.name}, {item.color} / {item.size}</Link>
                      <span>{item.stock === 0 ? 'Sold out' : `${item.stock} left`}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className={styles.note}>Everything with stock records is well stocked.</p>}
              {stats.lowStock.total > stats.lowStock.items.length && <p className={styles.note}>and {stats.lowStock.total - stats.lowStock.items.length} more</p>}
            </section>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
