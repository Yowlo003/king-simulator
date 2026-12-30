import { h, render } from 'preact';
import { factors } from '../shared/happiness';
import { date } from '../sim/clock';
import { showToast } from './toast';
import type {
  Animal, ArmyPosture, Building, Citizen, Command, Deal, DecreeKind, DecreePriority,
  FromSim, HistoryPoint, Kingdom, Node, Office, Pos, SuccessionLaw, TheftPenalty,
} from '../shared/types';
type Props = {
  who?: Citizen; animal?: Animal; building: Building | null; buildingIndex: number; node: Node | null;
  data: Extract<FromSim, { type: 'CLOCK' }>; send: (c: Command) => void;
  pick: (id: number) => void; go: (p: Pos) => void; close: () => void;
};
const TABS = ['Dashboard', 'Citizens', 'Government', 'Realm', 'History'] as const;
let asked = '';
let query = '', only = 'all';
let tab: (typeof TABS)[number] = 'Citizens', open = true, shown = '', armed = '', armedAt = 0, guide = true;
let decreeBudget = 200;
let decreePriority: DecreePriority = 'normal';
let appointingOffice: Office | null = null;
let dismissedAlerts = new Set<string>();
try { guide = !localStorage.getItem('guide-seen'); } catch { /* storage unavailable */ }
const hideGuide = () => { guide = false; try { localStorage.setItem('guide-seen', '1'); } catch { /* ignore */ } };

const sparkline = (pts: HistoryPoint[], pick: (p: HistoryPoint) => number, color: string, label: string, unit = '') => {
  const latest = pts.length ? pick(pts[pts.length - 1]) : 0;
  if (pts.length < 2) {
    return h('div', { class: 'chart-box' },
      h('div', { class: 'chart-head' }, h('span', null, label), h('strong', null, `${latest}${unit}`)),
      h('small', null, 'Tracking starts on day 2…'));
  }
  const vals = pts.map(pick);
  const min = Math.min(...vals), max = Math.max(...vals), span = Math.max(1, max - min);
  const w = 240, hh = 36;
  const coords = vals.map((v, i) => `${((i / (vals.length - 1)) * w).toFixed(1)},${(hh - 3 - ((v - min) / span) * (hh - 6)).toFixed(1)}`).join(' ');
  const area = `0,${hh} ${coords} ${w},${hh}`;
  return h('div', { class: 'chart-box' },
    h('div', { class: 'chart-head' }, h('span', null, label), h('strong', null, `${latest}${unit}`)),
    h('svg', { viewBox: `0 0 ${w} ${hh}`, width: '100%', height: hh },
      h('polygon', { points: area, fill: color, 'fill-opacity': '0.18' }),
      h('polyline', { points: coords, fill: 'none', stroke: color, 'stroke-width': '2' })),
    h('small', null, `min ${min}${unit} · max ${max}${unit}`));
};

