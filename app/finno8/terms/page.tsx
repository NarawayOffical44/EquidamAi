import type { Metadata } from "next";
import { LegalPage } from "../LegalPage";

export const metadata: Metadata = { title: "Terms of Use", description: "The terms for using IPO Bell.", alternates: { canonical: "/finno8/terms" } };

export default function Page() {
  return <LegalPage title="IPO Bell Terms of Use" updated="25 December 2026" sections={[
    ["Agreement", [
      "These terms are an agreement between you and Evaldam AI (\"we\"), the operator of the IPO Bell app and these web pages. By creating an account or using IPO Bell, you accept these terms, the Community Rules at equidamai.com/finno8/community-rules and the Privacy Policy at equidamai.com/finno8/privacy.",
      "If you do not agree, please do not use IPO Bell.",
    ]],
    ["Who can use IPO Bell", [
      "You must be at least 18 years old and able to enter into a contract under Indian law.",
    ]],
    ["What IPO Bell is", [
      "IPO Bell shows information about Indian IPOs and gives people a place to discuss them. It is free to use.",
      "You cannot apply for an IPO, buy or sell securities, or send money through IPO Bell. We do not take part in grey-market trading.",
    ]],
    ["Not investment advice", [
      "Evaldam AI and IPO Bell are not registered with the Securities and Exchange Board of India (SEBI) as a stockbroker, investment adviser or research analyst. Nothing in IPO Bell is a recommendation to apply for, buy, sell or hold any security.",
      "Investments in the securities market are subject to market risks. You may lose some or all of your money, and past results do not show what will happen next. Read the offer document (RHP or prospectus) carefully, and speak to a SEBI-registered adviser if you need advice. Your decisions are your own.",
    ]],
    ["IPO information", [
      "IPO details such as dates, prices, lot sizes, subscription figures and financials are provided for general information. They can change without notice, and may be delayed or contain errors.",
      "Always check the offer document, the stock exchange or the registrar before you act. If you see a mistake, write to keshav@equidamai.com.",
    ]],
    ["Allotment checks", [
      "The allotment check opens the page of KFin Technologies Limited (KFintech), for IPOs where KFintech is the registrar. The result comes from KFintech, not from us. We cannot change it, and we do not promise that the page will always be available.",
      "Use only your own PAN, or that of someone who has allowed you to. Allotment questions and refunds must be raised with the registrar, your bank or your broker.",
      "IPO Bell is not affiliated with, or endorsed by, KFintech.",
    ]],
    ["Notifications", [
      "Alerts are a convenience. They can be late or missed because of your phone, its battery settings, the network or our service. Do not rely on them for anything with a deadline.",
    ]],
    ["Your account", [
      "Give correct details, keep your password private, and use only your own account. You are responsible for what is done with it. Tell us at once if you think someone else is using it.",
      "You can close your account at any time in the app or at equidamai.com/finno8/delete-account.",
    ]],
    ["What you post", [
      "You own what you post. You give us a free, worldwide, non-exclusive permission to store, resize and show it, for as long as it is posted, so that the community can work. This ends when you delete it, except for copies in backups, which are kept for a limited time.",
      "You are responsible for what you post, and you confirm that you have the right to post it.",
    ]],
    ["What is not allowed", [
      "Do not post anything that is illegal, false or misleading, abusive, hateful, sexual, or harmful to children, or that breaks someone's privacy or copyright.",
      "Do not try to manipulate a price, promise guaranteed returns, sell tips, collect money, or give investment advice or research that needs a SEBI registration you do not have.",
      "Do not offer to buy or sell IPO applications, allotments or demat accounts.",
      "Do not pretend to be someone else, send spam, spread malware, get around security or limits, access other people's accounts, or copy data in bulk with automated tools.",
      "The Community Rules explain this in more detail.",
    ]],
    ["Moderation and reports", [
      "Posts are written by users, and we do not check them before they appear. They are the opinions of their authors, not ours.",
      "You can report a post, comment or person, and block people, inside the app. We may remove content, or limit or close accounts, that break these terms, the Community Rules or the law. To question a decision, write to keshav@equidamai.com.",
    ]],
    ["Copyright and complaints", [
      "If content in IPO Bell breaks the law or your rights, write to keshav@equidamai.com with the subject \"Grievance\". Tell us where the content is, what is wrong with it, and how to reach you. We will acknowledge and act on complaints within the time set by Indian law.",
    ]],
    ["Names, logos and our content", [
      "Company names and logos belong to their owners. They are used only to identify each IPO, and do not mean that the company endorses IPO Bell.",
      "The IPO Bell name, design and software belong to us or our licensors. You may use the app for yourself, but not copy, resell or modify it unless the law allows it.",
    ]],
    ["Other websites and services", [
      "IPO Bell links to websites run by others, such as registrars and exchanges. We do not control them and are not responsible for their content. Google Play's own terms apply to downloading the app.",
    ]],
    ["Changes and availability", [
      "We may change, pause or stop any part of IPO Bell. We try to keep it working, but we do not promise that it will always be available or free of errors.",
    ]],
    ["Liability", [
      "IPO Bell is provided \"as is\". As far as the law allows, we give no guarantees about it, and we are not liable for investment losses, missed applications, missed allotments or alerts, lost profits or data, or for decisions made using information or posts in the app.",
      "Nothing in these terms limits any liability or consumer right that cannot be limited by law.",
    ]],
    ["If you break these terms", [
      "If your breach of these terms or of the law causes a claim against us, you agree to cover the reasonable losses and costs that result from it, as far as the law allows.",
    ]],
    ["Ending these terms", [
      "These terms apply until you close your account and stop using IPO Bell. We may limit or close your account for a serious or repeated breach, or when the law requires it. Sections that by their nature should continue, such as liability and law, still apply afterwards.",
    ]],
    ["Changes to these terms", [
      "We may update these terms and will change the date at the top. Using IPO Bell after that means you accept the new terms.",
    ]],
    ["Law and disputes", [
      "These terms are governed by the laws of India. Please write to us first, so we can try to solve the problem. If we cannot, the courts of India will decide it.",
      "If one part of these terms cannot be enforced, the rest still applies.",
    ]],
    ["Contact", [
      "Evaldam AI, operator of IPO Bell. Email: keshav@equidamai.com",
    ]],
  ]} />;
}
