const fs = require("fs"),
  pw = require("playwright-core");
(async () => {
  let b = await pw.chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  try {
    let p = await b.newPage({
      viewport: { width: 960, height: 540 },
      hasTouch: true,
    });
    p.on("pageerror", (e) => console.log(e));
    p.on("console", (m) => {
      if (!m.text().includes("ReadPixels")) console.log(m.text().slice(0, 400));
    });
    let src =
      fs.readFileSync("main.js", "utf8") +
      "\nwindow.qa={simulate,start,spawn,power,home,active,save,get g(){return game},get m(){return mode},renderer}";
    let js = require("esbuild").buildSync({
      stdin: { contents: src, resolveDir: process.cwd() },
      bundle: true,
      write: false,
      minify: true,
    }).outputFiles[0].text;
    let html = fs
      .readFileSync("shell.html", "utf8")
      .replace("SOURCE", () => js)
      .replace(
        "TRACK",
        "data:audio/mpeg;base64," +
          fs.readFileSync("suite.mp3").toString("base64"),
      );
    await p.route("http://game.test/", (r) =>
      r.fulfill({ contentType: "text/html", body: html }),
    );
    await p.goto("http://game.test/");
    let result = await p.evaluate(() => {
      const { simulate, start, spawn, power, save, active } = qa;
      let report = [];
      function check(ok, s) {
        if (!ok) throw Error(s);
      }
      start("story", 0);
      qa.g.age = 3;
      spawn("rock", 0, -0.95, 2.8);
      simulate(0.05);
      check(qa.g.hp === 80, "collision");
      for (let i = 0; i < 6; i++) {
        spawn(i, 0, -0.95, 2.98);
        simulate(0.02);
      }
      check(
        qa.g.hp == 100 &&
          qa.g.multi &&
          qa.g.magnet &&
          qa.g.slow &&
          qa.g.boost &&
          qa.g.shield,
        "items",
      );
      start("free", 1);
      qa.g.age = 3;
      spawn("rock", 0, -0.95, 2.8);
      simulate(0.05);
      check(qa.g.hp === 100, "free");
      for (let l = 0; l < 8; l++) {
        start("story", l);
        let g = qa.g;
        for (let i = 0; i < 5500 && qa.m == "play"; i++) {
          let m = active
            .filter((m) => m.userData.k != "rock" && m.position.z < 3)
            .sort((a, b) => b.position.z - a.position.z)[0];
          if (m) {
            g.tx = m.position.x;
            g.ty = m.position.y;
          }
          if (!g.shield && g.energy >= 35) power("shield");
          if (l == 4 && g.goal < 8 && g.energy >= 25) power("boost");
          if (l == 6 && g.d % 180 > 110)
            g.ty = Math.sin(Math.floor(g.d / 180) * 12) > 0 ? -1.7 : 1.7;
          simulate(0.05);
        }
        report.push([l, qa.m, Math.floor(g.goal), g.hp, Math.floor(g.age)]);
      }
      start("end", 0);
      for (let i = 0; i < 260; i++) simulate(0.05);
      check(save.best > 0 && save.far > 0, "record");
      return report;
    });
    console.log(result);
    await p.evaluate(() => {
      qa.start("free", 0);
      qa.g.age = 3;
    });
    let cd = await p.context().newCDPSession(p);
    for (let [type, x, y] of [
      ["touchStart", 260, 310],
      ["touchMove", 370, 255],
      ["touchEnd"],
    ])
      await cd.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: x ? [{ x, y }] : [],
      });
    await p.waitForTimeout(1500);
    console.log(
      "drag",
      await p.evaluate(() => [qa.g.x, qa.g.y, qa.g.tx, qa.g.ty]),
    );
    console.log(
      "FPS",
      await p.evaluate(async () => {
        let start = performance.now(),
          n = 0;
        while (performance.now() - start < 5200) {
          await new Promise(requestAnimationFrame);
          n++;
        }
        return (n * 1000) / (performance.now() - start);
      }),
    );
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(400);
    await p.screenshot({ path: "/tmp/li5.jpg" });
    await p.evaluate(() => qa.home());
    await p.waitForTimeout(400);
    await p.screenshot({ path: "/tmp/li6.jpg" });
    if (result.some((r) => r[1] != "win")) throw Error("chapter failed");
  } finally {
    await b.close();
  }
})();
