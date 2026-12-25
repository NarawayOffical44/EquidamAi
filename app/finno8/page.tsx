import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PLAY } from "@/finno8/share";

export const metadata: Metadata = { title: { absolute: "IPO Bell: Indian IPO tracker and community" }, alternates: { canonical: "/finno8" } };

const features = [
  ["IPO dashboard", "Open, upcoming and closed issues across Mainboard and SME, with instant search."],
  ["Issue details", "Price band, lot size, minimum investment and issue size at a glance."],
  ["IPO timeline", "Opening, closing, allotment, refund and listing dates in one view."],
  ["Subscription data", "Demand by investor category, updated through the day."],
  ["Company research", "Financials, lead managers, registrar and offer documents."],
  ["Allotment status", "Check allotment by PAN on KFintech, without leaving the app, for issues where it is the registrar."],
  ["Allotment alerts", "Get notified about an allotment, even when the app is closed."],
  ["IPO communities", "Threaded discussions for each issue, ranked by quality and activity."],
  ["Offline access", "Issues and discussions you have opened remain available without a connection."],
];
const steps = [
  ["Discover", "Browse current and upcoming issues, or search by company."],
  ["Research", "Review the numbers and documents, and discuss them with other investors."],
  ["Track", "Set an alert, check your allotment and follow the issue to listing."],
];
const terms = [
  ["Price band", "The lowest and highest price at which you can bid for a share."],
  ["Lot size", "The smallest number of shares you can apply for. Bids are made in multiples of it."],
  ["Subscription", "How many times the shares on offer were applied for. 5x means five applications for every share."],
  ["Mainboard and SME", "Mainboard IPOs are from larger companies. SME IPOs are from smaller ones, with a higher minimum investment."],
  ["Allotment", "The step where the registrar decides who gets shares. If an IPO is oversubscribed, not everyone does."],
  ["Registrar", "The company that handles applications, allotment and refunds, such as KFintech."],
  ["RHP", "The Red Herring Prospectus: the company's official document about its business, finances and risks."],
  ["Listing", "The day the shares start trading on the stock exchange."],
];
const questions = [
  ["Is IPO Bell free?", "Yes. There are no ads and nothing to buy."],
  ["Can I apply for an IPO here?", "No. You apply through your bank or broker. IPO Bell is for research, tracking and discussion."],
  ["Is my PAN safe?", "Your PAN is stored encrypted on your phone and goes only to KFintech when you submit the check. It is never sent to our server."],
  ["Which IPOs can I check allotment for?", "Those where KFintech is the registrar. For other issues, the app shows the registrar and its website."],
  ["Does IPO Bell give investment advice?", "No. We are not registered with SEBI as an adviser or analyst, and posts are the opinions of the people who write them."],
  ["How do I report a post or a person?", "Open the menu on the post or comment. You can report it, report its author or block them."],
];
const shots = [["list", "List of IPOs with price, lot size and dates"], ["detail", "IPO details with timeline and subscription"], ["allotment", "Allotment status check"]];

export default function IpoBellPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-20">
      <div className="grid items-center gap-12 md:grid-cols-2">
        <div>
          <h1 className="text-4xl font-black leading-tight sm:text-5xl">Indian IPOs, from opening bell to listing day.</h1>
          <p className="mt-5! text-lg text-gray-600">IPO Bell brings dates, pricing, subscription data, company financials and allotment alerts together, with a dedicated community for each IPO.</p>
          <a href={PLAY} className="mt-8 inline-block rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white">Get it on Google Play</a>
        </div>
        <div className="flex min-w-0 justify-center gap-4">
          {shots.slice(0, 2).map(([name, alt], i) => <Image key={name} src={`/finno8/${name}.png`} alt={alt} width={540} height={960} priority={!i} className={`w-[45%] max-w-56 rounded-2xl border border-gray-200 shadow-lg ${i ? "mt-10" : ""}`} />)}
        </div>
      </div>
      <section className="mt-20">
        <h2 className="text-3xl! font-bold">Everything you need to follow an IPO</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([name, text]) => <li key={name} className="rounded-xl border border-gray-200 p-5"><h3 className="text-base! font-semibold">{name}</h3><p className="mt-2! text-gray-600">{text}</p></li>)}
        </ul>
      </section>
      <section className="mt-20 grid items-center gap-12 md:grid-cols-2">
        <div>
          <h2 className="text-3xl! font-bold">How it works</h2>
          <ol className="mt-8 grid gap-6">
            {steps.map(([name, text], i) => <li key={name} className="flex gap-4"><span className="text-2xl font-black">{i + 1}</span><div><h3 className="text-base! font-semibold">{name}</h3><p className="mt-1! text-gray-600">{text}</p></div></li>)}
          </ol>
        </div>
        <Image src={`/finno8/${shots[2][0]}.png`} alt={shots[2][1]} width={540} height={960} className="mx-auto w-[60%] max-w-56 rounded-2xl border border-gray-200 shadow-lg" />
      </section>
      <section className="mt-20">
        <h2 className="text-3xl! font-bold">IPO basics</h2>
        <dl className="mt-8 grid gap-x-12 gap-y-6 sm:grid-cols-2">
          {terms.map(([name, text]) => <div key={name}><dt className="font-semibold">{name}</dt><dd className="mt-1 text-gray-600">{text}</dd></div>)}
        </dl>
      </section>
      <section id="help" className="mt-20">
        <h2 className="text-3xl! font-bold">Frequently asked questions</h2>
        <div className="mt-8 divide-y divide-gray-200 border-y border-gray-200">
          {questions.map(([q, a]) => <details key={q} className="py-4"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-3! text-gray-600">{a}</p></details>)}
        </div>
      </section>
      <p className="mt-16! text-sm text-gray-600">Investments in the securities market are subject to market risks. Read the offer document carefully before investing. IPO Bell provides information only and is not affiliated with SEBI, any stock exchange, KFintech or the companies shown. See the <Link href="/finno8/terms" className="underline">Terms of Use</Link>.</p>
    </main>
  );
}
