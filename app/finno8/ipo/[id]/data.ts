import { cache } from "react";
import { getCommunity } from "@/finno8/server";
import { ipoFacts } from "@/finno8/share";

export const readIpo = cache(async (id: string) => {
  const ipos = (await getCommunity())?.ipos;
  const ipo = ipos?.all().ipos.find((i) => i.id === id);
  return ipos && ipo ? { ...ipo, facts: ipoFacts(ipo), storedLogo: () => ipos.logo(id) } : null;
});
