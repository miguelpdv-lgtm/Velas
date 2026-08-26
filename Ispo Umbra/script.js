const stories = {
  pumpkin: {
    number: "Halloween · 01 / 04",
    title: "Pumpkin<br><em>King</em>",
    inspiration: "Inspirado en la figura del rey esquelético de Halloween.",
    quote: "Él reina donde el otoño nunca termina.",
    narrative:
      "Lleva siglos siendo el mismo rostro tallado, la misma corona que no es corona, el mismo desfile de calabazas y huesos que se repite cada otoño sin falta. Es bueno en lo que hace —tal vez el mejor que ha existido— y aun así, cada año, algo en él se pregunta si el miedo es lo único que sabe ofrecer. Camina entre árboles secos con las manos cruzadas detrás de la espalda, componiendo discursos que nunca llegará a dar, preguntándose qué se sentiría gobernar algo distinto. Nadie lo ha visto dudar. Todos lo han visto solo.",
    scent: "Reinado de otoño",
    description:
      "Calabaza especiada, canela, nuez moscada y clavo envueltos en una nube cremosa, sobre un fondo cálido de ámbar y vainilla.",
    price: 89000,
  },
  bride: {
    number: "Halloween · 02 / 04",
    title: "The Lost<br><em>Bride</em>",
    inspiration: "Inspirado en la novia fallecida que espera su boda.",
    quote: "Dejó las luces encendidas por alguien que nunca llegó.",
    narrative:
      "El vestido nunca llegó a estrenarse del todo: quedó a medio abrochar la noche en que todo se detuvo. Desde entonces camina los mismos senderos con el ramo que ya no puede marchitarse más de lo que está, practicando votos que ya nadie escuchará. No llora. Hace tiempo que superó el llanto. Lo que queda es una costumbre: peinar el velo, enderezar la espalda, y caminar hacia un altar que solo existe en su memoria, con la fe intacta de quien no sabe —o no quiere saber— que la ceremonia ya terminó hace mucho.",
    scent: "Ramo marchito",
    description:
      "Rosa fresca con un toque verde de tallo, girada hacia lo oscuro por un matiz de vino tinto y frutos negros, suavizada al cierre por ámbar y vainilla.",
    price: 89000,
  },
  creature: {
    number: "Halloween · 03 / 04",
    title: "The Lonely<br><em>Creature</em>",
    inspiration: "Inspirado en la criatura con tijeras en vez de manos.",
    quote: "Aprendió a reconocer los pasos que nunca regresan.",
    narrative:
      "Quedó a medio terminar: tijeras donde deberían ir dedos, una mirada que aprendió a mirar antes de aprender a hablar. Vive solo, al borde de un jardín que él mismo esculpe en formas imposibles —criaturas de arbusto que parecen a punto de moverse—, porque es lo único que sus manos saben hacer sin romper nada. Nunca ha sostenido una taza. Nunca ha tomado una mano sin dejar marca. Aun así, cada tarde, corta una rosa perfecta y la deja donde alguien pueda encontrarla, sin firma, sin quedarse a ver si la recogen.",
    scent: "Jardín abandonado",
    description:
      "Musgo húmedo y terroso, ámbar suave y haba tonka de fondo, con humo, cedro tostado y patchouli por encima.",
    price: 89000,
  },
  strange: {
    number: "Halloween · 04 / 04",
    title: "Strange<br><em>Man</em>",
    inspiration:
      "Inspirado en el espíritu caótico que se cuela entre los mundos.",
    quote: "Nadie sabe adónde va cuando se apaga la vela.",
    narrative:
      "Aparece cuando el silencio dura demasiado. Nadie lo llama a propósito —simplemente ocurre, como una grieta que se abre cuando una casa se queda demasiado quieta—. Ofrece soluciones que nadie pidió, reordena lo que estaba en calma, y encuentra gracioso lo que a todos los demás les resulta inquietante. No sigue reglas porque ya rompió las que le tocaban seguir. Rayado, torcido, siempre a medio camino entre un chiste y una amenaza, desaparece tan rápido como llegó, dejando la casa distinta de como la encontró.",
    scent: "Marea errática",
    description:
      "Notas marinas oscuras y almizcladas, con un toque de sándalo, interrumpidas por un chispazo inesperado de vino y frutos negros.",
    price: 89000,
  },
};

const modal = document.querySelector(".story-modal");
const bagCount = document.querySelector("[data-bag] span");
const toast = document.querySelector(".bag-toast");
const drawer = document.querySelector("[data-bag-drawer]");
const bagItemsElement = document.querySelector("[data-bag-items]");
const totalElement = document.querySelector("[data-total]");
const citySelect = document.querySelector("[data-city]");
const checkoutButton = document.querySelector("[data-checkout]");
let bagItems = [];
let currentStoryKey = "pumpkin";
let toastTimer;

