import type { Metadata } from "next";
import { LegalPage } from "../LegalPage";

export const metadata: Metadata = { title: "Community Rules", description: "What is and is not allowed in the IPO Bell community.", alternates: { canonical: "/finno8/community-rules" } };

export default function Page() {
  return <LegalPage title="IPO Bell Community Rules" updated="25 December 2026" sections={[
    ["Be honest", [
      "Say when something is your opinion, and share the source when you state a fact.",
      "Do not post false information, made-up subscription figures, edited screenshots or claims of guaranteed returns.",
      "Tell people if you have an interest in the company you are writing about.",
    ]],
    ["No tips for sale or price manipulation", [
      "Do not try to move a price, promote paid tip groups or channels, or ask people for money.",
      "Do not offer to buy or sell IPO applications, allotments or demat accounts.",
      "Do not give investment advice or research that needs a SEBI registration you do not have.",
    ]],
    ["Respect people", [
      "No harassment, bullying, threats, or hate against people because of who they are, such as their religion, caste, gender, disability, nationality or sexual orientation.",
      "Argue about the IPO, not the person.",
    ]],
    ["Child safety", [
      "We do not allow any content or behaviour that sexually exploits, abuses or endangers children. We remove it, close the account and report it to the authorities as the law requires.",
      "Report it in the app at once, or write to keshav@equidamai.com with the subject \"Child safety\".",
    ]],
    ["No sexual, violent or dangerous content", [
      "No nudity or sexual content, graphic violence, support for terrorism, or encouragement of self-harm or crime.",
    ]],
    ["Protect privacy", [
      "Never post a PAN, bank, UPI or demat details, phone numbers, or anyone's personal information, including your own. Hide them before you share a screenshot.",
    ]],
    ["No spam or stolen content", [
      "No repeated posts, scams, malware, referral links or impersonation. Post only pictures and text that you have the right to use.",
    ]],
    ["Report and block", [
      "Open the menu on any post or comment to report it, report the person who wrote it, or block them. The person is not told who reported them.",
      "You can also write to keshav@equidamai.com.",
    ]],
    ["What happens next", [
      "We review reports and remove content that breaks these rules. Repeated or serious breaches can limit or close an account.",
      "If you think we made a mistake, write to keshav@equidamai.com and explain why.",
    ]],
  ]} />;
}
