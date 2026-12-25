/** Turns pages of the source websites into plain data. No network here, so every rule can be tested. */
import { type HTMLElement, NodeType, parse } from "node-html-parser";

export type Row = {
  name: string; board: "SME" | "MAINBOARD"; kind: string; price: number | null; lot: number | null; sizeCr: number | null;
  open: string | null; close: string | null; allotment: string | null; listing: string | null;
  updated: string; allotted: boolean; listingGainPct: number | null;
};
type Table = { title: string; header: string[]; rows: string[][] };

const page = (html: string) => {
  const root = parse(html);
  for (const t of root.querySelectorAll("script, style")) t.remove();
  return root;
};

/** Visible text, with the spaces that inline tags leave behind repaired: "₹ 14,994" becomes "₹14,994". */
export function text(node?: HTMLElement | null) {
  const parts: string[] = [];
  const walk = (n: HTMLElement) => {
    for (const c of n.childNodes) {
      if (c.nodeType === NodeType.TEXT_NODE) parts.push(c.text.trim());
      else if (c.nodeType === NodeType.ELEMENT_NODE) walk(c as HTMLElement);
    }
  };
  if (node) walk(node);
  return parts.filter(Boolean).join(" ").replace(/\s+/g, " ").replace(/₹\s+/g, "₹").replace(/\s+([,.)])/g, "$1").trim();
}

export function number(value: unknown) {
  if (typeof value === "number") return value;
  const m = typeof value === "string" && value.match(/-?\d[\d,]*(?:\.\d+)?/);
  return m ? Number(m[0].replaceAll(",", "")) : null;
}

export const nameKey = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\b(ltd|limited|ipo|india|the)\b/g, " ").split(/\s+/).filter(Boolean).join(" ");

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** "28-Dec" as an ISO date, in the year that puts it nearest to today. */
export function day(value: string, today: string) {
  const m = value.match(/^\s*(\d{1,2})-([A-Za-z]{3})/);
  const month = m ? MONTHS.indexOf(m[2].toLowerCase()) : -1;
  if (!m || month < 0) return null;
  const now = Date.parse(today), year = Number(today.slice(0, 4));
  const options = [year - 1, year, year + 1].map((y) => new Date(Date.UTC(y, month, Number(m[1])))).filter((d) => d.getUTCMonth() === month);
  return options.sort((a, b) => Math.abs(a.getTime() - now) - Math.abs(b.getTime() - now))[0]?.toISOString().slice(0, 10) ?? null;
}

/** InvestorGain's list of current IPOs. */
export function ipoList(html: string, today: string) {
  const rows: (Row & { path: string; times: number | null })[] = [];
  for (const tr of page(html).querySelector("table")?.querySelectorAll("tr") ?? []) {
    const cells = new Map(tr.querySelectorAll("td").map((td) => [td.getAttribute("data-label") ?? "", td]));
    const cell = (label: string) => text(cells.get(label));
    const name = cells.get("Name");
    const link = name?.querySelectorAll("a").find((a) => a.getAttribute("href")?.startsWith("/gmp/"));
    if (!link) continue;
    const kind = text(name!.querySelector(".badge")), gain = text(name).match(/\((-?[\d.]+)%\)/);
    rows.push({
      name: text(link), board: kind.includes("SME") ? "SME" : "MAINBOARD", kind,
      price: number(cell("Price (₹)")), lot: number(cell("Lot")), sizeCr: number(cell("IPO Size")),
      open: day(cell("Open"), today), close: day(cell("Close"), today), allotment: day(cell("BoA Dt"), today), listing: day(cell("Listing"), today),
      updated: cell("Updated-On"), allotted: text(name).includes("Allotted"), listingGainPct: gain ? Number(gain[1]) : null,
      path: link.getAttribute("href")!, times: number(cell("Sub")),
    });
  }
  return rows;
}

const CATEGORIES = ["QIB", "NII", "bNII", "sNII", "Retail", "Employee", "Shareholder"];
/** Chittorgarh's subscription figures, by company name. */
export function subscriptions(json: string) {
  const data = JSON.parse(json) as { reportTableData?: Record<string, unknown>[] };
  return new Map((data.reportTableData ?? []).flatMap((r) => {
    const link = parse(String(r.Company ?? "")).querySelector("a[href]");
    if (!link) return [];
    return [[nameKey(text(link)), {
      path: link.getAttribute("href")!.replace(/^https?:\/\/[^/]+/, ""), total: number(r["Total (x)"]), asOf: (r["Subscription as on"] as string) || null,
      categories: CATEGORIES.flatMap((label) => { const times = number(r[`${label} (x)`]); return times === null ? [] : [{ label, times }]; }),
    }] as const];
  }));
}

