import { expect, test } from "vitest";
import file from "./ipos.json";
import type { Ipo } from "./ipo-store";
import { appLink, excerpt, ipoFacts, PLAY, previewPicture } from "./share";

test("Android opens the app or Google Play, other devices Google Play", () => {
  expect(appLink("/finno8/post/x", "Mozilla/5.0 (Linux; Android 16)")).toBe(
    "intent://equidamai.com/finno8/post/x#Intent;scheme=https;package=com.equidamai.bell;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dcom.equidamai.bell;end");
  expect(appLink("/finno8/post/x", "iPhone")).toBe(PLAY);
  expect(appLink("/finno8/post/x", null)).toBe(PLAY);
});
test("long text is cut at a word, and an emoji is never split", () => {
  expect(excerpt("Good\n\nluck  all", 80)).toBe("Good luck all");
  expect(excerpt("one two three four", 12)).toBe("one two…");
  expect(excerpt("🔔".repeat(5), 3)).toBe("🔔🔔…");
});
test("a post's picture becomes a small wide JPG", () => {
  expect(previewPicture("https://res.cloudinary.com/x/image/upload/v1/IPO_Social_Network/p.webp")).toBe("https://res.cloudinary.com/x/image/upload/c_fill,h_630,w_1200,q_auto/v1/IPO_Social_Network/p.jpg");
});
test("IPO figures leave out what is not announced", () => {
  const ipo = file.ipos.find((i) => i.id === "supreet-chemicals-ipo") as unknown as Ipo;
  expect(ipoFacts(ipo)).toEqual([["Price band", "₹134 to ₹142"], ["Lot size", "105 shares"], ["Minimum investment", "₹14,910"], ["Issue size", "₹400 Cr"],
    ["Opens", "22 Dec 2026"], ["Closes", "24 Dec 2026"], ["Allotment", "28 Dec 2026"], ["Listing", "30 Dec 2026"]]);
  expect(ipoFacts({ id: "a", name: "A", board: "SME" })).toEqual([]);
});
