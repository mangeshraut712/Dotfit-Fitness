import { describe, expect, it } from "vitest";
import { getOfflineReply } from "./coach-offline";

const IDENTITY = "I'm Dotfit AI Coach";

describe("getOfflineReply", () => {
  it("answers gym questions with amenities, policies and the contact pointer", () => {
    const reply = getOfflineReply("What are the Dotfit timings?");
    expect(reply.startsWith(IDENTITY)).toBe(true);
    expect(reply).toContain("Baner, Pune");
    expect(reply).toContain("₹1,500–₹2,000");
    expect(reply).toContain("first-come, first-served");
    expect(reply).toContain("website contact section");
  });

  it("matches gym keywords case-insensitively", () => {
    expect(getOfflineReply("GYM TIMING please")).toContain("Baner, Pune");
  });

  it("answers training questions with training and safety guidance only", () => {
    const reply = getOfflineReply("Give me a squat program");
    expect(reply).toContain("progressive overload");
    expect(reply).toContain("sharp pain");
    expect(reply).not.toContain("calorie deficit");
    expect(reply).not.toContain("Baner, Pune");
  });

  it("answers nutrition questions with nutrition and safety guidance", () => {
    const reply = getOfflineReply("How much protein should I eat?");
    expect(reply).toContain("calorie deficit");
    expect(reply).toContain("sharp pain");
    expect(reply).not.toContain("progressive overload");
  });

  it("answers equipment questions with the equipment guide", () => {
    const reply = getOfflineReply("cable or dumbbell flyes?");
    expect(reply).toContain("selectorized machines");
    expect(reply).toContain("match the tool to the goal");
  });

  it("prefers gym info when a question mentions Dotfit and training", () => {
    const reply = getOfflineReply("dotfit deadlift workout");
    expect(reply).toContain("Baner, Pune");
    expect(reply).not.toContain("progressive overload");
  });

  it("falls back to the general overview", () => {
    const reply = getOfflineReply("hello");
    expect(reply.startsWith(IDENTITY)).toBe(true);
    for (const part of ["progressive overload", "calorie deficit", "selectorized machines", "sharp pain"]) {
      expect(reply).toContain(part);
    }
  });
});

describe("offline membership policies", () => {
  it.each([
    ["Transfer Fee", "₹1,500–₹2,000"],
    ["Can I transfer my membership?", "₹1,500–₹2,000"],
    ["Membership transfer", "₹1,500–₹2,000"],
    ["Referral Reward", "1 month extension"],
    ["Is there a referral program?", "1 month extension"],
    ["What referral programs are available?", "1 month extension"],
    ["Do you offer referral programmes?", "1 month extension"],
    ["What is the referral bonus?", "1 month extension"],
    ["Are there referral bonuses?", "1 month extension"],
  ])("answers %s without requiring the gym name", (question, detail) => {
    const reply = getOfflineReply(question);
    expect(reply).toContain(detail);
    expect(reply).not.toContain("calorie deficit");
  });

  it("keeps unrelated transfer questions in the training category", () => {
    const reply = getOfflineReply("Does a squat transfer to my deadlift?");
    expect(reply).toContain("progressive overload");
    expect(reply).not.toContain("Membership transfer fee");
  });
});

describe("offline opening hours", () => {
  it.each(["When is the gym open?", "Opening hours?", "What time do you close?", "Sunday hours", "Is Dotfit open today?"])("provides the regular Pune schedule for %s", (question) => {
    const reply = getOfflineReply(question);
    expect(reply).toContain("Mon–Sat: 6 AM–12 PM and 4 PM–10 PM");
    expect(reply).toContain("Sunday: 6 AM–12 PM only");
    expect(reply).toContain("IST");
    expect(reply).not.toContain("progressive overload");
  });

  it("keeps workout questions in the training category", () => {
    expect(getOfflineReply("How do you open your hips for a squat?")).toContain("progressive overload");
    expect(getOfflineReply("Should I work out for two hours per workout?")).toContain("progressive overload");
  });
});
