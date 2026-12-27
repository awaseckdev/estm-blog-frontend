"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getPublicApiBaseUrl } from "@/data/public-api";
import {
  createMemberParticipationApi,
  ParticipationApiError,
} from "@/data/member-participation-api";
import { readMemberSessionToken } from "@/features/member-auth/member-session";
import type { CommentActionState } from "./comment-action-state";
import type { TopicActionState } from "./topic-action-state";

const USED_NONCES_COOKIE = "estm_comment_nonces";
const USED_TOPIC_NONCES_COOKIE = "estm_topic_nonces";

function commentErrorMessage(error: unknown): string {
  if (!(error instanceof ParticipationApiError)) {
    return "Le commentaire est temporairement indisponible. Réessayez dans quelques instants.";
  }
  if (error.code === "unauthorized") {
    return "Votre session a expiré. Reconnectez-vous avant de publier.";
  }
  if (error.code === "forbidden") {
    return "Ce compte n’est pas autorisé à publier ce commentaire.";
  }
  if (error.code === "validation") {
    return "Corrigez le contenu du commentaire.";
  }
  if (error.code === "rate-limited") {
    return "Trop de commentaires ont été envoyés. Attendez avant de réessayer.";
  }
  return "Le commentaire est temporairement indisponible. Réessayez dans quelques instants.";
}

function readUsedNonces(value: string | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string").slice(-20)
      : [];
  } catch {
    return [];
  }
}

export async function addCommentAction(
  topicId: string,
  slug: string,
  _previousState: CommentActionState,
  formData: FormData,
): Promise<CommentActionState> {
  const bodyValue = formData.get("body");
  const nonceValue = formData.get("nonce");
  const body = typeof bodyValue === "string" ? bodyValue : "";
  const nonce = typeof nonceValue === "string" ? nonceValue : "";

  if (body.trim() === "") {
    return { status: "error", body, message: "Saisissez un commentaire." };
  }
  if (!nonce || nonce.length > 100) {
    return { status: "error", body, message: "Recommencez l’envoi du formulaire." };
  }

  const token = await readMemberSessionToken();
  if (!token) {
    return {
      status: "error",
      body,
      message: "Reconnectez-vous avant de publier un commentaire.",
    };
  }

  const store = await cookies();
  if (readUsedNonces(store.get(USED_NONCES_COOKIE)?.value).includes(nonce)) {
    redirect(`/topics/${encodeURIComponent(slug)}?comment=published`);
  }

  try {
    await createMemberParticipationApi(getPublicApiBaseUrl()).addComment({
      accessToken: token,
      topicId,
      body: body.trim(),
      idempotencyKey: nonce,
    });
  } catch (error) {
    if (error instanceof ParticipationApiError && error.code === "duplicate") {
      redirect(`/topics/${encodeURIComponent(slug)}?comment=published`);
    }
    return { status: "error", body, message: commentErrorMessage(error) };
  }

  const usedNonces = [...readUsedNonces(store.get(USED_NONCES_COOKIE)?.value), nonce].slice(-20);
  store.set(USED_NONCES_COOKIE, JSON.stringify(usedNonces), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60,
  });
  redirect(`/topics/${encodeURIComponent(slug)}?comment=published`);
}

export async function addTopicAction(
  _previousState: TopicActionState,
  formData: FormData,
): Promise<TopicActionState> {
  const titleValue = formData.get("title");
  const bodyValue = formData.get("body");
  const categoryIdValue = formData.get("categoryId");
  const nonceValue = formData.get("nonce");
  const title = typeof titleValue === "string" ? titleValue : "";
  const body = typeof bodyValue === "string" ? bodyValue : "";
  const categoryId = typeof categoryIdValue === "string" ? categoryIdValue : "";
  const nonce = typeof nonceValue === "string" ? nonceValue : "";

  if (title.trim() === "" || body.trim() === "" || !categoryId || !nonce) {
    return {
      status: "error",
      title,
      body,
      categoryId,
      message: "Renseignez le titre, la catégorie et le contenu.",
    };
  }

  const token = await readMemberSessionToken();
  if (!token) {
    return {
      status: "error",
      title,
      body,
      categoryId,
      message: "Reconnectez-vous avant de publier un sujet.",
    };
  }

  const store = await cookies();
  if (readUsedNonces(store.get(USED_TOPIC_NONCES_COOKIE)?.value).includes(nonce)) {
    redirect("/?topic=published");
  }

  let createdTopic: { id: string; title: string };
  try {
    createdTopic = await createMemberParticipationApi(getPublicApiBaseUrl()).addTopic({
      accessToken: token,
      title: title.trim(),
      body: body.trim(),
      categoryId,
      idempotencyKey: nonce,
    });
  } catch (error) {
    if (error instanceof ParticipationApiError && error.code === "duplicate") {
      redirect("/?topic=published");
    }
    return {
      status: "error",
      title,
      body,
      categoryId,
      message: commentErrorMessage(error),
    };
  }

  const usedNonces = [...readUsedNonces(store.get(USED_TOPIC_NONCES_COOKIE)?.value), nonce].slice(-20);
  store.set(USED_TOPIC_NONCES_COOKIE, JSON.stringify(usedNonces), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60,
  });
  const slug = `${createdTopic.title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "sujet"}-${createdTopic.id}`;
  redirect(`/topics/${encodeURIComponent(slug)}?topic=published`);
}
