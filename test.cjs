module.exports = async (p, snap) => {
  let click = async (id) =>
    p.locator('[data-id="' + id + '"]').tap({ timeout: 9000 });
  await click("garage");
  await click("pick2");
  await snap(1);
  await click("home");
  await click("设置");
  await click("sfx");
  await click("home");
  await p.reload();
  await p.waitForTimeout(1300);
  console.log(
    "reload",
    await p.evaluate(() => JSON.parse(localStorage.liSpace).sfx === false),
  );
  await click("设置");
  await click("sfx");
  await click("home");
  await click("start");
  await click("go0");
  await p.waitForTimeout(11000);
  await snap(2);
  console.log(
    await p.locator("body").innerText(),
    await p.locator("canvas").getAttribute("data-fps"),
  );
  console.log(
    "audio",
    await p.evaluate(() => [track.duration, track.currentTime, track.paused]),
  );
  await p.mouse.move(800, 315);
  await p.waitForTimeout(400);
  await snap("mouse");
  await p.mouse.move(900, 355);
  await p.waitForTimeout(350);
  let cd = await p.context().newCDPSession(p);
  for (let [type, x, y] of [
    ["touchStart", 330, 320],
    ["touchMove", 230, 370],
    ["touchEnd"],
  ]) {
    await cd.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x ? [{ x, y }] : [],
    });
  }
  await p.waitForTimeout(400);
  await snap("touch");
  await p.keyboard.press("Space");
  await p.keyboard.press("Shift");
  await p.waitForTimeout(550);
  await snap(3);
  await click("pause");
  console.log("paused", await p.evaluate(() => track.paused));
  await click("resume");
  await click("pause");
  await click("home");
  await click("free");
  await click("go4");
  await p.waitForTimeout(4500);
  await snap(4);
  await click("pause");
  await click("home");
  await click("free");
  await click("stars");
  await p.waitForTimeout(650);
  await snap(7);
  await click("home");
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForTimeout(500);
  await snap(8);
};
