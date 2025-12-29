import { Plugin } from "obsidian";
import { DEFAULT_SETTINGS, PlantUmlSettings, PlantUmlSettingsTab } from "./settings";
import { PumlView, VIEW_TYPE_PUML } from "./ui/PumlView";

export default class PlantUmlViewerPlugin extends Plugin {
  settings: PlantUmlSettings;

  async onload() {
    await this.loadSettings();

    this.registerView(VIEW_TYPE_PUML, (leaf) => new PumlView(leaf, this));
    this.registerExtensions(["puml", "plantuml"], VIEW_TYPE_PUML);
    this.addSettingTab(new PlantUmlSettingsTab(this.app, this));
  }

  onunload() {}

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
    this.refreshAllViews();
  }

  refreshAllViews() {
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_PUML);
    for (const leaf of leaves) {
      const view = leaf.view;
      if (view instanceof PumlView) {
        view.requestRender();
      }
    }
  }
}
