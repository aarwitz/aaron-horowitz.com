const controls = document.querySelector("#demo-controls");
const samples = document.querySelector("#demo-samples");
const prompts = document.querySelector("#demo-prompts");
const form = document.querySelector("#demo-form");
const promptInput = document.querySelector("#demo-prompt");
const access = document.querySelector("#demo-access");
const detail = document.querySelector("#demo-detail");
const detailImage = document.querySelector("#demo-detail-image");
const preview = document.querySelector("#demo-preview");
const photo = document.querySelector("#demo-image");
const frame = document.querySelector("#demo-image-frame");
const overlay = document.querySelector("#demo-overlay");
const context = overlay.getContext("2d");
const status = document.querySelector("#demo-status");
const fallback = document.querySelector("#demo-fallback");
const fallbackStatus = document.querySelector("#demo-fallback-status");
const confidence = document.querySelector("#demo-confidence");
const minArea = document.querySelector("#demo-min-area");
const maxArea = document.querySelector("#demo-max-area");
const roiButton = document.querySelector("#demo-roi");
const roiHelp = document.querySelector("#demo-roi-help");
const showMasks = document.querySelector("#demo-masks");
const showBoxes = document.querySelector("#demo-boxes");
const showFiltered = document.querySelector("#demo-filtered");
const filters = [confidence, minArea, maxArea];
const filterOutputs = filters.map(input => document.querySelector(`#${input.id}-value`));

let examples;
let sample;
let activePrompt;
let region;
let dragStart;

function trace(points) {
  context.beginPath();
  context.moveTo(...points[0]);
  for (const point of points.slice(1)) context.lineTo(...point);
  context.closePath();
}

function areaPercent(input) {
  return Number(input.value) ** 2 / 100;
}

function matchesFilters(detection) {
  const [left, top, right, bottom] = detection.rect;
  const area = 100 * (right - left) * (bottom - top) / (sample.width * sample.height);
  if (detection.score < Number(confidence.value) / 100 || area < areaPercent(minArea) || area > areaPercent(maxArea)) {
    return false;
  }
  if (!region) return true;
  const [x, y, w, h] = region;
  const cx = (left + right) / 2;
  const cy = (top + bottom) / 2;
  return cx >= x && cx <= x + w && cy >= y && cy <= y + h;
}

function drawDetection(detection, visible, index) {
  if (visible && showMasks.checked) {
    const alternate = activePrompt === "package" && index % 2 === 1;
    context.fillStyle = alternate ? "rgba(167, 139, 250, .36)" : "rgba(37, 211, 176, .40)";
    context.strokeStyle = alternate ? "#c4b5fd" : "#5eead4";
    context.lineWidth = 2;
    for (const mask of detection.masks) {
      trace(mask);
      context.fill();
      context.stroke();
    }
  }

  if (visible ? showBoxes.checked : showFiltered.checked) {
    const [x1, y1, x2, y2] = detection.rect;
    context.lineWidth = visible ? 4 : 3;
    context.strokeStyle = visible ? "#fbbf24" : "#a0aec0";
    context.setLineDash(visible ? [] : [8, 6]);
    trace(detection.box || [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]);
    context.stroke();
    context.setLineDash([]);
  }
}

function drawRegion() {
  if (!region) return;
  const [x, y, w, h] = region;
  const { width, height } = overlay;

  context.fillStyle = "rgba(3, 7, 18, .54)";
  context.fillRect(0, 0, width, y);
  context.fillRect(0, y + h, width, height - y - h);
  context.fillRect(0, y, x, h);
  context.fillRect(x + w, y, width - x - w, h);
  context.setLineDash([12, 7]);
  context.strokeStyle = "#67e8f9";
  context.lineWidth = 4;
  context.strokeRect(x, y, w, h);
  context.setLineDash([]);
}

function render() {
  const detections = sample.results[activePrompt].detections;
  const visible = detections.filter(matchesFilters);
  const rejected = detections.filter(detection => !visible.includes(detection));

  context.clearRect(0, 0, overlay.width, overlay.height);
  rejected.forEach(detection => drawDetection(detection, false, 0));
  detections.forEach((detection, index) => {
    if (visible.includes(detection)) drawDetection(detection, true, index);
  });
  drawRegion();

  const values = [confidence.value, areaPercent(minArea), areaPercent(maxArea)];
  filterOutputs.forEach((output, index) => { output.value = `${values[index]}%`; });
  const message = `${visible.length} ${activePrompt} ${visible.length === 1 ? "detection" : "detections"}`
    + (rejected.length ? ` · ${rejected.length} filtered out` : "");
  if (status.textContent !== message) status.textContent = message;
}

function setDrawing(enabled) {
  roiButton.setAttribute("aria-pressed", enabled);
  roiButton.textContent = enabled ? "Clear region" : "Draw region";
  frame.classList.toggle("drawing", enabled);
  roiHelp.hidden = !enabled;
  overlay.tabIndex = enabled ? 0 : -1;
  if (!enabled) {
    dragStart = null;
    region = null;
  }
}

function resetFilters() {
  const defaults = sample.results[activePrompt].defaults;
  [confidence.value, minArea.value, maxArea.value] = defaults;
  render();
}

