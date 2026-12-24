import { useSearchParams } from 'react-router-dom';

// Keeps filters in the address, so they survive a refresh, the back button and sharing.
export const useUrlFilters = () => {
  const [params, setParams] = useSearchParams();

  const setFilters = (changes, options) => {
    const next = new URLSearchParams(params);
    next.delete('page'); // A new filter starts again from the first page.
    Object.entries(changes).forEach(([name, value]) => (value ? next.set(name, value) : next.delete(name)));
    setParams(next, options);
  };

  return {
    get: (name) => params.get(name) || '',
    page: Math.max(1, Number.parseInt(params.get('page'), 10) || 1),
    setFilters,
    setPage: (page) => setFilters({ page: page > 1 ? String(page) : '' }),
    key: params.toString(),
  };
};
