// Keeps product lists in this browser tab, so that going back to one shows it at once.
const PREFIX = 'hypermart.list.';

export const readList = (name) => {
  try {
    return JSON.parse(sessionStorage.getItem(PREFIX + name));
  } catch {
    return null; // Storage is blocked, or the copy is damaged. The list just loads as usual.
  }
};

export const saveList = (name, data) => {
  try {
    sessionStorage.setItem(PREFIX + name, JSON.stringify(data));
  } catch {
    // Storage is full, so start again.
    Object.keys(sessionStorage).filter((key) => key.startsWith(PREFIX)).forEach((key) => sessionStorage.removeItem(key));
  }
};
