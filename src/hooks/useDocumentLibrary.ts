import { useCallback, useEffect, useState } from "react";
import { createDocumentRecord, type DocumentMeta, type DocumentRecord } from "@/lib/document";
import {
  deleteDocumentRecord,
  getDocumentRecord,
  listDocumentMetas,
  putDocumentRecord,
} from "@/lib/storage";

const ACTIVE_DOC_KEY = "mero.activeDocument";

function rememberActiveDocument(id: string): void {
  try {
    localStorage.setItem(ACTIVE_DOC_KEY, id);
  } catch {
    // Storage can be unavailable (private mode); the app still works in memory.
  }
}

function readRememberedDocument(): string | null {
  try {
    return localStorage.getItem(ACTIVE_DOC_KEY);
  } catch {
    return null;
  }
}

export interface DocumentLibrary {
  ready: boolean;
  error: string | null;
  docs: DocumentMeta[];
  activeDoc: DocumentRecord | null;
  createDocument: (
    input?: Partial<Pick<DocumentRecord, "title" | "content" | "pageSettings">>,
  ) => Promise<DocumentRecord>;
  saveDocument: (record: DocumentRecord) => Promise<DocumentMeta>;
  openDocument: (id: string) => Promise<DocumentRecord>;
  duplicateDocument: (id: string) => Promise<DocumentRecord>;
  removeDocument: (id: string) => Promise<void>;
}

export function useDocumentLibrary(): DocumentLibrary {
  const [docs, setDocs] = useState<DocumentMeta[]>([]);
  const [activeDoc, setActiveDoc] = useState<DocumentRecord | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        let metas = await listDocumentMetas();
        const remembered = readRememberedDocument();
        let record: DocumentRecord | undefined;

        if (remembered) {
          record = await getDocumentRecord(remembered);
        }
        if (!record && metas.length > 0) {
          record = await getDocumentRecord(metas[0].id);
        }
        if (!record) {
          const blank = createDocumentRecord();
          const meta = await putDocumentRecord(blank);
          metas = [meta];
          record = blank;
        }
        if (cancelled) return;
        rememberActiveDocument(record.id);
        setDocs(metas);
        setActiveDoc(record);
      } catch (cause) {
        if (cancelled) return;
        console.error(cause);
        setError(
          "Your browser's local database could not be opened. Check whether storage is available, then reload.",
        );
      } finally {
        if (!cancelled) setReady(true);
      }
    };

    void initialize();
    return () => {
      cancelled = true;
    };
  }, []);

  const createDocument = useCallback<DocumentLibrary["createDocument"]>(async (input) => {
    const record = createDocumentRecord(input);
    const meta = await putDocumentRecord(record);
    rememberActiveDocument(record.id);
    setDocs((previous) => [meta, ...previous.filter((item) => item.id !== meta.id)]);
    setActiveDoc(record);
    return record;
  }, []);

  const saveDocument = useCallback<DocumentLibrary["saveDocument"]>(async (record) => {
    const meta = await putDocumentRecord(record);
    setDocs((previous) => {
      if (!previous.some((item) => item.id === meta.id)) {
        return [meta, ...previous];
      }
      return previous.map((item) => (item.id === meta.id ? meta : item));
    });
    return meta;
  }, []);

  const openDocument = useCallback<DocumentLibrary["openDocument"]>(async (id) => {
    const record = await getDocumentRecord(id);
    if (!record) throw new Error("That document could not be found.");
    rememberActiveDocument(record.id);
    setActiveDoc(record);
    return record;
  }, []);

  const duplicateDocument = useCallback<DocumentLibrary["duplicateDocument"]>(async (id) => {
    const source = await getDocumentRecord(id);
    if (!source) throw new Error("That document could not be found.");
    const now = Date.now();
    const copy: DocumentRecord = {
      ...source,
      id: createDocumentRecord().id,
      title: `${source.title || "Untitled document"} copy`.slice(0, 200),
      createdAt: now,
      updatedAt: now,
    };
    const meta = await putDocumentRecord(copy);
    setDocs((previous) => [meta, ...previous]);
    return copy;
  }, []);

  const removeDocument = useCallback<DocumentLibrary["removeDocument"]>(async (id) => {
    await deleteDocumentRecord(id);
    setDocs((previous) => previous.filter((item) => item.id !== id));
  }, []);

  return {
    ready,
    error,
    docs,
    activeDoc,
    createDocument,
    saveDocument,
    openDocument,
    duplicateDocument,
    removeDocument,
  };
}
