const assert = require("node:assert/strict");
const { chromium, devices, expect } = require("@playwright/test");
const base = process.env.RWG_HARBOR_URL || "http://127.0.0.1:4197";
const chrome = process.env.RWG_BROWSER_EXECUTABLE;
const path = process.env.RWG_HARBOR_SCREENSHOT_DIR;
async function holdUntil(page, key, button) {
  await page.keyboard.down(key);
  try { await page.waitForFunction(label => [...document.querySelectorAll("button")].some(b=>!b.disabled && b.textContent.trim()===label), button, { timeout:9000, polling:"raf" }); }
  finally { await page.keyboard.up(key); }
}
(async () => {
  const b = await chromium.launch({ executablePath: chrome, args: process.env.RWG_SOFTWARE_WEBGL === "1" ? ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : [] });
  try {
    const page = await b.newPage({ viewport: { width:1280, height:990 } });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(base+"/games", { timeout: 35000 });
    await page.getByRole("link", { name: /Play Harbor Relay/ }).click();
    await expect(page).toHaveURL(/\/games\/harbor$/, {timeout:25000});
    await page.getByRole("button", { name: "Start mission" }).click();
    const scene=page.locator('canvas[data-renderer="webgl-3d"]');
    await expect(scene).toBeVisible();
    assert(await scene.evaluate(c=>c.getContext("webgl2") instanceof WebGL2RenderingContext && c.width>300));
    if(path) await page.screenshot({path: path+"/harbor-walking-3d.png"});
    await page.keyboard.down("ArrowRight");
    try {
      await expect(page.getByText(/^ON FOOT · [2-9]s$/)).toBeVisible({timeout:18000});
      await expect(page.getByRole("button",{name:"Enter van"})).toBeEnabled();
      await expect(page.getByLabel("Objective direction")).toHaveText(/^E · [35] m$/);
    } finally { await page.keyboard.up("ArrowRight"); }
    await page.keyboard.press("e");
    await expect(page.getByTestId("harbor-objective")).toContainText("Drive to the radio depot");
    if(path) await page.screenshot({path: path+"/harbor-desktop.png"});
    await holdUntil(page,"ArrowRight","Load the rescue radio");
    await page.getByRole("button",{name:"Load the rescue radio"}).click();
    await expect(page.getByTestId("harbor-objective")).toContainText("ferry terminal");
    await page.keyboard.down("ArrowDown");
    await expect(page.getByLabel("Objective direction")).toHaveText(/^E · (0|5) m$/, {timeout:14000});
    await page.keyboard.up("ArrowDown");
    await page.getByRole("button",{name:"Exit van"}).click();
    const deliver=page.getByRole("button",{name:"Deliver the rescue radio"});
    if (!(await deliver.isVisible())) await holdUntil(page,"ArrowRight","Deliver the rescue radio");
    await page.keyboard.press("e");
    await expect(page.getByRole("heading",{name:"Mission complete"})).toBeVisible();
    await page.getByRole("button",{name:"Play again"}).click();
    await expect(page.getByTestId("harbor-objective")).toContainText("Walk to your van");
    assert.deepEqual(errors,[]);
    const m = await b.newPage({ ...devices["iPhone 13"], defaultBrowserType: undefined });
    await m.goto(base+"/games/harbor",{timeout:35000});
    await m.getByRole("button",{name:"Start mission"}).tap();
    await expect(m.locator('canvas[data-renderer="webgl-3d"]')).toBeVisible();
    const right=m.getByRole("button",{name:"Move right"});
    await right.scrollIntoViewIfNeeded();
    const rect=await right.boundingBox();
    assert(rect);
    const cdp=await m.context().newCDPSession(m);
    await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2}]});
    await expect(m.getByRole("button",{name:"Enter van"})).toBeVisible({timeout:4000});
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    await m.getByRole("button",{name:"Enter van"}).tap();
    await expect(m.getByTestId("harbor-objective")).toContainText("Drive to the radio depot");
    assert(await m.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth));
    if(path) await m.screenshot({path: path+"/harbor-mobile.png",fullPage:true});
    console.log("PASS: active WebGL 3D canvas, game gallery link, blocked walk-through attempt, full desktop mission, restart, and phone-sized touch movement / interaction without horizontal overflow");
  } finally { await b.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
