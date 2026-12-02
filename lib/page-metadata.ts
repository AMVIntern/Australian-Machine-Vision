import type { Metadata } from "next";
import { alt, size } from "@/app/opengraph-image";

export const SITE_NAME = "Australian Machine Vision";

// Next replaces, not merges, the layout's openGraph and twitter objects when a
// page sets its own, so each page sets the full set here. Without it pages lose
// og:url, og:site_name and og:locale, and inherit the home page's Twitter card.
export function pageMetadata({
  title,
  absoluteTitle,
  description,
  path,
  publishedTime,
}: {
  /** Page part of the title; the layout template adds " | Australian Machine Vision". */
  title?: string;
  /** Full title used as is, for pages whose title must not take the template. */
  absoluteTitle?: string;
  description: string;
  /** Site-relative path, e.g. "/blog". */
  path: string;
  /** Set for articles: renders og:type article with its publish date. */
  publishedTime?: string;
}): Metadata {
  const fullTitle = absoluteTitle ?? `${title} | ${SITE_NAME}`;
  // The file-based app/opengraph-image only reaches pages that set no openGraph.
  const images = [{ url: "/opengraph-image", width: size.width, height: size.height, alt }];
  const shared = {
    url: path,
    siteName: SITE_NAME,
    locale: "en_AU",
    title: fullTitle,
    description,
    images,
  };
  return {
    title: absoluteTitle ? { absolute: absoluteTitle } : title,
    description,
    alternates: { canonical: path },
    openGraph: publishedTime
      ? { ...shared, type: "article", publishedTime }
      : { ...shared, type: "website" },
    twitter: { card: "summary_large_image", title: fullTitle, description, images },
  };
}
