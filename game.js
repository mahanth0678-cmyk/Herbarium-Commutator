"use strict";

const LOGICAL_WIDTH = 1280;
const LOGICAL_HEIGHT = 720;
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const AudioManager = {
  muted: false, volume: 0.18, context: null,
  init() { if (!this.context) this.context = new (window.AudioContext || window.webkitAudioContext)(); },
  tone(frequency, duration, type = "sine", gainScale = 1) {
    if (this.muted) return;
    this.init();
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.frequency.value = frequency;
    osc.type = type;
    gain.gain.setValueAtTime(this.volume * gainScale, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.context.currentTime + duration);
    osc.connect(gain); gain.connect(this.context.destination);
    osc.start(); osc.stop(this.context.currentTime + duration);
  },
  switch() { this.tone(220, 0.12, "square", 0.5); },
  jump() { this.tone(330, 0.09, "triangle"); },
  power() { this.tone(520, 0.22, "sine", 0.7); },
  danger() { this.tone(90, 0.35, "sawtooth", 0.8); }
};

const STATE = Object.freeze({
  MENU: "MENU",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  GAME_OVER: "GAME_OVER",
  VICTORY: "VICTORY"
});

let gameState = STATE.MENU;
let unlockedLevels = Number(localStorage.getItem("herbariumUnlocked") || 1);
let lastTime = performance.now();
let accumulator = 0;
const FIXED_STEP = 1 / 120;
const debug = { show: true, fps: 0, frames: 0, fpsTime: 0, invincible: false, collision: false, network: false };
const BALANCE = [
  { level: 1, speed: 300, sporeSpeed: 24, tileTime: 2, critical: 25 },
  { level: 2, speed: 300, sporeSpeed: 34, tileTime: 2, critical: 20 },
  { level: 3, speed: 320, sporeSpeed: 46, tileTime: 2, critical: 18 },
  { level: 4, speed: 330, sporeSpeed: 68, tileTime: 2, critical: 12 },
  { level: 5, speed: 340, sporeSpeed: 78, tileTime: 2, critical: 10 }
];
const player = {
  x: 180, y: 560, w: 34, h: 58, vx: 0, vy: 0,
  facing: 1, grounded: false, coyote: 0, jumpBuffer: 0, invulnerable: 0,
  health: 3
};
const platforms = [
  { x: 0, y: 620, w: 1280, h: 100, kind: "solid" },
  { x: 350, y: 520, w: 220, h: 24, kind: "solid" },
  { x: 650, y: 430, w: 180, h: 18, kind: "oneway" }
];
const LEVELS = [
  { name: "Conservatory Initiation", objective: "Restore the elevator circuit", spawn: { x: 180, y: 562 }, exit: { x: 1120, y: 552 }, platforms: [], commutators: [], rotors: [], spores: [], hazardY: 700 },
  { name: "Contaminated Glasshouse", objective: "Align the two circuits", spawn: { x: 180, y: 562 }, exit: { x: 1120, y: 552 }, platforms: [], commutators: [], rotors: [], spores: [], hazardY: 700 },
  { name: "The Humid Dynamo", objective: "Switch power while crossing", spawn: { x: 180, y: 562 }, exit: { x: 1120, y: 552 }, platforms: [], commutators: [], rotors: [], spores: [], hazardY: 700 },
  { name: "The Overgrown Switchyard", objective: "Chain all three circuits", spawn: { x: 180, y: 562 }, exit: { x: 1120, y: 552 }, platforms: [], commutators: [], rotors: [], spores: [], hazardY: 700 },
  { name: "The Grand Herbarium", objective: "Restore the central mechanical system", spawn: { x: 180, y: 562 }, exit: { x: 1120, y: 552 }, platforms: [], commutators: [], rotors: [], spores: [], hazardY: 700 }
];
const tutorialHints = [
  { untilX: 330, text: "A/D or arrows to move • Space to jump" },
  { untilX: 520, text: "Restore the commutator by rotating it with E" },
  { untilX: 760, text: "The powered rotor raises the elevator" },
  { untilX: 950, text: "Watch unstable glass tiles: they collapse after 2 seconds" }
];
const LevelManager = {
  index: 0,
  loadLevel(n) {
    this.index = Math.max(0, Math.min(LEVELS.length - 1, n));
    if (this.index === 1) {
      commutators.splice(0, commutators.length,
        { id: "C1", x: 300, y: 480, r: 34, positions: 4, position: 0, targetPosition: 0, angle: 0, required: 1 },
        { id: "C2", x: 650, y: 390, r: 34, positions: 4, position: 0, targetPosition: 0, angle: 0, required: 2 },
        { id: "C3", x: 920, y: 500, r: 34, positions: 4, position: 0, targetPosition: 0, angle: 0, required: 3 });
      sporeClouds.splice(0, sporeClouds.length,
        { x: 560, y: 300, r: 64, speed: 30, phase: 0, pattern: "horizontal", disrupted: false },
        { x: 900, y: 330, r: 58, speed: 38, phase: 2, pattern: "circular", disrupted: false });
    }
    if (this.index === 2) {
      commutators.splice(0, commutators.length,
        { id: "SHARED", x: 500, y: 480, r: 38, positions: 2, position: 0, targetPosition: 0, angle: 0, required: 0, shared: true });
      sporeClouds.splice(0, sporeClouds.length,
        { x: 760, y: 260, r: 70, speed: 46, phase: 1, pattern: "figure-eight", disrupted: false });
    }
    if (this.index === 3) {
      commutators.splice(0, commutators.length,
        { id: "A", x: 300, y: 500, r: 38, positions: 6, position: 0, targetPosition: 0, angle: 0, required: 2 },
        { id: "B", x: 700, y: 390, r: 38, positions: 6, position: 0, targetPosition: 0, angle: 0, required: 4 },
        { id: "C", x: 1040, y: 500, r: 38, positions: 6, position: 0, targetPosition: 0, angle: 0, required: 5 });
      sporeClouds.splice(0, sporeClouds.length,
        { x: 620, y: 300, r: 82, speed: 65, phase: 0, pattern: "horizontal", disrupted: false },
        { x: 920, y: 260, r: 76, speed: 70, phase: 3, pattern: "figure-eight", disrupted: false });
      damageModel.criticalLimit = 12;
    }
    if (this.index === 4) {
      commutators.splice(0, commutators.length,
        { id: "FINAL-A", x: 260, y: 500, r: 40, positions: 6, position: 0, targetPosition: 0, angle: 0, required: 1 },
        { id: "FINAL-B", x: 520, y: 380, r: 40, positions: 6, position: 0, targetPosition: 0, angle: 0, required: 3 },
        { id: "FINAL-C", x: 820, y: 500, r: 40, positions: 6, position: 0, targetPosition: 0, angle: 0, required: 5 },
        { id: "FINAL-D", x: 1040, y: 380, r: 40, positions: 6, position: 0, targetPosition: 0, angle: 0, required: 4 });
      sporeClouds.splice(0, sporeClouds.length,
        { x: 420, y: 290, r: 88, speed: 72, phase: 0, pattern: "figure-eight", disrupted: false },
        { x: 760, y: 310, r: 90, speed: 78, phase: 2, pattern: "circular", disrupted: false },
        { x: 980, y: 250, r: 76, speed: 84, phase: 4, pattern: "horizontal", disrupted: false });
      rotor.r = 64;
      rotor.x = 640;
      rotor.y = 330;
    }
    const level = LEVELS[this.index];
    player.x = level.spawn.x;
    player.y = level.spawn.y;
    player.vx = 0;
    player.vy = 0;
  },
  restartLevel() { this.loadLevel(this.index); },
  nextLevel() {
    if (this.index < LEVELS.length - 1) {
      this.loadLevel(this.index + 1);
      unlockedLevels = Math.max(unlockedLevels, this.index + 1);
      localStorage.setItem("herbariumUnlocked", String(unlockedLevels));
    } else gameState = STATE.VICTORY;
  }
};
const commutators = [
  { id: "C1", x: 300, y: 480, r: 34, positions: 4, position: 0, targetPosition: 0, angle: 0, required: 1 }
];
const network = {
  nodes: [
    { id: "source", powered: true },
    { id: "C1", powered: false },
    { id: "R1", powered: false },
    { id: "door", powered: false }
  ],
  edges: [
    { from: "source", to: "C1", active: false, disrupted: false },
    { from: "C1", to: "R1", active: false, disrupted: false },
    { from: "R1", to: "door", active: false, disrupted: false }
  ]
};
const particles = [];
const ambientParticles = Array.from({ length: 45 }, (_, i) => ({
  x: (i * 113) % LOGICAL_WIDTH, y: (i * 67) % LOGICAL_HEIGHT, phase: i * 0.37
}));
const rotor = { x: 760, y: 390, r: 42, angle: 0, speed: 0, percent: 0, powered: false };
const elevator = { x: 900, y: 540, w: 150, h: 22, baseY: 540, previousY: 540, progress: 0 };
const fragileTiles = [
  { x: 520, y: 610, w: 80, h: 10, countdown: null, collapsed: false },
  { x: 610, y: 610, w: 80, h: 10, countdown: null, collapsed: false }
];
const sporeClouds = [
  { x: 680, y: 330, r: 70, speed: 24, phase: 0, pattern: "horizontal", disrupted: false }
];
const damageModel = { criticalDeadTime: 0, criticalLimit: 25, shake: 0, tint: 0 };
const exitDoor = { x: 1120, y: 532, w: 70, h: 88 };