export function drawPanel({ who, animal, building, buildingIndex, node, data, send, pick, go, close }: Props) {
  const { court, citizens, stock } = data;
  const living = citizens.filter(c => c.alive);
  const livingAnimals = (data.animals ?? []).filter(a => a.alive);
  const selection = who ? `c${who.id}` : animal ? `a${animal.id}` : building ? `b${building.x},${building.y}` : node ? `n${node.x},${node.y}` : '';
  if (selection && selection !== shown) { tab = 'Citizens'; open = true; }
  shown = selection;
  const event = court.event;
  if (event && event.key !== asked) open = true;
  asked = event?.key ?? '';
  if (armed && Date.now() - armedAt > 4000) armed = '';
  const line = (text: string) => h('div', null, text);
  const title = (text: string) => h('h3', null, text);
  /** A button that says why it cannot be used. */
  const act = (label: string, cmd: Command, why = '', tip = '') => h('div', null,
    h('button', { disabled: !!why, title: why || tip, onClick: () => send(cmd) }, label), why && h('small', null, why));
  const sure = (key: string, label: string, warning: string, cmd: Command) => h('button', {
    title: warning, class: armed === key ? 'danger' : '',
    onClick: () => { if (armed === key) { armed = ''; send(cmd); } else { armed = key; armedAt = Date.now(); } },
  }, armed === key ? `${warning} Click again.` : label);
  const bar = (label: string, v: number) => h('div', null, h('meter', { min: 0, max: 1000, value: v }), ` ${label} ${v / 10 | 0}%`);
  const roleOf = (z: Citizen) => z.age < 16 ? 'child' : z.job ?? 'unemployed';
  const classOf = (z: Citizen) => court.officialList.some(o => o.id === z.id) ? 'noble'
    : z.coins >= 30 ? 'wealthy' : z.coins < data.foodPrice ? 'poor' : 'common';
  const person = (z: Citizen) => h('button', { key: z.id, onClick: () => pick(z.id) },
    `${z.name}, ${roleOf(z)}`,
    h('small', null, `😊 ${z.happiness / 10 | 0}% · ${z.coins}c · ${classOf(z)}${z.toolDays ? ' · ⚒' : ''}${z.clothesDays ? ' · 🧥' : ''}`));
  const demands = court.factions.filter(f => f.days > 0);
  // Clear dismissed flags for resolved alerts.
  for (const k of [...dismissedAlerts]) if (!data.alerts.some(a => a.key === k)) dismissedAlerts.delete(k);

  const dashboardTab = () => {
    const totals = court.report.treasuryTotals ?? {};
    const ins = Object.entries(totals).filter(([k]) => k.startsWith('in:')).sort((a, b) => b[1] - a[1]);
    const outs = Object.entries(totals).filter(([k]) => k.startsWith('out:')).sort((a, b) => b[1] - a[1]);
    const totalIn = ins.reduce((n, [, v]) => n + v, 0);
    const totalOut = outs.reduce((n, [, v]) => n + v, 0);
    const stage = court.realm.stageInfo;
    return [
      title(`Kingdom Dashboard (${court.mode} · ${court.difficulty})`),
      sparkline(court.series, p => p.pop, '#6fc3df', 'Population'),
      sparkline(court.series, p => p.food, '#e3c04a', 'Food reserve'),
      sparkline(court.series, p => p.treasury, '#b8923f', 'Treasury', 'c'),
      sparkline(court.series, p => p.happiness, '#62c370', 'Happiness', '%'),
      stage && h('div', { class: 'guide' },
        title(`Stage: ${stage.stage}`),
        stage.next ? line(`Next: ${stage.next}${stage.metDays ? ` (held ${stage.metDays}d)` : ''}`) : line('Highest stage reached!'),
        ...stage.unmet.map(u => h('small', null, `○ ${u}`)),
        stage.failDays > 0 ? h('small', null, `Warning: failing requirements for ${stage.failDays}/40 days`) : null),
      title('Council Report'),
      line(`Est. food: ${court.report.estimatedFood} · Est. wood: ${court.report.estimatedWood}`),
      line(`Wildlife: ${livingAnimals.filter(a => a.kind !== 'sheep' && a.kind !== 'cow').length} (${livingAnimals.filter(a => a.kind === 'deer').length} deer, ${livingAnimals.filter(a => a.kind === 'rabbit').length} rabbits, ${livingAnimals.filter(a => a.kind === 'boar').length} boars, ${livingAnimals.filter(a => a.kind === 'wolf').length} wolves)`),
      line(`Livestock: ${livingAnimals.filter(a => a.kind === 'sheep' || a.kind === 'cow').length} (${livingAnimals.filter(a => a.kind === 'sheep').length} sheep, ${livingAnimals.filter(a => a.kind === 'cow').length} cows)`),
      h('small', null, `Report delay: ${court.report.delayDays}d · Accuracy ±${court.report.errorPct}%`),
      title(`Treasury Ledger (+${totalIn} / -${totalOut})`),
      h('div', { class: 'ledger-grid' },
        h('div', null, h('strong', null, 'Income'),
          ...(ins.length ? ins.map(([k, v]) => h('div', null, `${k.slice(3)}: +${v}`)) : [h('small', null, 'None yet')])),
        h('div', null, h('strong', null, 'Expense'),
          ...(outs.length ? outs.map(([k, v]) => h('div', null, `${k.slice(4)}: -${v}`)) : [h('small', null, 'None yet')]))),
      court.mode === 'sandbox' ? h('div', { class: 'guide' },
        title('Sandbox Tools'),
        h('div', { class: 'chips' },
          h('button', { onClick: () => send({ type: 'SANDBOX_GIFT', coins: 200 }) }, '+200c'),
          h('button', { onClick: () => send({ type: 'SANDBOX_GIFT', good: 'food', qty: 100 }) }, '+100 food'),
          h('button', { onClick: () => send({ type: 'SANDBOX_GIFT', good: 'wood', qty: 20 }) }, '+20 wood'),
          h('button', { onClick: () => send({ type: 'SANDBOX_GIFT', good: 'stone', qty: 15 }) }, '+15 stone'))) : null,
    ];
  };

  const citizenTab = () => {
    if (who) {
      const home = who.home !== null ? data.buildings[who.home] : null;
      const pantry = who.home !== null ? (data.pantries?.[who.home] ?? 0) : 0;
      const children = citizens.filter(c => c.parents.includes(who.id));
      const parents = who.parents.map(pid => citizens[pid]).filter(Boolean);
      const recent = data.log.filter(n => n.who === who.id || n.text.startsWith(`${who.name} `)).slice(0, 4);
      return [
        h('button', { onClick: close }, 'Back to list (Esc)'),
        title(`${who.name}, ${roleOf(who)}${who.alive ? '' : ' (dead)'}`),
        line(who.alive ? who.reason : 'No longer living'),
        bar('food', who.hunger), bar('rest', who.energy), bar('health', who.health), bar('happiness', who.happiness),
        line(`Age ${who.age} · ${classOf(who)} · ${who.coins} coins`),
        line(`Skill ${Math.min(100, who.xp / 10 | 0)} · Education: ${who.education ?? 'none'}${who.toolDays ? ` · Tool (${who.toolDays}d)` : ''}${who.clothesDays ? ` · Clothes (${who.clothesDays}d)` : ' · Unclothed'}${who.job === 'soldier' ? ` · Training: ${who.training ?? 0}%` : ''}`),
        line(`Home: ${home ? `${home.type} (pantry ${pantry})` : 'Homeless'} · Thefts: ${who.thefts}`),
        title('Relationships'),
        line(who.spouse === null ? 'Single' : `Spouse: ${citizens[who.spouse]?.name ?? 'unknown'}`),
        parents.length ? line(`Parents: ${parents.map(p => p.name).join(', ')}`) : null,
        children.length ? line(`Children: ${children.map(c => c.name).join(', ')}`) : null,
        title('Why they feel this way'), line('Starting point: +50'),
        ...factors(who, court.tax, court.laws, date(data.tick).season).map(([label, v]) => line(`${label}: ${v > 0 ? '+' : ''}${v / 10}`)),
        recent.length ? title('Recent events') : null,
        ...recent.map(n => h('small', null, `Y${date(n.tick).year} ${date(n.tick).season} ${date(n.tick).day}: ${n.text}`)),
      ];
    }
    if (animal) {
      const holder = animal.holder !== null ? citizens[animal.holder] : null;
      const cap = animal.kind[0].toUpperCase() + animal.kind.slice(1);
      const domestic = animal.kind === 'sheep' || animal.kind === 'cow';
      const predator = animal.kind === 'wolf';
      const kindLabel = domestic ? 'livestock' : predator ? 'predator' : 'wildlife';
      return [
        h('button', { onClick: close }, 'Back to list (Esc)'),
        title(`${cap} (${kindLabel})${animal.alive ? '' : ' (dead)'}`),
        line(animal.alive ? `State: ${animal.state}` : 'No longer living'),
        line(`Location: (${animal.x}, ${animal.y}) · Home: (${animal.homeX}, ${animal.homeY})`),
        line(domestic ? `Yield per tend: ${animal.food} food (renewable)` : `Food yield: ${animal.food}`),
        predator ? line('Deterred by guards, soldiers, and hunters') : null,
        holder ? line(`${domestic ? 'Tended by' : 'Tracked by'}: ${holder.name}`) : line(domestic ? 'Not currently tended' : 'Not being hunted'),
      ];
    }
    if (building) {
      const residents = living.filter(z => z.home === buildingIndex);
      const canUpgrade = !building.site && (building.level ?? 1) < 2 && ['house', 'warehouse', 'workshop', 'granary', 'farm', 'mine', 'forester_lodge', 'hunting_lodge', 'pasture', 'sheep_farm', 'tailor_workshop', 'mason'].includes(building.type);
      const upCost = 10 * 3 + 5 * 5;
      const label = building.type.replace(/_/g, ' ');
      const mStock = data.marketStock;
      const woolP = data.woolPrice ?? 5, toolP = data.toolPrice ?? 12, clothP = data.clothesPrice ?? 14;
      return [
        h('button', { onClick: close }, 'Back to list (Esc)'),
        title(building.site ? `${label} under construction` : `${label} (Lv.${building.level ?? 1})`),
        building.site ? line(`Wood ${building.site.wood}, Stone ${building.site.stone}, Done ${Math.round(building.site.done / 6)}%`) : null,
        canUpgrade ? act(`Upgrade to Lv.2 (10w 5s)`, { type: 'UPGRADE', buildingIndex },
          stock.wood < 10 || stock.stone < 5 || data.treasury < upCost ? 'Need 10 wood, 5 stone & coins' : '',
          'Houses +2 beds · warehouse +200 food cap · farm/mine +35% output') : null,
        ...(building.type === 'warehouse'
          ? [line(`Food ${stock.food}, Wood ${stock.wood}, Stone ${stock.stone}, Wool ${stock.wool ?? 0}`),
            h('small', null, `Market stores Tools (${mStock?.tools ?? 0}) & Clothes (${mStock?.clothes ?? 0})`)]
          : building.type === 'market'
            ? [
              title('Market Storage'),
              line(`Tools: ${mStock?.tools ?? 0} (${toolP}c each)`),
              line(`Clothes: ${mStock?.clothes ?? 0} (${clothP}c each)`),
              line(`Warehouse Wool: ${stock.wool ?? 0} (${woolP}c each)`),
              h('small', null, 'Citizens buy tools & clothes here; crafters & tailors sell their goods into market storage.'),
              act(`Buy 5 wool (${woolP * 5}c)`, { type: 'MARKET_BUY', good: 'wool', qty: 5 }, data.treasury < woolP * 5 ? 'Not enough coins' : ''),
              act(`Stock 2 tools (${toolP * 2}c)`, { type: 'MARKET_BUY', good: 'tools', qty: 2 }, data.treasury < toolP * 2 ? 'Not enough coins' : ''),
              act(`Stock 2 clothes (${clothP * 2}c)`, { type: 'MARKET_BUY', good: 'clothes', qty: 2 }, data.treasury < clothP * 2 ? 'Not enough coins' : ''),
              ...living.filter(z => z.job === 'merchant').map(person),
            ]
          : building.type === 'house'
            ? [line(`Beds: ${residents.length}/${(building.level ?? 1) >= 2 ? 6 : 4} · Pantry: ${data.pantries?.[buildingIndex] ?? 0}`), ...residents.map(person)]
            : building.type === 'farm'
              ? [line(`Output bonus: +${(building.level ?? 1) >= 2 ? 35 : 20}% · +${(building.level ?? 1) >= 2 ? 5 : 3} farmer slots`), ...living.filter(z => z.job === 'farmer').map(person)]
              : building.type === 'mine'
                ? [line(`Unlimited stone source · +${(building.level ?? 1) >= 2 ? 35 : 20}% speed · +${(building.level ?? 1) >= 2 ? 3 : 2} quarrier & +${(building.level ?? 1) >= 2 ? 3 : 2} miner slots`), ...living.filter(z => z.job === 'quarrier' || z.job === 'miner').map(person)]
                : building.type === 'forester_lodge'
                ? [line(`Planting speed: +${(building.level ?? 1) >= 2 ? 45 : 25}% · +${(building.level ?? 1) >= 2 ? 2 : 1} forester slots`), ...living.filter(z => z.job === 'forester').map(person)]
              : building.type === 'hunting_lodge'
                ? [line(`Hunts deer (3), boars (4), rabbits (1), wolves (2) · ${(building.level ?? 1) >= 2 ? '3' : '2'} hunter slots`), ...living.filter(z => z.job === 'hunter').map(person)]
              : building.type === 'pasture'
                ? [line(`Herd cap: ${(building.level ?? 1) >= 2 ? '6 sheep, 4 cows' : '4 sheep, 2 cows'} · Sheep give meat & wool`), ...living.filter(z => z.job === 'shepherd').map(person)]
              : building.type === 'sheep_farm'
                ? [line(`Produces wool & meat (food) · Sheep cap: ${(building.level ?? 1) >= 2 ? 9 : 6} · +${(building.level ?? 1) >= 2 ? 2 : 1} shepherd slots`), ...living.filter(z => z.job === 'shepherd').map(person)]
              : building.type === 'tailor_workshop'
                ? [line(`Turns 2 wool into 1 clothes for the market · ${(building.level ?? 1) >= 2 ? '3' : '2'} tailor slots`), ...living.filter(z => z.job === 'tailor').map(person)]
              : building.type === 'mason'
                ? [line(`Construction speed: +${(building.level ?? 1) >= 2 ? 45 : 25}% · ${((building.level ?? 1) >= 2 ? 3 : 2)} mason slots`), ...living.filter(z => z.job === 'mason').map(person)]
              : building.type === 'training_ground'
                  ? [line('Trains recruits faster (+20% per drill session).'), ...living.filter(z => z.job === 'soldier').map(person)]
                  : [line(`Civic building at (${building.x}, ${building.y})`)]),
      ];
    }
    if (node) {
      const isTree = node.job === 'lumberjack';
      const status = isTree
        ? (node.amount > 0 ? 'Full tree' : node.regrowAt > 0 ? 'Growing sapling' : 'Cut stump (needs a forester)')
        : null;
      return [
        h('button', { onClick: close }, 'Back to list (Esc)'),
        title(`Resource: ${node.job}`),
        line(`Location: (${node.x}, ${node.y})`),
        status ? line(`Status: ${status}`) : null,
        line(`Remaining: ${node.amount}`),
        node.regrowAt > 0 ? line(`${isTree ? 'Matures' : 'Regrows'} on Y${date(node.regrowAt).year} ${date(node.regrowAt).season} ${date(node.regrowAt).day}`) : null,
      ];
    }
    return [
      title(`Citizens (${living.length})`),
      h('input', { type: 'search', placeholder: 'Search name or job', value: query, onInput: (e: Event) => { query = (e.target as HTMLInputElement).value; } }),
      h('div', { class: 'chips' }, ...['all', 'unhappy', 'broke', 'jobless', 'kids'].map(f =>
        h('button', { 'aria-pressed': only === f, onClick: () => { only = f; } }, f))),
      ...living.filter(z => `${z.name} ${roleOf(z)}`.toLowerCase().includes(query.toLowerCase())
        && (only === 'all' ? true
          : only === 'kids' ? z.age < 16
          : only === 'unhappy' ? z.happiness < 450
          : z.age >= 16 && (only === 'broke' ? z.coins < data.foodPrice : !z.job)))
        .map(person),
    ];
  };

  const decree = (kind: DecreeKind, name: string, done: string) => {
    const d = court.decrees.find(o => o.kind === kind);
    const running = d && ['Evaluating', 'Active', 'Blocked'].includes(d.state);
    return h('div', null,
      running ? act(`Cancel ${name}`, { type: 'CANCEL', kind }, '', 'Unspent coins return to the treasury')
        : act(`${name} (${decreeBudget}c, ${decreePriority})`, { type: 'DECREE', kind, budget: decreeBudget, priority: decreePriority },
          done || (data.treasury < decreeBudget ? `The treasury has less than ${decreeBudget}` : '')),
      d && h('small', null, `${d.state}, ${d.progress}% · escrow ${d.escrow.coins}c. ${d.reason}.`));
  };
  const answer = (key: string) => key === 'taxes' ? 'lower tax to 10%' : key === 'housing' ? 'order more houses' : 'pay each 10 coins';
  const wait = court.taxWait ? `Wait ${court.taxWait} more day(s)` : '';
  const governTab = () => [
    court.disaster ? h('div', { class: 'guide alert' },
      title(`Disaster: ${court.disaster.kind} (${court.disaster.state})`),
      line(`${court.disaster.daysLeft} day(s) remaining · Severity ${court.disaster.severity}`),
      court.disaster.prepared ? h('small', null, '✓ Preparations complete')
        : act('Prepare response (40 coins)', { type: 'PREPARE_DISASTER' }, data.treasury < 40 ? 'Not enough coins' : '', 'Reduces damage')) : null,
    demands.length ? title('Demands') : null,
    ...demands.map(f => h('div', null, line(`${f.size} people want action on ${f.key}.`),
      act(`Grant: ${answer(f.key)}`, { type: 'ANSWER', key: f.key, accept: true }),
      act('Refuse', { type: 'ANSWER', key: f.key, accept: false }, '', 'Those people become less happy'))),
    title(`Goals ${court.goals.filter(o => o.done).length} of ${court.goals.length}`),
    ...court.goals.map(o => h('div', null,
      line(`${o.done ? '✓' : '○'} ${o.text}`),
      h('small', null, `Reward: ${o.reward}`))),
    title('Decrees'),
    h('div', { class: 'chips' },
      ...[100, 200, 350].map(b => h('button', { 'aria-pressed': decreeBudget === b, onClick: () => { decreeBudget = b; } }, `${b}c`)),
      ...(['normal', 'high'] as DecreePriority[]).map(p => h('button', { 'aria-pressed': decreePriority === p, onClick: () => { decreePriority = p; } }, p))),
    decree('housing', 'Improve housing', living.every(c => c.home !== null) ? 'Everyone already has a home' : ''),
    decree('food', 'Increase food', stock.food >= living.length * 24 ? 'There is already 8 days of food' : ''),
    title('Job Decrees (Extra Workers)'),
    h('small', null, 'Add or remove royal bonus worker slots for any job (0 to +10).'),
    court.jobDecrees?.some(j => j.bonus > 0)
      ? h('button', { onClick: () => { send({ type: 'RESET_JOB_DECREES' }); showToast('Cleared extra job worker decrees'); } }, 'Reset all job decrees')
      : null,
    h('div', { class: 'job-decree-list' },
      ...(court.jobDecrees ?? []).map(j => {
        const name = j.job[0].toUpperCase() + j.job.slice(1);
        const needText = j.missingBuilding ? `needs ${j.missingBuilding.replace(/_/g, ' ')}` : '';
        return h('div', { key: j.job, class: 'job-decree-row' },
          h('span', { class: 'job-decree-name', title: needText || `${name}: ${j.assigned} working of ${j.totalSlots} slots (${j.baseSlots} base${j.bonus ? ` + ${j.bonus} decreed` : ''})` },
            name, needText ? h('small', null, `(${needText})`) : null),
          h('span', { class: 'job-decree-count' }, `${j.assigned}/${j.totalSlots}${j.bonus ? ` (+${j.bonus})` : ''}`),
          h('span', { class: 'job-decree-btns' },
            h('button', {
              disabled: j.bonus <= 0,
              title: j.bonus > 0 ? `Remove 1 decreed ${j.job} slot` : 'No extra slots decreed',
              onClick: () => { send({ type: 'JOB_DECREE', job: j.job, delta: -1 }); },
            }, '−'),
            h('button', {
              disabled: j.bonus >= 10 || !!j.missingBuilding,
              title: j.missingBuilding ? `Build a ${j.missingBuilding.replace(/_/g, ' ')} first` : j.bonus >= 10 ? 'Max +10 extra slots' : `Decree +1 extra ${j.job} slot`,
              onClick: () => { send({ type: 'JOB_DECREE', job: j.job, delta: 1 }); },
            }, '+')));
      })),
    title(`Income tax ${court.tax}%`),
    line('Higher tax fills the treasury but lowers happiness. Changes every 5 days.'),
    h('div', { class: 'chips' },
      act('−5%', { type: 'TAX', rate: court.tax - 5 }, court.tax <= 0 ? 'Min 0%' : wait),
      act('+5%', { type: 'TAX', rate: court.tax + 5 }, court.tax >= 40 ? 'Max 40%' : wait)),
    title('Laws'),
    h('div', { class: 'chips' },
      h('span', null, `Food tax ${court.laws.foodTax}%`),
      ...[0, 5, 10].map(v => h('button', { 'aria-pressed': court.laws.foodTax === v, onClick: () => send({ type: 'LAW', patch: { foodTax: v } }) }, `${v}%`))),
    h('div', { class: 'chips' },
      h('button', { 'aria-pressed': court.laws.rationing, onClick: () => send({ type: 'LAW', patch: { rationing: !court.laws.rationing } }) }, 'Rationing'),
      h('button', { 'aria-pressed': court.laws.curfew, onClick: () => send({ type: 'LAW', patch: { curfew: !court.laws.curfew } }) }, 'Curfew'),
      h('button', { 'aria-pressed': court.laws.schooling, onClick: () => send({ type: 'LAW', patch: { schooling: !court.laws.schooling } }) }, 'Schooling')),
    h('div', { class: 'chips' },
      ...(['lenient', 'normal', 'harsh'] as TheftPenalty[]).map(p =>
        h('button', { 'aria-pressed': court.laws.theftPenalty === p, onClick: () => send({ type: 'LAW', patch: { theftPenalty: p } }) }, `Theft: ${p}`))),
    title('Royal Council'),
    ...court.officialList.map(o => {
      const office = o.office as Office;
      const isPicking = appointingOffice === office;
      return h('div', { key: office, class: 'council-card' },
        line(`${o.office[0].toUpperCase()}${o.office.slice(1)}: ${o.name} (${o.flaw})`),
        h('small', null, `Skill ${o.competenceKnown ? o.competenceMin : `${o.competenceMin}-${o.competenceMax}`} · Honesty ${o.honesty} · ${o.daysServed}d`),
        h('div', { class: 'chips' },
          h('button', {
            disabled: !court.candidates.length,
            title: court.candidates.length ? 'Replace with the best available citizen' : 'No other adult candidates',
            onClick: () => {
              send({ type: 'DISMISS', office });
              showToast(`Replacing ${office} ${o.name}…`);
            },
          }, 'Replace'),
          h('button', {
            'aria-pressed': isPicking,
            disabled: !court.candidates.length,
            onClick: () => { appointingOffice = isPicking ? null : office; },
          }, isPicking ? 'Close' : 'Appoint…'),
          office === 'treasurer' && h('button', {
            onClick: () => { send({ type: 'AUDIT' }); showToast(`Auditing ${o.name}'s books…`); },
          }, 'Audit')),
        isPicking && h('div', { class: 'candidate-list' },
          ...court.candidates.map(c => h('button', {
            key: c.id,
            onClick: () => {
              send({ type: 'APPOINT', office, citizenId: c.id });
              appointingOffice = null;
              showToast(`Appointed ${c.name} as ${office}`);
            },
          }, `${c.name} (${c.competenceMin}-${c.competenceMax}, ${c.flaw})`,
            h('small', null, c.job ? `Currently: ${c.job}` : 'Unemployed')))));
    }),
    title(`Monarch ${court.royal.name}, age ${court.royal.age}`),
    line(`Legitimacy: ${court.royal.legitimacy ?? 85}% · Law: ${court.royal.law ?? 'eldest'}`),
    h('div', { class: 'chips' },
      ...(['eldest', 'appointed', 'council'] as SuccessionLaw[]).map(law =>
        h('button', { 'aria-pressed': (court.royal.law ?? 'eldest') === law, onClick: () => send({ type: 'SUCCESSION_LAW', law }) }, law))),
    line(court.royal.heirs.length ? 'Choose an heir:' : 'There is no heir.'),
    ...court.royal.heirs.map((o, index) => h('button', {
      'aria-pressed': court.royal.chosen === index, onClick: () => send({ type: 'HEIR', index }),
    }, `${o.name}, ${o.age}`)),
  ];

  const kingdom = (k: Kingdom, id: number) => {
    const deal = (d: Deal): Command => ({ type: 'DEAL', deal: d, id });
    const cost = Math.ceil(data.foodPrice * 1.25) * 50;
    return h('div', { key: k.name }, title(`${k.name}: ${k.state} (${k.temperament ?? 'neutral'})`),
      line(`Relation ${k.relation} · Distrust ${k.distrust ?? 10} · Strength ${k.strength}`),
      k.lastRefusal ? h('small', null, `Last refusal: ${k.lastRefusal}`) : null,
      ...(k.state === 'war' ? [act('Offer peace (100 coins)', deal('peace'), data.treasury < 100 ? 'Not enough coins' : '')] : [
        act('Send gift (50 coins)', deal('gift'), data.treasury < 50 ? 'Not enough coins' : '', 'Raises relation by 15'),
        act(`Buy 50 food (${cost} coins)`, deal('import'), data.treasury < cost ? 'Not enough coins' : ''),
        k.state === 'peace' && act('Trade treaty', deal('treaty'), k.relation < 25 ? 'Needs relation 25 (send gifts)' : '', 'Sells spare goods every 5 days'),
        k.relation - 30 <= -30 ? sure(`i${id}`, 'Insult', 'This will start a war!', deal('insult'))
          : act('Insult', deal('insult'), '', 'Lowers relation by 30'),
        sure(`w${id}`, 'Declare war', `War with ${k.name}: you may lose coins and lives.`, deal('war')),
      ]));
  };
  const realmTab = () => {
    const ai = court.realm.armyInfo;
    return [
      line(`Your settlement: ${court.realm.stage}`),
      title('Army'),
      ai ? line(`General: ${ai.generalName} · Strength ${ai.strength} · Morale ${ai.morale}% · Gear ${ai.gear}%`) : null,
      ai ? line(`Enlisted: ${ai.size}/${ai.target} (${ai.trained} trained, ${ai.recruits} training)`) : null,
      ai && ai.size > 0 ? bar('training', ai.avgTraining * 10) : null,
      ai ? h('small', null, ai.hasTrainingGround
        ? '✓ Training ground ready (+20% per drill)'
        : ai.target > 0
          ? 'Builders will construct a training ground for faster drills.'
          : 'Raise soldiers to start recruiting and build a training ground.') : null,
      h('div', { class: 'chips' },
        ...[0, 3, 6].map(size => h('button', { 'aria-pressed': court.realm.army === size, onClick: () => send({ type: 'ARMY', size }) }, `${size} soldiers`))),
      h('div', { class: 'chips' },
        ...(['garrison', 'patrol', 'march'] as ArmyPosture[]).map(p =>
          h('button', { 'aria-pressed': (ai?.posture ?? 'garrison') === p, onClick: () => send({ type: 'POSTURE', posture: p }) }, p))),
      ...court.realm.kingdoms.map(kingdom),
    ];
  };

  const historyTab = () => data.log.slice(0, 50).map(n => {
    const d = date(n.tick);
    return h('button', { key: n.id, onClick: () => n.at && go(n.at) }, `Y${d.year} ${d.season} ${d.day}: ${n.text}`);
  });

  const root = document.getElementById('side')!;
  root.style.top = `${document.getElementById('hud')!.offsetHeight}px`;
  root.className = open ? '' : 'closed';
  render(h('div', null,
    h('nav', null,
      h('button', { onClick: () => { open = !open; }, title: 'Show or hide the panel', 'aria-label': open ? 'Collapse panel' : 'Expand panel' }, open ? '»' : '«'),
      ...(open ? TABS.map(t => h('button', {
        'aria-pressed': tab === t, onClick: () => { tab = t; if (t !== 'Citizens') close(); },
      }, t === 'Government' && demands.length ? `Gov •${demands.length}` : t === 'Dashboard' ? 'Stats' : t)) : []),
      open && h('button', { onClick: () => { guide = true; }, title: 'How to play', 'aria-label': 'How to play' }, '?')),
    open && guide && h('div', { class: 'guide' }, title('You rule, they work'),
      line('Citizens find jobs, eat, build and trade on their own.'),
      line('Watch the alerts below. Click one to see where it is.'),
      line('Act through Stats, Government and Realm tabs.'),
      line('Drag to move, scroll/pinch to zoom, Space to pause.'),
      h('button', { onClick: hideGuide }, 'Got it')),
    open && event && h('div', { class: 'guide' }, title(event.title), line(event.text),
      ...event.choices.map((c, index) => act(c.label, { type: 'CHOOSE', index }, data.treasury < c.cost ? 'Not enough coins' : '')),
      h('small', null, `Passes in ${event.days} day(s).`)),
    open && data.alerts.filter(a => !dismissedAlerts.has(a.key)).map(a =>
      h('div', { key: a.key, class: 'alert-row' },
        h('button', { class: `alert ${a.severity === 'critical' ? 'critical' : ''}`, onClick: () => go(a.at) },
          `${a.severity === 'critical' ? '⚠ ' : ''}${a.text}`),
        h('button', { class: 'alert-x', title: 'Dismiss', onClick: () => { dismissedAlerts.add(a.key); } }, '×'))),
    open && h('div', { key: tab }, ...(
      tab === 'Dashboard' ? dashboardTab()
      : tab === 'Citizens' ? citizenTab()
      : tab === 'Government' ? governTab()
      : tab === 'Realm' ? realmTab()
      : historyTab()
    )),
  ), root);
}
