/* =========================================================
   DINO NHẶT SAO – game mini viết bằng JavaScript thuần + Canvas 2D
   ---------------------------------------------------------
   Muốn chỉnh game? Hầu hết các con số quan trọng nằm trong
   GAME_SETTINGS ngay bên dưới.
   ========================================================= */

// ================== CÀI ĐẶT GAME (chỉnh ở đây) ==================
const GAME_SETTINGS = {
  startingLives: 3,              // Số mạng khi bắt đầu
  baseFallSpeed: 150,            // Tốc độ rơi ban đầu (pixel / giây)
  speedIncreasePerLevel: 0.10,   // Mỗi lần lên cấp, rơi nhanh thêm 10% so với ban đầu
  maxSpeedMultiplier: 2.0,       // Tốc độ rơi tối đa = gấp 2 lần ban đầu
  pointsPerLevel: 5,             // Bao nhiêu điểm thì lên cấp (rơi nhanh hơn)
  rowIntervalSeconds: 1.1,       // Cứ bao nhiêu giây thì rơi thêm 1 hàng vật thể
  objectChancePerLane: 0.4,      // Tỉ lệ mỗi ô trong hàng có vật thể (ngoài khoảng trống)
  rockChance: 0.4,               // Trong các vật thể, tỉ lệ là đá (0.4 = 40%)
  gapLaneCount: 2,               // Số ô trống liền nhau trong mỗi hàng (đủ rộng cho Dino)
  maxGapShiftLanes: 4,           // Khoảng trống của hàng sau lệch tối đa bao nhiêu ô so với hàng trước
  dinoMoveSpeed: 340,            // Tốc độ chạy của khủng long (pixel / giây)
  hurtFlashSeconds: 1.0,         // Thời gian khủng long nhấp nháy khi bị đá trúng
};

// ================== KÍCH THƯỚC & MÀU ==================
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

const CANVAS_WIDTH = canvas.width;    // 480
const CANVAS_HEIGHT = canvas.height;  // 640
const PIXEL_SIZE = 4;                 // 1 "điểm ảnh pixel art" = 4 pixel thật
const GROUND_HEIGHT = 56;             // Chiều cao mặt đất ở cuối màn hình
const GROUND_TOP = CANVAS_HEIGHT - GROUND_HEIGHT;
const LANE_WIDTH = 48;                // Sân chơi chia thành các cột (làn) rộng 48px
const LANE_COUNT = CANVAS_WIDTH / LANE_WIDTH; // 10 làn

// Bảng màu: mỗi ký tự trong hình pixel ứng với một màu
const COLORS = {
  G: "#ffb627", // vàng thân khủng long
  D: "#c9780f", // vàng đậm (bóng)
  L: "#ffe39a", // bụng sáng
  K: "#1b1446", // mắt
  W: "#ffffff", // trắng
  Y: "#fff27a", // vàng chanh của sao
  O: "#f2c230", // viền sao
  S: "#ffffff", // điểm sáng sao
  R: "#8a5cc2", // đá tím
  r: "#55358a", // đá tím tối
  H: "#b892ea", // đá tím sáng
  P: "#ff7aa8", // má hồng / trái tim
};

// ================== HÌNH PIXEL ART ==================
// Dấu "." là ô trống. Mỗi hàng là một dòng pixel.
const DINO_BODY_SPRITE = [
  ".........GGGGGG.",
  "........GGKGGGGG",
  "........GGGGGGGG",
  "........GGGGPGGG",
  "........GGGGG...",
  "........GGGGGGG.",
  "G......GGGGG....",
  "G.....GGGGGGG...",
  "GG...GGLLLGGGG..",
  "GGG.GGGLLLGG.G..",
  "GGGGGGGLLLGG....",
  ".GGGGGGLLLGG....",
  "..GGGGGGGGG.....",
  "...DGGGGGGD.....",
];

