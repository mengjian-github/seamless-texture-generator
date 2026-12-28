"use client";

import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

// Loads the owner's analytics tags from lib/site-config.json (analyticsTags)
// on the production build only. Renders nothing: in a useEffect it appends
// each vendor's script to document.head, with each vendor's bootstrap written
// as ordinary code (never script text). A platform without its key is simply
// not loaded. No address other than these vendors' endpoints appears here.

let loaded = false;

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

export function AnalyticsLoader() {
  useEffect(() => {
    if (loaded) return;
    loaded = true;

    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;

    const tags = siteConfig.analyticsTags as
      | {
          ga4?: string;
          gtm?: string;
          clarity?: string;
          cloudflare?: string;
          plausible?: { src?: string; domain?: string };
        }
      | undefined;
    if (!tags) return;

    const head = document.head;
    const addScript = (src: string, attrs?: Record<string, string>) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      for (const [k, v] of Object.entries(attrs ?? {})) {
        s.setAttribute(k, v);
      }
      head.appendChild(s);
    };

    // Google Analytics 4 (gtag.js)
    if (typeof tags.ga4 === "string" && tags.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        window.dataLayer.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", tags.ga4);
      addScript(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }

    // Google Tag Manager
    if (typeof tags.gtm === "string" && tags.gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      addScript(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }

    // Microsoft Clarity
    if (typeof tags.clarity === "string" && tags.clarity) {
      const clarityTag: ((...args: unknown[]) => void) & { q?: unknown[] } =
        function clarity(...args: unknown[]) {
          (clarityTag.q = clarityTag.q || []).push(args);
        };
      window.clarity = window.clarity || clarityTag;
      addScript(`https://www.clarity.ms/tag/${tags.clarity}`);
    }

    // Cloudflare Web Analytics
    if (typeof tags.cloudflare === "string" && tags.cloudflare) {
      addScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    // Plausible (self-hosted src from the config, never written here)
    const plausible = tags.plausible;
    if (plausible && typeof plausible.src === "string" && plausible.src) {
      try {
        const url = new URL(plausible.src);
        if (url.protocol === "https:") {
          addScript(plausible.src, {
            "data-domain": typeof plausible.domain === "string" ? plausible.domain : "",
          });
        }
      } catch {
        // An invalid src is skipped, never loaded.
      }
    }
  }, []);

  return null;
}
