"use client";

import { useActionState } from "react";
import { addTopicAction } from "@/features/member-participation/actions";
import { initialTopicActionState } from "@/features/member-participation/topic-action-state";
import type { Category, MediaPolicy } from "@/domain/blog";
import styles from "./topic-form.module.css";

type TopicFormProps = {
  categories: Category[];
  mediaPolicy: MediaPolicy;
  nonce: string;
};

export function TopicForm({ categories, mediaPolicy, nonce }: TopicFormProps) {
  const [state, formAction, pending] = useActionState(
    addTopicAction,
    initialTopicActionState,
  );

  return (
    <form action={formAction} className={styles.form}>
      {state.status === "error" && (
        <p className={styles.error} role="alert">{state.message}</p>
      )}
      <input name="nonce" type="hidden" value={nonce} />
      <label htmlFor="topic-title">Titre</label>
      <input
        defaultValue={state.status === "error" ? state.title : ""}
        id="topic-title"
        name="title"
        required
        type="text"
      />
      <label htmlFor="topic-category">Catégorie</label>
      <select
        defaultValue={state.status === "error" ? state.categoryId : ""}
        id="topic-category"
        name="categoryId"
        required
      >
        <option value="" disabled>Choisir une catégorie</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>{category.name}</option>
        ))}
      </select>
      <label htmlFor="topic-body">Contenu</label>
      <textarea
        defaultValue={state.status === "error" ? state.body : ""}
        id="topic-body"
        name="body"
        required
        rows={8}
      />
      <section aria-labelledby="media-policy-heading">
        <h2 id="media-policy-heading">Média</h2>
        {mediaPolicy.status === "not_implemented" ? (
          <p role="status">Le téléversement de médias n’est pas encore disponible. Le texte du sujet reste publiable.</p>
        ) : (
          <p role="status">La politique média indique l’état « {mediaPolicy.status} ». Aucun téléversement n’est proposé par ce formulaire.</p>
        )}
        <p>
          Limites annoncées : source vidéo de {mediaPolicy.videoSourceMaxSeconds} s maximum,
          extrait publié de {mediaPolicy.videoFinalClipSeconds} s maximum.
        </p>
      </section>
      <button disabled={pending} type="submit">
        {pending ? "Publication…" : "Publier le sujet"}
      </button>
    </form>
  );
}
