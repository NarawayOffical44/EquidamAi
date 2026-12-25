import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShareLinks } from "../../ShareLinks";
import { readIpo } from "./data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ipo = await readIpo((await params).id);
  if (!ipo) notFound();
  const title = `${ipo.name} IPO: price, dates and lot size`, url = `/finno8/ipo/${ipo.id}`;
  const description = ipo.facts.filter(([label]) => ["Price band", "Lot size", "Opens", "Closes", "Listing"].includes(label)).map(([label, value]) => `${label}: ${value}`).join(" · ") || `${ipo.name} IPO on IPO Bell`;
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: "website", siteName: "IPO Bell", url, title: `${ipo.name} IPO`, description },
    twitter: { card: "summary_large_image", title: `${ipo.name} IPO`, description },
  };
}

export default async function IpoPage({ params }: Props) {
  const ipo = await readIpo((await params).id);
  if (!ipo) notFound();
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl! font-bold">{ipo.name} IPO</h1>
      <p className="mt-2! text-gray-600">{ipo.board === "SME" ? "SME" : "Mainboard"}</p>
      <dl className="mt-8 grid grid-cols-2 gap-6">
        {ipo.facts.map(([label, value]) => <div key={label}><dt className="text-sm text-gray-600">{label}</dt><dd className="mt-1 font-semibold">{value}</dd></div>)}
      </dl>
      <ShareLinks path={`/finno8/ipo/${ipo.id}`} />
    </main>
  );
}
