// Shared constants and small helpers (code-standards → MATCH_THRESHOLD).

// A job scoring at or above this is a "High Match"; below it, a "Low Match".
// Import it everywhere the threshold is needed — never hardcode 70.
export const MATCH_THRESHOLD = 70;
