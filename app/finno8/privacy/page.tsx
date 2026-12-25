import type { Metadata } from "next";
import { LegalPage } from "../LegalPage";

export const metadata: Metadata = { title: "Privacy Policy", description: "How IPO Bell collects, uses, shares, protects and deletes your data.", alternates: { canonical: "/finno8/privacy" } };

export default function Page() {
  return <LegalPage title="IPO Bell Privacy Policy" updated="25 December 2026" sections={[
    ["Who we are", [
      "IPO Bell is an Android app and community for following Indian IPOs. It is operated by Evaldam AI (equidamai.com), which decides how and why your personal data is used. In this policy, \"we\" means Evaldam AI.",
      "This policy covers the IPO Bell app, the server behind it and these IPO Bell web pages. For any question about your data, write to keshav@equidamai.com.",
    ]],
    ["In short", [
      "We collect what is needed to run your account and the community.",
      "The app has no ads and no advertising or analytics trackers, and we do not sell your personal data.",
      "Your PAN, if you use the allotment check, is kept on your phone and entered on KFintech's page. It is never sent to our server.",
      "You can delete your account inside the app at any time.",
    ]],
    ["Data you give us", [
      "Account: your name, email address and password. Passwords are stored only in hashed form, so we cannot read them.",
      "If you sign in with Google, Google gives us your name, email address and profile picture link, and confirms the email is yours. We do not receive your Google password.",
      "Profile photo, only if you add one. The phone's photo picker gives the app just the picture you choose.",
      "Community activity: your posts, comments, votes, reports and the people you block.",
      "Pictures in posts, only if you add one. The app shrinks the picture and removes hidden details such as location before sending it.",
      "Messages you send us, such as support emails.",
    ]],
    ["Data collected automatically", [
      "When you sign in or use the app, our server receives your IP address, your device or browser type and the time of the request. We use this to keep you signed in, limit repeated requests and stop abuse.",
      "The app does not read your contacts, location, call history, messages, microphone, camera, full photo library or advertising ID.",
    ]],
    ["PAN and allotment checks", [
      "Checking an IPO allotment is optional. If you use it, you type your PAN in the app. The app saves it on your phone in encrypted form, so you do not have to type it again.",
      "The app then opens the allotment page of KFin Technologies Limited (KFintech), the registrar of that IPO, and fills in the IPO and your PAN. When you tap Submit, your PAN goes from your phone directly to KFintech, which handles it under its own privacy policy. Like any website, KFintech also receives your IP address and browser type.",
      "We do not receive your PAN or your allotment result. The saved PAN is removed from the phone when you sign out, delete your account in the app, clear the app's data or uninstall it.",
      "We never ask for your bank, UPI or demat details, or for a payment.",
    ]],
    ["Notifications", [
      "If you allow notifications, the app gets an address for your phone from Google's Firebase Cloud Messaging and sends it to our server with your account. When someone comments on your post or replies to you, our server sends their name and the start of the comment through Firebase to your phone. The address is removed from our server when you sign out or delete your account, or when Firebase tells us the app was uninstalled.",
      "If you ask to be told when an allotment is out, the list of IPOs you are waiting for is kept on your phone, and the app checks our IPO data in the background. Android asks for your permission first. You can turn notifications off in the app or in your phone's settings.",
    ]],
    ["How we use your data", [
      "To create and secure your account, and to send sign-up and password codes.",
      "To show your posts, comments and votes, and keep them the same on every phone you use.",
      "To review reports, enforce the community rules, and prevent spam and misuse.",
      "To answer your messages, fix problems and meet legal duties.",
      "We rely on the consent you give when you sign up, and on other uses the law allows, such as complying with a legal order. We do not use your data for advertising or for automated decisions about you.",
    ]],
    ["What other people can see", [
      "Your name, profile photo, posts, comments and total vote counts can be seen by other people using the app. Anyone who has the web address of a picture you post can open it.",
      "Posts can be shared as links. Anyone with the link to a post can see it on the web, with your name, its picture and its totals, without an account.",
      "Your email address, individual votes, blocks and reports are not shown to other users.",
      "Please do not post personal or financial details. Others may copy what you share.",
    ]],
    ["Who we share data with", [
      "Service providers that process data for us: hosting and database providers, Cloudinary for pictures, Brevo for email, Google for Google sign-in and Firebase Cloud Messaging for notifications, and network and security providers. They may use the data only to provide their service to us.",
      "Authorities, when the law or a valid legal order requires it, or when needed to protect people from harm.",
      "A new operator, if IPO Bell is ever transferred to another company. This policy would continue to protect the data already collected.",
      "We do not sell or rent your personal data.",
    ]],
    ["Where data is processed", [
      "Our service providers may store or process data on servers outside India. Where they do, we follow the rules of Indian law on moving personal data abroad.",
    ]],
    ["How long we keep data", [
      "Account and profile: while your account is open.",
      "Posts and comments: until you delete them or your account. Posts in an IPO's own community are also deleted with that IPO, about one year after it lists.",
      "Sign-in sessions: up to 180 days without use, or until you sign out.",
      "Backups may hold deleted data for a limited time before they are overwritten. We may keep specific records longer where the law requires it.",
    ]],
    ["Deleting your account or data", [
      "In the app: tap your photo to open Settings, then tap Delete account. This deletes your profile, photo, posts, pictures, comments, votes, blocks and reports from our live database.",
      "Without the app: follow the steps at equidamai.com/finno8/delete-account.",
      "You can also delete a single post or comment in the app.",
    ]],
    ["Your rights", [
      "You can ask us for a copy or summary of your personal data, ask us to correct, complete or erase it, withdraw your consent, and name another person to use these rights for you if you die or cannot act yourself.",
      "Write to keshav@equidamai.com from the email address on your account. We may ask you to confirm that the account is yours. Withdrawing consent does not affect what was done before, and we may be unable to keep your account open without the data it needs.",
    ]],
    ["Complaints", [
      "Send any complaint about your data to keshav@equidamai.com with the subject \"Privacy complaint\", and tell us what happened. If you are not satisfied with our answer, you may complain to the Data Protection Board of India as the law provides.",
    ]],
    ["Security", [
      "Data is encrypted while it travels between the app and our server. Your sign-in and PAN are encrypted on the phone, and access to our systems is limited.",
      "No system is completely secure. Use a password you do not use elsewhere, and tell us quickly if you think someone else has used your account. If a breach affects your data, we will inform you and the authorities as the law requires.",
    ]],
    ["Children", [
      "IPO Bell is for people aged 18 and over. We do not knowingly collect data from anyone younger. If you believe a child has given us data, write to us and we will delete it.",
    ]],
    ["Links and other websites", [
      "The app links to other websites, such as company documents and IPO registrars. Their own privacy policies apply there.",
    ]],
    ["These web pages", [
      "These pages are part of equidamai.com, which may use analytics cookies with your consent. See the Evaldam AI privacy policy at equidamai.com/privacy.",
    ]],
    ["Changes to this policy", [
      "We will update this page and its date when the policy changes.",
    ]],
    ["Contact", [
      "Evaldam AI, operator of IPO Bell. Email: keshav@equidamai.com",
    ]],
  ]} />;
}
