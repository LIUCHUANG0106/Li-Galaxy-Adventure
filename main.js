import * as T from "three";
import { sky } from "./sky";
import {
  craft,
  group,
  add,
  oval,
  mesh,
  lit,
  paint,
  glow,
  glowTex,
} from "./model";
const $ = (id) => document.getElementById(id),
  ui = $("ui"),
  audio = $("track"),
  pi = Math.PI,
  R = Math.random,
  clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp;
let save = {
  money: 0,
  open: 0,
  gear: [0, 0, 0, 0, 0, 0, 0, 0],
  owned: [],
  ach: [],
  music: true,
  sfx: true,
  q: 1,
  best: 0,
  far: 0,
};
try {
  Object.assign(save, JSON.parse(localStorage.liSpace || "{}"));
} catch {}
let warned = false;
function write() {
  try {
    localStorage.liSpace = JSON.stringify(save);
  } catch {
    if (!warned) {
      warned = true;
      toast("浏览器存储不可用，进度仅本次有效");
    }
  }
}
let renderer = new T.WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance",
  }),
  canvas = renderer.domElement;
document.body.prepend(canvas);
let scene = new T.Scene(),
  camera = new T.PerspectiveCamera(42, 1, 0.08, 280),
  drawSky = sky(renderer, scene);
camera.position.z = 10;
scene.add(new T.HemisphereLight(0xfffaff, 0x8296ff, 1.68));
add(scene, new T.DirectionalLight(0xffebce, 3.1), -5, 7, 4);
add(scene, new T.DirectionalLight(0x71bfff, 4.7), 4, 3, -5);
let ship = craft(scene),
  { root, body, pilots, wings, flames } = ship;
let mode = "home",
  level = 0,
  t = 0,
  turn = -0.52,
  pitch = 0.16,
  zoom = 1,
  action = 3,
  jet = 0,
  idle = 0,
  density = 1,
  preview = save.gear.slice(),
  page = 0,
  last = 0,
  frame = 0,
  elapsed = 0;
const colors = [0xf9fbff, 0x212840, 0x9150ff, 0x249fff, 0xff722a];
function equip(g) {
  pilots.forEach(({ scarf, ears }) => {
    scarf.visible = !!g[8];
    ears.forEach((e) => (e.visible = !!g[8]));
  });
  ship.white.color.setHex(colors[g[0]]);
  flames.forEach((m) =>
    m.children[1].material.color.setHex(g[1] ? 0xff7831 : 0x228aff),
  );
  pilots.forEach(({ fabric, side }) =>
    fabric.color.setHex(
      g[3] ? (side < 0 ? 0x2847ba : 0x9327cf) : side < 0 ? 0x885236 : 0xc52c29,
    ),
  );
  ship.orn.forEach((m) => (m.visible = !!g[4]));
  body.scale.z = g[6] ? 1.28 : 1;
}
equip(preview);
function points(p, count, fn, size, opacity = 1) {
  let g = new T.BufferGeometry(),
    a = [],
    c = [];
  for (let i = 0; i < count; i++) {
    let [x, y, z, col] = fn(i);
    a.push(x, y, z);
    c.push(...new T.Color(col).toArray());
  }
  g.setAttribute("position", new T.Float32BufferAttribute(a, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  let m = new T.PointsMaterial({
    size,
    vertexColors: true,
    transparent: true,
    opacity,
    blending: T.AdditiveBlending,
    map: glowTex,
    depthWrite: false,
  });
  return add(p, new T.Points(g, m));
}
let stars = points(
  scene,
  12500,
  () => [
    (R() - 0.5) * 165,
    (R() - 0.5) * 97,
    -52 - R() * 93,
    R() < 0.65 ? 0xb4d9ff : 0xffe6c5,
  ],
  1.49,
);
let lens = { value: 0 };
stars.material.onBeforeCompile = (shader) => {
  shader.uniforms.lens = lens;
  shader.vertexShader =
    "uniform float lens;\n" +
    shader.vertexShader.replace(
      "#include <project_vertex>",
      `
#include <project_vertex>
vec2 delta=gl_Position.xy/gl_Position.w-vec2(0.,.127);
float radius=length(delta);
gl_Position.xy+=lens*gl_Position.w*delta*.054/(.018+radius*radius);
`,
    );
};
let dust = points(
  scene,
  4200,
  () => {
    let x = R() * 32 - 16;
    return [
      x,
      -2.6 + 0.21 * x + (R() + R() + R() - 1.5) * (0.6 + Math.abs(x) * 0.15),
      -5 - R() * 11,
      R() < 0.45 ? 0xffae47 : 0xffebbd,
    ];
  },
  0.24,
);
let rocks = group(scene),
  stone = [];
for (let i = 0; i < 5; i++) {
  let g = new T.DodecahedronGeometry(1, 1),
    a = g.attributes.position;
  for (let j = 0; j < a.count; j++) {
    let x = a.getX(j),
      y = a.getY(j),
      z = a.getZ(j),
      s =
        0.95 +
        0.16 * Math.sin(6 * x + i) * Math.cos(8 * z) +
        0.1 * Math.sin(17 * y + 4 * x);
    a.setXYZ(j, x * s, y * s * 0.76, z * s * 0.83);
  }
  g.computeVertexNormals();
  stone.push(g);
}
for (let i = 0; i < 27; i++) {
  let s = i < 3 ? [0.83, 0.48, 0.32][i] : R() * 0.155,
    m = mesh(
      rocks,
      stone[i % 5],
      0x494158,
      (i % 2 ? 1 : -1) * (i < 3 ? [9.6, 8.7, 7.2][i] : 7 + R() * 9),
      i < 3 ? [-1.75, 2.46, 1.85][i] : R() * 8 - 4,
      -6 - R() * 5,
    );
  m.scale.setScalar(s);
  m.rotation.set(i, i * 8, i * 2);
}
function resize(force = false) {
  camera.aspect = innerWidth / innerHeight;
  camera.fov =
    (2 *
      Math.atan(
        Math.tan((21 * pi) / 180) *
          (mode == "play" || mode == "pause"
            ? Math.max(1, 1.42 / camera.aspect)
            : 1),
      ) *
      180) /
    pi;
  camera.updateProjectionMatrix();
  let s =
    Math.min(
      devicePixelRatio,
      [0.8, 1.25, 2][save.q],
      [980, 1536, 2100][save.q] / innerWidth,
    ) * density;
  renderer.setDrawingBufferSize(innerWidth, innerHeight, s);
  drawSky(level, s, force === true);
  rocks.scale.x = camera.aspect / 1.75;
  stars.geometry.setDrawRange(
    0,
    Math.floor([4300, 8500, 12500][save.q] * density),
  );
}
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  pause();
  toast("正在恢复图形显示");
});
canvas.addEventListener("webglcontextrestored", () =>
  setTimeout(() => resize(true), 50),
);
onresize = resize;
resize();
let paths = {
  play: "M7 4L20 12L7 20Z",
  infinite: "M12 12C8 5 2 6 2 12S8 19 12 12S22 5 22 12S16 19 12 12",
  planet: "M5 15A8 8 0 1 1 7 18 M5 11Q-5 22 12 15T19 7",
  gear: "M9 4L10 2H14L15 4L18 6L21 6L23 10L21 12L22 16L19 20L16 19L14 22H10L8 19L5 20L2 16L3 13L1 10L3 6L6 6Z M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12",
  garage: "M3 21V7L12 2L21 7V21H17V10H7V21ZM8 14H16M8 18H16",
  star: "M12 1Q13 10 22 12Q13 14 12 23Q10 14 2 12Q10 10 12 1Z",
  pause: "M8 5V19M16 5V19",
  logo: "M4 14Q3 5 12 5T20 14Q20 20 12 20T4 14 M9 11V14M15 11V14 M12 5V2",
};
let icon = (k) =>
  `<svg viewBox="0 0 24 24" fill="${k == "play" ? "currentColor" : "none"}" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.9"><path d="${paths[k]}"/></svg>`;
