import { describe, expect, it } from "vitest";
import { safeLocalRedirect } from "./safe-redirect";

describe("safeLocalRedirect", () => {
  it.each([
    ["/account", "/account"],
    ["/topics/a?from=login#comments", "/topics/a?from=login#comments"],
    ["/", "/"],
  ])("preserves local destination %s", (candidate, expected) => {
    expect(safeLocalRedirect(candidate)).toBe(expected);
  });

  it.each([
    undefined,
    "",
    "https://outside.example/",
    "//outside.example/",
    "/\\outside.example/",
    "/%2f%2foutside.example/",
    "/account%0d%0aLocation:%20https://outside.example",
  ])("rejects unsafe destination %s", (candidate) => {
    expect(safeLocalRedirect(candidate)).toBeUndefined();
  });
});
