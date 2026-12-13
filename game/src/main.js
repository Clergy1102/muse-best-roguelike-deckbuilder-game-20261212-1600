// THE LAST BEACON — a light-based roguelike deckbuilder.
// Sail a branching sea map, fight with a hand of cards, raise your Beam,
// choose rewards, rest at lighthouses and face the Black Current.

import { CARDS, STARTER_DECK, REWARD_POOL, ENEMIES, NODE_TYPES, COLORS } from "./data.js";
import { makeRng, shuffle, generateMap, validatePath } from "./map.js";

const W = 1152, H = 720;
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 20261213);
let rng = makeRng(seed);

const state = {
  screen: "map", // map | battle | reward | event | rest | treasure | win | lose
  hp: 72, maxHp: 80, gold: 42, deck: [...STARTER_DECK],
  nodes: [], current: 0, message: "",
  hand: [], drawPile: [], discard: [], energy: 3, beam: 1, block: 0,
  enemies: [], turn: 1, rewardChoices: [], log: [], flash: 0,
  battlesWon: 0, cardsPlayed: 0,
};
let hitboxes = [];
let audioCtx = null;

function beep(freq, dur = 0.08, type = "sine") {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.06, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
  } catch { /* sound is optional */ }
}

function newRun() {
  rng = makeRng(seed + Math.floor(Math.random() * 0));
  state.hp = 72; state.maxHp = 80; state.gold = 42;
  state.deck = [...STARTER_DECK];
  state.nodes = generateMap(rng);
  if (!validatePath(state.nodes)) state.nodes = generateMap(makeRng(7));
  state.current = 0; state.screen = "map"; state.battlesWon = 0;
  state.cardsPlayed = 0;
  state.message = "Choose a glowing sea node. Light every lighthouse on the way to the Black Current.";
}

function nodePos(node, area) {
  const cols = 7;
  const x = area.x + (node.col / (cols - 1)) * area.w;
  const y = node.rows === 1
    ? area.y + area.h / 2
    : area.y + (node.row / (node.rows - 1)) * area.h;
  return { x, y };
}

function reachable() {
  return state.nodes[state.current].next;
}

function startBattle(kind) {
  const table = kind === "boss" ? ["blackcurrent"]
    : kind === "elite" ? ["leviathan"]
    : shuffle(["drownling", "fogwisp", "reefmaw", "mirroreel", "tidecaller"], rng)
        .slice(0, rng() < 0.4 ? 2 : 1);
  state.enemies = table.map((key) => {
    const base = ENEMIES[key];
    return { key, ...base, hp: base.hp, maxHp: base.hp, block: 0, intentAt: 0 };
  });
  state.drawPile = shuffle(state.deck, rng);
  state.hand = []; state.discard = [];
  state.beam = 1; state.block = 0; state.turn = 1;
  state.screen = "battle";
  state.log = [`${state.enemies.map((e) => e.name).join(" + ")} rises from the dark.`];
  startTurn();
}

function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (!state.drawPile.length) {
      state.drawPile = shuffle(state.discard, rng);
      state.discard = [];
    }
    if (state.drawPile.length && state.hand.length < 8) {
      state.hand.push(state.drawPile.pop());
    }
  }
}

function startTurn() {
  state.energy = 3;
  state.block = 0;
  drawCards(5 - Math.min(0, state.hand.length));
  if (state.hand.length < 5) drawCards(5 - state.hand.length);
}

function enemyIntent(enemy) {
  return enemy.intents[enemy.intentAt % enemy.intents.length];
}

function intentLabel(enemy) {
  const it = enemyIntent(enemy);
  if (it.type === "attack") return `⚔ ATTACK ${it.amount}`;
  if (it.type === "dim") return `◈ DIM BEAM −${it.amount}`;
  if (it.type === "guard") return `⛨ GUARD ${it.amount}`;
  return "☠ CHARGING…";
}

function damageEnemy(enemy, amount) {
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  enemy.hp -= amount - blocked;
  state.flash = 6;
}

