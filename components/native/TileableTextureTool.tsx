"use client";

// The /tileable-texture/ teaching bench: load an image, run the same
// seamless engine as the home tool, and inspect an editable 3×3 tiled
// preview to verify tileability. Everything stays on the device.

import { useCallback, useEffect, useRef, useState } from "react";
import { makeSeamless, drawSample, type SeamResult } from "@/lib/seamless";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { track } from "@/lib/shipsite-events";

const GUIDES = "#2ea684";

type Loaded = {
  name: string;
  width: number;
  height: number;
  bytes: number;
  data: ImageData;
  isSample: boolean;
};

export default function TileableTextureTool({ strings }: { strings: UiStrings }) {
  const [image, setImage] = useState<Loaded | null>(null);
  const [mode, setMode] = useState<"offset-blend" | "mirror">("offset-blend");
  const [seamWidth, setSeamWidth] = useState(48);
  const [guides, setGuides] = useState(true);
  const [result, setResult] = useState<SeamResult | null>(null);
  const [status, setStatus] = useState(strings.tool.empty);
  const [error, setError] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [exported, setExported] = useState("");

  const fileInput = useRef<HTMLInputElement>(null);
  const originalCanvas = useRef<HTMLCanvasElement>(null);
  const tileCanvas = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<Loaded | null>(null);
  imageRef.current = image;
  const settingsRef = useRef({ mode, seamWidth });
  settingsRef.current = { mode, seamWidth };

  const loadImageData = useCallback(async (file: File): Promise<ImageData> => {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("decode"));
        el.src = url;
      });
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (w * h > 40_000_000) throw new Error("memory");
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("decode");
      ctx.drawImage(img, 0, 0);
      return ctx.getImageData(0, 0, w, h);
    } finally {
      URL.revokeObjectURL(url);
    }
  }, []);

  const runEngine = useCallback((src: Loaded) => {
    const { mode: m, seamWidth: sw } = settingsRef.current;
    setStatus(strings.tool.workingOffset);
    setError(false);
    requestAnimationFrame(() => {
      setTimeout(() => {
        try {
          const out = makeSeamless(
            src.data,
            m === "mirror" ? "mirror" : "offset_blend",
            Math.round((sw / Math.min(src.width, src.height)) * 100),
          );
          setResult({ ...out, width: src.width, height: src.height });
          setStatus(
            out.edge.maxHorizontal || out.edge.maxVertical || out.edge.maxCorner
              ? formatMessage(strings.tool.edgeOffset, {
                  b: out.edge.maxHorizontal === 0 && out.edge.maxVertical === 0 ? strings.tool.edgeMatch : `Δ${out.edge.maxHorizontal}/${out.edge.maxVertical}`,
                  c: out.edge.maxCorner,
                  w: out.out.width,
                  hh: out.out.height,
                  s: out.seamWidthPx,
                })
              : strings.tool.edgeOk,
          );
          track("task_complete", { capability: "tileable-texture-check" });
        } catch {
          setResult(null);
          setStatus(strings.tool.errorGeneric);
          setError(true);
          track("task_error", { capability: "tileable-texture-check", reason: "engine" });
        }
      }, 30);
    });
  }, [strings.tool, track]);

  const acceptFile = useCallback(async (file: File) => {
    setExported("");
    setStatus(strings.tool.workingDecode);
    setError(false);
    track("task_start", { capability: "tileable-texture-check", retry: false });
    try {
      const data = await loadImageData(file);
      const loaded: Loaded = {
        name: file.name,
        width: data.width,
        height: data.height,
        bytes: file.size,
        data,
        isSample: false,
      };
      setImage(loaded);
      const oc = originalCanvas.current;
      if (oc) {
        oc.width = data.width;
        oc.height = data.height;
        oc.getContext("2d")?.putImageData(data, 0, 0);
      }
      runEngine(loaded);
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      setStatus(code === "memory" ? strings.tool.errorTooLarge : strings.tool.errorRead);
      setError(true);
      track("task_error", { capability: "tileable-texture-check", reason: code || "decode" });
    }
  }, [loadImageData, runEngine, strings.tool, track]);

  const loadSample = useCallback((kind: "limestone" | "twill", label: string) => {
    setExported("");
    track("task_start", { capability: "tileable-texture-check", retry: false });
    const c = document.createElement("canvas");
    drawSample(kind, c, 640);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const data = ctx.getImageData(0, 0, c.width, c.height);
    const loaded: Loaded = {
      name: `${label.toLowerCase()}-sample.png`,
      width: c.width,
      height: c.height,
      bytes: 0,
      data,
      isSample: true,
    };
    setImage(loaded);
    const oc = originalCanvas.current;
    if (oc) {
      oc.width = data.width;
      oc.height = data.height;
      oc.getContext("2d")?.putImageData(data, 0, 0);
    }
    runEngine(loaded);
  }, [runEngine, track]);

  // Paste an image straight from the clipboard.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith("image/"));
      if (file) {
        e.preventDefault();
        void acceptFile(file);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [acceptFile]);

  // Re-run when settings change on a loaded image — the editable example.
  useEffect(() => {
    const src = imageRef.current;
    if (src && result) runEngine(src);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, seamWidth]);

  // Draw the fixed 3×3 tiled preview from the result.
  useEffect(() => {
    const tc = tileCanvas.current;
    if (!tc || !result) return;
    const w = result.out.width;
    const h = result.out.height;
    const src = document.createElement("canvas");
    src.width = w;
    src.height = h;
    src.getContext("2d")?.putImageData(result.out, 0, 0);
    const tile = Math.max(48, Math.floor(720 / 3));
    tc.width = tile * 3;
    tc.height = tile * 3;
    const ctx = tc.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, tc.width, tc.height);
    ctx.imageSmoothingEnabled = false;
    for (let ry = 0; ry < 3; ry++) {
      for (let rx = 0; rx < 3; rx++) {
        ctx.drawImage(src, 0, 0, w, h, rx * tile, ry * tile, tile, tile);
      }
    }
    if (guides) {
      ctx.strokeStyle = GUIDES;
      ctx.lineWidth = Math.max(1, Math.round(tile / 220));
      ctx.beginPath();
      for (let g = 1; g < 3; g++) {
        ctx.moveTo(g * tile + 0.5, 0);
        ctx.lineTo(g * tile + 0.5, tc.height);
        ctx.moveTo(0, g * tile + 0.5);
        ctx.lineTo(tc.width, g * tile + 0.5);
      }
      ctx.stroke();
    }
  }, [result, guides]);

  const exportPng = useCallback(() => {
    const src = imageRef.current;
    if (!src || !result) return;
    track("export", { capability: "tileable-texture-check" });
    const out = document.createElement("canvas");
    out.width = result.out.width;
    out.height = result.out.height;
    out.getContext("2d")?.putImageData(result.out, 0, 0);
    out.toBlob(async (blob) => {
      if (!blob) {
        setStatus(strings.tool.exportVerifyFail);
        setError(true);
        return;
      }
      try {
        const bmp = await createImageBitmap(blob);
        const ok = bmp.width === src.width && bmp.height === src.height;
        bmp.close();
        if (!ok) {
          setStatus(strings.tool.exportVerifyFail);
          setError(true);
          return;
        }
      } catch {
        setStatus(strings.tool.exportVerifyFail);
        setError(true);
        return;
      }
      const name = src.name.replace(/\.[a-z0-9]+$/i, "") + "-seamless.png";
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      setExported(name);
    }, "image/png");
  }, [result, strings.tool, track]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void acceptFile(file);
  }, [acceptFile]);

  const seamMax = image ? Math.max(4, Math.floor(Math.min(image.width, image.height) / 4)) : 256;

  return (
    <div
      className="bench"
      data-capability="tileable-texture-check"
      data-operation="file-transform"
      data-state={result ? "success" : image ? "idle" : "empty"}
      role="group"
      aria-label={strings.tool.label}
    >
      <input
        ref={fileInput}
        type="file"
        accept="image/png, image/jpeg, image/webp"
        className="visually-hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void acceptFile(f);
          e.target.value = "";
        }}
      />

      {!image ? (
        <div
          className={`drop-well${dragOver ? " is-drag" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => fileInput.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.current?.click(); } }}
          aria-label={strings.tool.dropTitle}
        >
          <p className="drop-title">{strings.tool.dropTitle}</p>
          <p className="drop-hint">{strings.tool.dropHint}</p>
          <div className="drop-actions">
            <button type="button" className="btn btn-primary" onClick={(e) => { e.stopPropagation(); fileInput.current?.click(); }}>
              {strings.tool.choose}
            </button>
            <button type="button" className="btn btn-quiet" onClick={(e) => { e.stopPropagation(); loadSample("limestone", "Limestone"); }}>
              {strings.tool.trySample}
            </button>
          </div>
        </div>
      ) : (
        <div className="bench-loaded">
          <div className="bench-side">
            <figure className="original-fig">
              <canvas ref={originalCanvas} className="original-canvas" aria-label={strings.tool.original} />
              <figcaption>
                <span className="file-name">{image.name}</span>
                <span className="file-meta">{formatMessage(strings.tool.fileSize, { w: image.width, h: image.height, kb: image.bytes ? Math.round(image.bytes / 1024) : 640 })}</span>
                {image.isSample && <span className="sample-mark">{strings.tool.sampleLabel}</span>}
              </figcaption>
              <div className="side-actions">
                <button type="button" className="btn btn-quiet" onClick={() => fileInput.current?.click()}>{strings.tool.change}</button>
                <button type="button" className="btn btn-quiet" onClick={() => loadSample("twill", "Twill")}>{strings.tool.trySampleFabric}</button>
              </div>
            </figure>

            <div className="controls" role="group" aria-label={strings.tool.repair}>
              <div className="segmented" role="radiogroup" aria-label={strings.tool.repair}>
                <button type="button" role="radio" aria-checked={mode === "offset-blend"} className={`seg${mode === "offset-blend" ? " is-on" : ""}`} onClick={() => setMode("offset-blend")}>
                  {strings.tool.repairOffset}
                </button>
                <button type="button" role="radio" aria-checked={mode === "mirror"} className={`seg${mode === "mirror" ? " is-on" : ""}`} onClick={() => setMode("mirror")}>
                  {strings.tool.repairMirror}
                </button>
              </div>
              <label className="field-slider">
                <span className="field-label">{strings.tool.seamWidth} <output>{seamWidth}</output></span>
                <input
                  type="range"
                  min={4}
                  max={seamMax}
                  step={2}
                  value={Math.min(seamWidth, seamMax)}
                  onChange={(e) => setSeamWidth(Number(e.target.value))}
                  disabled={mode === "mirror"}
                  aria-disabled={mode === "mirror"}
                />
                <span className="field-hint">{strings.tool.seamHint}</span>
              </label>
              <label className="guides-toggle">
                <input type="checkbox" checked={guides} onChange={(e) => setGuides(e.target.checked)} />
                {strings.tool.guides}
              </label>
            </div>
            <p className="tool-status" data-tool-status role="status">{status}</p>
            {error && <p className="tool-error" data-error>{status}</p>}
          </div>

          <div className="bench-result" data-tool-output data-state={result ? "has-result" : "no-result"}>
            <h3 className="result-title">{strings.tool.repeatLabels.r3} · {strings.tool.preview}</h3>
            <div className="preview-wrap">
              <canvas ref={tileCanvas} className="preview-canvas" aria-label={strings.tool.preview} />
            </div>
            <div className="result-actions" data-export-state={exported ? "done" : "idle"}>
              <button type="button" className="btn btn-primary" onClick={exportPng}>{strings.tool.export}</button>
              {exported && (
                <span className="export-done" role="status">{formatMessage(strings.tool.exportDone, { name: exported })}</span>
              )}
            </div>
            <p className="lede">
              <a href="/#tool">{strings.tool.dropTitle}</a>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
