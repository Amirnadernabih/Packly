# Packly: Real-Time 3D Packaging Configurator

## Project Overview
Packly provides a real-time 3D packaging preview where users configure box dimensions, colors, and a top-face logo. It solves the need to quickly visualize packaging form and branding before fabrication, with a smooth, production-grade experience that is responsive across devices.

## Features
- 3D packaging preview
- Dynamic dimensions (W / H / L)
- Real-time color customization
- Logo upload preview on top face
- Smooth animations and premium UI

## Tech Stack
- React – UI layer using functional components and hooks for clear state management.
- Vite – Fast dev server and build tooling for efficient DX and small bundles.
- Three.js – WebGL-based 3D engine to render the box, lighting, and interactions.
- CSS – Lightweight, custom styles for an Apple-inspired, high-polish interface.
- ESLint – Static analysis to keep code consistent and error-free.

## Setup & Installation
```bash
# Clone the repository
git clone https://github.com/your-org/packly.git
cd packly

# Install dependencies
npm install

# Run locally
npm run dev
```

## Project Structure
```
packly/
├─ public/
├─ src/
│  ├─ components/
│  │  ├─ ControlsPanel.jsx      # Controls for dimensions, colors, logo, logo size
│  │  ├─ LoadingOverlay.jsx     # Premium loading overlay during generation
│  │  └─ ThreePreview.jsx       # Three.js scene, updates, interactions
│  ├─ App.jsx                   # Layout, state orchestration
│  ├─ App.css                   # App styles (panels, controls, preview)
│  ├─ index.css                 # Global styles and tokens
│  └─ main.jsx                  # App bootstrap
├─ index.html
├─ package.json
└─ vite.config.js
```

## Performance Notes
- Single Three.js scene/renderer initialized once and reused for the app’s lifetime.
- Texture updates use a `CanvasTexture` for top-face redraws without recreating materials.
- Geometry updates replace the mesh geometry and dispose of the previous instance.
- The animation loop performs minimal per-frame work with gentle motion and damping.
- All objects (geometry/materials/textures) are properly disposed on teardown.

## Future Improvements (Optional)
- Export packaging previews as images or short video clips.
- Save/share configurations via URL parameters or local storage.
- Add measurement overlays and unit conversions.
- Introduce optional HDRI lighting presets for studio-like results.
