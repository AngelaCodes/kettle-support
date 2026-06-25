// JSON-file persistence layer.
//
// On import this module reads .data/kettle.json (if it exists) and seeds
// globalThis slots BEFORE the store classes initialize. That way each store
// constructor can detect a pre-seeded `globalThis.__KETTLE_RESTORE_*__`
// payload and restore from it instead of using its hardcoded seed data.
//
// Stores call `schedulePersist()` after every mutation. We debounce 250ms
// so a burst of writes coalesces into one disk write. Writes are atomic:
// tmp file → rename. No new dependencies.

import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "kettle.json");
const TMP_FILE = path.join(DATA_DIR, "kettle.json.tmp");

export interface PersistedSnapshot {
  version: 1;
  cases?: unknown[];
  conversations?: unknown[];
  agents?: unknown[];
  knowledge?: unknown[];
  caseCounter?: number;
  agentCounter?: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __KETTLE_PERSIST_LOADED__: boolean | undefined;
  // eslint-disable-next-line no-var
  var __KETTLE_RESTORE__: PersistedSnapshot | null | undefined;
  // eslint-disable-next-line no-var
  var __KETTLE_PERSIST_TIMER__: ReturnType<typeof setTimeout> | undefined;
}

function ensureDir() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch {
    // ignore — read-only fs etc.
  }
}

function readSnapshot(): PersistedSnapshot | null {
  try {
    if (!fs.existsSync(DATA_FILE)) return null;
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as PersistedSnapshot;
    if (parsed?.version !== 1) return null;
    return parsed;
  } catch (err) {
    console.warn("[persist] failed to read snapshot:", (err as Error).message);
    return null;
  }
}

function writeSnapshot(snapshot: PersistedSnapshot) {
  try {
    ensureDir();
    fs.writeFileSync(TMP_FILE, JSON.stringify(snapshot, null, 2), "utf8");
    fs.renameSync(TMP_FILE, DATA_FILE);
  } catch (err) {
    // Vercel / read-only filesystems will land here. Fail soft.
    console.warn("[persist] failed to write snapshot:", (err as Error).message);
  }
}

// Build a snapshot from the live stores. Pulled lazily to avoid an import
// cycle — the store files import this module to call schedulePersist().
function buildSnapshot(): PersistedSnapshot {
  // The stores expose themselves on globalThis under known keys.
  const caseStore = (globalThis as any).__KETTLE_CASE_STORE__;
  const convStore = (globalThis as any).__KETTLE_CONVERSATIONS__;
  const agentStore = (globalThis as any).__KETTLE_AGENTS__;
  const kbStore = (globalThis as any).__KETTLE_KB__;

  return {
    version: 1,
    cases: caseStore?.list?.() ?? [],
    conversations: convStore?.list?.() ?? [],
    agents: agentStore?.list?.() ?? [],
    knowledge: kbStore?.list?.() ?? [],
    caseCounter: caseStore?._counter,
    agentCounter: agentStore?._counter,
  };
}

export function schedulePersist() {
  if (globalThis.__KETTLE_PERSIST_TIMER__) {
    clearTimeout(globalThis.__KETTLE_PERSIST_TIMER__);
  }
  globalThis.__KETTLE_PERSIST_TIMER__ = setTimeout(() => {
    globalThis.__KETTLE_PERSIST_TIMER__ = undefined;
    writeSnapshot(buildSnapshot());
  }, 250);
}

// Load and expose the restore payload exactly once per process so each
// store can pick out its own slice.
export function loadRestore(): PersistedSnapshot | null {
  if (globalThis.__KETTLE_PERSIST_LOADED__) {
    return globalThis.__KETTLE_RESTORE__ ?? null;
  }
  globalThis.__KETTLE_PERSIST_LOADED__ = true;
  const snap = readSnapshot();
  globalThis.__KETTLE_RESTORE__ = snap;
  return snap;
}

// Eagerly load so stores see the restore payload during their first import.
loadRestore();
