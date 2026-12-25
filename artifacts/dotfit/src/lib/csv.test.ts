import { describe, expect, it } from "vitest";
import { csvCell, csvPhoneCell, leadsToCsv, leadCsvFilename } from "./csv";

describe("lead CSV export", () => {
  it("escapes quotes and neutralizes spreadsheet formulas", () => {
    expect(csvCell('Ana "A" Patel')).toBe('"Ana ""A"" Patel"');
    expect(csvCell('=HYPERLINK("http://evil")')).toBe(`"'=HYPERLINK(""http://evil"")"`);
    const csv = leadsToCsv(
      [
        {
          id: 3,
          name: "=cmd",
          phone: "+919527237213",
          email: "a@example.com",
          plan: "1 Month",
          status: "New",
          message: 'He said "hi"',
          createdAt: "2026-10-23T00:00:00.000Z",
        },
      ],
      (iso) => iso,
    );
    expect(csv).toContain(`"'=cmd"`);
    expect(csv).toContain('"He said ""hi"""');
    expect(csv.startsWith("ID,Name,Phone,Email,Plan,Status,Message,Submitted At")).toBe(true);
  });

  it.each([
    "+1-202-555-0123",
    "+123456789012345",
    "+919527237213",
    "+91 (952) 723-7213",
    "001234567890123",
    "-1234567890",
    "=1+2",
    "+1+1",
    "@SUM(1,2)",
  ])("exports %s as spreadsheet text without an apostrophe", (phone) => {
    const csv = leadsToCsv(
      [{ id: 1, name: "A B", phone, email: "a@b.co", plan: "1 Month", status: "New", createdAt: "x" }],
      (s) => s,
    );
    expect(csv).toContain(`,"\t${phone}",`);
  });

  it("quotes embedded delimiters and keeps empty phone cells empty", () => {
    expect(csvPhoneCell('a,"b"\nc')).toBe('"\ta,""b""\nc"');
    for (const phone of ["", null, undefined]) expect(csvPhoneCell(phone)).toBe('""');
  });
});


describe("lead CSV filename", () => {
  it.each([
    [new Date(2026, 11, 26, 0, 30), "2026-12-26"],
    [new Date(2025, 11, 31, 23, 59), "2025-12-31"],
    [new Date(2026, 0, 1, 0, 0), "2026-01-01"],
    [new Date(2026, 1, 3, 15, 30), "2026-02-03"],
  ])("uses the browser-local civil date for %s", (date, day) => {
    expect(leadCsvFilename(date)).toBe(`dotfit-leads-${day}.csv`);
  });
});