function playCard(index) {
  const key = state.hand[index];
  if (!key || state.screen !== "battle") return;
  const card = CARDS[key];
  if (card.cost > state.energy) { state.log = ["Not enough Energy — the lamp sputters."]; return; }
  state.energy -= card.cost;
  state.hand.splice(index, 1);
  state.discard.push(key);
  state.cardsPlayed++;
  const target = state.enemies.find((e) => e.hp > 0);
  if (card.kind === "attack" && target) {
    const dmg = card.amount + (card.beamBonus || 0) * state.beam;
    for (let h = 0; h < (card.hits || 1); h++) damageEnemy(target, card.amount + (card.beamBonus || 0) * state.beam);
    state.log = [`${card.name} strikes ${target.name} for ${dmg}${card.hits ? " ×2" : ""}.`];
    beep(520, 0.09, "triangle");
  } else if (card.kind === "guard") {
    state.block += card.amount;
    if (card.draw) drawCards(card.draw);
    state.log = [`${card.name}: +${card.amount} Block.`];
    beep(330);
  } else if (card.kind === "beam") {
    state.beam = Math.min(6, state.beam + card.amount);
    state.log = [`${card.name}: Beam rises to ${state.beam}.`];
    beep(760);
  } else if (card.kind === "draw") {
    drawCards(card.amount);
    state.log = [`${card.name}: drew ${card.amount} cards.`];
    beep(440);
  } else if (card.kind === "energy") {
    state.energy += card.amount;
    state.log = [`${card.name}: +${card.amount} Energy.`];
    beep(620);
  } else if (card.kind === "heal") {
    state.hp = Math.min(state.maxHp, state.hp + card.amount);
    state.log = [`${card.name}: healed ${card.amount} HP.`];
    beep(880);
  }
  state.enemies = state.enemies.filter((e) => e.hp > 0 || state.enemies.length === 1);
  if (state.enemies.every((e) => e.hp <= 0)) winBattle();
}

function endTurn() {
  if (state.screen !== "battle") return;
  state.discard.push(...state.hand);
  state.hand = [];
  const notes = [];
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0) continue;
    const it = enemyIntent(enemy);
    enemy.intentAt++;
    if (it.type === "attack") {
      const through = Math.max(0, it.amount - state.block);
      state.block = Math.max(0, state.block - it.amount);
      state.hp -= through;
      notes.push(`${enemy.name} hits for ${through}.`);
      beep(160, 0.12, "sawtooth");
    } else if (it.type === "dim") {
      state.beam = Math.max(0, state.beam - it.amount);
      notes.push(`${enemy.name} dims your Beam to ${state.beam}.`);
    } else if (it.type === "guard") {
      enemy.block += it.amount;
      notes.push(`${enemy.name} gains ${it.amount} Block.`);
    } else {
      notes.push(`${enemy.name} is charging a terrible wave…`);
    }
  }
  state.log = notes;
  if (state.hp <= 0) { state.hp = 0; state.screen = "lose"; return; }
  state.turn++;
  startTurn();
}

function winBattle() {
  state.battlesWon++;
  const node = state.nodes[state.current];
  if (node.type === "boss") { state.screen = "win"; beep(990, 0.3); return; }
  state.gold += node.type === "elite" ? 30 : 16;
  state.rewardChoices = shuffle(REWARD_POOL, rng).slice(0, 3);
  state.screen = "reward";
  state.message = "The sea calms. Choose a card for your deck — or sail on.";
  beep(880, 0.15);
}

function enterNode(id) {
  if (!reachable().includes(id)) return;
  state.current = id;
  const node = state.nodes[id];
  node.done = true;
  if (node.type === "battle" || node.type === "elite" || node.type === "boss") startBattle(node.type);
  else if (node.type === "rest") state.screen = "rest";
  else if (node.type === "event") state.screen = "event";
  else if (node.type === "treasure") state.screen = "treasure";
  beep(392);
}

// ---------- drawing helpers ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(str, x, y, size = 18, color = COLORS.text, align = "left", weight = "") {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}
function panel(x, y, w, h, fill = COLORS.panel) {
  rr(x, y, w, h, 14); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = "#33536E"; ctx.lineWidth = 2; ctx.stroke();
}
function bar(x, y, w, h, frac, color) {
  rr(x, y, w, h, h / 2); ctx.fillStyle = "#0A1420"; ctx.fill();
  rr(x, y, Math.max(h, w * Math.max(0, Math.min(1, frac))), h, h / 2);
  ctx.fillStyle = color; ctx.fill();
}

