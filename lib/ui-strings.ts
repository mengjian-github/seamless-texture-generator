// The site's own visitor-facing words, by key. Pages pass uiStringsFor(language)
// to client tools as props; a client component never imports lib/site-config.

export type UiStrings = typeof en;

const en = {
  chrome: {
    menuOpen: "Open menu",
    menuClose: "Close menu",
    skipToTool: "Skip to the tool",
    skipToContent: "Skip to content",
  },
  tool: {
    label: "Seamless texture bench",
    dropTitle: "Drop your image on the bench",
    dropHint: "PNG, JPEG or WebP · up to 32 MB · never leaves your browser",
    choose: "Choose file",
    change: "Choose a different file",
    trySample: "Try the stone sample",
    trySampleFabric: "Try the fabric sample",
    repair: "Repair",
    repairOffset: "Offset and blend",
    repairMirror: "Mirror mode",
    seamWidth: "Seam width (px)",
    seamHint: "How wide the blended band along each seam is",
    guides: "Show boundary guides",
    repeatView: "Repeat view",
    make: "Make the seamless tile",
    makeWaiting: "Choose an image first",
    workingDecode: "Decoding your image",
    workingOffset: "Offsetting and blending",
    workingCheck: "Checking the edges",
    export: "Export seamless PNG",
    exportDone: "Exported {name}",
    exportFeedback: "Did this tile work for you? Tell us on the contact page.",
    resultTitle: "Seamless tile",
    edgeOk: "Edge check passed: opposite borders and corners match, output at source resolution.",
    mirrorNote: "Mirror mode reflects the tile, so every edge meets its own mirror — verified the same way.",
    sampleLabel: "Sample image drawn by this page — not a visitor file",
    exportVerifyFail: "The export failed its edge check — nothing was downloaded. Try again.",
    errorRead: "That file could not be read as an image.",
    errorTooLarge: "This image is too large for this device's memory — try a smaller crop.",
    errorGeneric: "The bench could not finish this tile — the previous result is cleared.",
    empty: "Drop a PNG, JPEG or WebP to begin",
    fileSize: "{w} × {h} px · {kb} KB",
    preview: "Repeat preview",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    resetPreview: "Reset preview",
    repeatLabels: { r1: "1×", r3: "3×3", r5: "5×5" },
    original: "Your image",
    edgeOffset: "Edge check · borders {b} · corners Δ{c} · {w} × {hh} px · seam band {s} px",
    edgeMirror: "Edge check · mirror borders Δ{h}/{v} · corners Δ{c} · {w} × {hh} px",
    edgeMatch: "match (0/0)",
  },
  samples: {
    heading: "Proof from the bench",
    intro: "Two images run through this exact tool: the original tiled with its seams showing, and the seamless result. Each figure is a real export from the bench on this page.",
    try: "Try this sample on the bench",
    before: "Original, tiled 2 × 2 — seams visible",
    after: "From the bench: seamless, tiled 3 × 3",
    limestone: "Limestone",
    twill: "Twill weave",
  },
  contact: {
    name: "Your name",
    email: "Your email",
    message: "Your message",
    send: "Send the message",
    sending: "Sending your message",
    sent: "Message sent — expect a reply within two working days.",
    error: "The message did not send — check your connection and try again; your text is kept.",
    needEmail: "Add the email address we should reply to.",
    needMessage: "Write your message first.",
    statusIdle: "Write your message below",
  },
} as const;

const strings: Record<string, UiStrings> = { en };

export function uiStringsFor(language: string): UiStrings {
  return strings[language] ?? strings.en;
}

export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}
