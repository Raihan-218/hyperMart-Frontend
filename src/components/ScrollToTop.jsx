import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// New pages open at the top. The back button is left to the browser, which returns to the old position.
export default function ScrollToTop() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  return null;
}
