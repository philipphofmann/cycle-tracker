// File export and import helpers. No network. Shares through the system sheet when it can, else downloads.

export type SaveResult = "shared" | "downloaded" | "cancelled";

export async function saveFile(name: string, text: string, mime: string): Promise<SaveResult> {
  const file = new File([text], name, { type: mime });
  if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
      // Any other share failure falls back to a download.
    }
  }
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "downloaded";
}

export function readFileText(file: File): Promise<string> {
  return file.text();
}
