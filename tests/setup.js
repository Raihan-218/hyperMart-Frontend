import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { resetApi } from './helpers.jsx';

beforeEach(() => {
  resetApi();
  sessionStorage.clear();
  window.scrollTo = () => {};
  URL.createObjectURL = () => 'blob:preview';
  URL.revokeObjectURL = () => {};
  vi.spyOn(console, 'error').mockImplementation(() => {}); // Failed requests are logged on purpose.
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete window.Razorpay;
});
