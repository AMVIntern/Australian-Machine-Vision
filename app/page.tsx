import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import { SITE_URL } from "@/lib/utils";
import { jsonLdScript, ORGANIZATION_ID, SERVICE_JSON_LD } from "@/lib/structured-data";
import { Hero } from "@/components/home/hero";
import { ClientLogos } from "@/components/home/client-logos";
import { MethodologyTeaser } from "@/components/home/methodology-teaser";
import { IndustriesTeaser } from "@/components/home/industries-teaser";
import { Pipeline } from "@/components/home/pipeline";
import { CapabilitiesGrid } from "@/components/home/capabilities-grid";
import { Differentiators } from "@/components/home/differentiators";
import { CameraTeardown } from "@/components/home/camera-teardown";
import { ProductionStrip } from "@/components/home/production-strip";
import { NumbersBand } from "@/components/home/numbers-band";
import { SupportReach } from "@/components/home/support-reach";
import { FinalCTA } from "@/components/home/final-cta";

export const metadata: Metadata = pageMetadata({
  absoluteTitle: "Australian Machine Vision | Automated Inspection Systems",
  shareTitle: "Australian Machine Vision",
  description:
    "Custom machine vision and automated inspection systems for any industry. Australian engineered, with 25+ years of experience, in-house software and AI.",
  path: "/",
});

const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "Australian Machine Vision",
      alternateName: "AMV",
      inLanguage: "en-AU",
      publisher: { "@id": ORGANIZATION_ID },
    },
    SERVICE_JSON_LD,
  ],
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(homeJsonLd)} />
      <Hero />
      <ClientLogos />
      <NumbersBand />
      <Differentiators />
      <CameraTeardown />
      <CapabilitiesGrid />
      <MethodologyTeaser />
      <IndustriesTeaser />
      <Pipeline />
      <ProductionStrip />
      <SupportReach />
      <FinalCTA />
    </>
  );
}
