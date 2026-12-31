import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import SeamlessTool from "@/components/native/SeamlessTool";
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

type FaqEntry = { question?: string; q?: string; answer?: string; a?: string };

export default function GuidePage({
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
  const dateModified =
    (content as unknown as { dateModified?: string }).dateModified || route.lastModified || "";
  const updatedLabel = dateModified
    ? new Date(`${dateModified}T00:00:00Z`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      })
    : "";
  const homeNav = (config.nav ?? []).find((n) => n.href === "/");

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <section className="doc-hero">
          <div className="wrap">
            <h1>{content.h1}</h1>
          </div>
        </section>

        <section className="home-tool" id="guide-tool" aria-label="Seamless texture tool">
          <span id="tool" aria-hidden="true" />
          <div className="wrap">
            <div className="tool-shell">
              <SeamlessTool strings={strings} />
            </div>
            {heroText ? <div className="doc-lede">{richParagraphs(heroText)}</div> : null}
            {dateModified && updatedLabel ? (
              <p className="doc-updated">
                Last updated:{" "}
                <time dateTime={dateModified}>{updatedLabel}</time>
              </p>
            ) : null}
            <p className="lede">
              Edit any setting above, then <a href="/#tool">open the full tool on the home page</a> to
              export at source resolution.
            </p>
          </div>
        </section>

        <div className="wrap doc-layout">
          <nav className="doc-toc" aria-label="On this page">
            <ol>
              {sections.map((section, i) =>
                section.id && section.title ? (
                  <li key={section.id ?? i}>
                    <a href={`#${section.id}`}>{renderInline(section.title)}</a>
                  </li>
                ) : null,
              )}
              {faq.length ? (
                <li>
                  <a href="#faq">Frequently asked questions</a>
                </li>
              ) : null}
            </ol>
          </nav>
          <article className="prose doc-body">
            {sections.map((section, i) => (
              <section key={section.id ?? i} id={section.id} className="doc-item">
                <h2>{renderInline(section.title)}</h2>
                {richParagraphs(section.body)}
                {section.items?.length ? (
                  <ul className="item-list">
                    {section.items.map((item, j) => (
                      <li key={j}>
                        <h3>{renderInline(item.title)}</h3>
                        {richParagraphs(item.body)}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {section.steps?.length ? (
                  <ol className="steps">
                    {section.steps.map((step, j) => (
                      <li key={j} className="step">
                        <h3>{renderInline(step.title)}</h3>
                        {richParagraphs(step.body)}
                      </li>
                    ))}
                  </ol>
                ) : null}
                {section.table ? <CopyTableBlock table={section.table} /> : null}
              </section>
            ))}
            {faq.length ? (
              <section id="faq" className="doc-item">
                <h2>Frequently asked questions</h2>
                <div className="faq-list">
                  {faq.map((entry, i) => (
                    <details key={i} className="faq-item">
                      <summary>{renderInline(entry.question ?? entry.q)}</summary>
                      <div className="faq-answer">{richParagraphs(entry.answer ?? entry.a)}</div>
                    </details>
                  ))}
                </div>
              </section>
            ) : null}
            <p className="doc-return">
              <a className="btn btn-primary" href="/#tool">
                {strings.tool.dropTitle}
              </a>
              {homeNav ? (
                <a href="/" className="doc-return-link">
                  {homeNav.label}
                </a>
              ) : null}
            </p>
          </article>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
