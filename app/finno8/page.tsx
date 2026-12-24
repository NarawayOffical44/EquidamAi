import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = { title: { absolute: "Finno8: Indian IPO tracker and community" }, alternates: { canonical: "/finno8" } };

const features = ["Open, upcoming and closed IPOs", "Mainboard and SME", "Subscription figures", "Price, lot size and key dates", "Company financials", "A community for every IPO"];

export default function Finno8Page() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-20">
      <div className="grid items-center gap-12 md:grid-cols-2">
        <div>
          <h1 className="text-4xl font-black leading-tight sm:text-5xl">Follow every Indian IPO. Talk it through before you apply.</h1>
          <p className="mt-5! text-lg text-gray-600">IPO details and a trader community in one free app.</p>
          <p className="mt-8! inline-block rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white">Coming soon to Google Play</p>
        </div>
        <div className="flex min-w-0 justify-center gap-4">
          <Image src="/finno8/list.png" alt="Finno8 list of open IPOs" width={405} height={900} priority className="w-[45%] max-w-56 rounded-2xl border border-gray-200 shadow-lg" />
          <Image src="/finno8/detail.png" alt="Finno8 IPO details page" width={405} height={900} className="mt-10 w-[45%] max-w-56 rounded-2xl border border-gray-200 shadow-lg" />
        </div>
      </div>
      <section className="mt-20">
        <h2 className="text-3xl! font-bold">What you can do</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => <li key={f} className="rounded-xl border border-gray-200 p-4 font-semibold">{f}</li>)}
        </ul>
      </section>
    </main>
  );
}
