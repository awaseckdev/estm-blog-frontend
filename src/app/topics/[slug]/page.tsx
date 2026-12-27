import Link from "next/link";
import { notFound } from "next/navigation";
import { randomUUID } from "node:crypto";
import { demoTopics } from "@/data/demo-content";
import { topicRepository } from "@/features/topics/topic-repository";
import { getPublicApiBaseUrl, PublicApiError } from "@/data/public-api";
import { getCurrentMember } from "@/features/member-auth/member-session";
import type { Comment, Topic } from "@/domain/blog";
import { PublicContentError } from "@/components/organisms/public-content-error/public-content-error";
import { CommentForm } from "@/components/organisms/comment-form/comment-form";
import { CategoryLabel } from "@/components/molecules/category-label/category-label";
import styles from "./topic.module.css";

// The page resolves a URL parameter before rendering; a blocking route avoids
// pretending that an instant shell can be generated for unknown topic slugs.
export const instant = false;

export function generateStaticParams() {
  return demoTopics.map((topic) => ({ slug: topic.slug }));
}

type TopicPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ comment?: string }>;
};

export default async function TopicPage({ params, searchParams }: TopicPageProps) {
  const { slug } = await params;
  const { comment } = await searchParams;
  let topic: Topic | undefined;
  let comments: Comment[] = [];
  try {
    topic = await topicRepository.findBySlug(slug);
    if (topic) comments = await topicRepository.commentsFor(topic.id);
  } catch (error) {
    if (error instanceof PublicApiError && error.status === 404) notFound();
    if (error instanceof PublicApiError) {
      return <PublicContentError retryHref={`/topics/${encodeURIComponent(slug)}`} />;
    }
    throw error;
  }

  if (!topic) notFound();

  const remoteConfigured = Boolean(getPublicApiBaseUrl());
  const currentMember = remoteConfigured ? await getCurrentMember() : undefined;

  return (
    <main className={styles.page} id="contenu" tabIndex={-1}>
      <Link href="/">← Retour aux sujets</Link>
      <article>
        <CategoryLabel color={topic.category.color} name={topic.category.name} />
        <h1>{topic.title}</h1>
        <p className={styles.meta}>Publié par {topic.author.displayName}</p>
        <p>{topic.body}</p>
      </article>
      <section aria-labelledby="comments-heading" className={styles.comments}>
        <h2 id="comments-heading">Commentaires</h2>
        {comment === "published" && (
          <p role="status">Votre commentaire a été publié.</p>
        )}
        {comments.length === 0 ? (
          <p>Aucun commentaire pour le moment.</p>
        ) : (
          <ol className={styles.commentList}>
            {comments.map((comment) => (
              <li key={comment.id}>
                <article>
                  <p className={styles.meta}>Publié par {comment.author.displayName}</p>
                  <p>{comment.body}</p>
                  <time dateTime={comment.publishedAt}>
                    {new Date(comment.publishedAt).toLocaleDateString("fr-FR")}
                  </time>
                </article>
              </li>
            ))}
          </ol>
        )}
        {remoteConfigured && currentMember?.status === "authenticated" && (
          <CommentForm
            topicId={topic.id}
            slug={slug}
            nonce={randomUUID()}
            displayName={currentMember.profile.displayName}
          />
        )}
        {remoteConfigured && currentMember?.status === "unauthenticated" && (
          <p>
            <Link href={`/login?next=${encodeURIComponent(`/topics/${slug}`)}`}>
              Connectez-vous pour publier un commentaire.
            </Link>
          </p>
        )}
        {remoteConfigured && currentMember && currentMember.status !== "authenticated" && currentMember.status !== "unauthenticated" && (
          <p role="alert">La connexion est temporairement indisponible pour publier un commentaire.</p>
        )}
      </section>
    </main>
  );
}
