import type { Metadata } from "next";
import { LegalPage } from "../LegalPage";

export const metadata: Metadata = { title: "Privacy Policy", description: "How Finno8 collects, uses and deletes your data.", alternates: { canonical: "/finno8/privacy" } };

export default function Page() {
  return <LegalPage title="Finno8 Privacy Policy" updated="24 December 2026" sections={[
    ["Who we are", ["Finno8 is an Android app and community operated by Evaldam AI (equidamai.com). This policy covers the Finno8 app, its API and these Finno8 pages."]],
    ["What we collect", [
      "Account: your display name, email address and password. Passwords are stored only in hashed form.",
      "Community activity: the posts, comments, votes, reports and blocks you make.",
      "Technical data: IP address, device or browser type and sign-in session, used to keep you signed in and to stop abuse.",
      "Profile photo, only if you add one. Your phone's photo picker gives the app just the picture you choose, and other signed-in users can see it.",
      "Pictures in posts, only if you add one. The app shrinks the picture and removes hidden details such as location before sending it.",
      "We do not ask for your PAN, bank, UPI or demat details, contacts, location, camera or full photo library.",
    ]],
    ["How we use it", ["To run your account, show your posts, sync your activity, moderate the community, prevent spam and answer your messages. We do not sell your personal data."]],
    ["What others can see", ["Your display name, posts, comments and total vote counts are public. Anyone who has the web address of a picture you post can open it. Your email address, individual votes, blocks and reports are not shown to other users."]],
    ["Who we share it with", ["Hosting, database, image storage (Cloudinary) and network providers that process data for us to run the service, and authorities where the law requires it."]],
    ["On your phone", ["The app keeps IPO data and your activity on your phone so it works offline. Uninstalling the app or clearing its data removes that copy."]],
    ["These web pages", ["These pages are part of equidamai.com, which may use analytics cookies with your consent. See the Evaldam AI privacy policy at equidamai.com/privacy."]],
    ["Keeping and deleting data", ["We keep your data while your account is open. Deleting your account deletes your profile, posts, pictures, comments, votes, blocks and reports from our live database. Backups may hold copies for a limited time. See equidamai.com/finno8/delete-account."]],
    ["Security", ["Data is encrypted while it travels between the app and our server. No system is completely secure, so please use a password you do not use elsewhere."]],
    ["Your rights", ["You can ask to see, correct or delete your data, withdraw consent or raise a complaint by writing to hello@equidamai.com."]],
    ["Age", ["Finno8 is for people aged 18 and over. We delete accounts we learn belong to anyone younger."]],
    ["Changes", ["We will update this page and its date when this policy changes."]],
  ]} />;
}