function propagateNetwork() {
  for (const c of commutators) c.aligned = c.position === c.required;
  const poweredIds = new Set(["source"]);
  if (commutators[0]?.aligned) poweredIds.add("C1");
  if (commutators.length > 1 && commutators.every(c => c.aligned)) poweredIds.add("R1");
  if (commutators[0]?.shared) {
    poweredIds.add(commutators[0].position === 0 ? "R1" : "C1");
  }
  if (poweredIds.has("R1")) poweredIds.add("door");
  for (const node of network.nodes) node.powered = poweredIds.has(node.id);
  for (const edge of network.edges) edge.active = poweredIds.has(edge.from) && poweredIds.has(edge.to);
  for (const edge of network.edges) {
    if (edge.active && particles.length < 100) {
      for (let i = 0; i < 10; i++) particles.push({ x: 300, y: 480, vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.5) * 220, life: 0.5 });
    }
  }
  console.log("Network nodes powered:", [...poweredIds].join(", "));
}
const input = {
  keys: new Set(),
  pressed: new Set(),
  released: new Set(),
  mouse: { x: 0, y: 0, down: false, pressed: false, released: false }
};

function isKey(code) { return input.keys.has(code); }
function wasPressed(code) { return input.pressed.has(code); }

function endFrameInput() {
  input.pressed.clear();
  input.released.clear();
  input.mouse.pressed = false;
  input.mouse.released = false;
}

