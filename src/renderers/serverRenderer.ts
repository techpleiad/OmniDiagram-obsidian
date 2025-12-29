import { buildServerUrl, formatToMime } from "../utils/plantumlEncoding";
import { RenderFormat } from "../types";
import { PlantUmlRenderer, RenderResult } from "./types";

export class ServerRenderer implements PlantUmlRenderer {
  private baseUrl: string;
  private format: RenderFormat;

  constructor(baseUrl: string, format: RenderFormat) {
    this.baseUrl = baseUrl;
    this.format = format;
  }

  async render(source: string): Promise<RenderResult> {
    const url = buildServerUrl(this.baseUrl, this.format, source);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`PlantUML server error: ${response.status} ${response.statusText}`);
    }
    const buffer = await response.arrayBuffer();
    return {
      mime: formatToMime(this.format),
      data: new Uint8Array(buffer),
      format: this.format,
    };
  }
}
