const controls = document.querySelector("#demo-controls");
const samples = document.querySelector("#demo-samples");
const prompts = document.querySelector("#demo-prompts");
const form = document.querySelector("#demo-form");
const promptInput = document.querySelector("#demo-prompt");
const upload = document.querySelector("#demo-upload");
const showMasks = document.querySelector("#demo-masks");
const showBoxes = document.querySelector("#demo-boxes");
const access = document.querySelector("#demo-access");
const preview = document.querySelector("#demo-preview");
const photo = document.querySelector("#demo-image");
const overlay = document.querySelector("#demo-overlay");
const status = document.querySelector("#demo-status");
const context = overlay.getContext("2d");

let sample;
let activePrompt;

function trace(points) {
  context.beginPath();
  context.moveTo(...points[0]);
  for (const point of points.slice(1)) context.lineTo(...point);
  context.closePath();
}

function drawOverlay() {
  context.clearRect(0, 0, overlay.width, overlay.height);
  const detections = sample.results[activePrompt];

  if (showMasks.checked) {
    context.fillStyle = "rgba(37, 211, 176, .38)";
    for (const detection of detections) {
      for (const mask of detection.masks) {
        trace(mask);
        context.fill();
      }
    }
  }

  if (showBoxes.checked) {
    context.lineWidth = 3;
    context.strokeStyle = "#fbbf24";
    for (const detection of detections) {
      if (detection.box) {
        trace(detection.box);
        context.stroke();
      }
    }
  }
}

function updateResult(prompt) {
  activePrompt = prompt;
  promptInput.value = prompt;
  for (const button of prompts.children) {
    button.setAttribute("aria-pressed", button.textContent === prompt);
  }
  drawOverlay();
  const count = sample.results[prompt].length;
  status.textContent = `${sample.label} · ${count} ${count === 1 ? "detection" : "detections"} for “${prompt}”`;
}

function selectSample(nextSample, button) {
  sample = nextSample;
  for (const option of samples.children) {
    option.setAttribute("aria-pressed", option === button);
  }
  photo.alt = sample.label + " on a conveyor";
  photo.width = overlay.width = sample.width;
  photo.height = overlay.height = sample.height;
  photo.src = button.querySelector("img").src;
  updateResult(activePrompt);
}

async function loadExamples() {
  const response = await fetch("pseudolabel-demo/examples.json");
  if (!response.ok) throw new Error("Examples could not be loaded");
  const examples = await response.json();
  const promptOptions = Object.keys(examples[0].results);
  activePrompt = promptOptions[0];

  for (const example of examples) {
    const button = document.createElement("button");
    const thumb = document.createElement("img");
    const label = document.createElement("span");
    button.type = "button";
    thumb.alt = "";
    thumb.width = example.width;
    thumb.height = example.height;
    thumb.src = `pseudolabel-demo/${example.id}.webp`;
    label.textContent = example.label;
    button.append(thumb, label);
    button.addEventListener("click", () => selectSample(example, button));
    samples.append(button);
  }

  for (const prompt of promptOptions) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = prompt;
    button.addEventListener("click", () => updateResult(prompt));
    prompts.append(button);
  }

  selectSample(examples[0], samples.firstElementChild);
  preview.hidden = false;
  controls.disabled = false;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const prompt = promptInput.value.trim().toLowerCase().replace(/\s+/g, " ");
  if (Object.hasOwn(sample.results, prompt)) {
    updateResult(prompt);
  } else {
    access.showModal();
  }
});

upload.addEventListener("click", () => access.showModal());
showMasks.addEventListener("change", drawOverlay);
showBoxes.addEventListener("change", drawOverlay);
loadExamples().catch(() => {
  status.textContent = "The examples couldn’t load. Refresh to try again, or see the recorded demo below.";
});
