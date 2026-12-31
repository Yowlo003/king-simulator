import { Application, Container, Graphics, Rectangle, Sprite, Text, Texture } from 'pixi.js';
import { addCamera } from './camera';
import { paintGround } from './ground';
import { builtIn, people } from './sprites';
import { registry } from '../assets/registry';
import { loadAsset } from '../assets/loader';
import { citizenFrameRects } from '../shared/frames';
import { SIZE, TERRAIN, TILE, type Animal, type Building, type Citizen, type Disaster, type Node } from '../shared/types';

const image = (path: string) => new Promise<Texture>((ok, fail) => {
  const img = new Image();
  img.onload = () => ok(Texture.from(img));
  img.onerror = fail;
  img.src = path;
});

export async function createMapView(select: (id: number | null, tile: { x: number; y: number }, animalId?: number | null) => void) {
  const app = new Application();
  await app.init({ resizeTo: window, background: 0x14232b });
  document.body.appendChild(app.canvas);
  // Size again if the page had no size yet when it loaded.
  new ResizeObserver(() => app.resize()).observe(document.body);
  const world = new Container();
  app.stage.addChild(world);

  const defs = TERRAIN.map(n => registry.find(a => a.id === `terrain.${n}`)!);
  const textures = await Promise.all(defs.map(d => loadAsset(d, image)));

  const art: Record<string, Texture | null> = {};
  await Promise.all(registry.filter(d => d.path.endsWith('.png')).map(async d => { art[d.id] = await loadAsset(d, image); }));
  const customFrames = new Map<string, Texture[]>();
  for (const d of registry) {
    if (!d.id.startsWith('citizen.')) continue;
    const tex = art[d.id];
    if (!tex) continue;
    if (tex.height <= 32) tex.source.scaleMode = 'nearest';
    const rects = citizenFrameRects(tex.width, tex.height);
    if (rects.length) {
      customFrames.set(d.id, rects.map(r => new Texture({ source: tex.source, frame: new Rectangle(r.x, r.y, r.w, r.h) })));
    }
  }
  const drawn = builtIn();
  for (const [id, texture] of Object.entries(drawn)) art[id] ??= texture;
  const c = app.canvas;
  addCamera(app, world);
  let down = { x: 0, y: 0 };
  c.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
  c.addEventListener('pointerup', e => {
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    const p = world.toLocal({ x: e.clientX, y: e.clientY });
    let best: number | null = null, near = TILE;
    for (const [id, d] of dots) {
      const dist = Math.hypot(d.g.x - p.x, d.g.y - p.y);
      if (dist < near) { near = dist; best = id; }
    }
    let bestAnimal: number | null = null;
    if (best === null) {
      let aNear = TILE * 0.9;
      for (const [id, a] of critters) {
        if (!a.g.visible) continue;
        const dist = Math.hypot(a.g.x - p.x, a.g.y - p.y);
        if (dist < aNear) { aNear = dist; bestAnimal = id; }
      }
    }
    select(best, { x: Math.floor(p.x / TILE), y: Math.floor(p.y / TILE) }, bestAnimal);
  });

  const roadLayer = new Graphics();
  let roadKey = -1;
  const disasterGfx = new Graphics();

  const dots = new Map<number, { g: Sprite; x: number; y: number; job: string; child: boolean; face: number }>();
  const critters = new Map<number, { g: Sprite; x: number; y: number; kind: string; face: number }>();
  app.ticker.add(t => {
    const k = Math.min(1, t.deltaMS / 100);
    for (const d of dots.values()) {
      const dx = d.x - d.g.x, dy = d.y - d.g.y, walking = Math.hypot(dx, dy) > 1.5;
      d.g.x += dx * k; d.g.y += dy * k;
      if (Math.abs(dx) > 1) d.face = Math.sign(dx);
      const frames = customFrames.get(`citizen.${d.job}`) ?? people[d.job] ?? people.none;
      const stepIdx = Math.floor(performance.now() / 160);
      d.g.texture = frames.length >= 3
        ? frames[walking ? 1 + (stepIdx % 2) : 0]
        : frames.length === 2
          ? frames[walking ? stepIdx % 2 : 0]
          : frames[0];
      // Single-frame custom art gets a subtle hop while walking so it still feels alive.
      d.g.anchor.set(0.5, walking && frames.length === 1 && stepIdx % 2 === 0 ? 0.78 : 0.7);
      const height = d.child ? 20 : 30;
      const aspect = d.g.texture.width / Math.max(1, d.g.texture.height);
      d.g.height = height; d.g.width = height * aspect;
      d.g.scale.x = Math.abs(d.g.scale.x) * d.face;
    }
    for (const a of critters.values()) {
      const dx = a.x - a.g.x, dy = a.y - a.g.y;
      a.g.x += dx * k; a.g.y += dy * k;
      if (Math.abs(dx) > 1) a.face = Math.sign(dx);
      const size = a.kind === 'rabbit' ? 16 : a.kind === 'sheep' ? 18 : a.kind === 'boar' ? 22 : a.kind === 'wolf' ? 24 : 26;
      a.g.width = size; a.g.height = size;
      a.g.scale.x = Math.abs(a.g.scale.x) * a.face;
    }
  });
  const marks: { g: Graphics; state: string }[] = [];
  let curMap: Uint8Array | null = null;
  const COLOR: Record<string, number> = {
    farmer: 0xe3c04a, fisherman: 0x6fc3df, lumberjack: 0x2f8f4e, miner: 0xb9b9c4, quarrier: 0x6d6a75,
    builder: 0xe8793a, guard: 0xc0392b, teacher: 0x9b6bd0, merchant: 0xd49a2a,
    crafter: 0xa86b3a, forester: 0x1e6b3a, mason: 0xa5a8b0, hunter: 0x7a4b2a, shepherd: 0xc9a66b, tailor: 0x9b3b6e, laborer: 0x8b8459, forager: 0x6ea35a, soldier: 0x34495e,
  };
  const waterOffset = (x: number, y: number) => {
    if (!curMap) return { dx: 0, dy: 0 };
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE && curMap[ny * SIZE + nx] === 1) {
        return { dx, dy };
      }
    }
    return { dx: 0, dy: 0 };
  };
  const drawNodes = (nodes: Node[]) => nodes.forEach((n, i) => {
    const full = n.amount > 0;
    const state = full ? 'full' : n.job === 'lumberjack' && n.regrowAt > 0 ? 'sapling' : 'stump';
    if (marks[i]?.state === state) return;
    marks[i]?.g.destroy();
    const g = new Graphics();
    const tex = art[n.job === 'lumberjack' ? (full ? 'vegetation.tree' : state === 'sapling' ? 'vegetation.sapling' : 'vegetation.stump') : `site.${n.job}`];
    if (tex) {
      if (n.job === 'lumberjack' && full) g.texture(tex, 0xffffff, -24, -44, 48, 60);
      else if (n.job === 'lumberjack' && !full) {
        // Mask out any decorative tree baked on this tile before drawing the stump or sapling.
        g.rect(-16, -24, 32, 40).fill(0x4a7040);
        g.texture(tex, 0xffffff, -16, -16, 32, 32);
      } else if (n.job === 'miner') {
        g.texture(tex, 0xffffff, -20, -24, 40, 40);
        g.alpha = full ? 1 : 0.4;
      } else if (n.job === 'fisherman') {
        g.texture(tex, 0xffffff, -14, -14, 28, 28);
      } else g.texture(tex, 0xffffff, -16, -16, 32, 32);
    } else if (n.job === 'farmer') g.rect(-12, -9, 24, 4).rect(-12, -1, 24, 4).rect(-12, 7, 24, 4).fill(COLOR.farmer);
    else if (n.job === 'fisherman') g.circle(0, 0, 5).stroke({ width: 2, color: 0xdff3fa });
    else g.circle(0, 0, full ? (n.job === 'miner' ? 7 : 12) : 4).fill(full ? (n.job === 'miner' ? 0x55524c : 0x1f4a2a) : 0x8a6a42);
    const off = n.job === 'fisherman' ? waterOffset(n.x, n.y) : { dx: 0, dy: 0 };
    g.position.set((n.x + off.dx + 0.5) * TILE, (n.y + off.dy + 0.5) * TILE);
    const idx = Math.min(world.children.length, 2);
    world.addChildAt(g, idx);
    marks[i] = { g, state };
  });
  const drawRoads = (roads: number[]) => {
    if (!roads || roads.length === roadKey) return;
    roadKey = roads.length;
    roadLayer.clear();
    for (const k of roads) {
      const x = (k % SIZE) * TILE, y = Math.floor(k / SIZE) * TILE;
      roadLayer.rect(x + 6, y + 6, TILE - 12, TILE - 12).fill({ color: 0x9c8258, alpha: 0.72 });
    }
  };
  const drawDisaster = (d: Disaster | null) => {
    disasterGfx.clear();
    if (!d) return;
    const x = (d.x + 1.5) * TILE, y = (d.y + 1.5) * TILE;
    const color = d.kind === 'fire' ? 0xff5a2a : d.kind === 'flood' ? 0x3b8ed0 : 0x8cc63f;
    const pulse = 0.25 + 0.15 * Math.sin(performance.now() / 220);
    disasterGfx.circle(x, y, TILE * 3.2).fill({ color, alpha: d.state === 'warning' ? 0.14 : pulse })
      .stroke({ width: 3, color, alpha: 0.85 });
  };
  const houses: { g: Container; key: string }[] = [];
  const drawBuildings = (list: Building[]) => {
    while (houses.length > list.length) houses.pop()!.g.destroy({ children: true });
    list.forEach((b, i) => {
      const stage = !b.site ? b.type : b.site.done === 0 ? 'foundation' : 'frame';
      const key = `${b.x},${b.y},${stage},${b.level ?? 1}`;
      if (houses[i]?.key === key) return;
      houses[i]?.g.destroy({ children: true });
      const box = new Container(), w = b.w * TILE, h = b.h * TILE;
      box.position.set(b.x * TILE, b.y * TILE);
      const tex = art[!b.site ? `building.${b.type}` : `construction.${stage}`];
      if (tex) box.addChild(Object.assign(new Sprite(tex), { width: w, height: h }));
      else {
        const g = new Graphics().rect(0, 0, w, h)
          .fill({ color: b.type === 'house' ? 0xb5543c : 0x6b4a32, alpha: !b.site ? 1 : stage === 'frame' ? 0.55 : 0.15 })
          .stroke({ width: 3, color: 0x2a1d14 });
        box.addChild(g, new Text({ text: stage, style: { fontSize: 16, fill: 0xf2ead3 } }));
      }
      if (!b.site && (b.level ?? 1) >= 2) {
        box.addChild(new Text({ text: '★★', style: { fontSize: 11, fill: 0xf7d154 } }));
      }
      world.addChild(box);
      houses[i] = { g: box, key };
    });
  };
  const panelOffset = () => {
    const side = document.getElementById('side');
    return side && !side.classList.contains('closed') && innerWidth > 700 ? side.offsetWidth / 2 : 0;
  };
  const drawMap = (map: Uint8Array, buildings: Building[], roads: number[] = [], lumberNodes: { x: number; y: number }[] = []) => {
    curMap = map;
    houses.length = 0;
    dots.clear();
    critters.clear();
    marks.length = 0;
    roadKey = -1;
    world.removeChildren().forEach(ch => { if (ch !== roadLayer && ch !== disasterGfx) ch.destroy(); });
    world.addChild(paintGround(map, textures, drawn, lumberNodes, art['vegetation.tree']));
    world.addChild(roadLayer);
    drawRoads(roads);
    drawBuildings(buildings);
    world.addChild(disasterGfx);
    const home = buildings[0];
    world.scale.set(1);
    world.position.set(innerWidth / 2 - panelOffset() - home.x * TILE, innerHeight / 2 - home.y * TILE);
  };
  const drawCitizens = (list: Citizen[]) => {
    for (const z of list) {
      const x = (z.x + 0.5) * TILE, y = (z.y + 0.5) * TILE;
      let d = dots.get(z.id);
      if (!d) {
        const g = new Sprite(people.none[0]);
        g.anchor.set(0.5, 0.7);
        g.position.set(x, y);
        world.addChild(g);
        dots.set(z.id, d = { g, x, y, job: 'none', child: false, face: 1 });
      }
      d.x = x; d.y = y; d.job = z.job ?? 'none'; d.child = z.age < 16;
      const asleep = z.goal === 'SLEEP' && !z.path.length;
      d.g.visible = z.alive && !(asleep && z.home !== null); // indoors
      d.g.alpha = z.goal === 'SLEEP' && !z.path.length ? 0.45 : 1;
    }
  };
  const focus = (p: { x: number; y: number }) => {
    world.scale.set(Math.max(world.scale.x, 1));
    const s = world.scale.x;
    world.position.set(innerWidth / 2 - panelOffset() - p.x * TILE * s, innerHeight / 2 - p.y * TILE * s);
  };
  const getViewport = () => {
    const s = world.scale.x;
    return {
      x: -world.x / (TILE * s),
      y: -world.y / (TILE * s),
      w: innerWidth / (TILE * s),
      h: innerHeight / (TILE * s),
    };
  };
  const drawAnimals = (list: Animal[]) => {
    const seen = new Set<number>();
    for (const a of list) {
      seen.add(a.id);
      const x = (a.x + 0.5) * TILE, y = (a.y + 0.5) * TILE;
      let c = critters.get(a.id);
      if (!c) {
        const tex = art[`animal.${a.kind}`] ?? drawn[`animal.${a.kind}`];
        const g = new Sprite(tex);
        g.anchor.set(0.5, 0.75);
        g.position.set(x, y);
        world.addChild(g);
        critters.set(a.id, c = { g, x, y, kind: a.kind, face: 1 });
      }
      c.x = x; c.y = y; c.g.visible = a.alive;
    }
    for (const [id, c] of critters) {
      if (!seen.has(id)) { c.g.destroy(); critters.delete(id); }
    }
  };
  return { focus, drawMap, drawCitizens, drawAnimals, drawNodes, drawBuildings, drawRoads, drawDisaster, getViewport };
}
