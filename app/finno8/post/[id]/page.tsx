import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { excerpt, previewPicture } from "@/finno8/share";
import { ShareLinks } from "../../ShareLinks";
import { readPost } from "./data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await readPost((await params).id);
  if (!post) notFound();
  const title = post.ipo ? `${post.author} on ${post.ipo} IPO` : `${post.author} on IPO Bell`, description = excerpt(post.body, 160);
  const images = post.image ? { images: [{ url: previewPicture(post.image), width: 1200, height: 630, type: "image/jpeg", alt: `Picture posted by ${post.author}` }] } : {};
  return {
    title: { absolute: title }, description, alternates: { canonical: `/finno8/post/${post.id}` },
    // People's posts open for anyone with the link, but are kept out of search results.
    robots: { index: false },
    openGraph: { type: "article", siteName: "IPO Bell", url: `/finno8/post/${post.id}`, title, description, ...images },
    twitter: { card: "summary_large_image", title, description, ...images },
  };
}

export default async function PostPage({ params }: Props) {
  const post = await readPost((await params).id);
  if (!post) notFound();
  const count = (n: number, one: string) => n > 0 && <span>{n} {n === 1 ? one : `${one}s`}</span>;
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="text-xl! font-bold">{post.author}</h1>
      <p className="mt-1! text-sm text-gray-600">
        <time dateTime={post.createdAt.toISOString()}>{post.createdAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}</time>
        {post.ipo && <> · <Link href={`/finno8/ipo/${post.ipoId}`} className="underline">{post.ipo} IPO</Link></>}
      </p>
      <p className="mt-6! whitespace-pre-wrap break-words text-lg">{post.body}</p>
      {post.image && <Image src={post.image} alt={`Picture posted by ${post.author}`} width={1080} height={1080} className="mt-6 h-auto w-full rounded-xl border border-gray-200" />}
      <p className="mt-6! flex gap-4 text-sm text-gray-600">{count(post.score, "like")}{count(post.commentCount, "comment")}</p>
      <ShareLinks path={`/finno8/post/${post.id}`} />
    </main>
  );
}
