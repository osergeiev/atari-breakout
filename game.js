const CANVAS_WIDTH = 990;
const CANVAS_HEIGHT = 600;

const BRICK_ROWS = 5;
const BRICK_COLS = 10;
const BRICK_COUNT = BRICK_ROWS * BRICK_COLS;
const BRICK_HORIZONTAL_PADDING = 30;
const BRICK_VERTICAL_PADDING = 15;
const BRICK_OFFSET_TOP = 60;
const BRICK_OFFSET_LEFT = 35;
const BRICK_WIDTH = 65;
const BRICK_HEIGHT = 20;

const BRICK_COLORS = [
  "rgb(153,51,0)",
  "rgb(255,0,0)",
  "rgb(255,153,204)",
  "rgb(0,255,0)",
  "rgb(255,255,153)",
];

const PADDLE_WIDTH = 110;
const PADDLE_HEIGHT = 15;
const PADDLE_Y_OFFSET = 40;
const PADDLE_SPEED = 5;

const BALL_SIZE = 20;
const BALL_SPEED = 2;

const STORAGE_KEY_BEST = "breakout_best_score_v1";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

let bricks = [];
let paddle = null;
let ball = null;
let score = 0;
let bestScore = parseInt(localStorage.getItem(STORAGE_KEY_BEST)) || 0;
let leftPressed = false;
let rightPressed = false;
let aPressed = false;
let dPressed = false;
let animationId = null;
let gameRunning = false;
let gameOver = false;
let gameWon = false;

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function createBricks() {
  bricks = [];
  for (let r = 0; r < BRICK_ROWS; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      const x = BRICK_OFFSET_LEFT + c * (BRICK_WIDTH + BRICK_HORIZONTAL_PADDING);
      const y = BRICK_OFFSET_TOP + r * (BRICK_HEIGHT + BRICK_VERTICAL_PADDING);
      const color = BRICK_COLORS[r % BRICK_COLORS.length];
      bricks.push({
        x,
        y,
        width: BRICK_WIDTH,
        height: BRICK_HEIGHT,
        color,
        alive: true,
      });
    }
  }
}

function createPaddle() {
  const width = PADDLE_WIDTH;
  const height = PADDLE_HEIGHT;
  const x = (CANVAS_WIDTH - width) / 2;
  const y = CANVAS_HEIGHT - PADDLE_Y_OFFSET;
  paddle = { x, y, width, height };
}

function createBall() {
  const x = paddle.x + paddle.width / 2 - BALL_SIZE / 2;
  const y = paddle.y - BALL_SIZE;
  const left = Math.random() < 0.5;
  const vx = ((left ? -1 : 1) * BALL_SPEED) / Math.sqrt(2);
  const vy = -BALL_SPEED / Math.sqrt(2);
  ball = { x, y, size: BALL_SIZE, vx, vy };
}

