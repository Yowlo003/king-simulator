export const SIZE = 128, TILE = 32;
export const TERRAIN = ['grass', 'water', 'forest', 'stone', 'fertile'] as const;
export type Speed = 0 | 1 | 3 | 10;
export type GameMode = 'kingdom' | 'spectator' | 'sandbox';
export type Difficulty = 'easy' | 'normal' | 'hard';
export type DecreeKind = 'housing' | 'food';
export type DecreePriority = 'normal' | 'high';
export type Decree = {
  kind: DecreeKind; escrow: { coins: number }; state: string; reason: string;
  progress: number; start: number; deadline: number; from: number;
  priority?: DecreePriority;
};
export type Office = 'governor' | 'treasurer' | 'general';
export type OfficialFlaw = 'diligent' | 'steady' | 'greedy' | 'careless' | 'popular' | 'harsh';
export type OfficialInfo = {
  office: Office; id: number; name: string;
  competenceMin: number; competenceMax: number; competenceKnown: boolean;
  honesty: number; flaw: OfficialFlaw; daysServed: number;
};
export type CandidateInfo = {
  id: number; name: string; competenceMin: number; competenceMax: number; flaw: OfficialFlaw; job: Job | null;
};
export type SuccessionLaw = 'eldest' | 'appointed' | 'council';
export type Royal = {
  name: string; age: number; reign: number; heirs: { name: string; age: number }[];
  chosen: number | null; born: number;
  law?: SuccessionLaw; legitimacy?: number;
};
export type Temperament = 'peaceful' | 'mercantile' | 'aggressive' | 'proud';
export type Kingdom = {
  name: string; strength: number; relation: number; state: 'peace' | 'treaty' | 'war';
  wallet: { coins: number };
  temperament?: Temperament; distrust?: number; lastRefusal?: string;
};
export type ArmyPosture = 'garrison' | 'patrol' | 'march';
export type ArmyInfo = {
  size: number; target: number; trained: number; recruits: number; avgTraining: number;
  hasTrainingGround: boolean;
  generalId: number | null; generalName: string; posture: ArmyPosture;
  morale: number; gear: number; strength: number;
};
export type StageInfo = {
  stage: string; next: string | null; unmet: string[]; metDays: number; failDays: number;
};
export type Realm = {
  army: number; stage: string; kingdoms: Kingdom[];
  armyInfo?: ArmyInfo; stageInfo?: StageInfo;
};
export type Deal = 'gift' | 'insult' | 'import' | 'treaty' | 'war' | 'peace';
export type TheftPenalty = 'lenient' | 'normal' | 'harsh';
export type Laws = {
  foodTax: number; rationing: boolean; curfew: boolean; schooling: boolean; theftPenalty: TheftPenalty;
};
export type DisasterKind = 'fire' | 'flood' | 'disease';
export type Disaster = {
  kind: DisasterKind; state: 'warning' | 'active' | 'recovering';
  x: number; y: number; severity: number; daysLeft: number; prepared: boolean;
};
export type HistoryPoint = {
  day: number; pop: number; food: number; treasury: number; happiness: number;
  wood: number; stone: number; tools: number; wool?: number; clothes?: number;
};
export type CouncilReport = {
  delayDays: number; errorPct: number; estimatedFood: number; estimatedWood: number;
  treasuryTotals: Record<string, number>;
};
export type JobSlotInfo = {
  job: Job; assigned: number; baseSlots: number; bonus: number; totalSlots: number; missingBuilding?: string;
};
export type Court = {
  tax: number; happiness: number; officials: string;
  officialList: OfficialInfo[]; candidates: CandidateInfo[];
  laws: Laws; report: CouncilReport;
  goals: { text: string; done: boolean; reward: string }[];
  event: { key: string; title: string; text: string; days: number; choices: { label: string; cost: number }[] } | null;
  taxWait: number; realm: Realm; factions: { key: string; size: number; days: number }[];
  royal: Royal; weather: string; decrees: Decree[];
  jobDecrees?: JobSlotInfo[];
  disaster: Disaster | null; mode: GameMode; difficulty: Difficulty;
  series: HistoryPoint[];
  metrics: { tickMs: number; pathQueue: number; pathExpansions: number; entities: number };
};
export type Note = { id: number; tick: number; text: string; at?: Pos; who?: number };
export type Alert = { key: string; text: string; at: Pos; severity?: 'warning' | 'critical' };
export type Command =
  | { type: 'CHOOSE'; index: number }
  | { type: 'DEAL'; deal: Deal; id: number }
  | { type: 'ARMY'; size: number }
  | { type: 'POSTURE'; posture: ArmyPosture }
  | { type: 'ANSWER'; key: string; accept: boolean }
  | { type: 'HEIR'; index: number }
  | { type: 'SUCCESSION_LAW'; law: SuccessionLaw }
  | { type: 'APPOINT'; office: Office; citizenId: number }
  | { type: 'DISMISS'; office: Office }
  | { type: 'AUDIT' }
  | { type: 'LAW'; patch: Partial<Laws> }
  | { type: 'UPGRADE'; buildingIndex: number }
  | { type: 'MARKET_BUY'; good: 'wool' | 'tools' | 'clothes'; qty: number }
  | { type: 'PREPARE_DISASTER' }
  | { type: 'SANDBOX_GIFT'; good?: Good; qty?: number; coins?: number }
  | { type: 'SAVE'; slot: string } | { type: 'LOAD'; data: string }
  | { type: 'DECREE'; kind: DecreeKind; budget: number; priority?: DecreePriority }
  | { type: 'CANCEL'; kind: DecreeKind }
  | { type: 'JOB_DECREE'; job: Job; delta: number }
  | { type: 'RESET_JOB_DECREES' }
  | { type: 'TAX'; rate: number }
  | { type: 'NEW'; seed: number; population?: number; mode?: GameMode; difficulty?: Difficulty }
  | { type: 'SET_SPEED'; speed: Speed };