// Hai kiểu chân để tạo hiệu ứng chạy
const DINO_LEGS_FRAME_A = [
  "....GG...GG.....",
  "....GGG..GGG....",
];
const DINO_LEGS_FRAME_B = [
  ".....GG.GG......",
  ".....GGGGGG.....",
];

const STAR_SPRITE = [
  ".....O.....",
  "....OYO....",
  "....OYO....",
  "...OYSYO...",
  "OOOOYSYYOOO",
  "OYYYYYYYYYO",
  ".OYYYYYYYO.",
  "..OYYYYYO..",
  "..OYYOYYO..",
  ".OYYO.OYYO.",
  ".OOO...OOO.",
];

const ROCK_SPRITE = [
  "...rrrrr...",
  "..rHHRRRr..",
  ".rHHRRRRRr.",
  "rHRRRRRrRRr",
  "rRRRRRRRRRr",
  "rRRrRRRRRRr",
  "rRRRRRRRrRr",
  ".rRRRRRRRr.",
  "..rrRRRrr..",
  "....rrr....",
];

const HEART_SPRITE = [
  ".PP.PP.",
  "PPPPPPP",
  "PPPPPPP",
  ".PPPPP.",
  "..PPP..",
  "...P...",
];

// Kích thước nhân vật & vật thể (tính bằng pixel thật)
const DINO_WIDTH = 16 * PIXEL_SIZE;
const DINO_HEIGHT = (DINO_BODY_SPRITE.length + DINO_LEGS_FRAME_A.length) * PIXEL_SIZE;
const FALLING_OBJECT_SIZE = 11 * PIXEL_SIZE;

// ================== LẤY CÁC PHẦN TỬ GIAO DIỆN ==================
const scoreText = document.getElementById("score-value");
const levelText = document.getElementById("level-value");
const livesText = document.getElementById("lives-value");
const startScreen = document.getElementById("start-screen");
const gameOverScreen = document.getElementById("game-over-screen");
const finalScoreText = document.getElementById("final-score");
const bestScoreText = document.getElementById("best-score");
const startButton = document.getElementById("start-button");
const restartButton = document.getElementById("restart-button");

// ================== TRẠNG THÁI GAME ==================
// "start" = màn hình bắt đầu, "playing" = đang chơi, "gameover" = hết mạng
let gameState = "start";
let score = 0;
let lives = GAME_SETTINGS.startingLives;
let level = 1;
let currentFallSpeed = GAME_SETTINGS.baseFallSpeed;
let timeUntilNextRow = 0;  // Đếm ngược tới lúc rơi hàng tiếp theo
let previousGapLane = 4;   // Vị trí khoảng trống của hàng trước
let fallingObjects = [];   // Danh sách sao & đá đang rơi
let floatingTexts = [];    // Chữ "+1", "-1" bay lên
let screenShakeTime = 0;
let bestScore = Number(localStorage.getItem("dinoBestScore")) || 0;

const dino = {
  x: CANVAS_WIDTH / 2 - DINO_WIDTH / 2,
  y: GROUND_TOP - DINO_HEIGHT + PIXEL_SIZE, // chân chạm đất
  facingLeft: false,
  isMoving: false,
  runAnimationTime: 0,
  hurtTimer: 0,
};

// Phím đang được giữ
const keysPressed = { left: false, right: false };

// ================== NỀN TRỜI ĐÊM ==================
// Tạo sẵn các ngôi sao nhỏ trên nền trời (chỉ để trang trí)
const backgroundStars = [];
for (let i = 0; i < 70; i++) {
  backgroundStars.push({
    x: Math.floor(Math.random() * (CANVAS_WIDTH / PIXEL_SIZE)) * PIXEL_SIZE,
    y: Math.floor(Math.random() * (GROUND_TOP / PIXEL_SIZE)) * PIXEL_SIZE,
    size: Math.random() < 0.2 ? PIXEL_SIZE : PIXEL_SIZE / 2,
    twinkleOffset: Math.random() * Math.PI * 2,
  });
}

