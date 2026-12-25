import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { siteLogo } from "@/finno8/app";
import { shareImage, size } from "../../ShareImage";
import { readIpo } from "./data";

export { size };
export const contentType = "image/png";
export const alt = "IPO details on IPO Bell";

const isPng = (b: Buffer) => b.subarray(0, 4).toString("hex") === "89504e47";

export default async function IpoImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, ipo = await readIpo(id);
  if (!ipo) notFound();
  const logo = siteLogo(id) ? await readFile(/*turbopackIgnore: true*/ join(process.cwd(), `public/finno8/logos/${id}.png`)) : Buffer.from(await ipo.storedLogo() ?? "", "base64");
  return shareImage({
    logo: isPng(logo) ? logo : undefined, title: `${ipo.name} IPO`, note: ipo.board === "SME" ? "SME" : "Mainboard",
    children: (
      <div style={{ display: "flex", flexWrap: "wrap", rowGap: 32 }}>
        {ipo.facts.filter(([label]) => label !== "Allotment" && label !== "Minimum investment").map(([label, value]) => (
          <div key={label} style={{ display: "flex", flexDirection: "column", width: "33%" }}><div style={{ fontSize: 28, color: "#a3a3a3" }}>{label}</div><div style={{ fontSize: 38, fontWeight: 700, marginTop: 4 }}>{value}</div></div>
        ))}
      </div>
    ),
  });
}
