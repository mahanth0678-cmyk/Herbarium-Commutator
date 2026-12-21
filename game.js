"use strict";

const canvas = document.getElementById("game");
const context = canvas.getContext("2d");

const PLAYER_CONSTANTS = Object.freeze({
  width: 46,
  height: 62,
  acceleration: 2200,
  maxSpeed: 330,
  friction: 2400,
  gravity: 1900,
  jumpSpeed: 650,
  coyoteTime: 0.1,
  jumpBufferTime: 0.1,
  floorY: 650
});

const heldKeys = new Set();
const jumpKeys = new Set(["KeyW", "Space", "ArrowUp"]);
const dropKeys = new Set(["KeyS", "ArrowDown"]);

const PLATFORM_BLUEPRINTS = Object.freeze([
  { x: 0, y: 650, width: 1280, height: 70, kind: "solid" },
  { x: 300, y: 560, width: 220, height: 24, kind: "solid" },
  { x: 620, y: 560, width: 140, height: 18, kind: "thin" },
  {
    x: 860,
    y: 560,
    width: 160,
    height: 24,
    kind: "solid",
    movement: { axis: "x", distance: 180, speed: 70 }
  }
]);

function createPlatforms() {
  return PLATFORM_BLUEPRINTS.map((blueprint) => ({
    ...blueprint,
    startX: blueprint.x,
    startY: blueprint.y,
    previousX: blueprint.x,
    previousY: blueprint.y,
    deltaX: 0,
    deltaY: 0,
    movementPhase: 0
  }));
}

const platforms = createPlatforms();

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

  reset() {
    this.x = (canvas.width - PLAYER_CONSTANTS.width) / 2;
    this.y = PLAYER_CONSTANTS.floorY - PLAYER_CONSTANTS.height;
    this.velocityX = 0;
    this.velocityY = 0;
    this.grounded = true;
    this.supportPlatform = null;
    this.coyoteTimer = PLAYER_CONSTANTS.coyoteTime;
    this.jumpBufferTimer = 0;
    this.dropThroughTimer = 0;
  },

  queueJump() {
    this.jumpBufferTimer = PLAYER_CONSTANTS.jumpBufferTime;
  },

  requestDropThrough() {
    this.dropThroughTimer = 0.12;
  },

  update(deltaTime) {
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
      } else if (horizontallyAligned && this.velocityY < 0 &&
                 previousY >= platformBottom - 1 &&
                 this.y <= platformBottom) {
        this.y = platformBottom;
        this.velocityY = 0;
      }
    });

    if (this.y > canvas.height + PLAYER_CONSTANTS.height) {
      this.reset();
    }
  },

  render() {
    context.fillStyle = "#82d4a5";
    context.fillRect(this.x, this.y, PLAYER_CONSTANTS.width, PLAYER_CONSTANTS.height);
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
  },

  update(deltaTime) {
    switch (this.current) {
      case STATES.PLAYING:
        updatePlatforms(deltaTime);
        player.update(deltaTime);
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

    if (this.current === STATES.PLAYING || this.current === STATES.PAUSED) {
      platforms.forEach((platform) => {
        context.fillStyle = platform.kind === "thin" ? "#608c72" : "#1e3b2c";
        context.fillRect(platform.x, platform.y, platform.width, platform.height);
      });
      player.render();

      context.fillStyle = "#d8e7dc";
      context.font = "24px sans-serif";
      context.textAlign = "left";
      context.fillText(this.current.toUpperCase(), 24, 44);
    } else {
      context.fillStyle = "#d8e7dc";
      context.font = "700 56px sans-serif";
      context.textAlign = "center";
      context.fillText("G1411: HERBARIUM COMMUTATOR", canvas.width / 2, 270);

      context.font = "28px sans-serif";
      context.fillStyle = "#74c69d";
      context.fillText(this.current.toUpperCase(), canvas.width / 2, 340);

      context.font = "20px sans-serif";
      context.fillStyle = "#a5b7aa";
      context.fillText(
        "M menu  |  P playing  |  ESC pause  |  C complete  |  G game over  |  V victory",
        canvas.width / 2,
        410
      );
    }
  }
};

const keyToState = {
  KeyM: STATES.MENU,
  KeyP: STATES.PLAYING,
  Escape: STATES.PAUSED,
  KeyC: STATES.LEVEL_COMPLETE,
  KeyG: STATES.GAME_OVER,
  KeyV: STATES.VICTORY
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
});

window.addEventListener("keyup", (event) => {
  heldKeys.delete(event.code);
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
requestAnimationFrame(gameLoop);
