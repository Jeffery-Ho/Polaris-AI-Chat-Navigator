import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createRenderContainment } from "../src/render-containment.js";

test("render containment isolates only far off-screen turns and restores styles on suspend or disable", () => {
  const dom = new JSDOM("<!doctype html><html><body><div id='a'></div><div id='b'></div><div id='c'><textarea></textarea></div><div id='d'></div></body></html>");
  const win = dom.window;
  Object.defineProperty(win, "innerHeight", { value: 600, configurable: true });
  const a = win.document.getElementById("a");
  const b = win.document.getElementById("b");
  const c = win.document.getElementById("c");
  const d = win.document.getElementById("d");
  d.style.setProperty("content-visibility", "visible");

  a.getBoundingClientRect = () => ({ top: -2400, bottom: -2100, height: 300 });
  b.getBoundingClientRect = () => ({ top: 100, bottom: 400, height: 300 });
  c.getBoundingClientRect = () => ({ top: -2600, bottom: -2300, height: 300 });
  d.getBoundingClientRect = () => ({ top: 2200, bottom: 2600, height: 400 });

  const containment = createRenderContainment({
    window: win,
    getContainers: () => [a, b, c, d],
    marginFactor: 1.5
  });

  try {
    containment.configure(true);
    assert.equal(a.style.getPropertyValue("content-visibility"), "auto");
    assert.equal(a.style.getPropertyValue("contain-intrinsic-block-size"), "auto 300px");
    assert.equal(b.style.getPropertyValue("content-visibility"), "", "in-viewport turn stays untouched");
    assert.equal(c.style.getPropertyValue("content-visibility"), "", "turn with editor stays untouched");
    assert.equal(d.style.getPropertyValue("content-visibility"), "auto");
    assert.equal(d.style.getPropertyValue("contain-intrinsic-block-size"), "auto 400px");
    assert.equal(containment.appliedCount(), 2);

    containment.setSuspended(true);
    assert.equal(a.style.getPropertyValue("content-visibility"), "");
    assert.equal(d.style.getPropertyValue("content-visibility"), "visible", "restores prior inline style");
    assert.equal(containment.appliedCount(), 0);

    containment.setSuspended(false);
    assert.equal(containment.appliedCount(), 2);

    containment.configure(false);
    assert.equal(a.style.getPropertyValue("content-visibility"), "");
    assert.equal(d.style.getPropertyValue("content-visibility"), "visible");
    assert.equal(containment.appliedCount(), 0);
  } finally {
    containment.dispose();
    win.close();
  }
});