let btn = (id, label, k = "", css = "") =>
  `<button data-id="${id}" aria-label="${label || id}" class="${css}">${k ? icon(k) : ""}${label}</button>`;
let timeout;
function toast(s) {
  $("toast").innerText = s;
  clearTimeout(timeout);
  timeout = setTimeout(() => ($("toast").innerText = ""), 2500);
}
function home() {
  canvas.style.cursor = "grab";
  mode = "home";
  toast("");
  level = 0;
  resize();
  equip(save.gear);
  ui.innerHTML = `<header><div class="row brand">${icon("logo")}理想同学</div><div class=row>${btn("garage", "飞船车库", "garage")}${btn("设置", "", "gear", "round")}</div></header><div class=title><h1>星际漫游</h1><div class=en>LI GALAXY ADVENTURE</div></div><div class="menu row">${btn("end", "无尽挑战", "infinite")}${btn("start", "开始冒险", "play", "gold")}${btn("free", "自由漫游", "planet")}</div><footer><small>✦　${save.money} 星石</small><small>仅供驻车娱乐</small></footer>`;
}
home();
let stable = 0,
  slowFrames = 0;
function animate(now) {
  requestAnimationFrame(animate);
  let actual = Math.min(0.45, (now - last) / 1000),
    dt = Math.min(0.12, actual);
  last = now;
  t += dt;
  stars.rotation.z = 0.017 * Math.sin(t * 0.13);
  dust.position.x = Math.sin(t * 0.22);
  dust.rotation.z = 0.034 * Math.sin(t * 0.3);
  rocks.children.forEach((m) => (m.rotation.y += dt * 0.09));
  let fly = false,
    bank = 0,
    fast = jet > t,
    gear = mode == "garage" ? preview : save.gear;
  frame++;
  elapsed += actual;
  if (actual > 0.025) slowFrames++;
  if (elapsed > 2.5) {
    const fps = frame / elapsed,
      miss = slowFrames / frame;
    canvas.dataset.fps = fps.toFixed(1);
    if (fps < 54 || miss > 0.1) {
      stable = 0;
      if (density > 0.57) {
        density = Math.max(0.56, density - (fps < 36 ? 0.2 : 0.1));
        resize();
      }
    } else if (fps > 58 && miss < 0.025 && density < 1) {
      if (++stable >= 6) {
        density = Math.min(1, density + 0.04);
        resize();
        stable = 0;
      }
    } else stable = 0;
    frame = elapsed = slowFrames = 0;
  }
  fly = ["play", "pause", "win", "lost"].includes(mode);
  ship.lod((fly && game.age > 1.65) || density < 0.58);
  world.visible = fly;
  root.visible = mode != "stars";
  if (mode == "play") {
    bank = simulate(dt);
    fast = game.boost > 0 || game.age < 2.45;
  }
  if (!fly) shield.visible = bubbles.visible = false;
  special.forEach(
    (m, i) => (m.visible = (fly && i == level) || (mode == "stars" && i == 7)),
  );
  lens.value = fly && level == 4 ? 1 : 0;
  sat.rotation.y += dt * 0.073;
  disk.rotation.z += dt * 0.64;
  aurora.rotation.z = 0.24 * Math.sin(t);
  if (fly && (level === 1 || level === 5)) {
    const field = special[level].children[0],
      a = field.instanceMatrix.array;
    for (let i = 14; i < a.length; i += 16) {
      const z = field.userData.depth[i] + game.d;
      a[i] = z - 84 * Math.floor((z + 70) / 84);
    }
    field.instanceMatrix.needsUpdate = true;
    field.frustumCulled = false;
  }
  if (special[7].visible) {
    let interactive = mode == "stars",
      a = galaxy.geometry.attributes.position;
    let progress = interactive
      ? (1 + Math.sin(t * 0.45)) * 0.5
      : clamp((game.d - 1440) / 360, 0, 1);
    fragments.forEach((piece, i) => {
      piece.visible = !interactive && i < save.open;
      let theta = (i * 2 * pi) / 7 + t * 0.66,
        r = (1 - progress) * 10;
      piece.position.set(
        Math.cos(theta) * r,
        Math.sin(theta) * r,
        -32 + Math.sin(theta) * 4,
      );
      piece.rotation.set(t * 0.72, theta, t);
    });
    galaxy.rotation.set(
      interactive ? pitch + 0.52 : 0.61,
      interactive ? turn + t * 0.14 : t * 0.32,
      0.21,
    );
    galaxy.scale.setScalar(interactive ? zoom : 1);
    galaxy.position.z = interactive ? -35 : -42;
    if (progress !== lastMorph) {
      lastMorph = progress;
      for (let i = 0; i < original.length; i++)
        a.array[i] = mix(original[i], sphereTarget[i], progress);
      a.needsUpdate = true;
    }
  }
  if (fly && level == 4 && mode == "play") {
    let a = disk.geometry.attributes.position;
    for (let j = 0; j < a.count; j += 3) {
      let x = a.getX(j),
        y = a.getY(j),
        s = x * x + y * y < 46 ? 3.62 : 1 - dt * 0.26;
      a.setXY(j, x * s, y * s);
    }
    a.needsUpdate = true;
  }
  if (mode == "win" && Math.floor(t * 1.6) != Math.floor((t - dt) * 1.6))
    fire((R() > 0.5 ? 1 : -1) * (2 + R() * 1.9), R() * 3 - 1);
  if (mode != "pause") fx(dt);
  song(
    mode == "win"
      ? 5
      : !fly
        ? 0
        : fast
          ? 2
          : whale.visible
            ? 4
            : level == 4
              ? 3
              : 1,
  );

  if (!fly) {
    root.position.set(
      0,
      mode == "garage" ? 0.1 : -0.57 + 0.09 * Math.sin(t * 1.6),
      0,
    );
    root.rotation.set(
      pitch,
      turn + 0.07 * Math.sin(t * 0.66),
      -0.055 + 0.027 * Math.sin(t),
    );
    root.scale.setScalar(
      Math.min(1.02, camera.aspect * 1.0) *
        zoom *
        (1 - 0.91 * Math.exp(-t * 2.35)),
    );
  }
  pilots.forEach(({ p, eyes, hat, arms, side }) => {
    p.scale.setScalar(gear[8] ? 0.87 : 1);
    hat.scale.y = gear[8] ? 1.28 : 1;
    let sleep = t - idle > 32 && !fly;
    p.rotation.z = -bank * 0.55 + 0.035 * Math.sin(t * 2 + side);
    p.rotation.y = 0.23 + 0.14 * Math.sin(t * 1.2 + side);
    p.rotation.x = sleep ? 0.36 : 0.04 * Math.sin(t * 3);
    hat.rotation.z = 0.052 * side + (fast ? 0.04 * Math.sin(t * 50) : 0);
    eyes.forEach(
      (e) =>
        (e.scale.y =
          sleep ||
          Math.sin(t * 1.94 + side * 3 + 0.75 * Math.sin(t * 1.13)) > 0.994
            ? 0.08
            : action > t
              ? 1.16
              : 1),
    );
    let arm = arms[side > 0 ? 1 : 0];
    arm.rotation.x = action > t ? -1.95 : 0;
    arm.rotation.z = action > t ? side * (0.9 + Math.sin(t * 12) * 0.65) : 0;
  });
  wings.forEach((m, i) => {
    m.userData.vent.visible = bank * (i ? 1 : -1) < -0.27;
    m.rotation.y =
      (i ? 1 : -1) * (fast ? 0.72 : 0.14 + Math.max(0, 1.3 - t) * 0.65);
    m.rotation.z = (i ? 1 : -1) * (gear[2] ? 0.35 : 0.04);
    flames[i].scale.z = (fast ? 2.5 : 0.83) + 0.08 * Math.sin(t * 31);
  });
  // One smoothed motion for both ship and camera. No drifting after a stop.
  const follow = fly ? Math.min(1, game.age / 2.45) : 0;
  camera.position.x = fly ? game.x * followX * follow : 0;
  camera.position.y = fly ? game.y * followY * follow : 0;
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);
let audioCtx,
  section = -1,
  muted = false;
