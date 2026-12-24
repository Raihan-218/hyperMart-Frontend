import { useState } from 'react';
import { changePassword } from '../../services/authService.js';
import { getNewPasswordProblem } from '../../utils/password.js';
import styles from './ProfilePage.module.css';

const emptyForm = { current: '', next: '', confirmation: '' };

const ChangePasswordForm = () => {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleChange = ({ target }) => setForm((current) => ({ ...current, [target.name]: target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    const problem = getNewPasswordProblem(form.next, form.confirmation);
    setError(problem);
    setMessage('');
    if (problem) return;

    setIsSaving(true);
    try {
      const { data } = await changePassword(form.current, form.next);
      setMessage(data.message);
      setForm(emptyForm);
    } catch (changeError) {
      setError(changeError?.message || 'Could not change your password.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} aria-label="Change password">
      {message && <div className={styles.successMessage} role="status">{message}</div>}
      {error && <div className={styles.errorMessage} role="alert">{error}</div>}
      <label>
        <span>Current password</span>
        <input type="password" name="current" autoComplete="current-password" required value={form.current} onChange={handleChange} />
      </label>
      <label>
        <span>New password</span>
        <input type="password" name="next" autoComplete="new-password" required value={form.next} onChange={handleChange} />
      </label>
      <label>
        <span>Repeat new password</span>
        <input type="password" name="confirmation" autoComplete="new-password" required value={form.confirmation} onChange={handleChange} />
      </label>
      <div className={styles.actions}>
        <button type="submit" className={styles.primaryButton} disabled={isSaving}>{isSaving ? 'Saving...' : 'Change password'}</button>
      </div>
    </form>
  );
};

export default ChangePasswordForm;
