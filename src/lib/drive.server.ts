/**
 * Google Drive storage for customer documents.
 * Files are uploaded to the connected Google account (Google One) through the
 * Lovable connector gateway; the database only stores a `drive:<fileId>` pointer.
 */

const GATEWAY = "https://connector-gateway.lovable.dev/google_drive";
const FOLDER_NAME = "Friends Car — Customer Documents";

export const DRIVE_PREFIX = "drive:";

function headers(extra: Record<string, string> = {}) {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["GOOGLE_DRIVE_API_KEY"];
  if (!lovableKey || !connectionKey) throw new Error("Google Drive is not connected");
  return {
    Authorization: `Bearer ${lovableKey}`,
    "X-Connection-Api-Key": connectionKey,
    ...extra,
  };
}

async function ok(res: Response, what: string) {
  if (!res.ok) {
    const body = await res.text();
    console.error(`Drive ${what} failed [${res.status}]: ${body}`);
    throw new Error(`Drive ${what} failed [${res.status}]: ${body}`);
  }
  return res;
}

const folderIdCache = new Map<string, string>();

async function findOrCreateFolder(name: string, parent?: string): Promise<string> {
  const cacheKey = `${parent ?? "root"}/${name}`;
  const cached = folderIdCache.get(cacheKey);
  if (cached) return cached;

  const clauses = [
    "mimeType='application/vnd.google-apps.folder'",
    `name='${name.replace(/'/g, "\\'")}'`,
    "trashed=false",
    ...(parent ? [`'${parent}' in parents`] : []),
  ];
  const q = encodeURIComponent(clauses.join(" and "));
  const res = await ok(
    await fetch(`${GATEWAY}/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=1`, { headers: headers() }),
    "folder lookup",
  );
  const found = (await res.json()) as { files?: { id: string }[] };
  if (found.files?.length) {
    folderIdCache.set(cacheKey, found.files[0]!.id);
    return found.files[0]!.id;
  }
  const created = await ok(
    await fetch(`${GATEWAY}/drive/v3/files?fields=id`, {
      method: "POST",
      headers: headers({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        name,
        mimeType: "application/vnd.google-apps.folder",
        ...(parent ? { parents: [parent] } : {}),
      }),
    }),
    "folder create",
  );
  const folder = (await created.json()) as { id: string };
  folderIdCache.set(cacheKey, folder.id);
  return folder.id;
}

async function getFolderId(customerFolder?: string): Promise<string> {
  const root = await findOrCreateFolder(FOLDER_NAME);
  if (!customerFolder) return root;
  return findOrCreateFolder(customerFolder.replace(/[\\/]/g, "-").slice(0, 90), root);
}

function parseDataUrl(dataUrl: string): { mime: string; bytes: Uint8Array } {
  const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(dataUrl);
  if (!match) throw new Error("Invalid file data");
  const mime = match[1] || "application/octet-stream";
  const raw = match[3] ?? "";
  const bin = match[2]
    ? Buffer.from(raw, "base64")
    : Buffer.from(decodeURIComponent(raw), "binary");
  return { mime, bytes: new Uint8Array(bin) };
}

/** Upload a data-URL document to Drive; returns a `drive:<fileId>` pointer. */
export async function uploadDocumentToDrive(
  dataUrl: string,
  name: string,
  customerFolder?: string,
): Promise<string> {
  const { mime, bytes } = parseDataUrl(dataUrl);
  const parent = await getFolderId(customerFolder);

  const boundary = `fc${Math.random().toString(36).slice(2)}`;
  const meta = JSON.stringify({ name, parents: [parent] });
  const head = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: ${mime}\r\n\r\n`;
  const tail = `\r\n--${boundary}--\r\n`;
  const body = new Uint8Array(
    Buffer.concat([Buffer.from(head, "utf8"), Buffer.from(bytes), Buffer.from(tail, "utf8")]),
  );

  const res = await ok(
    await fetch(`${GATEWAY}/upload/drive/v3/files?uploadType=multipart&fields=id`, {
      method: "POST",
      headers: headers({ "Content-Type": `multipart/related; boundary=${boundary}` }),
      body,
    }),
    "upload",
  );
  const file = (await res.json()) as { id: string };
  return `${DRIVE_PREFIX}${file.id}`;
}

/** Stream a Drive file straight through (used by the /api/drive/$id route). */
export async function fetchDriveFile(fileId: string): Promise<Response> {
  return fetch(`${GATEWAY}/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`, {
    headers: headers(),
  });
}


/** Download a Drive-stored document back into a data URL for viewing / PDFs. */
export async function fetchDriveDataUrl(pointer: string): Promise<string | null> {
  const id = pointer.slice(DRIVE_PREFIX.length);
  if (!id) return null;
  try {
    const res = await ok(
      await fetch(`${GATEWAY}/drive/v3/files/${encodeURIComponent(id)}?alt=media`, {
        headers: headers(),
      }),
      "download",
    );
    const mime = res.headers.get("content-type") ?? "application/octet-stream";
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${mime};base64,${buf.toString("base64")}`;
  } catch (err) {
    console.error("Drive download failed", err);
    return null;
  }
}

/** Best-effort delete of a Drive-stored document. */
export async function deleteDriveFile(pointer: string): Promise<void> {
  const id = pointer.slice(DRIVE_PREFIX.length);
  if (!id) return;
  try {
    await fetch(`${GATEWAY}/drive/v3/files/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: headers(),
    });
  } catch (err) {
    console.error("Drive delete failed", err);
  }
}

import type { PersonDto } from "@/lib/people-shared";

/** Replace `drive:<id>` pointers with viewable data URLs. */
export async function resolvePeopleDocs(people: PersonDto[]): Promise<PersonDto[]> {
  return Promise.all(
    people.map(async (p) => {
      const entries = await Promise.all(
        Object.entries(p.docs).map(async ([key, entry]) => {
          if (entry.file?.startsWith(DRIVE_PREFIX)) {
            const file = await fetchDriveDataUrl(entry.file);
            return [key, { ...entry, file: file ?? undefined }] as const;
          }
          return [key, entry] as const;
        }),
      );
      return { ...p, docs: Object.fromEntries(entries) as PersonDto["docs"] };
    }),
  );
}
