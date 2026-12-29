import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import SeamlessTool from "@/components/native/SeamlessTool";
import SampleProof from "@/components/native/SampleProof";
import { CopyTableBlock, renderInline, richParagraphs, type CopyTable } from "@/components/native/rich";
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
                  <h2>{renderInline(section.title)}</h2>
                  {section.body ? <div className="section-body">{richParagraphs(section.body)}</div> : null}
                </div>
                {section.items?.length ? (
                  <ul className="item-grid">
                    {section.items.map((item, i) => (
                      <li key={i} className="item-card">
                        <h3>{renderInline(item.title)}</h3>
                        {richParagraphs(item.body)}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {section.steps?.length ? (
                  <ol className="steps">
                    {section.steps.map((step, i) => (
                      <li key={i} className="step">
                        <h3>{renderInline(step.title)}</h3>
                        {richParagraphs(step.body)}
                      </li>
                    ))}
                  </ol>
                ) : null}
                {section.table ? <CopyTableBlock table={section.table} /> : null}
                {section.id ? <SectionFigure id={section.id} /> : null}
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
                    <summary>{renderInline(entry.question ?? entry.q)}</summary>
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
                <h2>{renderInline(closing.title)}</h2>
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
