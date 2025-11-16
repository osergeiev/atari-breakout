// Canvas dimensions constants
const CANVAS_WIDTH = 990;
const CANVAS_HEIGHT = 600;

// Brick configuration constants
const BRICK_ROWS = 5;           // Number of brick rows
const BRICK_COLS = 10;          // Number of brick columns
const BRICK_COUNT = BRICK_ROWS * BRICK_COLS;  // Total number of bricks
const BRICK_HORIZONTAL_PADDING = 30;  // Space between bricks horizontally
const BRICK_VERTICAL_PADDING = 15;    // Space between bricks vertically
const BRICK_OFFSET_TOP = 60;    // Top margin for bricks
const BRICK_OFFSET_LEFT = 35;   // Left margin for bricks
const BRICK_WIDTH = 65;         // Width of each brick
const BRICK_HEIGHT = 20;        // Height of each brick

// Array of brick colors for different rows
const BRICK_COLORS = [
  "rgb(153,51,0)",    // Brown
  "rgb(255,0,0)",     // Red
  "rgb(255,153,204)", // Pink
  "rgb(0,255,0)",     // Green
  "rgb(255,255,153)", // Yellow
];

// Paddle configuration constants
const PADDLE_WIDTH = 110;
const PADDLE_HEIGHT = 15;
const PADDLE_Y_OFFSET = 40;     // Distance from bottom of canvas
const PADDLE_SPEED = 5;         // Movement speed

// Ball configuration constants
const BALL_SIZE = 20;
const BALL_SPEED = 2;

// Local storage key for saving best score
const STORAGE_KEY_BEST = "breakout_best_score_v1";

// Get canvas element and 2D drawing context
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

// Set canvas dimensions
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

// Game state variables
let bricks = [];        // Array to store brick objects
let paddle = null;      // Paddle object
let ball = null;        // Ball object
let score = 0;          // Current score
let bestScore = parseInt(localStorage.getItem(STORAGE_KEY_BEST)) || 0;  // Best score from storage
let leftPressed = false;    // Left arrow key state
let rightPressed = false;   // Right arrow key state
let aPressed = false;       // 'A' key state
let dPressed = false;       // 'D' key state
let animationId = null;     // Animation frame ID
let gameRunning = false;    // Game running state
let gameOver = false;       // Game over state
let gameWon = false;        // Game won state

// Function to clamp a value between min and max
function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

// Function to create all bricks in grid formation
function createBricks() {
  bricks = [];
  // Loop through rows and columns to create bricks
  for (let r = 0; r < BRICK_ROWS; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      // Calculate brick position
      const x = BRICK_OFFSET_LEFT + c * (BRICK_WIDTH + BRICK_HORIZONTAL_PADDING);
      const y = BRICK_OFFSET_TOP + r * (BRICK_HEIGHT + BRICK_VERTICAL_PADDING);
      // Get color based on row
      const color = BRICK_COLORS[r % BRICK_COLORS.length];
      // Create brick object and add to array
      bricks.push({
        x,
        y,
        width: BRICK_WIDTH,
        height: BRICK_HEIGHT,
        color,
        alive: true,  // Brick starts as alive
      });
    }
  }
}

// Function to create paddle at bottom center
function createPaddle() {
  const width = PADDLE_WIDTH;
  const height = PADDLE_HEIGHT;
  // Center paddle horizontally
  const x = (CANVAS_WIDTH - width) / 2;
  // Position paddle near bottom
  const y = CANVAS_HEIGHT - PADDLE_Y_OFFSET;
  // Create paddle object
  paddle = { x, y, width, height };
}

// Function to create ball on top of paddle
function createBall() {
  // Position ball on top of paddle
  const x = paddle.x + paddle.width / 2 - BALL_SIZE / 2;
  const y = paddle.y - BALL_SIZE;
  // Randomize initial direction (left or right)
  const left = Math.random() < 0.5;
  // Calculate velocity components for 45 degree angle
  const vx = ((left ? -1 : 1) * BALL_SPEED) / Math.sqrt(2);
  const vy = -BALL_SPEED / Math.sqrt(2);
  // Create ball object
  ball = { x, y, size: BALL_SIZE, vx, vy };
}

