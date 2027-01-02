// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LIGHT_PALETTE, readBackground, readPalette } from "../src/render/palette";

describe("reading the theme", () => {
  beforeEach(() => {
    document.body.style.setProperty("--text-normal", "#dadada");
    document.body.style.setProperty("--background-primary", "#1e1e1e");
  });
  afterEach(() => document.body.removeAttribute("style"));

  // Obsidian runs code block processors before the block is in the page, and a
  // detached element has no computed style: dark themes got the light ink.
  it("uses the page's colours for a block that is not in the page yet", () => {
    const block = document.createElement("div");
    expect(readPalette(block).text).toBe("#dadada");
    expect(readBackground(block)).toBe("#1e1e1e");
  });

  it("prefers the colours at the block once it is in the page", () => {
    const block = document.createElement("div");
    block.style.setProperty("--text-normal", "#ff0000");
    document.body.appendChild(block);
    expect(readPalette(block).text).toBe("#ff0000");
    block.remove();
  });

  it("falls back to light ink when the theme does not say", () => {
    document.body.removeAttribute("style");
    expect(readPalette(document.createElement("div"))).toEqual(LIGHT_PALETTE);
  });
});
