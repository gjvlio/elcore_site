import { ImageResponse } from "next/og"

export const alt = "elcore. — Geuel John Rivera"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #0b1610 0%, #11241a 55%, #0c1a13 100%)",
          color: "#eef7f1",
          fontFamily: "monospace",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 22,
            color: "#6ee7b7",
            letterSpacing: "0.08em",
          }}
        >
          <span>PORTFOLIO // 2027</span>
          <span>AI/ML • CV • FULL-STACK</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              fontSize: 92,
              fontWeight: 800,
              letterSpacing: "-0.04em",
              lineHeight: 1,
              color: "#34d399",
            }}
          >
            elcore.
          </div>
          <div
            style={{
              fontSize: 34,
              color: "#d1fae5",
              maxWidth: 920,
              lineHeight: 1.3,
              fontFamily: "sans-serif",
            }}
          >
            Geuel John Rivera — Building AI/ML & Computer Vision systems, custom languages, and full-stack web apps.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(110, 231, 183, 0.22)",
            paddingTop: 24,
            fontSize: 20,
            color: "#86efac",
          }}
        >
          <span>PUP BSCS &apos;27</span>
          <span>elcore.studio</span>
        </div>
      </div>
    ),
    { ...size },
  )
}