function beep(f = 510, len = 0.1, end = f * 1.45) {
  if (!save.sfx || muted || !audioCtx) return;
  let o = audioCtx.createOscillator(),
    g = audioCtx.createGain(),
    n = audioCtx.currentTime;
  o.frequency.value = f;
  o.frequency.exponentialRampToValueAtTime(end, n + len);
  g.gain.setValueAtTime(0.09, n);
  g.gain.exponentialRampToValueAtTime(0.0001, n + len);
  o.connect(g).connect(audioCtx.destination);
  o.start();
  o.stop(n + len);
}
function song(i) {
  if (!save.music || mode == "pause" || muted || !audioCtx) {
    audio.pause();
    return;
  }
  if (section != i || audio.currentTime >= 16 * i + 15.95 || audio.ended) {
    audio.currentTime = 16 * i;
    section = i;
  }
  audio.volume =
    0.31 *
    Math.min(
      1,
      Math.max(0.01, (16 * i + 16 - audio.currentTime) * 2),
      Math.max(0.01, (audio.currentTime - 16 * i) * 2),
    );
  if (audio.paused) audio.play().catch(() => {});
}
function unlock() {
  if (!window.AudioContext) return;
  audioCtx ??= new AudioContext();
  if (audioCtx.state == "suspended") audioCtx.resume();
  song(Math.max(section, 0));
  idle = t;
}
addEventListener("pointerdown", unlock, true);
const names = [
    "蔚蓝启航",
    "月球背面",
    "土星之环",
    "极光星云",
    "黑洞逃逸",
    "水晶秘境",
    "宇宙风暴",
    "银河之心",
  ],
  goals = [
    "收集星石",
    "低空飞行 · 秒",
    "穿越光环",
    "追踪光环",
    "加速逃逸 · 秒",
    "采集水晶",
    "躲过冲击波",
    "激活核心环",
  ],
  targets = [12, 20, 6, 8, 8, 15, 5, 12];
const achieves = [
  "初次启航",
  "首次穿越黑洞",
  "连续穿越20个光环",
  "发现星空巨鲸",
  "无伤通过关卡",
  "点亮全部星球",
];
const tabs = [
    "涂装",
    "尾焰",
    "机翼",
    "帽子",
    "装饰",
    "轨迹",
    "机身",
    "升级",
    "驾驶员",
  ],
  options = [
    ["珍珠白", "深空黑", "星云紫", "极光蓝", "日落橙"],
    ["离子蓝", "炽焰橙"],
    ["平翼", "扬翼"],
    ["西部牛仔", "蓝莓星夜"],
    ["简约", "琥珀鳍"],
    ["冰蓝", "星金"],
    ["标准", "长梭"],
    ["标准船体", "强化耐久 +40"],
    ["小棕与小红", "小雪与小莓"],
  ];
save.gear[8] ??= 0;
function award(i) {
  if (!save.ach.includes(i)) {
    save.ach.push(i);
    toast("成就 · " + achieves[i]);
    write();
  }
}
function box(title, content) {
  canvas.style.cursor = "default";
  ui.innerHTML =
    "<div class=center><div class=box><h2>" +
    title +
    "</h2>" +
    content +
    "</div></div>";
}
function settings() {
  mode = "settings";
  box(
    "航行设置",
    btn("music", "音乐 " + (save.music ? "开" : "关")) +
      btn("sfx", "音效 " + (save.sfx ? "开" : "关")) +
      btn("quality", "画质 · " + ["流畅", "均衡", "极致"][save.q]) +
      btn("screen", document.fullscreenElement ? "退出全屏" : "进入全屏") +
      btn("record", "成就与记录") +
      btn("help", "操作指南") +
      "<p>仅供驻车娱乐 · 进度保存在当前浏览器</p>" +
      btn("home", "完成", "", "gold"),
  );
}
function garage() {
  mode = "garage";
  canvas.style.cursor = "grab";
  equip(preview);
  let n = preview[page],
    id = page + "-" + n,
    cost = n ? (page + 1) * 5 + n * 5 : 0,
    paid = !n || save.owned.includes(id);
  ui.innerHTML = `<header>${btn("home", "返回")}<span class=pill>✦ ${save.money}</span>${btn("buy", paid ? (save.gear[page] == n ? "已装备" : "装备") : "解锁 ✦ " + cost, "", "gold")}</header><div class=dock><div>${options[page].map((v, i) => btn("pick" + i, v, "", i == n ? "gold" : "")).join("")}</div>${tabs.map((v, i) => btn("tab" + i, v, "", i == page ? "gold" : "")).join("")}</div>`;
}
function choose(free) {
  mode = free ? "map" : "chapters";
  box(
    free ? "自由漫游" : "冒险航线 · " + save.open + "/8",
    names
      .map((v, i) =>
        btn(
          "go" + i,
          (free || save.open >= i ? "0" + (i + 1) : "🔒") + " " + v,
          "",
          !free && Math.min(7, save.open) == i ? "gold" : "",
        ),
      )
      .join("") +
      "<p>" +
      (free ? "无碰撞损伤 · 不限时" : "取得核心碎片，解锁下一站") +
      "</p>" +
      btn("home", "返回") +
      (free ? btn("stars", "星空互动", "", "gold") : ""),
  );
}
let game = null,
  keys = {},
  touches = new Map(),
  tap = 0,
  origin;
