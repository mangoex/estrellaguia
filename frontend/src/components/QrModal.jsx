import React, { useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Check, Copy, Download, ExternalLink, X } from "lucide-react";

export default function QrModal({ isOpen, onClose, url, title, subtitle }) {
  const qrWrapRef = useRef(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleDownloadPng = () => {
    const canvas = qrWrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    const pngUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    const safeName = (title || "encuesta").replace(/[^a-zA-Z0-9-_]+/g, "_");
    link.href = pngUrl;
    link.download = `QR_${safeName}.png`;
    link.click();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 style={{ fontSize: 17, fontWeight: 700 }}>{title || "Código QR de Encuesta"}</h3>
            {subtitle && <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>{subtitle}</p>}
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        <div
          ref={qrWrapRef}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 14,
            padding: "16px 0",
          }}
        >
          <div
            style={{
              padding: 16,
              background: "#ffffff",
              borderRadius: 14,
              border: "1px solid var(--border-color)",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <QRCodeCanvas value={url} size={220} level="H" includeMargin />
          </div>

          <div
            style={{
              width: "100%",
              padding: "8px 10px",
              borderRadius: 8,
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-color)",
              fontSize: 12,
              wordBreak: "break-all",
              color: "var(--text-secondary)",
            }}
          >
            {url}
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
          <button type="button" className="btn btn-secondary" onClick={handleCopy}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            <span>{copied ? "Copiado" : "Copiar liga"}</span>
          </button>
          <a href={url} target="_blank" rel="noreferrer" className="btn btn-secondary">
            <ExternalLink size={15} />
            <span>Abrir</span>
          </a>
          <button type="button" className="btn btn-primary" onClick={handleDownloadPng}>
            <Download size={15} />
            <span>Descargar PNG</span>
          </button>
        </div>
      </div>
    </div>
  );
}
