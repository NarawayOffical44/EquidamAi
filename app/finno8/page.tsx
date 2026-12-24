import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = { title: { absolute: "Finno8: Indian IPO tracker and community" }, alternates: { canonical: "/finno8" } };

const features = [
  ["Open, upcoming and closed", "See every issue by stage. Open IPOs come first."],
  ["Mainboard and SME", "View both together or filter to one, and search by company name."],
  ["Subscription figures", "QIB, NII, retail and total subscription, with the time they were last updated."],
  ["Key dates", "Open, close, allotment and listing dates on one simple timeline."],
  ["Full issue details", "Price band, lot size, minimum investment, issue size, reservation and offer documents."],
  ["Company financials", "Financials, valuation and shareholding, where the company's data is available."],
  ["A thread for every IPO", "Ask questions, share a bull or bear case, and reply inside the IPO's own community."],
  ["One main feed", "Follow what traders are posting across all IPOs, sorted by newest or popular."],
  ["Votes that surface good answers", "Vote on posts and comments so useful replies rise to the top."],
  ["Works offline", "IPO details stay on your phone, so you can read them without a connection."],
  ["Report and block", "Report a post or comment, or block a person, in a couple of taps."],
  ["Light and dark", "Follows your phone's theme and text size. List and card views are both included."],
];

const steps = [
  ["Pick an IPO", "Browse the open list. You do not need an account to look around."],
  ["Read the details", "Check the dates, price, lot size, subscription and documents."],
  ["Join the discussion", "Create a free account to post, reply and vote."],
];

const questions = [
  ["Is Finno8 free?", "Yes. There is no payment or subscription."],
  ["Can I apply for an IPO in Finno8?", "No. Finno8 is for information and discussion. You apply through your bank or broker."],
  ["Does Finno8 give investment advice?", "No. Posts are the opinions of the people who write them. Read the offer document before you decide."],
  ["Where does the IPO information come from?", "It is collected from public sources and can be late or incomplete. Check important details with the exchange or registrar."],
  ["How do I delete my account?", "Follow the steps on the Delete account page, linked below."],
];

export default function Finno8Page() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-20">
      <div className="grid items-center gap-12 md:grid-cols-2">
        <div>
          <h1 className="text-4xl font-black leading-tight sm:text-5xl">Follow every Indian IPO. Talk it through before you apply.</h1>
          <p className="mt-5! text-lg text-gray-600">Finno8 puts IPO details and a trader community on the same page. It is free to use.</p>
          <p className="mt-8! inline-block rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white">Coming soon to Google Play</p>
        </div>
        <div className="flex min-w-0 justify-center gap-4">
          <Image src="/finno8/list.png" alt="Finno8 list of open IPOs" width={405} height={900} priority className="w-[45%] max-w-56 rounded-2xl border border-gray-200 shadow-lg" />
          <Image src="/finno8/detail.png" alt="Finno8 IPO details page" width={405} height={900} className="mt-10 w-[45%] max-w-56 rounded-2xl border border-gray-200 shadow-lg" />
        </div>
      </div>
      <section className="mt-20">
        <h2 className="text-3xl! font-bold">What you can do</h2>
        <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([title, text]) => <div key={title}><h3 className="text-lg! font-bold">{title}</h3><p className="mt-2! text-gray-600">{text}</p></div>)}
        </div>
      </section>
      <section className="mt-20 rounded-2xl bg-gray-50 p-6 sm:p-10">
        <h2 className="text-3xl! font-bold">How it works</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {steps.map(([title, text], i) => <li key={title}><h3 className="text-lg! font-bold">{i + 1}. {title}</h3><p className="mt-2! text-gray-600">{text}</p></li>)}
        </ol>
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
