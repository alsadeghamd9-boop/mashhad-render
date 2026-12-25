# mashhad-render

Render worker for **مَشْهَد** (Arabic promo/explainer video maker).

- `render.mjs` — downloads the job assets, lays out the scene timing, builds a HyperFrames
  composition (1080x1920, 30fps, Arabic RTL, Cairo font) and renders an H.264/AAC MP4,
  then uploads the result back to the app.
- `templates.mjs` — the three visual templates (bold / story / cards).
- `poll.mjs` — optional queue poller used by the scheduled workflow.
- `.github/workflows/render.yml` — the render job (manual dispatch or every 5 minutes).

This repository contains rendering code only. No client data, keys or secrets are stored here.
A job is fetched at run time and its files are deleted from the app after 24 hours.