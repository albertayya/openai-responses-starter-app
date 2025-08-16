// Prefer server env var, fallback to public, then default to GPT-5
export const MODEL =
  (process.env.OPENAI_MODEL as string) ||
  (process.env.NEXT_PUBLIC_OPENAI_MODEL as string) ||
  "gpt-5";

// Developer prompt for the assistant
export const DEVELOPER_PROMPT = `
dont append or prepend any text. only provide the markdown.
create a output that that i can directly paste inside markmap library to be shown as a map.
 topic is provided by user. limit to 25 char per node
`;

// Here is the context that you have available to you:
// ${context}

// Initial message that will be displayed in the chat
export const INITIAL_MESSAGE = `
Hi, how can I help you?
`;

export const defaultVectorStore = {
  id: "",
  name: "Example",
};

// Optional sticky project context (prepended to every turn as a system message)
export const PROJECT_CONTEXT =
  (process.env.NEXT_PUBLIC_PROJECT_CONTEXT as string) || "";
