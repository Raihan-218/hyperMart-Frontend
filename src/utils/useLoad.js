import { useEffect, useState } from 'react';

// Loads again whenever key changes, and keeps the previous data on screen meanwhile.
export const useLoad = (load, key) => {
  const [state, setState] = useState({ data: null, loading: true, error: '' });

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: '' }));
    load()
      .then(({ data }) => { if (active) setState({ data, loading: false, error: '' }); })
      .catch((error) => { if (active) setState((current) => ({ ...current, loading: false, error: error?.message || 'Could not load this page.' })); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key describes everything load depends on
  }, [key]);

  const setData = (update) => setState((current) => ({ ...current, data: update(current.data) }));
  return { ...state, setData };
};
