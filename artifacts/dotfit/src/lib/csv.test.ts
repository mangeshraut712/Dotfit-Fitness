import { describe, expect, it } from "vitest";
import { csvCell, leadsToCsv } from "./csv";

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

  it("keeps a +-prefixed phone number as-is but still neutralizes a formula in the phone column", () => {
    const row = (phone: string) =>
      leadsToCsv(
        [{ id: 1, name: "A B", phone, email: "a@b.co", plan: "1 Month", status: "New", createdAt: "x" }],
        (s) => s,
      );
    expect(row("+919527237213")).toContain(',"+919527237213",');
    expect(row("+91 (952) 723-7213")).toContain(',"+91 (952) 723-7213",');
    expect(row("+1+1")).toContain(`,"'+1+1",`);
    expect(row("+cmd|' /C calc'!A0")).toContain(`,"'+cmd|' /C calc'!A0",`);
  });
});
