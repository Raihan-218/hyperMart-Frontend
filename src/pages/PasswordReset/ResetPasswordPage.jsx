import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthLayout from '../../components/AuthLayout.jsx';
import { resetPassword } from '../../services/authService';
import { getNewPasswordProblem } from '../../utils/password';
import styles from '../LoginPage/AuthForm.module.css';

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const problem = getNewPasswordProblem(password, confirmation);
    setError(problem);
    if (problem) return;

    setIsSaving(true);
    try {
      const { data } = await resetPassword(token, password);
      navigate('/login', { replace: true, state: { successMessage: data.message } });
    } catch (resetError) {
      setError(resetError?.message || 'Could not change your password.');
      setIsSaving(false);
    }
  };

  return (
    <AuthLayout title="Choose a new password" subtitle="Use at least 8 characters. You will be signed out on all devices.">
      {token ? (
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.inputGroup}>
            <label htmlFor="password">New password</label>
            <input type="password" id="password" autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          </div>
          <div className={styles.inputGroup}>
            <label htmlFor="confirmation">Repeat new password</label>
            <input type="password" id="confirmation" autoComplete="new-password" required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
          </div>
          {error && <p className={styles.errorMessage} role="alert">{error}</p>}
          <button type="submit" className={styles.submitButton} disabled={isSaving}>{isSaving ? 'Saving...' : 'Change password'}</button>
        </form>
      ) : <p className={styles.errorMessage} role="alert">This reset link is incomplete. Open the link from your email again, or request a new one.</p>}
      <p className={styles.redirectText}><Link to="/forgot-password" className={styles.redirectLink}>Request a new link</Link></p>
    </AuthLayout>
  );
};

export default ResetPasswordPage;
