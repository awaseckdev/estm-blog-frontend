const LOCAL_ORIGIN = "http://local.invalid";
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;
const ENCODED_CONTROL_CHARACTERS = /%(?:0[0-9a-f]|1[0-9a-f]|7f)/i;
const ENCODED_PATH_SEPARATOR = /%(?:2f|5c)/i;

export function safeLocalRedirect(
  candidate: FormDataEntryValue | string | null | undefined,
): string | undefined {
  if (
    typeof candidate !== "string"
    || !candidate.startsWith("/")
    || candidate.startsWith("//")
    || candidate.includes("\\")
    || CONTROL_CHARACTERS.test(candidate)
    || ENCODED_CONTROL_CHARACTERS.test(candidate)
  ) {
    return undefined;
  }

  const path = candidate.split(/[?#]/, 1)[0];
  if (ENCODED_PATH_SEPARATOR.test(path)) return undefined;

  try {
    const target = new URL(candidate, LOCAL_ORIGIN);
    if (target.origin !== LOCAL_ORIGIN) return undefined;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return undefined;
  }
}
