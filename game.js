// ===== 第 3 階段：敵人 + 尋路（BFS 廣度優先搜尋）=====

// 1. 基本設定
const TILE = 32;                 // 每一格的像素大小
const COLS = 30;                 // 地圖寬度（格）
const ROWS = 20;                 // 地圖高度（格）
const MAX_ROOMS = 8;             // 最多想生成幾個房間
const MIN_SIZE = 4;              // 房間最小邊長
const MAX_SIZE = 8;              // 房間最大邊長
const ENEMY_COUNT = 3;           // 敵人數量（新增）
const SIGHT = 8;                 // 敵人「看得到」玩家的距離，超過就不追（新增）
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];   // 右、左、下、上

// 2. 準備畫布
const canvas = document.getElementById("game");
canvas.width = COLS * TILE;
canvas.height = ROWS * TILE;
const ctx = canvas.getContext("2d");
const stepsEl = document.getElementById("steps");

// 3. 遊戲狀態
let map = [];                    // map[y][x] 是 "#"（牆）或 "."（地板）
let rooms = [];                  // 每個房間是 {x, y, w, h}
let enemies = [];                // 每個敵人是 {x, y}（新增）
let gameOver = false;            // 是否被抓到（新增）
const player = { x: 1, y: 1 };
let steps = 0;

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
// 某格有沒有敵人（except：排除自己，避免敵人跟自己比）
function enemyAt(x, y, except) {
  return enemies.some((e) => e !== except && e.x === x && e.y === y);
}

// ---------- 新增：BFS 距離表 ----------
// 從 (sx, sy) 出發，算出地圖上「每一格走到這裡要幾步」。
// 走不到的格子（牆壁）是 -1。
function distanceMap(sx, sy) {
  const dist = Array.from({ length: ROWS }, () => Array(COLS).fill(-1));
  dist[sy][sx] = 0;
  const queue = [[sx, sy]];                  // 佇列：先進先出，BFS 的核心
  for (let i = 0; i < queue.length; i++) {   // 用 i 當讀取位置，一路往後讀
    const [x, y] = queue[i];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (isWall(nx, ny) || dist[ny][nx] !== -1) continue;   // 牆壁或已走過就跳過
      dist[ny][nx] = dist[y][x] + 1;                         // 比上一格多 1 步
      queue.push([nx, ny]);
    }
  }
  return dist;
}

// ---------- 新增：敵人行動 ----------
// 玩家每走一步，所有敵人也各走一步（回合制）。
function enemiesTurn() {
  const dist = distanceMap(player.x, player.y);   // 從「玩家」出發算一次就夠
  for (const e of enemies) {
    const d = dist[e.y][e.x];
    if (d === -1 || d > SIGHT) continue;          // 太遠，不追
    // 在四個鄰格裡，找一格「離玩家更近一步」而且沒被別的敵人佔住的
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
    if (e.x === player.x && e.y === player.y) gameOver = true;
  }
}

// 把敵人放進「玩家起點以外」的房間
function spawnEnemies() {
  enemies = [];
  const others = rooms.slice(1).sort(() => Math.random() - 0.5);   // 打亂順序
  for (const r of others.slice(0, ENEMY_COUNT)) {
    enemies.push({ x: rand(r.x, r.x + r.w - 1), y: rand(r.y, r.y + r.h - 1) });
  }
}

// ---------- 遊戲流程 ----------
function newGame() {
  generateMap();
  const c = center(rooms[0]);
  player.x = c.x;
  player.y = c.y;
  spawnEnemies();
  gameOver = false;
  steps = 0;
  stepsEl.textContent = steps;
  draw();
}

function move(dx, dy) {
  if (gameOver) return;                 // 被抓到後不能再動，按 R 重來
  const nx = player.x + dx;
  const ny = player.y + dy;
  if (isWall(nx, ny)) return;           // 撞牆不算一回合
  player.x = nx;
  player.y = ny;
  steps++;
  stepsEl.textContent = steps;
  if (enemyAt(nx, ny, null)) gameOver = true;   // 自己走進敵人
  else enemiesTurn();                           // 否則換敵人行動
  draw();
}

// 鍵盤控制
const KEYS = {
  ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
  ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
};
window.addEventListener("keydown", (e) => {
  if (e.key === "r" || e.key === "R") { newGame(); return; }
  const dir = KEYS[e.key];
  if (!dir) return;
  e.preventDefault();
  move(dir[0], dir[1]);
});

// ---------- 畫畫面 ----------
function draw() {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      ctx.fillStyle = map[y][x] === "#" ? "#3a3d48" : "#1d1f27";
      ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      ctx.strokeStyle = "#14161c";
      ctx.strokeRect(x * TILE, y * TILE, TILE, TILE);
    }
  }
  // 敵人：紅色方塊
  ctx.fillStyle = "#c9453b";
  for (const e of enemies) ctx.fillRect(e.x * TILE + 6, e.y * TILE + 6, TILE - 12, TILE - 12);
  // 玩家：金色圓形
  ctx.fillStyle = "#d9a441";
  ctx.beginPath();
  ctx.arc(player.x * TILE + TILE / 2, player.y * TILE + TILE / 2, TILE / 2 - 5, 0, Math.PI * 2);
  ctx.fill();
  // 被抓到：蓋一層半透明黑幕和文字
  if (gameOver) {
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#e8e4d8";
    ctx.font = "bold 36px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("你被抓到了！按 R 重來", canvas.width / 2, canvas.height / 2);
    ctx.font = "20px sans-serif";
    ctx.fillText("Caught! Press R to restart", canvas.width / 2, canvas.height / 2 + 36);
  }
}

newGame();
