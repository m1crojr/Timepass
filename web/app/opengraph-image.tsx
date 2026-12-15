import { ImageResponse } from "next/og";
import { BRAND } from "@/lib/brand";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${BRAND.name}: ${BRAND.tagline}`;
export default function OG() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 96, background: "#f6f5fb", color: "#16151d" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <div style={{ width: 96, height: 96, borderRadius: 24, background: "#4338ca", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <div style={{ width: 26, height: 32, borderRadius: 4, background: "#fff" }} /><div style={{ width: 26, height: 32, borderRadius: 4, background: "rgba(255,255,255,.7)" }} />
        </div>
        <div style={{ fontSize: 72, fontWeight: 700 }}>{BRAND.name}</div>
      </div>
      <div style={{ fontSize: 48, marginTop: 40, maxWidth: 900 }}>{BRAND.tagline}</div>
    </div>,
    size,
  );
}
