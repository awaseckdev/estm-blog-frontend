export type CommentActionState =
  | { status: "idle"; body: "" }
  | { status: "error"; body: string; message: string };

export const initialCommentActionState: CommentActionState = {
  status: "idle",
  body: "",
};
