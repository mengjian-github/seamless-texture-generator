import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import ContactForm from "@/components/native/ContactForm";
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

export default function ContactPage({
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
        <section className="doc-hero">
          <div className="wrap">
            <h1>{content.h1}</h1>
            {heroText ? <div className="doc-lede">{richParagraphs(heroText)}</div> : null}
            {updatedLabel && dateModified ? (
              <p className="doc-updated">
                Last updated:{" "}
                <time dateTime={dateModified}>{updatedLabel}</time>
              </p>
            ) : null}
          </div>
        </section>

        <section className="contact-band">
          <div className="wrap contact-layout">
            <div className="contact-main">
              <ContactForm strings={strings} />
            </div>
            <aside className="contact-aside">
              {sections
                .filter((s) => !s.table)
                .map((section, i) => (
                  <div key={section.id ?? i} id={section.id} className="contact-note">
                    <h2>{renderInline(section.title)}</h2>
                    {section.body ? <div className="section-body">{richParagraphs(section.body)}</div> : null}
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
                  </div>
                ))}
            </aside>
          </div>
        </section>

        <section className="closing closing-slim">
          <div className="wrap closing-inner">
            <span className="stitch" aria-hidden="true" />
            <a className="btn btn-primary" href="/">
              {strings.tool.dropTitle}
            </a>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