// ================== HÀM VẼ PIXEL ==================
/** Vẽ một hình pixel art tại (x, y). flipX = true để lật ngang. */
function drawSprite(sprite, x, y, flipX = false) {
  const spriteWidth = Math.max(...sprite.map((row) => row.length));
  for (let row = 0; row < sprite.length; row++) {
    for (let col = 0; col < sprite[row].length; col++) {
      const colorKey = sprite[row][col];
      if (colorKey === ".") continue;
      const drawCol = flipX ? spriteWidth - 1 - col : col;
      ctx.fillStyle = COLORS[colorKey];
      ctx.fillRect(
        Math.round(x + drawCol * PIXEL_SIZE),
        Math.round(y + row * PIXEL_SIZE),
        PIXEL_SIZE,
        PIXEL_SIZE
      );
    }
  }
}

function drawBackground(timeSeconds) {
  // Bầu trời xanh tím chuyển màu theo từng dải (kiểu pixel)
  const skyBands = ["#140f3a", "#1c1650", "#251e66", "#30287a", "#3c338c"];
  const bandHeight = GROUND_TOP / skyBands.length;
  skyBands.forEach((color, index) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, Math.floor(index * bandHeight), CANVAS_WIDTH, Math.ceil(bandHeight));
  });

  // Sao nhỏ lấp lánh
  for (const star of backgroundStars) {
    const brightness = 0.4 + 0.6 * Math.abs(Math.sin(timeSeconds * 1.5 + star.twinkleOffset));
    ctx.fillStyle = `rgba(255, 246, 214, ${brightness})`;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }

  // Mặt trăng pixel
  const moonX = 380;
  const moonY = 90;
  ctx.fillStyle = "#fff6d6";
  ctx.fillRect(moonX + 8, moonY, 32, 48);
  ctx.fillRect(moonX, moonY + 8, 48, 32);
  ctx.fillStyle = "#e6dcb0";
  ctx.fillRect(moonX + 12, moonY + 12, 8, 8);
  ctx.fillRect(moonX + 28, moonY + 28, 8, 4);
  // Vết khuyết của trăng
  ctx.fillStyle = skyBands[0];
  ctx.fillRect(moonX + 28, moonY - 4, 24, 20);

  // Bóng đồi xa (nhạt) và đồi gần (đậm)
  ctx.fillStyle = "#2a2170";
  for (let x = 0; x < CANVAS_WIDTH; x += PIXEL_SIZE * 2) {
    const farHillHeight = 70 + Math.round((Math.sin(x * 0.012 + 1) * 30 + Math.sin(x * 0.031) * 10) / PIXEL_SIZE) * PIXEL_SIZE;
    ctx.fillRect(x, GROUND_TOP - farHillHeight, PIXEL_SIZE * 2, farHillHeight);
  }
  ctx.fillStyle = "#1a1450";
  for (let x = 0; x < CANVAS_WIDTH; x += PIXEL_SIZE * 2) {
    const nearHillHeight = 30 + Math.round((Math.sin(x * 0.02) * 18 + Math.sin(x * 0.007) * 14) / PIXEL_SIZE) * PIXEL_SIZE;
    ctx.fillRect(x, GROUND_TOP - nearHillHeight, PIXEL_SIZE * 2, nearHillHeight);
  }

  // Mặt đất
  ctx.fillStyle = "#3f9e6a";
  ctx.fillRect(0, GROUND_TOP, CANVAS_WIDTH, PIXEL_SIZE * 2);
  ctx.fillStyle = "#2d2260";
  ctx.fillRect(0, GROUND_TOP + PIXEL_SIZE * 2, CANVAS_WIDTH, GROUND_HEIGHT);
  ctx.fillStyle = "#211a4a";
  for (let x = 0; x < CANVAS_WIDTH; x += PIXEL_SIZE * 6) {
    ctx.fillRect(x + ((x / 24) % 3) * PIXEL_SIZE, GROUND_TOP + PIXEL_SIZE * 5, PIXEL_SIZE * 2, PIXEL_SIZE);
    ctx.fillRect(x + PIXEL_SIZE * 3, GROUND_TOP + PIXEL_SIZE * 9, PIXEL_SIZE, PIXEL_SIZE);
  }
  // Cỏ lún phún
  ctx.fillStyle = "#5fd48c";
  for (let x = 0; x < CANVAS_WIDTH; x += PIXEL_SIZE * 5) {
    ctx.fillRect(x, GROUND_TOP - PIXEL_SIZE, PIXEL_SIZE, PIXEL_SIZE);
  }
}

