const list = document.querySelector("#atmospheres");
const template = document.querySelector("#atmosphere-card");
const status = document.querySelector("#library-status");
const pluralRules = new Intl.PluralRules("ru");
const sourceWords = { one: "источник", few: "источника", many: "источников" };

function renderLibrary() {
  list.replaceChildren();
  let atmospheres;
  try {
    atmospheres = readAtmospheres();
  } catch {
    status.textContent = "Не удалось прочитать сохранённые атмосферы.";
    return;
  }

  status.textContent = atmospheres.length ? "" : "Сохранённых атмосфер пока нет.";

  for (const atmosphere of atmospheres) {
    const card = template.content.cloneNode(true);
    const count = atmosphere.sources.length;
    const firstSource = atmosphere.sources[0];

    if (firstSource) {
      card.querySelector(".atmosphere-color").dataset.sound = firstSource.sound;
    }
    card.querySelector(".atmosphere-title").textContent = atmosphere.name;
    card.querySelector(".source-count").textContent = `${count} ${sourceWords[pluralRules.select(count)]}`;
    const open = card.querySelector(".open-atmosphere");
    open.href = `./index.html#id=${encodeURIComponent(atmosphere.id)}`;

    const remove = card.querySelector(".remove-atmosphere");
    remove.setAttribute("aria-label", `Удалить атмосферу «${atmosphere.name}»`);
    remove.addEventListener("click", () => {
      try {
        deleteAtmosphere(atmosphere.id);
        renderLibrary();
      } catch {
        status.textContent = "Не удалось удалить атмосферу.";
      }
    });
    list.append(card);
  }
}

window.addEventListener("pageshow", renderLibrary);
