// Backend/Mcp/upload/views/layout.js
//
// Shared HTML shell + base dark theme used by every page in
// the MCP upload flow. Individual pages add their own
// `extraStyles` and optionally `extraScript`.

const BASE_STYLES = `
  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #0f172a;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
                 "Helvetica Neue", Arial, sans-serif;
    color: #e2e8f0;
    padding: 24px;
  }
  .card {
    background: #1e293b;
    border: 1px solid #334155;
    border-radius: 20px;
    padding: 40px 32px;
    max-width: 460px;
    width: 100%;
    box-shadow: 0 20px 60px rgba(0,0,0,.45);
  }
  h1 {
    margin: 0 0 12px;
    font-size: 22px;
    font-weight: 600;
    color: #f1f5f9;
  }
  p {
    margin: 0;
    color: #94a3b8;
    font-size: 15px;
    line-height: 1.6;
  }
`;

export const renderLayout = ({
  title,
  body,
  extraStyles = "",
  extraScript = "",
}) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${title}</title>
<style>${BASE_STYLES}${extraStyles}</style>
</head>
<body>
${body}
${extraScript}
</body>
</html>`;