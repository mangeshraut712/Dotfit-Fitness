import { ListContactsResponseItem, normalizeContactMessage } from "@workspace/api-zod";

export type ContactHandoff = {
  name: string;
  phone: string;
  email: string;
  plan: string;
  message?: string | null;
};

/** POST /contacts returns the same saved row as the lead list. */
export function confirmsContact(body: unknown, submitted: ContactHandoff): boolean {
  const receipt = ListContactsResponseItem.safeParse(body);
  if (!receipt.success) return false;
  const saved = receipt.data;
  return Number.isInteger(saved.id) && saved.id > 0 &&
    saved.name === submitted.name && saved.email === submitted.email &&
    saved.phone === submitted.phone && saved.plan === submitted.plan &&
    normalizeContactMessage(saved.message) === normalizeContactMessage(submitted.message);
}

const WHATSAPP_NUMBER = "919527237213";

/** First field error, then the API's error string. HTML and empty bodies have neither. */
export function contactApiErrorMessage(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return null;
  const record = body as { error?: unknown; details?: unknown };
  if (typeof record.details === "object" && record.details !== null) {
    for (const value of Object.values(record.details as Record<string, unknown>)) {
      if (!Array.isArray(value)) continue;
      const message = value.find((item) => typeof item === "string" && item.trim().length > 0);
      if (typeof message === "string") return message;
    }
  }
  if (typeof record.error === "string" && record.error.trim().length > 0) {
    return record.error;
  }
  return null;
}

/** Prefill WhatsApp when the static site cannot store the lead. */
export function whatsappHandoffUrl(lead: ContactHandoff): string {
  const note = lead.message?.trim();
  const lines = [
    "Hi Dotfit Fitness! I'd like to book a visit.",
    `Name: ${lead.name}`,
    `Phone: ${lead.phone}`,
    `Email: ${lead.email}`,
    `Plan: ${lead.plan}`,
  ];
  if (note) lines.push(`Note: ${note}`);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
}

/** Ask about the current selection without sending the unfinished form. */
export function whatsappInquiryUrl(plan: string): string {
  const text = !plan || plan === "Free Trial"
    ? "Hi Dotfit Fitness! I'd like to book a free trial session."
    : `Hi Dotfit Fitness! I'd like to ask about ${plan}.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

/** A saved request needs only its plan in the follow-up, not the contact details. */
export function whatsappFollowUpUrl(plan: string): string {
  const text = `Hi Dotfit Fitness! I submitted the form and would like to follow up on my request for ${plan}.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
