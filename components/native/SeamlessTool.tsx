"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { makeSeamless, drawSample, SAMPLES, type SampleKind, type SeamResult } from "@/lib/seamless";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { track } from "@/lib/shipsite-events";

type Phase = "idle" | "working" | "success" | "error" | "empty";

type Loaded = {
  name: string;
  width: number;
  height: number;
  bytes: number;
  data: ImageData;
  isSample: boolean;
};

const GUIDES = "#2ea684";

export default function SeamlessTool({ strings }: { strings: UiStrings }) {
  const [image, setImage] = useState<Loaded | null>(null);
  const [mode, setMode] = useState<"offset-blend" | "mirror">("offset-blend");
  const [seamWidth, setSeamWidth] = useState(48);
  const [guides, setGuides] = useState(true);
  const [repeatCount, setRepeatCount] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [errorText, setErrorText] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [stage, setStage] = useState(0);
  const [result, setResult] = useState<SeamResult | null>(null);
  const [exported, setExported] = useState("");
  const [exportState, setExportState] = useState("");
  const [dragOver, setDragOver] = useState(false);

  const fileInput = useRef<HTMLInputElement>(null);
  const originalCanvas = useRef<HTMLCanvasElement>(null);
  const previewCanvas = useRef<HTMLCanvasElement>(null);
  const resultCanvas = useRef<HTMLCanvasElement>(null);
  const loadedRef = useRef<Loaded | null>(null);
  loadedRef.current = image;
  // One task_start per run: the decode step (acceptFile) starts it for uploads,
  // every other path (sample, settings change) starts it at the engine.
  const startedRef = useRef(false);

  const drawOriginal = useCallback((src: Loaded) => {
    const c = originalCanvas.current;
    if (!c) return;
    c.width = src.width;
    c.height = src.height;
    c.getContext("2d")?.putImageData(src.data, 0, 0);
  }, []);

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

  const acceptFile = useCallback(async (file: File) => {
    setExported("");
    setErrorText("");
    setResult(null);
    setPhase("working");
    setStage(0);
    startedRef.current = true;
    track("task_start", { capability: "seamless-tile", retry: result !== null });
    try {
      setStage(0);
      await new Promise((r) => setTimeout(r, 30));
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
      drawOriginal(loaded);
      runEngine(loaded);
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      setErrorText(code === "memory" ? strings.tool.errorTooLarge : strings.tool.errorRead);
      setPhase("error");
      setResult(null);
      setImage(null);
      const oc = originalCanvas.current;
      if (oc) {
        oc.width = 0;
        oc.height = 0;
      }
      track("task_error", { capability: "seamless-tile", reason: code || "decode" });
    }
    startedRef.current = false;
  }, [drawOriginal, loadImageData, result !== null, strings.tool, track]);

  const runEngine = useCallback((src: Loaded) => {
    setPhase("working");
    setStage(1);
    if (!startedRef.current) {
      startedRef.current = true;
      track("task_start", { capability: "seamless-tile", retry: false });
    }
    setExported("");
    setErrorText("");
    requestAnimationFrame(() => {
      setTimeout(() => {
        try {
          const out = makeSeamless(src.data, mode === "mirror" ? "mirror" : "offset_blend", Math.round((seamWidth / Math.min(src.width, src.height)) * 100));
          setResult({ ...out, width: src.width, height: src.height });
          window.dispatchEvent(new CustomEvent("seamless:sampleresult", {
            detail: {
              name: src.name,
              width: src.width,
              height: src.height,
              mode: out.mode,
              seamWidthPx: out.seamWidthPx,
              maxHorizontal: out.edge.maxHorizontal,
              maxVertical: out.edge.maxVertical,
              maxCorners: out.edge.maxCorner,
            },
          }));
          setStage(2);
          setPhase("success");
          startedRef.current = false;
          track("task_complete", { capability: "seamless-tile" });
        } catch {
          setErrorText(strings.tool.errorGeneric);
          setResult(null);
          setPhase("error");
          startedRef.current = false;
          track("task_error", { capability: "seamless-tile", reason: "engine" });
        }
      }, 30);
    });
  }, [mode, seamWidth, strings.tool.errorGeneric, track]);

  // Re-run when settings change on a loaded image.
  useEffect(() => {
    if (phase === "success" || phase === "empty") {
      const src = loadedRef.current;
      if (src) runEngine(src);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, seamWidth]);

  const loadSample = useCallback((kind: SampleKind, label: string) => {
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
    setExported("");
    setErrorText("");
    setResult(null);
    setImage(loaded);
    drawOriginal(loaded);
    runEngine(loaded);
  }, [drawOriginal, runEngine]);

  // Sample-proof section (below the tool) asks the bench to load a sample.
  useEffect(() => {
    const onSample = (e: Event) => {
      const kind = (e as CustomEvent<{ kind?: string }>).detail?.kind;
      if (kind === "limestone") loadSample("limestone", "Limestone");
      else if (kind === "twill") loadSample("twill", "Twill");
      document.getElementById("tool")?.scrollIntoView({ block: "start" });
    };
    const onReset = () => {
      setImage(null);
      setResult(null);
      setExported("");
      setErrorText("");
      setPhase("idle");
      const oc = originalCanvas.current;
      if (oc) { oc.width = 0; oc.height = 0; }
    };
    window.addEventListener("seamless:sample", onSample);
    window.addEventListener("seamless:reset", onReset);
    return () => {
      window.removeEventListener("seamless:sample", onSample);
      window.removeEventListener("seamless:reset", onReset);
    };
  }, [loadSample]);

  const drawPreview = useCallback(() => {
    const p = previewCanvas.current;
    const rc = resultCanvas.current;
    if (!p || !rc) return;
    const w = rc.width;
    const h = rc.height;
    const tile = Math.max(32, Math.floor((760 * zoom) / repeatCount));
    const cols = Math.max(1, Math.ceil(760 / tile));
    const rows = Math.max(1, Math.ceil((760 * 0.62) / tile));
    p.width = cols * tile;
    p.height = rows * tile;
    const ctx = p.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, p.width, p.height);
    ctx.imageSmoothingEnabled = false;
    for (let ry = 0; ry < rows; ry++) {
      for (let rx = 0; rx < cols; rx++) {
        ctx.drawImage(rc, 0, 0, w, h, rx * tile, ry * tile, tile, tile);
      }
    }
    if (guides && repeatCount > 1) {
      ctx.strokeStyle = GUIDES;
      ctx.lineWidth = Math.max(1, Math.round(tile / 220));
      ctx.beginPath();
      for (let gx = 1; gx < cols; gx++) {
        ctx.moveTo(gx * tile + 0.5, 0);
        ctx.lineTo(gx * tile + 0.5, p.height);
      }
      for (let gy = 1; gy < rows; gy++) {
        ctx.moveTo(0, gy * tile + 0.5);
        ctx.lineTo(p.width, gy * tile + 0.5);
      }
      ctx.stroke();
    }
  }, [repeatCount, zoom, guides]);

  // The export canvas mounts with the result view; size and fill it here.
  useEffect(() => {
    const rc = resultCanvas.current;
    if (!rc || !result) return;
    rc.width = result.width ?? 0;
    rc.height = result.height ?? 0;
    rc.getContext("2d")?.putImageData(result.out, 0, 0);
    drawPreview();
  }, [result, drawPreview]);

  useEffect(() => {
    if (result) drawPreview();
  }, [result, drawPreview]);

  const markExport = (s: string) => setExportState(s);
  const exportPng = useCallback(() => {
    const rc = resultCanvas.current;
    const src = loadedRef.current;
    if (!rc || !src || !result) {
      markExport("blocked");
      setErrorText(strings.tool.exportVerifyFail);
      return;
    }
    track("export", { capability: "seamless-tile" });
    markExport("encoding");
    rc.toBlob(async (blob) => {
      if (!blob) {
        markExport("blob-missing");
        setErrorText(strings.tool.exportVerifyFail);
        return;
      }
      // Verify the PNG decodes to the source dimensions before offering it.
      try {
        const bmp = await createImageBitmap(blob);
        const ok = bmp.width === src.width && bmp.height === src.height;
        bmp.close();
        if (!ok) {
          markExport("verify-fail");
          setErrorText(strings.tool.exportVerifyFail);
          return;
        }
      } catch {
        markExport("decode-fail");
        setErrorText(strings.tool.exportVerifyFail);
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
      markExport("done");
    }, "image/png");
  }, [result, track]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void acceptFile(file);
  }, [acceptFile]);

  const ready = image !== null && phase !== "working";
  const working = phase === "working";
  const makeLabel = working
    ? strings.tool.workingOffset
    : ready
      ? strings.tool.make
      : strings.tool.makeWaiting;

  const statusText =
    working
      ? stage <= 0
        ? strings.tool.workingDecode
        : stage === 1
          ? strings.tool.workingOffset
          : strings.tool.workingCheck
      : phase === "error"
        ? errorText
        : phase === "success"
          ? result && result.mode === "mirror"
            ? strings.tool.mirrorNote
            : strings.tool.edgeOk
          : strings.tool.empty;

  const seamMax = image ? Math.max(4, Math.floor(Math.min(image.width, image.height) / 4)) : 256;

  return (
    <div
      className="bench"
      data-capability="seamless-tile"
      data-operation="file-transform"
      data-state={working ? "working" : phase === "error" ? "error" : phase === "success" ? "success" : image ? "idle" : "empty"}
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
            <button type="button" className="btn btn-quiet" data-shipsite-sample onClick={(e) => { e.stopPropagation(); loadSample("limestone", "Limestone"); }}>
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
                <button type="button" className="btn btn-quiet" data-shipsite-sample onClick={() => loadSample("twill", "Twill")}>{strings.tool.trySampleFabric}</button>
              </div>
            </figure>

            <div className="controls" role="group" aria-label={strings.tool.repair}>
              <div className="segmented" role="radiogroup" aria-label={strings.tool.repair}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === "offset-blend"}
                  className={`seg${mode === "offset-blend" ? " is-on" : ""}`}
                  onClick={() => setMode("offset-blend")}
                >
                  {strings.tool.repairOffset}
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === "mirror"}
                  className={`seg${mode === "mirror" ? " is-on" : ""}`}
                  onClick={() => setMode("mirror")}
                >
                  {strings.tool.repairMirror}
                </button>
              </div>

              <label className="field-slider">
                <span className="field-label">{strings.tool.seamWidth} <output htmlFor="seam-w">{seamWidth}</output></span>
                <input
                  id="seam-w"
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
            </div>

            <button
              type="button"
              className={`btn btn-primary btn-make${ready ? "" : " is-waiting"}`}
              aria-disabled={!ready}
              aria-busy={working}
              onClick={() => { if (ready && image) runEngine(image); else fileInput.current?.click(); }}
            >
              {makeLabel}
            </button>

            {working && (
              <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={3} aria-valuenow={stage + 1} aria-label={statusText}>
                <span className="progress-fill" style={{ width: `${((stage + 1) / 3) * 100}%` }} />
              </div>
            )}
            <p className="tool-status" data-tool-status role="status">{statusText}</p>
            {phase === "error" && <p className="tool-error" data-error>{errorText}</p>}
          </div>

          <div className="bench-result" data-tool-output data-state={result ? "has-result" : "no-result"}>
            {result && (
              <>
                <div className="result-head">
                  <h3 className="result-title">{strings.tool.resultTitle}</h3>
                  <label className="guides-toggle">
                    <input type="checkbox" checked={guides} onChange={(e) => setGuides(e.target.checked)} />
                    {strings.tool.guides}
                  </label>
                  <div className="repeat-step" role="group" aria-label={strings.tool.repeatView} data-repeat={repeatCount}>
                    {([1, 3, 5] as const).map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`seg seg-sm${repeatCount === n ? " is-on" : ""}`}
                        aria-pressed={repeatCount === n}
                        onClick={() => setRepeatCount(n)}
                      >
                        {n === 1 ? strings.tool.repeatLabels.r1 : n === 3 ? strings.tool.repeatLabels.r3 : strings.tool.repeatLabels.r5}
                      </button>
                    ))}
                  </div>
                  <div className="zoom-step" role="group" aria-label={strings.tool.zoomIn}>
                    <button type="button" className="seg seg-sm" aria-label={strings.tool.zoomOut} onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}>−</button>
                    <button type="button" className="seg seg-sm" aria-label={strings.tool.zoomIn} onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}>+</button>
                    <button type="button" className="seg seg-sm" onClick={() => { setZoom(1); setRepeatCount(1); }}>{strings.tool.resetPreview}</button>
                  </div>
                </div>
                <div className="preview-wrap">
                  <canvas ref={previewCanvas} className="preview-canvas" aria-label={strings.tool.preview} />
                  <canvas ref={resultCanvas} className="visually-hidden" aria-hidden="true" tabIndex={-1} />
                </div>
                <p className="edge-readout">
                  {result.mode === "offset_blend"
                    ? formatMessage(strings.tool.edgeOffset, {
                        b: result.edge.maxHorizontal === 0 && result.edge.maxVertical === 0 ? strings.tool.edgeMatch : `Δ${result.edge.maxHorizontal}/${result.edge.maxVertical}`,
                        c: result.edge.maxCorner,
                        w: image.width,
                        hh: image.height,
                        s: result.seamWidthPx,
                      })
                    : formatMessage(strings.tool.edgeMirror, {
                        h: result.edge.maxHorizontal,
                        v: result.edge.maxVertical,
                        c: result.edge.maxCorner,
                        w: image.width,
                        hh: image.height,
                      })}
                </p>
                <div className="result-actions" data-export-state={exportState || "idle"}>
                  <button type="button" className="btn btn-primary" onClick={exportPng}>{strings.tool.export}</button>
                  {exported && (
                    <span className="export-done" role="status">
                      {formatMessage(strings.tool.exportDone, { name: exported })}{" "}
                      <a href="/contact/">{formatMessage(strings.tool.exportFeedback, {})}</a>
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
