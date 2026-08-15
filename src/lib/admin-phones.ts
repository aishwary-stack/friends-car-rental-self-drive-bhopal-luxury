export const ADMIN_PHONES = ["8770051100", "9111555325"];

export function isAdminPhone(phone: string | undefined | null): boolean {
  if (!phone) return false;
  return ADMIN_PHONES.includes(phone.replace(/\D/g, "").slice(-10));
}