function drawBackground() {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#13273E"); grad.addColorStop(0.65, COLORS.bg); grad.addColorStop(1, "#0A1420");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // stars + moonlit waves
  const starRng = makeRng(99);
  ctx.fillStyle = "rgba(241,244,236,.75)";
  for (let i = 0; i < 90; i++) ctx.fillRect(starRng() * W, starRng() * 300, 2, 2);
  ctx.strokeStyle = "rgba(98,230,213,.20)"; ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const y = 430 + row * 34 + Math.sin(x / 70 + row * 1.7) * 6;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // the beacon, left, sweeping its beam across the sea
  const bx = 128, by = 330;
  const beamGrad = ctx.createLinearGradient(bx, by - 150, W, 120);
  beamGrad.addColorStop(0, "rgba(245,199,107,.50)");
  beamGrad.addColorStop(1, "rgba(98,230,213,0)");
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(bx + 8, by - 158); ctx.lineTo(W - 40, 60); ctx.lineTo(W - 40, 250);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#22384F";
  ctx.beginPath(); ctx.moveTo(bx - 42, by + 90); ctx.lineTo(bx - 20, by - 120);
  ctx.lineTo(bx + 26, by - 120); ctx.lineTo(bx + 48, by + 90); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#F07869";
  ctx.fillRect(bx - 24, by - 70, 54, 22); ctx.fillRect(bx - 18, by - 8, 50, 22);
  const lamp = ctx.createRadialGradient(bx + 4, by - 142, 2, bx + 4, by - 142, 46);
  lamp.addColorStop(0, "#FFF3C4"); lamp.addColorStop(0.4, COLORS.energy); lamp.addColorStop(1, "rgba(245,199,107,0)");
  ctx.fillStyle = lamp; ctx.beginPath(); ctx.arc(bx + 4, by - 142, 46, 0, 7); ctx.fill();
  ctx.fillStyle = "#101B2B"; ctx.fillRect(bx - 16, by - 158, 40, 30);
  ctx.fillStyle = "#FFE9A8"; ctx.fillRect(bx - 10, by - 152, 28, 18);
  ctx.fillStyle = "#22384F";
  ctx.beginPath(); ctx.moveTo(bx - 22, by - 158); ctx.lineTo(bx + 4, by - 188); ctx.lineTo(bx + 30, by - 158); ctx.closePath(); ctx.fill();
}

function drawTopBar() {
  panel(24, 18, W - 48, 62);
  text("THE LAST BEACON", 48, 58, 30, COLORS.energy, "left", "bold");
  text("Light the path. Survive the dark.", 352, 58, 18, COLORS.muted);
  text(`♥ HP ${state.hp}/${state.maxHp}`, 700, 58, 21, "#FF9D8F", "left", "bold");
  text(`◈ GOLD ${state.gold}`, 858, 58, 21, COLORS.energy, "left", "bold");
  text(`▦ DECK ${state.deck.length}`, 992, 58, 21, COLORS.beam, "left", "bold");
}

function drawMiniMap(y = 646) {
  panel(24, y, W - 48, 58);
  text("SEA MAP → FINAL BOSS ★", 44, y + 36, 16, COLORS.muted, "left", "bold");
  const area = { x: 300, y: y + 12, w: 760, h: 34 };
  for (const node of state.nodes) {
    const p = nodePos(node, area);
    for (const nextId of node.next) {
      const q = nodePos(state.nodes[nextId], area);
      ctx.strokeStyle = node.done ? "rgba(245,199,107,.75)" : "rgba(159,179,200,.35)";
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    }
  }
  for (const node of state.nodes) {
    const p = nodePos(node, area);
    const meta = NODE_TYPES[node.type];
    ctx.beginPath(); ctx.arc(p.x, p.y, node.id === state.current ? 13 : 10, 0, 7);
    ctx.fillStyle = node.done ? meta.color : "#22384F"; ctx.fill();
    ctx.strokeStyle = node.id === state.current ? "#FFF3C4" : meta.color; ctx.lineWidth = 2; ctx.stroke();
    text(meta.icon, p.x, p.y + 5, 13, node.done ? "#101B2B" : meta.color, "center", "bold");
  }
}

