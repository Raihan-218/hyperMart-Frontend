import { useEffect, useState } from 'react';
import { readList, saveList } from './savedLists.js';

// Loads again whenever key changes, and keeps the previous data on screen meanwhile.
// With saveAs, the last answer under that name is shown at once and then quietly brought up to date.
export const useLoad = (load, key, saveAs) => {
  const [state, setState] = useState(() => {
    const data = saveAs ? readList(saveAs) : null;
    return { data, loading: !data, error: '' };
  });

  useEffect(() => {
    let active = true;
    const saved = saveAs ? readList(saveAs) : null;
    setState((current) => ({ data: saved || current.data, loading: !saved, error: '' }));
    load()
      .then(({ data }) => {
        if (saveAs) saveList(saveAs, data);
        if (active) setState({ data, loading: false, error: '' });
      })
      .catch((error) => { if (active && !saved) setState((current) => ({ ...current, loading: false, error: error?.message || 'Could not load this page.' })); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key describes everything load depends on
  }, [key]);

  const setData = (update) => setState((current) => ({ ...current, data: update(current.data) }));
  return { ...state, setData };
};
