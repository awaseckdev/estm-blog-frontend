import Link from "next/link";
import styles from "./public-content-error.module.css";

type PublicContentErrorProps = {
  retryHref: string;
};

export function PublicContentError({ retryHref }: PublicContentErrorProps) {
  return (
    <main className={styles.page} id="contenu" tabIndex={-1}>
      <section aria-labelledby="public-content-error-heading" className={styles.message}>
        <h1 id="public-content-error-heading">Publications temporairement indisponibles</h1>
        <p role="alert">
          Impossible de charger les données publiques. Réessayez dans quelques instants.
        </p>
        <Link href={retryHref}>Réessayer</Link>
      </section>
    </main>
  );
}
