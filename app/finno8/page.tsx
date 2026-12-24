import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = { title: { absolute: "Finno8: Indian IPO tracker and community" }, alternates: { canonical: "/finno8" } };

const features = ["Open, upcoming and closed IPOs", "Mainboard and SME", "Subscription figures", "Price, lot size and key dates", "Company financials", "A community for every IPO"];

const questions = [
  ["Is Finno8 free?", "Yes. There is no payment or subscription."],
  ["Can I apply for an IPO in Finno8?", "No. Finno8 is for information and discussion. You apply through your bank or broker."],
  ["Does Finno8 give investment advice?", "No. Posts are the opinions of the people who write them. Read the offer document before you decide."],
  ["Where does the IPO information come from?", "It is collected from public sources and can be late or incomplete. Check important details with the exchange or registrar."],
];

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
      <section className="mt-20 max-w-3xl">
        <h2 className="text-3xl! font-bold">Common questions</h2>
        <div className="mt-6 divide-y divide-gray-200 border-y border-gray-200">
          {questions.map(([q, a]) => <details key={q} className="py-4"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2! text-gray-600">{a}</p></details>)}
        </div>
      </section>
      <p className="mt-16! text-sm text-gray-500">Finno8 is for information and discussion only. It is not a broker or an investment adviser. Check the offer document before you invest.</p>
    </main>
  );
}
