export type TopicActionState =
  | { status: "idle"; title: ""; body: ""; categoryId: "" }
  | { status: "error"; title: string; body: string; categoryId: string; message: string };

export const initialTopicActionState: TopicActionState = {
  status: "idle",
  title: "",
  body: "",
  categoryId: "",
};
