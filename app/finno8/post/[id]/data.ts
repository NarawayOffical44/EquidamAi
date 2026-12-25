import { cache } from "react";
import { getCommunity } from "@/finno8/server";
import { sharedPost } from "@/finno8/share";

/** The post and the name of its IPO, read once per request. */
export const readPost = cache(async (id: string) => {
  const c = await getCommunity();
  const post = c && await sharedPost(c.db, id);
  return post ? { ...post, ipo: c.ipos.all().ipos.find((i) => i.id === post.ipoId)?.name } : null;
});
