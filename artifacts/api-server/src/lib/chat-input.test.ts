import { describe, expect, it } from "vitest";
import { createConversationSchema, sendMessageSchema } from "./chat-input";

describe("chat input", () => {
  it("accepts ordinary titles and messages", () => {
    expect(createConversationSchema.safeParse({ title: "Leg day plan" }).success).toBe(true);
    expect(sendMessageSchema.safeParse({ content: "How many sets?" }).success).toBe(true);
  });

  it("rejects a NUL byte, which Postgres text cannot store, instead of letting the insert 500", () => {
    expect(sendMessageSchema.safeParse({ content: "a\u0000b" }).success).toBe(false);
    expect(createConversationSchema.safeParse({ title: "a\u0000b" }).success).toBe(false);
  });
});
