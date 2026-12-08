// ===== 第 1 階段：固定地圖 + 玩家移動 =====

// 1. 地圖資料：# 是牆壁，. 是地板，@ 是玩家起點
//    （第 2 階段我們會改成程式自動生成地圖）
const MAP = [
  "####################",
  "#@.......#.........#",
  "#.#####.#.#######..#",
  "#.#...#...#.....#..#",
  "#.#.#.#####.###.#.##",
  "#...#..........#...#",
  "#####.#######.#.####",
  "#.....#.....#.#....#",
  "#.#####.###.#.####.#",
  "#.......#...#......#",
  "#.#####.#.####.###.#",
  "#.....#.#......#...#",
  "#.###.#...####...#.#",
  "####################",
];

const TILE = 32;                 // 每一格的像素大小
const ROWS = MAP.length;         // 地圖有幾列
const COLS = MAP[0].length;      // 地圖有幾行

// 2. 準備畫布
const canvas = document.getElementById("game");
canvas.width = COLS * TILE;
canvas.height = ROWS * TILE;
const ctx = canvas.getContext("2d");
const stepsEl = document.getElementById("steps");

// 3. 玩家狀態：用格子座標（第幾行、第幾列），不是像素
const player = { x: 1, y: 1 };
let steps = 0;

// 找出 @ 的位置當作起點
for (let y = 0; y < ROWS; y++) {
  const x = MAP[y].indexOf("@");
  if (x !== -1) { player.x = x; player.y = y; }
}

// 4. 判斷某一格是不是牆壁（超出地圖也當作牆壁）
function isWall(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return true;
  return MAP[y][x] === "#";
}

// 5. 移動：先算出目標格，是牆就不動，不是牆才真的移動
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

// 6. 鍵盤控制
const KEYS = {
  ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
  ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
};
window.addEventListener("keydown", (e) => {
  const dir = KEYS[e.key];
  if (!dir) return;
  e.preventDefault();            // 避免方向鍵把網頁捲動
  move(dir[0], dir[1]);
});

// 7. 畫畫面：先畫每一格，再畫玩家
function draw() {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      ctx.fillStyle = MAP[y][x] === "#" ? "#3a3d48" : "#1d1f27";
      ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      ctx.strokeStyle = "#14161c";
      ctx.strokeRect(x * TILE, y * TILE, TILE, TILE);
    }
  }
  // 玩家：金色圓形
  ctx.fillStyle = "#d9a441";
  ctx.beginPath();
  ctx.arc(player.x * TILE + TILE / 2, player.y * TILE + TILE / 2, TILE / 2 - 5, 0, Math.PI * 2);
  ctx.fill();
}

draw();
