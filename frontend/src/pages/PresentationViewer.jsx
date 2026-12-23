// src/pages/PresentationViewer.jsx
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  Lock,
  RotateCcw,
  AlertCircle,
  Monitor,
  CheckCircle2,
} from 'lucide-react';
import ProtectedPdfCanvasViewer from '../components/ProtectedPdfCanvasViewer';
import './PresentationViewer.css';

const API_BASE = import.meta.env.VITE_API_BASE || '';

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function ensureHttps(url) {
  if (!url) return '';
  if (
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    url.startsWith('http://')
  ) {
    return url.replace(/^http:\/\//i, 'https://');
  }
  return url;
}

export default function PresentationViewer() {
  const { id } = useParams();
  const navigate = useNavigate();

  // Meta & Status
  const [pptMeta, setPptMeta] = useState(null);
  const [pdfUrl, setPdfUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [isPreparing, setIsPreparing] = useState(false);
  const [pollCount, setPollCount] = useState(0);
  const [error, setError] = useState(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const viewerContainerRef = useRef(null);

  /* =========================================================
     1. FETCH PRESENTATION DATA & ACCESS
  ========================================================= */
  const loadPresentation = useCallback(async () => {
    setLoading(true);
    setError(null);
    setAccessDenied(false);

    const token =
      sessionStorage.getItem('foliomax_accessToken') ||
      localStorage.getItem('foliomax_accessToken');

    try {
      let res;
      let data;

      if (token) {
        res = await fetch(`${API_BASE}/foliomax/public/ppt/protected/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        data = await res.json().catch(() => ({}));
      }

      // Fallback to public endpoint
      if (!res || res.status === 401) {
        res = await fetch(`${API_BASE}/foliomax/public/ppt/${id}`);
        data = await res.json().catch(() => ({}));
      }

      if (res.status === 403 || (!data.ok && data.message === 'Subscription required')) {
        setAccessDenied(true);
        setLoading(false);
        return;
      }

      if (!res.ok || (!data.ok && !data.url)) {
        throw new Error(data.message || 'Could not find presentation');
      }

      setPptMeta(data);

      // Resolve the direct PDF presentation URL (must be a valid .pdf file)
      if (
        data.pdfUrl &&
        typeof data.pdfUrl === 'string' &&
        data.pdfUrl.trim().toLowerCase().includes('.pdf')
      ) {
        const rawPdf = data.pdfUrl.startsWith('http')
          ? data.pdfUrl
          : `${API_BASE}/${data.pdfUrl.replace(/^\/+/, '')}`;
        setPdfUrl(ensureHttps(rawPdf));
        setIsPreparing(false);
      } else {
        setPdfUrl('');
        // Poll for conversion completion every 2.5s (up to 8 attempts = 20s)
        if (pollCount < 8) {
          setIsPreparing(true);
          setTimeout(() => {
            setPollCount((prev) => prev + 1);
          }, 2500);
        } else {
          setIsPreparing(false);
        }
      }

      setLoading(false);
    } catch (err) {
      console.error('[PresentationViewer] Error:', err);
      setError(err.message || 'Unable to open presentation deck.');
      setLoading(false);
    }
  }, [id, pollCount]);

  useEffect(() => {
    loadPresentation();
  }, [loadPresentation]);

  /* =========================================================
     2. FULLSCREEN TOGGLE
  ========================================================= */
  const toggleFullscreen = () => {
    if (!viewerContainerRef.current) return;

    if (!document.fullscreenElement) {
      viewerContainerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  /* =========================================================
     3. STATUS STATES (LOADING, ACCESS DENIED, ERROR)
  ========================================================= */
  if (loading) {
    return (
      <div className="pv-page-container">
        <div className="pv-state-card">
          <div className="pv-spinner" />
          <h2 className="pv-state-title">Opening Presentation...</h2>
          <p className="pv-state-subtitle">Loading presentation slides directly from server...</p>
        </div>
      </div>
    );
  }

  if (accessDenied) {
    return (
      <div className="pv-page-container">
        <div className="pv-locked-card">
          <div className="pv-locked-icon-wrapper">
            <Lock size={36} />
          </div>
          <h2 className="pv-locked-title">Subscription Required</h2>
          <p className="pv-locked-desc">
            This curated presentation deck is reserved for FolioMax premium members.
            Unlock subscription to access market research decks, financial models, and actionable investment insights.
          </p>
          <div className="pv-locked-actions">
            <Link to="/subscription" className="pv-btn pv-btn-primary">
              <Lock size={16} /> Unlock With Subscription
            </Link>
            <button
              type="button"
              className="pv-btn pv-btn-ghost"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft size={16} /> Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (error || !pptMeta) {
    return (
      <div className="pv-page-container">
        <div className="pv-state-card">
          <div className="pv-error-icon-wrapper">
            <AlertCircle size={36} />
          </div>
          <h2 className="pv-state-title">Unable to Open Presentation</h2>
          <p className="pv-state-subtitle">{error || 'Presentation file could not be found.'}</p>
          <div className="pv-state-actions">
            <button
              type="button"
              className="pv-btn pv-btn-primary"
              onClick={loadPresentation}
            >
              <RotateCcw size={16} /> Try Again
            </button>
            <button
              type="button"
              className="pv-btn pv-btn-ghost"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft size={16} /> Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  const presTitle = pptMeta?.name || pptMeta?.originalFilename || 'PowerPoint Presentation';

  /* =========================================================
     4. MAIN PRESENTATION VIEWER UI
  ========================================================= */
  return (
    <div
      className={`pv-page-container ${isFullscreen ? 'pv-fullscreen-mode' : ''}`}
      ref={viewerContainerRef}
    >
      {/* Top Breadcrumb & Actions Bar */}
      <div className="pv-nav-bar">
        <div className="pv-nav-left">
          <button
            type="button"
            className="pv-back-btn"
            onClick={() => navigate(-1)}
            title="Go back"
          >
            <ArrowLeft size={16} />
            <span>Back</span>
          </button>

          <div className="pv-title-wrap">
            <span className="pv-brand-badge">
              <Monitor size={14} /> PRESENTATION
            </span>
            <h1 className="pv-page-title" title={presTitle}>
              {presTitle}
            </h1>
          </div>

          <span className="pv-meta-badge pv-fidelity-badge">
            <CheckCircle2 size={13} /> Original Slide View
          </span>
        </div>

        <div className="pv-nav-right">
          <button
            type="button"
            className="pv-btn pv-btn-primary pv-fs-btn"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Slides'}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      {/* Main Presentation Card */}
      <div className="pv-viewer-card">
        {/* Presentation Canvas Stage */}
        <div
          className="pv-canvas-stage"
          onContextMenu={(e) => e.preventDefault()}
        >
          {pdfUrl ? (
            <div style={{ width: '100%', height: isFullscreen ? '100vh' : '78vh', position: 'relative' }}>
              {isFullscreen && (
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  style={{
                    position: 'absolute',
                    top: 10,
                    right: 14,
                    zIndex: 20,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 12px',
                    borderRadius: 8,
                    border: '1px solid rgba(255,255,255,0.2)',
                    background: 'rgba(15,23,42,0.85)',
                    color: '#fff',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <Minimize2 size={14} /> Exit Fullscreen
                </button>
              )}
              <ProtectedPdfCanvasViewer
                url={pdfUrl}
                title={presTitle}
                mode="single"
              />
            </div>
          ) : isPreparing ? (
            <div className="pv-preparing-container">
              <div className="pv-spinner-ring" />
              <h3 className="pv-preparing-title">Preparing Presentation Slides</h3>
              <p className="pv-preparing-desc">
                Rendering original presentation formatting for on-screen viewing. Please wait a moment...
              </p>
            </div>
          ) : (
            <div className="pv-preparing-container">
              <div className="pv-ready-icon-wrap">
                <Monitor size={32} />
              </div>
              <h3 className="pv-preparing-title">Slide Preview Pending</h3>
              <p className="pv-preparing-desc">
                The slides are currently being prepared on the server for on-screen display.
              </p>
              <button
                type="button"
                onClick={() => {
                  setPollCount(0);
                  loadPresentation();
                }}
                className="pv-btn pv-btn-primary"
              >
                <RotateCcw size={16} />
                <span>Reload Slides</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