export type Pos = { x: number; y: number };
export type BuildingType =
  | 'house' | 'warehouse' | 'school' | 'guardpost'
  | 'farm' | 'mine' | 'workshop' | 'market' | 'well' | 'granary' | 'jail' | 'barracks' | 'training_ground' | 'forester_lodge' | 'mason' | 'hunting_lodge' | 'pasture' | 'sheep_farm' | 'tailor_workshop';
export type Building = Pos & {
  type: BuildingType; w: number; h: number; door: Pos;
  level?: number;
  site?: { wood: number; stone: number; done: number; idle: number };
};
export type Goal = 'EAT' | 'SLEEP' | 'WORK' | 'FORAGE' | 'IDLE';
export type Good = 'food' | 'wood' | 'stone' | 'tools' | 'wool' | 'clothes';
export type Stock = Record<Good, number>;
export type Job = 'farmer' | 'fisherman' | 'lumberjack' | 'miner' | 'quarrier' | 'builder' | 'guard' | 'teacher' | 'merchant' | 'crafter' | 'forester' | 'mason' | 'hunter' | 'shepherd' | 'tailor' | 'laborer' | 'forager' | 'soldier';
export type Node = Pos & { job: Job; amount: number; holder: number | null; regrowAt: number };
export type AnimalKind = 'deer' | 'rabbit' | 'boar' | 'wolf' | 'sheep' | 'cow';
export type AnimalState = 'graze' | 'roam' | 'flee' | 'hunt' | 'tended';
export type Animal = Pos & {
  id: number; kind: AnimalKind; alive: boolean; state: AnimalState;
  food: number; homeX: number; homeY: number; holder: number | null;
};
export type Citizen = Pos & {
  id: number; name: string; alive: boolean; hunger: number; energy: number; health: number;
  home: number | null; goal: Goal | null; reason: string; path: Pos[]; walk: number; busy: number;
  job: Job | null; node: number | null; carry: number; upset?: number; age: number;
  parents: number[]; xp: number; spouse: number | null; thefts: number; happiness: number;
  coins: number; owed: number; haul: { good: 'wood' | 'stone'; qty: number } | null;
  education?: 'none' | 'basic';
  toolDays?: number;
  clothesDays?: number;
  jailedUntil?: number;
  training?: number;
};
export type FromSim =
  | { type: 'SAVE_DATA'; slot: string; data: string }
  | { type: 'ERROR'; text: string }
  | { type: 'MAP'; seed: number; map: Uint8Array; buildings: Building[]; roads?: number[]; nodes?: Pos[] }
  | {
    type: 'CLOCK'; tick: number; speed: Speed; citizens: Citizen[]; stock: Stock;
    marketStock?: Stock;
    pantries: Record<number, number>; roads: number[];
    nodes: Node[]; animals?: Animal[]; buildings: Building[]; treasury: number; foodPrice: number;
    toolPrice: number; clothesPrice?: number; woolPrice?: number; court: Court; log: Note[]; alerts: Alert[];
  };
