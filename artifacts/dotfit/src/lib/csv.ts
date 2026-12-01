const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/** Quote a CSV field and neutralize spreadsheet formulas. */
export function csvCell(value: string | number | null | undefined): string {
  let text = value == null ? "" : String(value);
  if (FORMULA_PREFIX.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

/**
 * A phone like "+91 95272 37213" starts with "+", which csvCell treats as a
 * formula prefix and exports as "'+91 ...". The apostrophe is only a text marker
 * when typed into a spreadsheet; in an imported CSV it shows up as a literal
 * character. A value made only of "+", digits and phone punctuation cannot form
 * a formula, so quote it as-is.
 */
const PHONE_LIKE = /^\+[\d\s().-]+$/;

export function csvPhoneCell(phone: string | null | undefined): string {
  const text = phone == null ? "" : String(phone);
  return PHONE_LIKE.test(text) ? `"${text}"` : csvCell(text);
}

export type CsvLead = {
  id: number;
  name: string;
  phone: string;
  email: string;
  plan: string;
  status: string;
  message?: string | null;
  createdAt: string;
};

export function leadsToCsv(leads: CsvLead[], formatDate: (iso: string) => string): string {
  const headers = ["ID", "Name", "Phone", "Email", "Plan", "Status", "Message", "Submitted At"];
  const rows = leads.map((lead) =>
    [
      csvCell(lead.id),
      csvCell(lead.name),
      csvPhoneCell(lead.phone),
      csvCell(lead.email),
      csvCell(lead.plan),
      csvCell(lead.status),
      csvCell(lead.message ?? ""),
      csvCell(formatDate(lead.createdAt)),
    ].join(","),
  );
  return [headers.join(","), ...rows].join("\n");
}
