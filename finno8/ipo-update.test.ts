import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { expect, test } from "vitest";
import { buildApp } from "./app";
import { createAuth } from "./auth";
import { migrationsFolder } from "./db";
import { day, detail, ipoLinks, ipoList, logoUrl, nameKey, number, subscriptions } from "./ipo-parse";
import { openIpoStore } from "./ipo-store";
import { everyTwoHours, updateIpos } from "./ipo-update";
import * as schema from "./schema";

const TODAY = "2026-12-24";
const row = (slug: string, name: string, sub = "") => `<tr><td data-label="Name"><a href="/gmp/${slug}/1/">${name}</a><span class="badge">NSE SME</span>
  <span class="badge">L (-7.22%)</span></td><td data-label="Price (₹)">194</td><td data-label="Lot">1,600</td><td data-label="Sub">${sub}</td>
  <td data-label="Open">10-Dec</td><td data-label="Close">14-Dec</td><td data-label="Listing">17-Dec</td></tr>`;

test("dates get the nearest year and numbers keep sign and commas", () => {
  expect([day("4-Jan", TODAY), day("28-Dec", TODAY), day("-", TODAY), day("29-Feb", "2028-02-01")]).toEqual(["2027-01-04", "2026-12-28", null, "2028-02-29"]);
  expect([number("₹-1,234.5 Cr"), number("-"), number(undefined)]).toEqual([-1234.5, null, null]);
});

test("the list gives board, lot and listing gain", () => {
  expect(ipoList(`<table>${row("x-ipo", "X Ltd")}</table>`, TODAY)).toMatchObject([{ name: "X Ltd", board: "SME", listingGainPct: -7.22, lot: 1600, listing: "2026-12-17" }]);
});

test("subscription figures skip blank categories, and links match names without suffix", () => {
  const json = JSON.stringify({ reportTableData: [{ Company: '<a href="https://c.com/ipo/x/1/">X Ltd.</a> <span>CT</span>', "QIB (x)": "", "Retail (x)": 1.81, "Total (x)": 1.3 }] });
  expect(subscriptions(json).get("x")).toEqual({ path: "/ipo/x/1/", total: 1.3, asOf: null, categories: [{ label: "Retail", times: 1.81 }] });
  expect(ipoLinks('<a href="/ipo/oyo-ipo/2843/">').get(nameKey("OYO"))).toBe("/ipo/oyo-ipo/2843/");
});

test("a missing table does not borrow the next one, and heading variants are found", () => {
  expect(detail("<h2>IPO Valuation</h2><p>none</p><h2>Other</h2><table><tr><td>a</td></tr><tr><td>b</td></tr></table>").valuation).toBeNull();
  const table = "<table><tr><td>Period</td><td>FY26</td></tr><tr><td>Assets</td><td>10</td></tr></table>";
  for (const title of ["Company Financials (Restated Consolidated)", "X Ltd. Financial Information ( Restated Standalone)"]) {
    expect(detail(`<h2>${title}</h2>${table}`).financials?.rows).toEqual([["Assets", "10"]]);
  }
});

test("only the IPO logo folder is used for logos", () => {
  expect(logoUrl('srcSet="/_next/image/?url=https%3A%2F%2Fwww.chittorgarh.net%2Fimages%2Fipo%2Foyo-logo.png&amp;w=256"')).toBe("https://www.chittorgarh.net/images/ipo/oyo-logo.png");
  expect(logoUrl("url=https%3A%2F%2Fexample.com%2Fad.png&amp;w=1")).toBeNull();
});

const PNG = Buffer.from("\x89PNG\r\n\x1a\n0000", "latin1");
const PAGE = `<li class="ipo-stat"><span class="ipo-stat__label">Price</span><span class="ipo-stat__value">₹ 194</span></li>
  <img src="/_next/image/?url=https%3A%2F%2Fwww.chittorgarh.net%2Fimages%2Fipo%2Fx.png&amp;w=256">`;
/** Stands in for the source websites. A page that is not given answers 503. */
const site = (pages: Record<string, string | Buffer>) => async (url: string) => {
  const key = Object.keys(pages).find((k) => url.endsWith(k));
  const page = key && pages[key];
  return page ? new Response(typeof page === "string" ? page : new Uint8Array(page)) : new Response("", { status: 503 });
};
const freshDb = async () => { const db = drizzle(new PGlite(), { schema }); await migrate(db, { migrationsFolder }); return db; };

test("an update adds new IPOs with their logo, and a failed page never erases what is known", async () => {
  const db = await freshDb();
  const ipos = await openIpoStore(db, { ipos: [{ id: "older-ipo", name: "Older", board: "SME", open: "2026-11-01" }] });
  const list = `<table>${row("x-ipo", "X Ltd", "2.5")}${row("y-ipo", "Y Ltd")}</table>`;
  const get = site({ "/ipo-gmp-live/331/": list, "/mainboard/": '<a href="/ipo/x-ipo/9/"><a href="/ipo/y-ipo/8/">', "/ipo/x-ipo/9/": PAGE, "/x.png": PNG });
  const done = await updateIpos({ ipos, get });
  expect(done).toMatchObject({ total: 2, added: ["x-ipo", "y-ipo"] });
  const x = { id: "x-ipo", detail: { facts: [{ label: "Price", value: "₹194" }] }, subscription: { total: 2.5 } };
  expect(ipos.all().ipos).toMatchObject([x, { id: "y-ipo", detail: null }, { id: "older-ipo" }]);

  const app = await buildApp({ community: { db, ipos, auth: createAuth(db, { secret: "s".repeat(32), baseURL: "http://localhost:3000" }) } });
  const logo = await app.inject("/logos/x-ipo");
  expect([logo.statusCode, logo.headers["content-type"], logo.rawPayload.equals(PNG)]).toEqual([200, "image/png", true]);
  expect((await app.inject("/logos/y-ipo")).statusCode).toBe(404);

  // Every company page down: the run fails so that it is repeated, and the saved details stay.
  await expect(updateIpos({ ipos, get: site({ "/ipo-gmp-live/331/": `<table>${row("x-ipo", "X Ltd")}</table>` }) })).rejects.toThrow("No company page");
  await expect(updateIpos({ ipos, get: site({ "/ipo-gmp-live/331/": "<p>Busy</p>" }) })).rejects.toThrow("empty");
  expect((await openIpoStore(db, { ipos: [] })).all().ipos).toMatchObject([x, { id: "y-ipo" }, { id: "older-ipo" }]);
}, 60_000);

test("the job runs every two hours, and a failure is tried again after an hour", async () => {
  const db = await freshDb();
  let runs = 0;
  const at = (time: string, fails = false) => everyTwoHours(db, "ipos", async () => { runs++; if (fails) throw new Error("down"); return runs; }, new Date(`2026-12-25T${time}:00Z`));
  await at("10:00"); await at("10:10"); await at("11:50");
  expect(runs).toBe(1);
  await expect(at("12:00", true)).rejects.toThrow("down");
  await at("12:50");
  expect(runs).toBe(2);
  await at("13:01"); await at("15:00");
  expect(runs).toBe(3);
  await at("15:01");
  expect(runs).toBe(4);
}, 60_000);
