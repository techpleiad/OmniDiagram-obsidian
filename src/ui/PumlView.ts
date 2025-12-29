import { TextFileView, WorkspaceLeaf } from "obsidian";
import type PlantUmlViewerPlugin from "../main";
import { createRenderer } from "../renderers/factory";
import { PlantUmlRenderer } from "../renderers/types";
import { formatToMime } from "../utils/plantumlEncoding";

export const VIEW_TYPE_PUML = "puml-viewer";

type RendererFactory = () => PlantUmlRenderer;

export class PumlView extends TextFileView {
  private plugin: PlantUmlViewerPlugin;
  private rendererFactory: RendererFactory;
  private renderToken = 0;
  private renderTimer: number | null = null;
  private imageEl?: HTMLImageElement;
  private messageEl?: HTMLElement;
  private zoomValueEl?: HTMLElement;
  private canvasEl?: HTMLElement;
  private minimapEl?: HTMLElement;
  private minimapImageEl?: HTMLImageElement;
  private minimapViewportEl?: HTMLElement;
  private minimapToggleButton?: HTMLButtonElement;
  private minimapHandleEl?: HTMLElement;
  private bodyEl?: HTMLElement;
  private zoomLevel = 1;
  private readonly minZoom = 0.2;
  private readonly maxZoom = 4;
  private readonly zoomStep = 0.1;
  private minimapVisible = true;
  private minimapCorner: "top-left" | "top-right" | "bottom-left" | "bottom-right" =
    "bottom-right";
  private minimapScale = 1;
  private readonly minimapBaseWidth = 180;
  private readonly minimapBaseHeight = 140;
  private readonly minimapMinScale = 0.5;
  private readonly minimapMaxScale = 2.5;
  private baseWidth = 0;
  private baseHeight = 0;
  private hasUserZoomed = false;
  private pendingFit: { mode: "width" | "height"; markUser: boolean } | null = null;
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragScrollLeft = 0;
  private dragScrollTop = 0;
  private isMinimapDragging = false;
  private minimapDragStartX = 0;
  private minimapDragStartY = 0;
  private minimapDragLeft = 0;
  private minimapDragTop = 0;
  private isMinimapResizing = false;
  private minimapResizeStartX = 0;
  private minimapResizeStartY = 0;
  private minimapResizeStartScale = 1;
  private minimapUpdateScheduled = false;
  private objectUrl?: string;
  private source = "";

  constructor(
    leaf: WorkspaceLeaf,
    plugin: PlantUmlViewerPlugin,
    rendererFactory: RendererFactory = () => createRenderer(plugin.settings),
  ) {
    super(leaf);
    this.plugin = plugin;
    this.rendererFactory = rendererFactory;
  }

  getViewType(): string {
    return VIEW_TYPE_PUML;
  }

  getDisplayText(): string {
    return this.file?.name ?? "PlantUML diagram";
  }

