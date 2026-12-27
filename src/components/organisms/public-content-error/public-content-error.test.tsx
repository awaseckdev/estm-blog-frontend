import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PublicContentError } from "./public-content-error";

describe("PublicContentError", () => {
  it("announces the unavailable state and offers a keyboard-operable retry link", () => {
    render(<PublicContentError retryHref="/topics/sujet-42" />);

    expect(screen.getByRole("alert")).toHaveTextContent(/impossible de charger/i);
    expect(screen.getByRole("link", { name: /réessayer/i })).toHaveAttribute(
      "href",
      "/topics/sujet-42",
    );
  });
});
