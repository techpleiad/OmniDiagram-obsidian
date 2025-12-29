import { TextDecoder, TextEncoder } from "node:util";
import { vi } from "vitest";

if (!globalThis.TextEncoder) {
  globalThis.TextEncoder = TextEncoder;
}
if (!globalThis.TextDecoder) {
  globalThis.TextDecoder = TextDecoder;
}

if (!globalThis.URL.createObjectURL) {
  globalThis.URL.createObjectURL = vi.fn(() => "blob:plantuml");
}
if (!globalThis.URL.revokeObjectURL) {
  globalThis.URL.revokeObjectURL = vi.fn();
}

if (!globalThis.requestAnimationFrame) {
  globalThis.requestAnimationFrame = (callback: FrameRequestCallback) =>
    window.setTimeout(() => callback(Date.now()), 0);
}

if (!HTMLElement.prototype.empty) {
  HTMLElement.prototype.empty = function () {
    while (this.firstChild) {
      this.removeChild(this.firstChild);
    }
  };
}

if (!HTMLElement.prototype.createDiv) {
  HTMLElement.prototype.createDiv = function (options?: { cls?: string; text?: string }) {
    const div = document.createElement("div");
    if (options?.cls) {
      div.className = options.cls;
    }
    if (options?.text) {
      div.textContent = options.text;
    }
    this.appendChild(div);
    return div;
  };
}

if (!HTMLElement.prototype.createEl) {
  HTMLElement.prototype.createEl = function (
    tag: string,
    options?: { cls?: string; text?: string },
  ) {
    const el = document.createElement(tag);
    if (options?.cls) {
      el.className = options.cls;
    }
    if (options?.text) {
      el.textContent = options.text;
    }
    this.appendChild(el);
    return el;
  };
}

if (!HTMLElement.prototype.addClass) {
  HTMLElement.prototype.addClass = function (...classes: string[]) {
    this.classList.add(...classes);
  };
}

if (!HTMLElement.prototype.removeClass) {
  HTMLElement.prototype.removeClass = function (...classes: string[]) {
    this.classList.remove(...classes);
  };
}

if (!HTMLElement.prototype.toggleClass) {
  HTMLElement.prototype.toggleClass = function (cls: string, force?: boolean) {
    this.classList.toggle(cls, force);
  };
}

if (!HTMLElement.prototype.setText) {
  HTMLElement.prototype.setText = function (text: string) {
    this.textContent = text;
  };
}
