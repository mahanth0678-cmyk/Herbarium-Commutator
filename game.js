"use strict";

const canvas = document.getElementById("game");
const context = canvas.getContext("2d");

const PLAYER_CONSTANTS = Object.freeze({
  width: 46,
  height: 62,
  acceleration: 2200,
  maxSpeed: 340,
  friction: 2400,
  gravity: 1900,
  jumpSpeed: 670,
  coyoteTime: 0.1,
  jumpBufferTime: 0.1,
  floorY: 650
});

const heldKeys = new Set();
const jumpKeys = new Set(["KeyW", "Space", "ArrowUp"]);
const dropKeys = new Set(["KeyS", "ArrowDown"]);

const LEVELS = Object.freeze({
  reactor: Object.freeze({
    name: "The Central Commutator Reactor",
    spawn: Object.freeze({ x: 90, y: 588 }),
    stages: 3,
    platforms: Object.freeze([
      Object.freeze({ x: 0, y: 650, width: 1280, height: 70, kind: "solid" }),
      Object.freeze({ x: 260, y: 560, width: 160, height: 18, kind: "crumble" }),
      Object.freeze({ x: 500, y: 540, width: 190, height: 24, kind: "solid" }),
      Object.freeze({ x: 780, y: 560, width: 180, height: 18, kind: "crumble" })
    ]),
    devices: Object.freeze([
      Object.freeze({ id: "q1", x: 330, y: 520, width: 32, height: 40, kind: "commutator", orientations: 2, targetOrientation: 1 }),
      Object.freeze({ id: "q2", x: 600, y: 500, width: 32, height: 40, kind: "commutator", orientations: 2, targetOrientation: 1 }),
      Object.freeze({ id: "q3", x: 850, y: 520, width: 32, height: 40, kind: "commutator", orientations: 2, targetOrientation: 1 })
    ]),
    source: Object.freeze({ x: 160, y: 535, width: 40, height: 40 }),
    wires: Object.freeze([
      Object.freeze({ id: "source-q1", from: "source", to: "q1" }),
      Object.freeze({ id: "q1-q2", from: "q1", to: "q2" }),
      Object.freeze({ id: "q2-q3", from: "q2", to: "q3" }),
      Object.freeze({ id: "q3-core", from: "q3", to: "core" })
    ]),
    hazards: Object.freeze([
      Object.freeze({ id: "central-lock", x: 620, y: 430, width: 70, height: 70, kind: "rotor", powered: true, speed: 3.6 }),
      Object.freeze({ id: "reactor-spore", x: 820, y: 390, width: 110, height: 110, kind: "spore", path: Object.freeze({ axis: "x", distance: 200, speed: 1.7 }) })
    ]),
    core: Object.freeze({ x: 1180, y: 570, width: 44, height: 80, kind: "power-core" })
  }),
  sequenceVault: Object.freeze({
    name: "The Sequence Seed Vault",
    spawn: Object.freeze({ x: 90, y: 588 }),
    platforms: Object.freeze([
      Object.freeze({ x: 0, y: 650, width: 1280, height: 70, kind: "solid" }),
      Object.freeze({ x: 250, y: 560, width: 210, height: 24, kind: "solid" }),
      Object.freeze({ x: 540, y: 540, width: 190, height: 24, kind: "solid" }),
      Object.freeze({ x: 820, y: 560, width: 250, height: 24, kind: "solid" })
    ]),
    devices: Object.freeze([
      Object.freeze({ id: "v1", x: 300, y: 520, width: 32, height: 40, kind: "commutator", orientations: 2, targetOrientation: 1, sequenceGroup: "vault", sequenceOrder: 1 }),
      Object.freeze({ id: "v2", x: 620, y: 500, width: 32, height: 40, kind: "commutator", orientations: 2, targetOrientation: 1, sequenceGroup: "vault", sequenceOrder: 2 }),
      Object.freeze({ id: "v3", x: 890, y: 520, width: 32, height: 40, kind: "commutator", orientations: 2, targetOrientation: 1, sequenceGroup: "vault", sequenceOrder: 3 })
    ]),
    source: Object.freeze({ x: 160, y: 535, width: 40, height: 40 }),
    wires: Object.freeze([
      Object.freeze({ id: "source-v1", from: "source", to: "v1" }),
      Object.freeze({ id: "v1-v2", from: "v1", to: "v2" }),
      Object.freeze({ id: "v2-v3", from: "v2", to: "v3" }),
      Object.freeze({ id: "v3-core", from: "v3", to: "core" }),
      Object.freeze({ id: "source-v3", from: "source", to: "v3" })
    ]),
    hazards: Object.freeze([
      Object.freeze({ id: "vault-spore", x: 500, y: 410, width: 100, height: 100, kind: "spore", path: Object.freeze({ axis: "x", distance: 170, speed: 1.4 }) })
    ]),
    core: Object.freeze({ x: 1180, y: 570, width: 44, height: 80, kind: "power-core" })
  }),
  rotorOrangery: Object.freeze({
    name: "The Rotor Orangery",
    spawn: Object.freeze({ x: 90, y: 588 }),
    platforms: Object.freeze([
      Object.freeze({ x: 0, y: 650, width: 1280, height: 70, kind: "solid" }),
      Object.freeze({ x: 280, y: 540, width: 220, height: 24, kind: "solid" }),
      Object.freeze({ x: 620, y: 540, width: 180, height: 24, kind: "solid" }),
      Object.freeze({ x: 930, y: 540, width: 220, height: 24, kind: "solid" })
    ]),
    devices: Object.freeze([
      Object.freeze({ id: "r1", x: 340, y: 500, width: 32, height: 40, kind: "commutator", orientations: 2, targetOrientation: 1 }),
      Object.freeze({ id: "r2", x: 690, y: 500, width: 32, height: 40, kind: "commutator", orientations: 2, targetOrientation: 1 })
    ]),
    source: Object.freeze({ x: 180, y: 535, width: 40, height: 40 }),
    wires: Object.freeze([
      Object.freeze({ id: "source-r1", from: "source", to: "r1" }),
      Object.freeze({ id: "r1-rotor", from: "r1", to: "bridge-rotor" }),
      Object.freeze({ id: "rotor-r2", from: "bridge-rotor", to: "r2" }),
      Object.freeze({ id: "r2-core", from: "r2", to: "core" })
    ]),
    hazards: Object.freeze([
      Object.freeze({ id: "bridge-rotor", x: 760, y: 500, width: 54, height: 54, kind: "rotor", powered: true, speed: 2.4 })
    ]),
    core: Object.freeze({ x: 1180, y: 570, width: 44, height: 80, kind: "power-core" })
  }),
  contaminated: Object.freeze({
    name: "The Contaminated Glasshouse",
    spawn: Object.freeze({ x: 90, y: 588 }),
    platforms: Object.freeze([
      Object.freeze({ x: 0, y: 650, width: 1280, height: 70, kind: "solid" }),
      Object.freeze({ x: 260, y: 540, width: 220, height: 24, kind: "solid" }),
      Object.freeze({ x: 560, y: 500, width: 120, height: 24, kind: "solid", movement: Object.freeze({ axis: "y", distance: 120, speed: 55 }) }),
      Object.freeze({ x: 760, y: 560, width: 260, height: 18, kind: "crumble" }),
      Object.freeze({ x: 1080, y: 480, width: 160, height: 24, kind: "solid" })
    ]),
    devices: Object.freeze([
      Object.freeze({ id: "c1", x: 330, y: 500, width: 32, height: 40, kind: "commutator", orientations: 2, targetOrientation: 1 }),
      Object.freeze({ id: "c2", x: 860, y: 520, width: 32, height: 40, kind: "commutator", orientations: 2, targetOrientation: 1 })
    ]),
    source: Object.freeze({ x: 180, y: 535, width: 40, height: 40 }),
    wires: Object.freeze([
      Object.freeze({ id: "source-c1", from: "source", to: "c1" }),
      Object.freeze({ id: "c1-c2", from: "c1", to: "c2" }),
      Object.freeze({ id: "c2-core", from: "c2", to: "core" })
    ]),
    hazards: Object.freeze([
      Object.freeze({ id: "spore-2", x: 650, y: 380, width: 100, height: 100, kind: "spore", path: Object.freeze({ axis: "x", distance: 140, speed: 0.8 }) })
    ]),
    core: Object.freeze({ x: 1180, y: 570, width: 44, height: 80, kind: "power-core" })
  }),
  awakening: Object.freeze({
    name: "The Awakening Conservatory",
    spawn: Object.freeze({ x: 120, y: 588 }),
    tutorial: Object.freeze([
      "A/D or arrows to move",
      "W/Space to jump",
      "E or click to flip a commutator"
    ]),
    platforms: Object.freeze([
      Object.freeze({ x: 0, y: 650, width: 1280, height: 70, kind: "solid" }),
      Object.freeze({ x: 370, y: 560, width: 460, height: 24, kind: "solid" }),
      Object.freeze({ x: 900, y: 560, width: 120, height: 18, kind: "crumble" })
    ]),
    devices: Object.freeze([
      Object.freeze({ id: "a1", x: 410, y: 520, width: 32, height: 40, kind: "commutator", orientations: 2, targetOrientation: 1 }),
      Object.freeze({ id: "a2", x: 560, y: 520, width: 32, height: 40, kind: "commutator", orientations: 2, targetOrientation: 1 }),
      Object.freeze({ id: "a3", x: 710, y: 520, width: 32, height: 40, kind: "commutator", orientations: 2, targetOrientation: 1 })
    ]),
    source: Object.freeze({ x: 260, y: 535, width: 40, height: 40 }),
    wires: Object.freeze([
      Object.freeze({ id: "source-a1", from: "source", to: "a1" }),
      Object.freeze({ id: "a1-a2", from: "a1", to: "a2" }),
      Object.freeze({ id: "a2-a3", from: "a2", to: "a3" }),
      Object.freeze({ id: "a3-core", from: "a3", to: "core" })
    ]),
    hazards: Object.freeze([
      Object.freeze({ id: "slow-rotor", x: 1060, y: 500, width: 54, height: 54, kind: "rotor", powered: false, speed: 1.1 })
    ]),
    core: Object.freeze({ x: 1180, y: 570, width: 44, height: 80, kind: "power-core" })
  }),
  foundation: Object.freeze({
    name: "Foundation Test Chamber",
    spawn: Object.freeze({ x: 617, y: 588 }),
    platforms: Object.freeze([
      Object.freeze({ x: 0, y: 650, width: 1280, height: 70, kind: "solid" }),
      Object.freeze({ x: 300, y: 560, width: 220, height: 24, kind: "solid" }),
      Object.freeze({ x: 620, y: 560, width: 140, height: 18, kind: "thin" }),
      Object.freeze({ x: 760, y: 560, width: 100, height: 18, kind: "crumble" }),
      Object.freeze({
        x: 860,
        y: 560,
        width: 160,
        height: 24,
        kind: "solid",
        movement: Object.freeze({ axis: "x", distance: 180, speed: 70 })
      }),
      Object.freeze({
        id: "test-spore",
        x: 760,
        y: 430,
        width: 90,
        height: 90,
        kind: "spore",
        path: Object.freeze({ axis: "x", distance: 100, speed: 1.2 })
      })
    ]),
    devices: Object.freeze([
      Object.freeze({
        id: "test-switch",
        x: 410,
        y: 520,
        width: 32,
        height: 40,
        kind: "commutator",
        orientations: 3,
        targetOrientation: 1,
        sequenceGroup: "foundation",
        sequenceOrder: 1
      })
    ]),
    source: Object.freeze({ x: 220, y: 535, width: 40, height: 40 }),
    wires: Object.freeze([
      Object.freeze({ id: "source-switch", from: "source", to: "test-switch" }),
      Object.freeze({ id: "switch-core", from: "test-switch", to: "core" })
    ]),
    hazards: Object.freeze([
      Object.freeze({
        id: "test-rotor",
        x: 1060,
        y: 500,
        width: 54,
        height: 54,
        kind: "rotor",
        powered: false,
        speed: 3.2
      })
    ]),
    core: Object.freeze({ x: 1180, y: 570, width: 44, height: 80, kind: "power-core" })
  })
});

