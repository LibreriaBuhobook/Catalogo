(function () {
  const products = Array.isArray(window.PRODUCTOS) ? window.PRODUCTOS : [];
  const cart = new Map();
  const money = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

  const root = document.getElementById("catalogRoot");
  const nav = document.getElementById("mainNav");
  const search = document.getElementById("catalogSearch");
  const searchClear = document.getElementById("searchClear");
  const searchStatus = document.getElementById("searchStatus");
  const suggestions = document.getElementById("searchSuggestions");
  let activeCategory = "Todos";

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    })[char]);
  }

  function renderCategories() {
    const counts = new Map([["Todos", products.length]]);
    products.forEach(product => counts.set(product.category, (counts.get(product.category) || 0) + 1));
    nav.innerHTML = [...counts.keys()].map(category =>
      `<button type="button" class="category-btn${category === activeCategory ? " active" : ""}" data-category="${escapeHtml(category)}">${escapeHtml(category)}</button>`
    ).join("");
  }

  function matchesSearch(product, query) {
    if (!query) return true;
    const normalized = query.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const title = product.title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return title.includes(normalized);
  }

  function renderProducts() {
    const query = search.value.trim();
    const visible = products.filter(product =>
      (activeCategory === "Todos" || product.category === activeCategory) &&
      matchesSearch(product, query)
    );

    if (!visible.length) {
      root.innerHTML = `<section class="catalog-section"><div class="empty-state">No encontramos libros para esta búsqueda.</div></section>`;
      searchStatus.textContent = "Sin resultados";
      return;
    }

    const title = query ? `Resultados para "${query}"` : (activeCategory === "Todos" ? "Todos los libros" : activeCategory);
    root.innerHTML = `
      <section class="catalog-section">
        <div class="catalog-heading">
          <h2>${escapeHtml(title)}</h2>
          <span class="catalog-count">${visible.length} libros</span>
        </div>
        <div class="product-grid">
          ${visible.map(product => `
            <article class="product-card">
              <button type="button" class="product-cover-btn" data-cover="${escapeHtml(product.cover)}" aria-label="Ver portada de ${escapeHtml(product.title)}">
                <img class="product-cover" src="${escapeHtml(product.cover)}" alt="${escapeHtml(product.title)}" loading="lazy">
              </button>
              <div class="product-body">
                <h3 class="product-title">${escapeHtml(product.title)}</h3>
                <div class="product-meta">
                  <span class="product-price">${product.price ? money.format(product.price) : "Consultar precio"}</span>
                  <button type="button" class="add-btn" data-add="${product.id}">Agregar</button>
                </div>
              </div>
            </article>
          `).join("")}
        </div>
      </section>`;
    searchStatus.textContent = `${visible.length} libro${visible.length === 1 ? "" : "s"} encontrado${visible.length === 1 ? "" : "s"}`;
  }

  function renderHero() {
    const hero = document.getElementById("heroBestsellers");
    hero.innerHTML = products.slice(0, 8).map(product =>
      `<img class="hero-cover" src="${escapeHtml(product.cover)}" alt="${escapeHtml(product.title)}" loading="lazy">`
    ).join("");
  }

  function openCart(open) {
    const drawer = document.getElementById("cartDrawer");
    const overlay = document.getElementById("cartOverlay");
    drawer.classList.toggle("open", open);
    overlay.classList.toggle("open", open);
    drawer.setAttribute("aria-hidden", open ? "false" : "true");
    overlay.setAttribute("aria-hidden", open ? "false" : "true");
  }

  function renderCart() {
    let quantity = 0;
    let subtotal = 0;
    cart.forEach((item, id) => {
      quantity += item.quantity;
      subtotal += (item.product.price || 0) * item.quantity;
    });
    document.getElementById("cartBadge").textContent = quantity;
    document.getElementById("cartFabBadge").textContent = quantity;
    document.getElementById("cartCount").textContent = quantity;
    document.getElementById("cartSubtotal").textContent = subtotal ? money.format(subtotal) : "$0";

    const body = document.getElementById("cartItems");
    if (!cart.size) {
      body.innerHTML = `<div class="empty-state">Tu carrito está vacío.</div>`;
      return;
    }
    body.innerHTML = [...cart.values()].map(({ product, quantity: itemQuantity }) => `
      <div class="cart-item">
        <img src="${escapeHtml(product.cover)}" alt="">
        <div>
          <div class="cart-item-name">${escapeHtml(product.title)}</div>
          <div class="qty-control">
            <button type="button" data-qty="${product.id}" data-change="-1" aria-label="Quitar uno">−</button>
            <strong>${itemQuantity}</strong>
            <button type="button" data-qty="${product.id}" data-change="1" aria-label="Agregar uno">+</button>
          </div>
        </div>
        <button type="button" class="cart-remove" data-remove="${product.id}" aria-label="Eliminar ${escapeHtml(product.title)}">Eliminar</button>
      </div>
    `).join("");
  }

  function addProduct(id) {
    const product = products.find(item => item.id === Number(id));
    if (!product) return;
    const current = cart.get(product.id);
    cart.set(product.id, { product, quantity: current ? current.quantity + 1 : 1 });
    renderCart();
  }

  nav.addEventListener("click", event => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    activeCategory = button.dataset.category;
    renderCategories();
    renderProducts();
  });

  root.addEventListener("click", event => {
    const cover = event.target.closest("[data-cover]");
    if (cover) {
      const modal = document.getElementById("imageModal");
      document.getElementById("imageModalImg").src = cover.dataset.cover;
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      return;
    }
    const add = event.target.closest("[data-add]");
    if (add) addProduct(add.dataset.add);
  });

  search.addEventListener("input", () => {
    renderProducts();
    const query = search.value.trim();
    if (!query) {
      suggestions.classList.remove("open");
      return;
    }
    const matches = products.filter(product => matchesSearch(product, query)).slice(0, 8);
    suggestions.innerHTML = matches.map(product =>
      `<button type="button" class="suggestion" data-result="${product.id}">${escapeHtml(product.title)}</button>`
    ).join("");
    suggestions.classList.toggle("open", matches.length > 0);
  });

  suggestions.addEventListener("click", event => {
    const result = event.target.closest("[data-result]");
    if (!result) return;
    const product = products.find(item => item.id === Number(result.dataset.result));
    search.value = product ? product.title : "";
    suggestions.classList.remove("open");
    renderProducts();
  });

  searchClear.addEventListener("click", () => {
    search.value = "";
    suggestions.classList.remove("open");
    renderProducts();
  });

  document.getElementById("cartToggle").addEventListener("click", () => openCart(true));
  document.getElementById("cartFab").addEventListener("click", () => openCart(true));
  document.getElementById("cartClose").addEventListener("click", () => openCart(false));
  document.getElementById("cartOverlay").addEventListener("click", () => openCart(false));

  document.getElementById("cartItems").addEventListener("click", event => {
    const quantity = event.target.closest("[data-qty]");
    if (quantity) {
      const id = Number(quantity.dataset.qty);
      const change = Number(quantity.dataset.change);
      const item = cart.get(id);
      if (!item) return;
      const next = item.quantity + change;
      if (next <= 0) cart.delete(id);
      else cart.set(id, { product: item.product, quantity: next });
      renderCart();
      return;
    }
    const remove = event.target.closest("[data-remove]");
    if (remove) {
      cart.delete(Number(remove.dataset.remove));
      renderCart();
    }
  });

  document.getElementById("cartClear").addEventListener("click", () => {
    cart.clear();
    renderCart();
  });

  document.getElementById("imageModal").addEventListener("click", event => {
    if (event.target.id === "imageModal") {
      event.currentTarget.classList.remove("open");
      event.currentTarget.setAttribute("aria-hidden", "true");
    }
  });

  const checkoutModal = document.getElementById("checkoutModal");
  function openCheckout(open) {
    checkoutModal.classList.toggle("open", open);
    checkoutModal.setAttribute("aria-hidden", open ? "false" : "true");
  }

  document.getElementById("cartCheckout").addEventListener("click", () => {
    if (!cart.size) {
      document.getElementById("cartEmptyCheckoutMsg").textContent = "Agrega al menos un libro antes de continuar.";
      return;
    }
    document.getElementById("cartEmptyCheckoutMsg").textContent = "";
    openCheckout(true);
  });
  document.getElementById("checkoutClose").addEventListener("click", () => openCheckout(false));

  const areaInput = document.getElementById("deliveryArea");
  const barriosList = document.getElementById("barriosList");
  areaInput.addEventListener("input", () => {
    const query = areaInput.value.trim().toLowerCase();
    const barrios = Array.isArray(window.BARRIOS) ? window.BARRIOS : [];
    const matches = barrios.filter(item => item.toLowerCase().includes(query)).slice(0, 8);
    barriosList.innerHTML = matches.map(item =>
      `<button type="button" class="barrio-option" data-barrio="${escapeHtml(item)}">${escapeHtml(item)}</button>`
    ).join("");
    barriosList.classList.toggle("open", matches.length > 0);
  });
  barriosList.addEventListener("click", event => {
    const option = event.target.closest("[data-barrio]");
    if (!option) return;
    areaInput.value = option.dataset.barrio;
    barriosList.classList.remove("open");
  });

  document.getElementById("checkoutConfirm").addEventListener("click", () => {
    const name = document.getElementById("deliveryName").value.trim();
    const phone = document.getElementById("deliveryPhone").value.trim();
    const area = areaInput.value.trim();
    const address = document.getElementById("deliveryAddress").value.trim();
    const note = document.getElementById("deliveryNote").value.trim();
    const error = document.getElementById("cartFormError");
    if (!name || !phone || !area || !address) {
      error.textContent = "Completa nombre, celular, barrio o municipio y dirección.";
      return;
    }
    error.textContent = "";
    const lines = [...cart.values()].map(({ product, quantity }) =>
      `• ${quantity} x ${product.title}`
    );
    const message = [
      "¡Hola! Quiero hacer este pedido:",
      "",
      ...lines,
      "",
      `Nombre: ${name}`,
      `Celular: ${phone}`,
      `Barrio/Municipio: ${area}`,
      `Dirección: ${address}`,
      note ? `Nota: ${note}` : ""
    ].filter(Boolean).join("\n");
    window.open(`https://wa.me/573000449696?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  });

  document.getElementById("categoryPrev").addEventListener("click", () => nav.scrollBy({ left: -180, behavior: "smooth" }));
  document.getElementById("categoryNext").addEventListener("click", () => nav.scrollBy({ left: 180, behavior: "smooth" }));

  renderCategories();
  renderHero();
  renderProducts();
  renderCart();
})();
