/* transitions.js - vanilla JS, no libraries.
   Job 1: play the opening sword-clash once per session (index.html only).
   Job 2: run the "Resonance Frequency Wipe" when moving between pages.
   All the visuals live in css/style.css; this file only adds/removes classes. */

(function () {
  "use strict";

  var root = document.documentElement;   // the <html> element
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // sessionStorage can throw in strict privacy modes, so wrap it safely.
  function store(key, value) {
    try {
      if (value === undefined) { return sessionStorage.getItem(key); }
      if (value === null) { sessionStorage.removeItem(key); } else { sessionStorage.setItem(key, value); }
    } catch (e) { return null; }
    return null;
  }

  /* STEP 1 - runs immediately (script is in <head>, before the page paints).
     If we arrived through a wipe, add .is-entering so the CSS retracts the blade
     and slides <main> into view. Doing it this early prevents a flash. */
  var arrivedByWipe = store("ww-wipe") === "1";
  if (arrivedByWipe && !reduceMotion) {
    root.classList.add("is-entering");
    setTimeout(function () { root.classList.remove("is-entering"); }, 900);
  }
  store("ww-wipe", null);

  /* STEP 2 - everything that needs the page's elements waits for the DOM. */
  document.addEventListener("DOMContentLoaded", function () {
    if (reduceMotion) { return; }      // reduced motion = instant navigation, no intro
    setupIntro();
    setupPageWipe();
  });

  /* ---------- JOB 1: OPENING SWORD CLASH ---------- */
  function setupIntro() {
    var overlay = document.getElementById("opening-clash");
    if (!overlay) { return; }                                    // other pages have no overlay
    if (store("ww-intro") === "seen" || arrivedByWipe) { return; } // only once, on first entry

    store("ww-intro", "seen");                  // remember: do not play again this session
    var skipButton = overlay.querySelector(".clash-skip");
    var finished = false;

    overlay.classList.add("is-playing");        // CSS starts all the keyframe animations
    overlay.setAttribute("aria-hidden", "false"); // visible to assistive tech while the Skip button is usable
    skipButton.focus();                         // keyboard users can press Enter at once

    function finishIntro() {
      if (finished) { return; }
      finished = true;
      overlay.classList.remove("is-playing");   // display:none + pointer-events:none via CSS
      overlay.setAttribute("aria-hidden", "true"); // hidden from the accessibility tree again
      document.removeEventListener("keydown", onKey);
      var skipLink = document.querySelector(".skip-link");
      if (skipLink) { skipLink.focus(); skipLink.blur(); } // hand focus back to the top of the page
    }
    function onKey(event) { if (event.key === "Escape") { finishIntro(); } } // Esc = skip

    skipButton.addEventListener("click", finishIntro);
    document.addEventListener("keydown", onKey);
    // The right art half is the last thing to move; when its exit animation ends the intro is over.
    overlay.querySelector(".clash-art--right").addEventListener("animationend", function (event) {
      if (event.animationName === "art-exit-right") { finishIntro(); }
    });
    setTimeout(finishIntro, 4000);              // safety net
  }

  /* Turn a link into a label: about.html -> "ABOUT", index.html -> "HOME". */
  function destinationName(link) {
    var file = link.pathname.split("/").pop().replace(".html", "");
    return (file === "" || file === "index" ? "home" : file).toUpperCase();
  }

  /* ---------- JOB 2: PAGE-TO-PAGE WIPE ---------- */
  function setupPageWipe() {
    var allowedProtocols = ["http:", "https:", "file:"];

    document.addEventListener("click", function (event) {
      var link = event.target.closest("a");
      if (!link || !link.href) { return; }

      // Ignore anything that is not a normal same-site page link.
      if (event.defaultPrevented || event.button !== 0) { return; }
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) { return; }
      if (link.target === "_blank" || link.hasAttribute("download")) { return; }
      if (allowedProtocols.indexOf(link.protocol) === -1) { return; }          // skips mailto:
      if (link.origin !== location.origin) { return; }                          // skips external sites
      if (link.pathname === location.pathname && link.hash) { return; }         // same-page #jump

      event.preventDefault();                   // pause the normal navigation
      root.setAttribute("data-dest", destinationName(link)); // CSS shows "SYNCING // ABOUT"
      root.classList.add("is-leaving");         // CSS: blade sweeps in, page scales down + fades
      store("ww-wipe", "1");                    // tell the NEXT page to retract the blade
      setTimeout(function () { window.location.href = link.href; }, 550); // go after the sweep
    });

    // Back/forward button can restore the page from cache; clear the "leaving" state.
    window.addEventListener("pageshow", function (event) {
      if (event.persisted) { root.classList.remove("is-leaving"); }
    });
  }
})();
