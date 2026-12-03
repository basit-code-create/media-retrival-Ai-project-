// Backend/Mcp/upload/views/uploadForm.js

import { renderLayout } from "./layout.js";

const STYLES = `
  h1 { color: #a78bfa; text-align: center; }
  .sub {
    margin-bottom: 28px;
    font-size: 14px;
    text-align: center;
  }
  .dropzone {
    display: block;
    background: #0f172a;
    border: 2px dashed #334155;
    border-radius: 14px;
    padding: 32px 20px;
    text-align: center;
    cursor: pointer;
    transition: border-color .15s, background .15s;
    margin-bottom: 20px;
  }
  .dropzone:hover {
    border-color: #7c3aed;
    background: #111827;
  }
  .dropzone svg {
    width: 40px;
    height: 40px;
    color: #7c3aed;
    margin-bottom: 12px;
  }
  .dropzone .label {
    color: #cbd5e1;
    font-size: 14px;
    font-weight: 500;
  }
  .dropzone .hint {
    color: #64748b;
    font-size: 12px;
    margin-top: 4px;
  }
  input[type=file] { display: none; }
  .filename {
    display: none;
    text-align: center;
    font-size: 13px;
    color: #a78bfa;
    margin-bottom: 16px;
    word-break: break-all;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .filename.show { display: block; }
  button {
    width: 100%;
    padding: 14px;
    border: 0;
    border-radius: 12px;
    background: #7c3aed;
    color: #fff;
    font-size: 15px;
    font-weight: 600;
    cursor: pointer;
    transition: background .15s;
  }
  button:hover:not(:disabled) { background: #6d28d9; }
  button:disabled {
    background: #475569;
    cursor: not-allowed;
    opacity: .6;
  }
  .foot {
    color: #64748b;
    font-size: 12px;
    margin-top: 20px;
    text-align: center;
    line-height: 1.6;
  }
`;

const SCRIPT = `
<script>
  (function () {
    var input = document.getElementById("imageInput");
    var filenameEl = document.getElementById("filename");
    var submitBtn = document.getElementById("submitBtn");
    var form = document.getElementById("uploadForm");

    input.addEventListener("change", function () {
      if (input.files && input.files.length > 0) {
        filenameEl.textContent = input.files[0].name;
        filenameEl.classList.add("show");
        submitBtn.disabled = false;
      } else {
        filenameEl.classList.remove("show");
        submitBtn.disabled = true;
      }
    });

    form.addEventListener("submit", function () {
      submitBtn.disabled = true;
      submitBtn.textContent = "Uploading…";
    });
  })();
</script>`;

export const renderUploadPage = (token) =>
  renderLayout({
    title: "Upload Image",
    extraStyles: STYLES,
    extraScript: SCRIPT,
    body: `
      <div class="card">
        <h1>Upload an image</h1>
        <p class="sub">
          Select a JPEG, PNG, WebP or GIF (max 10&nbsp;MB).<br />
          It will be indexed and added to your media gallery.
        </p>

        <form method="POST" action="/mcp-upload/${token}" enctype="multipart/form-data" id="uploadForm">
          <label class="dropzone" for="imageInput">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 7.5 7.5 12M12 7.5V21" />
            </svg>
            <div class="label">Click to choose an image</div>
            <div class="hint">JPEG · PNG · WebP · GIF</div>
          </label>

          <input
            type="file"
            id="imageInput"
            name="image"
            accept="image/jpeg,image/png,image/webp,image/gif"
            required
          />

          <div class="filename" id="filename"></div>

          <button type="submit" id="submitBtn" disabled>Upload</button>
        </form>

        <p class="foot">
          This link expires in 15 minutes and allows up to 5 uploads.
        </p>
      </div>`,
  });