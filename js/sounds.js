const sounds = {
  rain: { name: "Дождь", x: -4.9, z: -2.75, gain: 4 },
  fire: { name: "Костёр", x: 4.7, z: -2, gain: 4 },
  forest: { name: "Лес", x: -3.7, z: 2.8, gain: 1.4 },
  space: { name: "Космос", x: 0, z: -3.25, gain: 1 },
  waves: { name: "Волны", x: 4.25, z: 2.6, gain: 1.25 },
};

function getSoundUrl(id) {
  const sound = sounds[id];

  if (!sound.url) {
    // A Blob URL lets Web Audio read the samples when index.html is opened via file://.
    const binary = atob(soundClips[id]);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    sound.url = URL.createObjectURL(new Blob([bytes], { type: "audio/ogg; codecs=opus" }));
  }

  return sound.url;
}
