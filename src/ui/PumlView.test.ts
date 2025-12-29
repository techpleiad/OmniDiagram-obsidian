import { describe, expect, it, vi } from "vitest";
import { WorkspaceLeaf } from "obsidian";
import { PumlView } from "./PumlView";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("PumlView", () => {
  it("renders a diagram and shows the image element", async () => {
    const app = {};
    const leaf = new WorkspaceLeaf(app);
    const plugin = { settings: { renderDebounceMs: 0 } } as any;
    const renderer = {
      render: vi.fn().mockResolvedValue({
        data: new Uint8Array([1, 2, 3]),
        mime: "image/svg+xml",
        format: "svg",
      }),
    };

    const view = new PumlView(leaf as any, plugin, () => renderer);
    await view.onOpen();

    view.setViewData("@startuml\n@enduml", false);
    await flush();

    expect(renderer.render).toHaveBeenCalled();
    const image = view.contentEl.querySelector("img");
    expect(image?.getAttribute("src")).toBeTruthy();
  });

  it("updates zoom when clicking controls", async () => {
    const app = {};
    const leaf = new WorkspaceLeaf(app);
    const plugin = { settings: { renderDebounceMs: 0 } } as any;
    const renderer = {
      render: vi.fn().mockResolvedValue({
        data: new Uint8Array([1, 2, 3]),
        mime: "image/svg+xml",
        format: "svg",
      }),
    };

    const view = new PumlView(leaf as any, plugin, () => renderer);
    await view.onOpen();
    const zoomValue = view.contentEl.querySelector(".puml-viewer__zoom-value");
    const zoomInButton = view.contentEl.querySelectorAll("button")[1];

    expect(zoomValue?.textContent).toBe("100%");
    zoomInButton?.click();

    expect(zoomValue?.textContent).toBe("110%");
  });

  it("drags the canvas in both directions", async () => {
    const app = {};
    const leaf = new WorkspaceLeaf(app);
    const plugin = { settings: { renderDebounceMs: 0 } } as any;

    const view = new PumlView(leaf as any, plugin, () => ({
      render: vi.fn(),
    }));
    await view.onOpen();

    const canvas = view.contentEl.querySelector(".puml-viewer__canvas") as HTMLElement;
    canvas.scrollLeft = 100;
    canvas.scrollTop = 200;

    canvas.dispatchEvent(
      new MouseEvent("mousedown", {
        bubbles: true,
        button: 0,
        clientX: 10,
        clientY: 20,
      }),
    );
    window.dispatchEvent(
      new MouseEvent("mousemove", {
        bubbles: true,
        clientX: 30,
        clientY: 50,
      }),
    );

    expect(canvas.scrollLeft).toBe(80);
    expect(canvas.scrollTop).toBe(170);
  });

  it("creates a minimap container", async () => {
    const app = {};
    const leaf = new WorkspaceLeaf(app);
    const plugin = { settings: { renderDebounceMs: 0 } } as any;
    const renderer = {
      render: vi.fn().mockResolvedValue({
        data: new Uint8Array([1, 2, 3]),
        mime: "image/svg+xml",
        format: "svg",
      }),
    };

    const view = new PumlView(leaf as any, plugin, () => renderer);
    await view.onOpen();

    const minimap = view.contentEl.querySelector(".puml-viewer__minimap");
    expect(minimap).toBeTruthy();
  });

  it("toggles minimap visibility from the toolbar button", async () => {
    const app = {};
    const leaf = new WorkspaceLeaf(app);
    const plugin = { settings: { renderDebounceMs: 0 } } as any;
    const renderer = {
      render: vi.fn().mockResolvedValue({
        data: new Uint8Array([1, 2, 3]),
        mime: "image/svg+xml",
        format: "svg",
      }),
    };

    const view = new PumlView(leaf as any, plugin, () => renderer);
    await view.onOpen();

    const buttons = Array.from(view.contentEl.querySelectorAll("button"));
    const toggleButton = buttons.find((button) => button.textContent === "Hide map");
    const minimap = view.contentEl.querySelector(".puml-viewer__minimap");

    toggleButton?.click();
    expect(minimap?.classList.contains("puml-viewer__minimap--hidden")).toBe(true);
    expect(toggleButton?.textContent).toBe("Show map");

    toggleButton?.click();
    expect(minimap?.classList.contains("puml-viewer__minimap--hidden")).toBe(false);
    expect(toggleButton?.textContent).toBe("Hide map");
  });

  it("fits to width using the canvas size", async () => {
    const app = {};
    const leaf = new WorkspaceLeaf(app);
    const plugin = { settings: { renderDebounceMs: 0 } } as any;
    const renderer = {
      render: vi.fn().mockResolvedValue({
        data: new Uint8Array([1, 2, 3]),
        mime: "image/svg+xml",
        format: "svg",
      }),
    };

    const view = new PumlView(leaf as any, plugin, () => renderer);
    await view.onOpen();

    const canvas = view.contentEl.querySelector(".puml-viewer__canvas") as HTMLElement;
    Object.defineProperty(canvas, "clientWidth", { value: 400 });
    Object.defineProperty(canvas, "clientHeight", { value: 300 });

    const viewAny = view as any;
    viewAny.baseWidth = 800;
    viewAny.baseHeight = 600;

    const buttons = Array.from(view.contentEl.querySelectorAll("button"));
    const fitWidthButton = buttons.find((button) => button.textContent === "Fit width");
    fitWidthButton?.click();

    const zoomValue = view.contentEl.querySelector(".puml-viewer__zoom-value");
    expect(zoomValue?.textContent).toBe("50%");
  });

  it("shows an error message when rendering fails", async () => {
    const app = {};
    const leaf = new WorkspaceLeaf(app);
    const plugin = { settings: { renderDebounceMs: 0 } } as any;
    const renderer = {
      render: vi.fn().mockRejectedValue(new Error("Render failed")),
    };

    const view = new PumlView(leaf as any, plugin, () => renderer);
    await view.onOpen();

    view.setViewData("@startuml\n@enduml", false);
    await flush();

    const message = view.contentEl.querySelector(".puml-viewer__message");
    expect(message?.textContent).toContain("Render failed");
  });
});
