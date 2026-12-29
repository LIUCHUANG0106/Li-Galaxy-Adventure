const fs = require("fs");
fs.mkdirSync("dist", { recursive: true });
const js = require("esbuild").buildSync({
  entryPoints: ["main.js"],
  bundle: true,
  minify: true,
  write: false,
  target: "es2019",
}).outputFiles[0].text;
fs.writeFileSync(
  "dist/index.html",
  fs
    .readFileSync("shell.html", "utf8")
    .replace("SOURCE", () => js)
    .replace("TRACK", () =>
      fs.existsSync("suite.mp3")
        ? "data:audio/mpeg;base64," +
          fs.readFileSync("suite.mp3").toString("base64")
        : "",
    ),
);
fs.copyFileSync("node_modules/three/LICENSE", "dist/three-license.txt");
