import React from 'react';
import { Link } from 'react-router-dom';
import Pagination from '../../components/Pagination.jsx';
import TextFilter from '../../components/TextFilter.jsx';
import { getAdminOrders } from '../../services/adminService.js';
import { formatPrice, getOrderNumber, getPaymentStatusLabel } from '../../utils/orders.js';
import { useLoad } from '../../utils/useLoad.js';
import { useUrlFilters } from '../../utils/useUrlFilters.js';
import styles from './AdminDashboard.module.css';

const STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];

export default function AdminOrdersPage() {
  const { get, page, setFilters, setPage, key } = useUrlFilters();
  const { data, loading, error } = useLoad(() => getAdminOrders({
    page,
    search: get('q').trim() || undefined,
    status: get('status') || undefined,
    refund: get('refund') || undefined,
  }), key);
  const show = get('refund') === 'due' ? 'refund' : get('status');

  return (
    <div className={`${styles.dashboardContainer} container`}>
      <h1 className={styles.pageTitle}>Orders</h1>
      <div className={styles.filters}>
        <TextFilter type="search" value={get('q')} onCommit={(q) => setFilters({ q }, { replace: true })} placeholder="Order number, name, email or phone" aria-label="Search orders" />
        <select
          value={show}
          onChange={({ target: { value } }) => setFilters(value === 'refund' ? { status: '', refund: 'due' } : { status: value, refund: '' })}
          aria-label="Show orders"
        >
          <option value="">All orders</option>
          {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
          <option value="refund">Refund not finished</option>
        </select>
      </div>

      {error && <p className={styles.errorText} role="alert">{error}</p>}
      {!data && loading && <p role="status">Loading orders…</p>}
      {data && !error && (
        <div className={loading ? styles.refreshing : undefined} aria-busy={loading}>
          <p className={styles.note} role="status">{data.pagination.total} {data.pagination.total === 1 ? 'order' : 'orders'}</p>
          {data.orders.length ? (
            <div className={styles.tableWrap}>
              <table className={styles.ordersTable}>
                <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>
                  {data.orders.map((order) => (
                    <tr key={order._id}>
                      <td>#{getOrderNumber(order)}</td>
                      <td>{order.user?.fullName || 'Deleted account'}<small>{order.user?.email || order.contactPhone}</small></td>
                      <td>{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                      <td>{formatPrice(order.totalAmount)}<small>{getPaymentStatusLabel(order)}</small></td>
                      <td><span className={`${styles.status} ${styles[order.status.toLowerCase().replaceAll(' ', '')] || ''}`}>{order.status}</span></td>
                      <td><Link to={`/admin/orders/${order._id}`} className={styles.actionButton}>View details</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className={styles.emptyOrders}>{key ? 'No orders match.' : 'No customer orders yet.'}</p>}
          <Pagination page={page} pages={data.pagination.pages} onChange={setPage} label="Order pages" />
        </div>
      )}
    </div>
  );
}