function pause() {
  if (mode != "play") return;
  mode = "pause";
  keys = {};
  touches.clear();
  tap = null;
  origin = null;
  audio.pause();
  write();
  box(
    "航行暂停",
    `<p>${names[level]}　${Math.floor(game.d)} km　✦ ${game.coins}</p>` +
      btn("resume", "继续飞行", "", "gold") +
      btn("retry", "重新开始") +
      btn("home", "退出航行") +
      (game.kind == "free" ? btn("free", "切换星球") : ""),
  );
}
function power(k) {
  if (mode != "play") return;
  let g = game,
    cost = k == "boost" ? 25 : k == "shield" ? 35 : 12;
  if (g[k] > 0) return;
  if (g.energy < cost) {
    toast("能量恢复中");
    return;
  }
  g.energy -= cost;
  g[k] = k == "boost" ? 3 : k == "shield" ? 5 : 0.65;
  if (k == "dash") g.tx += g.x > 0 ? -1.8 : 1.8;
  beep(k == "shield" ? 340 : 95, 0.55, 940);
}
ui.onclick = (e) => {
  let id = e.target.closest("button")?.dataset.id;
  if (!id) return;
  beep();
  let i = +id.slice(-1);
  if (id == "home") {
    turn = -0.52;
    pitch = 0.16;
    zoom = 1;
    action = t + 2;
    write();
    home();
  }
  if (id == "garage") {
    preview = save.gear.slice();
    garage();
  }
  if (id.startsWith("tab")) {
    page = i;
    preview = save.gear.slice();
    garage();
  }
  if (id.startsWith("pick")) {
    preview[page] = i;
    garage();
  }
  if (id == "buy") {
    let n = preview[page],
      key = page + "-" + n,
      c = (page + 1) * 5 + n * 5;
    if (n && !save.owned.includes(key)) {
      if (save.money < c) return toast("还差 " + (c - save.money) + " 星石");
      save.money -= c;
      save.owned.push(key);
    }
    save.gear = preview.slice();
    write();
    garage();
    toast("已装备 · " + options[page][n]);
  }
  if (id == "设置") settings();
  if (["music", "sfx", "quality"].includes(id)) {
    if (id == "quality") {
      save.q = (save.q + 1) % 3;
      density = 1;
      resize();
    } else save[id] = !save[id];
    write();
    settings();
  }
  if (id == "screen") {
    try {
      (document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
      ).catch(() => toast("无法全屏，继续使用当前窗口"));
    } catch {
      toast("当前浏览器不支持全屏");
    }
  }
  if (id == "record")
    box(
      "航行记录",
      `<p>无尽最高分 ${save.best}　最远 ${save.far} km</p>` +
        achieves
          .map(
            (s, i) =>
              "<p>" + (save.ach.includes(i) ? "🌟" : "○") + " " + s + "</p>",
          )
          .join("") +
        btn("设置", "返回"),
    );
  if (id == "help")
    box(
      "操作指南",
      "<p>移动鼠标指向目标，触屏拖动，或用 WASD、方向键移动。双击闪避，空格加速，Shift 开盾，Esc 暂停。</p><p>收集金色星石，穿环连击，避开岩石。能量会自动恢复。跟随蓝色巨鲸寻找宝藏。</p>" +
        btn("设置", "返回"),
    );
  if (id == "start") choose(false);
  if (id == "free") choose(true);
  if (id == "end") start("end", Math.floor(R() * 8));
  if (id.startsWith("go")) {
    if (mode == "chapters" && i > save.open)
      return toast("先取得上一章的核心碎片");
    start(mode == "map" ? "free" : "story", i);
  }
  if (id == "stars") {
    mode = "stars";
    level = 7;
    resize();
    ui.innerHTML = "<header>" + btn("home", "‹ 返回") + "</header>";
    toast("拖动星系 · 双指缩放 · 轻触绽放");
  }
  if (id == "pause") pause();
  if (id == "resume") {
    mode = "play";
    hud();
  }
  if (id == "retry") start(game.kind, level);
  if (id == "next") start("story", level + 1);
  if (["boost", "shield"].includes(id)) power(id);
};
document.onfullscreenchange = () => {
  resize();
  if (mode == "settings") settings();
};
onkeydown = (e) => {
  if (
    mode === "play" &&
    ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
      e.code,
    )
  )
    e.preventDefault();
  if (e.repeat) return;
  unlock();
  keys[e.code] = 1;
  if (e.code == "Escape") {
    if (mode == "pause") {
      mode = "play";
      hud();
    } else pause();
  }
  if (e.code == "Space") power("boost");
  if (e.key == "Shift") power("shield");
};
onkeyup = (e) => (keys[e.code] = 0);
onblur = () => {
  muted = true;
  pause();
  audio.pause();
  audioCtx?.suspend();
};
onfocus = () => {
  muted = false;
  audioCtx?.resume().catch(() => {});
};
document.onvisibilitychange = () => (document.hidden ? onblur() : onfocus());
addEventListener("pagehide", (e) => {
  write();
  if (!e.persisted) {
    scene.traverse((m) => {
      m.geometry?.dispose();
      m.material?.dispose();
    });
    renderer.dispose();
    renderer.forceContextLoss();
  }
});
const followX = 0.23,
  followY = 0.19;
function aimMouse(e) {
  if (mode !== "play" || e.pointerType !== "mouse" || game.dash > 0)
    return false;
  // Invert perspective at z=3, including camera displacement. Use CSS coordinates.
  const perPixel =
    (2 * (camera.position.z - 3) * Math.tan((camera.fov * pi) / 360)) /
    innerHeight;
  game.tx = clamp(
    ((e.clientX - innerWidth / 2) * perPixel) / (1 - followX),
    -3.34,
    3.34,
  );
  game.ty = clamp(
    ((innerHeight / 2 - e.clientY) * perPixel) / (1 - followY),
    -1.96,
    1.87,
  );
  idle = t;
  return true;
}
const norm = (e) => [e.clientX, e.clientY];
canvas.onpointerdown = (e) => {
  if (e.button !== 0 || touches.size >= (mode === "play" ? 1 : 2)) return;
  if (mode === "home" || mode === "garage") canvas.style.cursor = "grabbing";
  aimMouse(e);
  canvas.setPointerCapture(e.pointerId);
  touches.set(e.pointerId, norm(e));
  origin = touches.size == 1 ? norm(e) : null;
};
let dist = () => {
  let [a, b] = touches.values();
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
};
canvas.onpointermove = (e) => {
  if (e.pointerType === "mouse" && mode === "play") {
    aimMouse(e);
    return;
  }
  let a = touches.get(e.pointerId);
  if (!a) return;
  let dx = e.clientX - a[0],
    dy = e.clientY - a[1],
    d = touches.size == 2 ? dist() : 0;
  touches.set(e.pointerId, norm(e));
  idle = t;
  if (mode == "play") {
    let scale = 7 / Math.min(innerHeight, innerWidth / 1.42);
    game.tx += dx * scale;
    game.ty -= dy * scale;
  } else if (d) zoom = clamp((zoom * dist()) / d, 0.55, 2.2);
  else {
    turn += dx * 0.009;
    pitch = clamp(pitch + dy * 0.006, -1.35, 1.35);
  }
};
canvas.onwheel = (e) => (zoom = clamp(zoom - e.deltaY * 0.001, 0.55, 2.2));
canvas.onpointercancel = (e) => {
  touches.delete(e.pointerId);
  origin = null;
};
canvas.onpointerup = (e) => {
  if (mode === "home" || mode === "garage") canvas.style.cursor = "grab";
  if (!touches.delete(e.pointerId)) return;
  if (!origin || Math.hypot(origin[0] - e.clientX, origin[1] - e.clientY) > 12)
    return;
  if (mode == "play") {
    const now = performance.now();
    if (
      tap &&
      now - tap.time < 340 &&
      Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 32
    ) {
      power("dash");
      tap = null;
    } else tap = { time: now, x: e.clientX, y: e.clientY };
    return;
  }
  let x = (e.clientX / innerWidth - 0.5) * camera.aspect,
    y = 0.5 - e.clientY / innerHeight;
  if (mode == "win") {
    let span = 2 * camera.position.z * Math.tan((camera.fov * pi) / 360);
    fire(camera.position.x + x * span, camera.position.y + y * span);
    return;
  }
  let ray = new T.Raycaster();
  ray.setFromCamera(new T.Vector2((2 * x) / camera.aspect, 2 * y), camera);
  if (
    ray.intersectObjects(
      pilots.map((a) => a.p),
      true,
    ).length
  ) {
    action = t + 2;
    beep(740);
  } else if (ray.intersectObjects(wings, true).length) {
    jet = t + 1.4;
    beep(90, 0.65, 710);
  } else if (
    mode == "home" &&
    Math.hypot(x + 0.43 * camera.aspect, y + 0.65) < 0.91
  )
    toast("地球 · 蓝色家园　水覆盖了约 71% 的表面");
  else {
    burst(x * 7.68, y * 7.68, 0, 0xffd479, 2);
    beep(860);
  }
};
// Reusable flight props
let world = group(scene),
  pool = {},
  active = [],
  powerNames = [
    "蓝色护盾",
    "金色磁场",
    "紫色跃迁",
    "绿色维修",
    "彩虹星核",
    "时间晶体",
  ],
  hues = [0x44baff, 0xffbe28, 0xb658ff, 0x4aff9d, 0xff5cbe, 0x35fbff];
