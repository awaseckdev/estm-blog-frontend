export type LoginActionState =
  | { status: "idle" }
  | { status: "error"; message: string };

export const initialLoginActionState: LoginActionState = { status: "idle" };

export type SignupRequestActionState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "code-requested"; email: string };

export const initialSignupRequestActionState: SignupRequestActionState = { status: "idle" };

export type SignupConfirmActionState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success" };

export const initialSignupConfirmActionState: SignupConfirmActionState = { status: "idle" };
