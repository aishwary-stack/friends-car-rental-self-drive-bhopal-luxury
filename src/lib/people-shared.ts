import { ADMIN_PHONES } from "@/lib/admin-phones";

export type DocKeyDto = "id" | "id_back" | "licence" | "live" | "occupation";
export type StatusDto = "pending" | "approved" | "rejected";

export type PersonDto = {
  id: string;
  name: string;
  isSelf: boolean;
  phone: string;
  phoneVerified: boolean;
  status: StatusDto;
  docs: Record<DocKeyDto, { file?: string | undefined; status: StatusDto }>;
};

export type PersonRow = {
  id: string;
  name: string | null;
  is_self: boolean;
  phone?: string | null;
  phone_verified?: boolean | null;
  status: string;
  position: number;
  documents: { doc_key: string; file: string | null; status: string }[] | null;
};

export const DOC_KEYS: DocKeyDto[] = ["id", "id_back", "licence", "live", "occupation"];

export function normalizePhone(input: unknown): string {
  return String(input ?? "").replace(/\D/g, "").slice(-10);
}

export function requirePhone(input: unknown): string {
  const phone = normalizePhone(input);
  if (phone.length !== 10) throw new Error("Invalid phone number");
  return phone;
}

export function assertAdmin(phone: unknown) {
  if (!ADMIN_PHONES.includes(normalizePhone(phone))) throw new Error("Not authorised");
}

export function toPerson(p: PersonRow): PersonDto {
  const docs = {} as PersonDto["docs"];
  for (const key of DOC_KEYS) {
    const found = p.documents?.find((d) => d.doc_key === key);
    docs[key] = { file: found?.file ?? undefined, status: (found?.status as StatusDto) ?? "pending" };
  }
  return {
    id: p.id,
    name: p.name ?? "",
    isSelf: Boolean(p.is_self),
    phone: p.phone ?? "",
    phoneVerified: Boolean(p.phone_verified),
    status: (p.status as StatusDto) ?? "pending",
    docs,
  };
}
