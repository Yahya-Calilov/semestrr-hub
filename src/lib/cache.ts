"use client";

import { IDB_NAME, IDB_STORE, LS_LAST_ACTIVITY, LS_WORKSPACE } from "./constants";
import type { Workspace } from "./types";

/* ============================================================
   Offline keş — IndexedDB (əsas) + localStorage (fallback)
   Son açılan fənn/qeyd/cədvəl üçün sürətli oxuma.
   ============================================================ */

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDB(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

export async function saveWorkspaceCache(ws: Workspace): Promise<void> {
  // localStorage fallback — həmişə yazılır (kiçik həcm).
  try {
    window.localStorage.setItem(LS_WORKSPACE, JSON.stringify(ws));
  } catch {
    /* kvota xətası — sükutla keç */
  }
  const db = await openDB();
  if (!db) return;
  try {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).put(ws, "current");
  } catch {
    /* keç */
  }
}

export async function loadWorkspaceCache(): Promise<Workspace | null> {
  const db = await openDB();
  if (db) {
    try {
      const value = await new Promise<Workspace | null>((resolve) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get("current");
        req.onsuccess = () => resolve((req.result as Workspace) || null);
        req.onerror = () => resolve(null);
      });
      if (value) return value;
    } catch {
      /* keç */
    }
  }
  try {
    const raw = window.localStorage.getItem(LS_WORKSPACE);
    if (raw) return JSON.parse(raw) as Workspace;
  } catch {
    /* keç */
  }
  return null;
}

export async function clearWorkspaceCache(): Promise<void> {
  try {
    window.localStorage.removeItem(LS_WORKSPACE);
    window.localStorage.removeItem(LS_LAST_ACTIVITY);
  } catch {
    /* keç */
  }
  const db = await openDB();
  if (!db) return;
  try {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).delete("current");
  } catch {
    /* keç */
  }
}

export function readLastActivity(): string | null {
  try {
    return window.localStorage.getItem(LS_LAST_ACTIVITY);
  } catch {
    return null;
  }
}

export function writeLastActivity(iso: string): void {
  try {
    window.localStorage.setItem(LS_LAST_ACTIVITY, iso);
  } catch {
    /* keç */
  }
}