  async onOpen(): Promise<void> {
    this.contentEl.empty();
    const container = this.contentEl.createDiv({ cls: "puml-viewer" });
    const controls = container.createDiv({ cls: "puml-viewer__controls" });
    const zoomOutButton = controls.createEl("button", {
      cls: "puml-viewer__button",
      text: "−",
    });
    const zoomInButton = controls.createEl("button", {
      cls: "puml-viewer__button",
      text: "+",
    });
    const resetButton = controls.createEl("button", {
      cls: "puml-viewer__button",
      text: "Reset",
    });
    this.minimapToggleButton = controls.createEl("button", {
      cls: "puml-viewer__button",
      text: "Hide map",
    }) as HTMLButtonElement;
    const fitWidthButton = controls.createEl("button", {
      cls: "puml-viewer__button",
      text: "Fit width",
    });
    const fitHeightButton = controls.createEl("button", {
      cls: "puml-viewer__button",
      text: "Fit height",
    });
    this.zoomValueEl = controls.createDiv({ cls: "puml-viewer__zoom-value" });

    const body = container.createDiv({ cls: "puml-viewer__body" });
    this.bodyEl = body;
    const canvas = body.createDiv({ cls: "puml-viewer__canvas" });
    this.canvasEl = canvas;
    const wrapper = canvas.createDiv({ cls: "puml-viewer__image-wrapper" });
    this.messageEl = wrapper.createDiv({ cls: "puml-viewer__message" });
    this.imageEl = wrapper.createEl("img", { cls: "puml-viewer__image" });

    const minimap = body.createDiv({
      cls: "puml-viewer__minimap puml-viewer__minimap--bottom-right",
    });
    this.minimapEl = minimap;
    this.minimapImageEl = minimap.createEl("img", {
      cls: "puml-viewer__minimap-image",
    });
    this.minimapViewportEl = minimap.createDiv({
      cls: "puml-viewer__minimap-viewport",
    });
    const minimapClose = minimap.createEl("button", {
      cls: "puml-viewer__minimap-close",
      text: "x",
    });
    this.minimapHandleEl = minimap.createDiv({
      cls: "puml-viewer__minimap-handle",
    });

    this.registerDomEvent(zoomOutButton, "click", () =>
      this.setZoom(this.zoomLevel - this.zoomStep),
    );
    this.registerDomEvent(zoomInButton, "click", () =>
      this.setZoom(this.zoomLevel + this.zoomStep),
    );
    this.registerDomEvent(resetButton, "click", () => this.resetView());
    this.registerDomEvent(this.minimapToggleButton!, "click", () =>
      this.setMinimapVisible(!this.minimapVisible),
    );
    this.registerDomEvent(fitWidthButton, "click", () => this.fitTo("width"));
    this.registerDomEvent(fitHeightButton, "click", () => this.fitTo("height"));
    this.registerDomEvent(canvas, "wheel", (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) {
        return;
      }
      event.preventDefault();
      const delta = -event.deltaY * 0.002;
      this.setZoom(this.zoomLevel + delta);
    });
    this.registerDomEvent(canvas, "scroll", () => this.updateMinimap());
    this.registerDomEvent(canvas, "mousedown", (event: MouseEvent) =>
      this.startDrag(event),
    );
    this.registerDomEvent(minimap, "mousedown", (event: MouseEvent) =>
      this.startMinimapDrag(event),
    );
    this.registerDomEvent(this.minimapHandleEl!, "mousedown", (event: MouseEvent) =>
      this.startMinimapResize(event),
    );
    this.registerDomEvent(minimapClose, "click", () => this.setMinimapVisible(false));
    this.registerDomEvent(window, "mousemove", (event: MouseEvent) =>
      this.handlePointerMove(event),
    );
    this.registerDomEvent(window, "mouseup", () => this.handlePointerUp());
    this.registerDomEvent(window, "resize", () => this.updateMinimap());