canvas.addEventListener("mousemove", (event) => {
  const rect = canvas.getBoundingClientRect();
  input.mouse.x = (event.clientX - rect.left) * LOGICAL_WIDTH / rect.width;
  input.mouse.y = (event.clientY - rect.top) * LOGICAL_HEIGHT / rect.height;
});
canvas.addEventListener("mousedown", (event) => {
  if (event.button === 0) {
    input.mouse.down = true;
    input.mouse.pressed = true;
  }
});
window.addEventListener("mouseup", (event) => {
  if (event.button === 0) {
    input.mouse.down = false;
    input.mouse.released = true;
  }
});

window.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) event.prevent;
});

function drawBackground() {
  const gradient = ctx.createRadialGradient(640, 260, 40, 640, 260, 760);
  gradient.addColorStop(0, "#17372b");
  gradient.addColorStop(0.55, "#0d1d17");
  gradient.addColorStop(1, "#050807");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  ctx.strokeStyle = "rgba(126, 199, 160, 0.07)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= LOGICAL_WIDTH; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, LOGICAL_HEIGHT); ctx.stroke();
  }
  for (let y = 0; y <= LOGICAL_HEIGHT; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(LOGICAL_WIDTH, y); ctx.stroke();
  }
}

function drawMenu() {
  ctx.fillStyle = "#08110e";
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  drawBackground();

  ctx.textAlign = "center";
  ctx.fillStyle = "#dff9ec";
  ctx.font = "700 68px Segoe UI";
  ctx.fillText("HERBARIUM COMMUTATOR", 640, 300);
  ctx.fillStyle = "#62e6a7";
  ctx.font = "28px Segoe UI";
  ctx.fillText("Botanical-Industrial Systems Repair", 640, 350);
  ctx.fillStyle = "#d5dfd8";
  ctx.font = "22px Segoe UI";
  ctx.fillText("Press Enter to start", 640, 430);
  ctx.fillStyle = "#17372b";
  ctx.fillRect(520, 470, 240, 54);
  ctx.fillStyle = "#62e6a7";
  ctx.font = "700 20px Segoe UI";
  ctx.fillText("START / ENTER", 640, 505);
  ctx.font = "16px Consolas";
  ctx.fillText(`Level select: 1-${unlockedLevels}`, 640, 548);
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x + player.w / 2, player.y + player.h / 2);
  ctx.scale(player.facing, 1);
  ctx.fillStyle = "#c7d9cf";
  ctx.fillRect(-17, -29, 34, 58);
  ctx.fillStyle = "#34584a";
  ctx.fillRect(-17, 1, 34, 28);
  ctx.fillStyle = "#62e6a7";
  ctx.fillRect(-12, -20, 24, 8);
  ctx.fillStyle = "#09120f";
  ctx.fillRect(7, -10, 7, 4);
  ctx.fillStyle = "#a9bdb1";
  ctx.fillRect(-14, 29, 10, 8);
  ctx.fillRect(4, 29, 10, 8);
  ctx.restore();
}

