import type { Metadata } from "next";
import { LegalPage } from "../LegalPage";

export const metadata: Metadata = { title: "Delete your account", description: "How to delete your IPO Bell account and data.", alternates: { canonical: "/finno8/delete-account" } };

export default function Page() {
  return <LegalPage title="Delete your IPO Bell account" updated="25 December 2026" sections={[
    ["In the app", [
      "1. Open IPO Bell and tap your photo to open Settings.",
      "2. Tap Delete account, enter your password and confirm.",
    ]],
    ["Without the app", [
      "Email keshav@equidamai.com from the address on your account, with the subject \"Delete my IPO Bell account\". We may ask you to confirm that the account is yours.",
    ]],
    ["What is deleted", [
      "Your profile, photo, email address, password, posts, pictures, comments, votes, blocks and reports.",
      "If you delete your account in the app, the PAN saved on that phone is removed too. It was never on our server.",
    ]],
    ["What may stay for a while", [
      "Copies in backups for a limited time, and records we must keep by law. Replies other people wrote remain, without your comment.",
    ]],
    ["Delete only some data", [
      "You can delete a single post or comment in the app without closing your account. You can also send its text to keshav@equidamai.com.",
    ]],
    ["About this page", [
      "IPO Bell is operated by Evaldam AI.",
    ]],
  ]} />;
}
