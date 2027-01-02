/**
 * Obsidian adds element helpers such as `createDiv` to the global scope. jsdom
 * does not have them, so the tests get the part the plugin uses.
 */
type Info = { cls?: string; text?: string; attr?: Record<string, string> };

if (typeof document !== "undefined") {
  const create = (tag: string, info: Info = {}): HTMLElement => {
    const el = document.createElement(tag);
    if (info.cls !== undefined) el.className = info.cls;
    if (info.text !== undefined) el.textContent = info.text;
    for (const [name, value] of Object.entries(info.attr ?? {})) el.setAttribute(name, value);
    return el;
  };
  Object.assign(globalThis, {
    createEl: create,
    createDiv: (info?: Info) => create("div", info),
    createSpan: (info?: Info) => create("span", info),
  });
}