// Function to clear canvas with black background
function clearCanvas() {
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

// Function to draw centered text on screen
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
  // Create font style string
  const style = `${bold ? "bold " : ""}${
    italic ? "italic " : ""
  }${size}px Verdana, Helvetica, sans-serif`;
  ctx.font = style;
  // Draw text at center of canvas
  ctx.fillText(text, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
  ctx.restore();
}

// Function to draw all alive bricks
function drawBricks() {
  for (const b of bricks) {
    if (!b.alive) continue;  // Skip dead bricks
    ctx.fillStyle = b.color;
    // Draw rounded rectangle for brick
    roundRect(ctx, b.x, b.y, b.width, b.height, 2, true, false);
    // Add 3D effect - top highlight
    ctx.fillRect(
      b.x + 1,
      b.y + 1,
      b.width - 2,
      Math.max(2, Math.floor(b.height * 0.22))
    );
    // Add 3D effect - bottom shadow
    ctx.fillRect(
      b.x + 1,
      b.y + b.height - Math.max(2, Math.floor(b.height * 0.2)) - 1,
      b.width - 2,
      Math.max(2, Math.floor(b.height * 0.2))
    );
    // Draw brick border
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.strokeRect(b.x, b.y, b.width, b.height);
  }
}

// Function to draw paddle with 3D effects
function drawPaddle() {
  // Draw top highlight
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.fillRect(
    paddle.x + 2,
    paddle.y + 2,
    paddle.width - 4,
    Math.floor(paddle.height * 0.35)
  );
  // Draw bottom shadow
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(
    paddle.x + 2,
    paddle.y + paddle.height - Math.floor(paddle.height * 0.22) - 1,
    paddle.width - 4,
    Math.floor(paddle.height * 0.22)
  );
  // Draw border
  ctx.strokeStyle = "rgba(0,0,0,0.6)";
  ctx.strokeRect(paddle.x, paddle.y, paddle.width, paddle.height);
}

// Function to draw ball with 3D effects
function drawBall() {
  // Draw main ball body
  ctx.fillStyle = "rgb(240,240,240)";
  ctx.fillRect(ball.x, ball.y, ball.size, ball.size);
  // Draw top-left highlight
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.fillRect(
    ball.x + 1,
    ball.y + 1,
    Math.max(1, Math.floor(ball.size * 0.3)),
    Math.max(1, Math.floor(ball.size * 0.3))
  );
  // Draw bottom-right shadow
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.fillRect(ball.x + ball.size - 2, ball.y + ball.size - 2, 2, 2);
}

// Function to draw score and best score displays
function drawScores() {
  ctx.save();
  ctx.fillStyle = "white";
  ctx.textBaseline = "top";
  ctx.font = "bold 16px Verdana, Helvetica, sans-serif";
  
  // Draw current score on left
  ctx.textAlign = "left";
  ctx.fillText(`Score: ${score}`, 20, 20);
  
  // Draw best score on right
  ctx.textAlign = "right";
  ctx.fillText(`Best: ${bestScore}`, CANVAS_WIDTH - 100, 20);
  
  ctx.restore();
}

// Function to draw start screen
function drawStartScreen() {
  clearCanvas();
  ctx.save();
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Draw game title
  ctx.font = "bold 36px Verdana, Helvetica, sans-serif";
  ctx.fillText("BREAKOUT", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 30);
  // Draw instructions
  ctx.font = "italic bold 18px Verdana, Helvetica, sans-serif";
  ctx.fillText(
    "Press SPACE to begin",
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2 + 10
  );
  ctx.restore();

  // Draw scores
  drawScores();
}

// Function to draw game over or win screen
function drawGameOverScreen(win = false) {
  clearCanvas();
  if (!win) {
    // Draw game over message
    drawCenteredText("GAME OVER", 40, "yellow", true);
  } else {
    // Draw win message
    drawCenteredText("YOU WIN!", 40, "yellow", true);
  }
  ctx.save();
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  ctx.font = "bold 18px Verdana, Helvetica, sans-serif";
  // Draw final score
  ctx.fillText(`Score: ${score}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 50);
  // Draw restart instructions
  ctx.fillText(
    "Press SPACE to play again",
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2 + 90
  );
  ctx.restore();
}

// Function to update paddle position based on key states
function updatePaddle() {
  // Move paddle left if left keys pressed
  if (leftPressed || aPressed) {
    paddle.x -= PADDLE_SPEED;
  }
  // Move paddle right if right keys pressed
  if (rightPressed || dPressed) {
    paddle.x += PADDLE_SPEED;
  }
  // Keep paddle within canvas bounds
  paddle.x = clamp(paddle.x, 0, CANVAS_WIDTH - paddle.width);
}

// Function to update ball position and handle collisions
function updateBall() {
  if (!gameRunning) return;  // Only update if game is running
  
  // Move ball by velocity
  ball.x += ball.vx;
  ball.y += ball.vy;

  // Handle left and right wall collisions
  if (ball.x <= 0) {
    ball.x = 0;
    ball.vx = -ball.vx;  // Reverse horizontal velocity
  } else if (ball.x + ball.size >= CANVAS_WIDTH) {
    ball.x = CANVAS_WIDTH - ball.size;
    ball.vx = -ball.vx;  // Reverse horizontal velocity
  }

  // Handle top wall collision
  if (ball.y <= 0) {
    ball.y = 0;
    ball.vy = -ball.vy;  // Reverse vertical velocity
  }

  // Handle bottom collision (ball lost)
  if (ball.y + ball.size >= CANVAS_HEIGHT) {
    gameRunning = false;
    gameOver = true;
    // Update best score if current score is higher
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(STORAGE_KEY_BEST, String(bestScore));
    }
    return;
  }

  // Handle paddle collision (only when ball is moving down)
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
      // Position ball above paddle
      ball.y = paddle.y - ball.size;

      // Calculate hit position on paddle for angle reflection
      const hitPos = ball.x + ball.size / 2 - (paddle.x + paddle.width / 2);
      const normalized = hitPos / (paddle.width / 2);

      // Calculate reflection angle based on hit position
      const maxAngle = Math.PI / 3;
      const angle = normalized * maxAngle;

      // Calculate new velocity based on angle
      const speed = Math.hypot(ball.vx, ball.vy);
      ball.vx = Math.sin(angle) * speed;
      ball.vy = -Math.cos(angle) * speed;
    }
  }

  // Check collisions with bricks
  for (const b of bricks) {
    if (!b.alive) continue;  // Skip dead bricks

    // Check if ball intersects with brick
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
      // Mark brick as destroyed
      b.alive = false;
      score += 1;  // Increase score

      // Update best score if needed
      if (score > bestScore) {
        bestScore = score;
        localStorage.setItem(STORAGE_KEY_BEST, String(bestScore));
      }

      // Calculate centers for collision response
      const ballCenterX = ball.x + ball.size / 2;
      const ballCenterY = ball.y + ball.size / 2;
      const brickCenterX = b.x + b.width / 2;
      const brickCenterY = b.y + b.height / 2;

      // Calculate overlap in both directions
      const dx = ballCenterX - brickCenterX;
      const dy = ballCenterY - brickCenterY;

      const overlapX = ball.size / 2 + b.width / 2 - Math.abs(dx);
      const overlapY = ball.size / 2 + b.height / 2 - Math.abs(dy);

      // Determine which side was hit and bounce accordingly
      if (overlapX < overlapY) {
        // Horizontal collision
        ball.vx = -ball.vx;
        if (dx > 0) {
          ball.x = b.x + b.width;  // Right side of brick
        } else {
          ball.x = b.x - ball.size;  // Left side of brick
        }
      } else {
        // Vertical collision
        ball.vy = -ball.vy;
        if (dy > 0) {
          ball.y = b.y + b.height;  // Bottom of brick
        } else {
          ball.y = b.y - ball.size;  // Top of brick
        }
      }

      // Check if all bricks are destroyed (game won)
      if (score >= BRICK_COUNT) {
        gameRunning = false;
        gameWon = true;
        // Update best score if needed
        if (score > bestScore) {
          bestScore = score;
          localStorage.setItem(STORAGE_KEY_BEST, String(bestScore));
        }
      }

      break;  // Only handle one brick collision per frame
    }
  }
}

// Function to check axis-aligned bounding box intersection
function aabbIntersect(x1, y1, w1, h1, x2, y2, w2, h2) {
  return !(x1 + w1 < x2 || x1 > x2 + w2 || y1 + h1 < y2 || y1 > y2 + h2);
}

// Main update function called each frame
function update() {
  if (!gameRunning) return;  // Only update if game is running
  updatePaddle();  // Update paddle position
  updateBall();    // Update ball position and collisions
}

// Main render function called each frame
function render() {
  clearCanvas();  // Clear the canvas
  
  // Draw appropriate screen based on game state
  if (gameOver) {
    drawGameOverScreen(false);  // Draw game over screen
  } else if (gameWon) {
    drawGameOverScreen(true);   // Draw win screen
  } else if (gameRunning) {
    // Draw game elements during gameplay
    drawBricks();
    drawPaddle();
    drawBall();
    drawScores();
  } else {
    drawStartScreen();  // Draw start screen
  }
}

// Main game loop function
function gameLoop() {
  update();   // Update game state
  render();   // Render game frame
  
  // Continue animation loop if game is running or in start screen
  if (gameRunning || !gameOver && !gameWon) {
    animationId = requestAnimationFrame(gameLoop);
  }
}

// Event listener for keydown events
document.addEventListener("keydown", (e) => {
  // Set key states for movement
  if (e.code === "ArrowLeft") leftPressed = true;
  if (e.code === "ArrowRight") rightPressed = true;
  if (e.code === "KeyA") aPressed = true;
  if (e.code === "KeyD") dPressed = true;

  // Handle space bar for game control
  if (e.code === "Space") {
    e.preventDefault();
    // Start game from start screen
    if (!gameRunning && !gameOver && !gameWon) {
      startGame();
    } 
    // Restart game from game over/win screen
    else if (!gameRunning && (gameOver || gameWon)) {
      resetGame();
      startGame();
    }
  }
});

// Event listener for keyup events
document.addEventListener("keyup", (e) => {
  // Clear key states when keys are released
  if (e.code === "ArrowLeft") leftPressed = false;
  if (e.code === "ArrowRight") rightPressed = false;
  if (e.code === "KeyA") aPressed = false;
  if (e.code === "KeyD") dPressed = false;
});

// Function to start the game
function startGame() {
  if (gameRunning) return;  // Don't start if already running
  gameRunning = true;
  gameOver = false;
  gameWon = false;
  // Create game objects if they don't exist
  if (!bricks.length) createBricks();
  if (!paddle) createPaddle();
  createBall();
  // Start game loop
  animationId = requestAnimationFrame(gameLoop);
}

// Function to reset game state
function resetGame() {
  score = 0;
  bricks = [];
  createBricks();  // Recreate bricks
  createPaddle();  // Recreate paddle
  createBall();    // Recreate ball
  gameOver = false;
  gameWon = false;
}

// Function to draw rounded rectangles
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

// Initialize game when window loads
window.addEventListener("load", () => {
  createBricks();    // Create initial bricks
  createPaddle();    // Create initial paddle
  drawStartScreen(); // Draw start screen
});