let activeLevel = null;
let platforms = [];
let devices = [];
let hazards = [];
let core = null;
let levelElapsed = 0;
let circuit = null;
let powerMeter = 0;
let currentParticles = [];
let sequenceProgress = new Map();
let health = 3;
let reactorStage = 1;
let reactorCheckpoint = null;
let effects = [];
let screenShake = 0;
let transitionTimer = 0;
let audioContext = null;
let muted = false;
let ambientTimer = 0;
let menuMode = "main";
let unlockedLevel = 1;

const LEVEL_KEYS = ["awakening", "contaminated", "rotorOrangery", "sequenceVault", "reactor"];

try {
  unlockedLevel = Number(localStorage.getItem("herbarium-unlocked") || 1);
} catch (error) {
  unlockedLevel = 1;
}

function updateAudio(deltaTime) {
  ambientTimer += deltaTime;
  if (ambientTimer >= 2.2) {
    ambientTimer = 0;
    playTone(110 + Math.sin(levelElapsed) * 12, 0.8, "triangle", 0.018);
  }
  if (core?.connected && ambientTimer > 1.1) {
    playTone(55, 0.08, "sawtooth", 0.012);
  }
}

function unlockNextLevel() {
  const index = LEVEL_KEYS.indexOf(activeLevel === LEVELS.awakening ? "awakening" :
    activeLevel === LEVELS.contaminated ? "contaminated" :
    activeLevel === LEVELS.rotorOrangery ? "rotorOrangery" :
    activeLevel === LEVELS.sequenceVault ? "sequenceVault" :
    "reactor");
  unlockedLevel = Math.max(unlockedLevel, Math.min(5, index + 2));
  try {
    localStorage.setItem("herbarium-unlocked", String(unlockedLevel));
  } catch (error) {
    // localStorage can be unavailable in privacy modes.
  }
}

function createPlatforms(levelPlatforms) {
  return levelPlatforms.map((blueprint) => ({
    ...blueprint,
    movement: blueprint.movement ? { ...blueprint.movement } : undefined,
    startX: blueprint.x,
    startY: blueprint.y,
    previousX: blueprint.x,
    previousY: blueprint.y,
    deltaX: 0,
    deltaY: 0,
    movementPhase: 0,
    crumbleState: blueprint.kind === "crumble" ? "stable" : null,
    crumbleTimer: 0,
    reformTimer: 0
  }));
}