function drawRotorAndElevator() {
  ctx.save();
  ctx.translate(rotor.x, rotor.y);
  ctx.rotate(rotor.angle);
  ctx.fillStyle = "#263d34";
  ctx.strokeStyle = "#67c8ff";
  ctx.lineWidth = 5;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-8, -58, 16, 28);
  }
  ctx.beginPath(); ctx.arc(0, 0, rotor.r - 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = "#62e6a7";
  ctx.fillRect(elevator.x, elevator.y, elevator.w, elevator.h);
  ctx.fillStyle = "#dff9ec";
  ctx.font = "14px Consolas";
  ctx.textAlign = "center";
  ctx.fillText(`ROTOR ${Math.round(rotor.percent * 100)}%`, rotor.x, rotor.y + rotor.r + 28);
}

function drawPolish() {
  ctx.save();
  const ray = ctx.createLinearGradient(140, 0, 500, 620);
  ray.addColorStop(0, "rgba(195, 255, 220, 0.12)");
  ray.addColorStop(1, "rgba(195, 255, 220, 0)");
  ctx.fillStyle = ray;
  ctx.beginPath(); ctx.moveTo(120, 0); ctx.lineTo(290, 0); ctx.lineTo(620, 620); ctx.lineTo(420, 620); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(98, 230, 167, 0.16)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const x = 80 + i * 170;
    ctx.beginPath(); ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 20, 100, x - 30, 180, x + 15, 260); ctx.stroke();
  }
  for (const p of ambientParticles) {
    p.phase += 0.008;
    ctx.fillStyle = "rgba(190, 225, 183, 0.24)";
    ctx.beginPath();
    ctx.arc((p.x + Math.sin(p.phase) * 12) % LOGICAL_WIDTH, (p.y - p.phase * 8 + LOGICAL_HEIGHT) % LOGICAL_HEIGHT, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const vignette = ctx.createRadialGradient(640, 360, 260, 640, 360, 760);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.38)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  ctx.restore();
}

function drawExitDoor() {
  const doorPowered = network.nodes.find(n => n.id === "door")?.powered;
  ctx.fillStyle = doorPowered ? "#62e6a7" : "#ff5f67";
  ctx.shadowColor = ctx.fillStyle;
  ctx.shadowBlur = 18;
  ctx.fillRect(exitDoor.x + 8, exitDoor.y + 8, exitDoor.w - 16, exitDoor.h - 8);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#09120f";
  ctx.fillRect(exitDoor.x + 20, exitDoor.y + 20, exitDoor.w - 40, exitDoor.h - 20);
  ctx.fillStyle = doorPowered ? "#62e6a7" : "#ff5f67";
  ctx.font = "700 13px Consolas";
  ctx.textAlign = "center";
  ctx.fillText(doorPowered ? "UNLOCKED" : "LOCKED", exitDoor.x + exitDoor.w / 2, exitDoor.y - 10);
}

