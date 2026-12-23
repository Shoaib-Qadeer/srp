import * as T from "three";
import world from "@/data/world.json";
import type { SpiceId, Zone } from "@/lib/catalog";
import { makeTerritory, placePins, seeded, type Point, type Territory } from "@/lib/territory";
import type { Mood } from "@/lib/types";
import { LIGHT, type Light } from "./moods";
import * as P from "./parts";

export interface EnginePin { id: string; zone?: Zone; lat?: number; lon?: number }
export interface EngineState {
  mode: "island" | "globe" | "camp";
  seed: string;
  mood: Mood;
  pins: EnginePin[];
  focus: string | null;
  trail: boolean;
  crew: number;
  grown: SpiceId[];
  arcs: [string, string][];
}
export interface Insets { right: number; bottom: number }

const R = 4;
const toScene = (p: Point, y = 0) => new T.Vector3((p.x - 600) / 100, y, (p.y - 460) / 100);
const onGlobe = (lon: number, lat: number, r = R) => {
  const [a, b] = [(lon * Math.PI) / 180, (lat * Math.PI) / 180];
  return new T.Vector3(Math.cos(b) * Math.sin(a) * r, Math.sin(b) * r, Math.cos(b) * Math.cos(a) * r);
};
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

export class Engine {
  private renderer: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.PerspectiveCamera(42, 1, 0.1, 160);
  private sun = new T.DirectionalLight();
  private hemi = new T.HemisphereLight();
  private fire = new T.PointLight("#ff9a3d", 0, 3.4, 1.6);
  private island = new T.Group();
  private planet = new T.Group();
  private planetReady = false;
  private land: Territory | null = null;
  private landSeed = "";
  private places = new Map<string, T.Vector3>();
  private state: EngineState | null = null;
  private time = { value: 0 };
  private glow = { value: 0 };
  private sky: T.ShaderMaterial;
  private stars: T.Points;
  private aurora: T.Mesh[] = [];
  private auroraGroup = new T.Group();
  private water: T.ShaderMaterial;
  private cloudMat = new T.MeshLambertMaterial({ transparent: true, flatShading: true, vertexColors: true });
  private clouds: { o: T.Object3D; v: number }[] = [];
  private movers: ((t: number, dt: number) => void)[] = [];
  private crewGroup = new T.Group();
  private landmarks = new T.Group();
  private trailGroup = new T.Group();
  private arcGroup = new T.Group();
  private walker: T.Mesh | null = null;
  private walkPath: T.CatmullRomCurve3 | null = null;
  private now: Light;
  private want: Light;
  private cam = { az: 0.5, pol: 1, dist: 12, tx: 0, ty: 0, tz: 0 };
  private goal = { az: 0.5, pol: 1, dist: 12, tx: 0, ty: 0, tz: 0 };
  private zoomBy = 1;
  private idle = 0;
  private frame = 0;
  private last = 0;
  private slow = 0;
  private ratio: number;
  private insets: Insets = { right: 0, bottom: 0 };
  private disposed = false;
  still: boolean;
  /** Called after each drawing with screen positions, so labels can follow. */
  onPins?: (at: Map<string, { x: number; y: number; seen: boolean }>) => void;
  onSlow?: () => void;