function updateResult(prompt) {
  activePrompt = prompt;
  promptInput.value = prompt;
  for (const button of prompts.children) {
    button.setAttribute("aria-pressed", button.textContent === prompt);
  }
  resetFilters();
}

async function selectSample() {
  const nextSample = examples[samples.selectedIndex];
  const nextPhoto = new Image();
  nextPhoto.src = `pseudolabel-demo/${nextSample.id}.webp`;
  let timeout;
  try {
    await Promise.race([
      nextPhoto.decode(),
      new Promise((_, reject) => {
        timeout = setTimeout(() => reject(new Error("Image timed out")), 8000);
      }),
    ]);
  } finally {
    clearTimeout(timeout);
  }
  if (nextSample.id !== samples.value) return;
  sample = nextSample;
  photo.alt = sample.label + " on a conveyor";
  photo.width = overlay.width = sample.width;
  photo.height = overlay.height = sample.height;
  photo.src = nextPhoto.src;
  setDrawing(false);
  updateResult(activePrompt);
}

function imagePoint(event) {
  const bounds = overlay.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width * overlay.width;
  const y = (event.clientY - bounds.top) / bounds.height * overlay.height;
  return [Math.max(0, Math.min(overlay.width, x)), Math.max(0, Math.min(overlay.height, y))];
}

overlay.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || !event.isPrimary) return;
  dragStart = imagePoint(event);
  overlay.setPointerCapture(event.pointerId);
});

overlay.addEventListener("pointermove", (event) => {
  if (!dragStart || !overlay.hasPointerCapture(event.pointerId)) return;
  const [x, y] = imagePoint(event);
  const [left, top] = dragStart;
  region = [Math.min(x, left), Math.min(y, top), Math.abs(x - left), Math.abs(y - top)];
  render();
});

function endDrag() {
  dragStart = null;
  if (region && (region[2] < 8 || region[3] < 8)) region = null;
  render();
}

overlay.addEventListener("pointerup", endDrag);
overlay.addEventListener("pointercancel", endDrag);
overlay.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    setDrawing(false);
    roiButton.focus();
    render();
    return;
  }
  const movement = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (!Object.prototype.hasOwnProperty.call(movement, event.key)) return;
  event.preventDefault();
  const [dx, dy] = movement[event.key];
  const [x, y, w, h] = region || [sample.width / 4, sample.height / 4, sample.width / 2, sample.height / 2];
  const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
  region = event.shiftKey
    ? [x, y, clamp(w + dx * 15, 16, sample.width - x), clamp(h + dy * 15, 16, sample.height - y)]
    : [clamp(x + dx * 15, 0, sample.width - w), clamp(y + dy * 15, 0, sample.height - h), w, h];
  render();
});

async function loadExamples() {
  examples = JSON.parse(document.querySelector("#demo-data").textContent);
  const promptOptions = Object.keys(examples[0].results);
  activePrompt = promptOptions[0];

  for (const example of examples) samples.add(new Option(example.label, example.id));
  for (const prompt of promptOptions) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = prompt;
    button.addEventListener("click", () => updateResult(prompt));
    prompts.append(button);
  }

  await selectSample();
  preview.hidden = false;
  fallback.hidden = true;
  controls.hidden = false;
  controls.disabled = false;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const prompt = promptInput.value.trim().toLowerCase().replace(/\s+/g, " ");
  if (Object.prototype.hasOwnProperty.call(sample.results, prompt)) updateResult(prompt);
  else access.showModal();
});

document.querySelector("#demo-upload").addEventListener("click", () => access.showModal());
document.querySelector("#demo-enlarge").addEventListener("click", async () => {
  try {
    await photo.decode();
  } catch {
    return;
  }
  detailImage.width = sample.width;
  detailImage.height = sample.height;
  const detailContext = detailImage.getContext("2d");
  detailContext.drawImage(photo, 0, 0);
  detailContext.drawImage(overlay, 0, 0);
  document.querySelector("#demo-detail-title").textContent = `${sample.label} · ${activePrompt}`;
  detail.showModal();
});
document.querySelector("#demo-reset").addEventListener("click", () => {
  setDrawing(false);
  resetFilters();
});
samples.addEventListener("change", async () => {
  const requested = samples.value;
  status.textContent = "Opening the selected example…";
  try {
    await selectSample();
  } catch {
    if (samples.value !== requested) return;
    samples.value = sample.id;
    status.textContent = "That image couldn’t load. The previous example is still available.";
  }
});
roiButton.addEventListener("click", () => {
  const enabled = roiButton.getAttribute("aria-pressed") !== "true";
  setDrawing(enabled);
  if (enabled) overlay.focus();
  render();
});

for (const input of [showMasks, showBoxes, showFiltered]) input.addEventListener("change", render);
confidence.addEventListener("input", render);
minArea.addEventListener("input", () => {
  if (Number(minArea.value) > Number(maxArea.value)) maxArea.value = minArea.value;
  render();
});
maxArea.addEventListener("input", () => {
  if (Number(maxArea.value) < Number(minArea.value)) minArea.value = maxArea.value;
  render();
});

loadExamples().catch(() => {
  fallbackStatus.firstChild.textContent = "The interactive controls couldn’t load. ";
});
