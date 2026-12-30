"use client";

import { useEffect, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

type SampleReadout = {
  width: number;
  height: number;
  mode: string;
  seamWidthPx: number;
  maxHorizontal: number;
  maxVertical: number;
  maxCorners: number;
};

export default function SampleProof({ strings }: { strings: UiStrings }) {
  const s = strings.samples;
  const [readouts, setReadouts] = useState<Record<string, SampleReadout>>({});

  useEffect(() => {
    const onResult = (e: Event) => {
      const d = (e as CustomEvent<SampleReadout & { name?: string }>).detail;
      if (!d?.name) return;
      const name = d.name.toLowerCase();
      const matched = ["limestone", "twill"].find((kind) => name.includes(kind));
      if (!matched) return;
      const { name: _n, ...rest } = d;
      setReadouts((prev) => ({ ...prev, [matched]: rest as SampleReadout }));
    };
    const onReset = () => setReadouts({});
    window.addEventListener("seamless:sampleresult", onResult);
    window.addEventListener("seamless:reset", onReset);
    return () => {
      window.removeEventListener("seamless:sampleresult", onResult);
      window.removeEventListener("seamless:reset", onReset);
    };
  }, []);

  const ask = (kind: string) => {
    window.dispatchEvent(new CustomEvent("seamless:sample", { detail: { kind } }));
  };
  const pairs = [
    { kind: "limestone", label: s.limestone, before: "/samples/limestone-before.png", after: "/samples/limestone-after.png" },
    { kind: "twill", label: s.twill, before: "/samples/twill-before.png", after: "/samples/twill-after.png" },
  ];
  return (
    <section aria-labelledby="proof-title" data-shipsite-sample data-product-demo="public-sample">
      <div className="proof wrap">
      <div className="section-head">
        <h2 id="proof-title">{s.heading}</h2>
        <div className="section-body"><p className="lede">{s.intro}</p></div>
      </div>
      <div className="proof-grid">
        {pairs.map((p) => (
          <figure key={p.kind} className="proof-card">
            <figcaption className="proof-name">{p.label}</figcaption>
            <div className="proof-figs">
              <div className="proof-fig">
                <img src={p.before} alt={`${p.label}: ${s.before}`} width={420} height={420} loading="lazy" />
                <span className="proof-cap">{p.label} — {s.before}</span>
              </div>
              <div className="proof-fig">
                <img src={p.after} alt={`${p.label}: ${s.after}`} width={420} height={420} loading="lazy" />
                <span className="proof-cap proof-cap-after">{p.label} — {s.after}</span>
              </div>
            </div>
            <button type="button" className="btn btn-ghost" data-demo-sample onClick={() => ask(p.kind)}>
              {s.try}: {p.label}
            </button>
            {readouts[p.kind] ? (
              <p className="proof-readout" data-demo-result>
                {p.label} — {readouts[p.kind].width}×{readouts[p.kind].height} px, {readouts[p.kind].mode === "mirror" ? "mirror" : "offset blend"}{" "}
                {readouts[p.kind].seamWidthPx > 0 ? `seam ${readouts[p.kind].seamWidthPx} px, ` : ""}
                edge check h {readouts[p.kind].maxHorizontal} / v {readouts[p.kind].maxVertical} / corner {readouts[p.kind].maxCorners}.
              </p>
            ) : null}
          </figure>
        ))}
      </div>
      </div>
    </section>
  );
}
