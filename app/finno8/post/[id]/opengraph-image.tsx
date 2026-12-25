import { notFound } from "next/navigation";
import { excerpt } from "@/finno8/share";
import { shareImage, size } from "../../ShareImage";
import { readPost } from "./data";

export { size };
export const contentType = "image/png";
export const alt = "Post on IPO Bell";

export default async function PostImage({ params }: { params: Promise<{ id: string }> }) {
  const post = await readPost((await params).id);
  if (!post) notFound();
  const text = excerpt(post.body, 190);
  return shareImage({ title: post.author, note: post.ipo && `${post.ipo} IPO`, children: <div style={{ display: "flex", fontSize: text.length > 90 ? 40 : 56, lineHeight: 1.35 }}>{text}</div> });
}
