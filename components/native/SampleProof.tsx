"use client";

import type { UiStrings } from "@/lib/ui-strings";

export default function SampleProof({ strings }: { strings: UiStrings }) {
  const s = strings.samples;
  const ask = (kind: string) => {
    window.dispatchEvent(new CustomEvent("seamless:sample", { detail: { kind } }));
  };
  const pairs = [
    { kind: "limestone", label: s.limestone, before: "/samples/limestone-before.png", after: "/samples/limestone-after.png" },
    { kind: "twill", label: s.twill, before: "/samples/twill-before.png", after: "/samples/twill-after.png" },
  ];
  return (
    <section className="proof wrap" aria-labelledby="proof-title" data-shipsite-sample>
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
                <span className="proof-cap">{s.before}</span>
              </div>
              <div className="proof-fig">
                <img src={p.after} alt={`${p.label}: ${s.after}`} width={420} height={420} loading="lazy" />
                <span className="proof-cap proof-cap-after">{s.after}</span>
              </div>
            </div>
            <button type="button" className="btn btn-ghost" onClick={() => ask(p.kind)}>
              {s.try}: {p.label}
            </button>
          </figure>
        ))}
      </div>
    </section>
  );
}
