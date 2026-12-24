import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { resetApi } from './helpers.jsx';

configure({ asyncUtilTimeout: 5000 }); // Pages load when first opened, which can take over a second on a busy computer.

beforeEach(() => {
  resetApi();
  sessionStorage.clear();
  window.scrollTo = () => {};
  URL.createObjectURL = () => 'blob:preview';
  URL.revokeObjectURL = () => {};
  // jsdom has the dialog element, but not the methods that open and close it.
  HTMLDialogElement.prototype.showModal = function showModal() { this.open = true; };
  HTMLDialogElement.prototype.close = function close() { this.open = false; };
  vi.spyOn(console, 'error').mockImplementation(() => {}); // Failed requests are logged on purpose.
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete window.Razorpay;
});
