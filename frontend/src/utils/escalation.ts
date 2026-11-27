import type { EscalationLevel } from "../types/dashboard";

/** The call-out hierarchy the IVR walks down until someone accepts. Mirrors
 * backend/app/services/escalation.py. */
export const ESCALATION_LEVELS: { level: EscalationLevel; role: string }[] = [
  { level: 1, role: "Primary engineer" },
  { level: 2, role: "Secondary engineer" },
  { level: 3, role: "Team lead" },
  { level: 4, role: "Group manager" },
];

export function roleForLevel(level: EscalationLevel): string {
  return ESCALATION_LEVELS[level - 1].role;
}
