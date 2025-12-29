export class Plugin {
  app: any;

  constructor(app?: any) {
    this.app = app ?? { workspace: { getLeavesOfType: () => [] } };
  }

  registerView() {}
  registerExtensions() {}
  addSettingTab() {}
  registerEvent() {}
  registerDomEvent() {}
  registerInterval() {}
  async loadData() {
    return {};
  }
  async saveData() {}
}

export class PluginSettingTab {
  app: any;
  plugin: any;
  containerEl: HTMLElement;

  constructor(app: any, plugin: any) {
    this.app = app;
    this.plugin = plugin;
    this.containerEl = document.createElement("div");
  }

  display(): void {}
}

export class Setting {
  constructor(_containerEl: HTMLElement) {}
  setName(): this {
    return this;
  }
  setDesc(): this {
    return this;
  }
  addDropdown(): this {
    return this;
  }
  addText(): this {
    return this;
  }
}

export class WorkspaceLeaf {
  app: any;
  view: any;

  constructor(app: any) {
    this.app = app;
  }
}

export class TextFileView {
  app: any;
  leaf: WorkspaceLeaf;
  contentEl: HTMLElement;
  file?: { name: string };
  data = "";

  constructor(leaf: WorkspaceLeaf) {
    this.leaf = leaf;
    this.app = leaf.app;
    this.contentEl = document.createElement("div");
  }

  registerDomEvent(
    el: HTMLElement | Window | Document,
    type: string,
    callback: (this: HTMLElement, ev: Event) => any,
  ) {
    el.addEventListener(type, callback as EventListener);
  }
}

export class App {}

export const Platform = {
  isDesktopApp: true,
};
