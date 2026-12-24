import React, { useState } from 'react';
import Pagination from '../../components/Pagination.jsx';
import TextFilter from '../../components/TextFilter.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getUsers, updateUserRole } from '../../services/adminService.js';
import { useLoad } from '../../utils/useLoad.js';
import { useUrlFilters } from '../../utils/useUrlFilters.js';
import styles from './AdminDashboard.module.css';

const ROLES = { user: 'Customer', employee: 'Delivery staff', admin: 'Admin' };

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const { get, page, setFilters, setPage, key } = useUrlFilters();
  const { data, loading, error, setData } = useLoad(() => getUsers({
    page,
    search: get('q').trim() || undefined,
    role: get('role') || undefined,
  }), key);
  const [saving, setSaving] = useState('');
  const [result, setResult] = useState({ message: '', error: '' });

  const changeRole = async (person, role) => {
    if (role === 'admin' && !window.confirm(`Make ${person.fullName} an admin? They will be able to manage orders, products and people.`)) return;
    setSaving(person._id);
    setResult({ message: '', error: '' });
    try {
      const { data: { user } } = await updateUserRole(person._id, role);
      setData((current) => ({ ...current, users: current.users.map((item) => (item._id === user._id ? user : item)) }));
      setResult({ message: `${user.fullName} is now: ${ROLES[user.role]}.`, error: '' });
    } catch (saveError) {
      setResult({ message: '', error: saveError?.message || 'Unable to change this role.' });
    } finally {
      setSaving('');
    }
  };

  return (
    <div className={`${styles.dashboardContainer} container`}>
      <h1 className={styles.pageTitle}>People</h1>
      <p className={styles.note}>Orders can be assigned to anyone with the “Delivery staff” role.</p>
      <div className={styles.filters}>
        <TextFilter type="search" value={get('q')} onCommit={(q) => setFilters({ q }, { replace: true })} placeholder="Name, email or phone" aria-label="Search people" />
        <select value={get('role')} onChange={(event) => setFilters({ role: event.target.value })} aria-label="Show roles">
          <option value="">Everyone</option>
          {Object.entries(ROLES).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
        </select>
      </div>

      {result.message && <p className={styles.successText} role="status">{result.message}</p>}
      {(error || result.error) && <p className={styles.errorText} role="alert">{error || result.error}</p>}
      {!data && loading && <p role="status">Loading people…</p>}
      {data && !error && (
        <div className={loading ? styles.refreshing : undefined} aria-busy={loading}>
          {data.users.length ? (
            <div className={styles.tableWrap}>
              <table className={styles.ordersTable}>
                <thead><tr><th>Name</th><th>Phone</th><th>Joined</th><th>Role</th></tr></thead>
                <tbody>
                  {data.users.map((person) => (
                    <tr key={person._id}>
                      <td>{person.fullName}<small>{person.email}</small></td>
                      <td>{person.phoneNumber || '—'}</td>
                      <td>{person.createdAt ? new Date(person.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
                      <td>
                        {person._id === me?._id ? 'Admin (you)' : (
                          <select value={person.role} disabled={saving === person._id} onChange={(event) => changeRole(person, event.target.value)} aria-label={`Role of ${person.fullName}`}>
                            {Object.entries(ROLES).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
                          </select>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className={styles.emptyOrders}>Nobody matches.</p>}
          <Pagination page={page} pages={data.pagination.pages} onChange={setPage} label="People pages" />
        </div>
      )}
    </div>
  );
}
