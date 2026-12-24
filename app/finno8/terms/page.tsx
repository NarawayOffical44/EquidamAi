import type { Metadata } from "next";
import { LegalPage } from "../LegalPage";

export const metadata: Metadata = { title: "Terms of Use", description: "The terms for using Finno8.", alternates: { canonical: "/finno8/terms" } };

export default function Page() {
  return <LegalPage title="Finno8 Terms of Use" updated="24 December 2026" sections={[
    ["Using Finno8", ["Finno8 is operated by Evaldam AI. By using it you agree to these terms and to the community rules at equidamai.com/finno8/community-rules. You must be at least 18."]],
    ["Not investment advice", ["Finno8 provides information and a place to talk. It is not a stockbroker, investment adviser or research analyst, and you cannot apply for an IPO through it. Posts are the opinions of the people who write them. Investing carries risk, including loss of your money."]],
    ["IPO information", ["IPO details are collected from public sources and may be late, incomplete or wrong. Check the offer document and the stock exchange or registrar before deciding anything. Company names and logos belong to their owners and do not mean they endorse Finno8."]],
    ["Your account", ["Give accurate details, keep your password private and tell us if you think someone else is using your account."]],
    ["What you post", ["You own what you post. You allow us to store and show it in Finno8 so the community works. You are responsible for it, and it must follow the community rules."]],
    ["Moderation", ["We may remove content, or limit or close accounts, that break these terms or the law. To question a decision, write to hello@equidamai.com."]],
    ["Misuse", ["Do not disrupt the service, access other people's accounts, or copy its data in bulk with automated tools."]],
    ["Price", ["Finno8 is currently free, with no subscription."]],
    ["Liability", ["Finno8 is provided as is. As far as the law allows, we are not liable for investment losses or for decisions made using information or posts in the app."]],
    ["Law", ["These terms are governed by the laws of India."]],
    ["Contact", ["hello@equidamai.com"]],
  ]} />;
}