let gemGeo = new T.OctahedronGeometry(0.225),
  circle = new T.TorusGeometry(1, 0.046, 6, 40);
function make(k) {
  let m = group(world);
  if (k == "rock") mesh(m, stone[Math.floor(R() * 5)], 0x68576a);
  else if (k == "ring") {
    mesh(m, circle, lit(0xffd167));
    mesh(m, circle, lit(0xfff4bb)).scale.setScalar(0.923);
    for (let i = 0; i < 8; i++)
      glow(
        m,
        0xffb414,
        Math.cos((i * pi) / 4),
        Math.sin((i * pi) / 4),
        0,
        0.88,
      );
  } else if (k == "box") {
    mesh(m, new T.BoxGeometry(0.72, 0.54, 0.51), 0xd37115);
    for (let a of [-1, 1])
      mesh(m, new T.BoxGeometry(0.09, 0.59, 0.56), lit(0xffdf86), a * 0.23);
    glow(m, 0xffbf56, 0, 0, 0, 2);
  } else if (k == "gem") {
    mesh(m, gemGeo, 0xffb327).scale.y = 1.48;
    mesh(m, new T.OctahedronGeometry(0.15), lit(0xffffb4), 0, 0, 0.08);
    glow(m, 0xffb415, 0, 0, 0, 1.42);
  } else {
    let c = hues[k];
    mesh(m, new T.IcosahedronGeometry(0.36, 1), paint(c))
      .material.emissive.setHex(c)
      .multiplyScalar(0.3);
    mesh(m, circle, lit(c)).scale.setScalar(0.48);
    glow(m, c, 0, 0, 0, 2);
    let cv = document.createElement("canvas");
    cv.width = cv.height = 96;
    let cx = cv.getContext("2d");
    cx.font = "bold 68px sans-serif";
    cx.textAlign = "center";
    cx.fillStyle = "white";
    cx.fillText("盾磁跃修倍慢"[k], 48, 72);
    add(
      m,
      new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv) })),
      0,
      0,
      0.39,
    ).scale.setScalar(0.7);
  }
  return m;
}
function spawn(k, x, y, z = -66, r = 1) {
  let m = (pool[k] ??= []).pop() || make(k);
  m.visible = true;
  m.position.set(x, y, z);
  m.scale.setScalar(r);
  m.userData = { k, x, y, r, phase: R() * 6 };
  active.push(m);
  return m;
}
function drop(i) {
  let m = active[i];
  m.visible = false;
  pool[m.userData.k].push(m);
  active.splice(i, 1);
}
let shieldLines = [];
for (let row = -3; row <= 3; row++)
  for (let col = 0; col < 12; col++) {
    let ang = ((col + 0.5 * (row & 1)) * pi) / 6;
    for (let n = 0; n < 6; n++)
      for (let end = 0; end < 2; end++) {
        let a = ((n + end) * pi) / 3 + pi / 6,
          b = ang + Math.cos(a) * 0.302,
          h = row * 0.453 + Math.sin(a) * 0.302;
        shieldLines.push(
          3.28 * Math.cos(b) * Math.cos(h),
          3.28 * Math.sin(h),
          3.28 * Math.sin(b) * Math.cos(h),
        );
      }
  }
let shieldGeo = new T.BufferGeometry();
shieldGeo.setAttribute(
  "position",
  new T.Float32BufferAttribute(shieldLines, 3),
);
let shield = add(
  root,
  new T.LineSegments(
    shieldGeo,
    new T.LineBasicMaterial({
      color: 0x52eaff,
      transparent: true,
      opacity: 0.66,
    }),
  ),
);
shield.visible = false;
let bubbles = oval(
  root,
  new T.MeshBasicMaterial({
    color: 0x229aff,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  }),
  0,
  0,
  0,
  3.25,
  3.25,
  3.25,
);
bubbles.visible = false;
let guide = mesh(
  world,
  new T.RingGeometry(0.16, 0.18, 28),
  new T.MeshBasicMaterial({
    color: 0xfff0ad,
    transparent: true,
    opacity: 0.85,
    depthTest: false,
  }),
);
guide.renderOrder = 8;
let puffs = Array.from({ length: 24 }, () => {
    let p = points(scene, 105, () => [0, 0, 0, 0xffffff], 0.18);
    p.visible = false;
    p.frustumCulled = false;
    return p;
  }),
  cursor = 0;
function burst(x, y, z, c, s = 1, firework = false) {
  let p = puffs[cursor++ % puffs.length];
  p.visible = true;
  p.position.set(x, y, z);
  p.material.color.setHex(c);
  p.userData = { s, age: 0, firework };
  let a = p.geometry.attributes.position;
  for (let j = 0; j < a.count; j++) {
    let u = R() * pi * 2,
      v = R() * 2 - 1,
      r = Math.sqrt(1 - v * v) * (0.46 + R() * 0.54);
    a.setXYZ(j, Math.cos(u) * r, Math.sin(u) * r, v);
  }
  a.needsUpdate = true;
}
let rockets = [];
function fire(x, y) {
  rockets.push({ x, y, a: 0 });
  beep(280, 0.46, 1200);
}
function fx(dt) {
  for (let p of puffs)
    if (p.visible) {
      let u = p.userData;
      u.age += dt * (u.firework ? 0.62 : 1.45);
      p.scale.setScalar(0.001 + u.s * (1 - (1 - u.age) ** 3));
      p.material.size = 0.15 / p.scale.x;
      p.material.opacity = Math.max(0, 1 - u.age);
      p.position.y -= u.age * dt;
      if (u.age >= 1) p.visible = false;
    }
  for (let i = rockets.length - 1; i >= 0; i--) {
    let f = rockets[i];
    f.a += dt;
    if (f.a < 0.65) {
      burst(f.x, mix(-4, f.y, f.a / 0.65), 0, 0xffd482, 0.13);
    } else if (!f.done) {
      burst(f.x, f.y, 0, hues[Math.floor(R() * 6)], 1.6, true);
      beep(178, 0.56, 36);
      f.done = true;
    } else if (f.a > 1.04) {
      burst(f.x + 0.5, f.y + 0.2, 0, 0xffdf82, 0.78, true);
      rockets.splice(i, 1);
    }
  }
}
let warpGeo = new T.BufferGeometry(),
  lines = [];
