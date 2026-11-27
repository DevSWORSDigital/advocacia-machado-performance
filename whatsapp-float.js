/* Advocacia Machado · WhatsApp flutuante, sem dependências.
   O link é direto e funciona mesmo sem JavaScript. */
(() => {
  "use strict";

  const floating = document.querySelector(".whatsapp-float");
  if (!floating) return;

  const message = floating.querySelector(".whatsapp-float__message");
  const mainLink = floating.querySelector(".whatsapp-float__button");
  const dismissButton = floating.querySelector(".whatsapp-float__dismiss");
  const mobileBar = document.querySelector(".mobile-contact");
  const previewToast = document.getElementById("preview-toast");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hoverPointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (!message || !mainLink || !dismissButton) return;

  /* Tempos em milissegundos. O intervalo conta a partir do balão se fechar. */
  const timing = {
    firstDelay: 4000,
    visibleFor: 6500,
    repeatAfter: 20000,
  };

  let timer;
  let dismissed = false;
  let suspended = false;
  let pointerInside = false;
  let focusInside = false;
  let hasShown = false;

  const clearTimer = () => window.clearTimeout(timer);
  const isHeldOpen = () => pointerInside || focusInside;
  const isBlocked = () =>
    document.hidden ||
    document.body.classList.contains("menu-open") ||
    Boolean(previewToast?.classList.contains("is-open"));

  function setMessageVisible(visible) {
    floating.classList.toggle("is-message-visible", visible);
    message.setAttribute("aria-hidden", String(!visible));
    message.inert = !visible;
    if (visible) hasShown = true;
  }

  function scheduleShow(delay) {
    clearTimer();
    if (dismissed || suspended || reducedMotion.matches || isHeldOpen()) return;
    timer = window.setTimeout(showMessage, delay);
  }

  function scheduleHide() {
    clearTimer();
    if (dismissed || suspended || isHeldOpen()) return;
    timer = window.setTimeout(() => {
      setMessageVisible(false);
      scheduleShow(timing.repeatAfter);
    }, timing.visibleFor);
  }

  function showMessage() {
    clearTimer();
    if (dismissed || suspended || isBlocked()) return;
    setMessageVisible(true);
    if (!isHeldOpen()) scheduleHide();
  }

  function dismissMessage() {
    dismissed = true;
    clearTimer();
    /* Não deixar o foco dentro de um balão que ficou invisível. */
    if (message.contains(document.activeElement)) {
      mainLink.focus({ preventScroll: true });
    }
    setMessageVisible(false);
  }

  function syncAvailability() {
    suspended = isBlocked();
    floating.classList.toggle("is-suspended", suspended);
    floating.inert = suspended;
    if (suspended) floating.setAttribute("aria-hidden", "true");
    else floating.removeAttribute("aria-hidden");
    clearTimer();

    if (suspended) {
      pointerInside = false;
      focusInside = false;
      setMessageVisible(false);
    } else if (!dismissed && isHeldOpen()) {
      showMessage();
    } else {
      setMessageVisible(false);
      scheduleShow(hasShown ? timing.repeatAfter : timing.firstDelay);
    }
  }

  /* A barra pode crescer por zoom, tamanho de fonte ou área segura do aparelho. */
  function updateBottomOffset() {
    const rect = mobileBar?.getBoundingClientRect();
    const occupied =
      rect && rect.width > 0 && rect.height > 0
        ? Math.max(0, window.innerHeight - rect.top)
        : 0;
    floating.style.setProperty("--wa-obstacle", `${Math.ceil(occupied)}px`);
  }

  floating.addEventListener("pointerenter", () => {
    if (!hoverPointer.matches) return;
    pointerInside = true;
    showMessage();
  });

  floating.addEventListener("pointerleave", () => {
    pointerInside = false;
    if (floating.classList.contains("is-message-visible")) scheduleHide();
  });

  floating.addEventListener("focusin", () => {
    focusInside = true;
    showMessage();
  });

  floating.addEventListener("focusout", (event) => {
    if (floating.contains(event.relatedTarget)) return;
    focusInside = false;
    if (floating.classList.contains("is-message-visible")) scheduleHide();
  });

  dismissButton.addEventListener("click", dismissMessage);
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      floating.classList.contains("is-message-visible")
    ) {
      dismissMessage();
    }
  });

  /* Não interceptar a navegação: o navegador abre o WhatsApp normalmente. */
  floating.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", dismissMessage);
  });

  const availabilityObserver = new MutationObserver(syncAvailability);
  availabilityObserver.observe(document.body, {
    attributes: true,
    attributeFilter: ["class"],
  });
  if (previewToast) {
    availabilityObserver.observe(previewToast, {
      attributes: true,
      attributeFilter: ["class"],
    });
  }

  if (mobileBar && "ResizeObserver" in window) {
    const barObserver = new ResizeObserver(updateBottomOffset);
    barObserver.observe(mobileBar);
  }

  window.addEventListener("resize", updateBottomOffset, { passive: true });
  document.addEventListener("visibilitychange", syncAvailability);
  reducedMotion.addEventListener("change", syncAvailability);
  window.addEventListener("pagehide", () => {
    clearTimer();
    setMessageVisible(false);
  });
  window.addEventListener("pageshow", () => {
    updateBottomOffset();
    syncAvailability();
  });

  updateBottomOffset();
  syncAvailability();
})();
