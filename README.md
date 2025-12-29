# PlantUML Viewer for Obsidian

PlantUML Viewer adds a dedicated diagram view for `.puml` and `.plantuml` files so you can keep architecture and workflow diagrams alongside your notes. It renders diagrams using either a PlantUML server (default) or a local `plantuml.jar` for offline, desktop-only rendering.

## Highlights

- Renders `.puml` and `.plantuml` files in a diagram view.
- Server or local jar rendering, selectable per vault.
- SVG or PNG output.
- Zoom controls, fit-to-width/height, and reset.
- Drag-to-pan canvas with a resizable, movable minimap.
- Debounced re-rendering on file changes.

## Requirements

- Obsidian 0.15.0+
- For local rendering: desktop app + Java + `plantuml.jar`

## Installation

### Community plugin

If/when the plugin is listed in the community catalog, open **Settings → Community plugins**, search for **PlantUML Viewer**, and select **Install**.

### Manual install

1. Build the plugin:
   ```bash
   npm install
   npm run build
   ```
2. Copy the release files to your vault:
   ```
   <Vault>/.obsidian/plugins/plantuml-viewer/
     main.js
     manifest.json
     styles.css
   ```
3. Reload Obsidian and enable **PlantUML Viewer** in **Settings → Community plugins**.

## Usage

1. Create a `.puml` or `.plantuml` file in your vault.
2. Open it to see the rendered diagram.
3. Use the zoom controls, fit buttons, or Ctrl/Cmd + scroll to zoom. Drag to pan.
4. Edit the diagram in a normal text editor view when needed.

## Settings

- **Render mode**: PlantUML server or local jar.
- **Server base URL**: URL like `https://www.plantuml.com/plantuml` (default).
- **Server format**: SVG or PNG.
- **PlantUML jar path**: Absolute path to `plantuml.jar` (desktop only).
- **Java executable**: `java` or a full path to the JVM.
- **Local format**: SVG or PNG.
- **Debounce render (ms)**: Delay before re-rendering after file changes.

## Notes, constraints, and privacy

- Obsidian may hide non-markdown files. Enable **Show all file extensions** or **Detect all file extensions** in **Settings → Files & Links** so `.puml` files appear.
- Local jar rendering is not available on mobile and requires desktop Java.
- Server mode sends your diagram text to the configured server. Use a self-hosted server for sensitive content.

## Development

```bash
npm install
npm run dev
```

## Testing

```bash
npm test
```

Unit tests cover encoding and URL construction. Integration tests use mocked Obsidian APIs and a DOM environment to validate view rendering and refresh behavior.

## Linting

```bash
eslint main.ts
```

## Release

- Bump `manifest.json` and `versions.json`.
- Build with `npm run build`.
- Upload `main.js`, `manifest.json`, `styles.css` as release assets.

## License

MIT. See `LICENSE`.