function drawDino() {
  // Khi bị thương, khủng long nhấp nháy (ẩn đi xen kẽ)
  if (dino.hurtTimer > 0 && Math.floor(dino.hurtTimer * 12) % 2 === 0) return;

  // Nhún nhẹ khi chạy
  const bounce = dino.isMoving && Math.floor(dino.runAnimationTime * 10) % 2 === 0 ? -PIXEL_SIZE : 0;
  const legsSprite =
    dino.isMoving && Math.floor(dino.runAnimationTime * 10) % 2 === 0
      ? DINO_LEGS_FRAME_B
      : DINO_LEGS_FRAME_A;

  // Bóng dưới chân
  ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
  ctx.fillRect(dino.x + PIXEL_SIZE * 3, GROUND_TOP, DINO_WIDTH - PIXEL_SIZE * 6, PIXEL_SIZE);

  drawSprite(DINO_BODY_SPRITE, dino.x, dino.y + bounce, dino.facingLeft);
  drawSprite(
    legsSprite,
    dino.x,
    dino.y + bounce + DINO_BODY_SPRITE.length * PIXEL_SIZE,
    dino.facingLeft
  );
}

function drawFallingObjects() {
  for (const object of fallingObjects) {
    if (object.type === "star") {
      // Đốm lấp lánh nhấp nháy quanh sao
      if (Math.floor(object.age * 6) % 2 === 0) {
        ctx.fillStyle = "#fff6c2";
        ctx.fillRect(object.x - PIXEL_SIZE * 2, object.y + PIXEL_SIZE, PIXEL_SIZE, PIXEL_SIZE);
        ctx.fillRect(object.x + object.size + PIXEL_SIZE, object.y + PIXEL_SIZE * 2, PIXEL_SIZE, PIXEL_SIZE);
        ctx.fillRect(object.x + PIXEL_SIZE, object.y + object.size, PIXEL_SIZE, PIXEL_SIZE);
        ctx.fillRect(object.x + object.size - PIXEL_SIZE, object.y - PIXEL_SIZE * 2, PIXEL_SIZE, PIXEL_SIZE);
      }
      drawSprite(STAR_SPRITE, object.x, object.y);
    } else {
      drawSprite(ROCK_SPRITE, object.x, object.y, object.flipped);
    }
  }
}

function drawFloatingTexts() {
  ctx.textAlign = "center";
  ctx.font = "bold 22px 'Courier New', monospace";
  for (const text of floatingTexts) {
    ctx.globalAlpha = Math.max(0, text.timeLeft / text.duration);
    ctx.fillStyle = "#05071a";
    ctx.fillText(text.message, text.x + 2, text.y + 2);
    ctx.fillStyle = text.color;
    ctx.fillText(text.message, text.x, text.y);
  }
  ctx.globalAlpha = 1;
}

/** Màn hình bắt đầu: vẽ thêm vài vật trang trí phía sau lớp phủ */
function drawStartScreenDecor(timeSeconds) {
  const wobble = Math.round(Math.sin(timeSeconds * 3) * 2) * PIXEL_SIZE;
  drawSprite(STAR_SPRITE, 70, 150 + wobble);
  drawSprite(ROCK_SPRITE, 370, 220 - wobble);
  drawSprite(HEART_SPRITE, 400, 140 + wobble);
}