function drawEnemy(enemy, cx, cy, scale = 1) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale);
  ctx.fillStyle = enemy.hue;
  if (enemy.shape === "maw" || enemy.shape === "boss") {
    ctx.beginPath(); ctx.ellipse(0, 0, 92, 72, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#101B2B";
    ctx.beginPath(); ctx.ellipse(0, 22, 58, 34, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#FFF3C4";
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(i * 16 - 7, -4); ctx.lineTo(i * 16, 20); ctx.lineTo(i * 16 + 7, -4); ctx.fill();
    }
  } else if (enemy.shape === "eel" || enemy.shape === "leviathan") {
    ctx.beginPath();
    ctx.moveTo(-110, 40);
    ctx.bezierCurveTo(-60, -70, 40, -80, 92, -18);
    ctx.bezierCurveTo(60, 26, -30, 66, -110, 40); ctx.fill();
    ctx.fillStyle = "rgba(16,27,43,.35)";
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-52 + i * 34, -8 + (i % 2) * 18, 15, 0, 7); ctx.fill(); }
  } else if (enemy.shape === "wisp" || enemy.shape === "caller") {
    ctx.beginPath(); ctx.arc(0, -18, 54, Math.PI, 0);
    ctx.lineTo(54, 52); ctx.lineTo(28, 30); ctx.lineTo(6, 56); ctx.lineTo(-18, 30); ctx.lineTo(-42, 54); ctx.lineTo(-54, 40);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.ellipse(0, 6, 76, 62, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(16,27,43,.30)";
    ctx.beginPath(); ctx.ellipse(-30, 34, 26, 16, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(34, 40, 22, 13, 0, 0, 7); ctx.fill();
  }
  // eyes
  ctx.fillStyle = "#FFF3C4";
  ctx.beginPath(); ctx.arc(-24, -26, 11, 0, 7); ctx.arc(24, -26, 11, 0, 7); ctx.fill();
  ctx.fillStyle = "#101B2B";
  ctx.beginPath(); ctx.arc(-22, -24, 5, 0, 7); ctx.arc(26, -24, 5, 0, 7); ctx.fill();
  ctx.restore();
}

function drawCard(key, x, y, w, h, index = null) {
  const card = CARDS[key];
  const playable = state.screen !== "battle" || card.cost <= state.energy;
  rr(x, y, w, h, 14);
  ctx.fillStyle = playable ? COLORS.card : "#1B2B40"; ctx.fill();
  ctx.strokeStyle = card.rare ? COLORS.rare : COLORS.beam; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 26, y + 26, 19, 0, 7);
  ctx.fillStyle = COLORS.energy; ctx.fill();
  text(String(card.cost), x + 26, y + 34, 22, "#101B2B", "center", "bold");
  text(card.icon, x + w / 2, y + 62, 40, card.rare ? COLORS.rare : COLORS.beam, "center");
  text(card.name, x + w / 2, y + 92, w < 130 ? 16 : 19, COLORS.text, "center", "bold");
  const wrapAt = w < 130 ? 13 : 17;
  const words = card.text.split(" ");
  let line = "", ly = y + 118;
  for (const word of words) {
    if ((line + word).length > wrapAt) { text(line.trim(), x + w / 2, ly, 15, COLORS.muted, "center"); ly += 20; line = ""; }
    line += word + " ";
  }
  text(line.trim(), x + w / 2, ly, 16, COLORS.muted, "center");
  if (index !== null) text(String(index + 1), x + w - 18, y + 28, 16, COLORS.muted, "center", "bold");
}

function button(x, y, w, h, label, action, fill = "#2E5F6E") {
  rr(x, y, w, h, 12); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = COLORS.beam; ctx.lineWidth = 2; ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 8, 20, COLORS.text, "center", "bold");
  hitboxes.push({ x, y, w, h, action });
}