for (let j = 0; j < 650; j++) {
  let a = R() * pi * 2,
    r = 2 + R() * 20,
    z = -R() * 60;
  for (let l of [0, 1]) lines.push(Math.sin(a) * r, Math.cos(a) * r, z - l * 6);
}
warpGeo.setAttribute("position", new T.Float32BufferAttribute(lines, 3));
let warp = add(
  world,
  new T.LineSegments(
    warpGeo,
    new T.LineBasicMaterial({
      color: 0x93dfff,
      transparent: true,
      opacity: 0.44,
    }),
  ),
);
// Recycle each streak behind the camera instead of snapping the entire tunnel.
warp.frustumCulled = false;
function advanceWarp(dt) {
  let a = warpGeo.attributes.position;
  for (let j = 2; j < a.array.length; j += 6) {
    let z = a.array[j] + dt * 48;
    if (z > 17) z -= 77;
    a.array[j] = z;
    a.array[j + 3] = z - 6;
  }
  a.needsUpdate = true;
}
let portal = group(world, 0, 0, -36);
for (let i = 0; i < 12; i++) {
  let m = mesh(portal, circle, lit(i % 2 ? 0x684cff : 0xc0faff), 0, 0, -i * 2);
  m.scale.setScalar(4 + i * 0.18);
}
let trails = points(world, 600, () => [0, 0, 0, 0xffffff], 0.116);
trails.frustumCulled = false;
let special = Array.from({ length: 8 }, () => group(scene));
let dummy = new T.Object3D();
function instances(parent, g, c, count, fn) {
  let m = add(parent, new T.InstancedMesh(g, paint(c), count));
  for (let i = 0; i < count; i++) {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    fn(dummy, i);
    dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
  }
  if (parent === special[1] || parent === special[5])
    m.userData.depth = m.instanceMatrix.array.slice();
  return m;
}
instances(
  special[1],
  new T.TorusGeometry(1, 0.12, 6, 24),
  0xa69dac,
  70,
  (m, i) => {
    m.position.set((R() - 0.5) * 38, -2.95, -R() * 67);
    m.rotation.x = pi / 2;
    m.scale.setScalar(0.3 + R() * 1.35);
  },
);
let sat = special[2];
sat.position.set(9, 2.7, -60);
sat.rotation.z = 0.24;
sat.rotation.x = 0.19;
instances(sat, stone[1], 0xd2b594, 3200, (m, i) => {
  let a = R() * pi * 2,
    r = 25 + R() * 19 + (i % 2) * 12;
  m.position.set(r * Math.cos(a), R() - 0.5, r * Math.sin(a));
  m.scale.setScalar(0.11 + R() * 0.54);
});
let aurora = points(
  special[3],
  7600,
  (i) => {
    let z = R() * 80;
    return [
      (i % 2 ? 1 : -1) * (4 + Math.sin(z * 0.12) * 2 + R() * 4),
      Math.cos(z * 0.32) * 3 + R() * 3,
      -z,
      i % 2 ? 0x53ffdc : 0xc073ff,
    ];
  },
  0.49,
);
let hole = special[4];
hole.position.set(0, 3, -52);
oval(hole, lit(0x010009), 0, 0, 0, 7, 7, 7);
let disk = points(
  hole,
  22000,
  () => {
    let a = R() * pi * 2,
      r = 7 + R() ** 2 * 19;
    return [
      r * Math.sin(a),
      r * Math.cos(a),
      R() - 0.5,
      r < 10 ? 0xfff2b1 : 0xff6016,
    ];
  },
  0.84,
);
disk.rotation.x = 1.36;
mesh(hole, circle, lit(0xffcc77)).scale.setScalar(7.1);
glow(hole, 0xff6129, 0, 0, -1, 46);
let crystals = instances(
  special[5],
  new T.OctahedronGeometry(1),
  0x58c7ff,
  145,
  (m, i) => {
    m.position.set(
      (i % 2 ? 1 : -1) * (4.65 + R() * 5),
      -5 + R() * 5,
      -R() * 76,
    );
    m.rotation.z = R() * 0.42 - 0.21;
    m.scale.set(0.6 + R(), 2 + R() * 6, 1.2);
  },
);
crystals.material.emissive.setHex(0x19386a);
let flash = group(special[6]);
for (let i = 0; i < 7; i++) {
  let g = new T.BufferGeometry().setFromPoints(
    Array.from(
      { length: 23 },
      (_, j) => new T.Vector3(3 * (i - 3) + R(), 8 - j * 0.68, -8 - i),
    ),
  );
  add(flash, new T.Line(g, new T.LineBasicMaterial({ color: 0xfbeaff })));
}
let wave = mesh(special[6], circle, lit(0xff5398));
wave.scale.set(6, 0.34, 1);
let galaxy = points(
  special[7],
  24000,
  (i) => {
    let r = R() ** 0.65 * 16,
      a = (i % 4) * pi * 0.5 + r * 0.44 + R() * 0.65;
    return [
      Math.cos(a) * r,
      (R() - 0.5) * (2 + r * 0.15),
      Math.sin(a) * r,
      i % 3 ? 0xffc967 : 0x6ebcff,
    ];
  },
  0.55,
);
galaxy.position.z = -42;
let fragments = Array.from({ length: 7 }, (_, i) => {
  let piece = group(special[7]);
  mesh(
    piece,
    new T.OctahedronGeometry(0.64),
    lit(i % 2 ? 0xffe2a4 : 0xa3ebff),
  ).scale.y = 1.65;
  glow(piece, 0xffaf30, 0, 0, 0, 5);
  return piece;
});
let original = galaxy.geometry.attributes.position.array.slice();
let lastMorph = -1,
  sphereTarget = new Float32Array(original.length);
