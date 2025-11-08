/** ========== 型定義 ========== */
type Grid = number[][];

/** ========== グローバル変数 ========== */
const canvas = document.getElementById("gameCanvas") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
let rows = 30;
let cols = 30;
let cellSize = canvas.width / cols;

let grid: Grid = [];
let lifeHistory: Grid[] = [];
let seenStates = new Map<string, number>();
let intervalId: number | null = null;
let stepCount = 0;
let hasLooped = false;
let loopStartStep: number | null = null;
let loopPeriod: number | null = null;
let loopInfo = "";

/** ========== グリッド操作 ========== */
function createGrid(rows: number, cols: number): Grid {
  return Array.from({ length: rows }, () => Array(cols).fill(0));
}

function nextGeneration(grid: Grid): Grid {
  const next = createGrid(rows, cols);
  const get = (r: number, c: number) =>
    grid[(r + rows) % rows][(c + cols) % cols];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const neighbors =
        get(r - 1, c - 1) +
        get(r - 1, c) +
        get(r - 1, c + 1) +
        get(r, c - 1) +
        get(r, c + 1) +
        get(r + 1, c - 1) +
        get(r + 1, c) +
        get(r + 1, c + 1);

      next[r][c] =
        grid[r][c] === 1
          ? neighbors === 2 || neighbors === 3
            ? 1
            : 0
          : neighbors === 3
          ? 1
          : 0;
    }
  }

  return next;
}

function gridToString(grid: Grid): string {
  return grid.map((row) => row.join("")).join("|");
}

/** ========== 描画・状態更新 ========== */
function drawGrid(grid: Grid) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = grid[r][c] ? "#333" : "#fff";
      ctx.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);
      ctx.strokeRect(c * cellSize, r * cellSize, cellSize, cellSize);
    }
  }
}

function updateStatus() {
  const alive = grid.flat().filter((v) => v === 1).length;
  const total = rows * cols;

  const stepInput = document.getElementById("stepInput") as HTMLInputElement;
  stepInput.value = stepCount.toString();
  stepInput.max = (lifeHistory.length - 1).toString(); // 最大ステップを履歴に合わせる

  const aliveStatus = document.getElementById("aliveStatus")!;
  aliveStatus.textContent =
    `　生存: ${alive} / ${total}` + (loopInfo ? `　${loopInfo}` : "");
}

/** ========== ゲーム操作 ========== */
function stepForward() {
  lifeHistory.push(structuredClone(grid));
  grid = nextGeneration(grid);
  stepCount++;

  detectLoop(grid);
  drawGrid(grid);
  updateStatus();
}

function stepBackward() {
  if (lifeHistory.length > 0) {
    grid = lifeHistory.pop()!;
    stepCount = Math.max(0, stepCount - 1);
    drawGrid(grid);
    updateStatus();
  }
}

function detectLoop(grid: Grid) {
  if (hasLooped) return;

  const key = gridToString(grid);
  if (seenStates.has(key)) {
    loopStartStep = seenStates.get(key)!;
    loopPeriod = stepCount - loopStartStep;
    hasLooped = true;
    loopInfo = `ループ検出（開始ステップ: ${loopStartStep}、周期長: ${loopPeriod}）`;
  } else {
    seenStates.set(key, stepCount);
  }
}

function truncateHistoryFrom(step: number) {
  lifeHistory = lifeHistory.slice(0, step + 1);

  // seenStates も step 以降の記録を削除
  for (const [key, seenStep] of seenStates.entries()) {
    if (seenStep > step) {
      seenStates.delete(key);
    }
  }

  // ループ開始ステップが削除されるなら、ループ情報もリセット
  if (loopStartStep !== null && loopStartStep > step) {
    loopStartStep = null;
    loopPeriod = null;
    hasLooped = false;
    loopInfo = "";
  }
}

function startAutoPlay() {
  const interval =
    Number.parseFloat(
      (document.getElementById("interval") as HTMLInputElement).value
    ) * 1000;

  truncateHistoryFrom(stepCount); // ← ここで未来を切り捨てる

  intervalId ??= setInterval(stepForward, interval);
  updateButtonStates();
}

function stopAutoPlay() {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
    updateButtonStates();
  }
}

function randomizeGrid() {
  grid = createGrid(rows, cols).map((row) =>
    row.map(() => (Math.random() < 0.3 ? 1 : 0))
  );
  lifeHistory = [];
  stepCount = 0;
  seenStates.clear();
  drawGrid(grid);
  updateStatus();
}

function resizeGrid() {
  const newSide = Math.max(
    10,
    Math.min(
      100,
      parseInt((document.getElementById("side") as HTMLInputElement).value)
    )
  );

  rows = newSide;
  cols = newSide;
  cellSize = canvas.width / cols;
  grid = createGrid(rows, cols);
  lifeHistory = [];
  stepCount = 0;
  seenStates.clear();
  drawGrid(grid);
  updateStatus();
  randomizeGrid();
}

function updateButtonStates() {
  const isPlaying = intervalId !== null;

  (document.getElementById("random") as HTMLButtonElement).disabled = isPlaying;
  (document.getElementById("start") as HTMLButtonElement).disabled = isPlaying;
  (document.getElementById("stop") as HTMLButtonElement).disabled = !isPlaying;
  (document.getElementById("stepInput") as HTMLButtonElement).disabled =
    isPlaying;

  (document.getElementById("interval") as HTMLInputElement).disabled =
    isPlaying;
  (document.getElementById("side") as HTMLInputElement).disabled = isPlaying;
  (document.getElementById("resize") as HTMLButtonElement).disabled = isPlaying;
}

/** ========== 初期化 ========== */
function setupEventListeners() {
  document.getElementById("start")!.addEventListener("click", startAutoPlay);
  document.getElementById("stop")!.addEventListener("click", stopAutoPlay);
  document.getElementById("random")!.addEventListener("click", randomizeGrid);
  document.getElementById("resize")!.addEventListener("click", resizeGrid);

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / cellSize);
    const y = Math.floor((e.clientY - rect.top) / cellSize);
    grid[y][x] = grid[y][x] ? 0 : 1;
    drawGrid(grid);
    updateStatus();
  });

  document.getElementById("stepInput")!.addEventListener("change", (e) => {
    const input = e.target as HTMLInputElement;
    let targetStep = Number.parseInt(input.value);
    const maxStep = lifeHistory.length - 1;

    if (Number.isNaN(targetStep)) {
      input.value = stepCount.toString();
      return;
    }

    if (targetStep < 0) targetStep = 0;
    if (targetStep > maxStep) targetStep = Math.max(0, maxStep);

    input.value = targetStep.toString();
    if (lifeHistory.length > 0) {
      grid = structuredClone(lifeHistory[targetStep]);
      drawGrid(grid);
    }
    stepCount = targetStep;
    updateStatus();
  });
}

function initializeGame() {
  grid = createGrid(rows, cols);
  drawGrid(grid);
  updateStatus();
  setupEventListeners();
  randomizeGrid();
  updateButtonStates();
}

initializeGame();
