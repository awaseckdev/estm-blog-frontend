import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { continueAfterExpiredSession } from "@/features/member-auth/actions";
import { getCurrentMember } from "@/features/member-auth/member-session";
import styles from "./account.module.css";

export default async function AccountPage() {
  return (
    <Suspense fallback={<AccountLoading />}>
      <AccountContent />
    </Suspense>
  );
}

async function AccountContent() {
  const currentMember = await getCurrentMember();

  if (currentMember.status === "unauthenticated") {
    if (!currentMember.expired) redirect("/login?next=%2Faccount");
    return (
      <main className={styles.page} id="contenu" tabIndex={-1}>
        <h1>Session expirée</h1>
        <p role="alert">Connectez-vous à nouveau pour accéder à votre compte.</p>
        <form action={continueAfterExpiredSession}>
          <button type="submit">Se reconnecter</button>
        </form>
      </main>
    );
  }

  if (currentMember.status !== "authenticated") {
    const message = currentMember.status === "forbidden"
      ? "Votre session n’est pas autorisée à consulter ce compte."
      : currentMember.status === "rate-limited"
        ? "Trop de demandes ont été effectuées. Attendez avant de réessayer."
        : "Le service de compte est temporairement indisponible. Réessayez dans quelques instants.";

    return (
      <main className={styles.page} id="contenu" tabIndex={-1}>
        <h1>Compte temporairement indisponible</h1>
        <p role="alert">{message}</p>
        <p><Link href="/login?next=%2Faccount">Retour à la connexion</Link></p>
      </main>
    );
  }

  return (
    <main className={styles.page} id="contenu" tabIndex={-1}>
      <section aria-labelledby="account-heading" className={styles.panel}>
        <h1 id="account-heading">Mon compte</h1>
        <p>Connecté·e en tant que <strong>{currentMember.profile.displayName}</strong>.</p>
      </section>
    </main>
  );
}

function AccountLoading() {
  return (
    <main className={styles.page} id="contenu" tabIndex={-1}>
      <h1>Mon compte</h1>
      <p role="status">Vérification de la session…</p>
    </main>
  );
}
