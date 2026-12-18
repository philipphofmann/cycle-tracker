/** German strings. Each area has its own file. Keys are the exact English text. */
import { core } from "./core";
import { insights } from "./insights";
import { settings } from "./settings";
import { log } from "./log";

export const de: Record<string, string> = { ...core, ...insights, ...settings, ...log };
