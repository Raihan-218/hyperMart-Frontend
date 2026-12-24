import React, { useEffect, useState } from 'react';

const TYPING_PAUSE = 350;

// Reports the text once typing pauses, instead of after every key.
export default function TextFilter({ value, onCommit, ...inputProps }) {
  const [draft, setDraft] = useState(value);

  useEffect(() => { setDraft(value); }, [value]);

  useEffect(() => {
    if (draft === value) return undefined;
    const timer = setTimeout(() => onCommit(draft), TYPING_PAUSE);
    return () => clearTimeout(timer);
  }, [draft, value, onCommit]);

  return <input {...inputProps} value={draft} onChange={(event) => setDraft(event.target.value)} />;
}
