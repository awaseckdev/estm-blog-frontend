"use server";

// Mutations use Next Server Actions' POST + Origin/Host checks; the session cookie is SameSite=Lax.
import { redirect } from "next/navigation";
import { AuthApiError, createMemberAuthApi } from "@/data/member-auth-api";
import { getPublicApiBaseUrl } from "@/data/public-api";
import type {
  LoginActionState,
  SignupConfirmActionState,
  SignupRequestActionState,
} from "./auth-action-state";
import {
  clearMemberSession,
  readMemberSessionToken,
  setMemberSession,
} from "./member-session";
import { safeLocalRedirect } from "./safe-redirect";

function loginErrorMessage(error: unknown): string {
  if (!(error instanceof AuthApiError)) {
    return "La connexion est temporairement indisponible. Réessayez dans quelques instants.";
  }
  if (error.code === "unauthorized") {
    return "L’adresse e-mail ou le mot de passe est incorrect. Vérifiez les deux champs.";
  }
  if (error.code === "forbidden") {
    return "Ce compte n’est pas autorisé à se connecter à cet espace.";
  }
  if (error.code === "rate-limited") {
    return "Trop de tentatives. Attendez avant de réessayer.";
  }
  if (error.code === "validation") {
    return "Vérifiez l’adresse e-mail et le mot de passe saisis.";
  }
  return "La connexion est temporairement indisponible. Réessayez dans quelques instants.";
}

export async function loginAction(
  _previousState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const emailValue = formData.get("email");
  const passwordValue = formData.get("password");
  if (
    typeof emailValue !== "string"
    || emailValue.trim() === ""
    || typeof passwordValue !== "string"
    || passwordValue === ""
  ) {
    return {
      status: "error",
      message: "Saisissez une adresse e-mail et un mot de passe.",
    };
  }

  const destination = safeLocalRedirect(formData.get("next")) ?? "/account";
  try {
    const api = createMemberAuthApi(getPublicApiBaseUrl());
    const { accessToken, expiresIn } = await api.login(emailValue.trim(), passwordValue);
    await setMemberSession(accessToken, expiresIn);
  } catch (error) {
    return { status: "error", message: loginErrorMessage(error) };
  }

  redirect(destination);
}

function signupErrorMessage(error: unknown): string {
  if (!(error instanceof AuthApiError)) {
    return "L’inscription est temporairement indisponible. Réessayez dans quelques instants.";
  }
  if (error.code === "rate-limited") {
    return "Trop de demandes. Attendez avant de réessayer.";
  }
  if (error.code === "validation") {
    return "Vérifiez les informations saisies.";
  }
  if (error.code === "invalid-code") {
    return "Le code est invalide, expiré ou déjà consommé.";
  }
  return "L’envoi du code ou l’inscription est temporairement indisponible.";
}

export async function signupRequestAction(
  _previousState: SignupRequestActionState,
  formData: FormData,
): Promise<SignupRequestActionState> {
  const emailValue = formData.get("email");
  if (typeof emailValue !== "string" || emailValue.trim() === "") {
    return { status: "error", message: "Saisissez une adresse e-mail." };
  }
  const email = emailValue.trim();
  try {
    await createMemberAuthApi(getPublicApiBaseUrl()).signup(email);
  } catch (error) {
    return { status: "error", message: signupErrorMessage(error) };
  }
  return { status: "code-requested", email };
}

export async function signupConfirmAction(
  _previousState: SignupConfirmActionState,
  formData: FormData,
): Promise<SignupConfirmActionState> {
  const emailValue = formData.get("email");
  const codeValue = formData.get("code");
  const displayNameValue = formData.get("display_name");
  const passwordValue = formData.get("password");
  if (
    typeof emailValue !== "string"
    || typeof codeValue !== "string"
    || typeof displayNameValue !== "string"
    || typeof passwordValue !== "string"
  ) {
    return { status: "error", message: "Complétez tous les champs." };
  }

  const email = emailValue.trim();
  const code = codeValue.trim();
  const displayName = displayNameValue.trim();
  const password = passwordValue;
  if (!email || !code || !displayName) {
    return { status: "error", message: "Complétez tous les champs." };
  }
  const normalizedEmail = email.toLocaleLowerCase();
  const normalizedName = displayName.toLocaleLowerCase();
  if (
    password.length < 12
    || password.toLocaleLowerCase() === normalizedEmail
    || password.toLocaleLowerCase() === normalizedName
  ) {
    return {
      status: "error",
      message: "Le mot de passe doit contenir au moins 12 caractères et être différent du nom et de l’adresse.",
    };
  }

  try {
    await createMemberAuthApi(getPublicApiBaseUrl()).confirmSignup({
      email,
      code,
      displayName,
      password,
    });
  } catch (error) {
    return { status: "error", message: signupErrorMessage(error) };
  }
  return { status: "success" };
}

export async function logoutAction(): Promise<void> {
  const token = await readMemberSessionToken();
  let notice: "forbidden" | "rate-limited" | "unavailable" | undefined;

  if (token) {
    try {
      await createMemberAuthApi(getPublicApiBaseUrl()).logout(token);
    } catch (error) {
      if (error instanceof AuthApiError && error.status !== 401) {
        notice = error.code === "forbidden"
          ? "forbidden"
          : error.code === "rate-limited"
            ? "rate-limited"
            : "unavailable";
      } else if (!(error instanceof AuthApiError)) {
        notice = "unavailable";
      }
    }
  }

  // Discard the local Bearer even if the API is unavailable; never leave it usable by this site.
  await clearMemberSession();
  if (notice) redirect(`/login?notice=${notice}`);
  redirect("/");
}

export async function continueAfterExpiredSession(): Promise<void> {
  await clearMemberSession();
  redirect("/login?next=%2Faccount&reason=expired");
}