function drawSporeClouds() {
  for (const cloud of sporeClouds) {
    ctx.save();
    ctx.shadowBlur = 20;
    ctx.shadowColor = "#b9d79b";
    for (let i = 0; i < 28; i++) {
      const a = i * 2.399 + cloud.phase;
      const d = (i % 7) / 7 * cloud.r;
      ctx.fillStyle = i % 3 === 0 ? "rgba(196, 244, 173, 0.55)" : "rgba(128, 178, 125, 0.24)";
      ctx.beginPath();
      ctx.arc(cloud.x + Math.cos(a) * d, cloud.y + Math.sin(a) * d * 0.7, 3 + i % 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawFragileTiles() {
  for (const tile of fragileTiles) {
    if (tile.collapsed) continue;
    const stage = tile.countdown === null ? 0 : 1 - tile.countdown / 2;
    ctx.fillStyle = `rgba(166, 218, 198, ${0.42 + stage * 0.35})`;
    ctx.fillRect(tile.x, tile.y, tile.w, tile.h);
    ctx.strokeStyle = stage > 0.5 ? "#ffd166" : "#67c8ff";
    ctx.strokeRect(tile.x + 0.5, tile.y + 0.5, tile.w - 1, tile.h - 1);
    if (tile.countdown !== null) {
      ctx.fillStyle = "#ffd166";
      ctx.font = "700 18px Consolas";
      ctx.textAlign = "center";
      ctx.fillText(tile.countdown.toFixed(1), tile.x + tile.w / 2, tile.y - 8);
    }
  }
}

function drawPlatform(p) {
  ctx.fillStyle = p.kind === "oneway" ? "#263e34" : "#1a3328";
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = p.kind === "oneway" ? "#67c8ff" : "#62e6a7";
  ctx.fillRect(p.x, p.y, p.w, 4);
  ctx.strokeStyle = "rgba(98, 230, 167, 0.22)";
  ctx.strokeRect(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1);
}

function drawCommutators() {
  for (const c of commutators) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.fillStyle = c.inRange ? "rgba(103, 200, 255, 0.18)" : "rgba(98, 230, 167, 0.05)";
    ctx.beginPath(); ctx.arc(0, 0, c.r + 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#17251f";
    ctx.strokeStyle = c.inRange ? "#67c8ff" : "#62e6a7";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, c.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.rotate(c.angle);
    ctx.fillStyle = "#82bd91";
    ctx.beginPath(); ctx.ellipse(0, -10, 8, 16, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#cce7d2";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -22); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#dff9ec";
    ctx.font = "14px Consolas";
    ctx.textAlign = "center";
    ctx.fillText(`${c.position + 1}/${c.positions}`, c.x, c.y + c.r + 24);
  }

  function drawWires() {
    const route = [{ x: 160, y: 410 }, { x: 300, y: 480 }, { x: 760, y: 390 }, { x: 1120, y: 552 }];
    ctx.save();
    ctx.lineWidth = 7;
    ctx.setLineDash([18, 14]);
    ctx.lineDashOffset = performance.now() * -0.03;
    for (let i = 0; i < route.length - 1; i++) {
      const edge = network.edges[Math.min(i, network.edges.length - 1)];
      ctx.strokeStyle = edge.disrupted ? "#ffd166" : edge.active ? "#62e6a7" : "#c94d55";
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = edge.active ? 14 : 4;
      ctx.beginPath();
      ctx.moveTo(route[i].x, route[i].y);
      ctx.quadraticCurveTo((route[i].x + route[i + 1].x) / 2, route[i].y - 40, route[i + 1].x, route[i + 1].y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    for (const p of particles) {
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(p.x, p.y, 3, 3);
    }
    ctx.restore();
  }
}

function drawHUD() {
  ctx.save();
  ctx.fillStyle = "rgba(5, 12, 9, 0.78)";
  ctx.fillRect(0, 0, LOGICAL_WIDTH, 76);
  ctx.textAlign = "left";
  ctx.font = "700 17px Segoe UI";
  ctx.fillStyle = "#dff9ec";
  ctx.fillText(`LEVEL ${LevelManager.index + 1}`, 24, 28);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < player.health ? "#ff5f67" : "#314039";
    ctx.beginPath(); ctx.arc(150 + i * 24, 20, 8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = network.nodes.find(n => n.id === "door")?.powered ? "#62e6a7" : "#ff5f67";
  ctx.fillText(network.nodes.find(n => n.id === "door")?.powered ? "POWER OK" : "POWER LOST", 240, 28);
  ctx.fillStyle = "#67c8ff";
  ctx.fillText(`ROTOR ${Math.round(rotor.percent * 100)}%`, 380, 28);
  ctx.fillStyle = commutators.filter(c => c.aligned).length ? "#62e6a7" : "#ffd166";
  ctx.fillText(`COMMUTATORS ${commutators.filter(c => c.aligned).length}/${commutators.length}`, 520, 28);
  const countdown = fragileTiles.find(t => t.countdown !== null && !t.collapsed)?.countdown;
  if (countdown !== null && countdown !== undefined) {
    ctx.fillStyle = "#ffd166";
    ctx.fillText(`TILE ${countdown.toFixed(1)}s`, 730, 28);
  }
  ctx.fillStyle = "#dff9ec";
  ctx.fillText(LEVELS[LevelManager.index].objective, 24, 58);
  if (LevelManager.index === 0) {
    const hint = tutorialHints.find(h => player.x < h.untilX);
    if (hint) {
      ctx.fillStyle = "#67c8ff";
      ctx.textAlign = "center";
      ctx.fillText(hint.text, 640, 58);
    }
  }
  ctx.fillStyle = "#1b2d25";
  ctx.fillRect(1130, 14, 62, 36); ctx.fillRect(1204, 14, 62, 36);
  ctx.fillStyle = "#dff9ec";
  ctx.textAlign = "center";
  ctx.fillText("PAUSE", 1161, 38); ctx.fillText("RESTART", 1235, 38);
  ctx.restore();
}

function drawDebug() {
  ctx.save();
  ctx.fillStyle = "rgba(3, 8, 6, 0.82)";
  ctx.fillRect(12, 12, 230, 175);
  ctx.strokeStyle = "#62e6a7";
  ctx.strokeRect(12.5, 12.5, 229, 174);
  ctx.fillStyle = "#62e6a7";
  ctx.font = "16px Consolas";
  ctx.textAlign = "left";
  ctx.fillText(`FPS: ${debug.fps.toFixed(1)}`, 26, 38);
  ctx.fillText(`STATE: ${gameState}`, 26, 62);
  ctx.fillText("FIXED: 120 Hz", 26, 86);
  const active = [...input.keys].concat(input.mouse.down ? ["Mouse"] : []).join(", ") || "None";
  ctx.fillText(`INPUT: ${active.slice(0, 24)}`, 26, 110);
  ctx.fillText(`INV ${debug.invincible ? "ON" : "OFF"}  COLL ${debug.collision ? "ON" : "OFF"}  NET ${debug.network ? "ON" : "OFF"}`, 26, 134);
  if (debug.network) {
    ctx.fillText(network.nodes.filter(n => n.powered).map(n => n.id).join(","), 26, 158);
  }
  ctx.restore();
}

function update(dt) {
  if (wasPressed("Enter") && gameState === STATE.MENU) gameState = STATE.PLAYING;
  if (gameState === STATE.MENU && input.mouse.pressed && input.mouse.x > 520 && input.mouse.x < 760 &&
      input.mouse.y > 470 && input.mouse.y < 524) gameState = STATE.PLAYING;
  if (wasPressed("Enter") && gameState === STATE.LEVEL_COMPLETE) LevelManager.nextLevel();
  if (wasPressed("Escape")) {
    if (gameState === STATE.PLAYING) gameState = STATE.PAUSED;
    else if (gameState === STATE.PAUSED) gameState = STATE.PLAYING;
  }
  if (wasPressed("KeyR") && [STATE.PLAYING, STATE.PAUSED, STATE.GAME_OVER].includes(gameState)) {
    LevelManager.restartLevel();
    gameState = STATE.PLAYING;
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 300 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  rotor.powered = network.nodes.find(n => n.id === "R1")?.powered === true;
  rotor.speed += ((rotor.powered ? 3 : 0) - rotor.speed) * Math.min(1, dt * (rotor.powered ? 1.2 : 0.45));
  rotor.percent = rotor.speed / 3;
  rotor.angle += rotor.speed * dt;
  elevator.progress += (rotor.percent - elevator.progress) * Math.min(1, dt * 0.8);
  elevator.previousY = elevator.y;
  elevator.y = elevator.baseY - elevator.progress * 190;
  for (const tile of fragileTiles) {
    if (!tile.collapsed && player.x + player.w > tile.x && player.x < tile.x + tile.w &&
        player.y + player.h >= tile.y - 2 && player.y + player.h <= tile.y + 8) {
      if (tile.countdown === null) tile.countdown = 2;
    }
    if (tile.countdown !== null && !tile.collapsed) {
      tile.countdown = Math.max(0, tile.countdown - dt);
      if (tile.countdown === 0) tile.collapsed = true;
    }
  }
  for (const cloud of sporeClouds) {
    cloud.phase += dt * cloud.speed / 180;
    cloud.x = 680 + Math.cos(cloud.phase) * 180;
    cloud.y = 330 + Math.sin(cloud.phase * 2) * 35;
  }
  for (const edge of network.edges) {
    edge.disrupted = sporeClouds.some(c => Math.hypot(c.x - 300, c.y - 480) < c.r);
  }
  for (const cloud of sporeClouds) {
    const dx = player.x + player.w / 2 - cloud.x;
    const dy = player.y + player.h / 2 - cloud.y;
    if (!debug.invincible && dx * dx + dy * dy < (cloud.r * 0.75) ** 2 && player.invulnerable <= 0) {
      player.health--;
      player.invulnerable = 1.5;
      damageModel.shake = 0.35;
      damageModel.tint = 0.45;
      if (player.health <= 0) gameState = STATE.GAME_OVER;
    }
  }
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  const doorPowered = network.nodes.find(n => n.id === "door")?.powered;
  if (doorPowered && player.x + player.w > exitDoor.x && player.x < exitDoor.x + exitDoor.w &&
      player.y + player.h > exitDoor.y) gameState = STATE.LEVEL_COMPLETE;
  damageModel.shake = Math.max(0, damageModel.shake - dt);
  damageModel.tint = Math.max(0, damageModel.tint - dt);
  if (player.y > 700) gameState = STATE.GAME_OVER;
  if (!network.nodes.find(n => n.id === "door")?.powered) damageModel.criticalDeadTime += dt;
  else damageModel.criticalDeadTime = 0;
  if (damageModel.criticalDeadTime > damageModel.criticalLimit) gameState = STATE.GAME_OVER;
  if (gameState !== STATE.PLAYING) return;
  if (input.mouse.pressed) {
    if (input.mouse.x > 1130 && input.mouse.x < 1192 && input.mouse.y < 50) gameState = STATE.PAUSED;
    if (input.mouse.x > 1204 && input.mouse.x < 1266 && input.mouse.y < 50) LevelManager.restartLevel();
  }

  for (const c of commutators) {
    const dx = player.x + player.w / 2 - c.x;
    const dy = player.y + player.h / 2 - c.y;
    c.inRange = dx * dx + dy * dy < 95 * 95;
    if (c.inRange && (wasPressed("KeyE") || (input.mouse.pressed && Math.hypot(input.mouse.x - c.x, input.mouse.y - c.y) < c.r + 18))) {
      c.position = (c.position + 1) % c.positions;
      c.targetPosition = c.position;
      propagateNetwork();
      AudioManager.switch();
    }
    const targetAngle = c.targetPosition * Math.PI * 2 / c.positions;
    let delta = targetAngle - c.angle;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta));
    c.angle += delta * Math.min(1, dt * 8);
  }

  const left = isKey("KeyA") || isKey("ArrowLeft");
  const right = isKey("KeyD") || isKey("ArrowRight");
  const jump = wasPressed("Space") || wasPressed("ArrowUp");
  const axis = (right ? 1 : 0) - (left ? 1 : 0);
  const target = axis * 300;
  const accel = player.grounded ? 1800 : 900;
  if (axis !== 0) {
    player.vx += Math.sign(target - player.vx) * Math.min(Math.abs(target - player.vx), accel * dt);
    player.facing = axis;
  } else {
    const drag = player.grounded ? 2200 : 450;
    player.vx -= Math.sign(player.vx) * Math.min(Math.abs(player.vx), drag * dt);
  }

  if (player.grounded) player.coyote = 0.1;
  else player.coyote = Math.max(0, player.coyote - dt);
  if (jump) player.jumpBuffer = 0.1;
  else player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
  if (player.jumpBuffer > 0 && player.coyote > 0) {
    player.vy = -620;
    player.grounded = false;
    player.coyote = 0;
    player.jumpBuffer = 0;
    AudioManager.jump();
  }
  if (!(isKey("Space") || isKey("ArrowUp")) && player.vy < -180) player.vy += 1800 * dt;
  player.vy += 1500 * dt;

  player.x += player.vx * dt;
  for (const p of platforms) {
    if (player.x + player.w > p.x && player.x < p.x + p.w &&
        player.y + player.h > p.y && player.y < p.y + p.h) {
      if (player.vx > 0) player.x = p.x - player.w;
      if (player.vx < 0) player.x = p.x + p.w;
      player.vx = 0;
    }
  }

  player.grounded = false;
  player.y += player.vy * dt;
  for (const p of platforms) {
    if (p.kind === "oneway" && player.vy < 0) continue;
    if (player.x + player.w > p.x && player.x < p.x + p.w &&
        player.y + player.h > p.y && player.y < p.y + p.h) {
      if (player.vy > 0) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.grounded = true;
      } else if (player.vy < 0) {
        player.y = p.y + p.h;
        player.vy = 0;
      }
    }
  }
  if (player.x + player.w > elevator.x && player.x < elevator.x + elevator.w &&
      player.y + player.h >= elevator.previousY && player.y + player.h <= elevator.y + elevator.h + 8 &&
      player.vy >= 0) {
    player.y = elevator.y - player.h;
    player.y += elevator.y - elevator.previousY;
    player.vy = 0;
    player.grounded = true;
  }
  player.x = Math.max(20, Math.min(LOGICAL_WIDTH - player.w - 20, player.x));
}

function render() {
  if (gameState === STATE.MENU) drawMenu();
  else {
    drawBackground();
    if (debug.collision) {
      ctx.strokeStyle = "#67c8ff";
      ctx.strokeRect(player.x, player.y, player.w, player.h);
      for (const p of platforms) ctx.strokeRect(p.x, p.y, p.w, p.h);
    }
    if (damageModel.tint > 0) {
      ctx.fillStyle = `rgba(255, 95, 103, ${damageModel.tint * 0.18})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }
    for (const p of platforms) drawPlatform(p);
    drawCommutators();
    drawWires();
    drawRotorAndElevator();
    drawFragileTiles();
    drawSporeClouds();
    drawExitDoor();
    drawPolish();
    drawPlayer();
    ctx.fillStyle = "#dff9ec";
    ctx.font = "18px Consolas";
    ctx.textAlign = "left";
    ctx.fillText(`L${LevelManager.index + 1}  ${LEVELS[LevelManager.index].name}`, 260, 38);
    ctx.fillStyle = "#62e6a7";
    ctx.fillText(LEVELS[LevelManager.index].objective, 260, 64);
  }
  drawStateOverlay();
  if (gameState !== STATE.MENU) drawHUD();
  if (debug.show) drawDebug();
}

function drawStateOverlay() {
  if (gameState === STATE.PLAYING) return;
  ctx.fillStyle = "rgba(3, 8, 6, 0.72)";
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  ctx.fillStyle = "#dff9ec";
  ctx.textAlign = "center";
  ctx.font = "700 54px Segoe UI";
  const title = { PAUSED: "PAUSED", LEVEL_COMPLETE: "LEVEL COMPLETE", GAME_OVER: "CRITICAL SYSTEM FAILURE", VICTORY: "VICTORY" }[gameState] || "";
  ctx.fillText(title, 640, 300);
  ctx.fillStyle = "#62e6a7";
  ctx.font = "22px Consolas";
  ctx.fillText(gameState === STATE.PAUSED ? "ESC Resume  |  R Restart" : "R Restart  |  Enter Continue", 640, 350);
}

function frame(now) {
  const frameTime = Math.min((now - lastTime) / 1000, 0.25);
  lastTime = now;
  accumulator += frameTime;

  debug.frames++;
  debug.fpsTime += frameTime;
  if (debug.fpsTime >= 0.5) {
    debug.fps = debug.frames / debug.fpsTime;
    debug.frames = 0;
    debug.fpsTime = 0;
  }

  while (accumulator >= FIXED_STEP) {
    update(FIXED_STEP);
    accumulator -= FIXED_STEP;
  }
  render();
  endFrameInput();
  LevelManager.loadLevel(0);
  propagateNetwork();
  requestAnimationFrame(frame);
}

window.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) event.preventDefault();
  if (!input.keys.has(event.code)) input.pressed.add(event.code);
  input.keys.add(event.code);
  if (event.key === "F1") {
    event.preventDefault();
    debug.show = !debug.show;
  }
  if (event.code === "KeyM") AudioManager.muted = !AudioManager.muted;
  if (event.code === "F2") LevelManager.nextLevel();
  if (event.code === "F3") debug.invincible = !debug.invincible;
  if (event.code === "F4") debug.collision = !debug.collision;
  if (event.code === "F5") debug.network = !debug.network;
});
window.addEventListener("keyup", (event) => {
  input.keys.delete(event.code);
  input.released.add(event.code);
});

requestAnimationFrame(frame);
