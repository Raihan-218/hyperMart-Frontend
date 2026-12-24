import React from 'react';
import styles from '../pages/LoginPage/AuthForm.module.css';

const AuthLayout = ({ title, subtitle, children }) => (
  <div className={styles.authContainer}>
    <div className={styles.visualSide}>
      <div className={styles.visualContent}>
        <p className={styles.brandTitle}>Hypermart</p>
        <p className={styles.brandTagline}>Your Wardrobe, Reimagined.</p>
      </div>
    </div>
    <div className={styles.formSide}>
      <div className={styles.authFormWrapper}>
        <h1 className={styles.formTitle}>{title}</h1>
        <p className={styles.formSubtitle}>{subtitle}</p>
        {children}
      </div>
    </div>
  </div>
);

export default AuthLayout;
