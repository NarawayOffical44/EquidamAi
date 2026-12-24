import { createCipheriv, createDecipheriv, createPrivateKey, createPublicKey, diffieHellman, generateKeyPairSync, hkdfSync, type KeyObject, randomBytes } from "node:crypto";
import { z } from "zod";

/**
 * Lets Finno8's settings live in this public repo without being readable.
 * The server's key pair is derived from a secret it already has, so only that server can open what was sealed for it.
 * If that secret changes, run `npm run finno8:seal` again.
 */
const PKCS8_X25519 = Buffer.from("302e020100300506032b656e04220420", "hex");
const Sealed = z.object({ key: z.string(), iv: z.string(), tag: z.string(), data: z.string() });
const Settings = z.record(z.string(), z.string());

const serverKey = (secret: string) => createPrivateKey({
  key: Buffer.concat([PKCS8_X25519, Buffer.from(hkdfSync("sha256", secret, "", "finno8 sealed env key", 32))]), format: "der", type: "pkcs8",
});
const cipherKey = (privateKey: KeyObject, publicKey: KeyObject) => Buffer.from(hkdfSync("sha256", diffieHellman({ privateKey, publicKey }), "", "finno8 sealed env", 32));
const readPublic = (text: string) => createPublicKey({ key: Buffer.from(text, "base64"), format: "der", type: "spki" });
const writePublic = (key: KeyObject) => key.export({ format: "der", type: "spki" }).toString("base64");

/** Safe to publish: it can only lock settings, not open them. */
export const publicKeyFor = (secret: string) => writePublic(createPublicKey(serverKey(secret)));

export function seal(settings: Record<string, string>, serverPublicKey: string): z.infer<typeof Sealed> {
  const once = generateKeyPairSync("x25519");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", cipherKey(once.privateKey, readPublic(serverPublicKey)), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(settings), "utf8"), cipher.final()]);
  return { key: writePublic(once.publicKey), iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), data: data.toString("base64") };
}

export function open(sealed: unknown, secret: string): Record<string, string> {
  const s = Sealed.parse(sealed);
  const decipher = createDecipheriv("aes-256-gcm", cipherKey(serverKey(secret), readPublic(s.key)), Buffer.from(s.iv, "base64"), { authTagLength: 16 });
  decipher.setAuthTag(Buffer.from(s.tag, "base64"));
  return Settings.parse(JSON.parse(Buffer.concat([decipher.update(Buffer.from(s.data, "base64")), decipher.final()]).toString("utf8")));
}
