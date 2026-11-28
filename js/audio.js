class SoundAudio {
  #context;
  #master;
  #sources = new Map();
  #volume = 0.8;
  #playing = false;
  #playAttempt = 0;

  get playing() {
    return this.#playing;
  }

  #initialize() {
    if (this.#context) {
      return;
    }

    this.#context = new AudioContext();
    const { listener } = this.#context;
    listener.positionX.value = 0;
    listener.positionY.value = 0;
    listener.positionZ.value = 0;
    listener.forwardX.value = 0;
    listener.forwardY.value = 0;
    listener.forwardZ.value = -1;

    this.#master = this.#context.createGain();
    const peakCompressor = this.#context.createDynamicsCompressor();
    peakCompressor.threshold.value = -6;
    peakCompressor.knee.value = 3;
    peakCompressor.ratio.value = 16;
    this.#master.connect(peakCompressor);
    peakCompressor.connect(this.#context.destination);
    this.#updateMasterGain();

    for (const entry of this.#sources.values()) {
      this.#connectSource(entry);
    }
  }

  #connectSource(entry) {
    const { source, element } = entry;
    entry.input = this.#context.createMediaElementSource(element);
    entry.panner = this.#context.createPanner();
    entry.gain = this.#context.createGain();

    entry.panner.panningModel = "HRTF";
    entry.panner.distanceModel = "inverse";
    entry.panner.refDistance = 1;
    entry.panner.rolloffFactor = 0.35;
    entry.panner.positionY.value = 0;
    this.setPosition(source.id, source.x, source.z);
    this.setSourceVolume(source.id, source.volume);

    entry.input.connect(entry.panner);
    entry.panner.connect(entry.gain);
    entry.gain.connect(this.#master);
  }

  #updateMasterGain() {
    if (this.#master) {
      // Compensate for mixing multiple unrelated recordings.
      this.#master.gain.value = this.#volume * 1.1 / Math.sqrt(Math.max(1, this.#sources.size));
    }
  }

  addSource(source) {
    const element = new Audio();
    element.preload = "none";
    element.loop = true;
    element.src = getSoundUrl(source.sound);

    const entry = { source, element };
    this.#sources.set(source.id, entry);
    if (this.#context) {
      this.#connectSource(entry);
      this.#updateMasterGain();
    }

    if (this.#playing) {
      void this.#playSource(entry);
    }
  }

  removeSource(id) {
    const entry = this.#sources.get(id);
    this.#sources.delete(id);
    entry.element.pause();
    entry.element.removeAttribute("src");
    entry.element.load();
    entry.input?.disconnect();
    entry.panner?.disconnect();
    entry.gain?.disconnect();
    this.#updateMasterGain();

    if (this.#sources.size === 0) {
      this.pause();
    }
  }

  setPosition(id, x, z) {
    const { panner } = this.#sources.get(id);
    if (panner) {
      panner.positionX.value = x;
      panner.positionZ.value = z;
    }
  }

  setSourceVolume(id, volume) {
    const { gain, source } = this.#sources.get(id);
    if (gain) {
      gain.gain.value = volume * sounds[source.sound].gain;
    }
  }

  setMasterVolume(volume) {
    this.#volume = volume;
    this.#updateMasterGain();
  }

  async #playSource({ element }) {
    try {
      if (element.error) {
        element.load();
      }
      await element.play();
    } catch {
      // A failed source must not interrupt the rest of the mix.
    }
  }

  async play() {
    this.#initialize();
    this.#playing = true;
    const attempt = ++this.#playAttempt;

    try {
      const resume = this.#context.resume();
      const starts = Array.from(this.#sources.values(), (entry) => this.#playSource(entry));
      await Promise.all([resume, ...starts]);
    } catch (error) {
      if (attempt === this.#playAttempt) {
        this.pause();
        throw error;
      }
    }

    if (attempt === this.#playAttempt &&
        Array.from(this.#sources.values()).every(({ element }) => element.paused || element.error)) {
      this.pause();
    }
  }

  pause() {
    this.#playing = false;
    this.#playAttempt += 1;
    for (const { element } of this.#sources.values()) {
      element.pause();
    }
  }
}
