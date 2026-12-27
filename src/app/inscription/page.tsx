import { SignupFlow } from "@/components/organisms/signup-flow/signup-flow";
import styles from "./inscription.module.css";

export default function InscriptionPage() {
  return (
    <main className={styles.page} id="contenu" tabIndex={-1}>
      <section aria-labelledby="signup-heading" className={styles.panel}>
        <h1 id="signup-heading">Inscription membre</h1>
        <p>Créez votre compte depuis ce site. Aucun rôle ni aucune clé technique n’est demandé.</p>
        <SignupFlow />
      </section>
    </main>
  );
}
