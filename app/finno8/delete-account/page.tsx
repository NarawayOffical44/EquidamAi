import type { Metadata } from "next";
import { LegalPage } from "../LegalPage";

export const metadata: Metadata = { title: "Delete your account", description: "How to delete your Finno8 account and data.", alternates: { canonical: "/finno8/delete-account" } };

export default function Page() {
  return <LegalPage title="Delete your Finno8 account" sections={[
    ["How to ask", ["Email hello@equidamai.com from the address on your account, with the subject \"Delete my Finno8 account\". We may ask you to confirm that the account is yours."]],
    ["What is deleted", ["Your profile, email address, password, posts, comments, votes, blocks and reports."]],
    ["What may stay for a while", ["Copies in backups for a limited time, and records we must keep by law. Replies other people wrote remain, without your comment."]],
    ["Delete only some data", ["To remove a single post or comment without closing your account, send its text to the same address."]],
  ]} />;
}
