import { usePageMeta } from '../utils/usePageMeta.js';

// For pages that search engines should skip, such as the cart and account pages.
export default function PageTitle({ title, children }) {
  usePageMeta({ title, noindex: true });
  return children;
}
