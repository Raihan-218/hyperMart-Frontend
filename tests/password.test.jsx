import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import LoginPage from '../src/pages/LoginPage/loginPage.jsx';
import ForgotPasswordPage from '../src/pages/PasswordReset/ForgotPasswordPage.jsx';
import ResetPasswordPage from '../src/pages/PasswordReset/ResetPasswordPage.jsx';
import ProfilePage from '../src/pages/Profile/ProfilePage.jsx';
import SignUpPage from '../src/pages/SignUp/SignUpPage.jsx';
import { mockApi, renderPages, sentTo, signIn } from './helpers.jsx';

const PAGES = {
  '/login': <LoginPage />,
  '/signup': <SignUpPage />,
  '/forgot-password': <ForgotPasswordPage />,
  '/reset-password': <ResetPasswordPage />,
  '/profile': <ProfilePage />,
};

test('a customer can ask for a reset link from the login page', async () => {
  const user = userEvent.setup();
  mockApi({ 'post /users/forgot-password': () => [200, { message: 'A link is on its way.' }] });
  renderPages(PAGES, '/login');
  await user.click(screen.getByText('Forgot password?'));
  await user.type(screen.getByLabelText('Email'), 'asha@example.com');
  await user.click(screen.getByText('Send reset link'));
  await screen.findByText(/A link is on its way./);
  expect(sentTo('post /users/forgot-password')).toEqual([{ email: 'asha@example.com' }]);
});

test('too many requests show the wait time from the server', async () => {
  const user = userEvent.setup();
  mockApi({ 'post /users/login': () => [429, { message: 'Too many attempts. Please try again in 12 minutes.' }] });
  renderPages(PAGES, '/login');
  await user.type(screen.getByLabelText('Email'), 'asha@example.com');
  await user.type(screen.getByLabelText('Password'), 'wrong password');
  await user.click(screen.getByRole('button', { name: 'Login' }));
  await screen.findByText('Too many attempts. Please try again in 12 minutes.');
});

test('the reset page checks the password, saves it and returns to login', async () => {
  const user = userEvent.setup();
  mockApi({ 'post /users/reset-password': () => [200, { message: 'Your password has been changed.' }] });
  renderPages(PAGES, '/reset-password?token=abc');
  const [password, confirmation] = [screen.getByLabelText('New password'), screen.getByLabelText('Repeat new password')];
  const submit = screen.getByRole('button', { name: 'Change password' });

  await user.type(password, 'short');
  await user.type(confirmation, 'short');
  await user.click(submit);
  await screen.findByText('Password must be at least 8 characters.');

  await user.type(password, ' and long');
  await user.click(submit);
  await screen.findByText('The two passwords do not match.');
  expect(sentTo('post /users/reset-password')).toEqual([]);

  await user.type(confirmation, ' and long');
  await user.click(submit);
  await screen.findByText('Your password has been changed.');
  screen.getByText('Welcome Back!');
  expect(sentTo('post /users/reset-password')).toEqual([{ token: 'abc', password: 'short and long' }]);
});

test('expired and incomplete reset links are explained', async () => {
  const user = userEvent.setup();
  mockApi({ 'post /users/reset-password': () => [400, { message: 'This reset link is invalid or has expired.' }] });
  const { unmount } = renderPages(PAGES, '/reset-password?token=old');
  await user.type(screen.getByLabelText('New password'), 'battery staple');
  await user.type(screen.getByLabelText('Repeat new password'), 'battery staple');
  await user.click(screen.getByRole('button', { name: 'Change password' }));
  await screen.findByText('This reset link is invalid or has expired.');
  unmount();

  renderPages(PAGES, '/reset-password');
  screen.getByText(/This reset link is incomplete/);
  expect(screen.queryByLabelText('New password')).toBeNull();
});

test('a signed-in customer can change their password', async () => {
  const user = userEvent.setup();
  signIn();
  mockApi({ 'post /users/change-password': () => [200, { message: 'Password changed.' }] });
  renderPages(PAGES, '/profile');
  await user.click(await screen.findByRole('button', { name: 'Change Password' }));
  await user.type(screen.getByLabelText('Current password'), 'correct horse');
  await user.type(screen.getByLabelText('New password'), 'battery staple');
  await user.type(screen.getByLabelText('Repeat new password'), 'battery staple');
  await user.click(screen.getByRole('button', { name: 'Change password' }));
  await screen.findByText('Password changed.');
  expect(sentTo('post /users/change-password')).toEqual([{ currentPassword: 'correct horse', newPassword: 'battery staple' }]);
  expect(screen.getByLabelText('Current password').value).toBe('');
});

test('sign-up refuses a short password', async () => {
  const user = userEvent.setup();
  renderPages(PAGES, '/signup');
  await user.type(screen.getByLabelText('Full Name'), 'Asha');
  await user.type(screen.getByLabelText('Email'), 'asha@example.com');
  await user.type(screen.getByLabelText('Password'), 'short');
  await user.click(screen.getByRole('button', { name: 'Create Account' }));
  await screen.findByText('Password must be at least 8 characters.');
  expect(sentTo('post /users/register')).toEqual([]);
});
