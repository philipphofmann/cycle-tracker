import { describe, expect, it, vi } from "vitest";
import { createPasskeySecret, PasskeyFailed, PasskeyUnsupported, readPasskeySecret } from "./passkey";
import { deriveKeyFromPrf, generateDataKey, unwrapKey, wrapKey, exportRaw } from "./crypto";

vi.stubGlobal("location", { hostname: "example.test" });

function fakeCreds(opts: { prf?: "none" | "enabled" | "results"; failGet?: boolean } = {}) {
  const secret = new Uint8Array(32).fill(7);
  const rawId = new Uint8Array([1, 2, 3, 4]).buffer;
  let createArgs: any;
  const creds = {
    async create(o: any) {
      createArgs = o;
      const prf = opts.prf ?? "results";
      return { rawId, getClientExtensionResults: () => (prf === "none" ? {} : prf === "enabled" ? { prf: { enabled: true } } : { prf: { enabled: true, results: { first: secret.buffer } } }) };
    },
    async get(o: any) {
      if (opts.failGet) throw new DOMException("cancel", "NotAllowedError");
      expect(o.publicKey.allowCredentials[0].id).toBeInstanceOf(Uint8Array);
      return { getClientExtensionResults: () => ({ prf: { results: { first: secret.buffer } } }) };
    },
  };
  return { creds: creds as unknown as CredentialsContainer, secret, args: () => createArgs };
}

describe("passkey", () => {
  it("creates with the PRF extension and no user name", async () => {
    const f = fakeCreds();
    const r = await createPasskeySecret(f.creds);
    expect(r.prf).toEqual(f.secret);
    expect(r.credId).toEqual(new Uint8Array([1, 2, 3, 4]));
    const pk = f.args().publicKey;
    expect(pk.rp.id).toBe("example.test");
    expect(pk.authenticatorSelection.userVerification).toBe("required");
    expect(pk.authenticatorSelection.residentKey).toBe("preferred");
    expect(pk.extensions.prf.eval.first).toBeInstanceOf(Uint8Array);
  });

  it("reads the secret with a second call when create returns only enabled", async () => {
    const f = fakeCreds({ prf: "enabled" });
    expect((await createPasskeySecret(f.creds)).prf).toEqual(f.secret);
  });

  it("reports missing PRF support", async () => {
    await expect(createPasskeySecret(fakeCreds({ prf: "none" }).creds)).rejects.toBeInstanceOf(PasskeyUnsupported);
  });

  it("fails cleanly when the user cancels", async () => {
    await expect(readPasskeySecret(new Uint8Array(4), new Uint8Array(32), fakeCreds({ failGet: true }).creds)).rejects.toBeInstanceOf(PasskeyFailed);
  });

  it("wraps and unwraps the data key with the HKDF key", async () => {
    const salt = new Uint8Array(32).fill(1), prf = new Uint8Array(32).fill(2);
    const dk = await generateDataKey();
    const sealed = await wrapKey(dk, await deriveKeyFromPrf(prf, salt));
    const back = await unwrapKey(sealed, await deriveKeyFromPrf(prf, salt));
    expect(await exportRaw(back)).toEqual(await exportRaw(dk));
    await expect(unwrapKey(sealed, await deriveKeyFromPrf(new Uint8Array(32).fill(3), salt))).rejects.toThrow();
  });
});
