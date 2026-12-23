import React, { useEffect, useRef, useState, useCallback } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import "./ProtectedPdfCanvasViewer.css";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  scale,
  containerWidth,
  onVisible,
}) {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);
  const [shouldRender, setShouldRender] = useState(pageNumber <= 2);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShouldRender(true);
            if (entry.intersectionRatio > 0.35) {
              onVisible?.(pageNumber);
            }
          }
        }
      },
      { rootMargin: "350px 0px", threshold: [0.05, 0.4] }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [pageNumber, onVisible]);

  useEffect(() => {
    if (!shouldRender || !pdfDoc) return;
    let cancelled = false;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const targetWidth = Math.max(280, (containerWidth || 820) - 48);
        const fitScale = targetWidth / baseViewport.width;
        const effectiveScale = fitScale * scale;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const viewport = page.getViewport({ scale: effectiveScale * dpr });
        const displayWidth = Math.floor(viewport.width / dpr);
        const displayHeight = Math.floor(viewport.height / dpr);

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${displayWidth}px`;
        canvas.style.height = `${displayHeight}px`;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore cancel error
          }
        }

        const task = page.render({
          canvasContext: ctx,
          viewport,
        });
        renderTaskRef.current = task;

        await task.promise;
        if (cancelled) return;

        setRendered(true);
      } catch (err) {
        if (err?.name !== "RenderingCancelledException") {
          console.error("[ProtectedPdfCanvasViewer] Page render error:", err);
        }
      }
    };

    renderPage();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [pdfDoc, pageNumber, scale, shouldRender, containerWidth]);

  return (
    <div ref={wrapperRef} className="ppdf-page-wrap" data-page={pageNumber}>
      {!rendered && <div className="ppdf-page-skeleton">Rendering page {pageNumber}...</div>}
      <canvas
        ref={canvasRef}
        className="ppdf-canvas"
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
      />
    </div>
  );
}

export default function ProtectedPdfCanvasViewer({
  url,
  title = "Protected Document",
  mode = "scroll", // "scroll" | "single"
  className = "",
}) {
  const stageRef = useRef(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [containerWidth, setContainerWidth] = useState(860);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const updateSize = () => {
      if (el.clientWidth > 0) {
        setContainerWidth(el.clientWidth);
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    let loadingTask = null;
    let worker = null;

    setLoading(true);
    setError("");
    setPdfDoc(null);
    setNumPages(0);
    setCurrentPage(1);

    (async () => {
      try {
        worker = new pdfjsLib.PDFWorker();
        loadingTask = pdfjsLib.getDocument({
          url,
          worker,
          withCredentials: false,
          disableRange: false,
          disableStream: false,
        });

        const doc = await loadingTask.promise;
        if (cancelled) {
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          console.error("[ProtectedPdfCanvasViewer] Failed to load PDF:", err);
          setError("Unable to load protected document securely.");
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      try {
        const destroyTask = loadingTask?.destroy?.();
        Promise.resolve(destroyTask)
          .catch(() => {})
          .finally(() => {
            try {
              worker?.destroy?.();
            } catch {
              // ignore worker cleanup errors
            }
          });
      } catch {
        // ignore cleanup errors on unmount
      }
    };
  }, [url, reloadKey]);

  const handleVisiblePage = useCallback((pageNum) => {
    setCurrentPage(pageNum);
  }, []);

  const jumpToPage = (next) => {
    const clamped = Math.max(1, Math.min(numPages || 1, next));
    setCurrentPage(clamped);
    if (mode === "scroll" && stageRef.current) {
      const target = stageRef.current.querySelector(`[data-page="${clamped}"]`);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  const pagesToRender =
    mode === "single"
      ? [currentPage]
      : Array.from({ length: numPages }, (_, i) => i + 1);

  return (
    <div
      className={`ppdf-root ${className}`}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      <div className="ppdf-toolbar">
        <div className="ppdf-toolbar-left">
          <span className="ppdf-shield-badge">
            <ShieldCheck size={14} /> Protected View
          </span>
          <span className="ppdf-title" title={title}>
            {title}
          </span>
        </div>

        <div className="ppdf-toolbar-controls">
          <button
            type="button"
            className="ppdf-btn"
            onClick={() => jumpToPage(currentPage - 1)}
            disabled={loading || currentPage <= 1}
            aria-label="Previous page"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="ppdf-page-indicator">
            {numPages > 0 ? `${currentPage} / ${numPages}` : "—"}
          </span>
          <button
            type="button"
            className="ppdf-btn"
            onClick={() => jumpToPage(currentPage + 1)}
            disabled={loading || currentPage >= numPages}
            aria-label="Next page"
          >
            <ChevronRight size={16} />
          </button>

          <span className="ppdf-divider" />

          <button
            type="button"
            className="ppdf-btn"
            onClick={() => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}
            disabled={loading || scale <= 0.6}
            aria-label="Zoom out"
          >
            <ZoomOut size={15} />
          </button>
          <span className="ppdf-zoom-label">{Math.round(scale * 100)}%</span>
          <button
            type="button"
            className="ppdf-btn"
            onClick={() => setScale((s) => Math.min(2.0, +(s + 0.15).toFixed(2)))}
            disabled={loading || scale >= 2.0}
            aria-label="Zoom in"
          >
            <ZoomIn size={15} />
          </button>
        </div>
      </div>

      <div ref={stageRef} className="ppdf-stage">
        {loading && (
          <div className="ppdf-state">
            <div className="ppdf-spinner" />
            <p>Rendering protected pages...</p>
          </div>
        )}

        {!loading && error && (
          <div className="ppdf-state ppdf-error">
            <AlertCircle size={32} />
            <p>{error}</p>
            <button
              type="button"
              className="ppdf-retry-btn"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              <RotateCcw size={15} /> Retry
            </button>
          </div>
        )}

        {!loading &&
          !error &&
          pdfDoc &&
          pagesToRender.map((pageNum) => (
            <PdfPageCanvas
              key={`${pageNum}-${reloadKey}`}
              pdfDoc={pdfDoc}
              pageNumber={pageNum}
              scale={scale}
              containerWidth={containerWidth}
              onVisible={mode === "scroll" ? handleVisiblePage : undefined}
            />
          ))}
      </div>
    </div>
  );
}