function clearCanvas() {
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function drawCenteredText(
  text,
  size = 36,
  color = "white",
  bold = true,
  italic = false
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const style = `${bold ? "bold " : ""}${
    italic ? "italic " : ""
  }${size}px Verdana, Helvetica, sans-serif`;
  ctx.font = style;
  ctx.fillText(text, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
  ctx.restore();
}

function drawBricks() {
  for (const b of bricks) {
    if (!b.alive) continue;
    ctx.fillStyle = b.color;
    roundRect(ctx, b.x, b.y, b.width, b.height, 2, true, false);
    ctx.fillRect(
      b.x + 1,
      b.y + 1,
      b.width - 2,
      Math.max(2, Math.floor(b.height * 0.22))
    );
    ctx.fillRect(
      b.x + 1,
      b.y + b.height - Math.max(2, Math.floor(b.height * 0.2)) - 1,
      b.width - 2,
      Math.max(2, Math.floor(b.height * 0.2))
    );

    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.strokeRect(b.x, b.y, b.width, b.height);
  }
}

function drawPaddle() {
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.fillRect(
    paddle.x + 2,
    paddle.y + 2,
    paddle.width - 4,
    Math.floor(paddle.height * 0.35)
  );
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(
    paddle.x + 2,
    paddle.y + paddle.height - Math.floor(paddle.height * 0.22) - 1,
    paddle.width - 4,
    Math.floor(paddle.height * 0.22)
  );
  ctx.strokeStyle = "rgba(0,0,0,0.6)";
  ctx.strokeRect(paddle.x, paddle.y, paddle.width, paddle.height);
}

function drawBall() {
  ctx.fillStyle = "rgb(240,240,240)";
  ctx.fillRect(ball.x, ball.y, ball.size, ball.size);
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.fillRect(
    ball.x + 1,
    ball.y + 1,
    Math.max(1, Math.floor(ball.size * 0.3)),
    Math.max(1, Math.floor(ball.size * 0.3))
  );
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.fillRect(ball.x + ball.size - 2, ball.y + ball.size - 2, 2, 2);
}

function drawScores() {
  ctx.save();
  ctx.fillStyle = "white";
  ctx.textBaseline = "top";
  ctx.font = "bold 16px Verdana, Helvetica, sans-serif";
  
  ctx.textAlign = "left";
  ctx.fillText(`Score: ${score}`, 20, 20);
  
  ctx.textAlign = "right";
  ctx.fillText(`Best: ${bestScore}`, CANVAS_WIDTH - 100, 20);
  
  ctx.restore();
}

function drawStartScreen() {
  clearCanvas();
  ctx.save();
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 36px Verdana, Helvetica, sans-serif";
  ctx.fillText("BREAKOUT", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 30);
  ctx.font = "italic bold 18px Verdana, Helvetica, sans-serif";
  ctx.fillText(
    "Press SPACE to begin",
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2 + 10
  );
  ctx.restore();

  drawScores();
}

function drawGameOverScreen(win = false) {
  clearCanvas();
  if (!win) {
    drawCenteredText("GAME OVER", 40, "yellow", true);
  } else {
    drawCenteredText("YOU WIN!", 40, "yellow", true);
  }
  ctx.save();
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  ctx.font = "bold 18px Verdana, Helvetica, sans-serif";
  ctx.fillText(`Score: ${score}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 50);
  ctx.fillText(
    "Press SPACE to play again",
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2 + 90
  );
  ctx.restore();
}

function updatePaddle() {
  if (leftPressed || aPressed) {
    paddle.x -= PADDLE_SPEED;
  }
  if (rightPressed || dPressed) {
    paddle.x += PADDLE_SPEED;
  }
  paddle.x = clamp(paddle.x, 0, CANVAS_WIDTH - paddle.width);
}

function updateBall() {
  if (!gameRunning) return;
  
  ball.x += ball.vx;
  ball.y += ball.vy;

  if (ball.x <= 0) {
    ball.x = 0;
    ball.vx = -ball.vx;
  } else if (ball.x + ball.size >= CANVAS_WIDTH) {
    ball.x = CANVAS_WIDTH - ball.size;
    ball.vx = -ball.vx;
  }

  if (ball.y <= 0) {
    ball.y = 0;
    ball.vy = -ball.vy;
  }

  if (ball.y + ball.size >= CANVAS_HEIGHT) {
    gameRunning = false;
    gameOver = true;
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(STORAGE_KEY_BEST, String(bestScore));
    }
    return;
  }

  if (ball.vy > 0) {
    if (
      aabbIntersect(
        ball.x,
        ball.y,
        ball.size,
        ball.size,
        paddle.x,
        paddle.y,
        paddle.width,
        paddle.height
      )
    ) {
      ball.y = paddle.y - ball.size;

      const hitPos = ball.x + ball.size / 2 - (paddle.x + paddle.width / 2);
      const normalized = hitPos / (paddle.width / 2);

      const maxAngle = Math.PI / 3;
      const angle = normalized * maxAngle;

      const speed = Math.hypot(ball.vx, ball.vy);
      ball.vx = Math.sin(angle) * speed;
      ball.vy = -Math.cos(angle) * speed;
    }
  }

  for (const b of bricks) {
    if (!b.alive) continue;

    if (
      aabbIntersect(
        ball.x,
        ball.y,
        ball.size,
        ball.size,
        b.x,
        b.y,
        b.width,
        b.height
      )
    ) {
      b.alive = false;
      score += 1;

      if (score > bestScore) {
        bestScore = score;
        localStorage.setItem(STORAGE_KEY_BEST, String(bestScore));
      }

      const ballCenterX = ball.x + ball.size / 2;
      const ballCenterY = ball.y + ball.size / 2;
      const brickCenterX = b.x + b.width / 2;
      const brickCenterY = b.y + b.height / 2;

      const dx = ballCenterX - brickCenterX;
      const dy = ballCenterY - brickCenterY;

      const overlapX = ball.size / 2 + b.width / 2 - Math.abs(dx);
      const overlapY = ball.size / 2 + b.height / 2 - Math.abs(dy);

      if (overlapX < overlapY) {
        ball.vx = -ball.vx;
        if (dx > 0) {
          ball.x = b.x + b.width;
        } else {
          ball.x = b.x - ball.size;
        }
      } else {
        ball.vy = -ball.vy;
        if (dy > 0) {
          ball.y = b.y + b.height;
        } else {
          ball.y = b.y - ball.size;
        }
      }

      if (score >= BRICK_COUNT) {
        gameRunning = false;
        gameWon = true;
        if (score > bestScore) {
          bestScore = score;
          localStorage.setItem(STORAGE_KEY_BEST, String(bestScore));
        }
      }

      break;
    }
  }
}

function aabbIntersect(x1, y1, w1, h1, x2, y2, w2, h2) {
  return !(x1 + w1 < x2 || x1 > x2 + w2 || y1 + h1 < y2 || y1 > y2 + h2);
}

function update() {
  if (!gameRunning) return;
  updatePaddle();
  updateBall();
}

function render() {
  clearCanvas();
  
  if (gameOver) {
    drawGameOverScreen(false);
  } else if (gameWon) {
    drawGameOverScreen(true);
  } else if (gameRunning) {
    drawBricks();
    drawPaddle();
    drawBall();
    drawScores();
  } else {
    drawStartScreen();
  }
}

function gameLoop() {
  update();
  render();
  
  if (gameRunning || !gameOver && !gameWon) {
    animationId = requestAnimationFrame(gameLoop);
  }
}

document.addEventListener("keydown", (e) => {
  if (e.code === "ArrowLeft") leftPressed = true;
  if (e.code === "ArrowRight") rightPressed = true;
  if (e.code === "KeyA") aPressed = true;
  if (e.code === "KeyD") dPressed = true;

  if (e.code === "Space") {
    e.preventDefault();
    if (!gameRunning && !gameOver && !gameWon) {
      startGame();
    } else if (!gameRunning && (gameOver || gameWon)) {
      resetGame();
      startGame();
    }
  }
});

document.addEventListener("keyup", (e) => {
  if (e.code === "ArrowLeft") leftPressed = false;
  if (e.code === "ArrowRight") rightPressed = false;
  if (e.code === "KeyA") aPressed = false;
  if (e.code === "KeyD") dPressed = false;
});

function startGame() {
  if (gameRunning) return;
  gameRunning = true;
  gameOver = false;
  gameWon = false;
  if (!bricks.length) createBricks();
  if (!paddle) createPaddle();
  createBall();
  animationId = requestAnimationFrame(gameLoop);
}

function resetGame() {
  score = 0;
  bricks = [];
  createBricks();
  createPaddle();
  createBall();
  gameOver = false;
  gameWon = false;
}

function roundRect(ctx, x, y, width, height, radius, fill, stroke) {
  if (typeof stroke === "undefined") stroke = true;
  if (typeof radius === "undefined") radius = 5;
  if (typeof radius === "number") {
    radius = { tl: radius, tr: radius, br: radius, bl: radius };
  } else {
    var defaultRadius = { tl: 0, tr: 0, br: 0, bl: 0 };
    for (var side in defaultRadius) {
      radius[side] = radius[side] || defaultRadius[side];
    }
  }
  ctx.beginPath();
  ctx.moveTo(x + radius.tl, y);
  ctx.lineTo(x + width - radius.tr, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius.tr);
  ctx.lineTo(x + width, y + height - radius.br);
  ctx.quadraticCurveTo(
    x + width,
    y + height,
    x + width - radius.br,
    y + height
  );
  ctx.lineTo(x + radius.bl, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius.bl);
  ctx.lineTo(x, y + radius.tl);
  ctx.quadraticCurveTo(x, y, x + radius.tl, y);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

window.addEventListener("load", () => {
  createBricks();
  createPaddle();
  drawStartScreen();
});