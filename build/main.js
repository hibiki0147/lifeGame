"use strict";
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
let rows = 30;
let cols = 30;
let cellSize = canvas.width / cols;
let grid = [];
let lifeHistory = [];
let seenStates = new Map();
let intervalId = null;
let stepCount = 0;
let hasLooped = false;
let loopStartStep = null;
let loopPeriod = null;
let loopInfo = "";
function createGrid(rows, cols) {
    return Array.from({ length: rows }, () => Array(cols).fill(0));
}
function nextGeneration(grid) {
    const next = createGrid(rows, cols);
    const get = (r, c) => grid[(r + rows) % rows][(c + cols) % cols];
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const neighbors = get(r - 1, c - 1) +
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
function gridToString(grid) {
    return grid.map((row) => row.join("")).join("|");
}
function drawGrid(grid) {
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
    const stepInput = document.getElementById("stepInput");
    stepInput.value = stepCount.toString();
    stepInput.max = (lifeHistory.length - 1).toString();
    const aliveStatus = document.getElementById("aliveStatus");
    aliveStatus.textContent =
        `　生存: ${alive} / ${total}` + (loopInfo ? `　${loopInfo}` : "");
}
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
        grid = lifeHistory.pop();
        stepCount = Math.max(0, stepCount - 1);
        drawGrid(grid);
        updateStatus();
    }
}
function detectLoop(grid) {
    if (hasLooped)
        return;
    const key = gridToString(grid);
    if (seenStates.has(key)) {
        loopStartStep = seenStates.get(key);
        loopPeriod = stepCount - loopStartStep;
        hasLooped = true;
        loopInfo = `ループ検出（開始ステップ: ${loopStartStep}、周期長: ${loopPeriod}）`;
    }
    else {
        seenStates.set(key, stepCount);
    }
}
function truncateHistoryFrom(step) {
    lifeHistory = lifeHistory.slice(0, step + 1);
    for (const [key, seenStep] of seenStates.entries()) {
        if (seenStep > step) {
            seenStates.delete(key);
        }
    }
    if (loopStartStep !== null && loopStartStep > step) {
        loopStartStep = null;
        loopPeriod = null;
        hasLooped = false;
        loopInfo = "";
    }
}
function startAutoPlay() {
    const interval = Number.parseFloat(document.getElementById("interval").value) * 1000;
    truncateHistoryFrom(stepCount);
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
    grid = createGrid(rows, cols).map((row) => row.map(() => (Math.random() < 0.3 ? 1 : 0)));
    lifeHistory = [];
    stepCount = 0;
    seenStates.clear();
    drawGrid(grid);
    updateStatus();
}
function resizeGrid() {
    const newSide = Math.max(10, Math.min(100, parseInt(document.getElementById("side").value)));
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
    document.getElementById("random").disabled = isPlaying;
    document.getElementById("start").disabled = isPlaying;
    document.getElementById("stop").disabled = !isPlaying;
    document.getElementById("stepInput").disabled =
        isPlaying;
    document.getElementById("interval").disabled =
        isPlaying;
    document.getElementById("side").disabled = isPlaying;
    document.getElementById("resize").disabled = isPlaying;
}
function setupEventListeners() {
    document.getElementById("start").addEventListener("click", startAutoPlay);
    document.getElementById("stop").addEventListener("click", stopAutoPlay);
    document.getElementById("random").addEventListener("click", randomizeGrid);
    document.getElementById("resize").addEventListener("click", resizeGrid);
    canvas.addEventListener("click", (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = Math.floor((e.clientX - rect.left) / cellSize);
        const y = Math.floor((e.clientY - rect.top) / cellSize);
        grid[y][x] = grid[y][x] ? 0 : 1;
        drawGrid(grid);
        updateStatus();
    });
    document.getElementById("stepInput").addEventListener("change", (e) => {
        const input = e.target;
        let targetStep = Number.parseInt(input.value);
        const maxStep = lifeHistory.length - 1;
        if (Number.isNaN(targetStep)) {
            input.value = stepCount.toString();
            return;
        }
        if (targetStep < 0)
            targetStep = 0;
        if (targetStep > maxStep)
            targetStep = Math.max(0, maxStep);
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
//# sourceMappingURL=main.js.map