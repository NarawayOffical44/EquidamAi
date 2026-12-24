import { getFinno8 } from "@/finno8/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Hands /finno8/api/* to the Finno8 API. */
async function handler(req: Request) {
  try {
    const app = await getFinno8();
    const url = new URL(req.url);
    const headers = Object.fromEntries(req.headers);
    delete headers["content-length"];
    delete headers["transfer-encoding"];
    const body = req.method === "GET" ? undefined : await req.text();
    const res = await app.inject({
      method: req.method as "GET", url: url.pathname.replace(/^\/finno8\/api/, "") + url.search, headers, ...(body && { payload: body }),
      // Cloudflare is in front; the last forwarded address is the one our own proxy added.
      remoteAddress: headers["cf-connecting-ip"] ?? headers["x-forwarded-for"]?.split(",").at(-1)?.trim() ?? "127.0.0.1",
    });
    const out = new Headers();
    for (const k of ["content-type", "cache-control", "retry-after", "set-auth-token", "etag", "x-content-type-options"]) if (res.headers[k]) out.set(k, String(res.headers[k]));
    return new Response(res.statusCode === 204 || res.statusCode === 304 ? null : new Uint8Array(res.rawPayload), { status: res.statusCode, headers: out });
  } catch (e) {
    console.error("finno8_api_error", e);
    return Response.json({ error: "Something went wrong" }, { status: 503 });
  }
}
export { handler as GET, handler as POST, handler as PUT, handler as DELETE };
