import { Platform } from "obsidian";
import { PlantUmlSettings } from "../settings";
import { LocalJarRenderer } from "./localRenderer";
import { ServerRenderer } from "./serverRenderer";
import { PlantUmlRenderer } from "./types";

export function createRenderer(settings: PlantUmlSettings): PlantUmlRenderer {
  if (settings.renderMode === "local") {
    if (!Platform.isDesktopApp) {
      throw new Error("Local PlantUML rendering is only available on desktop.");
    }
    return new LocalJarRenderer({
      jarPath: settings.localJarPath,
      javaPath: settings.localJavaPath || "java",
      format: settings.localFormat,
    });
  }

  return new ServerRenderer(settings.serverUrl, settings.serverFormat);
}
