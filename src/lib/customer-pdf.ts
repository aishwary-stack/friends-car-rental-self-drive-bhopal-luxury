import { jsPDF } from "jspdf";

import logoUrl from "@/assets/logo-friends-car.png";
import { docSrc } from "@/lib/doc-url";
import type { PersonDto } from "@/lib/people-shared";

export type PdfCustomer = {
  name: string;
  phone: string;
  createdAt: string;
  people: PersonDto[];
};

const M = 14; // page margin (mm)
const W = 210;
const H = 297;

async function toDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function imageFormat(dataUrl: string): "PNG" | "JPEG" | null {
  if (dataUrl.startsWith("data:image/png")) return "PNG";
  if (dataUrl.startsWith("data:image/jpeg") || dataUrl.startsWith("data:image/jpg")) return "JPEG";
  return null;
}

function loadSize(dataUrl: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve({ w: 4, h: 3 });
    img.src = dataUrl;
  });
}

function header(doc: jsPDF, logo: string | null) {
  if (logo) {
    try {
      doc.addImage(logo, "PNG", M, 10, 26, 20);
    } catch {
      /* ignore logo failures */
    }
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(19);
  doc.setTextColor(23, 37, 64);
  doc.text("Friends Car Services India Pvt Ltd", W / 2 + 8, 20, { align: "center" });
  doc.setFontSize(9);
  doc.text(
    "Office: Plot No.9, Golf Link Colony, Lalghati Square, Bhopal (M.P.) 462030",
    W / 2 + 8,
    26,
    { align: "center" },
  );
  doc.setDrawColor(23, 37, 64);
  doc.setLineWidth(0.8);
  doc.line(M, 33, W - M, 33);
}

function title(doc: jsPDF, text: string) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(23, 37, 64);
  doc.text(text, W / 2, 44, { align: "center" });
  const width = doc.getTextWidth(text);
  doc.setDrawColor(240, 130, 60);
  doc.setLineWidth(0.7);
  doc.line(W / 2 - width / 2 - 4, 47, W / 2 + width / 2 + 4, 47);
}

function field(doc: jsPDF, index: number, label: string, value: string, y: number): number {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(23, 37, 64);
  doc.text(`${index}.  ${label}`, M, y);
  doc.setDrawColor(190, 195, 205);
  doc.setLineWidth(0.3);
  doc.roundedRect(M, y + 3, W - M * 2, 11, 2, 2);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(30, 30, 30);
  doc.text(value || "—", M + 4, y + 10.5);
  return y + 21;
}

function sectionLabel(doc: jsPDF, index: number, label: string, y: number, x = M) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(23, 37, 64);
  doc.text(`${index}.  ${label}`, x, y);
}

async function drawImage(
  doc: jsPDF,
  file: string | undefined,
  x: number,
  y: number,
  boxW: number,
  boxH: number,
  caption?: string,
) {
  if (caption) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(110, 115, 125);
    doc.text(caption, x + boxW / 2, y - 2, { align: "center" });
  }
  doc.setDrawColor(210, 214, 222);
  doc.setLineWidth(0.3);
  doc.line(x, y + 1, x + boxW, y + 1);

  const resolved = file && !file.startsWith("data:") ? await toDataUrl(docSrc(file)!) : file;
  const fmt = resolved ? imageFormat(resolved) : null;
  if (!resolved || !fmt) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(150, 150, 155);
    doc.text(file ? "File attached (not an image)" : "Not uploaded", x + boxW / 2, y + boxH / 2, {
      align: "center",
    });
    return;
  }
  const { w, h } = await loadSize(resolved);
  const scale = Math.min(boxW / w, (boxH - 4) / h);
  const dw = w * scale;
  const dh = h * scale;
  try {
    doc.addImage(resolved, fmt, x + (boxW - dw) / 2, y + 4, dw, dh);
  } catch {
    /* ignore broken image */
  }
}

function signature(doc: jsPDF) {
  doc.setDrawColor(23, 37, 64);
  doc.setLineWidth(0.4);
  doc.line(W - M - 55, H - 22, W - M, H - 22);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(23, 37, 64);
  doc.text("Customer's Signature", W - M, H - 17, { align: "right" });
}

export async function buildCustomerPdf(customer: PdfCustomer): Promise<jsPDF> {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const logo = await toDataUrl(logoUrl);

  const lead = customer.people.find((p) => p.isSelf) ?? customer.people[0];
  const others = customer.people.filter((p) => p !== lead);

  // ---- Lead traveller page ----
  header(doc, logo);
  title(doc, "Lead Passenger details");

  let y = 58;
  y = field(doc, 1, "Name", lead?.name || customer.name, y);
  y = field(doc, 2, "Contact Number", `+91 ${lead?.phone || customer.phone}`, y);

  sectionLabel(doc, 3, "Verification ID", y);
  const half = (W - M * 2 - 6) / 2;
  await drawImage(doc, lead?.docs.id?.file, M, y + 8, half, 52, "Front Side");
  await drawImage(doc, lead?.docs.id_back?.file, M + half + 6, y + 8, half, 52, "Back Side");
  y += 66;

  sectionLabel(doc, 4, "Driving Licence", y);
  sectionLabel(doc, 5, "Live Picture", y, M + half + 6);
  await drawImage(doc, lead?.docs.licence?.file, M, y + 4, half, 48);
  await drawImage(doc, lead?.docs.live?.file, M + half + 6, y + 4, half, 48);
  y += 58;

  sectionLabel(doc, 6, "Occupation Proof", y);
  await drawImage(doc, lead?.docs.occupation?.file, M, y + 4, half, 44);

  signature(doc);

  // ---- Co-passenger pages ----
  for (const person of others) {
    doc.addPage();
    header(doc, logo);
    title(doc, "Co-Passenger details");
    let py = 60;
    py = field(doc, 1, "Name", person.name, py);
    py = field(doc, 2, "Contact Number", person.phone ? `+91 ${person.phone}` : "—", py);
    sectionLabel(doc, 3, "Verification ID", py);
    await drawImage(doc, person.docs.id?.file, M, py + 8, half, 70, "Front Side");
    await drawImage(doc, person.docs.id_back?.file, M + half + 6, py + 8, half, 70, "Back Side");
    signature(doc);
  }

  return doc;
}

export async function downloadCustomerPdf(customer: PdfCustomer) {
  const doc = await buildCustomerPdf(customer);
  const safe = (customer.name || "customer").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  doc.save(`friends-car-${safe}-${customer.phone}.pdf`);
}