// ================== LOGIC GAME ==================
function resetGame() {
  score = 0;
  lives = GAME_SETTINGS.startingLives;
  level = 1;
  currentFallSpeed = GAME_SETTINGS.baseFallSpeed;
  timeUntilNextRow = 0.3;
  previousGapLane = Math.floor(LANE_COUNT / 2) - 1; // khoảng trống đầu tiên ở giữa, ngay trên Dino
  fallingObjects = [];   // xóa hết vật thể cũ
  floatingTexts = [];
  screenShakeTime = 0;
  dino.x = CANVAS_WIDTH / 2 - DINO_WIDTH / 2;
  dino.facingLeft = false;
  dino.hurtTimer = 0;
  keysPressed.left = false;
  keysPressed.right = false;
  updateHud();
}

function startGame() {
  resetGame();
  gameState = "playing";
  startScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");
}

function endGame() {
  gameState = "gameover"; // vòng lặp vẫn chạy để vẽ, nhưng ngừng cập nhật vật thể
  dino.hurtTimer = 0; // dừng nhấp nháy để khủng long vẫn hiện sau màn hình kết thúc
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem("dinoBestScore", String(bestScore));
  }
  finalScoreText.textContent = score;
  bestScoreText.textContent = bestScore;
  gameOverScreen.classList.remove("hidden");
  restartButton.focus();
}

function updateHud() {
  scoreText.textContent = score;
  levelText.textContent = level;
  const lostLives = Math.max(0, GAME_SETTINGS.startingLives - lives);
  livesText.textContent = "♥".repeat(Math.max(0, lives)) + "♡".repeat(lostLives);
}

function randomInteger(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

/**
 * Tạo một HÀNG vật thể rơi.
 * Sân chơi chia thành LANE_COUNT làn. Mỗi hàng luôn chừa ra một khoảng trống
 * gồm GAME_SETTINGS.gapLaneCount làn liền nhau để Dino có chỗ né.
 * Khoảng trống của hàng mới không lệch quá xa hàng trước để Dino kịp chạy tới.
 */
function spawnRow() {
  const highestGapLane = LANE_COUNT - GAME_SETTINGS.gapLaneCount;
  const gapLane = Math.max(0, Math.min(highestGapLane,
    previousGapLane + randomInteger(-GAME_SETTINGS.maxGapShiftLanes, GAME_SETTINGS.maxGapShiftLanes)));
  previousGapLane = gapLane;

  const newRow = [];
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    const isGapLane = lane >= gapLane && lane < gapLane + GAME_SETTINGS.gapLaneCount;
    if (isGapLane) continue;
    if (Math.random() < GAME_SETTINGS.objectChancePerLane) {
      newRow.push(createFallingObject(lane, Math.random() < GAME_SETTINGS.rockChance ? "rock" : "star"));
    }
  }

  // Hàng trống trơn thì thêm ít nhất một ngôi sao
  if (newRow.length === 0) {
    let lane = randomInteger(0, LANE_COUNT - 1);
    if (lane >= gapLane && lane < gapLane + GAME_SETTINGS.gapLaneCount) {
      lane = (gapLane + GAME_SETTINGS.gapLaneCount) % LANE_COUNT;
    }
    newRow.push(createFallingObject(lane, "star"));
  }

  fallingObjects.push(...newRow);
}

function createFallingObject(lane, type) {
  return {
    type: type,
    x: lane * LANE_WIDTH + (LANE_WIDTH - FALLING_OBJECT_SIZE) / 2, // căn giữa trong làn
    y: -FALLING_OBJECT_SIZE,
    size: FALLING_OBJECT_SIZE,
    flipped: Math.random() < 0.5,
    age: 0,
    isRemoved: false,
  };
}

