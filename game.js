// ===== 第 4 階段：出口、關卡、勝負、觸控按鈕 =====

// 1. 基本設定
const TILE = 32;                 // 每一格的像素大小
const COLS = 30;                 // 地圖寬度（格）
const ROWS = 20;                 // 地圖高度（格）
const MAX_ROOMS = 8;             // 最多想生成幾個房間
const MIN_SIZE = 4;              // 房間最小邊長
const MAX_SIZE = 8;              // 房間最大邊長
const SIGHT = 8;                 // 敵人「看得到」玩家的距離，超過就不追
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];   // 右、左、下、上

// 每一關的敵人數量：第 1 關 2 個，之後每關多 1 個，最多 6 個（新增）
const enemyCountFor = (lv) => Math.min(1 + lv, 6);

// 2. 準備畫布與畫面上的文字
const canvas = document.getElementById("game");
canvas.width = COLS * TILE;
canvas.height = ROWS * TILE;
const ctx = canvas.getContext("2d");
const stepsEl = document.getElementById("steps");
const levelEl = document.getElementById("level");
const bestEl = document.getElementById("best");

// 3. 遊戲狀態
let map = [];                    // map[y][x] 是 "#"（牆）或 "."（地板）
let rooms = [];                  // 每個房間是 {x, y, w, h}
let enemies = [];                // 每個敵人是 {x, y}
const player = { x: 1, y: 1 };
let exit = { x: 1, y: 1 };       // 出口位置（新增）
let state = "play";              // 遊戲狀態："play" 進行中、"won" 過關、"lost" 被抓到（取代舊的 gameOver）
let steps = 0;
let level = 1;                   // 目前是第幾關（新增）
let best = 1;                    // 最高到過第幾關（新增）

// 讀取最高關卡紀錄（存在瀏覽器裡；讀不到就當作 1）
try { best = Number(localStorage.getItem("dungeon-best")) || 1; } catch (e) { best = 1; }

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// ---------- 地圖生成（和第 2 階段相同）----------
function overlaps(a, b) {
  return a.x - 1 < b.x + b.w && a.x + a.w + 1 > b.x &&
         a.y - 1 < b.y + b.h && a.y + a.h + 1 > b.y;
}
function center(r) {
  return { x: Math.floor(r.x + r.w / 2), y: Math.floor(r.y + r.h / 2) };
}
function carveRoom(r) {
  for (let y = r.y; y < r.y + r.h; y++) {
    for (let x = r.x; x < r.x + r.w; x++) map[y][x] = ".";
  }
}
function carveH(x1, x2, y) {
  for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) map[y][x] = ".";
}
function carveV(y1, y2, x) {
  for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) map[y][x] = ".";
}
function connect(a, b) {
  if (Math.random() < 0.5) {
    carveH(a.x, b.x, a.y);
    carveV(a.y, b.y, b.x);
  } else {
    carveV(a.y, b.y, a.x);
    carveH(a.x, b.x, b.y);
  }
}
function generateMap() {
  map = Array.from({ length: ROWS }, () => Array(COLS).fill("#"));
  rooms = [];
  for (let i = 0; i < 200 && rooms.length < MAX_ROOMS; i++) {
    const w = rand(MIN_SIZE, MAX_SIZE);
    const h = rand(MIN_SIZE, MAX_SIZE);
    const x = rand(1, COLS - w - 1);
    const y = rand(1, ROWS - h - 1);
    const room = { x, y, w, h };
    if (rooms.some((r) => overlaps(r, room))) continue;
    carveRoom(room);
    if (rooms.length > 0) connect(center(rooms[rooms.length - 1]), center(room));
    rooms.push(room);
  }
}

// ---------- 判斷與查詢 ----------
function isWall(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return true;
  return map[y][x] === "#";
}
function enemyAt(x, y, except) {
  return enemies.some((e) => e !== except && e.x === x && e.y === y);
}

// ---------- BFS 距離表（和第 3 階段相同）----------
function distanceMap(sx, sy) {
  const dist = Array.from({ length: ROWS }, () => Array(COLS).fill(-1));
  dist[sy][sx] = 0;
  const queue = [[sx, sy]];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (isWall(nx, ny) || dist[ny][nx] !== -1) continue;
      dist[ny][nx] = dist[y][x] + 1;
      queue.push([nx, ny]);
    }
  }
  return dist;
}

// ---------- 新增：把出口放在「離玩家起點最遠」的地板上 ----------
// 又用到一次 BFS：距離表裡數字最大的那一格，就是最遠的地方。
function placeExit() {
  const dist = distanceMap(player.x, player.y);
  let far = { x: player.x, y: player.y, d: 0 };
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (dist[y][x] > far.d) far = { x, y, d: dist[y][x] };
    }
  }
  exit = { x: far.x, y: far.y };
}

