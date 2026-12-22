import type { CollectionEntry } from "astro:content";
import { slugifyStr } from "./slugify";

export function getPostThumbUrl(data: CollectionEntry<"blog">["data"]): string {
  const { ogImage, title } = data;
  if (typeof ogImage === "string" && ogImage.length > 0) return ogImage;
  if (ogImage && typeof ogImage === "object" && "src" in ogImage) {
    return ogImage.src;
  }
  return `/posts/${slugifyStr(title)}/index.png`;
}

export function absoluteUrl(path: string, origin: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return new URL(path.startsWith("/") ? path : `/${path}`, origin).href;
}
