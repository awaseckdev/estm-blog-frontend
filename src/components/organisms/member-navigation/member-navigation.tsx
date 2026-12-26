import Image from "next/image";
import Link from "next/link";
import { getAuthState } from "@/features/member-auth/member-session";
import { logoutAction } from "@/features/member-auth/actions";
import styles from "./member-navigation.module.css";

export async function AccountBar() {
  const authState = await getAuthState();

  return (
    <div className={styles.header}>
      <Link className={styles.brand} href="/" aria-label="Blog ESTM">
        <Image
          className={styles.logo}
          src="/estm/logo-estm.png"
          alt=""
          width={50}
          height={55}
        />
        <span>Blog ESTM</span>
      </Link>
      <nav aria-label="Compte">
        <ul className={styles.links}>
          {authState.status === "authenticated" ? (
            <>
              <li className={styles.personName}>{authState.profile.displayName}</li>
              <li><Link href="/">Accueil</Link></li>
              <li><Link href="/compte">Mon compte</Link></li>
              <li><Link href="/nouveau-sujet">Publier un sujet</Link></li>
              <li>
                <form action={logoutAction}>
                  <button type="submit">Se déconnecter</button>
                </form>
              </li>
            </>
          ) : (
            <>
              <li><Link href="/">Accueil</Link></li>
              <li><Link href="/nouveau-sujet">Publier un sujet</Link></li>
              <li><Link href="/inscription">Inscription</Link></li>
              <li><Link href="/connexion">Connexion</Link></li>
            </>
          )}
        </ul>
      </nav>
    </div>
  );
}

export function AccountBarFallback() {
  return (
    <div className={styles.header}>
      <Link className={styles.brand} href="/" aria-label="Blog ESTM">
        <Image
          className={styles.logo}
          src="/estm/logo-estm.png"
          alt=""
          width={50}
          height={55}
        />
        <span>Blog ESTM</span>
      </Link>
      <nav aria-label="Compte">
        <p role="status">Chargement du compte…</p>
      </nav>
    </div>
  );
}
