"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  signupConfirmAction,
  signupRequestAction,
} from "@/features/member-auth/actions";
import {
  initialSignupConfirmActionState,
  initialSignupRequestActionState,
} from "@/features/member-auth/auth-action-state";
import styles from "./signup-flow.module.css";

export function SignupFlow() {
  const [requestState, requestAction, requestPending] = useActionState(
    signupRequestAction,
    initialSignupRequestActionState,
  );

  if (requestState.status === "code-requested") {
    return (
      <SignupConfirmation
        email={requestState.email}
      />
    );
  }

  return (
    <form action={requestAction} className={styles.form}>
      {requestState.status === "error" && (
        <p className={styles.error} role="alert">{requestState.message}</p>
      )}
      <div className={styles.field}>
        <label htmlFor="signup-email">Adresse e-mail</label>
        <input autoComplete="email" id="signup-email" name="email" required type="email" />
      </div>
      <p className={styles.help}>Si l’adresse est disponible, un code valable dix minutes vous sera envoyé.</p>
      <button className={styles.submit} disabled={requestPending} type="submit">
        {requestPending ? "Envoi en cours…" : "Demander un code"}
      </button>
      <p className={styles.back}><Link href="/login">Déjà membre ? Se connecter</Link></p>
    </form>
  );
}

function SignupConfirmation({ email }: { email: string }) {
  const [confirmState, confirmAction, confirmPending] = useActionState(
    signupConfirmAction,
    initialSignupConfirmActionState,
  );
  const codeInputRef = useRef<HTMLInputElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (confirmState.status === "success") {
      successHeadingRef.current?.focus();
    }
  }, [confirmState.status]);

  useEffect(() => {
    codeInputRef.current?.focus();
  }, []);

  if (confirmState.status === "success") {
    return (
      <div className={styles.success} role="status">
        <h2 ref={successHeadingRef} tabIndex={-1}>Compte créé</h2>
        <p>Votre compte membre a été confirmé.</p>
        <Link href="/login">Se connecter</Link>
      </div>
    );
  }

  return (
    <form action={confirmAction} className={styles.form}>
      <input name="email" type="hidden" value={email} />
      {confirmState.status === "error" && (
        <p className={styles.error} role="alert">{confirmState.message}</p>
      )}
      <p className={styles.help}>
        Code demandé pour <strong>{email}</strong>. Saisissez-le pour confirmer l’inscription.
      </p>
      <div className={styles.field}>
        <label htmlFor="signup-code">Code reçu</label>
        <input ref={codeInputRef} autoComplete="one-time-code" id="signup-code" name="code" required type="text" />
      </div>
      <div className={styles.field}>
        <label htmlFor="signup-name">Nom affiché</label>
        <input autoComplete="name" id="signup-name" name="display_name" required type="text" />
      </div>
      <div className={styles.field}>
        <label htmlFor="signup-password">Mot de passe</label>
        <input
          autoComplete="new-password"
          id="signup-password"
          minLength={12}
          name="password"
          required
          type="password"
        />
      </div>
      <p className={styles.help}>Au moins 12 caractères, différent de votre nom affiché et de votre adresse.</p>
      <button className={styles.submit} disabled={confirmPending} type="submit">
        {confirmPending ? "Confirmation en cours…" : "Confirmer l’inscription"}
      </button>
    </form>
  );
}
