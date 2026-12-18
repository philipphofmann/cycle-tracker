// Passkey unlock through the WebAuthn PRF extension. All calls stay on the device.
// The platform authenticator (Face ID, Touch ID, screen lock) returns a secret for a salt.
// crypto.ts turns that secret into a key that wraps the data key.

import { APP_NAME } from "../brand";
import { randomBytes } from "./crypto";
import { t } from "../i18n/index.svelte";

export class PasskeyUnsupported extends Error {
  constructor() { super(t("This phone or browser cannot unlock with a passkey yet.")); }
}

export class PasskeyFailed extends Error {
  constructor() { super(t("The passkey did not unlock the app.")); }
}

export interface PasskeySecret { credId: Uint8Array; salt: Uint8Array; prf: Uint8Array }

interface PrfResults { enabled?: boolean; results?: { first?: ArrayBuffer | ArrayBufferView } }
type Creds = Pick<CredentialsContainer, "create" | "get">;

export function passkeyAvailable(): boolean {
  return typeof PublicKeyCredential !== "undefined" && typeof navigator !== "undefined" && !!navigator.credentials;
}

function bytes(b: ArrayBuffer | ArrayBufferView): Uint8Array {
  return b instanceof ArrayBuffer ? new Uint8Array(b) : new Uint8Array(b.buffer, b.byteOffset, b.byteLength).slice();
}

function prfOf(cred: Credential | null): PrfResults | null {
  const ext = (cred as PublicKeyCredential | null)?.getClientExtensionResults?.() as { prf?: PrfResults } | undefined;
  return ext?.prf ?? null;
}

/** Reads the PRF secret of a stored passkey. Throws PasskeyFailed on cancel or error. */
export async function readPasskeySecret(credId: Uint8Array, salt: Uint8Array, creds: Creds = navigator.credentials): Promise<Uint8Array> {
  let cred: Credential | null;
  try {
    cred = await creds.get({
      publicKey: {
        challenge: randomBytes(32) as BufferSource,
        rpId: location.hostname,
        allowCredentials: [{ type: "public-key", id: credId as BufferSource }],
        userVerification: "required",
        extensions: { prf: { eval: { first: salt as BufferSource } } } as AuthenticationExtensionsClientInputs,
      },
    });
  } catch { throw new PasskeyFailed(); }
  const first = prfOf(cred)?.results?.first;
  if (!first) throw new PasskeyFailed();
  return bytes(first);
}

/**
 * Creates a platform passkey and reads its PRF secret.
 * Throws PasskeyUnsupported when the browser reports no PRF. Throws PasskeyFailed on cancel.
 */
export async function createPasskeySecret(creds: Creds = navigator.credentials): Promise<PasskeySecret> {
  const salt = randomBytes(32);
  let cred: Credential | null;
  try {
    cred = await creds.create({
      publicKey: {
        challenge: randomBytes(32) as BufferSource,
        rp: { id: location.hostname, name: APP_NAME },
        user: { id: randomBytes(16) as BufferSource, name: APP_NAME, displayName: APP_NAME },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "preferred", userVerification: "required" },
        extensions: { prf: { eval: { first: salt as BufferSource } } } as AuthenticationExtensionsClientInputs,
      },
    });
  } catch (e) {
    if (e instanceof DOMException && (e.name === "NotSupportedError" || e.name === "SecurityError")) throw new PasskeyUnsupported();
    throw new PasskeyFailed();
  }
  if (!cred) throw new PasskeyFailed();
  const prf = prfOf(cred);
  if (!prf || (!prf.enabled && !prf.results?.first)) throw new PasskeyUnsupported();
  const credId = bytes((cred as PublicKeyCredential).rawId);
  // Some browsers return the secret only on a later get call.
  const secret = prf.results?.first ? bytes(prf.results.first) : await readPasskeySecret(credId, salt, creds);
  return { credId, salt, prf: secret };
}
