/** Same rule as the backend's RegisterRequest (login has no length rule). */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export const NAME_MAX_LENGTH = 100;

export interface AuthFields {
  name?: string;
  email: string;
  password: string;
  confirmPassword?: string;
}

/** `form` is a message about the whole form (wrong password, server down). */
export type AuthErrors = Partial<Record<keyof AuthFields | "form", string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin({ email, password }: AuthFields): AuthErrors {
  const errors: AuthErrors = {};
  if (!email) errors.email = "Enter your email address.";
  else if (!EMAIL_PATTERN.test(email)) errors.email = "Enter a valid email address.";
  if (!password) errors.password = "Enter your password.";
  return errors;
}

export function validateRegister({ name, email, password, confirmPassword }: AuthFields): AuthErrors {
  const errors = validateLogin({ email, password });
  if (!name) errors.name = "Enter your name.";
  if (password && password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (!confirmPassword) errors.confirmPassword = "Confirm your password.";
  else if (confirmPassword !== password) errors.confirmPassword = "Passwords do not match.";
  return errors;
}
