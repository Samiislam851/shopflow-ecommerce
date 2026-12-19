import axios from "axios";
import { api, clearToken, http, saveToken } from "./session";

export interface Credentials {
  email: string;
  password: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  /** "user" or "admin". For display only: the browser can't be trusted to enforce it. */
  role: string;
  createdAt: string;
}

/** A failed sign-in or sign-up. `field` says which input the message belongs to, if any. */
export class AuthError extends Error {
  constructor(
    message: string,
    public field?: "email",
  ) {
    super(message);
  }
}

async function postCredentials(path: "login" | "register", body: Credentials & { name?: string }) {
  try {
    const { data } = await http.post(`/auth/${path}`, body);
    saveToken(data.access_token);
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    if (!status) throw new AuthError("We couldn’t reach the server. Check your connection and try again.");
    if (status === 401) throw new AuthError("Invalid email or password.");
    if (status === 409) throw new AuthError("An account with this email already exists.", "email");
    throw new AuthError(
      status === 422 ? "Please check the details you entered." : "Something went wrong on our side. Please try again.",
    );
  }
}

export const login = (credentials: Credentials) => postCredentials("login", credentials);
export const register = (input: Credentials & { name: string }) => postCredentials("register", input);

/** GET /auth/me: the signed-in user, straight from the server. */
export async function fetchMe(): Promise<User> {
  const { data } = await api.get("/auth/me");
  return { id: data.id, name: data.name, email: data.email, role: data.role, createdAt: data.created_at };
}

/** POST /auth/logout, then forget the token. Signing out works locally even if the request fails. */
export async function logout() {
  await http.post("/auth/logout").catch(() => {});
  clearToken();
}
