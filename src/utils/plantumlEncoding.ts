import { deflateRaw } from "pako";
import { RenderFormat } from "../types";

const BASE64_DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";

function encode6bit(value: number): string {
  if (value < 0 || value > 63) {
    throw new Error("encode6bit expects a value between 0 and 63");
  }
  return BASE64_DIGITS.charAt(value);
}

function encode3bytes(b1: number, b2: number, b3: number): string {
  const c1 = b1 >> 2;
  const c2 = ((b1 & 0x3) << 4) | (b2 >> 4);
  const c3 = ((b2 & 0xf) << 2) | (b3 >> 6);
  const c4 = b3 & 0x3f;
  return `${encode6bit(c1)}${encode6bit(c2)}${encode6bit(c3)}${encode6bit(c4)}`;
}

export function encodePlantUml(source: string): string {
  const utf8 = new TextEncoder().encode(source);
  const compressed = deflateRaw(utf8, { level: 9 });
  let encoded = "";
  for (let i = 0; i < compressed.length; i += 3) {
    const b1 = compressed[i] ?? 0;
    const b2 = compressed[i + 1] ?? 0;
    const b3 = compressed[i + 2] ?? 0;
    encoded += encode3bytes(b1, b2, b3);
  }
  return encoded;
}

export function normalizeServerUrl(value: string): string {
  return value.trim().replace(/\/+$/, "");
}

export function buildServerUrl(baseUrl: string, format: RenderFormat, source: string): string {
  const normalized = normalizeServerUrl(baseUrl);
  const encoded = encodePlantUml(source);
  return `${normalized}/${format}/${encoded}`;
}

export function formatToMime(format: RenderFormat): string {
  return format === "svg" ? "image/svg+xml" : "image/png";
}
