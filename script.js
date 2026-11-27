/* Advocacia Machado · Redesign 2026.
   Sem dependências externas. Prévia protegida contra contatos acidentais. */
(() => {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const header = document.querySelector(".site-header");
  const menuToggle = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".site-nav");
  const overlay = document.querySelector(".nav-overlay");
  const toast = document.getElementById("preview-toast");
  const toastClose = toast?.querySelector("button");
  const year = document.getElementById("current-year");
  const previewMode = root.dataset.previewMode !== "false";
  const mobileMenu = window.matchMedia("(max-width: 1020px)");
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const backgroundRegions = [
    document.querySelector(".topline"),
    document.querySelector(".header__inner > .brand"),
    document.querySelector(".header-contact"),
    document.querySelector("main"),
    document.querySelector(".site-footer"),
    document.querySelector(".mobile-contact"),
    toast,
  ].filter(Boolean);
  let toastTimeout;
  let returnFocusTo = null;
  let toastReturnFocusTo = null;

  if (year) year.textContent = String(new Date().getFullYear());
  const syncMotion = () =>
    root.classList.toggle("reduced-motion", motionPreference.matches);
  syncMotion();
  motionPreference.addEventListener("change", syncMotion);

  /* Caso as imagens locais ainda não tenham sido copiadas, mostrar fallback. */
  document
    .querySelectorAll(".brand__mark img, .portrait__img")
    .forEach((img) => {
      const markMissing = () =>
        img.closest(".brand__mark, .portrait__frame")?.classList.add("is-missing");
      img.addEventListener("error", markMissing, { once: true });
      if (img.complete && img.naturalWidth === 0) markMissing();
    });

  const updateHeader = () =>
    header?.classList.toggle("is-scrolled", window.scrollY > 25);
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  const focusableItems = () =>
    navigation?.querySelectorAll("a[href], button:not([disabled])") ?? [];
  const syncNavigation = () => {
    if (!navigation) return;
    const hidden = mobileMenu.matches && !body.classList.contains("menu-open");
    navigation.inert = hidden;
    if (hidden) navigation.setAttribute("aria-hidden", "true");
    else navigation.removeAttribute("aria-hidden");
  };
  const setMenu = (open, restoreFocus = true) => {
    if (!menuToggle || !navigation) return;
    open = open && mobileMenu.matches;
    if (open) returnFocusTo = document.activeElement;
    body.classList.toggle("menu-open", open);
    backgroundRegions.forEach((region) => {
      region.inert = open;
    });
    syncNavigation();
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute(
      "aria-label",
      open ? "Fechar menu de navegação" : "Abrir menu de navegação",
    );
    if (open) {
      requestAnimationFrame(() => focusableItems()[0]?.focus());
    } else {
      if (restoreFocus) returnFocusTo?.focus?.({ preventScroll: true });
      returnFocusTo = null;
    }
  };

  menuToggle?.addEventListener("click", () =>
    setMenu(!body.classList.contains("menu-open")),
  );
  overlay?.addEventListener("click", () => setMenu(false));
  navigation?.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      if (!body.classList.contains("menu-open")) return;
      setMenu(false, false);
      const href = a.getAttribute("href");
      const target = href?.startsWith("#")
        ? document.getElementById(href.slice(1))
        : null;
      if (target) {
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }
    }),
  );
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (body.classList.contains("menu-open")) setMenu(false);
      if (toast?.classList.contains("is-open")) hideToast();
    }
    if (event.key !== "Tab" || !body.classList.contains("menu-open")) return;
    const items = [...focusableItems(), menuToggle].filter(Boolean);
    const first = items[0];
    const last = items.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  });
  mobileMenu.addEventListener("change", () => {
    if (!mobileMenu.matches && body.classList.contains("menu-open"))
      setMenu(false, false);
    syncNavigation();
  });
  syncNavigation();

  /* Um cartão expandido por vez, preservando o <details> nativo. */
  document.querySelectorAll(".practice-grid, .faq-list").forEach((group) => {
    const details = [...group.querySelectorAll("details")];
    details.forEach((item) =>
      item.addEventListener("toggle", () => {
        if (!item.open) return;
        details.forEach((other) => {
          if (other !== item) other.open = false;
        });
      }),
    );
  });

  /* Somente o conteúdo que começa abaixo da tela aguarda a revelação.
     O conteúdo inicial, especialmente o hero/LCP, já nasce visível. */
  const reveals = document.querySelectorAll("[data-reveal]");
  if (
    "IntersectionObserver" in window &&
    !root.classList.contains("reduced-motion")
  ) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -25px 0px", threshold: 0.07 },
    );
    const positions = [...reveals].map((el) => [el, el.getBoundingClientRect().top]);
    positions.forEach(([el, top]) => {
      if (top < window.innerHeight) {
        el.classList.add("is-visible");
      } else {
        el.classList.add("reveal-pending");
        revealObserver.observe(el);
      }
    });
    root.classList.add("has-js");
  }

  /* Destaque contextual da navegação. */
  const navLinks = [...document.querySelectorAll(".nav-link")];
  const sections = [...document.querySelectorAll("main section[id]")];
  if ("IntersectionObserver" in window) {
    const activeObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (!visible.length) return;
        const activeId = visible[0].target.id;
        navLinks.forEach((link) => {
          const active = link.getAttribute("href") === `#${activeId}`;
          link.classList.toggle("is-active", active);
          if (active) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      },
      { rootMargin: "-18% 0px -60% 0px", threshold: 0 },
    );
    sections.forEach((section) => activeObserver.observe(section));
  }

  function hideToast() {
    if (toast?.contains(document.activeElement)) {
      toastReturnFocusTo?.focus?.({ preventScroll: true });
    }
    toast?.classList.remove("is-open");
    window.clearTimeout(toastTimeout);
  }
  function showToast(trigger) {
    if (!toast) return;
    toastReturnFocusTo = trigger;
    window.clearTimeout(toastTimeout);
    toast.classList.add("is-open");
    toastTimeout = window.setTimeout(hideToast, 6500);
  }
  toastClose?.addEventListener("click", hideToast);

  /* MODO DE PORTFÓLIO: links externos não devem gerar chamadas ao cliente.
     Para colocar no domínio oficial, valide contato e alterações e defina
     data-preview-mode="false" no elemento <html> do index.html. */
  if (previewMode) {
    document.querySelectorAll('a[data-contact="true"]').forEach((link) => {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        showToast(link);
      });
      link.setAttribute("title", "Contato desativado na prévia de portfólio");
    });
  }
})();
