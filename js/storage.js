const storageKey = "soundspace.atmospheres";

function readAtmospheres() {
  const value = localStorage.getItem(storageKey);
  if (value === null) {
    return [];
  }

  const atmospheres = JSON.parse(value);
  for (const { sources } of atmospheres) {
    for (const source of sources) {
      if (source.sound === "wind") {
        source.sound = "space";
      }
    }
  }
  return atmospheres;
}

function saveAtmosphere(atmosphere) {
  const atmospheres = readAtmospheres();
  const index = atmospheres.findIndex(({ id }) => id === atmosphere.id);

  if (index === -1) {
    atmospheres.push(atmosphere);
  } else {
    atmospheres[index] = atmosphere;
  }

  localStorage.setItem(storageKey, JSON.stringify(atmospheres));
}

function deleteAtmosphere(id) {
  const remaining = readAtmospheres().filter((atmosphere) => atmosphere.id !== id);
  localStorage.setItem(storageKey, JSON.stringify(remaining));
}
