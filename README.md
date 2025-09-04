# Explain This Page – Chrome Extension

MV3 extension: popup ⇄ background ⇄ content.
## Dev setup
1. Chrome → `chrome://extensions` → Developer Mode → Load unpacked → select this folder.
2. Click the extension, choose **Local** mode, try **Explain page**.

## Structure
- `src/ui/*` – popup UI
- `src/bg/*` – background service worker
- `src/content/*` – content script
- `manifest.json` – MV3 config
