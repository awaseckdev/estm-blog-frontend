import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/organisms/login-form/login-form";
import { safeLocalRedirect } from "@/features/member-auth/safe-redirect";
import styles from "./login.module.css";

type LoginPageProps = {
  searchParams: Promise<{
    next?: string | string[];
    reason?: string | string[];
    notice?: string | string[];
  }>;
};

const NOTICE_MESSAGES: Record<string, string> = {
  expired: "Votre session a expiré. Connectez-vous à nouveau pour continuer.",
  forbidden: "Le service a refusé la déconnexion. La session locale a été supprimée.",
  "rate-limited": "La session locale a été supprimée, mais le service demande d’attendre avant une nouvelle déconnexion.",
  unavailable: "La session locale a été supprimée, mais le service n’a pas confirmé sa révocation.",
};

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense fallback={<LoginLoading />}>
      <LoginPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginPageContent({ searchParams }: LoginPageProps) {
  const query = await searchParams;
  const nextPath = safeLocalRedirect(typeof query.next === "string" ? query.next : undefined)
    ?? "/account";
  const noticeKey = typeof query.reason === "string"
    ? query.reason
    : typeof query.notice === "string"
      ? query.notice
      : undefined;
  const notice = noticeKey ? NOTICE_MESSAGES[noticeKey] : undefined;

  return (
    <main className={styles.page} id="contenu" tabIndex={-1}>
      <section aria-labelledby="login-heading" className={styles.panel}>
        <h1 id="login-heading">Connexion membre</h1>
        <p>Connectez-vous avec l’adresse e-mail et le mot de passe de votre compte ESTM.</p>
        {notice && <p className={styles.notice} role="status">{notice}</p>}
        <LoginForm nextPath={nextPath} />
        <p className={styles.back}><Link href="/">Retour aux sujets</Link></p>
      </section>
    </main>
  );
}

function LoginLoading() {
  return (
    <main className={styles.page} id="contenu" tabIndex={-1}>
      <section aria-labelledby="login-heading" className={styles.panel}>
        <h1 id="login-heading">Connexion membre</h1>
        <p role="status">Préparation du formulaire…</p>
      </section>
    </main>
  );
}
