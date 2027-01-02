import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import SeamlessTool from "@/components/native/SeamlessTool";
import SampleProof from "@/components/native/SampleProof";
import { CopyTableBlock, renderInline, richParagraphs, sentenceLines, type CopyTable } from "@/components/native/rich";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent } from "@/lib/content";
import type { Route, SiteConfig } from "@/lib/site-config";

type Section = {
  id?: string;
  title?: string;
  body?: string;
  items?: Array<{ title?: string; body?: string }>;
  steps?: Array<{ title?: string; body?: string }>;
  table?: CopyTable;
};

type FaqEntry = { question?: string; answer?: string; q?: string; a?: string };

/** Code-drawn landing points for the long explanatory sections. */
function SectionFigure({ id }: { id: string }) {
  if (id === "how-offset-blend") {
    return (
      <figure className="section-figure">
        <svg viewBox="0 0 560 240" role="img" aria-label="Diagram of offset blend: the original tile is shifted by half its width and height, and the old outer seams move to the middle where they are blended">
          <rect x="0" y="0" width="560" height="240" fill="none" />
          <rect x="30" y="50" width="140" height="140" rx="6" fill="#dde3df" stroke="#9aa8a1" />
          <text x="100" y="215" textAnchor="middle" fontSize="13" fill="#3c4642">Original tile</text>
          <path d="M 185 120 h 70 m -10 -7 l 10 7 l -10 7" stroke="#0d6b54" strokeWidth="2.5" fill="none" />
          <g transform="translate(270,50)">
            <rect x="0" y="0" width="140" height="140" rx="6" fill="#f6f8f6" stroke="#9aa8a1" />
            <rect x="0" y="0" width="70" height="70" rx="0" fill="#e7ede9" />
            <rect x="70" y="70" width="70" height="70" rx="0" fill="#e7ede9" />
            <line x1="70" y1="0" x2="70" y2="140" stroke="#0d6b54" strokeWidth="2.5" />
            <line x1="0" y1="70" x2="140" y2="70" stroke="#0d6b54" strokeWidth="2.5" />
            <text x="70" y="33" textAnchor="middle" fontSize="11" fill="#0d6b54">blend band</text>
          </g>
          <text x="270" y="215" textAnchor="middle" fontSize="13" fill="#3c4642">Offset by half — seams land mid-tile</text>
          <path d="M 425 120 h 45 m -10 -7 l 10 7 l -10 7" stroke="#0d6b54" strokeWidth="2.5" fill="none" />
          <g transform="translate(485,50)">
            <rect x="0" y="0" width="70" height="70" rx="4" fill="#e7ede9" stroke="#0d6b54" />
            <rect x="0" y="70" width="70" height="70" rx="4" fill="#f6f8f6" stroke="#9aa8a1" />
            <rect x="70" y="0" width="70" height="70" rx="4" fill="#f6f8f6" stroke="#9aa8a1" />
            <rect x="70" y="70" width="70" height="70" rx="4" fill="#e7ede9" stroke="#0d6b54" />
          </g>
          <text x="520" y="215" textAnchor="middle" fontSize="13" fill="#3c4642">2x2 repeats</text>
        </svg>
        <figcaption>Offset blend moves the old outer edges to the middle of the tile, where the blend band mixes them away.</figcaption>
      </figure>
    );
  }
  if (id === "worked_example") {
    const stepTiles: Array<[string, string, string]> = [
      ["1", "Load", "drop photo"],
      ["2", "Offset blend", "shift half"],
      ["3", "Seam width", "raise slowly"],
      ["4", "3x3 check", "joins read"],
      ["5", "Guides", "lines on"],
      ["6", "Corner zoom", "pixel joins"],
      ["7", "Export", "verify PNG"],
    ];
    return (
      <figure className="section-figure">
        <svg viewBox="0 0 560 190" role="img" aria-label="Diagram of the seven steps of the worked example: load, offset blend, seam width, 3x3 check, guides, corner zoom, export">
          <rect x="0" y="0" width="560" height="190" fill="none" />
          {stepTiles.map(([n, label, sub], i) => {
            const x = 16 + i * 76;
            const y = 40;
            return (
              <g key={n} transform={`translate(${x},${y})`}>
                <rect x="0" y="0" width="64" height="86" rx="6" fill={i % 2 === 0 ? "#e7ede9" : "#f6f8f6"} stroke={i === 6 ? "#0d6b54" : "#9aa8a1"} strokeWidth={i === 6 ? 2 : 1} />
                <text x="32" y="24" textAnchor="middle" fontSize="14" fontWeight="600" fill="#0d6b54">{n}</text>
                <text x="32" y="46" textAnchor="middle" fontSize="10" fontWeight="600" fill="#3c4642">{label}</text>
                <text x="32" y="62" textAnchor="middle" fontSize="8.5" fill="#3c4642">{sub.length > 14 ? sub.slice(0, 13) + "…" : sub}</text>
              </g>
            );
          })}
          <line x1="48" y1="130" x2="512" y2="130" stroke="#0d6b54" strokeWidth="2.5" />
          <text x="280" y="160" textAnchor="middle" fontSize="12" fill="#3c4642">load → offset → seam width → check → guides → zoom → export</text>
        </svg>
        <figcaption>The worked example follows these seven steps from photo to verified seamless PNG.</figcaption>
      </figure>
    );
  }
  if (id === "after_export") {
    return (
      <figure className="section-figure">
        <svg viewBox="0 0 560 190" role="img" aria-label="Diagram of the export check: the saved PNG is opened again in the 3x3 preview, where the joins between copies should be invisible">
          <rect x="40" y="30" width="120" height="120" rx="6" fill="#e7ede9" stroke="#9aa8a1" />
          <text x="100" y="168" textAnchor="middle" fontSize="13" fill="#3c4642">Saved PNG</text>
          <path d="M 175 90 h 60 m -10 -7 l 10 7 l -10 7" stroke="#0d6b54" strokeWidth="2.5" fill="none" />
          <g transform="translate(250,30)">
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => (
                <rect key={`${r}-${c}`} x={c * 48} y={r * 48} width="48" height="48" rx="3" fill={(r + c) % 2 === 0 ? "#e7ede9" : "#f6f8f6"} stroke="#9aa8a1" />
              )),
            )}
            <line x1="48" y1="0" x2="48" y2="144" stroke="#0d6b54" strokeWidth="2.5" strokeDasharray="5 5" />
            <line x1="96" y1="0" x2="96" y2="144" stroke="#0d6b54" strokeWidth="2.5" strokeDasharray="5 5" />
          </g>
          <text x="370" y="168" textAnchor="middle" fontSize="13" fill="#3c4642">Reload in 3x3 — joins invisible</text>
        </svg>
        <figcaption>Open the exported file back in the preview at 3x3: if the dashed join lines show no colour step, the texture repeats cleanly.</figcaption>
      </figure>
    );
  }
  if (id === "why-this-one") {
    return (
      <figure className="section-figure">
        <svg viewBox="0 0 560 170" role="img" aria-label="Diagram of local processing: the photo stays in the browser tab, the tiles come back without ever leaving the device">
          <rect x="30" y="30" width="150" height="110" rx="8" fill="#f6f8f6" stroke="#9aa8a1" />
          <rect x="45" y="45" width="120" height="80" rx="4" fill="#dde3df" />
          <text x="105" y="160" textAnchor="middle" fontSize="13" fill="#3c4642">Your photo</text>
          <path d="M 195 85 h 60 m -10 -7 l 10 7 l -10 7" stroke="#0d6b54" strokeWidth="2.5" fill="none" />
          <rect x="270" y="30" width="150" height="110" rx="8" fill="#f6f8f6" stroke="#0d6b54" strokeWidth="2" />
          <text x="345" y="72" textAnchor="middle" fontSize="14" fontWeight="600" fill="#0d6b54">This browser tab</text>
          <text x="345" y="96" textAnchor="middle" fontSize="12" fill="#3c4642">offset blend runs here</text>
          <text x="345" y="114" textAnchor="middle" fontSize="12" fill="#3c4642">no upload, no account</text>
          <path d="M 435 85 h 55 m -10 -7 l 10 7 l -10 7" stroke="#0d6b54" strokeWidth="2.5" fill="none" />
          <g transform="translate(500,45)">
            <rect x="0" y="0" width="40" height="40" rx="4" fill="#e7ede9" stroke="#9aa8a1" />
            <rect x="0" y="40" width="40" height="40" rx="4" fill="#f6f8f6" stroke="#9aa8a1" />
          </g>
          <text x="520" y="160" textAnchor="middle" fontSize="13" fill="#3c4642">Tiles</text>
        </svg>
        <figcaption>The whole pipeline runs in the tab: the photo is never uploaded, and the seamless tiles come back on the spot.</figcaption>
      </figure>
    );
  }
  if (id === "troubleshooting") {
    return (
      <figure className="section-figure">
        <svg viewBox="0 0 560 200" role="img" aria-label="Diagram of the 3x3 repeat preview: nine copies of the tile with the join between copies marked">
          <g transform="translate(120,10)">
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => (
                <rect
                  key={`${r}-${c}`}
                  x={c * 100}
                  y={r * 60}
                  width="100"
                  height="60"
                  rx="3"
                  fill={(r + c) % 2 === 0 ? "#e7ede9" : "#f6f8f6"}
                  stroke="#9aa8a1"
                />
              )),
            )}
            <line x1="100" y1="0" x2="100" y2="180" stroke="#0d6b54" strokeWidth="3" />
            <line x1="200" y1="0" x2="200" y2="180" stroke="#0d6b54" strokeWidth="3" />
            <line x1="0" y1="60" x2="300" y2="60" stroke="#0d6b54" strokeWidth="3" />
            <line x1="0" y1="120" x2="300" y2="120" stroke="#0d6b54" strokeWidth="3" />
          </g>
          <text x="40" y="105" fontSize="13" fill="#3c4642">3x3 view</text>
          <text x="470" y="105" fontSize="13" fill="#0d6b54">join lines</text>
        </svg>
        <figcaption>Widen the seam a step at a time and watch these join lines in the 3x3 view: they usually disappear before the grain softens.</figcaption>
      </figure>
    );
  }
  return null;
}

