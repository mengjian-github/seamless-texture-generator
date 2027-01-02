import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import TileableTextureTool from "@/components/native/TileableTextureTool";
import { renderInline, richParagraphs } from "@/components/native/rich";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent } from "@/lib/content";
import type { Route, SiteConfig } from "@/lib/site-config";

// /tileable-texture/: the teaching page's own native interior. Renders the
// frozen content JSON verbatim and embeds the 3×3 seam-check bench between
// the hero and the prose, with sibling and hub links at the close.
export default function TileableTexturePage({
  route,
  content,
  config,
}: {
  route: Route;
  content: PageContent;
  config: SiteConfig;
}) {
  const strings = uiStringsFor(config.language || "en");
  const sections = content.sections ?? [];
  const heroText = (content as unknown as { heroText?: string }).heroText ?? "";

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

        <section className="home-tool" id="tileable-tool" aria-label="Tileable texture checker">
          <span id="tool" aria-hidden="true" />
          <div className="wrap">
            <div className="tool-shell">
              <TileableTextureTool strings={strings} />
            </div>
            {heroText ? <div className="doc-lede">{richParagraphs(heroText)}</div> : null}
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
            </ol>
          </nav>
          <article className="prose doc-body">
            {sections.map((section, i) => (
              <section key={section.id ?? i} id={section.id} className="doc-item">
                <h2>{renderInline(section.title)}</h2>
                {richParagraphs(section.body)}
              </section>
            ))}
            <p className="doc-return">
              <a className="btn btn-primary" href="/#tool">
                {strings.tool.dropTitle}
              </a>
            </p>
            <p className="doc-return-link-row">
              <a href="/guide/">Seamless texture guide</a> ·{" "}
              <a href="/make-image-seamless/">How to make an image seamless</a> ·{" "}
              <a href="/seamless-pattern-maker/">Seamless pattern maker</a>
            </p>
          </article>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
