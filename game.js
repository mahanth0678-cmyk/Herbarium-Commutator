"use strict";

const canvas = document.getElementById("game");
const context = canvas.getContext("2d");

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
      case STATES.MENU:
      case STATES.PLAYING:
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
