import { createHash } from "node:crypto";
import { z } from "zod";

/** Pictures in posts and profile photos. The database keeps only their address. */
export type Images = { save: (postId: string, webpBase64: string) => Promise<string>; remove: (postId: string) => Promise<void> };

/** Every Finno8 picture lives in this Cloudinary folder, and nothing outside it is touched. */
const FOLDER = "IPO_Social_Network";
/** The only way to name a picture. The key can reach the whole Cloudinary account, so anything but a post id, such as "../other", is refused. */
const pathOf = (postId: string) => `${FOLDER}/${z.uuid().parse(postId)}`;

/** The id a saved profile photo was stored under, read back from its address. */
export const photoId = (address?: string | null) => address?.match(/^https:\/\/res\.cloudinary\.com\/.+\/([0-9a-f-]{36})\.webp$/)?.[1];

/** Cloudinary's request signature: the parameters in alphabetical order followed by the secret. */
export const sign = (params: Record<string, string>, secret: string) =>
  createHash("sha1").update(Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&") + secret).digest("hex");

export function cloudinary(o: { cloud: string; key: string; secret: string }, request: typeof fetch = fetch): Images {
  const call = async (action: "upload" | "destroy", params: Record<string, string>, file?: string) => {
    const signed = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
    const form = new FormData();
    for (const [k, v] of Object.entries({ ...signed, api_key: o.key, signature: sign(signed, o.secret) })) form.set(k, v);
    if (file) form.set("file", file);
    const res = await request(`https://api.cloudinary.com/v1_1/${encodeURIComponent(o.cloud)}/image/${action}`, { method: "POST", body: form, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`Cloudinary ${action} failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
    return res.json();
  };
  return {
    // overwrite=false: a retried upload keeps the first picture.
    save: async (postId, webp) => z.object({ secure_url: z.url({ protocol: /^https$/ }).includes(`/${pathOf(postId)}.`) }).parse(await call("upload",
      { public_id: pathOf(postId), asset_folder: FOLDER, overwrite: "false", allowed_formats: "webp" }, `data:image/webp;base64,${webp}`)).secure_url,
    remove: async (postId) => {
      const { result } = z.object({ result: z.string() }).parse(await call("destroy", { public_id: pathOf(postId), invalidate: "true" }));
      if (result !== "ok" && result !== "not found") throw new Error(`Cloudinary destroy failed: ${result}`);
    },
  };
}
