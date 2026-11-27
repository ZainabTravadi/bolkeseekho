import raw from "../data/seed_class.json";
import type { ClassSession } from "./teacher";

// Keep samples immutable and entirely separate from the live session store.
export function demoClass():ClassSession[] { return structuredClone(raw) as ClassSession[]; }