// ---------- 敵人 ----------
function enemiesTurn() {
  const dist = distanceMap(player.x, player.y);
  for (const e of enemies) {
    const d = dist[e.y][e.x];
    if (d === -1 || d > SIGHT) continue;
    for (const [dx, dy] of DIRS) {
      const nx = e.x + dx;
      const ny = e.y + dy;
      if (isWall(nx, ny)) continue;
      if (dist[ny][nx] === d - 1 && !enemyAt(nx, ny, e)) {
        e.x = nx;
        e.y = ny;
        break;
      }
    }
    if (e.x === player.x && e.y === player.y) state = "lost";
  }
}

function spawnEnemies() {
  enemies = [];
  const others = rooms.slice(1).sort(() => Math.random() - 0.5);
  for (const r of others.slice(0, enemyCountFor(level))) {
    let x, y;
    do {                                   // 不要剛好生在出口上
      x = rand(r.x, r.x + r.w - 1);
      y = rand(r.y, r.y + r.h - 1);
    } while (x === exit.x && y === exit.y);
    enemies.push({ x, y });
  }
}

// ---------- 遊戲流程 ----------
// 開始一關：生成地圖 → 放玩家 → 放出口 → 放敵人
function newLevel() {
  generateMap();
  const c = center(rooms[0]);
  player.x = c.x;
  player.y = c.y;
  placeExit();
  spawnEnemies();
  state = "play";
  steps = 0;
  if (level > best) {                      // 破紀錄就存起來
    best = level;
    try { localStorage.setItem("dungeon-best", String(best)); } catch (e) { /* 存不了也沒關係 */ }
  }
  stepsEl.textContent = steps;
  levelEl.textContent = level;
  bestEl.textContent = best;
  draw();
}

// 重新開始：過關後按下去是「下一關」，其他情況是「從第 1 關重來」
function restart() {
  level = state === "won" ? level + 1 : 1;
  newLevel();
}

function move(dx, dy) {
  if (state !== "play") return;            // 過關或被抓到後不能再動
  const nx = player.x + dx;
  const ny = player.y + dy;
  if (isWall(nx, ny)) return;
  player.x = nx;
  player.y = ny;
  steps++;
  stepsEl.textContent = steps;
  if (nx === exit.x && ny === exit.y) state = "won";      // 走到出口：過關
  else if (enemyAt(nx, ny, null)) state = "lost";         // 走進敵人：被抓
  else enemiesTurn();                                     // 否則換敵人行動
  draw();
}

// ---------- 控制：鍵盤 + 螢幕按鈕 ----------
const KEYS = {
  ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
  ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
};
window.addEventListener("keydown", (e) => {
  if (e.key === "r" || e.key === "R") { restart(); return; }
  const dir = KEYS[e.key];
  if (!dir) return;
  e.preventDefault();
  move(dir[0], dir[1]);
});
// 手機或平板：點螢幕上的方向按鈕（按鈕的 data-dir 寫著 "dx,dy"）
document.querySelectorAll("[data-dir]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const [dx, dy] = btn.dataset.dir.split(",").map(Number);
    move(dx, dy);
  });
});
const restartBtn = document.getElementById("restart");
if (restartBtn) restartBtn.addEventListener("click", restart);

// ---------- 畫畫面 ----------
function drawMessage(title, sub) {
  ctx.fillStyle = "rgba(0,0,0,0.65)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#e8e4d8";
  ctx.textAlign = "center";
  ctx.font = "bold 36px sans-serif";
  ctx.fillText(title, canvas.width / 2, canvas.height / 2);
  ctx.font = "20px sans-serif";
  ctx.fillText(sub, canvas.width / 2, canvas.height / 2 + 36);
}

function draw() {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      ctx.fillStyle = map[y][x] === "#" ? "#3a3d48" : "#1d1f27";
      ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      ctx.strokeStyle = "#14161c";
      ctx.strokeRect(x * TILE, y * TILE, TILE, TILE);
    }
  }
  // 出口：綠色方塊（新增）
  ctx.fillStyle = "#3f9e5a";
  ctx.fillRect(exit.x * TILE + 4, exit.y * TILE + 4, TILE - 8, TILE - 8);
  ctx.strokeStyle = "#a8e6b8";
  ctx.strokeRect(exit.x * TILE + 8, exit.y * TILE + 8, TILE - 16, TILE - 16);
  // 敵人：紅色方塊
  ctx.fillStyle = "#c9453b";
  for (const e of enemies) ctx.fillRect(e.x * TILE + 6, e.y * TILE + 6, TILE - 12, TILE - 12);
  // 玩家：金色圓形
  ctx.fillStyle = "#d9a441";
  ctx.beginPath();
  ctx.arc(player.x * TILE + TILE / 2, player.y * TILE + TILE / 2, TILE / 2 - 5, 0, Math.PI * 2);
  ctx.fill();
  // 過關或被抓到：蓋上訊息
  if (state === "won") {
    drawMessage(`第 ${level} 關通過！用了 ${steps} 步`, "Level cleared! Press R for the next level");
  } else if (state === "lost") {
    drawMessage(`你被抓到了！抵達第 ${level} 關`, "Caught! Press R to restart");
  }
}

newLevel();
