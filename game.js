// ===== 第 2 階段：隨機生成地圖（房間 + 走廊）=====

// 1. 基本設定
const TILE = 32;                 // 每一格的像素大小
const COLS = 30;                 // 地圖寬度（格）
const ROWS = 20;                 // 地圖高度（格）
const MAX_ROOMS = 8;             // 最多想生成幾個房間
const MIN_SIZE = 4;              // 房間最小邊長
const MAX_SIZE = 8;              // 房間最大邊長

// 2. 準備畫布
const canvas = document.getElementById("game");
canvas.width = COLS * TILE;
canvas.height = ROWS * TILE;
const ctx = canvas.getContext("2d");
const stepsEl = document.getElementById("steps");

// 3. 遊戲狀態
let map = [];                    // map[y][x] 是 "#"（牆）或 "."（地板）
let rooms = [];                  // 每個房間是 {x, y, w, h}
const player = { x: 1, y: 1 };
let steps = 0;

// 隨機整數：回傳 min 到 max 之間（含兩端）的整數
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// 4. 兩個房間是否重疊（每個房間外面多留 1 格，避免房間貼在一起）
function overlaps(a, b) {
  return a.x - 1 < b.x + b.w && a.x + a.w + 1 > b.x &&
         a.y - 1 < b.y + b.h && a.y + a.h + 1 > b.y;
}

// 5. 房間的中心點（走廊會連到這裡）
function center(r) {
  return { x: Math.floor(r.x + r.w / 2), y: Math.floor(r.y + r.h / 2) };
}

// 6. 把一個房間「挖」出來：把範圍內的牆改成地板
function carveRoom(r) {
  for (let y = r.y; y < r.y + r.h; y++) {
    for (let x = r.x; x < r.x + r.w; x++) map[y][x] = ".";
  }
}

// 7. 挖走廊：水平一段、垂直一段，合起來是 L 形
function carveH(x1, x2, y) {
  for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) map[y][x] = ".";
}
function carveV(y1, y2, x) {
  for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) map[y][x] = ".";
}
function connect(a, b) {
  if (Math.random() < 0.5) {     // 隨機決定先走水平還是先走垂直，讓走廊更多變
    carveH(a.x, b.x, a.y);
    carveV(a.y, b.y, b.x);
  } else {
    carveV(a.y, b.y, a.x);
    carveH(a.x, b.x, b.y);
  }
}

// 8. 生成整張地圖
function generateMap() {
  // 先建一張全是牆壁的地圖
  map = Array.from({ length: ROWS }, () => Array(COLS).fill("#"));
  rooms = [];

  // 最多嘗試 200 次，湊滿 MAX_ROOMS 個房間就停
  for (let i = 0; i < 200 && rooms.length < MAX_ROOMS; i++) {
    const w = rand(MIN_SIZE, MAX_SIZE);
    const h = rand(MIN_SIZE, MAX_SIZE);
    const x = rand(1, COLS - w - 1);   // 留 1 格外框，房間不會貼到邊界
    const y = rand(1, ROWS - h - 1);
    const room = { x, y, w, h };

    if (rooms.some((r) => overlaps(r, room))) continue;   // 重疊就放棄這次

    carveRoom(room);
    if (rooms.length > 0) {
      // 連到上一個房間，這樣所有房間一定彼此相通
      connect(center(rooms[rooms.length - 1]), center(room));
    }
    rooms.push(room);
  }
}

// 9. 開新的一局：生成地圖、把玩家放進第一個房間
function newGame() {
  generateMap();
  const c = center(rooms[0]);
  player.x = c.x;
  player.y = c.y;
  steps = 0;
  stepsEl.textContent = steps;
  draw();
}

// 10. 判斷某一格是不是牆壁（超出地圖也當作牆壁）
function isWall(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return true;
  return map[y][x] === "#";
}

// 11. 移動：先算出目標格，是牆就不動
function move(dx, dy) {
  const nx = player.x + dx;
  const ny = player.y + dy;
  if (isWall(nx, ny)) return;
  player.x = nx;
  player.y = ny;
  steps++;
  stepsEl.textContent = steps;
  draw();
}

// 12. 鍵盤控制（新增：按 R 重新生成地圖）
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

// 13. 畫畫面
function draw() {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      ctx.fillStyle = map[y][x] === "#" ? "#3a3d48" : "#1d1f27";
      ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      ctx.strokeStyle = "#14161c";
      ctx.strokeRect(x * TILE, y * TILE, TILE, TILE);
    }
  }
  ctx.fillStyle = "#d9a441";
  ctx.beginPath();
  ctx.arc(player.x * TILE + TILE / 2, player.y * TILE + TILE / 2, TILE / 2 - 5, 0, Math.PI * 2);
  ctx.fill();
}

newGame();
