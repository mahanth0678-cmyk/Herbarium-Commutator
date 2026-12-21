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

const player = {
  x: (canvas.width - PLAYER_CONSTANTS.width) / 2,
  y: PLAYER_CONSTANTS.floorY - PLAYER_CONSTANTS.height,
  velocityX: 0,
  velocityY: 0,
  grounded: true,
  coyoteTimer: PLAYER_CONSTANTS.coyoteTime,
  jumpBufferTimer: 0,

  reset() {
    this.x = (canvas.width - PLAYER_CONSTANTS.width) / 2;
    this.y = PLAYER_CONSTANTS.floorY - PLAYER_CONSTANTS.height;
    this.velocityX = 0;
    this.velocityY = 0;
    this.grounded = true;
    this.coyoteTimer = PLAYER_CONSTANTS.coyoteTime;
    this.jumpBufferTimer = 0;
  },

  queueJump() {
    this.jumpBufferTimer = PLAYER_CONSTANTS.jumpBufferTime;
  },

  update(deltaTime) {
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

    this.velocityY += PLAYER_CONSTANTS.gravity * deltaTime;
    this.x += this.velocityX * deltaTime;
    this.y += this.velocityY * deltaTime;

    const leftEdge = 0;
    const rightEdge = canvas.width - PLAYER_CONSTANTS.width;
    this.x = Math.max(leftEdge, Math.min(rightEdge, this.x));

    const floorY = PLAYER_CONSTANTS.floorY - PLAYER_CONSTANTS.height;
    if (this.y >= floorY) {
      this.y = floorY;
      this.velocityY = 0;
      this.grounded = true;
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
      context.fillStyle = "#1e3b2c";
      context.fillRect(0, PLAYER_CONSTANTS.floorY, canvas.width, canvas.height - PLAYER_CONSTANTS.floorY);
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
