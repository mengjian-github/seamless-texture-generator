import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { CopyTableBlock, renderInline, richParagraphs, type CopyTable } from "@/components/native/rich";
import type { PageContent } from "@/lib/content";
import type { Route, SiteConfig } from "@/lib/site-config";

type Section = {
  id?: string;
  title?: string;
  body?: string;
  items?: Array<{ title?: string; body?: string }>;
  table?: CopyTable;
};

export default function TermsPage({
  route,
  content,
  config,
}: {
  route: Route;
  content: PageContent;
  config: SiteConfig;
}) {
  const sections = ((content as unknown as { sections?: Section[] }).sections ?? []) as Section[];
  const heroText = (content as unknown as { heroText?: string }).heroText ?? "";
  const homeNav = (config.nav ?? []).find((n) => n.href === "/");

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <section className="doc-hero doc-hero-terms">
          <div className="wrap">
            <h1>{content.h1}</h1>
            {heroText ? <div className="doc-lede">{richParagraphs(heroText)}</div> : null}
          </div>
        </section>

        <article className="prose doc-article wrap">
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
              {section.table ? <CopyTableBlock table={section.table} /> : null}
            </section>
          ))}
          {homeNav ? (
            <p className="doc-return">
              <a href="/">{homeNav.label}</a>
            </p>
          ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