/** Kiểm tra hai hình chữ nhật có chạm nhau không (thu nhỏ một chút cho công bằng) */
function isTouching(object) {
  const dinoHitbox = {
    left: dino.x + PIXEL_SIZE * 2,
    right: dino.x + DINO_WIDTH - PIXEL_SIZE * 2,
    top: dino.y + PIXEL_SIZE,
    bottom: dino.y + DINO_HEIGHT,
  };
  const shrink = PIXEL_SIZE;
  return (
    object.x + shrink < dinoHitbox.right &&
    object.x + object.size - shrink > dinoHitbox.left &&
    object.y + shrink < dinoHitbox.bottom &&
    object.y + object.size - shrink > dinoHitbox.top
  );
}

function addFloatingText(message, x, y, color) {
  const safeX = Math.max(40, Math.min(CANVAS_WIDTH - 40, x)); // không để chữ bị cắt ở mép
  floatingTexts.push({ message, x: safeX, y, color, timeLeft: 0.8, duration: 0.8 });
}

/** Tốc độ rơi theo cấp: mỗi cấp +10% tốc độ ban đầu, tối đa gấp đôi */
function getFallSpeedForLevel(currentLevel) {
  const speedMultiplier = Math.min(
    1 + (currentLevel - 1) * GAME_SETTINGS.speedIncreasePerLevel,
    GAME_SETTINGS.maxSpeedMultiplier
  );
  return GAME_SETTINGS.baseFallSpeed * speedMultiplier;
}

function collectStar(star) {
  score += 1;
  addFloatingText("+1", star.x + star.size / 2, star.y, "#fff27a");

  // Sau mỗi GAME_SETTINGS.pointsPerLevel điểm thì lên cấp và rơi nhanh hơn
  const newLevel = Math.floor(score / GAME_SETTINGS.pointsPerLevel) + 1;
  if (newLevel > level) {
    const oldSpeed = currentFallSpeed;
    level = newLevel;
    currentFallSpeed = getFallSpeedForLevel(level);
    if (currentFallSpeed > oldSpeed) {
      addFloatingText("NHANH HƠN!", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 60, "#ffb627");
    }
  }
  updateHud();
}

function hitByRock(rock) {
  lives -= 1;
  dino.hurtTimer = GAME_SETTINGS.hurtFlashSeconds;
  screenShakeTime = 0.25;
  addFloatingText("-1 ♥", rock.x + rock.size / 2, rock.y, "#ff5a5f");
  updateHud();

  // Rung biểu tượng mạng
  livesText.classList.remove("hit");
  void livesText.offsetWidth; // khởi động lại animation
  livesText.classList.add("hit");

  if (lives <= 0) {
    endGame();
  }
}

function updateDino(deltaSeconds) {
  let moveDirection = 0;
  if (keysPressed.left) moveDirection -= 1;
  if (keysPressed.right) moveDirection += 1;

  dino.isMoving = moveDirection !== 0;
  if (moveDirection < 0) dino.facingLeft = true;
  if (moveDirection > 0) dino.facingLeft = false;

  dino.x += moveDirection * GAME_SETTINGS.dinoMoveSpeed * deltaSeconds;
  // Không cho khủng long chạy ra ngoài màn hình
  dino.x = Math.max(0, Math.min(CANVAS_WIDTH - DINO_WIDTH, dino.x));

  if (dino.isMoving) dino.runAnimationTime += deltaSeconds;
  if (dino.hurtTimer > 0) dino.hurtTimer -= deltaSeconds;
}

