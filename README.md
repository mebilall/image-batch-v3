# Image Batch v3 — Bulk Stock & Open Image Search Tool

**Image Batch** is a fast, zero-dependency Node.js web application for batch-searching up to 50 terms at once across **Adobe Stock**, **Openverse**, and **Wikimedia Commons**, filtering results, attaching licensed originals, and exporting curated selections as a ZIP archive with full metadata.

![Image Batch v3 Screenshot](Image-Batch-v3/docs/screenshot.jpg)

## Key Features

- **Multi-Term Batch Search:** Paste a list of 1–50 search terms or a structured JSON configuration with global and per-term filter overrides (`limit`, `types`, `orientation`, `ai`).
- **Multi-Provider Catalog Support:** Queries Adobe Stock's public catalog (or an optional Adobe Stock Client ID REST API), with automatic fallback to **Openverse** and **Wikimedia Commons** when enabled.
- **HTML Page Import & Local Pairing:** Import saved Adobe Stock HTML search pages directly, or pair with the local Windows v2 app on `127.0.0.1:49447`.
- **Preview Reconstruction & Original Matching:** Reconstructs public previews locally and lets you attach licensed originals by numeric asset ID for unmodified native-quality export.
- **One-Click ZIP Export:** Packages selected images alongside `images.json` (dimensions, source IDs, methods, and licensing details).
- **Zero npm Dependencies:** Built with pure Node.js (`node dev.mjs` locally or deployable directly to Vercel).

## Quick Start

```bash
cd Image-Batch-v3
node dev.mjs
```

Then open [http://127.0.0.1:4173](http://127.0.0.1:4173) in your browser. On Windows, you can also double-click `Image-Batch-v3/START.cmd`.

For full documentation and source layout, see [Image-Batch-v3/README.md](Image-Batch-v3/README.md).
