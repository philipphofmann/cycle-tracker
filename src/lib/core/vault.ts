// Encrypted record store on IndexedDB.
// Records are encrypted before a transaction opens, because an await on WebCrypto
// inside an IndexedDB transaction lets the transaction commit early.

import {
  deriveKey, exportRaw, generateDataKey, importRaw, openJSON, randomBytes, sealJSON, unwrapKey, wrapKey,
  PBKDF2_ITERATIONS, type Sealed,
} from "./crypto";

const DB_NAME = "cycle-app";
const DB_VERSION = 1;

interface VaultMeta {
  version: 1;
  locked: boolean;
  /** Present when locked is false. */
  rawKey?: Uint8Array;
  /** Present when locked is true. */
  wrapped?: Sealed;
  salt?: Uint8Array;
  iterations?: number;
  /** Second wrapping of the data key. The key comes from a passkey PRF. */
  passkey?: { credId: Uint8Array; salt: Uint8Array; wrapped: Sealed };
}

export type VaultState = "new" | "locked" | "unlocked";

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); });
}

export function openDB(name = DB_NAME): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(name, DB_VERSION);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta");
      if (!db.objectStoreNames.contains("records")) db.createObjectStore("records");
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

export class WrongPassphrase extends Error {
  constructor() { super("Wrong passphrase"); }
}

export class WrongPasskey extends Error {
  constructor() { super("Wrong passkey"); }
}

export class Vault {
  private key: CryptoKey | null = null;
  private meta: VaultMeta | null = null;
  private constructor(private db: IDBDatabase) {}

  static async open(name?: string): Promise<Vault> {
    const v = new Vault(await openDB(name));
    v.meta = (await req(v.db.transaction("meta").objectStore("meta").get("vault"))) ?? null;
    if (v.meta && !v.meta.locked && v.meta.rawKey) v.key = await importRaw(v.meta.rawKey);
    return v;
  }

  get state(): VaultState {
    if (!this.meta) return "new";
    return this.key ? "unlocked" : "locked";
  }

  get hasPassphrase(): boolean { return !!this.meta?.locked; }

  /** Credential id and PRF salt of the stored passkey, or null. */
  get passkey(): { credId: Uint8Array; salt: Uint8Array } | null {
    const p = this.meta?.passkey;
    return p && this.meta?.locked ? { credId: p.credId, salt: p.salt } : null;
  }

  /** Opens the vault with the key from a passkey. Throws when the key does not fit. */
  async unlockWithKey(kek: CryptoKey): Promise<void> {
    const p = this.meta?.passkey;
    if (!this.meta?.locked || !p) throw new Error("No passkey");
    try { this.key = await unwrapKey(p.wrapped, kek); } catch { throw new WrongPasskey(); }
  }

  /** Stores a passkey wrapping. The vault must be unlocked and have a passphrase. */
  async setPasskey(kek: CryptoKey, credId: Uint8Array, salt: Uint8Array): Promise<void> {
    const key = this.requireKey();
    if (!this.meta?.locked) throw new Error("A passphrase is needed first");
    await this.writeMeta({ ...this.meta, passkey: { credId, salt, wrapped: await wrapKey(key, kek) } });
  }

  async removePasskey(): Promise<void> {
    if (!this.meta?.passkey) return;
    const { passkey: _, ...rest } = this.meta;
    await this.writeMeta(rest);
  }

  /** Creates the data key. A passphrase is optional. */
  async create(passphrase?: string): Promise<void> {
    if (this.meta) throw new Error("Vault exists");
    this.key = await generateDataKey();
    await this.writeMeta(await this.metaFor(passphrase));
  }

  async unlock(passphrase: string): Promise<void> {
    const m = this.meta;
    if (!m?.locked || !m.wrapped || !m.salt) return;
    const kek = await deriveKey(passphrase, m.salt, m.iterations);
    try { this.key = await unwrapKey(m.wrapped, kek); } catch { throw new WrongPassphrase(); }
  }

  lock(): void { if (this.meta?.locked) this.key = null; }

  /** Sets, changes or removes the passphrase. The data key stays the same. */
  async setPassphrase(passphrase: string | null): Promise<void> {
    await this.writeMeta(await this.metaFor(passphrase ?? undefined));
  }

  async getAll<T>(): Promise<Map<string, T>> {
    const k = this.requireKey();
    const tx = this.db.transaction("records");
    const store = tx.objectStore("records");
    const [keys, vals] = await Promise.all([req(store.getAllKeys()), req(store.getAll())]);
    const out = new Map<string, T>();
    for (let i = 0; i < keys.length; i++) out.set(String(keys[i]), await openJSON<T>(k, vals[i] as Sealed));
    return out;
  }

  async put(id: string, value: unknown): Promise<void> {
    await this.putMany([[id, value]]);
  }

  async putMany(items: [string, unknown][]): Promise<void> {
    const k = this.requireKey();
    const sealed = await Promise.all(items.map(async ([id, v]) => [id, await sealJSON(k, v)] as const));
    const tx = this.db.transaction("records", "readwrite");
    const store = tx.objectStore("records");
    for (const [id, s] of sealed) store.put(s, id);
    await done(tx);
  }

  async delete(id: string): Promise<void> {
    const tx = this.db.transaction("records", "readwrite");
    tx.objectStore("records").delete(id);
    await done(tx);
  }

  /** Removes every record and the key. The vault returns to the "new" state. */
  async wipe(): Promise<void> {
    const tx = this.db.transaction(["records", "meta"], "readwrite");
    tx.objectStore("records").clear();
    tx.objectStore("meta").clear();
    await done(tx);
    this.meta = null;
    this.key = null;
  }

  close(): void { this.db.close(); }

  private requireKey(): CryptoKey {
    if (!this.key) throw new Error("Vault is locked");
    return this.key;
  }

  private async metaFor(passphrase?: string): Promise<VaultMeta> {
    const key = this.requireKey();
    if (!passphrase) return { version: 1, locked: false, rawKey: await exportRaw(key) };
    const salt = randomBytes(16);
    const kek = await deriveKey(passphrase, salt, PBKDF2_ITERATIONS);
    return { version: 1, locked: true, wrapped: await wrapKey(key, kek), salt, iterations: PBKDF2_ITERATIONS };
  }

  private async writeMeta(m: VaultMeta): Promise<void> {
    const tx = this.db.transaction("meta", "readwrite");
    tx.objectStore("meta").put(m, "vault");
    await done(tx);
    this.meta = m;
  }
}
