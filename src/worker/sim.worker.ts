import { createSim, step, type Sim } from '../sim/sim';
import {
  issue, cancelDecree, setTax, court, appointOfficial, dismissOfficial, auditTreasurer, setLaw,
  setJobDecree, resetJobDecrees,
} from '../sim/government';
import { serialize, deserialize } from '../sim/save';
import { chooseHeir, setSuccessionLaw } from '../sim/dynasty';
import { answer, prepareDisaster } from '../sim/society';
import { deal, setArmy, setPosture } from '../sim/realm';
import { upgradeBuilding } from '../sim/build';
import { marketBuy } from '../sim/economy';
import { choose } from '../sim/events';
import { DAY, TICKS_PER_SECOND } from '../sim/clock';
import type { Command, FromSim, Speed } from '../shared/types';

let sim = createSim(1), speed: Speed = 1, acc = 0, last = performance.now();
const send = (m: FromSim) => postMessage(m);
const save = (slot: string) => send({ type: 'SAVE_DATA', slot, data: serialize(sim) });
function use(next: Sim) {
  sim = next; acc = 0;
  send({
    type: 'MAP', seed: sim.seed, map: sim.map, buildings: sim.buildings, roads: sim.roads,
    nodes: sim.nodes.filter(n => n.job === 'lumberjack' || n.job === 'miner').map(n => ({ x: n.x, y: n.y })),
  });
}

/** One handler per command; the compiler reports any that is missing. */
const handlers: { [K in Command['type']]: (c: Extract<Command, { type: K }>) => void } = {
  NEW: c => use(createSim(c.seed, c.population, c.mode, c.difficulty)),
  LOAD: c => {
    try { use(deserialize(c.data)); }
    catch (e) { send({ type: 'ERROR', text: (e as Error).message }); }
  },
  SAVE: c => save(c.slot),
  SET_SPEED: c => { speed = c.speed; },
  DECREE: c => issue(sim, c.kind, c.budget, c.priority),
  CANCEL: c => cancelDecree(sim, c.kind),
  JOB_DECREE: c => setJobDecree(sim, c.job, c.delta),
  RESET_JOB_DECREES: () => resetJobDecrees(sim),
  TAX: c => setTax(sim, c.rate),
  ANSWER: c => answer(sim, c.key, c.accept),
  CHOOSE: c => choose(sim, c.index),
  HEIR: c => chooseHeir(sim, c.index),
  SUCCESSION_LAW: c => setSuccessionLaw(sim, c.law),
  APPOINT: c => appointOfficial(sim, c.office, c.citizenId),
  DISMISS: c => dismissOfficial(sim, c.office),
  AUDIT: () => auditTreasurer(sim),
  LAW: c => setLaw(sim, c.patch),
  UPGRADE: c => upgradeBuilding(sim, c.buildingIndex),
  MARKET_BUY: c => marketBuy(sim, c.good, c.qty),
  PREPARE_DISASTER: () => prepareDisaster(sim),
  SANDBOX_GIFT: c => {
    if (sim.mode !== 'sandbox') return;
    if (c.good && c.qty) { sim.stock[c.good] = (sim.stock[c.good] ?? 0) + c.qty; sim.produced[c.good] = (sim.produced[c.good] ?? 0) + c.qty; }
    if (c.coins) sim.treasury.coins += c.coins;
    sim.log.unshift({ id: ++sim.noteId, tick: sim.tick, text: `[Sandbox] Granted ${c.qty ? `${c.qty} ${c.good}` : `${c.coins} coins`}` });
  },
  DEAL: c => deal(sim, c.deal, c.id),
  ARMY: c => setArmy(sim, c.size),
  POSTURE: c => setPosture(sim, c.posture),
};
onmessage = ({ data }: MessageEvent<Command>) => (handlers[data.type] as (c: Command) => void)(data);

function report() {
  send({
    type: 'CLOCK', tick: sim.tick, speed, citizens: sim.citizens, stock: sim.stock,
    marketStock: sim.marketStock ?? { food: 0, wood: 0, stone: 0, tools: 0, wool: 0, clothes: 0 },
    pantries: sim.pantries ?? {}, roads: sim.roads ?? [],
    nodes: sim.nodes, animals: sim.animals ?? [], buildings: sim.buildings, treasury: sim.treasury.coins,
    foodPrice: sim.price.food, toolPrice: sim.price.tools ?? 12,
    clothesPrice: sim.price.clothes ?? 14, woolPrice: sim.price.wool ?? 5,
    court: court(sim), log: sim.log, alerts: sim.alerts,
  });
}

setInterval(() => {
  const now = performance.now();
  // Cap the step so a sleeping tab does not jump ahead.
  acc += (Math.min(now - last, 250) / 1000) * TICKS_PER_SECOND * speed;
  last = now;
  const t0 = performance.now();
  let steps = 0;
  for (; acc >= 1; acc--) {
    step(sim); steps++;
    if (sim.tick % DAY === 0) save(`auto${(sim.tick / DAY) % 3}`);
  }
  if (steps) sim.lastTickMs = Number(((performance.now() - t0) / steps).toFixed(3));
  report();
}, 100);