function damagePlayer(amount) {
  if (player.invulnerableTimer > 0) {
    return;
  }
  health = Math.max(0, health - amount);
  player.invulnerableTimer = 0.9;
  if (health <= 0) {
    stateMachine.enter(STATES.GAME_OVER);
  }
}

function updateSporeHealth(deltaTime) {
  hazards.forEach((hazard) => {
    if (hazard.kind !== "spore") {
      return;
    }
    const playerCenterX = player.x + PLAYER_CONSTANTS.width / 2;
    const playerCenterY = player.y + PLAYER_CONSTANTS.height / 2;
    const cloudCenterX = hazard.x + hazard.width / 2;
    const cloudCenterY = hazard.y + hazard.height / 2;
    if (Math.hypot(playerCenterX - cloudCenterX,
                    playerCenterY - cloudCenterY) < hazard.width * 0.55) {
      damagePlayer(deltaTime * 0.8);
      playSound("spore");
    }
  });
}

function updateSporeDrift() {
  hazards.forEach((hazard) => {
    if (hazard.kind !== "spore") {
      return;
    }
    devices.forEach((device) => {
      const overlaps = hazard.x < device.x + device.width &&
        hazard.x + hazard.width > device.x &&
        hazard.y < device.y + device.height &&
        hazard.y + hazard.height > device.y;
      device.disabled = overlaps;
    });
  });
}

function loadLevel(levelData) {
  if (!levelData || !levelData.spawn || !Array.isArray(levelData.platforms)) {
    throw new Error("Invalid level data");
  }

  // Level objects are cloned so restart always restores every timer and state.
  activeLevel = levelData;
  platforms = createPlatforms(levelData.platforms);
  devices = levelData.devices.map((device) => ({
    ...device,
    phase: 0,
    orientation: 0,
    orientationCount: device.orientations || 2,
    flipTimer: 0,
    flipDuration: 0.28
  }));
  hazards = levelData.hazards.map((hazard) => ({
    ...hazard,
    phase: 0,
    startX: hazard.x,
    startY: hazard.y
  }));
  core = {
    ...levelData.core,
    phase: 0
  };
  const sourceNode = { ...levelData.source };
  circuit = {
    source: sourceNode,
    wires: levelData.wires || [],
    nodes: new Map([
      ["source", sourceNode],
      ...devices.map((device) => [device.id, device]),
      ...hazards.map((hazard) => [hazard.id, hazard]),
      ["core", core]
    ])
  };
  powerMeter = 0;
  currentParticles = [];
  sequenceProgress = new Map();
  health = 3;
  reactorStage = 1;
  reactorCheckpoint = null;
  effects = [];
  screenShake = 0;
  transitionTimer = 0.35;
  devices.forEach((device) => {
    if (device.sequenceGroup) {
      sequenceProgress.set(device.sequenceGroup, 0);
    }
  });
  recalculateCircuit();
  levelElapsed = 0;

  heldKeys.clear();
  player.reset(levelData.spawn);
}

function restartLevel() {
  if (!activeLevel) {
    throw new Error("No active level to restart");
  }
  loadLevel(activeLevel);
}

function updateLevelObjects(deltaTime) {
  levelElapsed += deltaTime;
  devices.forEach((device) => {
    device.phase += deltaTime;
    device.flipTimer = Math.max(0, device.flipTimer - deltaTime);
  });
  hazards.forEach((hazard) => {
    hazard.phase += deltaTime;
    hazard.connected = circuit?.nodes.get(hazard.id)?.connected || false;
    if (hazard.kind === "spore" && hazard.path) {
      const offset = Math.sin(hazard.phase * hazard.path.speed) *
        hazard.path.distance;
      hazard.x = hazard.startX + (hazard.path.axis === "x" ? offset : 0);
      hazard.y = hazard.startY + (hazard.path.axis === "y" ? offset : 0);
    }
    if (hazard.kind === "rotor" && (!hazard.powered || hazard.connected)) {
      hazard.angle = (hazard.angle || 0) + hazard.speed * deltaTime;
    }
  });
  core.phase += deltaTime;
}

function getReachableDevice() {
  const playerCenterX = player.x + PLAYER_CONSTANTS.width / 2;
  const playerCenterY = player.y + PLAYER_CONSTANTS.height / 2;

  return devices.find((device) => {
    const deviceCenterX = device.x + device.width / 2;
    const deviceCenterY = device.y + device.height / 2;
    const distance = Math.hypot(
      playerCenterX - deviceCenterX,
      playerCenterY - deviceCenterY
    );
    return distance <= 110;
  }) || null;
}

function flipCommutator(device) {
  if (!device || device.kind !== "commutator") {
    return false;
  }

  if (device.orientationCount < 2 || device.orientationCount > 4) {
    throw new Error("Commutator orientation count must be between 2 and 4");
  }

  if (device.sequenceGroup) {
    const nextOrder = sequenceProgress.get(device.sequenceGroup) + 1;
    if (device.sequenceOrder !== nextOrder) {
      devices.forEach((groupDevice) => {
        if (groupDevice.sequenceGroup === device.sequenceGroup) {
          groupDevice.orientation = 0;
          groupDevice.flipTimer = groupDevice.flipDuration;
        }
      });
      sequenceProgress.set(device.sequenceGroup, 0);
      recalculateCircuit();
      return false;
    }
    sequenceProgress.set(device.sequenceGroup, nextOrder);
  }

  device.orientation = (device.orientation + 1) % device.orientationCount;
  device.flipTimer = device.flipDuration;
  playSound("switch");
  spawnEffect(device.x + device.width / 2, device.y, "spark", 12);
  recalculateCircuit();
  return true;
}

function spawnEffect(x, y, kind, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.PI * 2 * i / count;
    effects.push({
      x,
      y,
      kind,
      vx: Math.cos(angle) * (40 + Math.random() * 80),
      vy: Math.sin(angle) * (40 + Math.random() * 80),
      life: 0.5 + Math.random() * 0.35
    });
  }
}

function updateEffects(deltaTime) {
  screenShake = Math.max(0, screenShake - deltaTime * 18);
  transitionTimer = Math.max(0, transitionTimer - deltaTime);
  effects.forEach((effect) => {
    effect.life -= deltaTime;
    effect.x += effect.vx * deltaTime;
    effect.y += effect.vy * deltaTime;
    effect.vy += deltaTime * 120;
  });
  effects = effects.filter((effect) => effect.life > 0);
}

function drawEffects() {
  effects.forEach((effect) => {
    context.fillStyle = effect.kind === "spark" ? "#d4e157" : "#82d4a5";
    context.beginPath();
    context.arc(effect.x, effect.y, effect.kind === "spark" ? 3 : 5, 0, Math.PI * 2);
    context.fill();
  });
}

function ensureAudio() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioContext = new AudioContextClass();
    }
  }
  if (audioContext?.state === "suspended") {
    audioContext.resume();
  }
}

