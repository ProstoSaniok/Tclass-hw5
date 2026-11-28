const catalog = document.querySelector("#catalog");
const scene = document.querySelector("#scene");
const sourceControls = document.querySelector("#source-controls");
const sourceName = document.querySelector("#source-name");
const sourceVolume = document.querySelector("#source-volume");
const removeSource = document.querySelector("#remove-source");
const masterVolume = document.querySelector("#master-volume");
const playback = document.querySelector("#playback");
const playbackLabel = document.querySelector("#playback-label");
const editorStatus = document.querySelector("#editor-status");
const saveDialog = document.querySelector("#save-dialog");
const saveForm = document.querySelector("#save-form");
const nameInput = document.querySelector("#atmosphere-name");
const saveStatus = document.querySelector("#save-status");

// The scene scales evenly on smaller screens, retaining 48 logical pixels per unit.
const pixelsPerUnit = 48;
const sceneWidth = 744;
const sceneHeight = 480;
const minX = -6.25;
const maxX = 6.25;
const minZ = -3.5;
const maxZ = 3;

const sources = new Map();
let selectedId = null;
let drag = null;
let atmosphereId = null;
let atmosphereName = "";

const audio = new SoundAudio();

function updatePlaybackButton() {
  playback.disabled = sources.size === 0;
  playback.dataset.playing = audio.playing;
  playbackLabel.textContent = audio.playing ? "Пауза" : "Играть";
}

function renderPosition({ source, marker }) {
  marker.style.left = `${50 + 100 * source.x * pixelsPerUnit / sceneWidth}%`;
  marker.style.top = `${50 + 100 * source.z * pixelsPerUnit / sceneHeight}%`;
}

function moveSource(entry, x, z) {
  const { source } = entry;
  source.x = Math.min(maxX, Math.max(minX, x));
  source.z = Math.min(maxZ, Math.max(minZ, z));
  renderPosition(entry);
  audio.setPosition(source.id, source.x, source.z);
}

function selectSource(id) {
  sources.get(selectedId)?.marker.setAttribute("aria-pressed", "false");
  selectedId = id;
  sourceControls.hidden = id === null;

  if (id !== null) {
    const { source, marker } = sources.get(id);
    marker.setAttribute("aria-pressed", "true");
    sourceControls.dataset.sound = source.sound;
    sourceName.textContent = sounds[source.sound].name;
    sourceVolume.value = source.volume;
  }
}

function addSource(source) {
  const marker = document.createElement("button");
  marker.className = "scene-source";
  marker.type = "button";
  marker.dataset.sound = source.sound;
  marker.dataset.sourceId = source.id;
  marker.setAttribute("aria-pressed", "false");

  const label = document.createElement("span");
  label.className = "source-label";
  label.textContent = sounds[source.sound].name;
  marker.append(label);

  const entry = { source, marker };
  sources.set(source.id, entry);
  scene.append(marker);
  renderPosition(entry);
  audio.addSource(source);
  updatePlaybackButton();
}

function getStartPosition(sound) {
  const { x, z } = sound;
  const existing = Array.from(sources.values(), (entry) => entry.source);
  const isFree = (x, z) => existing.every((source) => Math.hypot(source.x - x, source.z - z) >= 1.5);

  if (isFree(x, z)) {
    return { x, z };
  }

  for (const row of [-3.25, -1.75, 1.75, 2.95]) {
    for (const column of [-6, -4.5, -3, -1.5, 0, 1.5, 3, 4.5, 6]) {
      if (isFree(column, row)) {
        return { x: column, z: row };
      }
    }
  }

  return { x, z };
}

for (const [id, sound] of Object.entries(sounds)) {
  const button = document.createElement("button");
  const plus = document.createElement("span");
  button.className = "button catalog-button";
  button.type = "button";
  button.dataset.addSound = id;
  button.textContent = sound.name;
  plus.className = "catalog-plus";
  plus.textContent = "+";
  plus.setAttribute("aria-hidden", "true");
  button.append(plus);
  catalog.append(button);

  button.addEventListener("click", () => {
    editorStatus.textContent = "";
    const source = {
      id: crypto.randomUUID(),
      sound: id,
      ...getStartPosition(sound),
      volume: 0.75,
    };
    addSource(source);
    selectSource(source.id);
  });
}

scene.addEventListener("click", (event) => {
  const marker = event.target.closest(".scene-source");
  selectSource(marker?.dataset.sourceId ?? null);
});

