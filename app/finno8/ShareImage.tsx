import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
const file = (path: string) => readFile(/*turbopackIgnore: true*/ join(process.cwd(), path));
const png = (bytes: Buffer) => `data:image/png;base64,${bytes.toString("base64")}`;
let shared: Promise<[Buffer, Buffer, Buffer]> | undefined;

/** The dark picture shown when a link is shared: a logo and name on top, then the content, then IPO Bell. */
export async function shareImage({ logo, title, note, children }: { logo?: Buffer; title: string; note?: string; children: React.ReactNode }) {
  const [regular, bold, icon] = await (shared ??= Promise.all([file("finno8/fonts/inter-400.ttf"), file("finno8/fonts/inter-700.ttf"), file("public/finno8/icon.png")]));
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#000", color: "#fff", padding: 64, fontFamily: "Inter" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a picture, not shown on a page */}
        {logo && <img src={png(logo)} alt="" width={104} height={104} style={{ borderRadius: 24, background: "#fff", padding: 8, objectFit: "contain" }} />}
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ fontSize: title.length > 28 ? 46 : 60, fontWeight: 700, letterSpacing: -1.5 }}>{title}</div>
          {note && <div style={{ fontSize: 30, color: "#a3a3a3", marginTop: 4 }}>{note}</div>}
        </div>
      </div>
      {children}
      <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 32, fontWeight: 700 }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a picture, not shown on a page */}
        <img src={png(icon)} alt="" width={56} height={56} style={{ borderRadius: 14 }} />IPO Bell
      </div>
    </div>,
    { ...size, fonts: [{ name: "Inter", data: regular, weight: 400 }, { name: "Inter", data: bold, weight: 700 }], headers: { "Cache-Control": "public, max-age=3600" } },
  );
}
