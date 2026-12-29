const pw = require("playwright-core");
(async () => {
  let b = await pw.chromium.launch({
      channel: "chrome",
      args: [
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
        "--allow-file-access-from-files",
      ],
    }),
    p = await b.newPage({
      viewport: { width: 1280, height: 720 },
      hasTouch: true,
    });
  p.on("pageerror", (e) => console.log(e));
  p.on("console", (m) => console.log(m.text().slice(0, 1200)));
  await p.goto("file://" + process.cwd() + "/dist/index.html");
  let snap = async (n) => p.screenshot({ path: "/tmp/li" + n + ".jpg" });
  await p.waitForTimeout(3300);
  await snap(0);await p.mouse.move(650,350);await p.mouse.wheel(0,-660);await p.waitForTimeout(500);await snap("face");await p.mouse.down();await p.mouse.move(760,365,{steps:5});await p.mouse.up();await p.waitForTimeout(400);await snap("side");
  if (process.argv[2]) await require("./test.cjs")(p, snap);
  await b.close();
})().catch((e) => {
  console.log(e);
  process.exit(1);
});