for (let i = 0; i < original.length / 3; i++) {
  let u = i * 1.778,
    v = (i % 229) / 114 - 1,
    r = Math.sqrt(1 - v * v) * 6;
  sphereTarget.set([Math.cos(u) * r, 6 * v, Math.sin(u) * r], 3 * i);
}
let whale = points(
  world,
  9500,
  (i) => {
    let a = R() * pi * 2,
      u = R(),
      x = 12 * u - 6,
      r = Math.sqrt(1 - (u * 2 - 1) ** 2) * (1 - u) * 3;
    let y = r * Math.cos(a) + u * u,
      z = r * Math.sin(a);
    if (i % 5 == 0) {
      z = (R() - 0.5) * 5;
      x = 5 + Math.abs(z) * 0.53 + R() * (2 - 0.75 * Math.abs(z));
      y = 0.8 + Math.abs(z) * 0.23;
    }
    if (i % 9 == 0) {
      z = (i % 2 ? 1 : -1) * (1 + u * 3);
      x = -2 + u * 3 + R() * (1 - u);
      y = -0.7 - u;
    }
    return [x, y, z, i % 3 ? 0x46beff : 0xcffaff];
  },
  0.36,
);
let spout = points(
  world,
  1400,
  () => {
    let a = R();
    return [
      5 + a * 13,
      (R() - 0.5) * a * 4 + 1,
      (R() - 0.5) * a * 4,
      R() < 0.33 ? 0x5eabff : 0x90ffff,
    ];
  },
  0.31,
);
let whaleBase = whale.geometry.attributes.position.array.slice();
world.visible = false;
special.forEach((m) => (m.visible = false));
function hud() {
  canvas.style.cursor = "crosshair";
  ui.innerHTML = `<header><div id=status class=pill></div><div id=mission class=pill></div>${btn("pause", "", "pause", "round")}</header><footer>${btn("shield", "护盾", "", "action")}<span id=effects class=pill></span>${btn("boost", "加速", "", "action gold")}</footer>`;
  readout();
}
function readout() {
  let g = game;
  const status =
    "♥ " + g.hp + "　⚡ " + Math.floor(g.energy) + "　✦ " + g.coins;
  const mission =
    (g.kind == "story"
      ? goals[level] +
        " " +
        Math.min(targets[level], Math.floor(g.goal)) +
        "/" +
        targets[level]
      : g.kind == "free"
        ? names[level]
        : "得分 " + g.score) +
    " · " +
    Math.floor(g.d) +
    (g.kind == "story" ? "/1800" : "") +
    " km";
  const effects =
    (g.shield > 0 ? "盾 " + Math.ceil(g.shield) + "s " : "") +
    (g.magnet > 0 ? "磁场 " : "") +
    (g.slow > 0 ? "慢速 " : "") +
    (g.multi > 0 ? "星核 " : "") +
    "×" +
    (1 + Math.min(9, g.combo)) * (g.multi > 0 ? 3 : 1);
  if ($("status").textContent !== status) $("status").textContent = status;
  if ($("mission").textContent !== mission) $("mission").textContent = mission;
  if ($("effects").textContent !== effects) $("effects").textContent = effects;
}
function start(kind, l) {
  rockets.length = 0;
  puffs.forEach((m) => (m.visible = false));
  level = l;
  mode = "play";
  zoom = 1;
  keys = {};
  touches.clear();
  tap = null;
  origin = null;
  while (active.length) drop(0);
  let hp = 100 + save.gear[7] * 40;
  game = {
    kind,
    hp,
    max: hp,
    x: 0,
    y: -0.95,
    tx: 0,
    ty: -0.95,
    energy: 100,
    shield: 0,
    dash: 0,
    boost: 0,
    multi: 0,
    magnet: 0,
    slow: 0,
    hit: 0,
    d: 0,
    goal: 0,
    combo: 0,
    coins: 0,
    score: 0,
    age: 0,
    next: 0,
    index: 0,
    clean: true,
    storm: 0,
    follow: 0,
    secret: false,
    route: R() * 6,
    from: turn,
  };
  resize();
  hud();
  award(0);
  beep(70, 1.8, 1240);
  toast(
    names[l] +
      " · " +
      (kind == "story"
        ? goals[l] + " " + targets[l]
        : kind == "free"
          ? "自在探索"
          : "无尽挑战"),
  );
}
function finish() {
  let g = game,
    won = g.kind == "story" && g.hp > 0 && g.goal >= targets[level];
  mode = won ? "win" : "lost";
  if (won) {
    save.open = Math.max(save.open, level + 1);
    save.money += 30;
    if (g.clean) award(4);
    if (level == 4) award(1);
    if (save.open == 8) award(5);
    action = t + 10;
    fire(-2, 1);
    fire(2, 1);
  }
  write();
  box(
    won
      ? level == 7
        ? "银河核心已点亮"
        : "获得核心碎片"
      : g.hp <= 0
        ? "船体受损 · 返航"
        : "任务尚未完成",
    `<p>${names[level]} · ${Math.floor(g.d)} km<br>得分 ${g.score}　星石 +${g.coins + (won ? 30 : 0)}<br>${g.kind == "story" ? goals[level] + " " + Math.floor(g.goal) + " / " + targets[level] : ""}</p>` +
      (won && level < 7
        ? btn("next", "下一章", "", "gold")
        : btn("retry", "再次启航", "", "gold")) +
      btn("home", "返回首页") +
      (won ? "<p>轻触周围星空燃放烟花</p>" : ""),
  );
  if (won) ui.querySelector(".box").style.pointerEvents = "none";
}
function damage() {
  let g = game;
  if (g.shield > 0 || g.dash > 0 || g.hit > 0 || g.kind == "free") return;
  g.hp = Math.max(0, g.hp - 20);
  g.hit = 1.4;
  g.combo = 0;
  g.clean = false;
  action = t + 0.6;
  beep(170, 0.37, 32);
  burst(g.x, g.y, 3, 0xff7433, 1.36);
  burst(g.x, g.y, 3, 0x9ea1b8, 0.75);
  if (g.hp <= 0) finish();
}
function collect(k, p) {
  let g = game;
  if (k == "rock") return damage();
  let points = k == "ring" ? 50 : k == "box" ? 200 : 10;
  if (k == "ring") {
    g.combo++;
    if (g.combo == 20) award(2);
    if ([2, 3, 7].includes(level)) g.goal++;
    g.energy = Math.min(100, g.energy + 15);
  }
  if (k == "gem" && (level == 0 || level == 5)) g.goal++;
  g.score += points * (1 + Math.min(9, g.combo)) * (g.multi > 0 ? 3 : 1);
  let coins = k == "box" ? 30 : k == "ring" ? 3 : k == "gem" ? 1 : 0;
  save.money += coins;
  g.coins += coins;
  g.energy = Math.min(100, g.energy + 4);
  if (k == "box") {
    action = t + 2;
    toast("星际宝箱 · +30 星石");
  }
  if (typeof k == "number") {
    toast(powerNames[k]);
    if (k == 3) g.hp = Math.min(g.max, g.hp + 40);
    else
      g[["shield", "magnet", "boost", "", "multi", "slow"][k]] = k == 2 ? 4 : 8;
  }
  burst(p.x, p.y, 3, hues[k] || 0xffc131, k == "ring" ? 1.4 : 0.72);
  beep(
    k == "gem"
      ? 700 + (g.coins % 5) * 90
      : k == "ring"
        ? 530
        : 275 + Number(k || 0) * 20 || 440,
    0.29,
    1420,
  );
  write();
}
function route() {
  let g = game,
    i = g.index++,
    a = i * 0.39 + g.route;
  let x = i < 5 ? 0 : Math.sin(a) * 2.18,
    y = i < 5 ? -0.95 : Math.cos(a * 0.72) * 1.19;
  if (level == 1) y = -1.34 + 0.37 * Math.cos(a);
  if (level == 5) x *= 0.73;
  if (level == 7 && g.d > 1550) {
    x = 0;
    y = 0;
  }
  let z = g.next - g.d - 66,
    ring = i % 3 == 2 || (level == 7 && i % 2 == 1);
  let k =
    i % 19 == 12
      ? "box"
      : i % 7 == 6
        ? Math.floor(i / 7) % 6
        : ring
          ? "ring"
          : "gem";
  spawn(k, x, y, z);
  if (i > 4 && i % 4 != 0) {
    let count =
      g.kind == "end"
        ? Math.min(4, 1 + Math.floor(g.d / 680))
        : level == 2 || level == 5
          ? 2
          : 1;
    for (let j = 0; j < count; j++) {
      let xx = R() * 6 - 3,
        yy = R() * 3.8 - 1.9;
      if (Math.hypot(xx - x, yy - y) < 1.5) xx = x > 0 ? -2.5 : 2.5;
      spawn("rock", xx, yy, z - 2, 0.35 + R() * 0.49);
    }
  }
  g.next += g.kind == "end" ? Math.max(6, 12 - g.d * 0.001) : 12;
}
function simulate(dt) {
  let g = game;
  g.age += dt;
  if (g.age < 2.45) {
    let a = g.age / 2.45,
      b = a * a * (3 - 2 * a);
    root.rotation.set(0.16, mix(g.from, -pi, b), 0);
    root.position.set(0, mix(-0.57, -0.95, b), 3 * b);
    root.scale.setScalar(mix(Math.min(1, camera.aspect), 0.21, b));
    warp.visible = portal.visible = a > 0.33;
    advanceWarp(dt);
    portal.position.z = -40 + 40 * b;
    spout.visible =
      whale.visible =
      guide.visible =
      trails.visible =
      shield.visible =
      bubbles.visible =
        false;
    return 0;
  }
  let step =
    dt *
    12 *
    (g.boost > 0 ? 2.05 : 1) *
    (g.slow > 0 ? 0.54 : 1) *
    (g.kind == "end" ? 1 + Math.min(1.5, g.d / 1800) : 1);
  for (let k of ["shield", "boost", "multi", "dash", "magnet", "slow", "hit"])
    g[k] = Math.max(0, g[k] - dt);
  g.energy = Math.min(100, g.energy + dt * 4.6);
  if (level == 4) {
    if (g.boost > 0) g.goal += dt;
    else {
      g.tx -= g.x * dt * 0.29;
      g.ty += (0.5 - g.y) * dt * 0.32;
    }
  }
  if (level == 1 && g.y < -0.85) g.goal += dt;
  g.tx +=
    dt *
    4.7 *
    ((keys.ArrowRight || keys.KeyD || 0) - (keys.ArrowLeft || keys.KeyA || 0));
  g.ty +=
    dt *
    4.7 *
    ((keys.ArrowUp || keys.KeyW || 0) - (keys.ArrowDown || keys.KeyS || 0));
  g.tx = clamp(g.tx, -3.34, 3.34);
  g.ty = clamp(g.ty, -1.96, 1.87);
  const tilt = clamp((g.tx - g.x) * 0.8, -0.55, 0.55);
  let bank = (g.bank = mix(g.bank || 0, tilt, 1 - Math.exp(-dt * 14)));
  g.x = mix(g.x, g.tx, 1 - Math.exp(-dt * (g.dash ? 28 : 22)));
  g.y = mix(g.y, g.ty, 1 - Math.exp(-dt * 22));
  g.d += step;
  if (g.kind == "end") {
    save.best = Math.max(save.best, g.score);
    save.far = Math.max(save.far, Math.floor(g.d));
  }
  while (g.d >= g.next) route();
  for (let i = active.length - 1; i >= 0; i--) {
    let m = active[i],
      p = m.position,
      { k, x, y, r, phase } = m.userData;
    let prev = p.z;
    p.z += step;
    if (k == "rock") {
      m.rotation.x += dt * 0.5;
      m.rotation.y += dt * 0.39;
      if (level == 1 || level == 2) p.x = x + 0.86 * Math.sin(t + phase);
    }
    if (k == "gem" || k == "box") m.rotation.y += dt * 2;
    if (k == "ring" && level == 3) p.y = y + 0.65 * Math.sin(t * 1.7 + phase);
    if (k === 4) m.children[0].material.color.setHSL(t % 1, 0.9, 0.6);
    if (k == "gem" && g.magnet && p.z > -14) {
      let a = clamp((p.z + 14) / 17, 0, 1);
      p.x = mix(x, g.x, a) + Math.sin(a * pi) * 0.95;
      p.y = mix(y, g.y, a);
    }
    if (prev <= 3 && p.z >= 3) {
      if (
        Math.hypot(p.x - g.x, p.y - g.y) <
        (k == "ring" ? 1.09 : k == "rock" ? r * 0.79 + 0.32 : 0.82)
      ) {
        collect(k, p);
        drop(i);
        if (mode != "play") break;
        continue;
      }
      if (k == "ring") g.combo = 0;
    }
    if (p.z > 10) drop(i);
  }
  let nearest = null;
  for (let m of active)
    if (
      m.userData.k != "rock" &&
      m.position.z < 3 &&
      m.position.z > -25 &&
      (!nearest || nearest.position.z < m.position.z)
    )
      nearest = m;
  guide.visible = !!nearest;
  if (nearest) {
    // Project the target with the same camera response as the ship.
    guide.position.set(
      mix(nearest.position.x, g.x, followX),
      mix(nearest.position.y, g.y, followY),
      3,
    );
    guide.material.color.setHex(
      Math.hypot(g.x - nearest.position.x, g.y - nearest.position.y) < 0.8
        ? 0x62ffe3
        : 0xffde82,
    );
  }
  if (level == 6) {
    let phase = g.d % 180,
      cy = Math.sin(Math.floor(g.d / 180) * 12) * 0.88;
    wave.visible = phase > 118;
    wave.position.set(0, cy, 3 + (phase - 160) * 0.44);
    flash.visible = phase > 150 && phase < 164 && Math.sin(t * 38) > 0;
    if (phase >= 118 && phase - step < 118)
      toast("⚠ 冲击波将至 · " + (cy > 0 ? "向下避让" : "向上避让"));
    if (phase >= 160 && phase - step < 160) {
      if (Math.abs(g.y - cy) < 0.64 && !g.shield && !g.dash) damage();
      else g.goal++;
    }
  }
  let progress = ((g.d % 840) - 300) / 310;
  spout.visible = whale.visible = progress >= 0 && progress <= 1;
  if (whale.visible) {
    whale.position.set(11 - progress * 22, 4 + Math.sin(t), -15);
    spout.position.copy(whale.position);
    spout.rotation.x = t * 0.35;
    let a = whale.geometry.attributes.position;
    for (let i = 0; i < a.count; i++)
      a.setY(
        i,
        whaleBase[i * 3 + 1] +
          Math.sin(t * 3 - a.getX(i) * 0.6) * Math.max(0, a.getX(i)) * 0.19,
      );
    a.needsUpdate = true;
    award(3);
    if (g.y > 0.55 && Math.abs(g.x - whale.position.x * 0.28) < 1.65)
      g.follow += dt;
    if (!g.seen) {
      g.seen = true;
      toast("星空巨鲸 · 飞到上方跟随它");
    }
    if (g.follow > 2 && !g.secret) {
      g.secret = true;
      toast("发现鲸落秘境 · 宝箱航道");
      for (let i = 0; i < 6; i++) spawn("box", g.x, g.y, -10 - i * 7);
    }
  }
  root.scale.setScalar(0.21);
  root.position.set(g.x, g.y + (g.hit > 0.95 ? 0.08 * Math.sin(t * 72) : 0), 3);
  root.rotation.set(
    0.19 + clamp((g.ty - g.y) * 0.1, -0.15, 0.15),
    -pi + bank * 0.34,
    bank + (g.dash ? (2 * pi * g.dash) / 0.65 : 0),
  );
  shield.visible = bubbles.visible = g.shield > 0;
  warp.visible = portal.visible = g.boost > 0;
  if (warp.visible) advanceWarp(dt);
  portal.position.z = -46 + g.boost * 6;
  trails.visible = true;
  let a = trails.geometry.attributes.position;
  for (let i = 0; i < a.count; i++) {
    let j = (i * 0.618 + t * 1.6) % 1;
    a.setXYZ(
      i,
      g.x + (i % 2 ? 1 : -1) * (0.39 + j * 0.12) + j * Math.sin(i) * 0.15,
      g.y - 0.08 + j * Math.cos(i) * 0.15,
      3.26 + j * (g.boost ? 4 : 1.89),
    );
  }
  a.needsUpdate = true;
  trails.material.color.setHex(save.gear[5] ? 0xffae31 : 0x668fff);
  if (g.kind == "story" && level == 0) {
    if (g.d > 4 && !g.tip1) {
      toast("移动鼠标或触屏拖动，对准小圆圈收集星石");
      g.tip1 = true;
    }
    if (g.d > 73 && !g.tip2) {
      toast("穿过光环获得连击 · 开盾抵挡陨石");
      g.tip2 = true;
    }
    if (g.d > 210 && !g.tip3) {
      toast("双击闪避 · 加速消耗 25 能量");
      g.tip3 = true;
    }
  }
  if (g.kind == "story" && level == 7 && g.d >= 1740 && !g.finale) {
    g.finale = true;
    toast("核心碎片正在汇聚");
    for (let i = 0; i < 8; i++) fire((R() - 0.5) * 7, R() * 3 - 1);
  }
  if (g.kind == "story" && g.d >= 1800 && mode == "play") finish();
  if (mode == "play" && frame % 3 == 0) readout();
  return bank;
}
