import { type DBSchema, type IDBPDatabase, openDB } from "idb";
import {
  type DocumentMeta,
  type DocumentRecord,
  emptyDocumentContent,
  isTiptapDocument,
  metaFromRecord,
  normalizePageSettings,
} from "./document";

interface MeroDatabase extends DBSchema {
  documents: {
    key: string;
    value: DocumentRecord;
  };
  meta: {
    key: string;
    value: DocumentMeta;
  };
}

const DB_NAME = "mero-document";
const DB_VERSION = 1;
let dbPromise: Promise<IDBPDatabase<MeroDatabase>> | null = null;

function getDatabase(): Promise<IDBPDatabase<MeroDatabase>> {
  if (!dbPromise) {
    dbPromise = openDB<MeroDatabase>(DB_NAME, DB_VERSION, {
      upgrade(database) {
        if (!database.objectStoreNames.contains("documents")) {
          database.createObjectStore("documents", { keyPath: "id" });
        }
        if (!database.objectStoreNames.contains("meta")) {
          database.createObjectStore("meta", { keyPath: "id" });
        }
      },
      blocked() {
        console.warn("Mero Document database upgrade is blocked by another tab.");
      },
    }).catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

function normalizeRecord(raw: unknown, fallbackId: string): DocumentRecord {
  const candidate = (raw ?? {}) as Partial<DocumentRecord>;
  const now = Date.now();
  const content = isTiptapDocument(candidate.content) ? candidate.content : emptyDocumentContent();
  const title =
    typeof candidate.title === "string" && candidate.title.trim()
      ? candidate.title.trim().slice(0, 200)
      : "Untitled document";
  return {
    id: typeof candidate.id === "string" && candidate.id ? candidate.id : fallbackId,
    title,
    content,
    pageSettings: normalizePageSettings(candidate.pageSettings),
    createdAt: typeof candidate.createdAt === "number" ? candidate.createdAt : now,
    updatedAt: typeof candidate.updatedAt === "number" ? candidate.updatedAt : now,
  };
}

export async function listDocumentMetas(): Promise<DocumentMeta[]> {
  const database = await getDatabase();
  const metas = await database.getAll("meta");
  return metas.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getDocumentRecord(id: string): Promise<DocumentRecord | undefined> {
  const database = await getDatabase();
  const raw = await database.get("documents", id);
  if (!raw) return undefined;
  return normalizeRecord(raw, id);
}

export async function putDocumentRecord(record: DocumentRecord): Promise<DocumentMeta> {
  const database = await getDatabase();
  const meta = metaFromRecord(record);
  const transaction = database.transaction(["documents", "meta"], "readwrite");
  await Promise.all([
    transaction.objectStore("documents").put(record),
    transaction.objectStore("meta").put(meta),
    transaction.done,
  ]);
  return meta;
}

export async function deleteDocumentRecord(id: string): Promise<void> {
  const database = await getDatabase();
  const transaction = database.transaction(["documents", "meta"], "readwrite");
  await Promise.all([
    transaction.objectStore("documents").delete(id),
    transaction.objectStore("meta").delete(id),
    transaction.done,
  ]);
}

export async function getStorageEstimate(): Promise<{ usage?: number; quota?: number }> {
  if (typeof navigator === "undefined" || !navigator.storage?.estimate) return {};
  try {
    const estimate = await navigator.storage.estimate();
    return { usage: estimate.usage, quota: estimate.quota };
  } catch {
    return {};
  }
}

/** Remove every saved document. Used from the library's danger-zone action. */
export async function clearAllDocuments(): Promise<void> {
  const database = await getDatabase();
  const transaction = database.transaction(["documents", "meta"], "readwrite");
  await Promise.all([
    transaction.objectStore("documents").clear(),
    transaction.objectStore("meta").clear(),
    transaction.done,
  ]);
}
