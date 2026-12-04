import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Australian Machine Vision logo";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Link previews show just the AMV logo, centred on white.
export default async function OpengraphImage() {
  const logo = await readFile(join(process.cwd(), "public/amv-logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
        }}
      >
        {/* Fits inside the centre 630px square, so square-cropped previews keep the whole logo */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} width={580} height={314} alt="" />
      </div>
    ),
    { ...size }
  );
}