/** Every IPO page linked from a Chittorgarh list, by company name. */
export const ipoLinks = (html: string) =>
  new Map([...html.matchAll(/\/ipo\/([a-z0-9-]+)\/(\d+)/g)].map(([, slug, n]) => [nameKey(slug.replaceAll("-", " ")), `/ipo/${slug}/${n}/`]));

const TABLES = {
  reservation: /^Issue Reservation$/, lots: /^IPO Lot Size$/, financials: /^(Company Financials.*|.*Financial Information.*)$/,
  kpis: /^Key Performance Indicator.*$/, valuation: /^IPO Valuation$/, shareholding: /^Shareholding Structure$/, objects: /^IPO Objects of the Issue$/,
  bids: /^IPO Subscription Status$/, anchor: /^IPO Anchor Investors$/, anchorSplit: /^Anchor Investor Category-wise Allotment$/,
  sellers: /^Offer For Sale - Selling Shareholders?$/,
};
const OFFICIAL = /^https:\/\/(www\.)?(sebi\.gov\.in|bseindia\.com|nseindia\.com|nsearchives\.nseindia\.com|bsesme\.com)\//;

/** One IPO's page on Chittorgarh. */
export function detail(html: string) {
  const root = page(html);
  const outline = root.querySelectorAll("h2, h3, h4, table");
  const heading = (title: RegExp) => outline.findIndex((n) => n.tagName !== "TABLE" && title.test(text(n)));
  const table = (title: RegExp): Table | null => {
    const at = heading(title);
    if (at < 0) return null;
    // A missing table must not borrow the next section's one.
    const next = outline.slice(at + 1).find((n) => n.tagName === "TABLE" || n.tagName === "H2");
    if (next?.tagName !== "TABLE") return null;
    const [header, ...rows] = next.querySelectorAll("tr").map((tr) => tr.querySelectorAll("th, td").map(text)).filter((r) => r.some(Boolean));
    return rows.length ? { title: text(outline[at]), header, rows } : null;
  };
  const facts = [
    ...root.querySelectorAll("li.ipo-stat").map((li) => ({ label: text(li.querySelector(".ipo-stat__label")), value: text(li.querySelector(".ipo-stat__value")) })),
    ...root.querySelectorAll(".ipo-fact").map((f) => ({ label: text(f.querySelector("dt")), value: text(f.querySelector("dd")) })),
  ].filter((f) => f.label && f.value);
  const registrar = outline[heading(/^IPO Registrar$/)]?.parentNode;
  const leads = outline[heading(/^IPO Lead Manager\(s\)$/)]?.parentNode;
  const documents = new Map<string, string>();
  for (const a of root.querySelectorAll("a")) {
    const url = a.getAttribute("href") ?? "";
    if (OFFICIAL.test(url) && /rhp|prospectus/i.test(text(a)) && !documents.has(url)) documents.set(url, text(a));
  }
  return {
    ...(Object.fromEntries(Object.entries(TABLES).map(([k, title]) => [k, table(title)])) as Record<keyof typeof TABLES, Table | null>),
    facts,
    timeline: root.querySelectorAll("li.ipo-tl__item").flatMap((li) => {
      const date = li.querySelector("time")?.getAttribute("datetime");
      return date ? [{ label: text(li.querySelector(".ipo-tl__label")), date }] : [];
    }),
    registrar: registrar ? { name: text(registrar.querySelector(".registrar-name")), website: registrar.querySelector("a.registrar-website")?.getAttribute("href") ?? null } : null,
    leadManagers: (leads?.querySelectorAll("a") ?? []).filter((a) => a.getAttribute("href")?.includes("lead-manager") && !text(a).includes("Lead Manager")).map(text),
    documents: [...documents].map(([url, label]) => ({ label, url })),
  };
}

const LOGOS = "https://www.chittorgarh.net/images/ipo/";
/** The company logo on an IPO page. Only pictures from the IPO logo folder count. */
export function logoUrl(html: string) {
  for (const [, url] of html.matchAll(/url=(https%3A%2F%2F[^&"\s]+)/g)) {
    try { const plain = decodeURIComponent(url); if (plain.startsWith(LOGOS)) return plain; } catch { /* a broken address is skipped */ }
  }
  return null;
}
