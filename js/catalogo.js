/* Catálogo BuhoBooks - render + navegación por secciones + libro con paso de hojas + carrito */
(function () {
  'use strict';

  var data = window.CATALOGO;
  if (!data || !data.secciones) return;

  var WA = data.whatsapp || '573000449696';
  var STORAGE_KEY = 'buhobooks_cart';
  var activeCategoryId = null;
  var activeAuthor = null;
  var renderedSections = data.secciones;

  var catalogRoot = document.getElementById('catalogRoot');

  /* ---------- Utilidades ---------- */
  function getBatchSize() {
    if (window.matchMedia('(max-width: 680px)').matches) return 4;
    if (window.matchMedia('(max-width: 980px)').matches) return 6;
    return 8;
  }

  function slug(str) {
    return String(str)
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ---------- Los más vendidos (hero) ---------- */
  // Títulos de ejemplo: se pueden cambiar aquí sin tocar el HTML.
  var BEST_SELLERS = [
    'Alas de sangre',
    'Culpa mía',
    'Boulevard',
    'A través de mi ventana',
    'El alquimista',
    '1984'
  ];

  var HERO_COVER_PALETTES = [
    { bg: '#E8491D', accent: '#FFD9A0', ink: '#FFFFFF' },
    { bg: '#2E7D6B', accent: '#F6C65B', ink: '#FFFFFF' },
    { bg: '#2D2014', accent: '#F9A66C', ink: '#FFF9F3' },
    { bg: '#7A3E9D', accent: '#FFD1E8', ink: '#FFFFFF' },
    { bg: '#1D4E89', accent: '#8ED1FC', ink: '#FFFFFF' },
    { bg: '#C93711', accent: '#FFE0B2', ink: '#FFFFFF' },
    { bg: '#3D5A3C', accent: '#D8E8A9', ink: '#FFFFFF' }
  ];

  function findCatalogBook(title) {
    for (var s = 0; s < data.secciones.length; s++) {
      var libros = data.secciones[s].libros || [];
      for (var b = 0; b < libros.length; b++) {
        if (libros[b].titulo === title) return libros[b];
      }
    }
    return null;
  }

  function findCatalogBookEntry(title) {
    for (var s = 0; s < data.secciones.length; s++) {
      var libros = data.secciones[s].libros || [];
      for (var b = 0; b < libros.length; b++) {
        if (libros[b].titulo === title) {
          return { libro: libros[b], seccion: data.secciones[s] };
        }
      }
    }
    return null;
  }

  function wrapCoverTitle(title, maxChars, maxLines) {
    var words = String(title || '').trim().split(/\s+/).filter(Boolean);
    var lines = [];
    var current = '';
    words.forEach(function (word) {
      var clean = word.length > maxChars ? word.slice(0, maxChars - 1) + '…' : word;
      var test = current ? current + ' ' + clean : clean;
      if (current && test.length > maxChars) {
        lines.push(current);
        current = clean;
      } else {
        current = test;
      }
    });
    if (current) lines.push(current);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = lines[maxLines - 1].slice(0, maxChars - 1) + '…';
    }
    return lines;
  }

  function heroCoverDataUri(title, index) {
    var palette = HERO_COVER_PALETTES[index % HERO_COVER_PALETTES.length];
    var lines = wrapCoverTitle(title, 14, 4);
    var firstY = 168 - (lines.length - 1) * 18;
    var titleSvg = lines.map(function (line, i) {
      return '<text x="26" y="' + (firstY + i * 36) + '" fill="' + palette.ink + '" font-family="Fredoka, Nunito, Arial, sans-serif" font-size="27" font-weight="700">' + escapeHtml(line) + '</text>';
    }).join('');
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 420">' +
        '<rect width="300" height="420" rx="18" fill="' + palette.bg + '"/>' +
        '<path d="M300 0H186L300 148Z" fill="' + palette.accent + '" opacity="0.20"/>' +
        '<circle cx="242" cy="76" r="40" fill="' + palette.accent + '" opacity="0.28"/>' +
        '<circle cx="228" cy="70" r="8" fill="' + palette.accent + '"/>' +
        '<circle cx="256" cy="70" r="8" fill="' + palette.accent + '"/>' +
        '<path d="M226 90q14 14 32 0" fill="none" stroke="' + palette.accent + '" stroke-width="5" stroke-linecap="round"/>' +
        '<rect x="0" y="330" width="300" height="90" fill="#2D2014" opacity="0.16"/>' +
        titleSvg +
        '<text x="26" y="386" fill="' + palette.ink + '" opacity="0.85" font-family="Nunito, Arial, sans-serif" font-size="15" font-weight="800" letter-spacing="1">BUHOBOOKS</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function renderBestSellers() {
    var root = document.getElementById('heroBestsellers');
    if (!root) return;

    var items = BEST_SELLERS.map(function (title, i) {
      var entry = findCatalogBookEntry(title);
      var book = entry ? entry.libro : null;
      var section = entry ? entry.seccion : null;
      var displayTitle = book ? book.titulo : title;
      var fallback = heroCoverDataUri(displayTitle, i);
      var src = (book && book.cover) ? book.cover : fallback;
      var author = book ? book.autor : '';
      var precio = book ? (book.precio || 'Consúltalo') : 'Consúltalo';
      var id = section
        ? slug(section.id + '-' + displayTitle + '-' + author)
        : slug('bestseller-' + displayTitle + '-' + author);
      var inCart = cartHas(id);

      return '<article class="bestseller-card">' +
        '<button type="button" class="bestseller-cover cover-clickable"' +
          ' data-view-src="' + escapeHtml(src) + '"' +
          ' data-view-title="' + escapeHtml(displayTitle) + '"' +
          ' aria-label="Ver portada de ' + escapeHtml(displayTitle) + '">' +
            '<img src="' + escapeHtml(src) + '" data-fallback="' + escapeHtml(fallback) + '" alt="Portada de ' + escapeHtml(displayTitle) + '"' +
              ' width="300" height="400" decoding="async"' + (i === 0 ? ' fetchpriority="high"' : '') + '>' +
        '</button>' +
        '<h3 class="bestseller-title">' + escapeHtml(displayTitle) + '</h3>' +
        '<p class="bestseller-price"><span class="discount-badge">5% DTO.</span><span>' + escapeHtml(precio) + '</span></p>' +
        '<button type="button" class="btn-cart bestseller-add' + (inCart ? ' is-added' : '') + '"' +
          ' data-add-id="' + escapeHtml(id) + '"' +
          ' data-title="' + escapeHtml(displayTitle) + '"' +
          ' data-author="' + escapeHtml(author) + '"' +
          ' data-price="' + escapeHtml(precio) + '"' +
          ' data-cover="' + escapeHtml(src) + '"' +
          ' aria-pressed="' + (inCart ? 'true' : 'false') + '" aria-label="' + (inCart ? 'Agregado al carrito: ' : 'Agregar al carrito: ') + escapeHtml(displayTitle) + '">' +
            '<svg class="btn-cart-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6h15l-1.5 9h-13z"/><path d="M6 6 5 3H2"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/></svg>' +
            '<svg class="btn-cart-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>' +
            '<span class="btn-cart-label">' + (inCart ? 'Agregado' : 'Agregar') + '</span>' +
        '</button>' +
      '</article>';
    }).join('');

    root.innerHTML = '<h2 class="bestsellers-title">Los más vendidos</h2>' +
      '<div class="bestsellers-row">' + items + '</div>';
  }

  /* ---------- Carrito ---------- */
  var cart = [];

  function loadCart() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) cart = parsed;
      }
    } catch (e) { cart = []; }
  }

  function saveCart() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); } catch (e) { /* noop */ }
  }

  function cartHas(id) {
    return cart.some(function (item) { return item.id === id; });
  }

  function addToCart(item) {
    if (cartHas(item.id)) return;
    cart.push(item);
    saveCart();
    syncCartUI();
  }

  function removeFromCart(id) {
    cart = cart.filter(function (item) { return item.id !== id; });
    saveCart();
    syncCartUI();
  }

  function clearCart() {
    cart = [];
    saveCart();
    syncCartUI();
  }

  function cartCount() { return cart.length; }

  function parsePrice(value) {
    if (value === null || value === undefined) return null;
    var str = String(value).trim();
    if (!str) return null;
    // digits only
    var digits = str.replace(/[^\d]/g, '');
    if (!digits) return null;
    // If looks like a plain number with decimals not used in COP, treat as pesos
    var num = parseInt(digits, 10);
    if (isNaN(num)) return null;
    return num;
  }

  function formatCOP(n) {
    try {
      return n.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
    } catch (e) {
      return '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }
  }

  function cartSubtotal() {
    var total = 0;
    var hasPriced = false;
    cart.forEach(function (item) {
      var p = parsePrice(item.precio);
      if (p !== null) { total += p; hasPriced = true; }
    });
    return { total: total, hasPriced: hasPriced, allPriced: hasPriced && cart.every(function (it) { return parsePrice(it.precio) !== null; }) };
  }

  function getDeliveryData() {
    return {
      name: (document.getElementById('deliveryName') || {}).value ? document.getElementById('deliveryName').value.trim() : '',
      area: (document.getElementById('deliveryArea') || {}).value ? document.getElementById('deliveryArea').value.trim() : '',
      address: (document.getElementById('deliveryAddress') || {}).value ? document.getElementById('deliveryAddress').value.trim() : '',
      phone: (document.getElementById('deliveryPhone') || {}).value ? document.getElementById('deliveryPhone').value.trim() : '',
      note: (document.getElementById('deliveryNote') || {}).value ? document.getElementById('deliveryNote').value.trim() : '',
      website: (document.getElementById('deliveryWebsite') || {}).value ? document.getElementById('deliveryWebsite').value.trim() : '' // honeypot
    };
  }

  function showFormError(msg) {
    var el = document.getElementById('cartFormError');
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('show', !!msg);
  }

  function validateDelivery() {
    var d = getDeliveryData();
    if (d.website) return { ok: false, msg: 'No se pudo enviar. Intenta de nuevo.' }; // bot honeypot
    if (!d.name) return { ok: false, msg: 'Falta tu nombre completo.', field: 'deliveryName' };
    if (!d.area) return { ok: false, msg: 'Falta tu barrio o municipio.', field: 'deliveryArea' };
    if (!d.address) return { ok: false, msg: 'Falta la dirección de entrega.', field: 'deliveryAddress' };
    if (!d.phone) return { ok: false, msg: 'Falta tu número de celular.', field: 'deliveryPhone' };
    var phoneDigits = d.phone.replace(/\D/g, '');
    if (phoneDigits.length < 7) return { ok: false, msg: 'El número de celular no parece válido.', field: 'deliveryPhone' };
    return { ok: true, data: d };
  }

  function padColumn(value, width) {
    var s = String(value || '');
    return s + new Array(Math.max(1, width - s.length + 1)).join(' ');
  }

  function buildCheckoutLink() {
    var d = getDeliveryData();
    if (!cart.length) {
      return 'https://wa.me/' + WA + '?text=' + encodeURIComponent('Hola BuhoBooks, quisiera información sobre sus libros.');
    }

    var sub = cartSubtotal();
    var subtotalText = sub.hasPriced ? formatCOP(sub.total) + (sub.allPriced ? '' : ' (parcial)') : 'Por confirmar';

    var lines = ['*NUEVO PEDIDO*'];
    lines.push('*Cliente:* ' + padColumn(d.name, 46) + '*Celular:* ' + (d.phone || 'Por confirmar'));
    lines.push('*Barrio:* ' + padColumn(d.area, 46) + '*Dirección:* ' + (d.address || 'Por confirmar'));
    if (d.note) lines.push('*Nota:* ' + d.note);

    lines.push('');
    lines.push('*Mis Libros:*');
    cart.forEach(function (item, idx) {
      var pricePart = (item.precio && String(item.precio).toLowerCase().indexOf('cons') !== 0) ? ' (' + item.precio + ')' : '';
      lines.push((idx + 1) + '. ' + item.titulo + ' — ' + item.autor + pricePart);
    });

    lines.push('');
    lines.push('*Subtotal:* ' + subtotalText);
    lines.push('*Domicilio:* Por confirmar');
    lines.push('__________________________________________________________');
    lines.push('*Total a pagar* Por confirmar');
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  function renderCart() {
    var container = document.getElementById('cartItems');
    var countEl = document.getElementById('cartCount');
    var subtotalEl = document.getElementById('cartSubtotal');
    if (countEl) countEl.textContent = String(cartCount());
    if (subtotalEl) {
      var sub = cartSubtotal();
      if (!cart.length) {
        subtotalEl.textContent = '$0';
      } else if (sub.hasPriced) {
        subtotalEl.textContent = formatCOP(sub.total) + (sub.allPriced ? '' : ' + otros');
      } else {
        subtotalEl.textContent = 'Por confirmar';
      }
    }

    if (!container) return;

    if (!cart.length) {
      container.innerHTML =
        '<div class="cart-empty">' +
          '<div class="cart-empty-icon" aria-hidden="true">🛒🦉</div>' +
          '<p class="cart-empty-title">Ooo… tu carrito está vacío</p>' +
          '<p class="cart-empty-text">Está más solo que un marcapáginas en un libro de suspenso. ¡Dale, llénalo de buenas historias!</p>' +
        '</div>';
      return;
    }

    container.innerHTML = cart.map(function (item) {
      var book = findCatalogBook(item.titulo);
      var cover = (book && book.cover) || item.cover || 'assets/Perfil.svg';
      var fallback = heroCoverDataUri(item.titulo, 0);
      return (
        '<div class="cart-item">' +
          '<div class="cart-item-thumb">' +
            '<img class="cart-thumb-img" src="' + escapeHtml(cover) + '" data-fallback="' + escapeHtml(fallback) + '" alt="Portada de ' + escapeHtml(item.titulo) + '">' +
          '</div>' +
          '<div class="cart-item-info">' +
            '<p class="cart-item-title">' + escapeHtml(item.titulo) + '</p>' +
            '<p class="cart-item-author">' + escapeHtml(item.autor) + '</p>' +
          '</div>' +
          '<button type="button" class="cart-item-remove" data-remove-id="' + escapeHtml(item.id) + '" aria-label="Quitar ' + escapeHtml(item.titulo) + ' del carrito">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>' +
          '</button>' +
        '</div>'
      );
    }).join('');

    container.querySelectorAll('[data-remove-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-remove-id');
        removeFromCart(id);
      });
    });
  }

  function bumpBadge(el) {
    if (!el) return;
    el.classList.remove('bump');
    // force reflow so animation can retrigger
    void el.offsetWidth;
    el.classList.add('bump');
  }

  var lastCount = null;

  function updateBadges() {
    var n = cartCount();
    var badge = document.getElementById('cartBadge');
    var fabBadge = document.getElementById('cartFabBadge');
    var label = n === 1 ? '1 libro en el carrito' : (n + ' libros en el carrito');

    if (badge) {
      badge.textContent = String(n);
      badge.classList.toggle('show', n > 0);
      badge.setAttribute('aria-label', label);
      if (lastCount !== null && n > lastCount) bumpBadge(badge);
    }
    if (fabBadge) {
      fabBadge.textContent = String(n);
      fabBadge.classList.toggle('show', n > 0);
      fabBadge.setAttribute('aria-label', label);
      if (lastCount !== null && n > lastCount) bumpBadge(fabBadge);
    }
    lastCount = n;
  }

  function syncProductButtons() {
    var heroRoot = document.getElementById('heroBestsellers');
    var buttons = [];
    if (catalogRoot) buttons = buttons.concat(Array.prototype.slice.call(catalogRoot.querySelectorAll('[data-add-id]')));
    if (heroRoot) buttons = buttons.concat(Array.prototype.slice.call(heroRoot.querySelectorAll('[data-add-id]')));
    buttons.forEach(function (btn) {
      var id = btn.getAttribute('data-add-id');
      var inCart = cartHas(id);
      btn.classList.toggle('is-added', inCart);
      btn.setAttribute('aria-pressed', inCart ? 'true' : 'false');
      var label = btn.querySelector('.btn-cart-label');
      if (label) label.textContent = inCart ? 'Agregado' : 'Agregar';
    });
  }

  function syncCartUI() {
    renderCart();
    updateBadges();
    syncProductButtons();
  }

  function openCart() {
    var drawer = document.getElementById('cartDrawer');
    var overlay = document.getElementById('cartOverlay');
    var toggle = document.getElementById('cartToggle');
    if (drawer) { drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); }
    if (overlay) { overlay.classList.add('open'); overlay.setAttribute('aria-hidden', 'false'); }
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
    document.body.classList.add('cart-open');
  }

  function closeCart() {
    var drawer = document.getElementById('cartDrawer');
    var overlay = document.getElementById('cartOverlay');
    var toggle = document.getElementById('cartToggle');
    if (drawer) { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); }
    if (overlay) { overlay.classList.remove('open'); overlay.setAttribute('aria-hidden', 'true'); }
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('cart-open');
  }

  function openImageModal(src, title) {
    var modal = document.getElementById('imageModal');
    var img = document.getElementById('imageModalImg');
    var titleEl = document.getElementById('imageModalTitle');
    if (!modal || !img || !src) return;
    img.src = src;
    img.alt = title ? ('Portada de ' + title) : 'Portada del libro';
    if (titleEl) titleEl.textContent = title || 'Portada';
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('image-open');
  }

  function closeImageModal() {
    var modal = document.getElementById('imageModal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('image-open');
  }

  function openCheckoutModal() {
    var modal = document.getElementById('checkoutModal');
    if (!modal) return;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('checkout-open');
    showFormError('');
    var first = document.getElementById('deliveryName');
    if (first) setTimeout(function () { first.focus(); }, 120);
  }

  function closeCheckoutModal() {
    var modal = document.getElementById('checkoutModal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('checkout-open');
  }
  function setupCartUI() {
    var toggle = document.getElementById('cartToggle');
    var fab = document.getElementById('cartFab');
    var closeBtn = document.getElementById('cartClose');
    var overlay = document.getElementById('cartOverlay');
    var checkout = document.getElementById('cartCheckout');
    var clearBtn = document.getElementById('cartClear');

    if (toggle) toggle.addEventListener('click', function () {
      var drawer = document.getElementById('cartDrawer');
      if (drawer && drawer.classList.contains('open')) closeCart(); else openCart();
    });
    if (fab) fab.addEventListener('click', openCart);
    if (closeBtn) closeBtn.addEventListener('click', closeCart);
    if (overlay) overlay.addEventListener('click', closeCart);
    if (clearBtn) clearBtn.addEventListener('click', function () { clearCart(); showFormError(''); });
    if (checkout) checkout.addEventListener('click', function () {
      if (!cart.length) {
        var emptyMsg = document.getElementById('cartEmptyCheckoutMsg');
        if (emptyMsg) {
          emptyMsg.textContent = 'Tu carrito está vacío. Agrega al menos un libro para pedir.';
          emptyMsg.classList.add('show');
          setTimeout(function () { emptyMsg.classList.remove('show'); }, 3200);
        }
        return;
      }
      openCheckoutModal();
    });

    document.addEventListener('click', function (e) {
      var cover = e.target.closest('.cover-clickable');
      if (!cover) return;
      openImageModal(cover.getAttribute('data-view-src'), cover.getAttribute('data-view-title'));
    });

    // Si una portada real no existe en el proyecto, mostramos una portada BuhoBooks de respaldo.
    document.addEventListener('error', function (e) {
      var img = e.target;
      if (!img || img.tagName !== 'IMG') return;
      var fallback = img.getAttribute('data-fallback');
      if (!fallback && img.classList.contains('cover-real')) {
        var card = img.closest('.product-card');
        var title = card && card.querySelector('.product-title');
        fallback = heroCoverDataUri(title ? title.textContent.trim() : 'Libro', 0);
      }
      if (!fallback || img.getAttribute('src') === fallback) return;
      img.setAttribute('src', fallback);
      var btn = img.closest('.cover-clickable');
      if (btn) btn.setAttribute('data-view-src', fallback);
    }, true);

    var imageClose = document.getElementById('imageModalClose');
    if (imageClose) imageClose.addEventListener('click', closeImageModal);

    var imageModal = document.getElementById('imageModal');
    if (imageModal) imageModal.addEventListener('click', function (e) {
      if (e.target === imageModal || e.target.classList.contains('image-modal-stage')) closeImageModal();
    });

    var modalClose = document.getElementById('checkoutClose');
    if (modalClose) modalClose.addEventListener('click', closeCheckoutModal);

    var modalEl = document.getElementById('checkoutModal');
    if (modalEl) modalEl.addEventListener('click', function (e) {
      if (e.target === modalEl) closeCheckoutModal();
    });

    var confirm = document.getElementById('checkoutConfirm');
    if (confirm) confirm.addEventListener('click', function () {
      var result = validateDelivery();
      if (!result.ok) {
        showFormError(result.msg);
        if (result.field) {
          var f = document.getElementById(result.field);
          if (f) { f.focus(); f.classList.add('input-error'); }
        }
        return;
      }
      showFormError('');
      window.open(buildCheckoutLink(), '_blank', 'noopener');
      closeCheckoutModal();
    });

    // clear error on input
    ['deliveryName','deliveryArea','deliveryAddress','deliveryPhone','deliveryNote'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', function () { el.classList.remove('input-error'); showFormError(''); });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var imageModalEl = document.getElementById('imageModal');
        if (imageModalEl && imageModalEl.classList.contains('open')) {
          closeImageModal();
          return;
        }
        var modal = document.getElementById('checkoutModal');
        if (modal && modal.classList.contains('open')) {
          closeCheckoutModal();
          return;
        }
        closeCart();
      }
    });
  }

  /* ---------- Nav / Búsqueda (solo buscador, no afecta la página) ---------- */
  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  var bookControllers = {};

  function renderNav() {
    var nav = document.getElementById('mainNav');
    if (!nav) return;
    nav.innerHTML = data.secciones.map(function (sec) {
      return '<a href="#section-' + escapeHtml(sec.id) + '" class="nav-link" data-category-id="' + escapeHtml(sec.id) + '">' + escapeHtml(sec.nombre) + '</a>';
    }).join('');
  }

  function syncCategoryNavigation(categoryId, allSelected) {
    var allButton = document.getElementById('showAllCategories');
    var nav = document.getElementById('mainNav');
    if (allButton) {
      allButton.classList.toggle('is-active', allSelected);
      allButton.setAttribute('aria-pressed', allSelected ? 'true' : 'false');
    }
    if (!nav) return;
    Array.prototype.forEach.call(nav.querySelectorAll('.nav-link'), function (link) {
      var selected = link.getAttribute('data-category-id') === categoryId;
      link.classList.toggle('is-active', selected);
      if (selected) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  function setBestSellersHidden(hidden) {
    var bestSellers = document.getElementById('heroBestsellers');
    if (bestSellers) bestSellers.classList.toggle('is-search-hidden', hidden);
  }

  function resetSearchFilter() {
    activeAuthor = null;
    activeCategoryId = null;
    syncCategoryNavigation(null, true);
    setBestSellersHidden(false);
    renderCatalog();
    setupBooks();
  }

  function updateSearchStatus(message, isError) {
    var status = document.getElementById('searchStatus');
    if (!status) return;
    status.className = 'search-status' + (isError ? ' no-results' : '');
    status.textContent = message || 'Escribe para buscar un libro';
  }

  function buildProductCard(libro, seccionNombre, secId) {
    var precio = libro.precio || 'Consúltalo';
    var isConsultar = precio.toLowerCase().indexOf('cons') === 0;
    var precioLabel = 'Precio';
    var priceHtml =
      '<div class="product-price-wrap">' +
        (isConsultar ? '' :
        '<span class="price-label">' + precioLabel + '</span>' +
        '<p class="product-price">' + escapeHtml(precio) + '</p>') +
        '<span class="discount-badge">5% DTO.</span>' +
      '</div>';
    var id = slug(secId + '-' + libro.titulo + '-' + libro.autor);
    var cover = libro.cover || 'assets/Perfil.svg';
    var inCart = cartHas(id);
    var hasRealCover = !!libro.cover;

    var coverHtml = hasRealCover
      ? '<button type="button" class="product-cover cover-clickable" data-view-src="' + escapeHtml(cover) + '" data-view-title="' + escapeHtml(libro.titulo) + '" aria-label="Ver portada de ' + escapeHtml(libro.titulo) + '">' +
          '<img class="cover-owl cover-real" data-src="' + escapeHtml(cover) + '" alt="Portada de ' + escapeHtml(libro.titulo) + '" loading="lazy" decoding="async" width="96" height="144">' +
          '<span class="cover-zoom" aria-hidden="true">🔍</span>' +
        '</button>'
      : '<div class="product-cover" aria-hidden="true">' +
          '<img class="cover-owl" src="' + escapeHtml(cover) + '" alt="" loading="lazy" decoding="async" width="30" height="30">' +
          '<span class="cover-label">Portada<br>disponible<br>pronto</span>' +
        '</div>';

    return (
      '<article class="product-card" data-book-id="' + escapeHtml(id) + '">' +
        coverHtml +
        '<div class="product-info">' +
          '<h3 class="product-title" title="' + escapeHtml(libro.titulo) + '">' + escapeHtml(libro.titulo) + '</h3>' +
          '<p class="product-author">' + escapeHtml(libro.autor) + '</p>' +
          '<div class="product-bottom">' +
            priceHtml +
            '<button type="button" class="btn-cart' + (inCart ? ' is-added' : '') + '" data-add-id="' + escapeHtml(id) + '" data-title="' + escapeHtml(libro.titulo) + '" data-author="' + escapeHtml(libro.autor) + '" data-price="' + escapeHtml(precio) + '" data-cover="' + escapeHtml(cover) + '" aria-pressed="' + (inCart ? 'true' : 'false') + '" aria-label="' + (inCart ? 'Agregado al carrito: ' : 'Agregar al carrito: ') + escapeHtml(libro.titulo) + '">' +
              '<svg class="btn-cart-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6h15l-1.5 9h-13z"/><path d="M6 6 5 3H2"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/></svg>' +
              '<svg class="btn-cart-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>' +
              '<span class="btn-cart-label">' + (inCart ? 'Agregado' : 'Agregar') + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function buildBook(sec) {
    var batchSize = getBatchSize();
    var visibleBooks = sec.libros.slice(0, batchSize);
    var cards = visibleBooks.map(function (libro) {
      return buildProductCard(libro, sec.nombre, sec.id);
    }).join('');

    return (
      '<div class="book-shell catalog-list" data-section="' + escapeHtml(sec.id) + '" data-visible-count="' + visibleBooks.length + '">' +
        '<div class="products-grid">' + cards + '</div>' +
        (sec.libros.length > visibleBooks.length
          ? '<nav class="pagination-controls" aria-label="Páginas de ' + escapeHtml(sec.nombre) + '">' +
              '<button type="button" class="page-arrow prev" data-page-prev aria-label="Página anterior" disabled>' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>' +
                '<span>Anterior</span>' +
              '</button>' +
              '<span class="pagination-status" aria-live="polite">Página 1 de ' + Math.ceil(sec.libros.length / batchSize) + '</span>' +
              '<button type="button" class="page-arrow next" data-page-next aria-label="Página siguiente">' +
                '<span>Siguiente</span>' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>' +
              '</button>' +
            '</nav>'
          : '') +
      '</div>'
    );
  }

  function renderCatalog(sectionsOverride) {
    var sections = sectionsOverride || data.secciones;
    renderedSections = sections;
    catalogRoot.innerHTML = sections.map(function (sec) {
      return (
        '<section class="catalog-section card" id="section-' + escapeHtml(sec.id) + '">' +
          '<div class="section-head">' +
            '<div>' +
              '<p class="section-kicker"><span class="k-icon" aria-hidden="true">' + sec.icono + '</span> Sección</p>' +
              '<h2 class="section-title">' + escapeHtml(sec.nombre) + '</h2>' +
              '<p class="section-desc">' + escapeHtml(sec.descripcion) + '</p>' +
            '</div>' +
            '<div class="section-meta"><strong>' + sec.libros.length + '</strong> ' + (sec.libros.length === 1 ? 'libro' : 'libros') + '</div>' +
          '</div>' +
          buildBook(sec) +
        '</section>'
      );
    }).join('');
  }

  function applyCategoryFilter(categoryId) {
    activeCategoryId = categoryId === 'all' ? null : categoryId;
    activeAuthor = null;
    syncCategoryNavigation(activeCategoryId, !activeCategoryId);
    if (!activeCategoryId) {
      renderCatalog();
    } else {
      var section = data.secciones.find(function (sec) { return sec.id === activeCategoryId; });
      renderCatalog(section ? [section] : []);
    }
    setupBooks();
    updateSearchStatus(activeCategoryId
      ? 'Mostrando solo la categoría ' + (data.secciones.find(function (sec) { return sec.id === activeCategoryId; }) || {}).nombre
      : 'Escribe para buscar un libro');
  }

  function filterCatalogByAuthor(author, selectedBook) {
    var seen = {};
    var matchingSections = [];
    var count = 0;
    var selectedEntry = null;
    var selectedKey = selectedBook
      ? normalizeText(selectedBook.titulo) + '|' + normalizeText(selectedBook.autor || author)
      : '';
    data.secciones.forEach(function (sec) {
      var books = [];
      sec.libros.forEach(function (libro) {
        if (normalizeText(libro.autor) === normalizeText(author)) {
          var key = normalizeText(libro.titulo) + '|' + normalizeText(libro.autor);
          if (selectedBook && key === selectedKey && selectedBook.sectionId && sec.id !== selectedBook.sectionId) return;
          if (!seen[key]) {
            seen[key] = true;
            books.push(libro);
            count++;
            if (key === selectedKey) {
              selectedEntry = { sectionId: sec.id, bookIndex: books.length - 1 };
            }
          }
        }
      });
      if (books.length) {
        matchingSections.push({
          id: sec.id,
          nombre: sec.nombre,
          icono: sec.icono,
          descripcion: sec.descripcion,
          libros: books
        });
      }
    });

    activeAuthor = author;
    activeCategoryId = null;
    syncCategoryNavigation(null, false);
    setBestSellersHidden(true);
    renderCatalog(matchingSections);
    setupBooks();
    updateSearchStatus(count
      ? 'Mostrando ' + count + (count === 1 ? ' libro de ' : ' libros de ') + author
      : 'No encontramos libros de ' + author, !count);
    return selectedEntry;
  }

  function bindAddToCart() {
    function handleAddClick(e) {
      var btn = e.target.closest('[data-add-id]');
      if (!btn) return;
      var id = btn.getAttribute('data-add-id');
      if (cartHas(id)) {
        // already in cart: open cart so user sees it
        openCart();
        return;
      }
      addToCart({
        id: id,
        titulo: btn.getAttribute('data-title') || '',
        autor: btn.getAttribute('data-author') || '',
        precio: btn.getAttribute('data-price') || 'Consúltalo',
        cover: btn.getAttribute('data-cover') || 'assets/Perfil.svg'
      });
    }

    catalogRoot.addEventListener('click', handleAddClick);
    var heroRoot = document.getElementById('heroBestsellers');
    if (heroRoot) heroRoot.addEventListener('click', handleAddClick);
  }

  function setupBooks() {
    bookControllers = {};
    var shells = catalogRoot.querySelectorAll('.book-shell');
    var imageObserver = typeof window.IntersectionObserver === 'function'
      ? new IntersectionObserver(function (entries, observer) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            var controller = bookControllers[entry.target.getAttribute('data-section')];
            if (!controller) return;
            controller.preload();
            observer.unobserve(entry.target);
          });
        }, { rootMargin: '1600px 0px' })
      : null;

    shells.forEach(function (shell) {
      var sectionId = shell.getAttribute('data-section');
      var section = renderedSections.find(function (item) { return item.id === sectionId; });
      var grid = shell.querySelector('.products-grid');
      var prevButton = shell.querySelector('[data-page-prev]');
      var nextButton = shell.querySelector('[data-page-next]');
      var pageStatus = shell.querySelector('.pagination-status');
      var batchSize = getBatchSize();
      var currentPage = 0;
      if (!section || !grid) return;

      function hydrateImages() {
        shell.querySelectorAll('img.cover-real[data-src]').forEach(function (img) {
          img.loading = 'eager';
          img.src = img.getAttribute('data-src');
          img.removeAttribute('data-src');
        });
      }

      function renderPage(page) {
        var totalPages = Math.ceil(section.libros.length / batchSize);
        currentPage = Math.max(0, Math.min(totalPages - 1, page));
        var start = currentPage * batchSize;
        var cards = section.libros.slice(start, start + batchSize).map(function (libro) {
          return buildProductCard(libro, section.nombre, section.id);
        }).join('');
        grid.innerHTML = cards;
        shell.setAttribute('data-visible-count', String(Math.min(start + batchSize, section.libros.length)));
        if (prevButton) prevButton.disabled = currentPage === 0;
        if (nextButton) nextButton.disabled = currentPage >= totalPages - 1;
        if (pageStatus) pageStatus.textContent = 'Página ' + (currentPage + 1) + ' de ' + totalPages;
        hydrateImages();
      }

      if (prevButton) prevButton.addEventListener('click', function () { renderPage(currentPage - 1); });
      if (nextButton) nextButton.addEventListener('click', function () { renderPage(currentPage + 1); });

      bookControllers[sectionId] = {
        reveal: function (bookIndex) {
          renderPage(Math.floor(bookIndex / batchSize));
          var book = section.libros[bookIndex];
          var bookId = slug(section.id + '-' + book.titulo + '-' + book.autor);
          return Array.prototype.slice.call(grid.querySelectorAll('[data-book-id]')).find(function (card) {
            return card.getAttribute('data-book-id') === bookId;
          }) || null;
        },
        preload: hydrateImages
      };

      if (imageObserver) imageObserver.observe(shell);
      else hydrateImages();

      window.addEventListener('resize', function () {
        var nextPageSize = getBatchSize();
        if (nextPageSize === batchSize) return;
        var firstVisibleIndex = currentPage * batchSize;
        batchSize = nextPageSize;
        renderPage(Math.floor(firstVisibleIndex / batchSize));
      });
    });
  }

  function getSuggestions(query) {
    var q = normalizeText(query);
    if (!q) return [];
    var terms = q.split(/\s+/).filter(Boolean);
    var out = [];

    var authorMap = {};
    data.secciones.forEach(function (sec) {
      sec.libros.forEach(function (libro) {
        var author = String(libro.autor || '').trim();
        if (!author) return;
        var normalizedAuthor = normalizeText(author);
        var authorMatch = terms.every(function (term) { return normalizedAuthor.indexOf(term) !== -1; });
        if (authorMatch && !authorMap[normalizedAuthor]) {
          authorMap[normalizedAuthor] = true;
          out.push({
            type: 'author',
            autor: author,
            titulo: author
          });
        }
      });
    });

    data.secciones.forEach(function (sec) {
      sec.libros.forEach(function (libro, index) {
        var hay = normalizeText((libro.titulo || '') + ' ' + (libro.autor || '') + ' ' + (sec.nombre || ''));
        var match = terms.every(function (t) { return hay.indexOf(t) !== -1; });
        if (match) {
          var normalizedTitle = normalizeText(libro.titulo || '');
          var titleMatch = terms.every(function (term) { return normalizedTitle.indexOf(term) !== -1; });
          var sectionEl = document.getElementById('section-' + sec.id);
          var header = document.querySelector('.topbar');
          var anchorY = header ? header.getBoundingClientRect().bottom + 48 : 48;
          var sectionDistance = sectionEl
            ? Math.abs(sectionEl.getBoundingClientRect().top - anchorY)
            : Number.MAX_VALUE;
          out.push({
            type: 'book',
            id: slug(sec.id + '-' + libro.titulo + '-' + libro.autor),
            titulo: libro.titulo,
            autor: libro.autor,
            sectionId: sec.id,
            bookIndex: index,
            relevance: titleMatch ? 0 : 1,
            sectionDistance: sectionDistance
          });
        }
      });
    });

    out.sort(function (a, b) {
      if (a.type !== b.type) return a.type === 'author' ? -1 : 1;
      if (a.type === 'book' && a.relevance !== b.relevance) return a.relevance - b.relevance;
      if (a.type === 'book' && a.sectionDistance !== b.sectionDistance) return a.sectionDistance - b.sectionDistance;
      return 0;
    });

    var seen = {};
    var unique = out.filter(function (item) {
      var key = item.type === 'author'
        ? 'author:' + normalizeText(item.autor)
        : 'book:' + normalizeText(item.titulo) + '|' + normalizeText(item.autor);
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    });

    return unique.slice(0, 8);
  }

  function renderSuggestions(query) {
    var box = document.getElementById('searchSuggestions');
    if (!box) return;
    var q = (query || '').trim();
    if (!q) {
      box.innerHTML = '';
      box.classList.remove('show');
      return;
    }

    var items = getSuggestions(q);
    if (!items.length) {
      box.innerHTML = '<div class="suggestion-empty">Sin resultados para "' + escapeHtml(q) + '"</div>';
      box.classList.add('show');
      return;
    }

    box.innerHTML = items.map(function (item, idx) {
      if (item.type === 'author') {
        return (
          '<button type="button" class="suggestion-item suggestion-item--simple suggestion-author" role="option" data-suggest-author="' + escapeHtml(item.autor) + '" data-index="' + idx + '">' +
            '<span class="suggestion-title">' + escapeHtml(item.autor) + '</span>' +
          '</button>'
        );
      }
      return (
        '<button type="button" class="suggestion-item suggestion-item--simple" role="option" data-suggest-id="' + escapeHtml(item.id) + '" data-suggest-title="' + escapeHtml(item.titulo) + '" data-suggest-book-author="' + escapeHtml(item.autor) + '" data-suggest-section="' + escapeHtml(item.sectionId) + '" data-book-index="' + item.bookIndex + '" data-index="' + idx + '">' +
          '<span class="suggestion-title">' + escapeHtml(item.titulo) + '</span>' +
        '</button>'
      );
    }).join('');
    box.classList.add('show');
  }

  function closeSuggestions() {
    var box = document.getElementById('searchSuggestions');
    if (box) { box.classList.remove('show'); }
  }

  function goToBookSuggestion(item) {
    if (!item || !item.autor) return;
    var selectedEntry = filterCatalogByAuthor(item.autor, item);
    if (!selectedEntry) return;

    var sectionEl = document.getElementById('section-' + selectedEntry.sectionId);
    var ctrl = bookControllers[selectedEntry.sectionId];
    var found = ctrl && typeof ctrl.reveal === 'function'
      ? ctrl.reveal(selectedEntry.bookIndex)
      : null;
    if (sectionEl) sectionEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (found) {
      setTimeout(function () {
        found.scrollIntoView({ behavior: 'smooth', block: 'center' });
        found.classList.add('is-highlighted');
        setTimeout(function () { found.classList.remove('is-highlighted'); }, 1600);
      }, 180);
    }
  }

  function setupSearch() {
    var input = document.getElementById('catalogSearch');
    var clearBtn = document.getElementById('searchClear');
    var box = document.getElementById('searchSuggestions');
    if (!input) return;

    var timer = null;

    input.addEventListener('input', function () {
      clearTimeout(timer);
      var val = input.value || '';
      if (activeAuthor || activeCategoryId) resetSearchFilter();
      timer = setTimeout(function () {
        renderSuggestions(val);
        if (clearBtn) clearBtn.classList.toggle('show', val.trim().length > 0);
        if (!val.trim()) updateSearchStatus('Escribe para buscar un libro');
        else {
          var count = getSuggestions(val).length;
          updateSearchStatus(count ? (count + (count === 1 ? ' resultado' : ' resultados')) : 'Sin resultados');
        }
      }, 80);
    });

    input.addEventListener('focus', function () {
      if ((input.value || '').trim()) renderSuggestions(input.value);
    });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeSuggestions();
        return;
      }
      if (e.key === 'Enter') {
        var active = box ? box.querySelector('.suggestion-item.active') : null;
        if (active) {
          e.preventDefault();
          active.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        } else {
          // si hay una sola coincidencia, ir a ella
          var items = getSuggestions(input.value || '');
          if (items.length === 1) {
            e.preventDefault();
            closeSuggestions();
            if (items[0].type === 'author') {
              input.value = items[0].autor;
              filterCatalogByAuthor(items[0].autor);
              catalogRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else {
              input.value = items[0].titulo;
              goToBookSuggestion(items[0]);
            }
          } else {
            closeSuggestions();
          }
        }
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!box || !box.classList.contains('show')) return;
        var itemsEls = Array.prototype.slice.call(box.querySelectorAll('.suggestion-item'));
        if (!itemsEls.length) return;
        e.preventDefault();
        var current = itemsEls.findIndex(function (el) { return el.classList.contains('active'); });
        itemsEls.forEach(function (el) { el.classList.remove('active'); });
        var next = current;
        if (e.key === 'ArrowDown') next = current < itemsEls.length - 1 ? current + 1 : 0;
        else next = current > 0 ? current - 1 : itemsEls.length - 1;
        itemsEls[next].classList.add('active');
        itemsEls[next].scrollIntoView({ block: 'nearest' });
      }
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        input.value = '';
        resetSearchFilter();
        closeSuggestions();
        clearBtn.classList.remove('show');
        updateSearchStatus('Escribe para buscar un libro');
        input.focus();
      });
    }

    if (box) {
      box.addEventListener('mousedown', function (e) {
        var itemEl = e.target.closest('.suggestion-item');
        if (!itemEl) return;
        e.preventDefault();
        var author = itemEl.getAttribute('data-suggest-author') || '';
        if (author) {
          input.value = author;
          if (clearBtn) clearBtn.classList.toggle('show', true);
          closeSuggestions();
          filterCatalogByAuthor(author);
          catalogRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        var title = itemEl.getAttribute('data-suggest-title') || '';
        var bookAuthor = itemEl.getAttribute('data-suggest-book-author') || '';
        var sectionId = itemEl.getAttribute('data-suggest-section') || '';
        var bookIndex = parseInt(itemEl.getAttribute('data-book-index'), 10);
        input.value = title;
        if (clearBtn) clearBtn.classList.toggle('show', title.trim().length > 0);
        closeSuggestions();
        updateSearchStatus('Mostrando: ' + title);
        goToBookSuggestion({
          titulo: title,
          autor: bookAuthor,
          sectionId: sectionId,
          bookIndex: isNaN(bookIndex) ? 0 : bookIndex
        });
      });
    }

    document.addEventListener('click', function (e) {
      var wrap = e.target.closest('.search-wrap');
      if (!wrap) closeSuggestions();
    });
  }

  function setupMenu() {
    // Menú hamburguesa desactivado; las categorías se eligen desde el desplegable.
  }

  function setupBarriosList() {
    var input = document.getElementById('deliveryArea');
    var list = document.getElementById('barriosList');
    var barrios = window.BARRIOS_BUHOBOOKS || [];
    if (!input || !list || !barrios.length) return;

    var active = -1;
    var shown = [];

    function normalizeBarrio(text) {
      return String(text || '')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().trim();
    }

    function highlight(name, query) {
      var safe = escapeHtml(name);
      if (!query) return safe;
      var idx = normalizeBarrio(name).indexOf(normalizeBarrio(query));
      if (idx < 0) return safe;
      // El índice normalizado puede diferir por acentos; resaltamos sobre el texto original.
      var q = query.trim();
      var originalIdx = name.toLowerCase().indexOf(q.toLowerCase());
      if (originalIdx < 0) return safe;
      return escapeHtml(name.slice(0, originalIdx)) +
        '<mark>' + escapeHtml(name.slice(originalIdx, originalIdx + q.length)) + '</mark>' +
        escapeHtml(name.slice(originalIdx + q.length));
    }

    function closeList() {
      list.classList.remove('show');
      input.setAttribute('aria-expanded', 'false');
      active = -1;
    }

    function choose(barrio) {
      input.value = barrio;
      closeList();
      input.focus();
    }

    function render() {
      var query = input.value.trim();
      var normalized = normalizeBarrio(query);
      shown = barrios.filter(function (b) {
        return !normalized || normalizeBarrio(b).indexOf(normalized) >= 0;
      }).slice(0, 60);

      if (!shown.length) {
        list.innerHTML = '<p class="barrios-empty">No encontramos ese barrio. Puedes escribirlo igual.</p>';
      } else {
        list.innerHTML = shown.map(function (b, i) {
          return '<button type="button" class="barrio-option' + (i === active ? ' active' : '') + '" role="option" data-index="' + i + '"><span class="barrio-name">' + highlight(b, query) + '</span></button>';
        }).join('');
      }
      list.classList.add('show');
      input.setAttribute('aria-expanded', 'true');
    }

    input.addEventListener('input', function () { active = -1; render(); });
    input.addEventListener('focus', function () { active = -1; render(); });
    input.addEventListener('keydown', function (e) {
      if (!list.classList.contains('show') || !shown.length) {
        if (e.key === 'Escape') closeList();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        active = (active + 1) % shown.length;
        render();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        active = (active <= 0 ? shown.length - 1 : active - 1);
        render();
      } else if (e.key === 'Enter' && active >= 0) {
        e.preventDefault();
        choose(shown[active]);
      } else if (e.key === 'Escape') {
        closeList();
      }
    });
    list.addEventListener('mousedown', function (e) {
      var option = e.target.closest('.barrio-option');
      if (!option) return;
      e.preventDefault();
      choose(shown[Number(option.getAttribute('data-index'))]);
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.field-autocomplete')) closeList();
    });
  }

  function setupActiveSectionNav() {
    var nav = document.getElementById('mainNav');
    if (!nav) return;

    var allButton = document.getElementById('showAllCategories');
    var dropdown = document.getElementById('categoryDropdown');
    var links = Array.prototype.slice.call(nav.querySelectorAll('.nav-link'));
    var sections = data.secciones.map(function (section) {
      return {
        id: section.id,
        link: links.find(function (link) {
          return link.getAttribute('href') === '#section-' + section.id;
        })
      };
    }).filter(function (section) {
      return section.link;
    });

    var activeId = null;
    var scheduled = false;

    function setActive(section) {
      if (!section || section.id === activeId) return;
      activeId = section.id;

      sections.forEach(function (item) {
        var active = item.id === activeId;
        item.link.classList.toggle('is-active', active);
        if (active) item.link.setAttribute('aria-current', 'location');
        else item.link.removeAttribute('aria-current');
      });
    }

    function updateActiveSection() {
      scheduled = false;
      if (activeCategoryId || activeAuthor) return;
      var header = document.querySelector('.topbar');
      var activationLine = (header ? header.getBoundingClientRect().bottom : 0) + 96;
      var visibleSections = sections.filter(function (section) {
        return document.getElementById('section-' + section.id);
      });
      if (!visibleSections.length) return;
      var current = visibleSections[0];

      visibleSections.forEach(function (section) {
        var element = document.getElementById('section-' + section.id);
        if (element && element.getBoundingClientRect().top <= activationLine) current = section;
      });

      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = visibleSections[visibleSections.length - 1];
      }

      setActive(current);
    }

    function scheduleUpdate() {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(updateActiveSection);
    }

    if (allButton) {
      allButton.addEventListener('click', function () {
        applyCategoryFilter('all');
        if (dropdown) dropdown.open = false;
        catalogRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    nav.addEventListener('click', function (event) {
      var link = event.target.closest('.nav-link');
      if (!link) return;
      event.preventDefault();
      var categoryId = link.getAttribute('data-category-id');
      if (categoryId) {
        applyCategoryFilter(categoryId);
        if (dropdown) dropdown.open = false;
        var target = categoryId !== 'all' && window.matchMedia('(max-width: 680px)').matches
          ? document.querySelector('#section-' + categoryId + ' .products-grid')
          : catalogRoot;
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      var selected = sections.find(function (section) { return section.link === link; });
      setActive(selected);
    });

    document.addEventListener('click', function (event) {
      if (dropdown && !dropdown.contains(event.target)) dropdown.open = false;
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && dropdown) dropdown.open = false;
    });

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    updateActiveSection();
  }

  // Init
  loadCart();
  renderNav();
  renderBestSellers();
  renderCatalog();
  bindAddToCart();
  setupBooks();
  setupCartUI();
  setupMenu();
  setupBarriosList();
  setupActiveSectionNav();
  setupSearch();
  syncCartUI();
  updateSearchStatus("Escribe para buscar un libro");
})();


