  constructor(private canvas: HTMLCanvasElement, still: boolean) {
    this.still = still;
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.ratio = Math.min(devicePixelRatio || 1, 1.75);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.now = { ...LIGHT.day };
    this.want = LIGHT.day;

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 0.5, far: 40 });
    this.sun.shadow.bias = -0.0015;
    this.sun.shadow.normalBias = 0.02;
    this.scene.add(this.sun, this.sun.target, this.hemi, this.island, this.planet);

    this.sky = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, uniforms: { top: { value: new T.Color() }, low: { value: new T.Color() } },
      vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: "varying vec3 p; uniform vec3 top; uniform vec3 low; void main(){ gl_FragColor = vec4(mix(low, top, smoothstep(-.12,.62,p.y)),1.);\n#include <colorspace_fragment>\n}",
    });
    this.scene.add(new T.Mesh(new T.SphereGeometry(80, 24, 16), this.sky));

    const rnd = seeded("stars");
    const at = new Float32Array(700 * 3);
    for (let i = 0; i < 700; i++) {
      const v = new T.Vector3(rnd() * 2 - 1, rnd() * 1.6 - 0.6, rnd() * 2 - 1).normalize().multiplyScalar(74);
      at.set([v.x, v.y, v.z], i * 3);
    }
    const starShape = new T.BufferGeometry();
    starShape.setAttribute("position", new T.BufferAttribute(at, 3));
    this.stars = new T.Points(starShape, new T.PointsMaterial({ color: "#ffffff", size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }));
    this.scene.add(this.stars);

    for (let i = 0; i < 3; i++) {
      const shape = new T.PlaneGeometry(84, 13, 60, 1);
      const m = new T.ShaderMaterial({
        transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
        uniforms: { t: this.time, a: { value: 0 }, k: { value: i * 2.1 }, c: { value: new T.Color(["#3dffb0", "#5ab8ff", "#b77bff"][i]) } },
        vertexShader: "uniform float t; uniform float k; varying vec2 u; void main(){ u=uv; vec3 p=position; p.z += sin(p.x*.13+t*.28+k)*4.2 + sin(p.x*.31-t*.2+k)*1.5; p.y += sin(p.x*.09+t*.17+k)*1.7; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }",
        fragmentShader: "uniform float a; uniform float t; uniform vec3 c; varying vec2 u; void main(){ float s=.62+.38*sin(u.x*62.+sin(u.x*17.+t*.5)*3.); float f=pow(1.-u.y,1.6)*smoothstep(0.,.14,u.y)*smoothstep(0.,.15,u.x)*smoothstep(1.,.85,u.x); gl_FragColor=vec4(c,f*s*a*.62); }",
      });
      const mesh = new T.Mesh(shape, m);
      mesh.position.set((i - 1) * 9, 6.5 + i * 2.2, -44 - i * 5);
      this.aurora.push(mesh);
      this.auroraGroup.add(mesh);
    }

    this.water = new T.ShaderMaterial({
      uniforms: { t: this.time, shallow: { value: new T.Color() }, deep: { value: new T.Color() }, foam: { value: new T.Color() }, low: { value: new T.Color() }, sun: { value: new T.Vector3(1, 1, 1) } },
      vertexShader: "attribute float shore; uniform float t; varying float s; varying vec3 w; void main(){ s=shore; vec3 p=position; p.y += (sin(p.x*1.5+t*1.1)+cos(p.z*1.8+t*.9)+sin((p.x+p.z)*.8+t*.6))*.018; w=p; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }",
      fragmentShader: "uniform float t; uniform vec3 shallow; uniform vec3 deep; uniform vec3 foam; uniform vec3 low; uniform vec3 sun; varying float s; varying vec3 w; void main(){ vec3 n=normalize(cross(dFdx(w),dFdy(w))); vec3 c=mix(deep,shallow,smoothstep(.0,1.,s)); vec3 v=normalize(cameraPosition-w); float g=pow(max(dot(reflect(-normalize(sun),n),v),0.),46.); c+=g*foam*.5; float r=sin(s*21.-t*1.25+sin(w.x*3.+w.z*2.)*.6); c=mix(c,foam,smoothstep(.86,.97,r)*smoothstep(.42,.95,s)*.62); c=mix(c,low,smoothstep(9.,34.,length(w.xz))); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}",
    });

    const puff = P.puff();
    for (let i = 0; i < 9; i++) {
      const o = new T.Mesh(puff, this.cloudMat);
      const a = i * 0.7;
      o.position.set(Math.cos(a) * (4 + (i % 4) * 1.4), 2.75 + (i % 3) * 0.4, Math.sin(a) * (3.4 + (i % 3) * 1.3));
      o.userData.s = 0.5 + (i % 3) * 0.17;
      this.clouds.push({ o, v: 0.07 + (i % 4) * 0.02 });
    }
    this.fire.position.set(0, 0.4, 0);
    this.canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.stop(); });
    this.resize();
  }

  /* ---------- What to show ---------- */

  set(next: EngineState) {
    const was = this.state;
    this.state = next;
    this.want = LIGHT[next.mood];
    const globe = next.mode === "globe";
    if (globe && !this.planetReady) this.buildPlanet();
    if (!globe && this.landSeed !== next.seed) this.buildIsland(next.seed);
    this.island.visible = !globe;
    this.planet.visible = globe;
    const pinsKey = (s: EngineState | null) => (s ? s.mode + s.seed + s.pins.map((p) => p.id).join() : "");
    const fresh = pinsKey(was) !== pinsKey(next);
    if (fresh) this.placeAll(next);
    if (!globe && (fresh || was?.trail !== next.trail)) this.buildTrail(next);
    if (!globe && (fresh || was?.crew !== next.crew || was?.seed !== next.seed)) this.buildCrew(next.crew);
    if (!globe && (was?.seed !== next.seed || was?.mode === "globe" || was?.grown.join() !== next.grown.join())) this.buildLandmarks(next.grown);
    if (globe && (fresh || was?.arcs.join() !== next.arcs.join())) this.buildArcs(next.arcs);
    if (!was || was.mode !== next.mode || was.seed !== next.seed || was.focus !== next.focus) this.aim(!was || (was.mode === "globe") !== globe);
    if (!was) this.now = { ...this.want };
    this.renderer.shadowMap.needsUpdate = true;
  }

  private aim(jump: boolean) {
    const s = this.state!;
    const g = this.goal;
    this.zoomBy = 1;
    const spot = s.focus ? this.places.get(s.focus) : null;
    if (s.mode === "globe") {
      Object.assign(g, { tx: 0, ty: 0, tz: 0, dist: spot ? 10.5 : 14.5, pol: 1.22 });
      if (spot) {
        const sp = new T.Spherical().setFromVector3(spot);
        g.pol = Math.min(2.1, Math.max(0.75, sp.phi));
        g.az = this.near(sp.theta, this.cam.az);
      } else if (jump) g.az = 0.15;
    } else if (s.mode === "camp") {
      const c = this.campAt();
      Object.assign(g, { tx: c.x, ty: c.y + 0.22, tz: c.z, dist: 2.7, pol: 1.28 });
    } else if (spot) Object.assign(g, { tx: spot.x, ty: spot.y + 0.1, tz: spot.z, dist: 5.8, pol: 1.12 });
    else Object.assign(g, { tx: 0, ty: 0.45, tz: 0, dist: 10.8, pol: 1.25 });
    if (jump || this.still) {
      Object.assign(this.cam, g);
      if (!this.still) this.cam.dist = g.dist * 1.35;
    }
  }
  private near(a: number, to: number) {
    while (a - to > Math.PI) a -= 2 * Math.PI;
    while (a - to < -Math.PI) a += 2 * Math.PI;
    return a;
  }
  private campAt() {
    const c = this.land!.camp;
    return toScene(c, this.land!.height(c.x, c.y));
  }

  private placeAll(s: EngineState) {
    this.places.clear();
    if (s.mode === "globe") {
      const count = new Map<string, number>();
      for (const p of s.pins) {
        const key = `${p.lat},${p.lon}`;
        const n = count.get(key) ?? 0;
        count.set(key, n + 1);
        const r = n ? 5.5 * Math.sqrt(n) : 0;
        this.places.set(p.id, onGlobe((p.lon ?? 0) + Math.cos(n * 2.4) * r, (p.lat ?? 0) + Math.sin(n * 2.4) * r, R + 0.12));
      }
    } else {
      for (const p of placePins(this.land!, s.pins.map((x) => ({ id: x.id, kindZone: x.zone ?? "camp" })))) {
        this.places.set(p.id, toScene(p, Math.max(0.04, this.land!.height(p.x, p.y))));
      }
    }
  }

  /* ---------- Island ---------- */

  private solid(extra: T.MeshLambertMaterialParameters = {}) {
    return new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...extra });
  }
  private swaying() {
    const m = this.solid();
    m.onBeforeCompile = (s) => {
      s.uniforms.t = this.time;
      s.vertexShader = `uniform float t;\n${s.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\n float ph = instanceMatrix[3].x*2.1+instanceMatrix[3].z*1.7; transformed.x += sin(t*1.5+ph)*.035*position.y*position.y*4.; transformed.z += cos(t*1.2+ph)*.022*position.y*position.y*4.;\n#endif");
    };
    return m;
  }
  private many(parent: T.Object3D, shape: T.BufferGeometry, mat: T.Material, spots: { p: T.Vector3; s: number; r: number }[]) {
    if (!spots.length) return;
    const mesh = new T.InstancedMesh(shape, mat, spots.length);
    const o = new T.Object3D();
    spots.forEach((x, i) => {
      o.position.copy(x.p);
      o.scale.setScalar(x.s);
      o.rotation.y = x.r;
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
  private empty(g: T.Object3D) {
    g.traverse((o) => { const m = o as T.Mesh; if (o !== g && m.geometry) m.geometry.dispose(); });
    g.clear();
  }

  private buildIsland(seed: string) {
    this.empty(this.island);
    this.movers = [];
    this.landSeed = seed;
    const land = (this.land = makeTerritory(seed));
    const rnd = seeded(`${seed}3d`);

    const [step, x0, y0, nx, ny] = [15, -90, -70, 92, 71];
    const grid: { p: T.Vector3; d: number; x: number; y: number }[] = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + i * step + (rnd() - 0.5) * 7;
      const y = y0 + j * step + (rnd() - 0.5) * 7;
      grid.push({ p: toScene({ x, y }, land.height(x, y)), d: land.depth(x, y), x, y });
    }
    const [pos, col]: [number[], number[]] = [[], []];
    const c = new T.Color();
    const tint = (h: number, d: number, steep: number, x: number, y: number) => {
      const field = land.fields.some((f) => Math.abs(x - f.x) / f.r + Math.abs(y - f.y) / (f.r * 0.8) < 1);
      if (h < 0.02) return "#e8cf94";
      if (d > 0.905 && h < 0.17) return "#ffe3a3";
      if (h > 1.22) return "#ffffff";
      if (h > 0.62) return steep > 0.55 ? "#8f8ab0" : "#a9a3c6";
      if (h > 0.5) return "#7fae72";
      if (field) return "#ffd35a";
      return h > 0.34 ? "#6fcf6a" : "#8fdf6e";
    };
    const tri = (a: number, b: number, e: number) => {
      const [A, B, C] = [grid[a], grid[b], grid[e]];
      if (Math.max(A.p.y, B.p.y, C.p.y) < -0.7) return;
      const n = new T.Vector3().crossVectors(B.p.clone().sub(A.p), C.p.clone().sub(A.p)).normalize();
      c.set(tint((A.p.y + B.p.y + C.p.y) / 3, (A.d + B.d + C.d) / 3, 1 - n.y, (A.x + B.x + C.x) / 3, (A.y + B.y + C.y) / 3)).offsetHSL((rnd() - 0.5) * 0.018, 0, (rnd() - 0.5) * 0.045);
      for (const v of [A, B, C]) { pos.push(v.p.x, v.p.y, v.p.z); col.push(c.r, c.g, c.b); }
    };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      tri(a, a + nx + 1, a + 1);
      tri(a + 1, a + nx + 1, a + nx + 2);
    }
    const ground = new T.BufferGeometry();
    ground.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    ground.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    ground.computeVertexNormals();
    const floor = new T.Mesh(ground, this.solid());
    floor.receiveShadow = floor.castShadow = true;
    this.island.add(floor);

    const sea = new T.PlaneGeometry(80, 80, 150, 150).rotateX(-Math.PI / 2);
    const sp = sea.attributes.position;
    const shore = new Float32Array(sp.count);
    for (let i = 0; i < sp.count; i++) {
      // Finer near the island, coarser far away.
      const [x, z] = [sp.getX(i), sp.getZ(i)];
      const k = 0.2 + 0.8 * (Math.max(Math.abs(x), Math.abs(z)) / 40) ** 1.5;
      sp.setX(i, x * k);
      sp.setZ(i, z * k);
      shore[i] = Math.max(0, 1 - Math.max(0, land.depth(x * k * 100 + 600, z * k * 100 + 460) - 0.98) / 0.55);
    }
    sea.setAttribute("shore", new T.BufferAttribute(shore, 1));
    this.island.add(new T.Mesh(sea, this.water));

    const spots = (t: string) => land.items.filter((i) => i.t === t).map((i) => ({ p: toScene(i, land.height(i.x, i.y) - 0.01), s: i.s, r: rnd() * 6 }));
    const green = this.swaying();
    const pines = spots("pine").filter((q) => q.p.y < 0.72);
    // Fill the forest out: each planted tree brings a few smaller neighbors.
    const extra = pines.flatMap((q) => [0, 1].map(() => {
      const p = q.p.clone().add(new T.Vector3((rnd() - 0.5) * 0.55, 0, (rnd() - 0.5) * 0.55));
      const m = { x: p.x * 100 + 600, y: p.z * 100 + 460 };
      p.y = land.height(m.x, m.y) - 0.01;
      return { p, s: q.s * (0.55 + rnd() * 0.35), r: rnd() * 6, ok: p.y > 0.1 && p.y < 0.72 && land.depth(m.x, m.y) < 0.88 && Math.hypot(m.x - land.camp.x, m.y - land.camp.y) > 75 };
    })).filter((q) => q.ok);
    this.many(this.island, P.pine(), green, [...pines, ...extra]);
    const oaks = spots("oak");
    ["#ff9f43", "#ffc93c", "#5fcf7a"].forEach((leaf, i) => this.many(this.island, P.oak(leaf), green, oaks.filter((_, n) => n % 3 === i)));
    this.many(this.island, P.boulder(), this.solid(), spots("rock").filter((q) => q.p.y < 0.6));
    const blooms = Array.from({ length: 90 }, () => {
      const m = { x: 200 + rnd() * 800, y: 190 + rnd() * 560 };
      return { p: toScene(m, land.height(m.x, m.y)), s: 0.7 + rnd() * 0.5, r: rnd() * 6, d: land.depth(m.x, m.y) };
    }).filter((q) => q.d < 0.86 && q.p.y > 0.12 && q.p.y < 0.5);
    ["#ff7eb0", "#ffffff", "#ffd23f", "#a98bff"].forEach((k, i) => this.many(this.island, P.flower(k), green, blooms.filter((_, n) => n % 4 === i)));

    const huts = spots("hut").map((h) => ({ ...h, r: Math.round(h.r) * 0.4 }));
    const roofs = ["#ef5a5a", "#4d9bff", "#ff9f43"];
    roofs.forEach((r, i) => this.many(this.island, P.house("#fff3dc", r), this.solid(), huts.filter((_, n) => n % 3 === i)));
    const lit = new T.MeshBasicMaterial({ color: "#ffd98a" });
    this.many(this.island, P.windows(), lit, huts);
    this.movers.push(() => lit.color.setRGB(0.42 + 0.58 * this.glow.value, 0.4 + 0.42 * this.glow.value, 0.42 + 0.02 * this.glow.value));

    const pts = land.riverPoints.map((q) => toScene(q));
    const curve = new T.CatmullRomCurve3(pts);
    const [rp, ri]: [number[], number[]] = [[], []];
    for (let i = 0; i <= 40; i++) {
      const q = curve.getPoint(i / 40);
      const side = curve.getTangent(i / 40).cross(new T.Vector3(0, 1, 0)).multiplyScalar(0.05 + i * 0.0014);
      for (const k of [-1, 1]) {
        const v = q.clone().addScaledVector(side, k);
        rp.push(v.x, Math.max(0.03, land.height(q.x * 100 + 600, q.z * 100 + 460)) + 0.035, v.z);
      }
      if (i) ri.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
    }
    const river = new T.BufferGeometry();
    river.setAttribute("position", new T.Float32BufferAttribute(rp, 3));
    river.setAttribute("shore", new T.Float32BufferAttribute(rp.filter((_, i) => i % 3 === 0).map((_, i) => 0.75 + (i % 2) * 0.15), 1));
    river.setIndex(ri);
    const rm = this.water.clone();
    rm.uniforms = this.water.uniforms;
    rm.side = T.DoubleSide;
    this.island.add(new T.Mesh(river, rm));

    const camp = this.campAt();
    const base = new T.Group();
    base.position.copy(camp);
    const still = this.solid();
    for (const [x, z, r, a, b] of [[-0.62, -0.18, 0.7, "#ff7a45", "#ffb27a"], [0.6, -0.28, -0.6, "#7a5cff", "#b5a3ff"], [0.1, -0.68, 0, "#18b8a6", "#7fe6d6"]] as const) {
      const m = new T.Mesh(P.tent(a, b), still);
      m.position.set(x, land.height(camp.x * 100 + 600 + x * 100, camp.z * 100 + 460 + z * 100) - camp.y, z);
      m.rotation.y = r;
      m.castShadow = true;
      base.add(m);
    }
    const wood = new T.Mesh(P.join(P.logs(), P.seats()), still);
    wood.castShadow = true;
    base.add(wood, this.fire);
    const flames = ["#ff6a2b", "#ffb02e", "#fff0a0"].map((k, i) => {
      const f = new T.Mesh(P.flameShape(), new T.MeshBasicMaterial({ color: k }));
      f.scale.setScalar(1 - i * 0.27);
      base.add(f);
      return f;
    });
    const sparks = new T.BufferGeometry();
    sparks.setAttribute("position", new T.BufferAttribute(new Float32Array(26 * 3), 3));
    const ember = new T.Points(sparks, new T.PointsMaterial({ color: "#ffc45a", size: 0.03, transparent: true, depthWrite: false }));
    ember.frustumCulled = false;
    base.add(ember);
    this.island.add(base);
    this.movers.push((t) => {
      flames.forEach((f, i) => { f.scale.y = (1 - i * 0.27) * (1 + 0.2 * Math.sin(t * (9 + i * 2.3) + i)); f.rotation.y = t * (1 + i); });
      this.fire.intensity = (0.4 + 3.4 * this.glow.value) * (1 + 0.14 * Math.sin(t * 11) + 0.08 * Math.sin(t * 17.3));
      const e = sparks.attributes.position as T.BufferAttribute;
      for (let i = 0; i < 26; i++) {
        const k = (t * 0.3 + i * 0.137) % 1;
        e.setXYZ(i, Math.sin(i * 7.1 + k * 4) * 0.13 * (0.4 + k), 0.12 + k * 0.95, Math.cos(i * 5.3 + k * 3) * 0.13 * (0.4 + k));
      }
      e.needsUpdate = true;
      ember.material.opacity = 0.35 + 0.65 * this.glow.value;
    });

    const flies = new T.BufferGeometry();
    flies.setAttribute("position", new T.BufferAttribute(new Float32Array(46 * 3), 3));
    const fly = new T.Points(flies, new T.PointsMaterial({ color: "#ffee8a", size: 0.05, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    fly.frustumCulled = false;
    this.island.add(fly);
    const homes = Array.from({ length: 46 }, () => { const m = { x: 230 + rnd() * 740, y: 210 + rnd() * 520 }; return toScene(m, Math.max(0.1, land.height(m.x, m.y)) + 0.16); });
    this.movers.push((t) => {
      const e = flies.attributes.position as T.BufferAttribute;
      homes.forEach((h, i) => e.setXYZ(i, h.x + Math.sin(t * 0.5 + i) * 0.22, h.y + Math.sin(t * 0.9 + i * 2) * 0.09, h.z + Math.cos(t * 0.4 + i * 3) * 0.22));
      e.needsUpdate = true;
      fly.material.opacity = Math.max(0, this.glow.value - 0.45) * 1.7;
    });

    for (let i = 0; i < 3; i++) {
      const b = new T.Mesh(P.boat(), still);
      b.scale.setScalar(1.1);
      this.island.add(b);
      const [r, v] = [6 + i * 0.9, (i % 2 ? -1 : 1) * (0.045 + i * 0.01)];
      this.movers.push((t) => {
        const a = t * v + i * 2.1;
        b.position.set(Math.cos(a) * r, 0.02 + Math.sin(t * 1.3 + i) * 0.02, Math.sin(a) * r * 0.74);
        b.rotation.set(Math.sin(t + i) * 0.05, -a - (v > 0 ? Math.PI / 2 : -Math.PI / 2), Math.sin(t * 1.2 + i) * 0.07);
      });
    }
    const herd = P.deer();
    const meadow = land.place("field", 0);
    for (let i = 0; i < 4; i++) {
      const d = new T.Mesh(herd, still);
      d.castShadow = true;
      this.island.add(d);
      const home = { x: meadow.x - 150 + i * 88, y: meadow.y - 34 + (i % 2) * 62 };
      this.movers.push((t) => {
        const a = t * 0.12 + i * 1.7;
        const m = { x: home.x + Math.cos(a) * 26, y: home.y + Math.sin(a) * 15 };
        d.position.copy(toScene(m, land.height(m.x, m.y) + Math.abs(Math.sin(t * 3.4 + i)) * 0.012));
        d.rotation.y = -a - Math.PI / 2;
      });
    }
    const wing = new T.BufferGeometry();
    wing.setAttribute("position", new T.Float32BufferAttribute([0, 0, -0.05, 0, 0, 0.05, 0.17, 0.03, 0], 3));
    const white = new T.MeshBasicMaterial({ color: "#ffffff", side: T.DoubleSide });
    for (let i = 0; i < 7; i++) {
      const bird = new T.Group();
      const wings = [0, Math.PI].map((r) => { const g = new T.Group(); const m = new T.Mesh(wing, white); g.rotation.y = r; g.add(m); bird.add(g); return m; });
      this.island.add(bird);
      this.movers.push((t) => {
        const a = t * 0.2 + i * 0.17;
        bird.position.set(Math.cos(a) * (3.2 + (i % 3) * 0.24), 1.95 + Math.sin(t * 0.6 + i) * 0.13, Math.sin(a) * 2.6);
        bird.rotation.y = -a;
        // Up close, a passing gull looks like a white shard.
        bird.visible = bird.getWorldPosition(new T.Vector3()).distanceTo(this.camera.position) > 7;
        wings.forEach((w) => { w.rotation.z = Math.sin(t * 9 + i) * 0.55; });
      });
    }
    this.clouds.forEach(({ o }) => this.island.add(o));
    this.island.add(this.auroraGroup);
    this.island.add(this.crewGroup, this.landmarks, this.trailGroup);
  }

  private buildCrew(n: number) {
    this.empty(this.crewGroup);
    const c = this.campAt();
    const shirts = ["#ff6f91", "#4d9bff", "#ffc93c", "#2ecc9a", "#a77bff", "#ff8a45", "#38c8e8", "#e85a9a"];
    const skins = ["#8a5a3c", "#f3c9a0", "#c98d62", "#5e3b28", "#e8b088"];
    for (let i = 0; i < Math.min(8, n); i++) {
      const m = new T.Mesh(P.scout(shirts[i % 8], skins[i % 5]), this.solid());
      const a = (i / Math.max(3, Math.min(8, n))) * 6.283 + 0.9;
      m.position.set(c.x + Math.cos(a) * 0.37, c.y, c.z + Math.sin(a) * 0.37);
      m.rotation.y = -a - Math.PI / 2;
      m.castShadow = true;
      m.userData.i = i;
      this.crewGroup.add(m);
    }
  }

  private buildLandmarks(ids: SpiceId[]) {
    this.empty(this.landmarks);
    const land = this.land!;
    const spots: Record<SpiceId, Point> = {
      social: { x: land.camp.x + 78, y: land.camp.y + 62 }, physical: land.place("forest", 3), intellectual: land.place("village", 5),
      character: { x: 0, y: 0 }, emotional: { x: land.camp.x - 96, y: land.camp.y + 74 }, spiritual: land.place("field", 6),
    };
    // The lighthouse stands on the shore, wherever the shore is on this island.
    for (let r = 455; r > 300; r -= 6) { const q = { x: 600 + Math.cos(0.75) * r, y: 460 + Math.sin(0.75) * r * 0.72 }; if (land.height(q.x, q.y) > 0.1) { spots.character = q; break; } }
    for (const id of ids) {
      const m = new T.Mesh(P.LANDMARKS[id].shape(), this.solid());
      m.position.copy(toScene(spots[id], land.height(spots[id].x, spots[id].y) - 0.01));
      m.scale.setScalar(this.still ? 1.35 : 0.01);
      m.castShadow = true;
      this.landmarks.add(m);
      if (id === "character") {
        // Fades to black along its length, which additive blending shows as light running out.
        const cone = new T.ConeGeometry(0.2, 1.8, 14, 6, true).translate(0, -0.9, 0);
        const fade = Array.from({ length: cone.attributes.position.count }, (_, i) => { const k = Math.max(0, 1 + cone.attributes.position.getY(i) / 1.8) ** 2; return [k, k * 0.92, k * 0.66]; }).flat();
        cone.setAttribute("color", new T.Float32BufferAttribute(fade, 3));
        const beam = new T.Mesh(cone.rotateZ(Math.PI / 2), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
        beam.position.y = 0.565;
        beam.userData.beam = true;
        m.add(beam);
      }
    }
  }

  private buildTrail(s: EngineState) {
    this.empty(this.trailGroup);
    this.walker = null;
    this.walkPath = null;
    const stops = s.pins.map((p) => this.places.get(p.id)!).filter(Boolean);
    if (!s.trail || !stops.length) return;
    const land = this.land!;
    const curve = new T.CatmullRomCurve3([this.campAt().add(new T.Vector3(0.1, 0, 0.35)), ...stops]);
    const n = Math.min(260, Math.ceil(curve.getLength() / 0.13));
    const o = new T.Object3D();
    const dots = new T.InstancedMesh(new T.CylinderGeometry(0.028, 0.028, 0.014, 7), new T.MeshBasicMaterial({ color: "#fffbe6" }), n);
    for (let i = 0; i < n; i++) {
      const p = curve.getPointAt(i / n);
      o.position.set(p.x, Math.max(0.03, land.height(p.x * 100 + 600, p.z * 100 + 460)) + 0.02, p.z);
      o.updateMatrix();
      dots.setMatrixAt(i, o.matrix);
    }
    this.walkPath = curve;
    this.walker = new T.Mesh(P.scout("#ff5f7e", "#c98d62"), this.solid());
    this.walker.scale.setScalar(1.35);
    this.walker.castShadow = true;
    this.trailGroup.add(dots, this.walker);
  }

  /* ---------- Planet ---------- */

  private buildPlanet() {
    this.planetReady = true;
    const [w, h] = [1440, 720];
    const map = document.createElement("canvas");
    map.width = w;
    map.height = h;
    const g = map.getContext("2d", { willReadFrequently: true })!;
    g.fillStyle = "#fff";
    for (const poly of world.rings) {
      // Skip slivers that wrap around the date line, which would draw a stripe across the planet.
      const lons = poly[0].filter((_, i) => i % 2 === 0);
      if (Math.max(...lons) - Math.min(...lons) > 300 && poly[0].length < 60) continue;
      g.beginPath();
      for (const ring of poly) for (let i = 0; i < ring.length; i += 2) g[i ? "lineTo" : "moveTo"](((ring[i] + 180) / 360) * w, ((90 - ring[i + 1]) / 180) * h);
      g.fill("evenodd");
    }
    const px = g.getImageData(0, 0, w, h).data;
    const isLand = (v: T.Vector3) => {
      const n = v.clone().normalize();
      const x = Math.min(w - 1, Math.floor((Math.atan2(n.x, n.z) / 6.28319 + 0.5) * w));
      const y = Math.min(h - 1, Math.floor((0.5 - Math.asin(n.y) / Math.PI) * h));
      return px[(y * w + x) * 4] > 127;
    };
    const ball = new T.IcosahedronGeometry(R, 46);
    const p = ball.attributes.position;
    const col = new Float32Array(p.count * 3);
    const c = new T.Color();
    const rnd = seeded("planet");
    const v = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
    for (let i = 0; i < p.count; i += 3) {
      v.forEach((q, k) => q.fromBufferAttribute(p, i + k));
      const mid = v[0].clone().add(v[1]).add(v[2]).divideScalar(3);
      const lat = Math.abs(Math.asin(mid.clone().normalize().y)) * 57.3;
      const on = isLand(mid);
      if (on) c.set(lat > 67 ? "#f6fbff" : lat > 54 ? "#7fcf9a" : lat > 15 && lat < 31 && rnd() < 0.62 ? "#ffd98a" : lat < 14 ? "#45c46a" : "#7fdc6c");
      else c.set(["#1f86f2", "#2a94fa", "#1b7be4"][Math.floor(rnd() * 3)]);
      c.offsetHSL(0, 0, (rnd() - 0.5) * 0.04);
      for (let k = 0; k < 3; k++) {
        col.set([c.r, c.g, c.b], (i + k) * 3);
        const r = isLand(v[k]) ? 1.018 : 1;
        p.setXYZ(i + k, v[k].x * r, v[k].y * r, v[k].z * r);
      }
    }
    ball.setAttribute("color", new T.BufferAttribute(col, 3));
    ball.computeVertexNormals();
    this.planet.add(new T.Mesh(ball, this.solid()));

    const spots = (k: number) => world.decor.filter((d) => d[2] === k);
    const up = new T.Vector3(0, 1, 0);
    const plant = (shape: T.BufferGeometry, list: number[][], size: number) => {
      const m = new T.InstancedMesh(shape, this.solid(), list.length);
      const o = new T.Object3D();
      list.forEach(([lon, lat], i) => {
        o.position.copy(onGlobe(lon, lat, R * 1.012));
        o.quaternion.setFromUnitVectors(up, o.position.clone().normalize());
        o.scale.setScalar(size * (0.75 + rnd() * 0.5));
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      this.planet.add(m);
    };
    plant(P.pine(), spots(0).filter((d) => Math.abs(d[1]) > 24), 0.5);
    plant(P.oak("#2fb45c"), spots(0).filter((d) => Math.abs(d[1]) <= 24), 0.55);
    plant(P.join(P.piece(new T.ConeGeometry(0.16, 0.3, 5), "#9a93bd", { at: [0, 0.12, 0] }), P.piece(new T.ConeGeometry(0.07, 0.12, 5), "#ffffff", { at: [0, 0.22, 0] })), spots(1), 0.9);

    const air = new T.Mesh(new T.SphereGeometry(R * 1.17, 48, 32), new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending,
      vertexShader: "varying vec3 n; varying vec3 v; void main(){ n=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(position,1.); v=normalize(-m.xyz); gl_Position=projectionMatrix*m; }",
      fragmentShader: "varying vec3 n; varying vec3 v; void main(){ float f=pow(clamp(dot(-n,v)*1.75,0.,1.),2.6); gl_FragColor=vec4(.42,.78,1.,f*.75); }",
    }));
    this.planet.add(air);

    const sky = new T.Group();
    const puff = P.puff();
    for (let i = 0; i < 26; i++) {
      const o = new T.Mesh(puff, this.cloudMat);
      o.position.copy(onGlobe(i * 67, Math.sin(i * 1.7) * 52, R * 1.13 + (i % 3) * 0.05));
      o.lookAt(0, 0, 0);
      o.rotateX(Math.PI / 2);
      o.scale.set(0.62 + (i % 3) * 0.2, 0.34, 0.5);
      sky.add(o);
    }
    this.planet.add(sky);
    const moon = new T.Mesh(P.piece(new T.IcosahedronGeometry(0.52, 2), "#f1ecff"), this.solid());
    this.planet.add(moon, this.arcGroup);
    this.movers2.push((t) => {
      sky.rotation.y = t * 0.012;
      moon.position.set(Math.cos(t * 0.05 + 0.6) * 7.4, 2.4, Math.sin(t * 0.05 + 0.6) * 7.4);
    });
  }
  private movers2: ((t: number) => void)[] = [];

  private buildArcs(arcs: [string, string][]) {
    this.empty(this.arcGroup);
    for (const at of this.places.values()) {
      const beam = new T.Mesh(new T.CylinderGeometry(0.012, 0.03, 0.55, 6, 1, true).translate(0, 0.27, 0), new T.MeshBasicMaterial({ color: "#fff2a8", transparent: true, opacity: 0.75, depthWrite: false }));
      beam.position.copy(at);
      beam.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), at.clone().normalize());
      this.arcGroup.add(beam);
    }
    arcs.slice(0, 24).forEach(([a, b], i) => {
      const [p, q] = [this.places.get(a), this.places.get(b)];
      if (!p || !q) return;
      const mid = p.clone().add(q);
      if (mid.length() < 0.6) return;
      mid.normalize().multiplyScalar(R + 0.35 + p.distanceTo(q) * 0.3);
      const curve = new T.QuadraticBezierCurve3(p, mid, q);
      this.arcGroup.add(new T.Mesh(new T.TubeGeometry(curve, 40, 0.012, 5), new T.MeshBasicMaterial({ color: "#ffe27a", transparent: true, opacity: 0.6 })));
      const dot = new T.Mesh(new T.SphereGeometry(0.05, 8, 6), new T.MeshBasicMaterial({ color: "#ffffff" }));
      dot.userData = { curve, i };
      this.arcGroup.add(dot);
    });
  }

  /* ---------- Hand control ---------- */

  turn(dx: number, dy: number) {
    this.idle = 0;
    const k = this.state?.mode === "globe" ? 0.0042 : 0.0052;
    this.goal.az -= dx * k;
    const [lo, hi] = this.state?.mode === "globe" ? [0.5, 2.4] : [0.45, 1.36];
    this.goal.pol = Math.min(hi, Math.max(lo, this.goal.pol - dy * 0.004));
  }
  zoom(by: number) {
    this.idle = 0;
    this.zoomBy = Math.min(1.5, Math.max(0.42, this.zoomBy / by));
  }
  setInsets(i: Insets) {
    this.insets = i;
    this.resize();
  }
  resize() {
    const [w, h] = [innerWidth, innerHeight];
    this.renderer.setSize(w, h, false);
    const free = Math.max(0.2, (w - this.insets.right) / Math.max(1, h - this.insets.bottom));
    this.camera.aspect = w / h;
    this.camera.setViewOffset(w, h, this.insets.right / 2, this.insets.bottom / 2, w, h);
    // Step back when the visible part of the scene is narrow or short.
    this.room = Math.max(1, 1.32 / free) * Math.min(1.9, h / Math.max(1, h - this.insets.bottom));
    this.camera.updateProjectionMatrix();
  }
  private room = 1;

  /* ---------- Drawing ---------- */

  start() {
    if (this.frame || this.disposed) return;
    this.last = performance.now();
    const loop = (t: number) => {
      this.frame = requestAnimationFrame(loop);
      const ms = t - this.last;
      if (this.still && ms < 160) return;
      this.last = t;
      this.draw(Math.min(0.05, ms / 1000));
      if (ms > 34 && ms < 400) this.slow++;
      else if (this.slow > 0) this.slow -= 0.5;
      if (this.slow > 45 && this.ratio > 0.8) {
        this.slow = 0;
        this.ratio = Math.max(0.75, this.ratio * 0.72);
        this.renderer.setPixelRatio(this.ratio);
        this.resize();
        this.onSlow?.();
      }
    };
    this.frame = requestAnimationFrame(loop);
  }
  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  draw(dt: number) {
    const s = this.state;
    if (!s) return;
    if (!this.still) this.time.value += dt;
    const t = this.time.value;
    const k = this.still ? 1e3 : 1.7;
    const [n, w] = [this.now, this.want];
    const a = new T.Color();
    const mix = (from: string, to: string) => `#${a.set(from).lerp(new T.Color(to), 1 - Math.exp(-k * dt)).getHexString()}`;
    for (const f of ["top", "low", "sun", "hemiSky", "hemiGround", "shallow", "deep", "foam", "cloud"] as const) if (n[f] !== w[f]) { const m = mix(n[f], w[f]); n[f] = m === n[f] ? w[f] : m; }
    for (const f of ["sunPower", "hemi", "stars", "aurora", "glow", "cloudAlpha"] as const) n[f] = damp(n[f], w[f], k, dt);
    n.sunAt = n.sunAt.map((v, i) => damp(v, w.sunAt[i], k, dt)) as Light["sunAt"];
    const globe = s.mode === "globe";
    this.glow.value = n.glow;
    this.sky.uniforms.top.value.set(globe ? "#0b1350" : n.top);
    this.sky.uniforms.low.value.set(globe ? "#4a3fb8" : n.low);
    (this.stars.material as T.PointsMaterial).opacity = globe ? 0.95 : n.stars;
    this.stars.rotation.y = t * 0.004;
    this.hemi.color.set(globe ? "#dfeaff" : n.hemiSky);
    this.hemi.groundColor.set(globe ? "#7a6fd0" : n.hemiGround);
    this.hemi.intensity = globe ? 1.75 : n.hemi;
    this.sun.color.set(globe ? "#fff2da" : n.sun);
    this.sun.intensity = globe ? 2.5 : n.sunPower;
    this.water.uniforms.shallow.value.set(n.shallow);
    this.water.uniforms.deep.value.set(n.deep);
    this.water.uniforms.foam.value.set(n.foam);
    this.water.uniforms.low.value.set(n.low);
    this.water.uniforms.sun.value.set(...n.sunAt);
    this.cloudMat.color.set(globe ? "#ffffff" : n.cloud);
    this.cloudMat.opacity = globe ? 0.86 : n.cloudAlpha;
    this.aurora.forEach((m) => { (m.material as T.ShaderMaterial).uniforms.a.value = n.aurora; m.visible = n.aurora > 0.02; });

    if (globe) this.movers2.forEach((f) => f(t));
    else {
      this.movers.forEach((f) => f(t, dt));
      this.clouds.forEach(({ o, v }) => { o.position.x += v * dt; if (o.position.x > 8.5) o.position.x = -8.5; const near = Math.min(1, Math.max(0, (o.position.distanceTo(this.camera.position) - 6.5) / 2.5)); o.scale.setScalar(Math.max(0.001, (o.userData.s as number) * near)); o.visible = s.mode !== "camp"; });
      this.crewGroup.children.forEach((m) => { const i = m.userData.i as number; m.rotation.z = Math.sin(t * 1.6 + i * 1.3) * 0.07; m.scale.y = 1 + Math.sin(t * 2.4 + i) * 0.025; });
      this.landmarks.children.forEach((m) => {
        m.scale.setScalar(damp(m.scale.x, 1.35, 2.2, dt));
        m.children.forEach((b) => { b.rotation.y = t * 0.55; ((b as T.Mesh).material as T.MeshBasicMaterial).opacity = Math.max(0, n.glow - 0.8) * 0.75; });
      });
      if (this.walker && this.walkPath) {
        const len = Math.max(6, this.walkPath.getLength() * 3.2);
        const u = this.still ? 0.98 : Math.min(0.999, 0.5 - 0.5 * Math.cos((t / len) * Math.PI));
        const p = this.walkPath.getPointAt(u);
        const d = this.walkPath.getTangentAt(u);
        const back = Math.sin((t / len) * Math.PI) < 0 ? Math.PI : 0;
        this.walker.position.set(p.x, Math.max(0.03, this.land!.height(p.x * 100 + 600, p.z * 100 + 460)) + Math.abs(Math.sin(t * 7)) * 0.022, p.z);
        this.walker.rotation.set(0, Math.atan2(d.x, d.z) + back, Math.sin(t * 7) * 0.07);
      }
    }
    this.arcGroup.children.forEach((m) => { if (m.userData.curve) m.position.copy((m.userData.curve as T.QuadraticBezierCurve3).getPoint((t * 0.16 + m.userData.i * 0.23) % 1)); });

    this.idle += dt;
    if (!this.still && this.idle > 2.5 && !(globe && s.focus)) this.goal.az += dt * (globe ? 0.05 : s.mode === "camp" ? 0.05 : 0.026);
    const c = this.cam;
    const speed = this.still ? 1e3 : 2.6;
    for (const f of ["az", "pol", "dist", "tx", "ty", "tz"] as const) c[f] = damp(c[f], f === "dist" ? this.goal.dist * this.zoomBy : this.goal[f], speed, dt);
    this.auroraGroup.rotation.y = c.az;
    const r = c.dist * (s.mode === "camp" ? Math.min(1.5, this.room) : this.room);
    this.camera.position.set(c.tx + r * Math.sin(c.pol) * Math.sin(c.az), c.ty + r * Math.cos(c.pol), c.tz + r * Math.sin(c.pol) * Math.cos(c.az));
    this.camera.lookAt(c.tx, c.ty, c.tz);
    if (globe) this.sun.position.copy(this.camera.position).applyAxisAngle(new T.Vector3(0, 1, 0), -0.75).add(new T.Vector3(0, 5, 0));
    else this.sun.position.set(...n.sunAt).multiplyScalar(1.4);
    if (Math.abs(n.sunPower - w.sunPower) > 0.02 || this.landmarks.children.some((m) => m.scale.x < 1.3)) this.renderer.shadowMap.needsUpdate = !globe;
    this.renderer.render(this.scene, this.camera);

    if (this.onPins) {
      const out = new Map<string, { x: number; y: number; seen: boolean }>();
      const eye = this.camera.position;
      for (const [id, at] of this.places) {
        const v = at.clone();
        if (!globe) v.y += 0.3;
        const seen = !globe || at.clone().normalize().dot(eye.clone().sub(at).normalize()) > 0.12;
        v.project(this.camera);
        out.set(id, { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight, seen: seen && v.z < 1 });
      }
      this.onPins(out);
    }
  }

  dispose() {
    this.disposed = true;
    this.stop();
    this.empty(this.island);
    this.empty(this.planet);
    this.renderer.dispose();
  }
}
