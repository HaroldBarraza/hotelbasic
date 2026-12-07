"use strict";

const $ = (id) => document.getElementById(id);

const safeText = (element, value) => {
  if (element) element.textContent = String(value ?? "");
};

function safeImage(url) {
  if (typeof url !== "string") return "";

  if (url.startsWith("/")) return url;

  try {
    const parsed = new URL(url, window.location.origin);

    if (
      parsed.origin === window.location.origin ||
      parsed.protocol === "https:"
    ) {
      return parsed.href;
    }
  } catch {
    return "";
  }

  return "";
}

function safeLink(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" ? parsed.href : "";
  } catch {
    return "";
  }
}

function createElement(tag, className = "", value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = String(value);
  return element;
}

function validateData(data) {
  if (
    !data ||
    !data.hotel ||
    typeof data.hotel.nombre !== "string" ||
    !Array.isArray(data.hotel.habitaciones) ||
    typeof data.hotel.whatsapp !== "string"
  ) {
    throw new Error("La estructura del JSON no es válida.");
  }

  const phone = data.hotel.whatsapp;

  if (!/^\d{8,15}$/.test(phone)) {
    throw new Error("El número de WhatsApp no es válido.");
  }

  const ids = new Set();

  for (const room of data.hotel.habitaciones) {
    if (
      !Number.isSafeInteger(room.id) ||
      room.id < 1 ||
      ids.has(room.id) ||
      typeof room.nombre !== "string" ||
      typeof room.descripcion !== "string" ||
      typeof room.precio !== "number" ||
      !Number.isFinite(room.precio) ||
      room.precio < 0 ||
      !Array.isArray(room.servicios) ||
      !Array.isArray(room.galeria)
    ) {
      throw new Error("Se encontró una habitación inválida.");
    }
    ids.add(room.id);
  }

  return data.hotel;
}

let hotel = null;

function reserveRoom(room) {
  if (!hotel) return;

  const message =
    `Hola, estoy interesado en reservar una habitación.\n\n` +
    `🏨 Hotel: ${hotel.nombre}\n` +
    `🛏️ Habitación: ${room.nombre}\n` +
    `💰 Precio referencial: ${room.moneda} ${room.precio}\n` +
    `👥 Capacidad: ${room.capacidad} personas\n\n` +
    `¿Podrían brindarme información sobre disponibilidad?`;

  const url = `https://wa.me/${hotel.whatsapp}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

function renderRooms(rooms) {
  const container = $("rooms-container");
  if (!container) return;

  container.replaceChildren();

  const availableRooms = rooms.filter((room) => room.disponible === true);

  if (availableRooms.length === 0) {
    container.append(
      createElement("p", "", "Por el momento no hay habitaciones disponibles.")
    );
    return;
  }

  for (const room of availableRooms) {
    const card = createElement("article", "room-card");

    const img = document.createElement("img");
    img.src = safeImage(room.imagen) || "assets/habitaciones/placeholder.jpg";
    img.alt = room.nombre;
    img.loading = "lazy";

    const content = createElement("div", "room-content");
    const title = createElement("h3", "", room.nombre);
    const description = createElement("p", "", room.descripcion);
    const price = createElement(
      "p",
      "room-price",
      `${room.moneda} ${room.precio.toFixed(2)}`
    );
    const meta = createElement(
      "p",
      "room-meta",
      `${room.capacidad} personas · ${room.camas} · ${room.tamano}`
    );

    const actions = createElement("div", "room-actions");

    const detailsButton = createElement("button", "btn btn-outline", "Ver detalles");
    detailsButton.type = "button";
    detailsButton.addEventListener("click", () => showRoomDetails(room));

    const reserveButton = createElement("button", "btn btn-primary", "Reservar");
    reserveButton.type = "button";
    reserveButton.addEventListener("click", () => reserveRoom(room));

    actions.append(detailsButton, reserveButton);
    content.append(title, description, price, meta, actions);
    card.append(img, content);
    container.append(card);
  }
}

function showRoomDetails(room) {
  const container = $("room-details");
  const dialog = $("room-dialog");
  if (!container || !dialog) return;

  container.replaceChildren();

  const title = createElement("h2", "", room.nombre);
  const description = createElement("p", "", room.descripcion);

  const image = document.createElement("img");
  image.src = safeImage(room.galeria?.[0] || room.imagen);
  image.alt = room.nombre;

  const price = createElement(
    "h3",
    "room-price",
    `${room.moneda} ${room.precio.toFixed(2)}`
  );

  const capacity = createElement("p", "", `Capacidad: ${room.capacidad} personas`);
  const bed = createElement("p", "", `Camas: ${room.camas}`);
  const size = createElement("p", "", `Tamaño: ${room.tamano}`);

  const servicesTitle = createElement("h3", "", "Servicios incluidos");
  const list = document.createElement("ul");

  for (const service of room.servicios) {
    if (typeof service === "string" && service.trim()) {
      list.append(createElement("li", "", service));
    }
  }

  const button = createElement("button", "btn btn-whatsapp", "Reservar por WhatsApp");
  button.type = "button";
  button.addEventListener("click", () => {
    reserveRoom(room);
    dialog.close();
  });

  container.append(
    title,
    image,
    description,
    price,
    capacity,
    bed,
    size,
    servicesTitle,
    list,
    button
  );

  dialog.showModal();
}

function renderHotel(data) {

  safeText($("hotel-name"), data.nombre);
  document.title = `${data.nombre} | Hotel`;

  safeText($("hero-title"), data.eslogan);
  safeText($("hero-description"), data.descripcion);


  safeText($("about-title"), data.nosotros?.titulo);
  safeText($("about-history"), data.nosotros?.historia);
  safeText($("about-mission"), data.nosotros?.mision);
  safeText($("about-vision"), data.nosotros?.vision);


  safeText($("hotel-address"), data.direccion);

  const mapsUrl = safeLink(data.ubicacion?.googleMaps);
  if (mapsUrl && $("maps-link")) {
    $("maps-link").href = mapsUrl;
  }


  safeText($("contact-phone"), data.contacto?.telefono);
  safeText($("contact-email"), data.contacto?.correo);
  safeText($("contact-hours"), data.contacto?.horario);


  const whatsappUrl = `https://wa.me/${data.whatsapp}`;

  if ($("contact-whatsapp")) {
    $("contact-whatsapp").href = whatsappUrl;
  }

  const floatingBtn = $("floating-whatsapp");
  if (floatingBtn) {
    floatingBtn.href = whatsappUrl;
  }


  safeText($("footer-name"), data.nombre);
  safeText($("year"), new Date().getFullYear());


  renderRooms(data.habitaciones);
}

async function init() {
  try {
    const response = await fetch("./data/hotel.json", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("No se pudo cargar la información del hotel.");
    }

    const data = await response.json();
    hotel = validateData(data);
    renderHotel(hotel);
  } catch (error) {
    console.error("Error de carga:", error);

    const container = $("rooms-container");
    if (container) {
      container.textContent =
        "No fue posible cargar la información. Intenta nuevamente más tarde.";
    }
  }
}

const closeBtn = $("close-dialog");
const roomDialog = $("room-dialog");

if (closeBtn && roomDialog) {
  closeBtn.addEventListener("click", () => roomDialog.close());

  roomDialog.addEventListener("click", (event) => {
    if (event.target === roomDialog) {
      roomDialog.close();
    }
  });
}

// Iniciar
init();