function drawBattle() {
  drawTopBar();
  const foes = state.enemies;
  foes.forEach((enemy, i) => {
    const cx = foes.length === 1 ? 760 : 620 + i * 300;
    const cy = 252;
    panel(cx - 150, 104, 300, 58, "rgba(27,43,64,.92)");
    text(`${enemy.name}`, cx, 130, 22, COLORS.text, "center", "bold");
    text(`INTENT: ${intentLabel(enemy)}`, cx, 154, 19,
      enemyIntent(enemy).type === "attack" ? COLORS.attack : COLORS.beam, "center", "bold");
    drawEnemy(enemy, cx, cy, enemy.boss ? 1.25 : 1);
    bar(cx - 110, cy + 92, 220, 20, enemy.hp / enemy.maxHp, "#E4574D");
    text(`HP ${Math.max(0, enemy.hp)}/${enemy.maxHp}${enemy.block ? `  ⛨ ${enemy.block}` : ""}`,
      cx, cy + 108, 17, "#FFF3C4", "center", "bold");
  });
  // keeper status, left of the hand
  panel(24, 430, 204, 196);
  text(`TURN ${state.turn}`, 42, 466, 19, COLORS.muted, "left", "bold");
  text(`ENERGY ${"●".repeat(state.energy)}${"○".repeat(Math.max(0, 3 - state.energy))} ${state.energy}/3`,
    42, 500, 20, COLORS.energy, "left", "bold");
  text(`BEAM ${"◆".repeat(state.beam)} ${state.beam}`, 42, 536, 21, COLORS.beam, "left", "bold");
  text(`⛨ BLOCK ${state.block}`, 42, 570, 20, COLORS.guard, "left", "bold");
  text(`DRAW ${state.drawPile.length} · DISCARD ${state.discard.length}`, 42, 602, 15, COLORS.muted);
  // hand
  const gap = 12, handAreaW = 636;
  const cw = Math.min(150, (handAreaW - (state.hand.length - 1) * gap) / Math.max(1, state.hand.length));
  const ch = 196;
  const total = state.hand.length * cw + (state.hand.length - 1) * gap;
  const startX = 240 + Math.max(0, (handAreaW - total) / 2);
  state.hand.forEach((key, i) => {
    const x = startX + i * (cw + gap), y = 430;
    drawCard(key, x, y, cw, ch, i);
    hitboxes.push({ x, y, w: cw, h: ch, action: () => playCard(i) });
  });
  if (!state.hand.length) text("No cards in hand — end the turn.", 572, 530, 22, COLORS.muted, "center");
  button(880, 430, 248, 64, "END TURN  (E) →", endTurn, "#7A4A2B");
  panel(880, 510, 248, 116);
  text("CAPTAIN'S LOG", 900, 540, 16, COLORS.muted, "left", "bold");
  const log = state.log.join(" ");
  const words = log.split(" "); let line = "", ly = 568;
  for (const word of words) {
    if ((line + word).length > 27) { text(line.trim(), 900, ly, 16, COLORS.text); ly += 21; line = ""; }
    line += word + " ";
  }
  text(line.trim(), 900, ly, 16, COLORS.text);
  drawMiniMap();
}

