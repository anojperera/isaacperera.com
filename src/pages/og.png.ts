import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import {
  generateOgImageForPost,
  generateOgImageForSite,
} from "@utils/generateOgImages";
import getSortedPosts from "@utils/getSortedPosts";
import { getPostThumbUrl } from "@utils/getPostThumb";

export const GET: APIRoute = async () => {
  const latest = getSortedPosts(await getCollection("blog"))[0];
  if (!latest) {
    return new Response(await generateOgImageForSite(), {
      headers: { "Content-Type": "image/png" },
    });
  }

  const thumb = getPostThumbUrl(latest.data);
  if (/^https?:\/\//i.test(thumb)) {
    const remote = await fetch(thumb);
    if (remote.ok) {
      return new Response(await remote.arrayBuffer(), {
        headers: {
          "Content-Type": remote.headers.get("content-type") || "image/jpeg",
        },
      });
    }
  }

  return new Response(await generateOgImageForPost(latest), {
    headers: { "Content-Type": "image/png" },
  });
};
