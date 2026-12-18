// Helpers for the import guide. No UI here.

/** A ZIP file starts with "PK". Clue exports come as a password-protected ZIP. */
export function looksLikeZip(name: string, text: string): boolean {
  return /\.zip$/i.test(name) || text.startsWith("PK");
}

export type GuideAppId = "clue" | "flo" | "drip" | "mensinator" | "other";

export const GUIDE_APPS: { id: GuideAppId; name: string }[] = [
  { id: "clue", name: "Clue" },
  { id: "flo", name: "Flo" },
  { id: "drip", name: "drip" },
  { id: "mensinator", name: "Mensinator" },
  { id: "other", name: "Other app or spreadsheet" },
];