function updateFallingObjects(deltaSeconds) {
  // Tạo hàng vật rơi mới theo thời gian
  timeUntilNextRow -= deltaSeconds;
  if (timeUntilNextRow <= 0) {
    spawnRow();
    timeUntilNextRow = GAME_SETTINGS.rowIntervalSeconds;
  }

  for (const object of fallingObjects) {
    object.y += currentFallSpeed * deltaSeconds;
    object.age += deltaSeconds;

    if (isTouching(object)) {
      object.isRemoved = true;
      if (object.type === "star") {
        collectStar(object);
      } else {
        hitByRock(object);
        if (gameState !== "playing") break;
      }
    } else if (object.y > GROUND_TOP) {
      // Rơi xuống đất mà không chạm khủng long thì biến mất
      object.isRemoved = true;
    }
  }

  fallingObjects = fallingObjects.filter((object) => !object.isRemoved);
}

function updateFloatingTexts(deltaSeconds) {
  for (const text of floatingTexts) {
    text.y -= 40 * deltaSeconds;
    text.timeLeft -= deltaSeconds;
  }
  floatingTexts = floatingTexts.filter((text) => text.timeLeft > 0);
}

// ================== VÒNG LẶP GAME ==================
let lastFrameTime = performance.now();

function gameLoop(currentTime) {
  // deltaSeconds = thời gian trôi qua giữa 2 khung hình (giới hạn để tránh "nhảy cóc" khi đổi tab)
  const deltaSeconds = Math.min((currentTime - lastFrameTime) / 1000, 0.05);
  lastFrameTime = currentTime;
  const timeSeconds = currentTime / 1000;

  // ---- Cập nhật ----
  if (gameState === "playing") {
    updateDino(deltaSeconds);
    updateFallingObjects(deltaSeconds);
  }
  updateFloatingTexts(deltaSeconds);
  if (screenShakeTime > 0) screenShakeTime -= deltaSeconds;

  // ---- Vẽ ----
  ctx.save();
  if (screenShakeTime > 0) {
    const shakeX = (Math.random() < 0.5 ? -1 : 1) * PIXEL_SIZE;
    const shakeY = (Math.random() < 0.5 ? -1 : 1) * PIXEL_SIZE / 2;
    ctx.translate(shakeX, shakeY);
  }
  drawBackground(timeSeconds);
  if (gameState === "start") drawStartScreenDecor(timeSeconds);
  drawFallingObjects();
  drawDino();
  drawFloatingTexts();
  ctx.restore();

  requestAnimationFrame(gameLoop);
}

// ================== ĐIỀU KHIỂN ==================
function setKeyState(event, isDown) {
  const key = event.key.toLowerCase();
  if (key === "arrowleft" || key === "a") {
    keysPressed.left = isDown;
    event.preventDefault();
  } else if (key === "arrowright" || key === "d") {
    keysPressed.right = isDown;
    event.preventDefault();
  }
}

document.addEventListener("keydown", (event) => {
  // Chặn phím mũi tên và Space cuộn trang
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(event.key)) {
    event.preventDefault();
  }
  // Enter hoặc Space để bắt đầu / chơi lại
  if ((event.key === "Enter" || event.key === " ") && gameState !== "playing" && !event.repeat) {
    event.preventDefault();
    startGame();
    return;
  }
  setKeyState(event, true);
});
document.addEventListener("keyup", (event) => setKeyState(event, false));

// Khi rời khỏi cửa sổ, nhả hết phím để khủng long không tự chạy
window.addEventListener("blur", () => {
  keysPressed.left = false;
  keysPressed.right = false;
});

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);

// Nút cảm ứng cho điện thoại
function bindTouchButton(buttonId, direction) {
  const button = document.getElementById(buttonId);
  const press = (event) => { event.preventDefault(); keysPressed[direction] = true; };
  const release = (event) => { event.preventDefault(); keysPressed[direction] = false; };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointerleave", release);
  button.addEventListener("pointercancel", release);
}
bindTouchButton("touch-left", "left");
bindTouchButton("touch-right", "right");

// ================== KHỞI ĐỘNG ==================
bestScoreText.textContent = bestScore;
updateHud();
requestAnimationFrame(gameLoop);
