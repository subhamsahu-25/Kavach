import { ImageResponse } from "next/og";
import { headers } from "next/headers";
import qrcode from "qrcode-generator";
import { loadSlip } from "@/lib/slips";
import { formatClock, sessionRef } from "@/lib/format";
import { originFromHeaders } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "Kavach incident receipt";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#151713";
const PAPER = "#eff1ea";
const SHEET = "#ffffff";
const NAVY = "#13294b";
const SLIP = "#fbfbf6";
const CARBON = "#4a4f46";
const RED = "#c92a22";

function qrMatrix(value: string): boolean[][] {
  const code = qrcode(0, "L");
  code.addData(value);
  code.make();
  const count = code.getModuleCount();
  return Array.from({ length: count }, (_, row) =>
    Array.from({ length: count }, (_, col) => code.isDark(row, col)),
  );
}

function QrCode({ value, px }: { value: string; px: number }) {
  const matrix = qrMatrix(value);
  const cell = Math.floor(px / matrix.length);
  const width = cell * matrix.length;
  return (
    <div style={{ display: "flex", flexDirection: "column", width, height: width }}>
      {matrix.map((row, rowIndex) => (
        <div key={rowIndex} style={{ display: "flex", flexDirection: "row", height: cell }}>
          {row.map((dark, colIndex) => (
            <div
              key={colIndex}
              style={{
                width: cell,
                height: cell,
                backgroundColor: dark ? INK : SHEET,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pack = await loadSlip(id).catch(() => null);
  const origin = originFromHeaders(await headers());
  const href = origin ? `${origin}/case/${id}` : "";

  if (!pack) {
    return new ImageResponse(
      (
        <div
          style={{
            display: "flex",
            width: "100%",
            height: "100%",
            backgroundColor: PAPER,
            padding: 48,
          }}
        >
          <div
            style={{
              display: "flex",
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: SHEET,
              border: `2px solid ${INK}`,
              fontSize: 44,
              color: CARBON,
            }}
          >
            Kavach receipt unavailable
          </div>
        </div>
      ),
      { ...size },
    );
  }

  const ref = sessionRef(pack.startedAt);
  const charges = pack.tactics.slice(0, 5);
  const riskColor = pack.risk.level === "high" ? RED : pack.risk.level === "suspicious" ? "#9a5b00" : "#1d6b4f";

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", backgroundColor: PAPER, padding: 32 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, backgroundColor: SHEET, border: `2px solid ${INK}` }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              backgroundColor: NAVY,
              color: SLIP,
              padding: "16px 28px",
              fontSize: 20,
              letterSpacing: 3,
            }}
          >
            <span>KAVACH · INCIDENT RECEIPT</span>
            <span>{ref}</span>
          </div>

          <div style={{ display: "flex", flex: 1, flexDirection: "row", padding: 40 }}>
            <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingRight: 40 }}>
              <span style={{ fontSize: 62, fontWeight: 700, color: INK, lineHeight: 1.05 }}>Incident receipt</span>

              <div style={{ display: "flex", flexDirection: "row", marginTop: 26, borderTop: `2px solid ${INK}`, borderBottom: `2px solid ${INK}`, paddingTop: 16, paddingBottom: 16 }}>
                <div style={{ display: "flex", flexDirection: "column", width: 170 }}>
                  <span style={{ fontSize: 15, color: CARBON, letterSpacing: 2 }}>DURATION</span>
                  <span style={{ fontSize: 24, color: INK, marginTop: 6 }}>{formatClock(pack.durationSeconds)}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", width: 170 }}>
                  <span style={{ fontSize: 15, color: CARBON, letterSpacing: 2 }}>RISK</span>
                  <span style={{ fontSize: 24, color: riskColor, marginTop: 6 }}>
                    {pack.risk.score}/100
                  </span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", width: 170 }}>
                  <span style={{ fontSize: 15, color: CARBON, letterSpacing: 2 }}>CHARGES</span>
                  <span style={{ fontSize: 24, color: INK, marginTop: 6 }}>{pack.tactics.length}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", width: 190 }}>
                  <span style={{ fontSize: 15, color: CARBON, letterSpacing: 2 }}>DATE</span>
                  <span style={{ fontSize: 24, color: INK, marginTop: 6 }}>{pack.generatedAt.slice(0, 10)}</span>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", marginTop: 24 }}>
                <span style={{ fontSize: 15, color: CARBON, letterSpacing: 2 }}>ITEMIZED CHARGES</span>
                {charges.length ? (
                  charges.map((tactic, index) => (
                    <div
                      key={tactic.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 21,
                        color: INK,
                        ...(index === 0 ? {} : { borderTop: `1px solid #c9ccc2` }),
                        paddingTop: index === 0 ? 8 : 10,
                        paddingBottom: 10,
                      }}
                    >
                      <span>{tactic.label}</span>
                      <span style={{ color: RED }}>{tactic.count}x</span>
                    </div>
                  ))
                ) : (
                  <span style={{ fontSize: 21, color: CARBON, marginTop: 10 }}>None</span>
                )}
              </div>

              <div style={{ display: "flex", flex: 1 }} />
              <span style={{ fontSize: 17, color: CARBON }}>Scan the QR to open the full receipt. Text evidence only, no call audio stored.</span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", width: 400, alignItems: "center", justifyContent: "center" }}>
              <div style={{ display: "flex", padding: 18, backgroundColor: SHEET, border: `2px solid ${INK}` }}>
                {href ? <QrCode value={href} px={336} /> : <span style={{ fontSize: 20, color: CARBON }}>QR unavailable</span>}
              </div>
              <span style={{ fontSize: 16, color: CARBON, marginTop: 14, letterSpacing: 2 }}>{ref}</span>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
