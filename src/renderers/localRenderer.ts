import { RenderFormat } from "../types";
import { formatToMime } from "../utils/plantumlEncoding";
import { PlantUmlRenderer, RenderResult } from "./types";

interface LocalRendererOptions {
  jarPath: string;
  javaPath: string;
  format: RenderFormat;
}

export class LocalJarRenderer implements PlantUmlRenderer {
  private options: LocalRendererOptions;

  constructor(options: LocalRendererOptions) {
    this.options = options;
  }

  async render(source: string): Promise<RenderResult> {
    const { jarPath, javaPath, format } = this.options;
    if (!jarPath) {
      throw new Error("Local PlantUML jar path is not configured.");
    }

    const { spawn } = await import("child_process");

    return new Promise<RenderResult>((resolve, reject) => {
      const args = ["-jar", jarPath, `-t${format}`, "-pipe"];
      const child = spawn(javaPath, args, { stdio: ["pipe", "pipe", "pipe"] });
      const stdout: Buffer[] = [];
      const stderr: Buffer[] = [];

      child.stdout.on("data", (data: Buffer) => stdout.push(data));
      child.stderr.on("data", (data: Buffer) => stderr.push(data));

      child.on("error", (error) => {
        reject(new Error(`Failed to start PlantUML jar: ${error.message}`));
      });

      child.on("close", (code) => {
        if (code !== 0) {
          const errorText = Buffer.concat(stderr).toString("utf8").trim();
          reject(
            new Error(
              errorText
                ? `PlantUML jar error: ${errorText}`
                : `PlantUML jar exited with code ${code}`,
            ),
          );
          return;
        }

        resolve({
          mime: formatToMime(format),
          data: new Uint8Array(Buffer.concat(stdout)),
          format,
        });
      });

      child.stdin.write(source);
      child.stdin.end();
    });
  }
}
