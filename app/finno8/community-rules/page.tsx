import type { Metadata } from "next";
import { LegalPage } from "../LegalPage";

export const metadata: Metadata = { title: "Community Rules", description: "What is and is not allowed in the Finno8 community.", alternates: { canonical: "/finno8/community-rules" } };

export default function Page() {
  return <LegalPage title="Finno8 Community Rules" updated="24 December 2026" sections={[
    ["Be honest", ["Say when something is your opinion. Do not post false information, fake subscription figures or claims of guaranteed returns."]],
    ["No manipulation or tips for sale", ["Do not try to move a price, promote paid tip groups, or offer to buy or sell IPO applications or allotments."]],
    ["Respect people", ["No harassment, threats, hate, sexual content, or anything that endangers or exploits children."]],
    ["Protect privacy", ["Never post PAN, bank, UPI or demat details, or anyone's personal information."]],
    ["No spam or illegal content", ["No repeated posts, scams, malware, impersonation or content that breaks the law."]],
    ["Report and block", ["You can report posts and comments and block people. You can also write to hello@equidamai.com. We review reports and remove content that breaks these rules. Repeated or serious breaches can close an account."]],
  ]} />;
}
