import { describe, expect, it } from "vitest";
import { applyCoachEvent, finishCoachDraft, takeSseEvents, type AssistantDraft } from "./sse";

const empty: AssistantDraft = { role: "assistant", content: "", streaming: true };

describe("takeSseEvents", () => {
  it("parses complete data lines and keeps the partial tail as rest", () => {
    const { events, rest } = takeSseEvents('data: {"content":"Hi"}\n\ndata: {"content":" there"}\n\ndata: {"con');
    expect(events).toEqual([{ content: "Hi" }, { content: " there" }]);
    expect(rest).toBe('data: {"con');
  });

  it("completes an event once the rest is joined with the next chunk", () => {
    const first = takeSseEvents('data: {"content":"Sq');
    expect(first.events).toEqual([]);
    const second = takeSseEvents(first.rest + 'uat"}\n\n');
    expect(second.events).toEqual([{ content: "Squat" }]);
    expect(second.rest).toBe("");
  });

  it("ignores comments, other fields, empty data and corrupt JSON", () => {
    const { events } = takeSseEvents(
      ': keep-alive\nevent: message\ndata: \ndata: {not json}\ndata: "text"\ndata: {"done":true}\n',
    );
    expect(events).toEqual([{ done: true }]);
  });

  it("tolerates CRLF line endings", () => {
    const { events } = takeSseEvents('data: {"error":"Rate limited"}\r\n\r\n');
    expect(events).toEqual([{ error: "Rate limited" }]);
  });
});

describe("applyCoachEvent", () => {
  it("appends streamed content and keeps streaming", () => {
    const step = applyCoachEvent({ ...empty, content: "Do " }, { content: "3 sets" });
    expect(step).toEqual({
      draft: { role: "assistant", content: "Do 3 sets", streaming: true },
      streaming: true,
      stop: false,
    });
  });

  it("stops streaming on done without losing content", () => {
    const step = applyCoachEvent({ ...empty, content: "Done." }, { done: true });
    expect(step.draft).toEqual({ role: "assistant", content: "Done.", streaming: false });
    expect(step.streaming).toBe(false);
    expect(step.stop).toBe(true);
  });

  it("replaces the draft with the error and stops", () => {
    const step = applyCoachEvent({ ...empty, content: "partial" }, { error: "Coach unavailable" });
    expect(step.draft).toEqual({ role: "assistant", content: "Coach unavailable", streaming: false });
    expect(step.stop).toBe(true);
  });

  it("treats an event with both content and done as the final chunk", () => {
    const step = applyCoachEvent(empty, { content: "Last", done: true });
    expect(step.draft.content).toBe("Last");
    expect(step.stop).toBe(true);
  });
});

describe("finishCoachDraft", () => {
  it("clears streaming and keeps content", () => {
    const draft = { ...empty, content: "cut off" };
    expect(finishCoachDraft(draft)).toEqual({ role: "assistant", content: "cut off", streaming: false });
    expect(draft.streaming).toBe(true);
  });
});