function formatCop(value) {
  return `$${value.toLocaleString("es-CO")}`;
}

function renderBag() {
  if (!bagItems.length) {
    bagItemsElement.innerHTML =
      '<p class="empty-bag">Tu colección está esperando una historia.</p>';
  } else {
    bagItemsElement.innerHTML = bagItems
      .map(
        (key, index) => `
          <div class="bag-item">
            <div class="bag-item-image image-${key === "creature" ? "creature" : key}"></div>
            <div class="bag-item-copy"><span>${stories[key].number}</span><strong>${key === "pumpkin" ? "Pumpkin King" : key === "bride" ? "The Lost Bride" : key === "creature" ? "The Lonely Creature" : "Strange Man"}</strong></div>
            <span class="bag-item-price">${formatCop(stories[key].price)}</span>
            <button class="bag-item-remove" type="button" data-remove="${index}" aria-label="Eliminar producto">Eliminar</button>
          </div>`,
      )
      .join("");
  }
  const shipping = Number(citySelect.value);
  const total =
    bagItems.reduce((sum, key) => sum + stories[key].price, 0) +
    (bagItems.length ? shipping : 0);
  totalElement.textContent = formatCop(total);
  bagCount.textContent = bagItems.length;
}

function openDrawer() {
  closeStory();
  renderBag();
  drawer.classList.add("is-open");
  drawer.setAttribute("aria-hidden", "false");
  drawer.inert = false;
  document.body.classList.add("modal-open");
}

function closeDrawer() {
  drawer.classList.remove("is-open");
  drawer.setAttribute("aria-hidden", "true");
  drawer.inert = true;
  document.body.classList.remove("modal-open");
}

function openStory(key) {
  const story = stories[key];
  if (!story) return;
  currentStoryKey = key;
  modal.dataset.story = key;
  document.querySelector("#modal-number").textContent = story.number;
  document.querySelector("#modal-title").innerHTML = story.title;
  document.querySelector("#modal-inspiration").textContent = story.inspiration;
  document.querySelector("#modal-quote").textContent = story.quote;
  document.querySelector("#modal-narrative").textContent = story.narrative;
  document.querySelector("#modal-scent").textContent = story.scent;
  document.querySelector("#modal-description").textContent = story.description;
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  modal.inert = false;
  document.body.classList.add("modal-open");
}

function closeStory() {
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  modal.inert = true;
  document.body.classList.remove("modal-open");
}

document.querySelectorAll(".product-card").forEach((card) => {
  card.addEventListener("click", () => openStory(card.dataset.product));
});
document.querySelector(".modal-close").addEventListener("click", closeStory);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeStory();
    closeDrawer();
  }
});
document.querySelector("[data-add]").addEventListener("click", () => {
  bagItems.push(currentStoryKey);
  renderBag();
  toast.textContent = "Añadido a tu colección ↗";
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
});
document.querySelector("[data-bag]").addEventListener("click", () => {
  openDrawer();
});
document.querySelector(".drawer-close").addEventListener("click", closeDrawer);
bagItemsElement.addEventListener("click", (event) => {
  const removeButton = event.target.closest("[data-remove]");
  if (!removeButton) return;
  bagItems.splice(Number(removeButton.dataset.remove), 1);
  renderBag();
});
citySelect.addEventListener("change", renderBag);
document.querySelectorAll('input[name="payment"]').forEach((input) => {
  input.addEventListener("change", () => {
    checkoutButton.firstChild.textContent = `Continuar con ${input.value} `;
  });
});
checkoutButton.addEventListener("click", () => {
  toast.textContent = bagItems.length
    ? "Checkout seguro: integración lista para activar"
    : "Añade una historia para continuar";
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
});

const menuButton = document.querySelector(".menu-button");
const mobileMenu = document.querySelector(".mobile-menu");
menuButton.addEventListener("click", () => {
  const isOpen = mobileMenu.classList.toggle("is-open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
  mobileMenu.inert = !isOpen;
  document.body.classList.toggle("modal-open", isOpen);
});
mobileMenu.querySelectorAll("a").forEach((link) =>
  link.addEventListener("click", () => {
    mobileMenu.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
    mobileMenu.inert = true;
    document.body.classList.remove("modal-open");
  }),
);

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 },
);
document
  .querySelectorAll(".reveal")
  .forEach((element) => revealObserver.observe(element));

document.querySelector(".signup-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const message = document.querySelector(".form-message");
  message.textContent = "Ya estás dentro. La próxima historia te encontrará.";
  event.target.reset();
});
