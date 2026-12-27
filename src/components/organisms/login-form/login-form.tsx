"use client";

import { useActionState } from "react";
import { loginAction } from "@/features/member-auth/actions";
import { initialLoginActionState } from "@/features/member-auth/auth-action-state";
import styles from "./login-form.module.css";

type LoginFormProps = {
  nextPath: string;
};

export function LoginForm({ nextPath }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(loginAction, initialLoginActionState);

  return (
    <form action={formAction} className={styles.form}>
      <input type="hidden" name="next" value={nextPath} />
      {state.status === "error" && (
        <p className={styles.error} role="alert">{state.message}</p>
      )}
      <div className={styles.field}>
        <label htmlFor="member-email">Adresse e-mail</label>
        <input
          autoComplete="email"
          id="member-email"
          name="email"
          required
          type="email"
        />
      </div>
      <div className={styles.field}>
        <label htmlFor="member-password">Mot de passe</label>
        <input
          autoComplete="current-password"
          id="member-password"
          name="password"
          required
          type="password"
        />
      </div>
      <button className={styles.submit} disabled={pending} type="submit">
        {pending ? "Connexion en cours…" : "Se connecter"}
      </button>
    </form>
  );
}
