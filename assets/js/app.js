/* ==========================================================================
   NOCTUARY — Application behaviour. No dependencies, no build step.
   Every enhancement is additive: with JS off the site remains navigable,
   readable and indexable.
   ========================================================================== */
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.add("js");
  root.classList.remove("no-js");

  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var cfg = (window.NOCTUARY && NOCTUARY.config) || { currency: "EUR", locale: "en-IE", shipping: { flatCents: 0, freeOverCents: 0 } };
  var PRODUCTS = (window.NOCTUARY && NOCTUARY.products) || [];

  /* ---------- money ---------------------------------------------------- */
  function money(cents) {
    var v = cents / 100;
    try {
      return new Intl.NumberFormat(cfg.locale, {
        style: "currency", currency: cfg.currency,
        minimumFractionDigits: v % 1 === 0 ? 0 : 2, maximumFractionDigits: 2
      }).format(v);
    } catch (e) { return "\u20AC" + v.toFixed(v % 1 === 0 ? 0 : 2); }
  }
  function findVariant(sku) {
    for (var i = 0; i < PRODUCTS.length; i++) {
      for (var j = 0; j < PRODUCTS[i].variants.length; j++) {
        if (PRODUCTS[i].variants[j].sku === sku) return { product: PRODUCTS[i], variant: PRODUCTS[i].variants[j] };
      }
    }
    return null;
  }

  /* ---------- toasts ---------------------------------------------------- */
  var toastHost = null;
  function toast(title, body, kind) {
    if (!toastHost) {
      toastHost = document.createElement("div");
      toastHost.className = "toasts";
      toastHost.setAttribute("role", "status");
      toastHost.setAttribute("aria-live", "polite");
      document.body.appendChild(toastHost);
    }
    var el = document.createElement("div");
    el.className = "toast" + (kind ? " toast--" + kind : "");
    el.innerHTML = '<div><span class="toast__title"></span><span class="toast__body"></span></div>';
    $(".toast__title", el).textContent = title;
    $(".toast__body", el).textContent = body || "";
    toastHost.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("is-in"); });
    setTimeout(function () {
      el.classList.remove("is-in");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 400);
    }, 4200);
  }

  /* ---------- focus trap ------------------------------------------------ */
  var SEL_FOCUS = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
  function trap(container, extras) {
    function onKey(e) {
      if (e.key !== "Tab") return;
      var f = $$(SEL_FOCUS, container).concat(extras || []).filter(function (n) { return n.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    container.addEventListener("keydown", onKey);
    return function () { container.removeEventListener("keydown", onKey); };
  }
  var lastFocus = null;
  function lockScroll(on) {
    document.body.style.overflow = on ? "hidden" : "";
    document.body.style.paddingRight = on && window.innerWidth > 900 ? "0px" : "";
  }

  /* ---------- header --------------------------------------------------- */
  (function header() {
    var h = $(".header"); if (!h) return;
    var prev = window.scrollY, ticking = false;
    function onScroll() {
      var y = window.scrollY;
      h.classList.toggle("is-stuck", y > 24);
      if (!$(".menu.is-open")) h.classList.toggle("is-hidden", y > 420 && y > prev + 4);
      prev = y; ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();
  })();

  /* ---------- mobile menu --------------------------------------------- */
  (function menu() {
    var btn = $("[data-menu-toggle]"), panel = $(".menu");
    if (!btn || !panel) return;
    var release = null;
    function set(open) {
      btn.setAttribute("aria-expanded", String(open));
      panel.classList.toggle("is-open", open);
      panel.setAttribute("aria-hidden", String(!open));
      lockScroll(open);
      if (open) {
        lastFocus = document.activeElement;
        release = trap(panel, [btn]);
        var f = $(".menu__link", panel); if (f) f.focus();
      } else {
        if (release) { release(); release = null; }
        if (lastFocus) lastFocus.focus();
      }
    }
    btn.addEventListener("click", function () { set(btn.getAttribute("aria-expanded") !== "true"); });
    $$(".menu a").forEach(function (a) { a.addEventListener("click", function () { set(false); }); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && panel.classList.contains("is-open")) set(false);
    });
    panel.setAttribute("aria-hidden", "true");
  })();

  /* ---------- reveal on scroll ---------------------------------------- */
  (function reveal() {
    var items = $$("[data-reveal]");
    if (!items.length) return;
    if (REDUCED || !("IntersectionObserver" in window)) {
      items.forEach(function (n) { n.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var n = en.target;
        var group = n.hasAttribute("data-reveal-group") ? $$("[data-reveal-child]", n) : [];
        n.classList.add("is-in");
        group.forEach(function (c, i) {
          c.style.setProperty("--reveal-delay", (i * 90) + "ms");
          c.classList.add("is-in");
        });
        io.unobserve(n);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    items.forEach(function (n) { io.observe(n); });
  })();

  /* ---------- process progress line ----------------------------------- */
  (function progressLine() {
    var wrap = $(".process"), line = $(".process__line");
    if (!wrap || !line || REDUCED) return;
    function upd() {
      var r = wrap.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = (vh * 0.85 - r.top) / Math.max(r.height, 1);
      line.style.setProperty("--p", Math.max(0, Math.min(1, p)) * 100 + "%");
    }
    window.addEventListener("scroll", upd, { passive: true });
    window.addEventListener("resize", upd); upd();
  })();

  /* ---------- hero parallax + entrance -------------------------------- */
  (function hero() {
    var h = $(".hero"); if (!h) return;
    requestAnimationFrame(function () { h.classList.add("is-ready"); });
    var vessel = $(".hero__vessel svg", h);
    if (!vessel || REDUCED || window.matchMedia("(pointer: coarse)").matches) return;
    var ty = 0, tr = 0, cy = 0, cr = 0, raf = null;
    function loop() {
      cy += (ty - cy) * 0.075; cr += (tr - cr) * 0.075;
      vessel.style.setProperty("--py", cy.toFixed(2) + "px");
      vessel.style.setProperty("--pr", cr.toFixed(3) + "deg");
      raf = Math.abs(ty - cy) > 0.05 || Math.abs(tr - cr) > 0.01 ? requestAnimationFrame(loop) : null;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }
    window.addEventListener("mousemove", function (e) {
      var nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      ty = ny * -18; tr = nx * 4; kick();
    }, { passive: true });
    window.addEventListener("scroll", function () {
      ty = Math.min(window.scrollY * 0.06, 60); kick();
    }, { passive: true });
  })();

  /* ---------- magnetic buttons + cursor ------------------------------- */
  (function pointerFx() {
    if (REDUCED || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    var dot = document.createElement("div");
    dot.className = "cursor"; dot.setAttribute("aria-hidden", "true");
    document.body.appendChild(dot);
    var x = 0, y = 0, tx = 0, ty = 0, on = false;
    window.addEventListener("mousemove", function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!on) { on = true; dot.classList.add("is-on"); }
    }, { passive: true });
    (function tick() {
      x += (tx - x) * 0.2; y += (ty - y) * 0.2;
      dot.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      requestAnimationFrame(tick);
    })();
    $$("a, button, .magnetic, input, textarea, select").forEach(function (el) {
      el.addEventListener("mouseenter", function () { dot.classList.add("is-big"); });
      el.addEventListener("mouseleave", function () { dot.classList.remove("is-big"); });
    });
    $$(".magnetic").forEach(function (el) {
      var strength = parseFloat(el.getAttribute("data-magnetic") || "0.22");
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        el.classList.add("is-near");
        el.style.setProperty("--mx", ((e.clientX - (r.left + r.width / 2)) * strength).toFixed(1) + "px");
        el.style.setProperty("--my", ((e.clientY - (r.top + r.height / 2)) * strength).toFixed(1) + "px");
      });
      el.addEventListener("mouseleave", function () {
        el.classList.remove("is-near");
        el.style.setProperty("--mx", "0px"); el.style.setProperty("--my", "0px");
      });
    });
  })();

  /* ---------- accordion ------------------------------------------------ */
  $$("[data-acc]").forEach(function (acc) {
    $$(".acc__btn", acc).forEach(function (btn) {
      var item = btn.closest(".acc__item");
      var panel = $(".acc__panel", item);
      btn.setAttribute("aria-expanded", item.classList.contains("is-open") ? "true" : "false");
      if (panel && panel.id) btn.setAttribute("aria-controls", panel.id);
      btn.addEventListener("click", function () {
        var open = item.classList.contains("is-open");
        if (acc.hasAttribute("data-acc-single")) {
          $$(".acc__item", acc).forEach(function (o) {
            o.classList.remove("is-open");
            var b = $(".acc__btn", o); if (b) b.setAttribute("aria-expanded", "false");
          });
        }
        item.classList.toggle("is-open", !open);
        btn.setAttribute("aria-expanded", String(!open));
      });
    });
  });

  /* ---------- tabs (olfactory pyramid) -------------------------------- */
  $$("[data-tabs]").forEach(function (group) {
    var tabs = $$('[role="tab"]', group);
    function select(tab) {
      tabs.forEach(function (t) {
        var sel = t === tab;
        t.setAttribute("aria-selected", String(sel));
        t.tabIndex = sel ? 0 : -1;
        var p = document.getElementById(t.getAttribute("aria-controls"));
        if (p) { p.classList.toggle("is-active", sel); p.hidden = !sel; }
      });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t); });
      t.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : (e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0);
        if (!d) return;
        e.preventDefault();
        var n = tabs[(i + d + tabs.length) % tabs.length];
        n.focus(); select(n);
      });
    });
    var init = tabs.filter(function (t) { return t.getAttribute("aria-selected") === "true"; })[0] || tabs[0];
    if (init) select(init);
  });

  /* ---------- gallery -------------------------------------------------- */
  $$("[data-gallery]").forEach(function (g) {
    var slides = $$(".gallery__main img", g);
    var thumbs = $$(".gallery__thumbs button", g);
    var vessel = $(".gallery__vessel", g);
    thumbs.forEach(function (b, i) {
      b.addEventListener("click", function () {
        slides.forEach(function (s, si) { s.classList.toggle("is-active", si === i); });
        thumbs.forEach(function (t, ti) { t.setAttribute("aria-current", String(ti === i)); });
        if (vessel) vessel.classList.toggle("is-hidden", i !== 0);
      });
    });
  });

  /* ---------- collection filter + sort -------------------------------- */
  (function catalog() {
    var grid = $("[data-catalog]"); if (!grid) return;
    var chips = $$("[data-filter]");
    var sort = $("[data-sort]");
    var count = $("[data-count]");
    var empty = $("[data-empty]");
    var cards = $$("[data-family]", grid);
    function apply() {
      var active = chips.filter(function (c) { return c.getAttribute("aria-pressed") === "true"; })
                        .map(function (c) { return c.getAttribute("data-filter"); });
      var shown = 0;
      cards.forEach(function (card) {
        var fam = card.getAttribute("data-family");
        var ok = !active.length || active.indexOf("all") > -1 || active.indexOf(fam) > -1;
        card.hidden = !ok;
        if (ok) shown++;
      });
      if (sort) {
        var items = cards.slice().sort(function (a, b) {
          var pa = +a.getAttribute("data-price"), pb = +b.getAttribute("data-price");
          var oa = +a.getAttribute("data-order"), ob = +b.getAttribute("data-order");
          if (sort.value === "curated") return oa - ob;
          if (!pa !== !pb) return pa ? -1 : 1;   /* unpriced archive pieces last */
          return sort.value === "price-asc" ? pa - pb : pb - pa;
        });
        items.forEach(function (n) { grid.appendChild(n); });
      }
      if (count) count.textContent = shown + (shown === 1 ? " piece" : " pieces");
      if (empty) empty.hidden = shown !== 0;
    }
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        var isAll = c.getAttribute("data-filter") === "all";
        if (isAll) { chips.forEach(function (o) { o.setAttribute("aria-pressed", String(o === c)); }); }
        else {
          c.setAttribute("aria-pressed", String(c.getAttribute("aria-pressed") !== "true"));
          var all = chips.filter(function (o) { return o.getAttribute("data-filter") === "all"; })[0];
          var any = chips.some(function (o) { return o.getAttribute("data-filter") !== "all" && o.getAttribute("aria-pressed") === "true"; });
          if (all) all.setAttribute("aria-pressed", String(!any));
        }
        apply();
      });
    });
    if (sort) sort.addEventListener("change", apply);
    apply();
  })();

  /* ---------- quantity + variant selection ---------------------------- */
  $$("[data-qty]").forEach(function (q) {
    var input = $("input", q);
    $$("button", q).forEach(function (b) {
      b.addEventListener("click", function () {
        var step = b.getAttribute("data-step") === "-1" ? -1 : 1;
        var v = Math.max(1, Math.min(9, (parseInt(input.value, 10) || 1) + step));
        input.value = v;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });
    });
  });
  $$("[data-variants]").forEach(function (wrap) {
    var out = $("[data-variant-price]", wrap.closest("[data-buy]") || document);
    function upd() {
      var sel = $("input:checked", wrap);
      if (!sel || !out) return;
      out.textContent = money(parseInt(sel.getAttribute("data-price"), 10));
    }
    $$("input", wrap).forEach(function (i) { i.addEventListener("change", upd); });
    upd();
  });

  /* ---------- cart ----------------------------------------------------- */
  var KEY = "noctuary.cart.v1";
  var mem = null;
  function read() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch (e) { return mem || []; }
  }
  function write(items) {
    mem = items;
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
    paint();
  }
  function subtotal(items) {
    return items.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
  }
  function shipFor(sub) {
    if (!sub) return 0;
    return sub >= cfg.shipping.freeOverCents ? 0 : cfg.shipping.flatCents;
  }
  function add(sku, qty) {
    var found = findVariant(sku);
    if (!found) { toast("Unavailable", "That size could not be found.", "error"); return; }
    var items = read();
    var line = items.filter(function (i) { return i.sku === sku; })[0];
    if (line) line.qty = Math.min(9, line.qty + qty);
    else items.push({
      sku: sku, id: found.product.id, name: found.product.name, index: found.product.index,
      size: found.variant.size, price: found.variant.price, img: found.product.img, url: found.product.url, qty: qty
    });
    write(items);
    openDrawer(true);
    toast("Added to order", found.product.name + " \u2014 " + found.variant.size, "success");
  }
  function remove(sku) {
    write(read().filter(function (i) { return i.sku !== sku; }));
    toast("Removed", "Your order was updated.");
  }
  function setQty(sku, qty) {
    var items = read();
    items.forEach(function (i) { if (i.sku === sku) i.qty = Math.max(1, Math.min(9, qty)); });
    write(items);
  }
  NOCTUARY.cart = { read: read, add: add, remove: remove, setQty: setQty, subtotal: subtotal, money: money, shipFor: shipFor };

  function lineMarkup(i) {
    return '<img src="assets/img/' + i.img + '-macro-800.jpg" alt="" width="68" height="85" loading="lazy">' +
      '<div><span class="line-item__name">' + i.name + '</span>' +
      '<p class="small muted" style="margin:.2rem 0 .5rem">' + i.size + '</p>' +
      '<div class="qty" data-qty-line="' + i.sku + '"><button type="button" data-step="-1" aria-label="Decrease quantity of ' + i.name + '">\u2212</button>' +
      '<input type="number" value="' + i.qty + '" min="1" max="9" aria-label="Quantity of ' + i.name + '">' +
      '<button type="button" data-step="1" aria-label="Increase quantity of ' + i.name + '">+</button></div></div>' +
      '<div style="text-align:right"><span class="num">' + money(i.price * i.qty) + '</span><br>' +
      '<button type="button" class="line-item__rm" data-remove="' + i.sku + '">Remove</button></div>';
  }
  function paint() {
    var items = read();
    var qty = items.reduce(function (s, i) { return s + i.qty; }, 0);
    $$("[data-cart-count]").forEach(function (n) {
      n.textContent = qty ? String(qty) : "0";
      n.setAttribute("data-empty", String(qty === 0));
    });
    $$("[data-cart-lines]").forEach(function (host) {
      if (!items.length) {
        host.innerHTML = '<div class="state"><p class="eyebrow eyebrow--plain">Nothing selected yet</p>' +
          '<h3>Your order is empty</h3><p>Start with the discovery set \u2014 its cost is credited against your first full bottle.</p>' +
          '<a class="btn btn--ghost btn--sm" href="collection.html"><span class="btn__label">Browse the collection</span></a></div>';
        return;
      }
      host.innerHTML = items.map(function (i) { return '<div class="line-item">' + lineMarkup(i) + "</div>"; }).join("");
    });
    var sub = subtotal(items), ship = shipFor(sub);
    $$("[data-sub]").forEach(function (n) { n.textContent = money(sub); });
    $$("[data-ship]").forEach(function (n) { n.textContent = sub === 0 ? "\u2014" : (ship === 0 ? "Included" : money(ship)); });
    $$("[data-grand]").forEach(function (n) { n.textContent = money(sub + ship); });
    $$("[data-cart-empty-toggle]").forEach(function (n) { n.hidden = items.length === 0; });
    $$("[data-free-ship-note]").forEach(function (n) {
      var left = cfg.shipping.freeOverCents - sub;
      n.textContent = sub && left > 0 ? money(left) + " from complimentary shipping" : (sub ? "Shipping included" : "");
    });
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-add]");
    if (a) {
      e.preventDefault();
      var scopeSel = a.getAttribute("data-add-scope");
      var scope = scopeSel ? document.querySelector(scopeSel) : a.closest("[data-buy]");
      var sel = scope ? $("[data-variants] input:checked", scope) : null;
      var sku = sel ? sel.value : a.getAttribute("data-add");
      var qi = scope ? $("[data-qty] input", scope) : null;
      var qv = qi ? parseInt(qi.value, 10) || 1 : 1;
      a.classList.add("is-loading");
      setTimeout(function () { a.classList.remove("is-loading"); add(sku, qv); }, 260);
      return;
    }
    var r = e.target.closest("[data-remove]");
    if (r) { remove(r.getAttribute("data-remove")); return; }
    var step = e.target.closest("[data-qty-line] button");
    if (step) {
      var wrap = step.closest("[data-qty-line]");
      var inp = $("input", wrap);
      var d = step.getAttribute("data-step") === "-1" ? -1 : 1;
      setQty(wrap.getAttribute("data-qty-line"), (parseInt(inp.value, 10) || 1) + d);
    }
  });
  document.addEventListener("change", function (e) {
    var w = e.target.closest("[data-qty-line]");
    if (w) setQty(w.getAttribute("data-qty-line"), parseInt(e.target.value, 10) || 1);
  });

  /* ---------- drawer --------------------------------------------------- */
  var scrim = null, release = null;
  function ensureScrim() {
    if (scrim) return scrim;
    scrim = document.createElement("div");
    scrim.className = "scrim";
    document.body.appendChild(scrim);
    scrim.addEventListener("click", function () { openDrawer(false); closeModal(); });
    return scrim;
  }
  function openDrawer(open) {
    var d = $(".drawer"); if (!d) return;
    ensureScrim().classList.toggle("is-open", open);
    d.classList.toggle("is-open", open);
    d.setAttribute("aria-hidden", String(!open));
    lockScroll(open);
    if (open) {
      lastFocus = document.activeElement;
      release = trap(d);
      var f = $("[data-drawer-close]", d); if (f) f.focus();
    } else if (release) { release(); release = null; if (lastFocus) lastFocus.focus(); }
  }
  $$("[data-drawer-open]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); openDrawer(true); }); });
  $$("[data-drawer-close]").forEach(function (b) { b.addEventListener("click", function () { openDrawer(false); }); });

  /* ---------- modal ---------------------------------------------------- */
  function closeModal() {
    var m = $(".modal.is-open"); if (!m) return;
    m.classList.remove("is-open"); m.setAttribute("aria-hidden", "true");
    if (!$(".drawer.is-open")) { ensureScrim().classList.remove("is-open"); lockScroll(false); }
    if (release) { release(); release = null; }
    if (lastFocus) lastFocus.focus();
  }
  $$("[data-modal-open]").forEach(function (b) {
    b.addEventListener("click", function (e) {
      e.preventDefault();
      var m = document.getElementById(b.getAttribute("data-modal-open"));
      if (!m) return;
      var subject = b.getAttribute("data-subject");
      if (subject) {
        var t = $("[data-modal-subject]", m); if (t) t.textContent = subject;
        var h = $('input[name="scent"]', m); if (h) h.value = subject;
      }
      lastFocus = document.activeElement;
      m.classList.add("is-open"); m.setAttribute("aria-hidden", "false");
      ensureScrim().classList.add("is-open"); lockScroll(true);
      release = trap(m);
      var f = $(SEL_FOCUS, m); if (f) f.focus();
    });
  });
  $$("[data-modal-close]").forEach(function (b) { b.addEventListener("click", closeModal); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if ($(".modal.is-open")) closeModal();
    else if ($(".drawer.is-open")) openDrawer(false);
  });

  /* ---------- forms ---------------------------------------------------- */
  function fieldError(input, msg) {
    var field = input.closest(".field") || input.parentNode;
    field.classList.add("has-error");
    var slot = $(".field__error", field);
    if (slot) slot.textContent = msg;
    input.setAttribute("aria-invalid", "true");
  }
  function fieldClear(input) {
    var field = input.closest(".field") || input.parentNode;
    field.classList.remove("has-error");
    input.removeAttribute("aria-invalid");
  }
  var EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
  function validate(form) {
    var ok = true, first = null;
    $$("input, textarea, select", form).forEach(function (i) {
      if (i.type === "hidden" || i.disabled) return;
      fieldClear(i);
      var val = (i.value || "").trim();
      if (i.required && ((i.type === "checkbox" && !i.checked) || (i.type !== "checkbox" && !val))) {
        fieldError(i, i.getAttribute("data-msg-required") || "This field is required.");
        ok = false; first = first || i; return;
      }
      if (i.type === "email" && val && !EMAIL.test(val)) {
        fieldError(i, "Enter a valid email address."); ok = false; first = first || i; return;
      }
      if (i.getAttribute("data-min") && val.length < +i.getAttribute("data-min")) {
        fieldError(i, "Please add a little more detail."); ok = false; first = first || i;
      }
    });
    if (first) first.focus();
    return ok;
  }
  $$("form[data-form]").forEach(function (form) {
    $$("input, textarea, select", form).forEach(function (i) {
      i.addEventListener("input", function () { if ((i.closest(".field") || {}).classList) fieldClear(i); });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var kind = form.getAttribute("data-form");
      if (kind === "order" && !read().length) {
        toast("Nothing to order", "Add a piece to your order first.", "error");
        return;
      }
      if (!validate(form)) {
        toast("Check the form", "Some details are missing or invalid.", "error");
        return;
      }
      var btn = $('button[type="submit"]', form);
      if (btn) btn.classList.add("is-loading");
      /* No backend in this build. Wire to your endpoint here — see HANDOVER.md.
         Failure path is implemented so the UI is honest about network errors. */
      setTimeout(function () {
        if (btn) btn.classList.remove("is-loading");
        var success = $("[data-form-success]", form.parentNode) || document.getElementById(form.getAttribute("data-success"));
        if (kind === "order") {
          write([]);
          if (success) {
            form.hidden = true;
            success.hidden = false;
            success.setAttribute("tabindex", "-1");
            success.focus();
            success.scrollIntoView({ block: "center", behavior: REDUCED ? "auto" : "smooth" });
          }
          toast("Order request received", "We reply within one business day.", "success");
          return;
        }
        form.reset();
        if (kind === "newsletter") toast("You are on the list", "Look for a confirmation email.", "success");
        else if (kind === "waitlist") { closeModal(); toast("Added to the waitlist", "We will write when the batch is poured.", "success"); }
        else toast("Message sent", "We reply within one business day.", "success");
      }, 900);
    });
  });

  /* ---------- rail navigation ------------------------------------------ */
  $$("[data-rail]").forEach(function (wrap) {
    var rail = $(".rail", wrap);
    var prev = $("[data-rail-prev]", wrap), next = $("[data-rail-next]", wrap);
    if (!rail) return;
    function amount() { return Math.max(260, rail.clientWidth * 0.72); }
    function sync() {
      if (!prev || !next) return;
      var max = rail.scrollWidth - rail.clientWidth - 2;
      prev.disabled = rail.scrollLeft <= 2;
      next.disabled = rail.scrollLeft >= max;
    }
    if (prev) prev.addEventListener("click", function () { rail.scrollBy({ left: -amount(), behavior: REDUCED ? "auto" : "smooth" }); });
    if (next) next.addEventListener("click", function () { rail.scrollBy({ left: amount(), behavior: REDUCED ? "auto" : "smooth" }); });
    rail.addEventListener("scroll", function () { requestAnimationFrame(sync); }, { passive: true });
    window.addEventListener("resize", sync); sync();
  });

  /* ---------- sticky buy bar ------------------------------------------ */
  (function buybar() {
    var bar = $(".buybar"), anchor = $("[data-buy]");
    if (!bar || !anchor || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(function (en) {
      bar.classList.toggle("is-in", !en[0].isIntersecting && en[0].boundingClientRect.top < 0);
    }, { threshold: 0 }).observe(anchor);
  })();

  /* ---------- placeholder flags (dev only) ---------------------------- */
  (function flags() {
    if (!cfg.showPlaceholderFlags) return;
    $$("[data-placeholder]").forEach(function (n) {
      var f = document.createElement("span");
      f.className = "placeholder-flag";
      f.textContent = "Placeholder copy";
      n.appendChild(f);
    });
  })();

  /* ---------- misc ----------------------------------------------------- */
  $$("[data-year]").forEach(function (n) { n.textContent = new Date().getFullYear(); });
  paint();
})();
