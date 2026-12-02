import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Customer Stories",
    description:
      "Customer stories and case studies from Australian Machine Vision are coming soon.",
    path: "/customer-stories",
  }),
  // Thin placeholder page until approved case studies exist: keep it out of the index.
  robots: { index: false, follow: true },
};

export default function CustomerStoriesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
