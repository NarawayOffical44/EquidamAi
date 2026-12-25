import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: { default: "IPO Bell: Indian IPO tracker and community", template: "%s | IPO Bell" },
  description: "Track open, upcoming and closed Indian IPOs: dates, price band, lot size, subscription, allotment alerts and a community for each issue.",
  keywords: ["Indian IPO", "IPO tracker", "SME IPO", "IPO community"],
  applicationName: "IPO Bell",
  openGraph: { title: "IPO Bell: Indian IPO tracker and community", description: "Dates, pricing, subscription data and allotment alerts for Indian IPOs, with a community for each one.", url: "https://equidamai.com/finno8", siteName: "IPO Bell", images: ["/finno8/icon.png"] },
  twitter: { card: "summary", title: "IPO Bell: Indian IPO tracker and community", description: "Dates, pricing, subscription data and allotment alerts for Indian IPOs, with a community for each one.", images: ["/finno8/icon.png"] },
};

const links = [["Privacy", "/finno8/privacy"], ["Terms", "/finno8/terms"], ["Community rules", "/finno8/community-rules"], ["Delete account", "/finno8/delete-account"]];

export default function Finno8Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="border-b border-gray-200">
        <div className="mx-auto flex h-16 max-w-5xl items-center px-4 sm:px-6">
          <Link href="/finno8" className="flex items-center gap-3 text-lg font-bold"><Image src="/finno8/icon.png" alt="" width={36} height={36} className="rounded-lg" />IPO Bell</Link>
        </div>
      </header>
      {children}
      <footer className="border-t border-gray-200">
        <div className="mx-auto flex max-w-5xl flex-wrap gap-x-6 gap-y-3 px-4 py-8 text-sm text-gray-600 sm:px-6">
          {links.map(([label, href]) => <Link key={href} href={href} className="hover:text-gray-900">{label}</Link>)}
          <a href="mailto:keshav@equidamai.com" className="hover:text-gray-900">keshav@equidamai.com</a>
          <span className="sm:ml-auto">IPO Bell is a product of <Link href="/" className="underline">Evaldam AI</Link></span>
        </div>
      </footer>
    </div>
  );
}
