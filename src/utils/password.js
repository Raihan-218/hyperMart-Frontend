export const MIN_PASSWORD_LENGTH = 8;

// Returns a message to show, or an empty string when the passwords can be submitted.
export const getNewPasswordProblem = (password, confirmation) => {
  if (password.length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (password !== confirmation) return 'The two passwords do not match.';
  return '';
};