function playTone(frequency, duration, type = "sine", volume = 0.08) {
  if (muted) {
    return;
  }
  ensureAudio();
  if (!audioContext) {
    return;
  }
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
  gain.gain.setValueAtTime(volume, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    audioContext.currentTime + duration
  );
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

function playSound(name) {
  const sounds = {
    jump: [420, 0.12, "square", 0.05],
    switch: [620, 0.09, "sine", 0.07],
    crumble: [110, 0.35, "sawtooth", 0.09],
    rotor: [74, 0.18, "sawtooth", 0.035],
    spore: [180, 0.28, "triangle", 0.045],
    victory: [880, 0.45, "sine", 0.08],
    failure: [95, 0.55, "square", 0.08]
  };
  const sound = sounds[name];
  if (sound) {
    playTone(...sound);
  }
}

function recalculateCircuit() {
  if (!circuit) {
    return;
  }

  // Breadth-first propagation starts at the source and stops at broken links.
  circuit.nodes.forEach((node) => {
    node.circuitState = node.kind === "commutator" ?
      "incomplete" : "misaligned";
    node.connected = false;
  });

  const source = circuit.nodes.get("source");
  source.circuitState = "connected";
  source.connected = true;
  const queue = ["source"];
  const visited = new Set(queue);

  while (queue.length > 0) {
    const nodeId = queue.shift();
    const outgoing = circuit.wires.filter((wire) => wire.from === nodeId);

    outgoing.forEach((wire) => {
      const target = circuit.nodes.get(wire.to);
      if (!target || visited.has(wire.to)) {
        return;
      }

      const sourceNode = circuit.nodes.get(nodeId);
      const sourceAllows = sourceNode.kind !== "commutator" ||
        sourceNode.orientation === sourceNode.targetOrientation;
      const targetAllows = target.kind !== "commutator" ||
        target.orientation === target.targetOrientation;

      if (sourceAllows && targetAllows) {
        target.circuitState = "connected";
        target.connected = true;
        visited.add(wire.to);
        queue.push(wire.to);
      } else {
        target.circuitState = target.kind === "commutator" &&
          target.orientation !== target.targetOrientation
          ? "misaligned"
          : "incomplete";
      }
    });
  }

  const coreNode = circuit.nodes.get("core");
  powerMeter = coreNode.connected ? 100 : 0;
  currentParticles = circuit.wires
    .filter((wire) => {
      const from = circuit.nodes.get(wire.from);
      const to = circuit.nodes.get(wire.to);
      return from?.connected && to?.connected;
    })
    .map((wire) => ({
      wire,
      progress: 0,
      speed: 0.45
    }));
}

function updateCircuit(deltaTime) {
  currentParticles.forEach((particle) => {
    particle.progress = (particle.progress + particle.speed * deltaTime) % 1;
  });
  const targetPower = core.connected ? 100 : 0;
  powerMeter += (targetPower - powerMeter) *
    Math.min(1, deltaTime * 5);
}

function interactWithReachableDevice() {
  if (stateMachine.current !== STATES.PLAYING) {
    return;
  }

  const device = getReachableDevice();
  if (flipCommutator(device)) {
    player.requestInteract();
    return;
  }

  const coreDistance = Math.hypot(
    player.x + PLAYER_CONSTANTS.width / 2 - core.x - core.width / 2,
    player.y + PLAYER_CONSTANTS.height / 2 - core.y - core.height / 2
  );
  if (coreDistance <= 110 && powerMeter >= 100 && core.connected) {
    if (activeLevel.stages && reactorStage < activeLevel.stages) {
      reactorCheckpoint = {
        x: player.x,
        y: player.y,
        stage: reactorStage
      };
      reactorStage += 1;
      player.requestInteract();
    } else {
      unlockNextLevel();
      stateMachine.enter(
        activeLevel === LEVELS.reactor ? STATES.VICTORY : STATES.LEVEL_COMPLETE
      );
    }
  }
}

function getCanvasPoint(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - bounds.left) * canvas.width / bounds.width,
    y: (event.clientY - bounds.top) * canvas.height / bounds.height
  };
}

function updatePlatforms(deltaTime) {
  platforms.forEach((platform) => {
    platform.previousX = platform.x;
    platform.previousY = platform.y;

    if (platform.movement) {
      platform.movementPhase += platform.movement.speed * deltaTime;
      const offset = Math.sin(platform.movementPhase / platform.movement.distance) *
        platform.movement.distance;
      platform.x = platform.startX + (platform.movement.axis === "x" ? offset : 0);
      platform.y = platform.startY + (platform.movement.axis === "y" ? offset : 0);
    }

    platform.deltaX = platform.x - platform.previousX;
    platform.deltaY = platform.y - platform.previousY;
  });
}

function updateCrumblePlatforms(deltaTime) {
  platforms.forEach((platform) => {
    if (platform.kind !== "crumble") {
      return;
    }

    // Collapse is fixed at 2 seconds; reform waits 4 seconds and avoids the player.
    if (platform.crumbleState === "crumbling") {
      platform.crumbleTimer += deltaTime;
      if (platform.crumbleTimer >= 2) {
        platform.crumbleState = "collapsed";
        platform.reformTimer = 0;
        playSound("crumble");
        if (player.supportPlatform === platform) {
          player.supportPlatform = null;
        }
      }
    } else if (platform.crumbleState === "collapsed") {
      platform.reformTimer += deltaTime;
      const playerBox = {
        left: player.x,
        right: player.x + PLAYER_CONSTANTS.width,
        top: player.y,
        bottom: player.y + PLAYER_CONSTANTS.height
      };
      const playerOverlaps = playerBox.right > platform.x &&
        playerBox.left < platform.x + platform.width &&
        playerBox.bottom > platform.y &&
        playerBox.top < platform.y + platform.height;

      if (platform.reformTimer >= 4 && !playerOverlaps) {
        platform.crumbleState = "stable";
        platform.crumbleTimer = 0;
        platform.reformTimer = 0;
      }
    }
  });
}

function overlapsHorizontal(playerBox, platform) {
  return playerBox.right > platform.x &&
    playerBox.left < platform.x + platform.width &&
    playerBox.bottom > platform.y &&
    playerBox.top < platform.y + platform.height;
}

