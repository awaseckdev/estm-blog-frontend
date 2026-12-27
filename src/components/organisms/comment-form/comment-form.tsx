"use client";

import { useActionState } from "react";
import { addCommentAction } from "@/features/member-participation/actions";
import { initialCommentActionState } from "@/features/member-participation/comment-action-state";
import styles from "./comment-form.module.css";

type CommentFormProps = {
  topicId: string;
  slug: string;
  nonce: string;
  displayName: string;
};

export function CommentForm({ topicId, slug, nonce, displayName }: CommentFormProps) {
  const action = addCommentAction.bind(null, topicId, slug);
  const [state, formAction, pending] = useActionState(action, initialCommentActionState);

  return (
    <form action={formAction} className={styles.form}>
      <p>Publier en tant que <strong>{displayName}</strong>.</p>
      {state.status === "error" && (
        <p className={styles.error} role="alert">{state.message}</p>
      )}
      <input name="nonce" type="hidden" value={nonce} />
      <label htmlFor={`comment-body-${topicId}`}>Votre commentaire</label>
      <textarea
        id={`comment-body-${topicId}`}
        key={state.status === "error" ? `error-${state.body.length}` : "comment-body"}
        name="body"
        defaultValue={state.status === "error" ? state.body : ""}
        required
        rows={5}
      />
      <button disabled={pending} type="submit">
        {pending ? "Publication…" : "Publier le commentaire"}
      </button>
    </form>
  );
}