function drawMapScreen() {
  drawTopBar();
  text("CHART YOUR COURSE", W / 2, 140, 40, COLORS.energy, "center", "bold");
  text(state.message, W / 2, 176, 20, COLORS.muted, "center");
  const area = { x: 150, y: 250, w: 852, h: 300 };
  for (const node of state.nodes) {
    const p = nodePos(node, area);
    for (const nextId of node.next) {
      const q = nodePos(state.nodes[nextId], area);
      const live = node.id === state.current;
      ctx.strokeStyle = live ? COLORS.energy : node.done ? "rgba(245,199,107,.55)" : "rgba(159,179,200,.35)";
      ctx.lineWidth = live ? 4 : 2;
      ctx.setLineDash(live ? [] : [7, 7]);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const node of state.nodes) {
    const p = nodePos(node, area);
    const meta = NODE_TYPES[node.type];
    const live = reachable().includes(node.id);
    if (live) {
      ctx.beginPath(); ctx.arc(p.x, p.y, 44 + Math.sin(Date.now() / 300) * 4, 0, 7);
      ctx.strokeStyle = "rgba(245,199,107,.65)"; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, 36, 0, 7);
    ctx.fillStyle = node.done || live ? meta.color : "#22384F"; ctx.fill();
    ctx.strokeStyle = "#FFF3C4"; ctx.lineWidth = node.id === state.current ? 4 : 2; ctx.stroke();
    text(meta.icon, p.x, p.y + 11, 30, node.done || live ? "#101B2B" : meta.color, "center", "bold");
    text(meta.label, p.x, p.y + 62, 15, live ? COLORS.energy : COLORS.muted, "center", "bold");
    if (live) hitboxes.push({ x: p.x - 42, y: p.y - 42, w: 84, h: 84, action: () => enterNode(node.id) });
  }
  text("⚔ battle   ◆ elite   ? event   ✚ lighthouse rest   ◈ treasure   ★ final boss",
    W / 2, 640, 19, COLORS.muted, "center");
}

function drawChoiceScreen(title, subtitle, choices) {
  drawTopBar();
  panel(226, 130, 700, 440, "rgba(27,43,64,.96)");
  text(title, W / 2, 208, 40, COLORS.energy, "center", "bold");
  text(subtitle, W / 2, 248, 20, COLORS.muted, "center");
  choices.forEach((choice, i) => {
    button(326, 292 + i * 84, 500, 64, choice.label, choice.action,
      i === 0 ? "#2E5F6E" : "#22384F");
  });
  drawMiniMap();
}

function drawReward() {
  drawTopBar();
  text("VICTORY — CHOOSE A CARD", W / 2, 152, 40, COLORS.energy, "center", "bold");
  text(state.message, W / 2, 190, 20, COLORS.muted, "center");
  state.rewardChoices.forEach((key, i) => {
    const x = 246 + i * 240, y = 226;
    drawCard(key, x, y, 200, 260);
    hitboxes.push({ x, y, w: 200, h: 260, action: () => {
      state.deck.push(key);
      state.message = `${CARDS[key].name} joins your deck (${state.deck.length} cards). Choose the next sea node.`;
      state.screen = "map"; beep(880);
    } });
  });
  button(446, 528, 260, 56, "SKIP — SAIL ON →", () => {
    state.message = "You sail on with the deck you trust. Choose the next sea node.";
    state.screen = "map";
  }, "#22384F");
  drawMiniMap();
}

function drawEnd(win) {
  drawTopBar();
  panel(276, 170, 600, 330, "rgba(27,43,64,.96)");
  text(win ? "★ THE SEA IS LIT ★" : "THE LIGHT GOES OUT", W / 2, 262, 42,
    win ? COLORS.energy : COLORS.attack, "center", "bold");
  text(win ? "The Black Current breaks against your beam." : "The dark keeps this stretch of sea… this time.",
    W / 2, 308, 21, COLORS.text, "center");
  text(`Battles won ${state.battlesWon} · Cards played ${state.cardsPlayed} · Deck ${state.deck.length} · Gold ${state.gold}`,
    W / 2, 356, 20, COLORS.muted, "center");
  button(426, 404, 300, 62, "↻ NEW RUN (R)", newRun);
  drawMiniMap();
}

function render() {
  hitboxes = [];
  drawBackground();
  if (state.screen === "battle") drawBattle();
  else if (state.screen === "map") drawMapScreen();
  else if (state.screen === "reward") drawReward();
  else if (state.screen === "rest") drawChoiceScreen("✚ LIGHTHOUSE", "The keeper trims your lamp and mends your sails.", [
    { label: "REST — heal 24 HP", action: () => { state.hp = Math.min(state.maxHp, state.hp + 24); state.message = "Rested. Choose the next sea node."; state.screen = "map"; } },
    { label: "FORGE — +6 max HP", action: () => { state.maxHp += 6; state.hp += 6; state.message = "A stronger hull. Choose the next sea node."; state.screen = "map"; } },
  ]);
  else if (state.screen === "event") drawChoiceScreen("? A DRIFTING SHRINE", "A bell tolls under the water. Something glints below.", [
    { label: "DIVE — gain a rare card, lose 8 HP", action: () => { state.hp -= 8; state.deck.push(shuffle(REWARD_POOL.filter((k) => CARDS[k].rare), rng)[0]); state.message = "Cold hands, bright prize. Choose the next sea node."; state.screen = "map"; } },
    { label: "RING THE BELL — gain 35 gold", action: () => { state.gold += 35; state.message = "The tolling shakes loose old coins. Choose the next sea node."; state.screen = "map"; } },
    { label: "SAIL PAST", action: () => { state.message = "Some bells are best left sleeping. Choose the next sea node."; state.screen = "map"; } },
  ]);
  else if (state.screen === "treasure") drawChoiceScreen("◈ SUNKEN TREASURE", "A chest of lamp-glass and old charts.", [
    { label: "TAKE 45 GOLD", action: () => { state.gold += 45; state.message = "Heavy pockets, light heart. Choose the next sea node."; state.screen = "map"; } },
    { label: "TAKE A CARD + HEAL 10", action: () => { state.deck.push(shuffle(REWARD_POOL, rng)[0]); state.hp = Math.min(state.maxHp, state.hp + 10); state.message = "A new trick for the deck. Choose the next sea node."; state.screen = "map"; } },
  ]);
  else if (state.screen === "win") drawEnd(true);
  else if (state.screen === "lose") drawEnd(false);
  requestAnimationFrame(render);
}

// Screenshot staging (?shot=1..4): the same real game in staged states.
function stageShot(n) {
  newRun();
  if (n === 1) {
    state.current = state.nodes.find((x) => x.col === 2 && x.type === "battle")?.id ?? 4;
    state.nodes.forEach((x) => { x.done = x.col <= 2; });
    startBattle("battle");
    state.enemies = [{ key: "reefmaw", ...ENEMIES.reefmaw, hp: 27, maxHp: 40, block: 0, intentAt: 0 }];
    state.hand = ["lance", "glass", "refract", "spark", "focus"];
    state.energy = 3; state.beam = 2; state.block = 8; state.turn = 3;
    state.drawPile = ["spark", "glass", "spark", "refract", "focus", "spark"];
    state.discard = ["glass", "spark", "glass", "refract"];
    state.log = ["Refraction: Beam rises to 2. Prism Lance is glowing."];
  } else if (n === 2) {
    state.current = state.nodes.find((x) => x.col === 2)?.id ?? 4;
    state.nodes.forEach((x) => { x.done = x.col <= 2; });
    state.screen = "map";
    state.message = "Two lighthouses lit. The elite ◆ guards the treasure route — or rest ✚ first?";
  } else if (n === 3) {
    state.current = state.nodes.find((x) => x.col === 3)?.id ?? 7;
    state.nodes.forEach((x) => { x.done = x.col <= 3; });
    state.rewardChoices = ["beaconfire", "lens", "dawn"];
    state.screen = "reward";
    state.message = "The Glass Leviathan shatters. Choose a card for your deck — or sail on.";
  } else if (n === 4) {
    state.current = state.nodes.find((x) => x.type === "boss").id;
    state.nodes.forEach((x) => { x.done = true; });
    state.deck = [...STARTER_DECK, "lance", "lens", "beaconfire", "tidewall"];
    startBattle("boss");
    state.enemies[0].hp = 58; state.enemies[0].intentAt = 1;
    state.hand = ["beaconfire", "lance", "tidewall", "kindle", "chart"];
    state.energy = 3; state.beam = 3; state.block = 15; state.turn = 6;
    state.log = ["BLACK CURRENT rears up — ⚔ ATTACK 22 next. Block or burn it down!"];
  }
}

canvas.addEventListener("click", (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (W / rect.width);
  const y = (event.clientY - rect.top) * (H / rect.height);
  const hit = [...hitboxes].reverse().find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (hit) hit.action();
});

window.addEventListener("keydown", (event) => {
  const k = event.key.toLowerCase();
  if (k >= "1" && k <= "8") playCard(Number(k) - 1);
  else if (k === "e" || k === " ") { event.preventDefault(); endTurn(); }
  else if (k === "r") newRun();
  else if (k === "m" && state.screen === "battle") {
    state.message = "The sea map so far — finish this battle to sail on.";
  }
});

const shot = params.get("shot");
if (shot) stageShot(Number(shot));
else newRun();
render();
