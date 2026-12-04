/**
 * PII is masked by default everywhere in the console (Backend PRD §5.7, FR-15).
 * Revealing the full value needs an elevation and is audited.
 */
const DOT = "•";

/** "+919876543210" -> "+91 ••••• ••210" */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return DOT.repeat(4);
  const last3 = digits.slice(-3);
  const cc = phone.trim().startsWith("+") && digits.length > 10 ? `+${digits.slice(0, digits.length - 10)} ` : "";
  return `${cc}${DOT.repeat(5)} ${DOT.repeat(2)}${last3}`;
}

/** "aanya.sharma@example.com" -> "a•••••@e••••••.com" */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  if (at < 1) return DOT.repeat(6);
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  const dot = domain.lastIndexOf(".");
  const host = dot > 0 ? domain.slice(0, dot) : domain;
  const tld = dot > 0 ? domain.slice(dot) : "";
  return `${local[0]}${DOT.repeat(5)}@${host[0] ?? ""}${DOT.repeat(Math.max(host.length - 1, 3))}${tld}`;
}

/** Aadhaar is never stored in full; only the last 4 digits exist and are shown as "XXXX XXXX 1234". */
export function maskAadhaarLast4(last4: string): string {
  return `XXXX XXXX ${last4.replace(/\D/g, "").slice(-4).padStart(4, DOT)}`;
}