const player = {
  x: (canvas.width - PLAYER_CONSTANTS.width) / 2,
  y: PLAYER_CONSTANTS.floorY - PLAYER_CONSTANTS.height,
  velocityX: 0,
  velocityY: 0,
  grounded: true,
  supportPlatform: null,
  coyoteTimer: PLAYER_CONSTANTS.coyoteTime,
  jumpBufferTimer: 0,
  dropThroughTimer: 0,
  animationTime: 0,
  interactTimer: 0,
  landTimer: 0,
  facing: 1,
  invulnerableTimer: 0,

  reset(spawn = activeLevel?.spawn) {
    this.x = spawn ? spawn.x : (canvas.width - PLAYER_CONSTANTS.width) / 2;
    this.y = spawn ? spawn.y : PLAYER_CONSTANTS.floorY - PLAYER_CONSTANTS.height;
    this.velocityX = 0;
    this.velocityY = 0;
    this.grounded = true;
    this.supportPlatform = null;
    this.coyoteTimer = PLAYER_CONSTANTS.coyoteTime;
    this.jumpBufferTimer = 0;
    this.dropThroughTimer = 0;
    this.animationTime = 0;
    this.interactTimer = 0;
    this.landTimer = 0;
    this.facing = 1;
    this.invulnerableTimer = 0;
  },

  queueJump() {
    playSound("jump");
    this.jumpBufferTimer = PLAYER_CONSTANTS.jumpBufferTime;
  },

  requestDropThrough() {
    this.dropThroughTimer = 0.12;
  },

  requestInteract() {
    this.interactTimer = 0.35;
  },

  update(deltaTime) {
    this.invulnerableTimer = Math.max(0, this.invulnerableTimer - deltaTime);
    const wasGrounded = this.grounded;
    this.animationTime += deltaTime;
    this.interactTimer = Math.max(0, this.interactTimer - deltaTime);
    this.landTimer = Math.max(0, this.landTimer - deltaTime);

    if (this.supportPlatform) {
      this.x += this.supportPlatform.deltaX;
      this.y += this.supportPlatform.deltaY;
    }

    this.dropThroughTimer = Math.max(0, this.dropThroughTimer - deltaTime);

    const moveLeft = heldKeys.has("KeyA") || heldKeys.has("ArrowLeft");
    const moveRight = heldKeys.has("KeyD") || heldKeys.has("ArrowRight");
    const direction = Number(moveRight) - Number(moveLeft);

    if (direction !== 0) {
      const targetSpeed = direction * PLAYER_CONSTANTS.maxSpeed;
      const speedDifference = targetSpeed - this.velocityX;
      const acceleration = PLAYER_CONSTANTS.acceleration * deltaTime;
      this.velocityX += Math.max(
        -acceleration,
        Math.min(acceleration, speedDifference)
      );
    } else {
      const friction = PLAYER_CONSTANTS.friction * deltaTime;
      if (Math.abs(this.velocityX) <= friction) {
        this.velocityX = 0;
      } else {
        this.velocityX -= Math.sign(this.velocityX) * friction;
      }
    }

    if (this.grounded) {
      this.coyoteTimer = PLAYER_CONSTANTS.coyoteTime;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - deltaTime);
    }

    this.jumpBufferTimer = Math.max(
      0,
      this.jumpBufferTimer - deltaTime
    );

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.velocityY = -PLAYER_CONSTANTS.jumpSpeed;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
    }

    const previousX = this.x;
    const previousY = this.y;
    const previousBottom = previousY + PLAYER_CONSTANTS.height;

    this.velocityY += PLAYER_CONSTANTS.gravity * deltaTime;
    this.x += this.velocityX * deltaTime;
    this.y += this.velocityY * deltaTime;

    const leftEdge = 0;
    const rightEdge = canvas.width - PLAYER_CONSTANTS.width;
    this.x = Math.max(leftEdge, Math.min(rightEdge, this.x));

    const playerBox = {
      left: this.x,
      right: this.x + PLAYER_CONSTANTS.width,
      top: this.y,
      bottom: this.y + PLAYER_CONSTANTS.height
    };

    platforms.forEach((platform) => {
      if (platform.kind === "crumble" &&
          platform.crumbleState === "collapsed") {
        return;
      }
      if (!overlapsHorizontal(playerBox, platform)) {
        return;
      }

      const previousRight = previousX + PLAYER_CONSTANTS.width;
      const previousLeft = previousX;
      if (this.velocityX > 0 && previousRight <= platform.x) {
        this.x = platform.x - PLAYER_CONSTANTS.width;
        this.velocityX = 0;
      } else if (this.velocityX < 0 &&
                 previousLeft >= platform.x + platform.width) {
        this.x = platform.x + platform.width;
        this.velocityX = 0;
      }
    });

    this.grounded = false;
    this.supportPlatform = null;

    platforms.forEach((platform) => {
      if (platform.kind === "crumble" &&
          platform.crumbleState === "collapsed") {
        return;
      }
      const isDroppingThrough = platform.kind === "thin" &&
        this.dropThroughTimer > 0;
      if (isDroppingThrough) {
        return;
      }

      const currentBottom = this.y + PLAYER_CONSTANTS.height;
      const platformBottom = platform.y + platform.height;
      const horizontallyAligned =
        this.x + PLAYER_CONSTANTS.width > platform.x &&
        this.x < platform.x + platform.width;

      if (horizontallyAligned && this.velocityY >= 0 &&
          previousBottom <= platform.y + 1 &&
          currentBottom >= platform.y) {
        this.y = platform.y - PLAYER_CONSTANTS.height;
        this.velocityY = 0;
        this.grounded = true;
        this.supportPlatform = platform;
        if (platform.kind === "crumble" &&
            platform.crumbleState === "stable") {
          platform.crumbleState = "crumbling";
          platform.crumbleTimer = 0;
        }
      } else if (horizontallyAligned && this.velocityY < 0 &&
                 previousY >= platformBottom - 1 &&
                 this.y <= platformBottom) {
        this.y = platformBottom;
        this.velocityY = 0;
      }
    });

    if (this.y > canvas.height + PLAYER_CONSTANTS.height) {
      stateMachine.enter(STATES.GAME_OVER);
    } else if (!wasGrounded && this.grounded) {
      this.landTimer = 0.18;
    }

    function updateRotorCollisions() {
      if (player.invulnerableTimer > 0) {
        return;
      }

      function drawEnvironment() {
        const levelIndex = LEVEL_KEYS.indexOf(
          activeLevel === LEVELS.awakening ? "awakening" :
          activeLevel === LEVELS.contaminated ? "contaminated" :
          activeLevel === LEVELS.rotorOrangery ? "rotorOrangery" :
          activeLevel === LEVELS.sequenceVault ? "sequenceVault" :
          "reactor"
        );
        const darkness = Math.max(0, levelIndex - 1) * 8;
        context.fillStyle = `rgb(${9 - darkness}, ${32 - darkness}, ${25 - darkness})`;
        context.fillRect(0, 0, canvas.width, canvas.height);

        context.strokeStyle = "rgba(170, 220, 190, 0.25)";
        context.lineWidth = 3;
        for (let x = 40; x < canvas.width; x += 160) {
          context.beginPath();
          context.moveTo(x, 0);
          context.lineTo(x, canvas.height);
          context.stroke();
        }
        context.beginPath();
        context.moveTo(0, 120);
        context.lineTo(canvas.width, 120);
        context.stroke();

        context.fillStyle = "#315f49";
        for (let x = 20; x < canvas.width; x += 90) {
          context.beginPath();
          context.ellipse(x, 610, 18, 45, -0.35, 0, Math.PI * 2);
          context.fill();
        }

        context.strokeStyle = "#7f9186";
        context.lineWidth = 8;
        context.beginPath();
        context.moveTo(0, 160);
        context.lineTo(canvas.width, 160);
        context.moveTo(0, 620);
        context.lineTo(canvas.width, 620);
        context.stroke();
      }

      hazards.forEach((hazard) => {
        if (hazard.kind !== "rotor") {
          return;
        }
        const centerX = hazard.x + hazard.width / 2;
        const centerY = hazard.y + hazard.height / 2;
        const bladeRadius = hazard.width * 0.42;
        const playerCenterX = player.x + PLAYER_CONSTANTS.width / 2;
        const playerCenterY = player.y + PLAYER_CONSTANTS.height / 2;
        const distance = Math.hypot(
          playerCenterX - centerX,
          playerCenterY - centerY
        );
        if (distance < bladeRadius + PLAYER_CONSTANTS.width * 0.35) {
          player.velocityX = playerCenterX < centerX ? -520 : 520;
          player.velocityY = -360;
          player.invulnerableTimer = 0.9;
          damagePlayer(1);
          screenShake = 10;
          playSound("rotor");
        }
      });
    }
  },

  render() {
    const runCycle = Math.sin(this.animationTime * 12);
    const idleCycle = Math.sin(this.animationTime * 2.2);
    const moving = Math.abs(this.velocityX) > 20;
    const action = this.interactTimer > 0 ? "interact" :
      !this.grounded ? "jump" :
      this.landTimer > 0 ? "land" :
      moving ? "run" : "idle";

    if (Math.abs(this.velocityX) > 20) {
      this.facing = Math.sign(this.velocityX);
    }

    context.save();
    context.translate(
      this.x + PLAYER_CONSTANTS.width / 2,
      this.y + PLAYER_CONSTANTS.height / 2
    );
    context.scale(this.facing, 1);

    const bodyBob = action === "idle" ? idleCycle * 1.5 :
      action === "run" ? Math.abs(runCycle) * 2 : 0;
    const squat = action === "land" ? 5 : 0;
    const jumpTuck = action === "jump" ? 4 : 0;
    const armReach = action === "interact" ?
      Math.sin((this.interactTimer / 0.35) * Math.PI) * 10 : 0;

    context.translate(0, bodyBob + squat);

    context.strokeStyle = "#183a2b";
    context.lineWidth = 7;
    context.lineCap = "round";

    context.beginPath();
    if (action === "run") {
      context.moveTo(-8, 15);
      context.lineTo(-11 + runCycle * 7, 26);
      context.lineTo(-16 + runCycle * 9, 31);
      context.moveTo(8, 15);
      context.lineTo(11 - runCycle * 7, 26);
      context.lineTo(16 - runCycle * 9, 31);
    } else if (action === "jump") {
      context.moveTo(-7, 15);
      context.lineTo(-13 - jumpTuck, 25);
      context.lineTo(-18 - jumpTuck, 23);
      context.moveTo(7, 15);
      context.lineTo(13 + jumpTuck, 25);
      context.lineTo(18 + jumpTuck, 23);
    } else {
      context.moveTo(-8, 15);
      context.lineTo(-8, 29);
      context.moveTo(8, 15);
      context.lineTo(8, 29);
    }
    context.stroke();

    context.fillStyle = "#315f49";
    context.beginPath();
    context.roundRect(-15, -8, 30, 27, 8);
    context.fill();

    context.fillStyle = "#82d4a5";
    context.beginPath();
    context.roundRect(-11, -5, 22, 20, 6);
    context.fill();

    context.fillStyle = "#e3c69a";
    context.beginPath();
    context.arc(0, -18, 11, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#244b39";
    context.beginPath();
    context.arc(0, -21, 12, Math.PI, Math.PI * 2);
    context.fill();

    context.strokeStyle = "#315f49";
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(-12, -2);
    context.lineTo(-19, 9 + (action === "run" ? runCycle * 5 : 0));
    context.moveTo(12, -2);
    context.lineTo(19 + armReach, 8 - armReach * 0.35);
    context.stroke();

    context.fillStyle = "#82d4a5";
    context.beginPath();
    context.ellipse(0, -32, 5, 10, -0.25, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#d4e157";
    context.beginPath();
    context.arc(19 + armReach, 8 - armReach * 0.35, 3, 0, Math.PI * 2);
    context.fill();

    context.restore();
  }
};

const STATES = Object.freeze({
  MENU: "menu",
  PLAYING: "playing",
  PAUSED: "paused",
  LEVEL_COMPLETE: "levelComplete",
  GAME_OVER: "gameOver",
  VICTORY: "victory"
});

const stateMachine = {
  current: STATES.MENU,

  enter(nextState) {
    if (!Object.values(STATES).includes(nextState)) {
      throw new Error(`Unknown game state: ${nextState}`);
    }
    this.current = nextState;
    if (nextState === STATES.VICTORY) {
      playSound("victory");
    } else if (nextState === STATES.GAME_OVER) {
      playSound("failure");
    }
    if (nextState === STATES.MENU) {
      menuMode = "main";
    }
  },

  update(deltaTime) {
    switch (this.current) {
      case STATES.PLAYING:
        updateLevelObjects(deltaTime);
        updatePlatforms(deltaTime);
        player.update(deltaTime);
        updateCrumblePlatforms(deltaTime);
        updateCircuit(deltaTime);
        updateRotorCollisions();
        updateSporeDrift();
        updateSporeHealth(deltaTime);
        updateEffects(deltaTime);
        updateAudio(deltaTime);
        break;
      case STATES.MENU:
      case STATES.PAUSED:
      case STATES.LEVEL_COMPLETE:
      case STATES.GAME_OVER:
      case STATES.VICTORY:
        break;
      default:
        throw new Error(`Unhandled game state: ${this.current}`);
    }
  },

  render() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#07110d";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.save();
    context.translate(
      Math.sin(levelElapsed * 47) * screenShake,
      Math.cos(levelElapsed * 43) * screenShake
    );

    if (this.current === STATES.PLAYING || this.current === STATES.PAUSED) {
      drawEnvironment();
      circuit.wires.forEach((wire) => {
        const from = circuit.nodes.get(wire.from);
        const to = circuit.nodes.get(wire.to);
        const fromPoint = {
          x: from.x + from.width / 2,
          y: from.y + from.height / 2
        };
        const toPoint = {
          x: to.x + to.width / 2,
          y: to.y + to.height / 2
        };
        const live = from.connected && to.connected;
        context.strokeStyle = live ? "#82d4a5" :
          from.circuitState === "misaligned" || to.circuitState === "misaligned"
            ? "#d05b57" : "#d4e157";
        context.lineWidth = 5;
        context.beginPath();
        context.moveTo(fromPoint.x, fromPoint.y);
        context.lineTo(toPoint.x, toPoint.y);
        context.stroke();
      });

      currentParticles.forEach((particle) => {
        const from = circuit.nodes.get(particle.wire.from);
        const to = circuit.nodes.get(particle.wire.to);
        const x = from.x + from.width / 2 +
          (to.x + to.width / 2 - from.x - from.width / 2) *
          particle.progress;
        const y = from.y + from.height / 2 +
          (to.y + to.height / 2 - from.y - from.height / 2) *
          particle.progress;
        context.fillStyle = "#d8f3dc";
        context.beginPath();
        context.arc(x, y, 5, 0, Math.PI * 2);
        context.fill();
      });

      platforms.forEach((platform) => {
        if (platform.kind === "crumble" &&
            platform.crumbleState === "collapsed") {
          return;
        }

        const warningProgress = platform.kind === "crumble" &&
          platform.crumbleState === "crumbling"
          ? platform.crumbleTimer / 2
          : 0;
        const shake = warningProgress >= 0.66 ?
          Math.sin(levelElapsed * 45) * 3 : 0;
        context.save();
        context.translate(shake, 0);
        context.fillStyle = platform.kind === "thin" ? "#608c72" :
          platform.kind === "crumble" ? "#9a7047" : "#1e3b2c";
        context.fillRect(platform.x, platform.y, platform.width, platform.height);

        if (warningProgress > 0) {
          context.strokeStyle = "#e6cf72";
          context.lineWidth = 3;
          context.beginPath();
          context.moveTo(platform.x + 12, platform.y + 4);
          context.lineTo(platform.x + platform.width / 2, platform.y + platform.height - 4);
          context.lineTo(platform.x + platform.width - 12, platform.y + 4);
          if (warningProgress >= 0.34) {
            context.moveTo(platform.x + platform.width * 0.35, platform.y);
            context.lineTo(platform.x + platform.width * 0.42, platform.y + platform.height);
          }
          if (warningProgress >= 0.67) {
            context.moveTo(platform.x + platform.width * 0.7, platform.y);
            context.lineTo(platform.x + platform.width * 0.62, platform.y + platform.height);
          }
          context.stroke();

          context.fillStyle = "#fff1ad";
          context.font = "700 16px sans-serif";
          context.textAlign = "center";
          context.fillText(
            Math.max(0, Math.ceil(2 - platform.crumbleTimer)).toString(),
            platform.x + platform.width / 2,
            platform.y - 8
          );
        }
        context.restore();

      });
      devices.forEach((device) => {
        if (device.kind !== "commutator") {
          context.fillStyle = "#d4e157";
          context.fillRect(device.x, device.y, device.width, device.height);
          return;
        }

        const flipProgress = device.flipTimer > 0 ?
          1 - device.flipTimer / device.flipDuration : 1;
        const flipScale = device.flipTimer > 0 ?
          Math.cos(flipProgress * Math.PI) : 1;
        const angle = device.orientation * Math.PI * 2 / device.orientationCount;
        const centerX = device.x + device.width / 2;
        const centerY = device.y + device.height / 2;

        context.save();
        context.translate(centerX, centerY);
        context.scale(flipScale, 1);
        context.rotate(angle);

        context.strokeStyle = device.circuitState === "connected" ?
          "#82d4a5" :
          device.circuitState === "misaligned" ? "#d05b57" : "#d4e157";
        context.lineWidth = 4;
        context.beginPath();
        context.moveTo(0, 12);
        context.lineTo(0, -12);
        context.stroke();

        context.fillStyle = "#d4e157";
        context.beginPath();
        context.ellipse(8, -8, 10, 5, -0.6, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.ellipse(-8, 5, 10, 5, 0.6, 0, Math.PI * 2);
        context.fill();
        context.restore();

        if (device.sequenceOrder) {
          context.fillStyle = "#d8e7dc";
          context.font = "700 16px sans-serif";
          context.textAlign = "center";
          context.fillText(
            device.sequenceOrder.toString(),
            device.x + device.width / 2,
            device.y - 10
          );
        }
      });
      context.fillStyle = circuit.nodes.get("source").connected ?
        "#82d4a5" : "#d4e157";
      context.fillRect(
        circuit.nodes.get("source").x,
        circuit.nodes.get("source").y,
        circuit.nodes.get("source").width,
        circuit.nodes.get("source").height
      );
      hazards.forEach((hazard) => {
        if (hazard.kind === "spore") {
          context.fillStyle = "rgba(143, 120, 184, 0.55)";
          context.beginPath();
          context.arc(
            hazard.x + hazard.width / 2,
            hazard.y + hazard.height / 2,
            hazard.width / 2,
            0,
            Math.PI * 2
          );
          context.fill();
          context.fillStyle = "#d9c9ef";
          for (let i = 0; i < 6; i += 1) {
            const angle = i * Math.PI / 3 + hazard.phase;
            context.beginPath();
            context.arc(
              hazard.x + hazard.width / 2 + Math.cos(angle) * 25,
              hazard.y + hazard.height / 2 + Math.sin(angle) * 25,
              5,
              0,
              Math.PI * 2
            );
            context.fill();
          }
        } else if (hazard.kind === "rotor") {
          context.save();
          context.translate(
            hazard.x + hazard.width / 2,
            hazard.y + hazard.height / 2
          );
          context.rotate(hazard.angle || 0);
          context.fillStyle = "#d05b57";
          context.fillRect(-4, -hazard.height * 0.55, 8, hazard.height * 1.1);
          context.fillRect(-hazard.width * 0.55, -4, hazard.width * 1.1, 8);
          context.restore();
        } else {
          context.fillStyle = "#d05b57";
          context.beginPath();
          context.arc(
            hazard.x + hazard.width / 2,
            hazard.y + hazard.height / 2,
            hazard.width / 2,
            0,
            Math.PI * 2
          );
          context.fill();
        }
      });
      context.fillStyle = core.connected ? "#82d4a5" : "#d4e157";
      context.globalAlpha = 0.65 + Math.sin(levelElapsed * 3) * 0.25;
      context.fillRect(core.x, core.y, core.width, core.height);
      context.globalAlpha = 1;
      player.render();
      drawEffects();

      const nearSpore = hazards.some((hazard) =>
        hazard.kind === "spore" &&
        Math.hypot(
          player.x + PLAYER_CONSTANTS.width / 2 -
            hazard.x - hazard.width / 2,
          player.y + PLAYER_CONSTANTS.height / 2 -
            hazard.y - hazard.height / 2
        ) < 170
      );
      if (nearSpore) {
        context.fillStyle = "#d9c9ef";
        context.font = "700 18px sans-serif";
        context.textAlign = "center";
        context.fillText("SPORE CLOUD NEAR", canvas.width / 2, 80);
      }

      context.fillStyle = "#07110d";
      context.fillRect(24, 62, 240, 42);
      context.fillStyle = "#d8e7dc";
      context.font = "700 18px sans-serif";
      context.textAlign = "left";
      context.fillText(`POWER ${Math.round(powerMeter)}%`, 38, 90);
      context.fillStyle = "#1e3b2c";
      context.fillRect(150, 76, 100, 10);
      context.fillStyle = powerMeter === 100 ? "#82d4a5" : "#d4e157";
      context.fillRect(150, 76, powerMeter, 10);

      context.fillStyle = "#d8e7dc";
      context.font = "700 18px sans-serif";
      context.fillText(`HEALTH ${health}`, 24, 130);

      context.fillStyle = "#d8e7dc";
      context.font = "700 18px sans-serif";
      context.textAlign = "right";
      context.fillText(activeLevel.name, canvas.width - 24, 40);
      context.fillText(
        `TIME ${Math.floor(levelElapsed / 60).toString().padStart(2, "0")}:` +
          Math.floor(levelElapsed % 60).toString().padStart(2, "0"),
        canvas.width - 24,
        68
      );
      context.fillText(
        core.connected ? "CIRCUIT LIVE" : "CIRCUIT INCOMPLETE",
        canvas.width - 24,
        96
      );

      context.fillStyle = "#07110d";
      context.fillRect(canvas.width - 220, 112, 196, 40);
      context.fillStyle = "#d8e7dc";
      context.font = "700 16px sans-serif";
      context.fillText("PAUSE", canvas.width - 130, 138);
      context.fillText("RESTART", canvas.width - 42, 138);
      context.fillText(muted ? "UNMUTE" : "MUTE", canvas.width - 205, 138);

      const warningTile = platforms.find((platform) =>
        platform.kind === "crumble" &&
        platform.crumbleState === "crumbling"
      );
      if (warningTile) {
        context.fillStyle = "#e6cf72";
        context.textAlign = "center";
        context.fillText(
          "TILE COLLAPSE",
          canvas.width / 2,
          110
        );
      }

      if (activeLevel?.stages) {
        context.fillStyle = "#d8e7dc";
        context.fillText(
          `REACTOR STAGE ${reactorStage}/${activeLevel.stages}`,
          24,
          165
        );
      }

      const reachableDevice = getReachableDevice();
      if (reachableDevice) {
        context.fillStyle = "#07110d";
        context.fillRect(
          reachableDevice.x - 28,
          reachableDevice.y - 38,
          reachableDevice.width + 56,
          26
        );
        context.fillStyle = "#d8e7dc";
        context.font = "700 16px sans-serif";
        context.textAlign = "center";
        context.fillText(
          "E / CLICK FLIP",
          reachableDevice.x + reachableDevice.width / 2,
          reachableDevice.y - 20
        );
      }

      context.fillStyle = "#d8e7dc";
      context.font = "24px sans-serif";
      context.textAlign = "left";
      context.fillText(this.current.toUpperCase(), 24, 44);

      if (activeLevel?.tutorial && levelElapsed < 8) {
        context.fillStyle = "#07110d";
        context.fillRect(400, 120, 480, 90);
        context.fillStyle = "#d8e7dc";
        context.font = "700 18px sans-serif";
        context.textAlign = "center";
        activeLevel.tutorial.forEach((message, index) => {
          context.fillText(message, 640, 150 + index * 24);
        });
      }
    } else {
      context.fillStyle = "#d8e7dc";
      context.font = "700 56px sans-serif";
      context.textAlign = "center";
      context.fillText("G1411: HERBARIUM COMMUTATOR", canvas.width / 2, 270);

      context.font = "28px sans-serif";
      context.fillStyle = "#74c69d";
      context.fillText(this.current.toUpperCase(), canvas.width / 2, 340);

      if (this.current === STATES.LEVEL_COMPLETE) {
        context.fillStyle = "#82d4a5";
        context.font = "700 54px sans-serif";
        context.fillText("LEVEL COMPLETE", canvas.width / 2, 300);
        context.fillStyle = "#d8e7dc";
        context.font = "24px sans-serif";
        context.fillText("P Continue  |  M Main Menu", canvas.width / 2, 370);
      } else if (this.current === STATES.VICTORY) {
        context.fillStyle = "#d4e157";
        context.font = "700 54px sans-serif";
        context.fillText("CONSERVATORY RESTORED", canvas.width / 2, 300);
        context.fillStyle = "#d8e7dc";
        context.font = "24px sans-serif";
        context.fillText("M Main Menu", canvas.width / 2, 370);
      }

      if (this.current === STATES.MENU) {
        context.fillStyle = "#07110d";
        context.fillRect(340, 170, 600, 390);
        context.fillStyle = "#d8e7dc";
        context.font = "700 48px sans-serif";
        context.fillText("HERBARIUM COMMUTATOR", canvas.width / 2, 245);
        context.font = "24px sans-serif";
        if (menuMode === "instructions") {
          context.fillText("A/D move  |  W/Space jump", canvas.width / 2, 320);
          context.fillText("S drop  |  E/click flip", canvas.width / 2, 360);
          context.fillText("R restart  |  ESC pause", canvas.width / 2, 400);
          context.fillText("I main menu", canvas.width / 2, 470);
        } else if (menuMode === "levels") {
          LEVEL_KEYS.forEach((key, index) => {
            const unlocked = index + 1 <= unlockedLevel;
            context.fillStyle = unlocked ? "#82d4a5" : "#7f8c83";
            context.fillText(
              `${index + 1}. ${LEVELS[key].name}${unlocked ? "" : " (LOCKED)"}`,
              canvas.width / 2,
              310 + index * 42
            );
          });
        } else {
          context.fillText("P Play", canvas.width / 2, 320);
          context.fillText("I Instructions", canvas.width / 2, 370);
          context.fillText("L Level Select", canvas.width / 2, 420);
        }
      }

      if (this.current === STATES.GAME_OVER) {
        context.fillStyle = "#d05b57";
        context.font = "700 64px sans-serif";
        context.fillText("SYSTEM FAILURE", canvas.width / 2, 300);
        context.fillStyle = "#d8e7dc";
        context.font = "24px sans-serif";
        context.fillText("R Restart  |  M Main Menu", canvas.width / 2, 370);
      }

      context.font = "20px sans-serif";
      context.fillStyle = "#a5b7aa";
      context.fillText(
        "M menu  |  P playing  |  ESC pause  |  C complete  |  G game over  |  V victory",
        canvas.width / 2,
        410
      );
    }
    context.restore();

    if (transitionTimer > 0) {
      context.fillStyle = `rgba(7,17,13,${transitionTimer / 0.35})`;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
  }
};

const keyToState = {
  KeyM: STATES.MENU,
  KeyP: STATES.PLAYING,
  Escape: STATES.PAUSED
};

window.addEventListener("keydown", (event) => {
  const nextState = keyToState[event.code];
  if (nextState) {
    event.preventDefault();
    stateMachine.enter(nextState);
  }

  if (event.code === "KeyA" || event.code === "ArrowLeft" ||
      event.code === "KeyD" || event.code === "ArrowRight") {
    event.preventDefault();
    heldKeys.add(event.code);
  }

  if (jumpKeys.has(event.code) && !event.repeat) {
    event.preventDefault();
    player.queueJump();
  }

  if (dropKeys.has(event.code) && !event.repeat) {
    event.preventDefault();
    player.requestDropThrough();
  }

  if (event.code === "KeyE" && !event.repeat) {
    event.preventDefault();
    interactWithReachableDevice();
  }

  if (event.code === "KeyR" && !event.repeat) {
    event.preventDefault();
    restartLevel();
  }

  if (event.code === "KeyN" && !event.repeat) {
    muted = !muted;
  }

  if (event.code === "KeyI" && !event.repeat) {
    menuMode = menuMode === "instructions" ? "main" : "instructions";
  }

  if (event.code === "KeyL" && !event.repeat) {
    menuMode = "levels";
  }

  const levelNumber = Number(event.code.replace("Digit", ""));
  if (Number.isInteger(levelNumber) && levelNumber >= 1 &&
      levelNumber <= 5 && menuMode === "levels" &&
      levelNumber <= unlockedLevel) {
    loadLevel(LEVELS[LEVEL_KEYS[levelNumber - 1]]);
    stateMachine.enter(STATES.PLAYING);
  }
});

window.addEventListener("keyup", (event) => {
  heldKeys.delete(event.code);
});

function clearHeldKeys() {
  heldKeys.clear();
}

window.addEventListener("blur", clearHeldKeys);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearHeldKeys();
    stateMachine.enter(STATES.PAUSED);
  }
});

canvas.addEventListener("click", (event) => {
  if (stateMachine.current !== STATES.PLAYING) {
    return;
  }

  const point = getCanvasPoint(event);
  if (point.x >= canvas.width - 220 && point.x <= canvas.width - 24 &&
      point.y >= 112 && point.y <= 152) {
    if (point.x < canvas.width - 180) {
      muted = !muted;
    } else if (point.x < canvas.width - 110) {
      stateMachine.enter(STATES.PAUSED);
    } else {
      restartLevel();
    }
    return;
  }
  const clickedDevice = devices.find((device) =>
    point.x >= device.x &&
    point.x <= device.x + device.width &&
    point.y >= device.y &&
    point.y <= device.y + device.height
  );

  if (clickedDevice && getReachableDevice() === clickedDevice) {
    interactWithReachableDevice();
  }
});

let previousTime = performance.now();

function gameLoop(currentTime) {
  const deltaTime = Math.min((currentTime - previousTime) / 1000, 0.1);
  previousTime = currentTime;

  stateMachine.update(deltaTime);
  stateMachine.render();
  requestAnimationFrame(gameLoop);
}

canvas.focus();
loadLevel(LEVELS.awakening);
requestAnimationFrame(gameLoop);
