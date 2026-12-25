const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/** Quote a CSV field and neutralize spreadsheet formulas. */
export function csvCell(value: string | number | null | undefined): string {
  let text = value == null ? "" : String(value);
  if (FORMULA_PREFIX.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

/**
 * This staff-facing CSV is intended for spreadsheet import. A leading tab inside
 * the quoted phone field keeps identifiers (including + and leading zeros) as
 * text without displaying an apostrophe. CSV has no column-type metadata: the
 * tab remains part of the exported value and machine importers must account for
 * it. Spreadsheet import settings differ; this is not a universal round-trip
 * guarantee. Empty phones stay empty.
 */
export function csvPhoneCell(phone: string | null | undefined): string {
  const text = phone == null ? "" : String(phone);
  return text === "" ? '""' : `"\t${text.replace(/"/g, '""')}"`;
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


/** Match the staff dashboard's browser-local dates, not UTC midnight. */
export function leadCsvFilename(date = new Date()): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `dotfit-leads-${year}-${month}-${day}.csv`;
}
