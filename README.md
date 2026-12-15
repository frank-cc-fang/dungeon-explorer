# Dungeon Explorer｜地城探索
![screenshot](screenshot.png)
**中文** | [English](#english)

一款用純 JavaScript 和 Canvas 製作的網頁地城探索遊戲。每次開始地圖都是隨機生成的，你要躲開會追人的敵人，走到出口過關。

**線上試玩：** https://frank-cc-fang.github.io/dungeon-explorer/

## 玩法

- 用方向鍵或 `WASD` 移動，手機可以點畫面上的按鈕。
- 金色圓點是你，紅色方塊是敵人，綠色方塊是出口。
- 回合制：你走一步，敵人也走一步。
- 走到出口就過關，下一關敵人會變多（最多 6 個）。被抓到就從第 1 關重來。
- 按 `R` 重新開始（過關後按 `R` 是進入下一關）。

## 技術重點

- **隨機地圖生成：** 隨機放置不重疊的房間，再用 L 形走廊把每個房間連到前一個房間，因此整張地圖保證連通。
- **BFS 尋路：** 敵人用廣度優先搜尋（BFS）算出到玩家的最短距離，每回合往距離更小的格子走。距離表從玩家出發只需計算一次，不管有幾個敵人。
- **出口位置：** 同樣用 BFS 距離表，把出口放在離起點最遠的地板上。
- **其他：** 格子座標與像素座標分離、回合制遊戲流程、`localStorage` 記錄最高關卡、鍵盤與觸控操作。
- 沒有使用任何外部套件或遊戲引擎。

## 在本機執行

```bash
git clone https://github.com/frank-cc-fang/dungeon-explorer.git
```

用瀏覽器打開資料夾裡的 `index.html` 即可，不需要安裝任何東西。

## 專案結構

```
index.html   網頁結構
style.css    外觀
game.js      遊戲邏輯（地圖生成、BFS、敵人、勝負）
```

## 開發紀錄

- [x] 第 1 階段：網格地圖、玩家移動、牆壁碰撞
- [x] 第 2 階段：隨機生成地圖（房間 + 走廊）
- [x] 第 3 階段：敵人與尋路演算法（BFS）
- [x] 第 4 階段：出口、關卡、勝負、觸控操作

每個階段都有對應的 commit 與 tag，可以在提交紀錄裡看到開發過程。

---

## English

A web dungeon exploration game built with plain JavaScript and Canvas. The map is randomly generated every time. Avoid the enemies that chase you and reach the exit.

**Play online:** https://frank-cc-fang.github.io/dungeon-explorer/

### How to play

- Move with the arrow keys or `WASD`. On a phone, use the on-screen buttons.
- Gold circle is you, red squares are enemies, the green square is the exit.
- Turn-based: every step you take, the enemies take one step too.
- Reach the exit to clear the level. The next level has more enemies (up to 6). If you are caught, you restart from level 1.
- Press `R` to restart (after clearing a level, `R` goes to the next level).

### Technical highlights

- **Random map generation:** places non-overlapping rooms at random and connects each room to the previous one with an L-shaped corridor, so the whole map is always connected.
- **BFS pathfinding:** enemies use breadth-first search (BFS) to get the shortest distance to the player and step toward lower distances each turn. The distance map is computed once per turn from the player, no matter how many enemies there are.
- **Exit placement:** the same BFS distance map is used to put the exit on the floor tile farthest from the start.
- **Others:** grid coordinates separated from pixel coordinates, a turn-based game loop, `localStorage` for the best level, keyboard and touch controls.
- No external libraries or game engines.

### Run locally

```bash
git clone https://github.com/frank-cc-fang/dungeon-explorer.git
```

Open `index.html` in a browser. Nothing to install.

### Project structure

```
index.html   page structure
style.css    styling
game.js      game logic (map generation, BFS, enemies, win/lose)
```

### Development log

- [x] Stage 1: grid map, player movement, wall collision
- [x] Stage 2: random map generation (rooms + corridors)
- [x] Stage 3: enemies and pathfinding (BFS)
- [x] Stage 4: exit, levels, win/lose, touch controls

Each stage has its own commit and tag, so you can follow the development history in the commit log.