export default function HomePage({
  route,
  content,
  config,
}: {
  route: Route;
  content: PageContent;
  config: SiteConfig;
}) {
  const strings = uiStringsFor(config.language || "en");
  const sections = ((content as unknown as { sections?: Section[] }).sections ?? []) as Section[];
  const faq = ((content as unknown as { faq?: FaqEntry[] }).faq ?? []) as FaqEntry[];
  const heroText = (content as unknown as { heroText?: string }).heroText ?? "";
  const dateModified = (content as unknown as { dateModified?: string }).dateModified ?? "";
  const updatedLabel = dateModified
    ? new Date(`${dateModified}T00:00:00Z`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      })
    : "";

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <section className="home-tool" aria-labelledby="home-title">
          <div className="wrap">
            <h1 id="home-title" className="home-title">
              {content.h1}
            </h1>
            <div id="tool" className="tool-shell">
              <SeamlessTool strings={strings} />
            </div>
          </div>
        </section>

        <SampleProof strings={strings} />

        <section className="home-lede wrap" aria-label="About the tool">
          <div className="lede-col">
            {heroText ? richParagraphs(heroText) : null}
            <figure className="section-figure lede-figure">
              <svg viewBox="0 0 560 190" role="img" aria-label="Diagram: one dropped tile becomes a seamless repeat, checked in a 3x3 preview">
                <rect x="30" y="45" width="100" height="100" rx="6" fill="#e7ede9" stroke="#0d6b54" strokeWidth="2.5" />
                <text x="80" y="100" textAnchor="middle" fontSize="12" fill="#0d6b54">your tile</text>
                <path d="M 140 95 h 55 m -10 -7 l 10 7 l -10 7" stroke="#0d6b54" strokeWidth="2.5" fill="none" />
                <g transform="translate(210,45)">
                  {[0, 1, 2].map((r) =>
                    [0, 1, 2].map((c) => (
                      <rect key={`${r}-${c}`} x={c * 33} y={r * 33} width="33" height="33" rx="2"
                        fill={(r + c) % 2 === 0 ? "#e7ede9" : "#f6f8f6"} stroke="#9aa8a1" strokeWidth="0.8" />
                    )),
                  )}
                  <line x1="33" y1="0" x2="33" y2="99" stroke="#0d6b54" strokeWidth="1.5" />
                  <line x1="66" y1="0" x2="66" y2="99" stroke="#0d6b54" strokeWidth="1.5" />
                  <line x1="0" y1="33" x2="99" y2="33" stroke="#0d6b54" strokeWidth="1.5" />
                  <line x1="0" y1="66" x2="99" y2="66" stroke="#0d6b54" strokeWidth="1.5" />
                </g>
                <text x="259" y="165" textAnchor="middle" fontSize="12" fill="#3c4642">seamless repeat, joins checked</text>
                <text x="430" y="75" fontSize="12" fill="#3c4642">mirror mode</text>
                <text x="430" y="97" fontSize="12" fill="#3c4642">seam blending</text>
                <text x="430" y="119" fontSize="12" fill="#3c4642">PNG export</text>
              </svg>
              <figcaption>Drop a tile, let the seam fixes run, then judge the joins in the 3x3 preview before exporting a clean PNG.</figcaption>
            </figure>
            {updatedLabel && dateModified ? (
              <p className="doc-updated">
                Last updated:{" "}
                <time dateTime={dateModified}>{updatedLabel}</time>
              </p>
            ) : null}
          </div>
        </section>

        {sections.map((section, index) => {
          const hasList = Boolean(section.items?.length || section.steps?.length || section.table);
          const isClosing = !hasList && index === sections.length - 1;
          if (isClosing) {
            return null;
          }
          return (
            <section key={section.id ?? index} id={section.id} className="home-section">
              <div className="wrap">
                <div className="section-head">
                  <h2>{renderInline(section.title ?? "")}</h2>
                  {section.body ? <div className="section-body">{richParagraphs(section.body)}</div> : null}
                </div>
                {section.id ? <SectionFigure id={section.id} /> : null}
                {section.items?.length ? (
                  <ul className={section.items.length % 2 === 1 ? "item-grid odd" : "item-grid"}>
                    {section.items.map((item, i) => (
                      <li key={i} className="item-card">
                        <h3>{renderInline(item.title)}</h3>
                        {sentenceLines(item.body)}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {section.steps?.length ? (
                  <ol className="steps">
                    {section.steps.map((step, i) => (
                      <li key={i} className="step">
                        <h3>{renderInline(step.title)}</h3>
                        {sentenceLines(step.body)}
                      </li>
                    ))}
                  </ol>
                ) : null}
                {section.table ? <CopyTableBlock table={section.table} /> : null}
              </div>
            </section>
          );
        })}

        {faq.length ? (
          <section id="faq" className="home-section">
            <div className="wrap">
              <div className="section-head">
                <h2>Frequently asked questions</h2>
              </div>
              <div className="faq-list">
                {faq.map((entry, i) => (
                  <details key={i} className="faq-item">
                    <summary>{renderInline(entry.question ?? entry.q ?? "")}</summary>
                    <div className="faq-answer">{richParagraphs(entry.answer ?? entry.a)}</div>
                  </details>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {(() => {
          const closing = sections.find((section, index) => {
            const hasList = Boolean(section.items?.length || section.steps?.length || section.table);
            return !hasList && index === sections.length - 1;
          });
          if (!closing) return null;
          return (
            <section className="closing" id={closing.id ?? "bottom-cta"}>
              <div className="wrap closing-inner">
                <span className="stitch" aria-hidden="true" />
                <h2>{renderInline(closing.title ?? "")}</h2>
                {richParagraphs(closing.body)}
                <a className="btn btn-primary" href="#tool">
              {strings.tool.dropTitle}
            </a>
              </div>
            </section>
          );
        })()}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
