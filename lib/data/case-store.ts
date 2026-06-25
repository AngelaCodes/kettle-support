import type { SupportCase, AgentActivity } from "../types";
import { seededCases } from "./seeded-cases";
import { loadRestore, schedulePersist } from "./persistence";

// In-memory case store. Seeded with realistic cases sampled from the
// e-commerce subset of the 200k customer support tickets dataset.
// Persists to .data/kettle.json across server restarts.
class CaseStore {
  private cases: SupportCase[];
  _counter: number;

  constructor() {
    const restore = loadRestore();
    if (restore?.cases && Array.isArray(restore.cases) && restore.cases.length > 0) {
      this.cases = restore.cases as SupportCase[];
      this._counter = typeof restore.caseCounter === "number" ? restore.caseCounter : 1006;
    } else {
      this.cases = [...seededCases];
      this._counter = 1006;
    }
  }

  list(): SupportCase[] {
    return [...this.cases].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  get(caseId: string): SupportCase | null {
    return this.cases.find((c) => c.caseId === caseId) ?? null;
  }

  create(c: Omit<SupportCase, "caseId" | "createdAt" | "updatedAt" | "source">): SupportCase {
    const now = new Date().toISOString();
    const caseId = `KT-CS-${this._counter++}`;
    const created: SupportCase = {
      ...c,
      caseId,
      createdAt: now,
      updatedAt: now,
      source: "live",
    };
    this.cases.unshift(created);
    schedulePersist();
    return created;
  }

  update(caseId: string, patch: Partial<SupportCase>): SupportCase | null {
    const idx = this.cases.findIndex((c) => c.caseId === caseId);
    if (idx < 0) return null;
    const updated = {
      ...this.cases[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.cases[idx] = updated;
    schedulePersist();
    return updated;
  }
}

declare global {
  var __KETTLE_CASE_STORE__: CaseStore | undefined;
}

export const caseStore =
  globalThis.__KETTLE_CASE_STORE__ ?? (globalThis.__KETTLE_CASE_STORE__ = new CaseStore());
