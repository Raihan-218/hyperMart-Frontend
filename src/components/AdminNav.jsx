import React from 'react';
import { NavLink } from 'react-router-dom';
import styles from './AdminNav.module.css';

const LINKS = { '/admin/dashboard': 'Overview', '/admin/orders': 'Orders', '/admin/inventory': 'Products', '/admin/users': 'People' };

export default function AdminNav() {
  return (
    <nav className={`container ${styles.nav}`} aria-label="Admin pages">
      {Object.entries(LINKS).map(([path, label]) => <NavLink key={path} to={path} className={({ isActive }) => (isActive ? styles.active : '')}>{label}</NavLink>)}
    </nav>
  );
}
