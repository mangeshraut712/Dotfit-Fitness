/**
 * Digits for a wa.me link. Stored numbers are mostly 10-digit Indian mobiles,
 * which can themselves start with "91", so add the country code by length
 * rather than by prefix, and leave other international numbers alone. A number
 * typed with a leading "+" already carries its country code (Singapore's
 * "+65 8123 4567" is also 10 digits), so it never gets "91" added.
 */
export function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  if (phone.trim().startsWith("+")) return digits;
  return digits.length === 10 ? `91${digits}` : digits;
}
