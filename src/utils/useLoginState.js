import { useLocation } from 'react-router-dom';

const LOGIN_PAGES = ['/login', '/signup', '/forgot-password', '/reset-password', '/verify-email'];

// Pass this as the state of links to the login pages, so that logging in returns to the current page.
// Between the login pages themselves, the first page is kept.
export const useLoginState = () => {
  const { pathname, search, hash, state } = useLocation();
  return { from: LOGIN_PAGES.includes(pathname) ? state?.from : `${pathname}${search}${hash}` };
};
