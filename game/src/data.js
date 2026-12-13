// THE LAST BEACON — card pool, enemies and sea-node data.
// Every name, creature and beam rule here is original to this game.

export const COLORS = {
  bg: "#101B2B", panel: "#1B2B40", card: "#244B5C", beam: "#62E6D5",
  energy: "#F5C76B", attack: "#F07869", guard: "#75B9A5",
  rare: "#A88BE8", text: "#F1F4EC", muted: "#9FB3C8",
};

// kind: attack | guard | beam | draw | energy | heal
// beamBonus: extra damage per point of Beam strength.
export const CARDS = {
  spark:    { name: "Spark Shot",    cost: 1, kind: "attack", amount: 6,  icon: "✦", text: "Deal 6 damage." },
  lance:    { name: "Prism Lance",   cost: 1, kind: "attack", amount: 8,  beamBonus: 2, icon: "◆", text: "Deal 8 + 2 per Beam." },
  flare:    { name: "Harbor Flare",  cost: 2, kind: "attack", amount: 14, icon: "✹", text: "Deal 14 damage." },
  volley:   { name: "Mirror Volley", cost: 1, kind: "attack", amount: 4,  hits: 2, icon: "✧", text: "Deal 4 damage twice." },
  sunspike: { name: "Sunspike",      cost: 2, kind: "attack", amount: 10, beamBonus: 3, icon: "☀", text: "Deal 10 + 3 per Beam.", rare: true },
  glass:    { name: "Glass Guard",   cost: 1, kind: "guard",  amount: 8,  icon: "⬡", text: "Gain 8 Block." },
  tidewall: { name: "Tidal Wall",    cost: 2, kind: "guard",  amount: 15, icon: "≈", text: "Gain 15 Block." },
  lantern:  { name: "Lantern Veil",  cost: 0, kind: "guard",  amount: 4,  icon: "◐", text: "Gain 4 Block." },
  refract:  { name: "Refraction",    cost: 1, kind: "beam",   amount: 1,  icon: "◎", text: "Beam +1 this battle." },
  lens:     { name: "Great Lens",    cost: 2, kind: "beam",   amount: 2,  icon: "◉", text: "Beam +2 this battle.", rare: true },
  focus:    { name: "Deep Focus",    cost: 0, kind: "draw",   amount: 2,  icon: "➤", text: "Draw 2 cards." },
  chart:    { name: "Star Chart",    cost: 1, kind: "draw",   amount: 3,  icon: "✚", text: "Draw 3 cards." },
  oil:      { name: "Lamp Oil",      cost: 0, kind: "energy", amount: 1,  icon: "●", text: "Gain 1 Energy." },
  dawn:     { name: "First Dawn",    cost: 2, kind: "heal",   amount: 8,  icon: "☼", text: "Heal 8 HP.", rare: true },
  beaconfire:{ name: "Beaconfire",   cost: 3, kind: "attack", amount: 22, beamBonus: 2, icon: "♨", text: "Deal 22 + 2 per Beam.", rare: true },
  riptide:  { name: "Riptide Cut",   cost: 1, kind: "attack", amount: 9,  icon: "≋", text: "Deal 9 damage." },
  foghorn:  { name: "Foghorn",       cost: 1, kind: "guard",  amount: 6,  draw: 1, icon: "♪", text: "Gain 6 Block. Draw 1." },
  kindle:   { name: "Kindle",        cost: 0, kind: "beam",   amount: 1,  icon: "✿", text: "Beam +1 this battle." },
};

export const STARTER_DECK = [
  "spark", "spark", "spark", "spark",
  "glass", "glass", "glass",
  "refract", "refract", "focus",
];

export const REWARD_POOL = [
  "lance", "flare", "volley", "tidewall", "lantern", "lens",
  "chart", "oil", "dawn", "beaconfire", "riptide", "foghorn",
  "kindle", "sunspike",
];

// intent cycle entries: {type: attack|dim|guard|charge, amount}
export const ENEMIES = {
  drownling: { name: "Drownling", hp: 26, hue: "#4FA3A5", shape: "blob",
    intents: [{ type: "attack", amount: 6 }, { type: "attack", amount: 8 }] },
  fogwisp: { name: "Fog Wisp", hp: 22, hue: "#9FB3C8", shape: "wisp",
    intents: [{ type: "dim", amount: 1 }, { type: "attack", amount: 5 }] },
  reefmaw: { name: "Reef Maw", hp: 40, hue: "#F07869", shape: "maw",
    intents: [{ type: "attack", amount: 10 }, { type: "guard", amount: 8 }, { type: "attack", amount: 12 }] },
  mirroreel: { name: "Mirror Eel", hp: 32, hue: "#A88BE8", shape: "eel",
    intents: [{ type: "guard", amount: 8 }, { type: "attack", amount: 9 }] },
  tidecaller: { name: "Tide Caller", hp: 36, hue: "#62E6D5", shape: "caller",
    intents: [{ type: "attack", amount: 7 }, { type: "dim", amount: 1 }, { type: "attack", amount: 11 }] },
  leviathan: { name: "Glass Leviathan", hp: 68, hue: "#F5C76B", shape: "leviathan", elite: true,
    intents: [{ type: "attack", amount: 12 }, { type: "attack", amount: 8 }, { type: "guard", amount: 10 }] },
  blackcurrent: { name: "BLACK CURRENT", hp: 92, hue: "#2E2A4F", shape: "boss", boss: true,
    intents: [{ type: "charge", amount: 0 }, { type: "attack", amount: 22 },
              { type: "dim", amount: 2 }, { type: "attack", amount: 14 }] },
};

export const NODE_TYPES = {
  start:    { icon: "⚓", label: "START",    color: "#F5C76B" },
  battle:   { icon: "⚔", label: "BATTLE",   color: "#F07869" },
  elite:    { icon: "◆", label: "ELITE",    color: "#A88BE8" },
  event:    { icon: "?", label: "EVENT",    color: "#62E6D5" },
  rest:     { icon: "✚", label: "LIGHTHOUSE", color: "#75B9A5" },
  treasure: { icon: "◈", label: "TREASURE", color: "#F5C76B" },
  boss:     { icon: "★", label: "FINAL BOSS", color: "#FF5C5C" },
};