scene.addEventListener("pointerdown", (event) => {
  const marker = event.target.closest(".scene-source");
  if (!marker || event.button !== 0 || drag) {
    return;
  }

  const entry = sources.get(marker.dataset.sourceId);
  const rect = marker.getBoundingClientRect();
  drag = {
    entry,
    pointerId: event.pointerId,
    offsetX: event.clientX - (rect.left + rect.width / 2),
    offsetY: event.clientY - (rect.top + rect.height / 2),
  };
  selectSource(entry.source.id);
  marker.setPointerCapture(event.pointerId);
});

scene.addEventListener("pointermove", (event) => {
  if (drag?.pointerId !== event.pointerId) {
    return;
  }

  const rect = scene.getBoundingClientRect();
  const x = (event.clientX - drag.offsetX - rect.left) / rect.width - 0.5;
  const z = (event.clientY - drag.offsetY - rect.top) / rect.height - 0.5;
  moveSource(drag.entry, x * sceneWidth / pixelsPerUnit, z * sceneHeight / pixelsPerUnit);
});

scene.addEventListener("lostpointercapture", (event) => {
  if (drag?.pointerId === event.pointerId) {
    drag = null;
  }
});

const arrowOffsets = {
  ArrowLeft: [-0.25, 0],
  ArrowRight: [0.25, 0],
  ArrowUp: [0, -0.25],
  ArrowDown: [0, 0.25],
};

scene.addEventListener("keydown", (event) => {
  const entry = sources.get(event.target.dataset.sourceId);
  const offset = arrowOffsets[event.key];
  if (entry && offset) {
    event.preventDefault();
    selectSource(entry.source.id);
    moveSource(entry, entry.source.x + offset[0], entry.source.z + offset[1]);
  }
});

removeSource.addEventListener("click", () => {
  const { source, marker } = sources.get(selectedId);
  selectSource(null);
  if (drag?.entry.source.id === source.id) {
    drag = null;
  }
  audio.removeSource(source.id);
  sources.delete(source.id);
  marker.remove();
  catalog.querySelector(`[data-add-sound="${source.sound}"]`).focus();
  updatePlaybackButton();
});

sourceVolume.addEventListener("input", () => {
  const { source } = sources.get(selectedId);
  source.volume = sourceVolume.valueAsNumber;
  audio.setSourceVolume(source.id, source.volume);
});

masterVolume.addEventListener("input", () => {
  audio.setMasterVolume(masterVolume.valueAsNumber);
});

playback.addEventListener("click", async () => {
  editorStatus.textContent = "";
  if (audio.playing) {
    audio.pause();
    updatePlaybackButton();
    return;
  }

  try {
    const starting = audio.play();
    updatePlaybackButton();
    await starting;
  } catch {
    editorStatus.textContent = "Не удалось запустить воспроизведение.";
  } finally {
    updatePlaybackButton();
  }
});

window.addEventListener("pagehide", () => {
  audio.pause();
  updatePlaybackButton();
});

document.querySelector("#open-save").addEventListener("click", () => {
  nameInput.value = atmosphereName;
  nameInput.setCustomValidity("");
  saveStatus.textContent = "";
  saveDialog.showModal();
});

document.querySelector("#cancel-save").addEventListener("click", () => saveDialog.close());
nameInput.addEventListener("input", () => nameInput.setCustomValidity(""));

saveForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  if (!name) {
    nameInput.setCustomValidity("Введите название атмосферы.");
    nameInput.reportValidity();
    return;
  }

  const atmosphere = {
    id: atmosphereId ?? crypto.randomUUID(),
    name,
    volume: masterVolume.valueAsNumber,
    sources: Array.from(sources.values(), ({ source }) => source),
  };

  try {
    saveAtmosphere(atmosphere);
  } catch {
    saveStatus.textContent = "Не удалось сохранить атмосферу.";
    return;
  }

  atmosphereId = atmosphere.id;
  atmosphereName = name;
  history.replaceState(null, "", `#id=${encodeURIComponent(atmosphereId)}`);

  saveDialog.close();
  editorStatus.textContent = "Атмосфера сохранена.";
});

function restoreAtmosphere() {
  const id = new URLSearchParams(window.location.hash.slice(1)).get("id")
    ?? new URLSearchParams(window.location.search).get("id");
  if (!id) {
    return;
  }

  let atmosphere;
  try {
    atmosphere = readAtmospheres().find((item) => item.id === id);
  } catch {
    editorStatus.textContent = "Не удалось прочитать сохранённые атмосферы.";
    return;
  }

  if (!atmosphere) {
    editorStatus.textContent = "Атмосфера не найдена.";
    return;
  }

  atmosphereId = atmosphere.id;
  atmosphereName = atmosphere.name;
  masterVolume.value = atmosphere.volume;
  audio.setMasterVolume(masterVolume.valueAsNumber);
  for (const source of atmosphere.sources) {
    addSource(source);
  }
}

restoreAtmosphere();
