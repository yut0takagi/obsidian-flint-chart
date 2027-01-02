import { PluginSettingTab, Setting, debounce } from "obsidian";
import type { App, Plugin, SettingDefinitionItem } from "obsidian";
import { EXPORT_BACKGROUNDS } from "../commands/exportPng";
import type { ExportBackground } from "../commands/exportPng";
import type { FlintChartSettings } from "./types";

/** Shared by the setting and the chart's actions menu. */
export const BACKGROUND_LABELS: Record<ExportBackground, string> = {
  theme: "Note theme",
  white: "White",
  transparent: "Transparent",
};

interface Host extends Plugin {
  settings: FlintChartSettings;
  saveSettings(): Promise<void>;
  rerenderAll(): void;
}

/** One setting, described once for both ways Obsidian builds a settings tab. */
interface Item {
  name: string;
  desc: string;
  render: (setting: Setting) => void;
}

interface Section {
  heading?: string;
  items: Item[];
}

export class FlintChartSettingTab extends PluginSettingTab {
  /** Size fields change on every keystroke; redraw once typing pauses. */
  private readonly rerenderSoon = debounce(() => this.plugin.rerenderAll(), 400, true);

  constructor(app: App, private readonly plugin: Host) {
    super(app, plugin);
  }

  /** Obsidian 1.13 and later: also puts each setting into the settings search. */
  getSettingDefinitions(): SettingDefinitionItem[] {
    return this.sections().flatMap((section): SettingDefinitionItem[] =>
      section.heading === undefined
        ? section.items
        : [{ type: "group", heading: section.heading, items: section.items }],
    );
  }

  /** Before 1.13, which does not know `getSettingDefinitions`. Later versions never call this. */
  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    for (const { heading, items } of this.sections()) {
      if (heading !== undefined) new Setting(containerEl).setName(heading).setHeading();
      for (const item of items) item.render(new Setting(containerEl).setName(item.name).setDesc(item.desc));
    }
  }

  private sections(): Section[] {
    return [
      {
        items: [
          {
            name: "Renderer",
            desc: "Canvas is faster for large datasets. SVG stays crisp when you zoom.",
            render: (setting) => {
              setting.addDropdown((dropdown) =>
                dropdown
                  .addOption("canvas", "Canvas")
                  .addOption("svg", "SVG")
                  .setValue(this.plugin.settings.renderer)
                  .onChange(async (value) => {
                    this.plugin.settings.renderer = value === "svg" ? "svg" : "canvas";
                    await this.plugin.saveSettings();
                    this.plugin.rerenderAll();
                  }),
              );
            },
          },
          {
            name: "Default width",
            desc: "Used when a block does not set `width`. Charts still shrink to fit the note.",
            render: (setting) => {
              setting.addText((text) =>
                text
                  .setValue(String(this.plugin.settings.defaultWidth))
                  .onChange(async (value) => {
                    const width = Number(value);
                    if (Number.isFinite(width) && width > 0) {
                      this.plugin.settings.defaultWidth = width;
                      await this.plugin.saveSettings();
                      this.rerenderSoon();
                    }
                  }),
              );
            },
          },
          {
            name: "Default height",
            desc: "Used when a block does not set `height`.",
            render: (setting) => {
              setting.addText((text) =>
                text
                  .setValue(String(this.plugin.settings.defaultHeight))
                  .onChange(async (value) => {
                    const height = Number(value);
                    if (Number.isFinite(height) && height > 0) {
                      this.plugin.settings.defaultHeight = height;
                      await this.plugin.saveSettings();
                      this.rerenderSoon();
                    }
                  }),
              );
            },
          },
          {
            name: "Note automatic chart types",
            desc: "Show a line under the chart when the chart type was picked from the data.",
            render: (setting) => {
              setting.addToggle((toggle) =>
                toggle
                  .setValue(this.plugin.settings.showRecommendationNotes)
                  .onChange(async (value) => {
                    this.plugin.settings.showRecommendationNotes = value;
                    await this.plugin.saveSettings();
                    this.plugin.rerenderAll();
                  }),
              );
            },
          },
        ],
      },
      {
        heading: "PNG export",
        items: [
          {
            name: "Background",
            desc:
              "What exported and copied images sit on. White also darkens text and axes, so a chart from a " +
              "dark theme stays readable on a white slide. Transparent keeps the theme's text colours.",
            render: (setting) => {
              setting.addDropdown((dropdown) => {
                for (const background of EXPORT_BACKGROUNDS) dropdown.addOption(background, BACKGROUND_LABELS[background]);
                dropdown.setValue(this.plugin.settings.exportBackground).onChange(async (value) => {
                  const chosen = EXPORT_BACKGROUNDS.find((background) => background === value);
                  if (chosen === undefined) return;
                  this.plugin.settings.exportBackground = chosen;
                  await this.plugin.saveSettings();
                });
              });
            },
          },
          {
            name: "Export folder",
            desc: "Vault-relative folder for exported images. Leave empty to save beside the note.",
            render: (setting) => {
              setting.addText((text) =>
                text
                  .setPlaceholder("Attachments/charts")
                  .setValue(this.plugin.settings.exportFolder)
                  .onChange(async (value) => {
                    this.plugin.settings.exportFolder = value.trim();
                    await this.plugin.saveSettings();
                  }),
              );
            },
          },
          {
            name: "Export scale",
            desc: "Pixel multiplier. 2 or 3 keeps charts sharp in slides.",
            render: (setting) => {
              setting.addSlider((slider) =>
                slider
                  .setLimits(1, 4, 1)
                  .setDynamicTooltip()
                  .setValue(this.plugin.settings.exportScale)
                  .onChange(async (value) => {
                    this.plugin.settings.exportScale = value;
                    await this.plugin.saveSettings();
                  }),
              );
            },
          },
        ],
      },
    ];
  }
}
