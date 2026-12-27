import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";
import { TopicForm } from "@/components/organisms/topic-form/topic-form";
import { createPublicApiClient, getPublicApiBaseUrl, PublicApiError } from "@/data/public-api";
import { getCurrentMember } from "@/features/member-auth/member-session";
import styles from "./nouveau-sujet.module.css";

export const instant = false;

export default async function NouveauSujetPage() {
  const currentMember = await getCurrentMember();
  if (currentMember.status === "unauthenticated") {
    redirect("/login?next=%2Fnouveau-sujet");
  }
  if (currentMember.status !== "authenticated") {
    return (
      <main className={styles.page} id="contenu" tabIndex={-1}>
        <h1>Création de sujet indisponible</h1>
        <p role="alert">La session ou le service de compte est temporairement indisponible.</p>
      </main>
    );
  }

  const baseUrl = getPublicApiBaseUrl();
  if (!baseUrl) {
    return (
      <main className={styles.page} id="contenu" tabIndex={-1}>
        <h1>Nouveau sujet</h1>
        <p role="alert">La création de sujets nécessite le service API configuré.</p>
        <p><Link href="/">Retour aux sujets</Link></p>
      </main>
    );
  }

  let categories;
  let mediaPolicy;
  try {
    const publicApi = createPublicApiClient(baseUrl);
    [categories, mediaPolicy] = await Promise.all([
      publicApi.listCategories(),
      publicApi.getMediaPolicy(),
    ]);
  } catch (error) {
    if (error instanceof PublicApiError) {
      categories = undefined;
    } else {
      throw error;
    }
  }

  if (!categories || !mediaPolicy) {
    return (
      <main className={styles.page} id="contenu" tabIndex={-1}>
        <h1>Nouveau sujet</h1>
        <p role="alert">Les catégories sont temporairement indisponibles.</p>
        <p><Link href="/">Retour aux sujets</Link></p>
      </main>
    );
  }

  return (
    <main className={styles.page} id="contenu" tabIndex={-1}>
      <h1>Nouveau sujet</h1>
      <p>Publier en tant que <strong>{currentMember.profile.displayName}</strong>.</p>
      <TopicForm categories={categories} mediaPolicy={mediaPolicy} nonce={randomUUID()} />
    </main>
  );
}
