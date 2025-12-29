import { RenderFormat } from "../types";

export interface RenderResult {
  mime: string;
  data: Uint8Array;
  format: RenderFormat;
}

export interface PlantUmlRenderer {
  render(source: string): Promise<RenderResult>;
}
