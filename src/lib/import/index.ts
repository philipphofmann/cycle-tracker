// Importers for other apps. Each source has its own file. The file content is untrusted data.
// Nothing is evaluated. JSON goes through JSON.parse and CSV through a small reader.
import type { AppData } from "../core/backup";
import { parseClue } from "./clue";
import { parseDrip } from "./drip";
import { parseFlo } from "./flo";
import { parseGenericCsv } from "./generic";
import { parseMensinator } from "./mensinator";
import { t } from "../i18n/index.svelte";
import { MAX_FILE_CHARS } from "./shared";

export interface ForeignImport {
  /** Name of the source app, shown to the user. */
  source: string;
  data: Pick<AppData, "days" | "customTags">;
  /** Notes about data the importer left out, shown as a short note. */
  skipped: string[];
  /** Number of rows skipped because the date was invalid or missing. */
  skippedRows: number;
}

export class ImportTooLargeError extends Error {
  constructor() { super(t("The file is larger than 20 MB.")); }
}

/** Returns null when no importer recognizes the file. Throws ImportTooLargeError above 20 MB. */
export async function parseForeign(_name: string, text: string): Promise<ForeignImport | null> {
  if (typeof text !== "string" || text.length > MAX_FILE_CHARS) throw new ImportTooLargeError();
  const body = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const lead = body.trimStart()[0];
  if (lead === "{" || lead === "[") {
    let parsed: unknown;
    try { parsed = JSON.parse(body); } catch { return null; }
    return parseMensinator(parsed) ?? parseFlo(parsed) ?? parseClue(parsed);
  }
  return parseDrip(body) ?? parseGenericCsv(body);
}
