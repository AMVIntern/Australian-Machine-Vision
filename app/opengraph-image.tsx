import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt =
  "Australian Machine Vision - machine vision and automated inspection";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const logo = await readFile(join(process.cwd(), "public/amv-logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div style={{ height: "100%", width: "100%", display: "flex", fontFamily: "sans-serif" }}>
        {/* Logo panel: the logo's black triangle needs a light ground */}
        <div
          style={{
            width: 500,
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#ffffff",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={420} height={227} alt="" />
        </div>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "0 64px",
            background: "linear-gradient(135deg, #0f766e 0%, #0d9488 55%, #14a49c 100%)",
            color: "white",
          }}
        >
          <div style={{ fontSize: 56, fontWeight: 800, lineHeight: 1.1 }}>
            Inspection systems engineered for real world performance
          </div>
          <div style={{ fontSize: 28, marginTop: 32, opacity: 0.92 }}>
            Machine vision and automated inspection
          </div>
          <div style={{ fontSize: 26, marginTop: 10, opacity: 0.85 }}>amvco.com.au</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
