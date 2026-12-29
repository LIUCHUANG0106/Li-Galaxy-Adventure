import * as T from "three";
const pi = Math.PI;
export function add(p, m, x = 0, y = 0, z = 0) {
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
export const group = (p, ...a) => add(p, new T.Group(), ...a);
const sphere = new T.SphereGeometry(1, 32, 22),
  cache = {};
export const paint = (color, metalness = 0.15, roughness = 0.33) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
export const lit = (color) => new T.MeshBasicMaterial({ color });
export function mesh(p, g, c, ...a) {
  return add(
    p,
    new T.Mesh(g, c.isMaterial ? c : (cache[c] ?? (cache[c] = paint(c)))),
    ...a,
  );
}
export function oval(p, c, x, y, z, w, h, d) {
  let m = mesh(p, sphere, c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
let cv = document.createElement("canvas");
cv.width = cv.height = 128;
let ctx = cv.getContext("2d"),
  gr = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
["#fff", "#ffffff70", "#ffffff22", "#ffffff08", "#ffffff00"].forEach((c, i) =>
  gr.addColorStop([0, 0.12, 0.33, 0.65, 1][i], c),
);
ctx.fillStyle = gr;
ctx.fillRect(0, 0, 128, 128);
export const glowTex = new T.CanvasTexture(cv);
export function glow(p, c, x, y, z, s) {
  let m = add(
    p,
    new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: c,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    ),
    x,
    y,
    z,
  );
  m.scale.setScalar(s);
  return m;
}
export function craft(scene) {
  let root = group(scene),
    body = group(root, 0, -0.21),
    white = paint(0xfafaff, 0.24),
    dark = paint(0x18243c, 0.5),
    amber = paint(0xff720b, 0.33),
    light = lit(0xfaffff),
    pilots = [],
    wings = [],
    flames = [],
    orn = [];
  oval(body, dark, 0, -0.18, 0, 1.74, 0.54, 1.45);
  oval(body, amber, 0, -0.085, 0.04, 1.82, 0.442, 1.48);
  oval(body, white, 0, 0.025, 0.035, 1.87, 0.46, 1.54);
  function arc(p, c, r, y, z, w, d, angle = pi * 2, start = 0) {
    let m = mesh(p, new T.TorusGeometry(1, r, 8, 64, angle), c, 0, y, z);
    m.rotation.order = "YXZ";
    m.rotation.x = pi / 2;
    m.rotation.y = start;
    m.scale.set(w, d, 1);
    return m;
  }
  arc(body, dark, 0.052, 0.35, -0.07, 1.46, 1.12);
  arc(body, amber, 0.018, 0.401, -0.07, 1.45, 1.12);
  arc(body, dark, 0.07, 0.05, 0.066, 1.82, 1.51, 1.98, -0.58);
  arc(body, light, 0.028, 0.067, 0.118, 1.88, 1.59, 1.88, -0.63);
  for (let i = -3; i <= 3; i++)
    glow(
      body,
      0x72deff,
      1.84 * Math.sin(i * 0.285),
      0.07,
      0.1 + 1.54 * Math.cos(i * 0.285),
      0.63,
    );
  // Short pile with a fixed UV weave so the texture moves with each toy.
  let fibers = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < fibers.length; i += 4) {
    let v = 140 + Math.random() * 115;
    fibers.set([v, v, v, 255], i);
  }
  let weave = new T.DataTexture(fibers, 256, 256);
  weave.wrapS = weave.wrapT = T.RepeatWrapping;
  weave.generateMipmaps = true;
  weave.minFilter = T.LinearMipmapLinearFilter;
  weave.magFilter = T.LinearFilter;
  weave.needsUpdate = true;
  function plush(color) {
    let m = paint(color, 0, 0.99);
    m.map = m.bumpMap = weave;
    m.bumpScale = 0.012;
    return m;
  }
  let fur = plush(0xffedc7),
    eyeMat = paint(0x45271c, 0, 0.39);
  // Closed radial profiles: curled felt brim, pinched crown and ribbon.
  function profile(rows, depth, bend) {
    let geo = new T.LatheGeometry(
      rows.map(([r, h]) => new T.Vector2(r, h)),
      64,
    );
    let a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i),
        z = a.getZ(i),
        y = a.getY(i);
      a.setXYZ(i, x, y + bend(x, y, z), z * depth);
    }
    geo.computeVertexNormals();
    return geo;
  }
  let brim = profile(
    [
      [0, -0.035],
      [0.43, -0.035],
      [0.61, -0.036],
      [0.676, -0.032],
      [0.707, -0.018],
      [0.714, 0],
      [0.708, 0.018],
      [0.69, 0.031],
      [0.65, 0.037],
      [0.53, 0.036],
      [0.36, 0.035],
      [0, 0.035],
    ],
    0.84,
    (x, y, z) =>
      0.214 * (x / 0.714) ** 4 - 0.065 * z + 0.039 * (z / 0.714) ** 6,
  );
  let crown = profile(
    [
      [0.397, -0.02],
      [0.394, 0.065],
      [0.356, 0.218],
      [0.345, 0.29],
      [0.332, 0.323],
      [0.31, 0.34],
      [0.265, 0.348],
      [0.22, 0.344],
      [0.15, 0.318],
      [0, 0.285],
    ],
    0.94,
    (x, y, z) =>
      -0.038 * z - 0.042 * Math.exp(-x * x * 55) * Math.max(0, y - 0.14) * 5,
  );
  let ribbon = profile(
    [
      [0.398, 0.045],
      [0.4, 0.052],
      [0.383, 0.12],
      [0.375, 0.123],
    ],
    0.94,
    (x, y, z) => -0.038 * z,
  );
  oval(body, dark, 0, 0.401, -0.065, 1.39, 0.106, 1.054);
  for (let side of [-1, 1]) {
    let x = side * 0.612,
      seat = group(body, x, 0.416, side * 0.04);
    oval(seat, dark, 0, 0.27, -0.28, 0.49, 0.46, 0.29);
    let p = group(seat),
      hat = group(p, 0, 0.84, 0),
      fabric = plush(side < 0 ? 0x885236 : 0xc52c29),
      eyes = [],
      arms = [];
    let scarf = arc(
      p,
      side < 0 ? 0x3bafff : 0xf53e73,
      0.075,
      0.254,
      0,
      0.48,
      0.443,
    );
    let ears = [-1, 1].map((j) =>
      oval(p, fur, j * 0.46, 0.71, 0.04, 0.145, 0.16, 0.13),
    );
    pilots.push({ p, hat, eyes, arms, fabric, side, scarf, ears });
    oval(p, fur, 0, 0.505, 0, 0.523, 0.513, 0.499);
    for (let j of [-1, 1]) {
      let eye = group(p, j * 0.19, 0.553, 0.46);
      eye.rotation.y = j * 0.34;
      eyes.push(eye);
      oval(eye, eyeMat, 0, 0, 0, 0.084, 0.121, 0.031);
      oval(eye, light, -0.016, 0.046, 0.028, 0.029, 0.034, 0.008);
      let arm = group(p, j * 0.43, 0.232, 0.21);
      arms.push(arm);
      oval(arm, fur, j * 0.013, -0.037, 0.15, 0.148, 0.158, 0.168);
      oval(p, dark, j * 0.433, 0.068, 0.433, 0.036, 0.093, 0.034);
      oval(p, amber, j * 0.433, 0.115, 0.475, 0.052, 0.046, 0.045);
    }
    const fitted = brim.clone(),
      rim = fitted.attributes.position;
    for (let k = 0; k < rim.count; k++) {
      const x = rim.getX(k);
      if (x * side < 0) rim.setX(k, x * (1 - 0.19 * (x / 0.714) ** 2));
    }
    fitted.computeVertexNormals();
    mesh(hat, fitted, fabric);
    mesh(hat, crown, fabric);
    mesh(hat, ribbon, paint(side < 0 ? 0x563329 : 0x791f1d, 0, 0.77));
    let wing = group(body, side * 1.22, -0.045, -0.27);
    wings.push(wing);
    let shape = new T.Shape();
    [
      [0, 0.7],
      [1.53, -0.18],
      [1.97, -0.94],
      [1.86, -1.09],
      [0.1, -0.72],
    ].forEach(([x, z], i) => shape[i ? "lineTo" : "moveTo"](x * side, z));
    let blade = new T.ExtrudeGeometry(shape, {
      depth: 0.11,
      bevelSize: 0.066,
      bevelThickness: 0.07,
      bevelSegments: 5,
    });
    for (let i = 0; i < 2; i++) {
      let m = mesh(wing, blade, i ? white : dark, 0, i ? 0.1 : -0.01, 0);
      m.rotation.x = pi / 2;
    }
    let fin = oval(wing, amber, side * 1.777, 0.1, -0.693, 0.117, 0.19, 0.58);
    fin.rotation.y = -side * 0.48;
    fin.rotation.x = 0.46;
    glow(wing, 0xff8531, side * 1.63, -0.01, -0.28, 0.64);
    let vent = glow(wing, 0x36beff, side * 1.85, 0.11, -0.78, 1.35);
    wing.userData.vent = vent;
    let engine = group(wing, 0.61 * side, 0.06, -0.12);
    oval(engine, dark, 0, 0, 0, 0.406, 0.425, 1.035);
    oval(engine, white, 0, 0.055, 0.075, 0.421, 0.396, 0.94);
    for (let i = 0; i < 3; i++)
      oval(
        engine,
        i == 1 ? amber : dark,
        0,
        0.016,
        0.74 + i * 0.072,
        0.348 - i * 0.035,
        0.323 - i * 0.03,
        0.17,
      );
    oval(engine, light, 0, 0.02, 1.004, 0.174, 0.061, 0.044);
    glow(engine, 0x73cbff, 0, 0.02, 1.07, 0.71);
    for (let i = 0; i < 4; i++)
      oval(
        engine,
        i == 1 ? amber : dark,
        0,
        0,
        -0.67 - 0.106 * i,
        0.39 - i * 0.017,
        0.39 - i * 0.017,
        0.16,
      );
    let jet = group(engine, 0, 0, -1.08);
    flames.push(jet);
    for (let i = 0; i < 3; i++) {
      let mat = lit([0x853cff, 0x228aff, 0xffffff][i]);
      mat.transparent = true;
      mat.opacity = [0.32, 0.69, 1][i];
      mat.depthWrite = false;
      oval(
        jet,
        mat,
        0,
        0,
        -0.5 + i * 0.16,
        0.312 - i * 0.06,
        0.312 - i * 0.06,
        0.95 - i * 0.23,
      ).renderOrder = i;
    }
    glow(jet, 0x488aff, 0, 0, -0.7, 2.64);
    glow(jet, 0x6956ff, 0, 0, -1.3, 2);
    orn.push(oval(wing, amber, side * 1.16, 0.18, -0.59, 0.12, 0.17, 0.35));
  }
  let glass = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 N,V;void main(){vec4 p=modelViewMatrix*vec4(position,1.);N=normalMatrix*normal;V=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 N,V;void main(){vec3 n=normalize(N);float f=pow(1.-abs(dot(n,normalize(V))),2.8);float s=smoothstep(.958,.966,dot(n,normalize(vec3(-.66,.64,.4))))*.32+pow(max(0.,dot(n,normalize(vec3(.64,.25,.64)))),90.)*.52;gl_FragColor=vec4(.46+f*.53+s,.79+s,1.,.047+.77*f+s);}`,
  });
  mesh(
    body,
    new T.SphereGeometry(1, 64, 32, 0, pi * 2, 0, pi / 2),
    glass,
    0,
    0.35,
    -0.07,
  ).scale.set(1.56, 1.72, 1.23);
  let simpleSphere = new T.SphereGeometry(1, 14, 10),
    parts = [];
  root.traverse((m) => {
    if (m.geometry === sphere) parts.push(m);
  });
  function lod(low) {
    for (let m of parts) m.geometry = low ? simpleSphere : sphere;
  }
  return { lod, root, body, white, pilots, wings, flames, orn };
}
