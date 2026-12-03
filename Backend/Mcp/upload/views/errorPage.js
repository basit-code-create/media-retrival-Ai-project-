// Backend/Mcp/upload/views/errorPage.js

import { renderLayout } from "./layout.js";

const STYLES = `
  .card { text-align: center; }
  .icon {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    background: rgba(244,63,94,.15);
    border: 2px solid #f43f5e;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 24px;
    font-size: 36px;
    color: #f43f5e;
    font-weight: 300;
  }
`;

export const renderErrorPage = ({ title, message }) =>
  renderLayout({
    title,
    extraStyles: STYLES,
    body: `
      <div class="card">
        <div class="icon">&times;</div>
        <h1>${title}</h1>
        <p>${message}</p>
      </div>`,
  });