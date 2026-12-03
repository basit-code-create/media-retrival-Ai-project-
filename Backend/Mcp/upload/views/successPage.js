// Backend/Mcp/upload/views/successPage.js

import { renderLayout } from "./layout.js";

const STYLES = `
  .card { text-align: center; }
  .check {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    background: rgba(16,185,129,.15);
    border: 2px solid #10b981;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 24px;
    font-size: 36px;
    color: #10b981;
    font-weight: 300;
  }
  h1 { margin-bottom: 8px; font-size: 24px; }
  .sub { margin-bottom: 28px; }
  .preview {
    background: #0f172a;
    border: 1px solid #334155;
    border-radius: 12px;
    padding: 16px;
    margin-bottom: 24px;
  }
  .preview img {
    width: 100%;
    border-radius: 8px;
    display: block;
    max-height: 240px;
    object-fit: cover;
  }
  .file-name {
    margin-top: 12px;
    font-size: 13px;
    color: #cbd5e1;
    word-break: break-all;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .status {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 14px;
    border-radius: 999px;
    background: rgba(167,139,250,.12);
    border: 1px solid rgba(167,139,250,.4);
    color: #c4b5fd;
    font-size: 13px;
    font-weight: 500;
    margin-bottom: 24px;
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #a78bfa;
    animation: pulse 1.4s ease-in-out infinite;
  }
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: .35; }
  }
  .foot {
    color: #64748b;
    font-size: 12px;
    line-height: 1.6;
  }
  .foot strong { color: #94a3b8; }
`;

export const renderSuccessPage = ({ media, remaining }) => {
  const remainingLine =
    typeof remaining === "number" && remaining > 0
      ? `<br /><br />This link allows <strong>${remaining}</strong> more upload${
          remaining === 1 ? "" : "s"
        } before it expires.`
      : "";

  return renderLayout({
    title: "Upload Successful",
    extraStyles: STYLES,
    body: `
      <div class="card">
        <div class="check">&#10003;</div>
        <h1>Upload Successful</h1>
        <p class="sub">
          Your image has been added to your gallery and is being
          indexed right now.
        </p>
        <div class="preview">
          <img src="${media.cloudinaryUrl}" alt="${media.originalName}" />
          <div class="file-name">${media.originalName}</div>
        </div>
        <div class="status">
          <span class="dot"></span>
          AI analysis in progress &mdash; usually 10&ndash;20 seconds
        </div>
        <p class="foot">
          Close this tab and go back to your Claude chat.<br />
          Ask: <strong>&ldquo;find the photo I just uploaded&rdquo;</strong> once it&rsquo;s ready.
          ${remainingLine}
        </p>
      </div>`,
  });
};