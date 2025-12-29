import { App, PluginSettingTab, Setting } from "obsidian";
import type PlantUmlViewerPlugin from "./main";
import { RenderFormat, RenderMode } from "./types";

export interface PlantUmlSettings {
  renderMode: RenderMode;
  serverUrl: string;
  serverFormat: RenderFormat;
  localJarPath: string;
  localJavaPath: string;
  localFormat: RenderFormat;
  renderDebounceMs: number;
}

export const DEFAULT_SETTINGS: PlantUmlSettings = {
  renderMode: "server",
  serverUrl: "https://www.plantuml.com/plantuml",
  serverFormat: "svg",
  localJarPath: "",
  localJavaPath: "java",
  localFormat: "svg",
  renderDebounceMs: 300,
};

export class PlantUmlSettingsTab extends PluginSettingTab {
  plugin: PlantUmlViewerPlugin;

  constructor(app: App, plugin: PlantUmlViewerPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: "PlantUML viewer settings" });

    new Setting(containerEl)
      .setName("Render mode")
      .setDesc("Choose how PlantUML diagrams are rendered.")
      .addDropdown((dropdown) =>
        dropdown
          .addOption("server", "PlantUML server")
          .addOption("local", "Local PlantUML jar")
          .setValue(this.plugin.settings.renderMode)
          .onChange(async (value) => {
            this.plugin.settings.renderMode = value as RenderMode;
            await this.plugin.saveSettings();
            this.display();
          }),
      );

    containerEl.createEl("h3", { text: "PlantUML server" });

    new Setting(containerEl)
      .setName("Server base URL")
      .setDesc("Base URL like https://www.plantuml.com/plantuml.")
      .addText((text) =>
        text
          .setPlaceholder("https://www.plantuml.com/plantuml")
          .setValue(this.plugin.settings.serverUrl)
          .onChange(async (value) => {
            this.plugin.settings.serverUrl = value.trim();
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Server format")
      .setDesc("Choose the image format returned by the server.")
      .addDropdown((dropdown) =>
        dropdown
          .addOption("svg", "SVG")
          .addOption("png", "PNG")
          .setValue(this.plugin.settings.serverFormat)
          .onChange(async (value) => {
            this.plugin.settings.serverFormat = value as RenderFormat;
            await this.plugin.saveSettings();
          }),
      );

    containerEl.createEl("h3", { text: "Local PlantUML jar" });

    new Setting(containerEl)
      .setName("PlantUML jar path")
      .setDesc("Absolute path to plantuml.jar. Desktop only.")
      .addText((text) =>
        text
          .setPlaceholder("/path/to/plantuml.jar")
          .setValue(this.plugin.settings.localJarPath)
          .onChange(async (value) => {
            this.plugin.settings.localJarPath = value.trim();
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Java executable")
      .setDesc("Command or path to Java used for local rendering.")
      .addText((text) =>
        text
          .setPlaceholder("java")
          .setValue(this.plugin.settings.localJavaPath)
          .onChange(async (value) => {
            this.plugin.settings.localJavaPath = value.trim() || "java";
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Local format")
      .setDesc("Choose the image format returned by the local jar.")
      .addDropdown((dropdown) =>
        dropdown
          .addOption("svg", "SVG")
          .addOption("png", "PNG")
          .setValue(this.plugin.settings.localFormat)
          .onChange(async (value) => {
            this.plugin.settings.localFormat = value as RenderFormat;
            await this.plugin.saveSettings();
          }),
      );

    containerEl.createEl("h3", { text: "Rendering behavior" });

    new Setting(containerEl)
      .setName("Debounce render (ms)")
      .setDesc("Wait time after a file change before rendering.")
      .addText((text) =>
        text
          .setPlaceholder("300")
          .setValue(String(this.plugin.settings.renderDebounceMs))
          .onChange(async (value) => {
            const parsed = Number(value);
            if (!Number.isFinite(parsed) || parsed < 0) {
              return;
            }
            this.plugin.settings.renderDebounceMs = Math.floor(parsed);
            await this.plugin.saveSettings();
          }),
      );
  }
}
