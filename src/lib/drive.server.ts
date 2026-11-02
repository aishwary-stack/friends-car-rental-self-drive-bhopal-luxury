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

const inflight = new Map<string, Promise<string>>();
async function getFolderId(customerFolder?: string): Promise<string> {
  // Share one lookup between parallel uploads so duplicate folders aren't created.
  const key = customerFolder ?? "";
  let pending = inflight.get(key);
  if (!pending) {
    pending = getFolderIdUncached(customerFolder).finally(() => inflight.delete(key));
    inflight.set(key, pending);
  }
  return pending;
}

async function getFolderIdUncached(customerFolder?: string): Promise<string> {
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
export type UploadPolicy = { types: RegExp; maxBytes: number };

/** Identity documents: images or PDF, up to 10 MB. */
export const DOCUMENT_POLICY: UploadPolicy = {
  types: /^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/i,
  maxBytes: 10 * 1024 * 1024,
};
/** Odometer photos: images up to 10 MB. */
export const PHOTO_POLICY: UploadPolicy = {
  types: /^image\/(jpeg|png|webp|heic|heif)$/i,
  maxBytes: 10 * 1024 * 1024,
};
/** Car walk-around videos: up to 80 MB. */
export const VIDEO_POLICY: UploadPolicy = {
  types: /^video\/(mp4|webm|quicktime|x-m4v|3gpp)$/i,
  maxBytes: 80 * 1024 * 1024,
};

export async function uploadDocumentToDrive(
  dataUrl: string,
  name: string,
  customerFolder: string | undefined,
  policy: UploadPolicy,
): Promise<string> {
  // Cheap pre-check on encoded length before decoding.
  if (dataUrl.length > Math.ceil(policy.maxBytes * 1.37) + 200) throw new Error("File is too large.");
  const { mime, bytes } = parseDataUrl(dataUrl);
  if (!policy.types.test(mime)) throw new Error("This file type is not allowed.");
  if (bytes.byteLength > policy.maxBytes) throw new Error("File is too large.");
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

/**
 * One-off maintenance helper: move documents that still sit in the root
 * "Friends Car — Customer Documents" folder into per-customer subfolders,
 * using the `<phone>-<name>-<key>-<ts>` naming of the legacy uploads.
 */
export async function organiseLegacyDriveFiles(): Promise<{ moved: number; skipped: number }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: customers } = await supabaseAdmin.from("customers").select("phone, name");
  const nameByPhone = new Map<string, string>(
    (customers ?? []).map((c) => [String(c.phone), String(c.name ?? "")]),
  );

  const root = await findOrCreateFolder(FOLDER_NAME);
  let moved = 0;
  let skipped = 0;
  let pageToken: string | undefined;

  do {
    const q = encodeURIComponent(`'${root}' in parents and trashed=false`);
    const res = await ok(
      await fetch(
        `${GATEWAY}/drive/v3/files?q=${q}&fields=nextPageToken,files(id,name,mimeType)&pageSize=100${
          pageToken ? `&pageToken=${pageToken}` : ""
        }`,
        { headers: headers() },
      ),
      "list",
    );
    const page = (await res.json()) as {
      nextPageToken?: string;
      files?: { id: string; name: string; mimeType: string }[];
    };
    pageToken = page.nextPageToken;

    for (const file of page.files ?? []) {
      if (file.mimeType === "application/vnd.google-apps.folder") continue;
      const phone = /^(\d{10})-/.exec(file.name)?.[1];
      if (!phone) {
        skipped++;
        continue;
      }
      const label = `${nameByPhone.get(phone) || phone} (${phone})`;
      const target = await findOrCreateFolder(label.replace(/[\\/]/g, "-").slice(0, 90), root);
      await ok(
        await fetch(
          `${GATEWAY}/drive/v3/files/${file.id}?addParents=${target}&removeParents=${root}&fields=id`,
          { method: "PATCH", headers: headers({ "Content-Type": "application/json" }), body: "{}" },
        ),
        "move",
      );
      moved++;
    }
  } while (pageToken);

  return { moved, skipped };
}
