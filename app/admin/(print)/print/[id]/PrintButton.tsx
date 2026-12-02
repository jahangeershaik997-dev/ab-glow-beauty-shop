"use client";

export function PrintButton() {
  return (
    <button onClick={() => window.print()} style={{ background: "#C99D2F", color: "#14237E", fontWeight: 700, border: 0, borderRadius: 999, padding: "8px 16px", cursor: "pointer" }}>
      Print / Save PDF
    </button>
  );
}