    this.applyMinimapSize();
    this.applyMinimapCorner();
    this.updateMinimapToggle();
    this.updateZoomDisplay();
    this.showMessage("Ready to render.");
  }

  async onClose(): Promise<void> {
    this.clearObjectUrl();
  }

  getViewData(): string {
    return this.source;
  }

  setViewData(data: string, clear: boolean): void {
    if (clear) {
      this.clear();
      this.hasUserZoomed = false;
      this.zoomLevel = 1;
    }
    this.source = data;
    this.data = data;
    this.requestRender();
  }

  clear(): void {
    this.source = "";
    this.data = "";
    this.hasUserZoomed = false;
    this.zoomLevel = 1;
    this.clearObjectUrl();
    this.showMessage("No content to render.");
  }

  requestRender(): void {
    if (this.renderTimer) {
      window.clearTimeout(this.renderTimer);
    }

    const delay = Math.max(0, this.plugin.settings.renderDebounceMs);
    if (delay === 0) {
      void this.renderNow();
      return;
    }

    this.renderTimer = window.setTimeout(() => {
      this.renderTimer = null;
      void this.renderNow();
    }, delay);
  }

  private async renderNow(): Promise<void> {
    const currentToken = ++this.renderToken;
    const source = this.source.trim();

    if (!source) {
      this.clearObjectUrl();
      this.showMessage("No PlantUML content to render.");
      return;
    }

    this.showMessage("Rendering diagram...");

    let renderer: PlantUmlRenderer;
    try {
      renderer = this.rendererFactory();
    } catch (error) {
      if (currentToken !== this.renderToken) {
        return;
      }
      this.showError(error);
      return;
    }

    try {
      const result = await renderer.render(source);
      if (currentToken !== this.renderToken) {
        return;
      }
      this.showImage(result.data, result.mime);
    } catch (error) {
      if (currentToken !== this.renderToken) {
        return;
      }
      this.showError(error);
    }
  }

  private showMessage(message: string): void {
    if (!this.messageEl || !this.imageEl) {
      return;
    }
    this.messageEl.setText(message);
    this.messageEl.removeClass("puml-viewer__message--error");
    this.imageEl.addClass("puml-viewer__image--hidden");
  }

  private showError(error: unknown): void {
    if (!this.messageEl || !this.imageEl) {
      return;
    }
    const message = error instanceof Error ? error.message : "Unknown error";
    this.messageEl.setText(message);
    this.messageEl.addClass("puml-viewer__message--error");
    this.imageEl.addClass("puml-viewer__image--hidden");
  }

  private showImage(data: Uint8Array, mime: string): void {
    if (!this.imageEl || !this.messageEl) {
      return;
    }
    this.clearObjectUrl();
    this.baseWidth = 0;
    this.baseHeight = 0;

    const blob = new Blob([data], { type: mime || formatToMime("svg") });
    this.objectUrl = URL.createObjectURL(blob);
    this.imageEl.style.width = "auto";
    this.imageEl.style.height = "auto";
    this.imageEl.style.maxWidth = "none";
    this.imageEl.style.maxHeight = "none";
    this.imageEl.src = this.objectUrl;
    this.imageEl.alt = this.file?.name ?? "PlantUML diagram";
    this.imageEl.draggable = false;
    if (this.minimapImageEl) {
      this.minimapImageEl.src = this.objectUrl;
    }
    this.captureBaseSizeWhenReady();
    this.imageEl.removeClass("puml-viewer__image--hidden");
    this.messageEl.setText("");
  }

  private clearObjectUrl(): void {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = undefined;
    }
    if (this.minimapImageEl) {
      this.minimapImageEl.src = "";
    }
  }

  private setZoom(nextZoom: number, markUser = true): void {
    this.zoomLevel = Math.min(this.maxZoom, Math.max(this.minZoom, nextZoom));
    if (markUser) {
      this.hasUserZoomed = true;
    }
    this.applyZoom();
    this.updateZoomDisplay();
    this.updateMinimap();
  }

  private applyZoom(): void {
    if (!this.imageEl || !this.baseWidth || !this.baseHeight) {
      return;
    }
    this.imageEl.style.width = `${this.baseWidth * this.zoomLevel}px`;
    this.imageEl.style.height = `${this.baseHeight * this.zoomLevel}px`;
  }

  private updateZoomDisplay(): void {
    if (!this.zoomValueEl) {
      return;
    }
    const percent = Math.round(this.zoomLevel * 100);
    this.zoomValueEl.setText(`${percent}%`);
  }

  private resetView(): void {
    this.hasUserZoomed = false;
    this.zoomLevel = 1;
    this.fitTo("width", false);
    if (this.canvasEl) {
      this.canvasEl.scrollLeft = 0;
      this.canvasEl.scrollTop = 0;
    }
    this.updateMinimap();
  }

  private setMinimapVisible(visible: boolean): void {
    this.minimapVisible = visible;
    if (this.minimapEl) {
      this.minimapEl.toggleClass("puml-viewer__minimap--hidden", !visible);
    }
    if (!visible) {
      this.isMinimapDragging = false;
      this.isMinimapResizing = false;
    }
    this.updateMinimapToggle();
    if (visible) {
      this.updateMinimap();
    }
  }

  private updateMinimapToggle(): void {
    if (!this.minimapToggleButton) {
      return;
    }
    this.minimapToggleButton.setText(this.minimapVisible ? "Hide map" : "Show map");
  }

  private applyMinimapSize(): void {
    if (!this.minimapEl) {
      return;
    }
    const width = this.minimapBaseWidth * this.minimapScale;
    const height = this.minimapBaseHeight * this.minimapScale;
    this.minimapEl.style.width = `${width}px`;
    this.minimapEl.style.height = `${height}px`;
  }

  private updateMinimap(): void {
    if (!this.minimapVisible) {
      return;
    }
    if (this.minimapUpdateScheduled) {
      return;
    }
    this.minimapUpdateScheduled = true;
    window.requestAnimationFrame(() => {
      this.minimapUpdateScheduled = false;
      this.updateMinimapNow();
    });
  }

  private updateMinimapNow(): void {
    if (
      !this.minimapEl ||
      !this.minimapViewportEl ||
      !this.canvasEl ||
      !this.baseWidth ||
      !this.baseHeight ||
      !this.minimapVisible
    ) {
      return;
    }

    const { displayWidth, displayHeight, offsetX, offsetY } = this.getMinimapDisplaySize();
    if (displayWidth <= 0 || displayHeight <= 0) {
      return;
    }

    const imageWidth = this.baseWidth * this.zoomLevel;
    const imageHeight = this.baseHeight * this.zoomLevel;
    if (imageWidth <= 0 || imageHeight <= 0) {
      return;
    }

    const { width: viewportWidth, height: viewportHeight } = this.getCanvasContentSize();
    const widthRatio = viewportWidth / imageWidth;
    const heightRatio = viewportHeight / imageHeight;

    const rectWidth = Math.min(displayWidth, Math.max(0, displayWidth * widthRatio));
    const rectHeight = Math.min(displayHeight, Math.max(0, displayHeight * heightRatio));

    const leftRaw = (this.canvasEl.scrollLeft / imageWidth) * displayWidth;
    const topRaw = (this.canvasEl.scrollTop / imageHeight) * displayHeight;

    const maxLeft = Math.max(0, displayWidth - rectWidth);
    const maxTop = Math.max(0, displayHeight - rectHeight);

    const left = offsetX + Math.min(Math.max(leftRaw, 0), maxLeft);
    const top = offsetY + Math.min(Math.max(topRaw, 0), maxTop);

    this.minimapViewportEl.style.left = `${left}px`;
    this.minimapViewportEl.style.top = `${top}px`;
    this.minimapViewportEl.style.width = `${rectWidth}px`;
    this.minimapViewportEl.style.height = `${rectHeight}px`;
  }

  private handlePointerMove(event: MouseEvent): void {
    this.updateDrag(event);
    this.updateMinimapDrag(event);
    this.updateMinimapResize(event);
  }

  private handlePointerUp(): void {
    this.stopDrag();
    this.stopMinimapDrag();
    this.stopMinimapResize();
  }

  private captureBaseSizeWhenReady(): void {
    if (!this.imageEl) {
      return;
    }
    const apply = () => {
      this.captureBaseSize();
      if (this.pendingFit) {
        const pending = this.pendingFit;
        this.pendingFit = null;
        this.fitTo(pending.mode, pending.markUser);
        return;
      }
      if (this.hasUserZoomed) {
        this.applyZoom();
        this.updateMinimap();
        return;
      }
      this.fitTo("width", false);
    };
    if (this.imageEl.complete) {
      apply();
    } else {
      this.imageEl.addEventListener("load", apply, { once: true });
    }
  }

  private getMinimapDisplaySize(): {
    displayWidth: number;
    displayHeight: number;
    offsetX: number;
    offsetY: number;
  } {
    if (!this.minimapEl || !this.baseWidth || !this.baseHeight) {
      return { displayWidth: 0, displayHeight: 0, offsetX: 0, offsetY: 0 };
    }

    const containerWidth = this.minimapEl.clientWidth;
    const containerHeight = this.minimapEl.clientHeight;
    if (containerWidth <= 0 || containerHeight <= 0) {
      return { displayWidth: 0, displayHeight: 0, offsetX: 0, offsetY: 0 };
    }

    const imageRatio = this.baseWidth / this.baseHeight;
    const containerRatio = containerWidth / containerHeight;
    if (containerRatio > imageRatio) {
      const displayHeight = containerHeight;
      const displayWidth = displayHeight * imageRatio;
      const offsetX = (containerWidth - displayWidth) / 2;
      return { displayWidth, displayHeight, offsetX, offsetY: 0 };
    }

    const displayWidth = containerWidth;
    const displayHeight = displayWidth / imageRatio;
    const offsetY = (containerHeight - displayHeight) / 2;
    return { displayWidth, displayHeight, offsetX: 0, offsetY };
  }

  private captureBaseSize(): void {
    if (!this.imageEl) {
      return;
    }
    const rect = this.imageEl.getBoundingClientRect();
    const width =
      this.imageEl.naturalWidth ||
      this.imageEl.width ||
      this.imageEl.clientWidth ||
      rect.width;
    const height =
      this.imageEl.naturalHeight ||
      this.imageEl.height ||
      this.imageEl.clientHeight ||
      rect.height;
    if (width > 0 && height > 0) {
      this.baseWidth = width;
      this.baseHeight = height;
    }
  }

  private fitTo(mode: "width" | "height", markUser = true): void {
    if (!this.canvasEl) {
      return;
    }
    if (!this.baseWidth || !this.baseHeight) {
      this.pendingFit = { mode, markUser };
      this.captureBaseSizeWhenReady();
      return;
    }
    const { width, height } = this.getCanvasContentSize();
    if (width <= 0 || height <= 0) {
      return;
    }
    const zoom =
      mode === "width" ? width / this.baseWidth : height / this.baseHeight;
    if (!Number.isFinite(zoom) || zoom <= 0) {
      return;
    }
    this.setZoom(zoom, markUser);
  }

  private getCanvasContentSize(): { width: number; height: number } {
    if (!this.canvasEl) {
      return { width: 0, height: 0 };
    }
    const styles = getComputedStyle(this.canvasEl);
    const paddingLeft = this.toNumber(styles.paddingLeft);
    const paddingRight = this.toNumber(styles.paddingRight);
    const paddingTop = this.toNumber(styles.paddingTop);
    const paddingBottom = this.toNumber(styles.paddingBottom);
    const width = Math.max(0, this.canvasEl.clientWidth - paddingLeft - paddingRight);
    const height = Math.max(0, this.canvasEl.clientHeight - paddingTop - paddingBottom);
    return { width, height };
  }

  private toNumber(value: string): number {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private startDrag(event: MouseEvent): void {
    if (!this.canvasEl || event.button !== 0) {
      return;
    }
    event.preventDefault();
    this.isDragging = true;
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.dragScrollLeft = this.canvasEl.scrollLeft;
    this.dragScrollTop = this.canvasEl.scrollTop;
    this.canvasEl.addClass("puml-viewer__canvas--dragging");
  }

  private updateDrag(event: MouseEvent): void {
    if (!this.isDragging || !this.canvasEl) {
      return;
    }
    const deltaX = event.clientX - this.dragStartX;
    const deltaY = event.clientY - this.dragStartY;
    this.canvasEl.scrollLeft = this.dragScrollLeft - deltaX;
    this.canvasEl.scrollTop = this.dragScrollTop - deltaY;
  }

  private stopDrag(): void {
    if (!this.isDragging || !this.canvasEl) {
      return;
    }
    this.isDragging = false;
    this.canvasEl.removeClass("puml-viewer__canvas--dragging");
  }

  private startMinimapDrag(event: MouseEvent): void {
    if (!this.minimapEl || !this.bodyEl || !this.minimapVisible || event.button !== 0) {
      return;
    }
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (target?.closest(".puml-viewer__minimap-close")) {
      return;
    }
    if (target?.closest(".puml-viewer__minimap-handle")) {
      return;
    }
    event.preventDefault();
    this.isMinimapDragging = true;
    this.minimapDragStartX = event.clientX;
    this.minimapDragStartY = event.clientY;
    const bodyRect = this.bodyEl.getBoundingClientRect();
    const minimapRect = this.minimapEl.getBoundingClientRect();
    this.minimapDragLeft = minimapRect.left - bodyRect.left;
    this.minimapDragTop = minimapRect.top - bodyRect.top;
    this.clearMinimapCornerClasses();
    this.minimapEl.style.left = `${this.minimapDragLeft}px`;
    this.minimapEl.style.top = `${this.minimapDragTop}px`;
    this.minimapEl.style.right = "auto";
    this.minimapEl.style.bottom = "auto";
    this.minimapEl.addClass("puml-viewer__minimap--dragging");
  }

  private updateMinimapDrag(event: MouseEvent): void {
    if (!this.isMinimapDragging || !this.minimapEl || !this.bodyEl) {
      return;
    }
    const deltaX = event.clientX - this.minimapDragStartX;
    const deltaY = event.clientY - this.minimapDragStartY;
    const maxLeft = Math.max(0, this.bodyEl.clientWidth - this.minimapEl.offsetWidth);
    const maxTop = Math.max(0, this.bodyEl.clientHeight - this.minimapEl.offsetHeight);
    const nextLeft = Math.min(Math.max(this.minimapDragLeft + deltaX, 0), maxLeft);
    const nextTop = Math.min(Math.max(this.minimapDragTop + deltaY, 0), maxTop);
    this.minimapEl.style.left = `${nextLeft}px`;
    this.minimapEl.style.top = `${nextTop}px`;
  }

  private stopMinimapDrag(): void {
    if (!this.isMinimapDragging || !this.minimapEl || !this.bodyEl) {
      return;
    }
    this.isMinimapDragging = false;
    this.minimapEl.removeClass("puml-viewer__minimap--dragging");
    const bodyRect = this.bodyEl.getBoundingClientRect();
    const minimapRect = this.minimapEl.getBoundingClientRect();
    const centerX = minimapRect.left - bodyRect.left + minimapRect.width / 2;
    const centerY = minimapRect.top - bodyRect.top + minimapRect.height / 2;
    const isRight = centerX >= bodyRect.width / 2;
    const isBottom = centerY >= bodyRect.height / 2;
    this.minimapCorner = `${isBottom ? "bottom" : "top"}-${
      isRight ? "right" : "left"
    }` as "top-left" | "top-right" | "bottom-left" | "bottom-right";
    this.applyMinimapCorner();
  }

  private startMinimapResize(event: MouseEvent): void {
    if (!this.minimapEl || !this.minimapVisible || event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.isMinimapResizing = true;
    this.minimapResizeStartX = event.clientX;
    this.minimapResizeStartY = event.clientY;
    this.minimapResizeStartScale = this.minimapScale;
  }

  private updateMinimapResize(event: MouseEvent): void {
    if (!this.isMinimapResizing) {
      return;
    }
    const deltaX = event.clientX - this.minimapResizeStartX;
    const deltaY = event.clientY - this.minimapResizeStartY;
    const delta = Math.max(deltaX, deltaY);
    const startWidth = this.minimapBaseWidth * this.minimapResizeStartScale;
    const nextWidth = startWidth + delta;
    const nextScale = nextWidth / this.minimapBaseWidth;
    this.minimapScale = Math.min(
      this.minimapMaxScale,
      Math.max(this.minimapMinScale, nextScale),
    );
    this.applyMinimapSize();
    this.updateMinimap();
  }

  private stopMinimapResize(): void {
    if (!this.isMinimapResizing) {
      return;
    }
    this.isMinimapResizing = false;
  }

  private applyMinimapCorner(): void {
    if (!this.minimapEl) {
      return;
    }
    this.clearMinimapCornerClasses();
    this.minimapEl.addClass(`puml-viewer__minimap--${this.minimapCorner}`);
    this.minimapEl.style.left = "";
    this.minimapEl.style.top = "";
    this.minimapEl.style.right = "";
    this.minimapEl.style.bottom = "";
  }

  private clearMinimapCornerClasses(): void {
    if (!this.minimapEl) {
      return;
    }
    this.minimapEl.removeClass(
      "puml-viewer__minimap--top-left",
      "puml-viewer__minimap--top-right",
      "puml-viewer__minimap--bottom-left",
      "puml-viewer__minimap--bottom-right",
    );
  }
}
