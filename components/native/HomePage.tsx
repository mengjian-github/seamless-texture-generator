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
  const homeNav = (config.nav ?? []).find((n) => n.href === "/");
  const homeLabel = homeNav?.label ?? content.h1 ?? "";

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
          <div className="lede-col">{richParagraphs(heroText)}</div>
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
                  {homeLabel}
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
