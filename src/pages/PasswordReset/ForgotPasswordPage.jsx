import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../../components/AuthLayout.jsx';
import { requestPasswordReset } from '../../services/authService';
import { useLoginState } from '../../utils/useLoginState.js';
import styles from '../LoginPage/AuthForm.module.css';

const ForgotPasswordPage = () => {
  const loginState = useLoginState();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsSending(true);
    try {
      const { data } = await requestPasswordReset(email);
      setMessage(data.message);
    } catch (requestError) {
      setError(requestError?.message || 'Could not send the reset link.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <AuthLayout title="Forgot your password?" subtitle="Enter your email and we will send you a link to choose a new one.">
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.inputGroup}>
          <label htmlFor="email">Email</label>
          <input type="email" id="email" autoComplete="email" placeholder="yourname@example.com" required value={email} onChange={(event) => setEmail(event.target.value)} />
        </div>
        {error && <p className={styles.errorMessage} role="alert">{error}</p>}
        {message && <p className={styles.successMessage} role="status">{message} Check your spam folder too. The link works for 1 hour.</p>}
        <button type="submit" className={styles.submitButton} disabled={isSending}>{isSending ? 'Sending...' : 'Send reset link'}</button>
      </form>
      <p className={styles.redirectText}><Link to="/login" state={loginState} className={styles.redirectLink}>Back to login</Link></p>
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
