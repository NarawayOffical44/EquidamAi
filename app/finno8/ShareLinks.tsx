import { headers } from "next/headers";
import { appLink, PLAY } from "@/finno8/share";

/** Opens this page in the app. Without the app, the first button leads to Google Play too. */
export async function ShareLinks({ path }: { path: string }) {
  const userAgent = (await headers()).get("user-agent");
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      {/Android/i.test(userAgent ?? "") && <a href={appLink(path, userAgent)} className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white">Open in IPO Bell</a>}
      <a href={PLAY} className="rounded-lg border border-gray-300 px-5 py-3 font-semibold">Get it on Google Play</a>
    </div>
  );
}
