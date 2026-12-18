export interface Credentials {
  email: string;
  password: string;
}

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 500));

/*
 * UI only for now: these do not call the backend yet. When the API is wired in, this is the
 * only file to change: POST /api/v1/auth/login and /auth/register (JSON { email, password }).
 * Both answer with { access_token, expires_in } and set the refresh cookie. Login failures
 * are 401 ("Invalid email or password"); registering a taken email is 409.
 */
export const login: (credentials: Credentials) => Promise<void> = async () => wait();
export const register: (credentials: Credentials) => Promise<void> = async () => wait();
