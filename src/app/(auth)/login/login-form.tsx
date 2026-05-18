"use client";

import { useActionState } from "react";
import { signInAction } from "./actions";

type AuthState = {
  error?: string;
};

const initialState: AuthState = {};

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(signInAction, initialState);

  return (
    <form action={formAction} className="card">
      <h2>Staff Login</h2>
      <label>
        Email
        <input name="email" type="email" required />
      </label>
      <label>
        Password
        <input name="password" type="password" required />
      </label>
      <button type="submit" disabled={isPending}>
        {isPending ? "Signing in..." : "Sign in"}
      </button>
      {state?.error ? <p style={{ color: "#dc2626" }}>{state.error}</p> : null}
    </form>
  );
}
