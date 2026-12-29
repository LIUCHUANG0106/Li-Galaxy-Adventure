const fs = require("fs"),
  pw = require("playwright-core");
(async () => {
  let b = await pw.chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  try {
    let p = await b.newPage({
      viewport: { width: 1280, height: 720 },
      hasTouch: true,
    });
    p.on("pageerror", (e) => {
      console.log(e);
      process.exitCode = 1;
    });
    p.on("console", (m) => {
      if (!m.text().includes("ReadPixels")) console.log(m.text().slice(0, 400));
    });
    let src =
      fs.readFileSync("main.js", "utf8") +
      "\nwindow.qa={root,camera,simulate,start,spawn,power,home,active,save,get g(){return game},get m(){return mode},renderer}";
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
    await p.evaluate(() => {
      qa.start("free", 0);
      qa.g.age = 3;
    });
    await p.waitForTimeout(1800);
    const pos = () =>
      p.evaluate(() => {
        let v = qa.root.position.clone().project(qa.camera);
        return [Math.round((1 + v.x) * 640), Math.round((1 - v.y) * 360)];
      });
    console.log("initial", await pos());
    await p.mouse.move(800, 315);
    await p.waitForTimeout(650);
    console.log("hover 800 315", await pos());
    await p.mouse.down();
    await p.mouse.move(900, 355, { steps: 5 });
    await p.mouse.up();
    await p.waitForTimeout(550);
    console.log("drag 900 355", await pos());
    console.log(
      await p.evaluate(async () => {
        let a = [],
          start = performance.now(),
          last = await new Promise(requestAnimationFrame);
        while (performance.now() - start < 6500) {
          let n = await new Promise(requestAnimationFrame);
          a.push(n - last);
          last = n;
        }
        a.sort((a, b) => a - b);
        return {
          fps: a.length / 6.5,
          p95: a[Math.floor(a.length * 0.95)],
          over25: a.filter((v) => v > 25).length,
          w: qa.renderer.domElement.width,
          ...qa.renderer.info.render,
        };
      }),
    );
    for (const l of [1, 5, 7]) {
      await p.evaluate((n) => {
        qa.start("free", n);
        qa.g.age = 3;
        qa.power("boost");
      }, l);
      await p.waitForTimeout(1450);
      console.log("scene", l, await p.evaluate(() => qa.g.d));
    }
  } finally {
    await b.close();
  }
})();
