import React from 'react';

function ControlsUI({
  autoRotate,
  onToggleAutoRotate,
  onResetCamera,
  windEnabled,
  onToggleWind,
  dofEnabled,
  onToggleDof,
}) {
  return (
    <div className="ui-overlay">
      {/* Top-Left Botanical Editorial Header */}
      <header className="brand-header">
        <span className="brand-eyebrow">PROCEDURAL 3D BOTANICAL STUDY</span>
        <h1 className="brand-title">Rosa Centifolia</h1>
        <p className="brand-subtitle">3 Mawar Mekar &bull; 1 Kuncup Alami</p>
      </header>

      {/* Bottom Interactive 3D Control Dock */}
      <div className="controls-wrapper">
        <div className="hint-pill">
          <span>Drag untuk memutar 360&deg;</span>
          <span className="dot">&bull;</span>
          <span>Scroll / Pinch untuk Zoom</span>
        </div>

        <nav className="controls-dock" aria-label="Kontrol Kamera 3D">
          <button
            type="button"
            className="ctrl-btn"
            onClick={onResetCamera}
            title="Kembalikan sudut kamera ke posisi awal"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="ctrl-icon">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v5h5" />
            </svg>
            <span>Reset Camera</span>
          </button>

          <button
            type="button"
            className={`ctrl-btn ${autoRotate ? 'is-active' : ''}`}
            onClick={onToggleAutoRotate}
            aria-pressed={autoRotate}
            title="Aktifkan atau nonaktifkan putaran kamera otomatis"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="ctrl-icon">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 0 1-15.4 6.36L3 16" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 12a9 9 0 0 1 15.4-6.36L21 8" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 3v5h-5M3 21v-5h5" />
            </svg>
            <span>Auto Rotate</span>
            <span className="status-dot" />
          </button>

          <div className="dock-divider" />

          <button
            type="button"
            className={`ctrl-btn ctrl-btn-compact ${windEnabled ? 'is-active' : ''}`}
            onClick={onToggleWind}
            aria-pressed={windEnabled}
            title="Hembusan angin lembut pada kelopak, batang, dan daun"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="ctrl-icon">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" />
            </svg>
            <span>Angin</span>
          </button>

          <button
            type="button"
            className={`ctrl-btn ctrl-btn-compact ${dofEnabled ? 'is-active' : ''}`}
            onClick={onToggleDof}
            aria-pressed={dofEnabled}
            title="Efek fokus fotografi Depth of Field (Bokeh)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="ctrl-icon">
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="3.5" />
            </svg>
            <span>Bokeh DOF</span>
          </button>
        </nav>
      </div>
    </div>
  );
}

export default ControlsUI;
