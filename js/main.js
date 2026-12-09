(function () {
  "use strict";

  const root = document.documentElement;
  const nav = document.querySelector(".nav");
  const navToggle = document.querySelector(".nav__toggle");
  const navPanel = document.querySelector(".nav__panel");
  const navLinks = Array.from(document.querySelectorAll(".nav__link"));
  const year = document.getElementById("year");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  if (year) {
    year.textContent = String(new Date().getFullYear());
  }

  const motionOK = () => !reduceMotion.matches;
  const pointerOK = () => finePointer.matches && motionOK();

  /* ------------------------------------------------------------------------
     Mobile navigation
     ------------------------------------------------------------------------ */

  const setMenuState = (open) => {
    if (!navToggle || !navPanel) return;

    navToggle.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navPanel.classList.toggle("is-open", open);

    const label = navToggle.querySelector(".sr-only");
    if (label) {
      label.textContent = open ? "Close navigation menu" : "Open navigation menu";
    }
  };

  const closeMenu = () => setMenuState(false);

  if (navToggle && navPanel) {
    navToggle.addEventListener("click", () => {
      const isOpen = navToggle.getAttribute("aria-expanded") === "true";
      setMenuState(!isOpen);
      window.requestAnimationFrame(() => syncNavPill(true));
    });

    navLinks.forEach((link) => link.addEventListener("click", closeMenu));

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;

      const wasOpen = navToggle.getAttribute("aria-expanded") === "true";
      closeMenu();

      if (wasOpen && navPanel.contains(document.activeElement)) {
        navToggle.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (nav && !nav.contains(event.target)) closeMenu();
    });

    const desktopQuery = window.matchMedia("(min-width: 941px)");
    const handleDesktop = (event) => {
      if (event.matches) closeMenu();
    };

    if (typeof desktopQuery.addEventListener === "function") {
      desktopQuery.addEventListener("change", handleDesktop);
    } else if (typeof desktopQuery.addListener === "function") {
      desktopQuery.addListener(handleDesktop);
    }
  }

  /* ------------------------------------------------------------------------
     Sliding active navigation pill
     ------------------------------------------------------------------------ */

  const navPill = document.querySelector(".nav__pill");

  const syncNavPill = (animate) => {
    if (!navPill || !navPanel) return;

    const active = navPanel.querySelector(".nav__link.is-active");

    if (!active) {
      navPill.classList.remove("is-ready");
      return;
    }

    /* Walk the offset chain: it ignores transforms from the menu animation. */
    let left = 0;
    let top = 0;
    let node = active;
    let guard = 0;

    while (node && node !== navPanel && guard < 8) {
      left += node.offsetLeft;
      top += node.offsetTop;
      node = node.offsetParent;
      guard += 1;
    }

    if (node !== navPanel) {
      const panelRect = navPanel.getBoundingClientRect();
      const linkRect = active.getBoundingClientRect();
      left = linkRect.left - panelRect.left;
      top = linkRect.top - panelRect.top;
    }

    if (animate === false) navPill.style.transition = "none";

    navPill.style.width = active.offsetWidth + "px";
    navPill.style.height = active.offsetHeight + "px";
    navPill.style.transform = "translate3d(" + left + "px," + top + "px,0)";

    if (animate === false) {
      void navPill.offsetWidth;
      window.requestAnimationFrame(() => {
        navPill.style.transition = "";
      });
    }

    window.requestAnimationFrame(() => navPill.classList.add("is-ready"));
  };

  if (navPill) {
    syncNavPill(false);
    window.addEventListener("load", () => syncNavPill(true));
    window.addEventListener("resize", () => syncNavPill(true), { passive: true });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => syncNavPill(true));
    }
  }

  /* ------------------------------------------------------------------------
     Header background, scroll progress, active section
     ------------------------------------------------------------------------ */

  const header = document.querySelector(".site-header");
  const progress = document.querySelector(".scroll-progress");
  const sections = Array.from(document.querySelectorAll("main section[id]"));
  const anchorLinks = navLinks.filter((link) => (link.getAttribute("href") || "").startsWith("#"));

  let ticking = false;

  const updateOnScroll = () => {
    const scrolled = window.scrollY > 8;

    if (header) header.classList.toggle("is-scrolled", scrolled);

    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
      progress.style.transform = "scaleX(" + ratio + ")";
    }

    ticking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateOnScroll);
    },
    { passive: true }
  );

  updateOnScroll();

  if (sections.length && anchorLinks.length && "IntersectionObserver" in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;

          navLinks.forEach((link) => {
            const match = link.getAttribute("href") === "#" + id;
            link.classList.toggle("is-active", match);
            if (match) {
              link.setAttribute("aria-current", "true");
            } else {
              link.removeAttribute("aria-current");
            }
          });

          syncNavPill(true);
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );

    sections.forEach((section) => spy.observe(section));
  }

  /* ------------------------------------------------------------------------
     Scroll reveal
     ------------------------------------------------------------------------ */

  const revealElements = Array.from(document.querySelectorAll("[data-reveal]"));

  /* Stagger siblings inside a grid so they arrive one after another. */
  const staggerGroups = new Map();

  revealElements.forEach((element) => {
    const parent = element.parentElement;
    if (!parent) return;
    if (!staggerGroups.has(parent)) staggerGroups.set(parent, []);
    staggerGroups.get(parent).push(element);
  });

  staggerGroups.forEach((list) => {
    if (list.length < 2) return;

    list.forEach((element, index) => {
      if (element.style.getPropertyValue("--delay")) return;
      element.style.setProperty("--delay", Math.min(index, 6) * 70 + "ms");
    });
  });

  if ("IntersectionObserver" in window && motionOK()) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    revealElements.forEach((element) => revealObserver.observe(element));
  } else {
    revealElements.forEach((element) => element.classList.add("is-visible"));
  }

  /* ------------------------------------------------------------------------
     Hero role rotation
     ------------------------------------------------------------------------ */

  const roleSwitch = document.querySelector(".role-switch");

  if (roleSwitch) {
    const roles = Array.from(roleSwitch.querySelectorAll(".role-switch__item"));

    if (roles.length > 1) {
      let index = 0;

      const showNext = () => {
        const current = roles[index];
        index = (index + 1) % roles.length;
        const next = roles[index];

        current.classList.remove("is-active");
        current.classList.add("is-leaving");
        next.classList.remove("is-leaving");
        next.classList.add("is-active");

        window.setTimeout(() => current.classList.remove("is-leaving"), 700);
      };

      let timer = window.setInterval(showNext, 3000);

      document.addEventListener("visibilitychange", () => {
        window.clearInterval(timer);
        if (!document.hidden) timer = window.setInterval(showNext, 3000);
      });

      if (!motionOK()) {
        window.clearInterval(timer);
      }
    }
  }

  /* ------------------------------------------------------------------------
     Cursor spotlight
     ------------------------------------------------------------------------ */

  const spotlight = document.querySelector(".spotlight");

  if (spotlight && pointerOK()) {
    let pointerX = window.innerWidth / 2;
    let pointerY = window.innerHeight / 3;
    let spotX = pointerX;
    let spotY = pointerY;
    let spotFrame = 0;

    const paintSpot = () => {
      spotX += (pointerX - spotX) * 0.12;
      spotY += (pointerY - spotY) * 0.12;

      spotlight.style.setProperty("--spot-x", spotX.toFixed(1) + "px");
      spotlight.style.setProperty("--spot-y", spotY.toFixed(1) + "px");

      const settled = Math.abs(pointerX - spotX) < 0.4 && Math.abs(pointerY - spotY) < 0.4;
      spotFrame = settled ? 0 : window.requestAnimationFrame(paintSpot);
    };

    window.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType === "touch") return;
        pointerX = event.clientX;
        pointerY = event.clientY;
        root.classList.add("has-pointer");
        if (!spotFrame) spotFrame = window.requestAnimationFrame(paintSpot);
      },
      { passive: true }
    );

    document.addEventListener("pointerleave", () => root.classList.remove("has-pointer"));
  }

  /* ------------------------------------------------------------------------
     Custom cursor
     ------------------------------------------------------------------------ */

  if (pointerOK()) {
    const dot = document.querySelector(".cursor-dot");
    const ring = document.querySelector(".cursor-ring");

    if (dot && ring) {
      let mouseX = -100;
      let mouseY = -100;
      let ringX = -100;
      let ringY = -100;
      let cursorFrame = 0;
      let shown = false;

      const paintCursor = () => {
        ringX += (mouseX - ringX) * 0.16;
        ringY += (mouseY - ringY) * 0.16;

        dot.style.transform = "translate3d(" + mouseX + "px," + mouseY + "px,0)";
        ring.style.transform =
          "translate3d(" + ringX.toFixed(2) + "px," + ringY.toFixed(2) + "px,0)";

        const settled = Math.abs(mouseX - ringX) < 0.2 && Math.abs(mouseY - ringY) < 0.2;
        cursorFrame = settled ? 0 : window.requestAnimationFrame(paintCursor);
      };

      window.addEventListener(
        "pointermove",
        (event) => {
          if (event.pointerType === "touch") return;

          mouseX = event.clientX;
          mouseY = event.clientY;

          if (!shown) {
            ringX = mouseX;
            ringY = mouseY;
            shown = true;
            root.classList.add("has-custom-cursor");
          }

          if (!cursorFrame) cursorFrame = window.requestAnimationFrame(paintCursor);
        },
        { passive: true }
      );

      const hoverTargets = "a, button, [data-cursor]";

      document.addEventListener("pointerover", (event) => {
        if (event.target.closest && event.target.closest(hoverTargets)) {
          root.classList.add("cursor-is-hover");
        }
      });

      document.addEventListener("pointerout", (event) => {
        if (event.target.closest && event.target.closest(hoverTargets)) {
          root.classList.remove("cursor-is-hover");
        }
      });

      document.addEventListener("pointerleave", () => {
        root.classList.remove("has-custom-cursor");
        shown = false;
      });

      window.addEventListener("blur", () => root.classList.remove("has-custom-cursor"));
    }
  }

  /* ------------------------------------------------------------------------
     Magnetic buttons
     ------------------------------------------------------------------------ */

  if (pointerOK()) {
    const magnets = Array.from(
      new Set([
        ...document.querySelectorAll(".magnetic"),
        ...document.querySelectorAll(".btn"),
        ...document.querySelectorAll(".p-card__go"),
      ])
    );
    const strength = 0.22;

    magnets.forEach((magnet) => {
      let targetX = 0;
      let targetY = 0;
      let currentX = 0;
      let currentY = 0;
      let frame = 0;

      const animate = () => {
        currentX += (targetX - currentX) * 0.18;
        currentY += (targetY - currentY) * 0.18;

        magnet.style.transform =
          "translate3d(" + currentX.toFixed(2) + "px," + currentY.toFixed(2) + "px,0)";

        const settled = Math.abs(targetX - currentX) < 0.1 && Math.abs(targetY - currentY) < 0.1;
        frame = settled ? 0 : window.requestAnimationFrame(animate);
      };

      const start = () => {
        if (!frame) frame = window.requestAnimationFrame(animate);
      };

      magnet.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") return;
        const rect = magnet.getBoundingClientRect();
        targetX = (event.clientX - (rect.left + rect.width / 2)) * strength;
        targetY = (event.clientY - (rect.top + rect.height / 2)) * strength;
        start();
      });

      magnet.addEventListener("pointerleave", () => {
        targetX = 0;
        targetY = 0;
        start();
      });
    });
  }

  /* ------------------------------------------------------------------------
     Filterable project / certificate grids
     ------------------------------------------------------------------------ */

  const filterGroups = Array.from(document.querySelectorAll("[data-filter-group]"));

  filterGroups.forEach((group) => {
    const key = group.dataset.filterGroup;
    const list = document.querySelector('[data-filter-list="' + key + '"]');
    if (!list) return;

    const items = Array.from(list.querySelectorAll("[data-categories]"));
    const count =
      group.querySelector("[data-filter-count]") || document.querySelector("[data-filter-count]");
    const noun = group.dataset.filterNoun || "item";
    const buttons = Array.from(group.querySelectorAll(".filter"));

    const update = (value) => {
      let visible = 0;

      items.forEach((item) => {
        const categories = (item.dataset.categories || "").split(/\s+/);
        const show = value === "all" || categories.indexOf(value) !== -1;
        item.hidden = !show;
        if (show) {
          visible += 1;
          if (item.hasAttribute("data-reveal")) item.classList.add("is-visible");
        }
      });

      buttons.forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.filter === value));
      });

      if (count) {
        count.textContent = visible + " " + noun + (visible === 1 ? "" : "s");
      }
    };

    group.addEventListener("click", (event) => {
      const button = event.target.closest(".filter");
      if (!button) return;
      update(button.dataset.filter);
    });

    update("all");
  });

  /* ------------------------------------------------------------------------
     Copy credential IDs to the clipboard
     ------------------------------------------------------------------------ */

  const copyStatus = document.getElementById("copy-status");

  const announce = (message) => {
    if (copyStatus) copyStatus.textContent = message;
  };

  const copyText = async (value) => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(value);
        return;
      } catch (error) {
        /* fall through to the legacy path */
      }
    }

    const helper = document.createElement("textarea");
    helper.value = value;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.top = "0";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();

    const copied = document.execCommand("copy");
    document.body.removeChild(helper);

    if (!copied) throw new Error("copy failed");
  };

  document.querySelectorAll("[data-copy]").forEach((button) => {
    const initialLabel = button.textContent.trim();

    button.addEventListener("click", async () => {
      const value = button.dataset.copy || "";

      try {
        await copyText(value);
        button.textContent = "Copied";
        button.classList.add("is-copied");
        announce("Copied " + value + " to the clipboard.");

        window.setTimeout(() => {
          button.textContent = initialLabel;
          button.classList.remove("is-copied");
        }, 1800);
      } catch (error) {
        announce("Copy failed. Select the credential code and copy it manually.");
      }
    });
  });

  /* ------------------------------------------------------------------------
     Contact form — opens the visitor's email client with a prefilled draft
     ------------------------------------------------------------------------ */

  const form = document.getElementById("contact-form");
  const formStatus = document.getElementById("form-status");

  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const email = String(data.get("email") || "").trim();
      const subjectInput = String(data.get("subject") || "").trim();
      const message = String(data.get("message") || "").trim();

      const subject = subjectInput || "Portfolio enquiry from " + name;
      const body = "Name: " + name + "\nEmail: " + email + "\n\n" + message;
      const mailto =
        "mailto:dipanjann804@gmail.com" +
        "?subject=" +
        encodeURIComponent(subject) +
        "&body=" +
        encodeURIComponent(body);

      if (formStatus) {
        formStatus.textContent = "Opening your email app with the message ready to send…";
      }

      window.location.href = mailto;
    });
  }

  /* ------------------------------------------------------------------------
     Masked typography reveal — split headings into lines, then unmask
     ------------------------------------------------------------------------ */

  const splitHeading = (heading) => {
    if (heading.dataset.maskReady === "true") return;
    if (!heading.textContent.trim()) return;

    const nodes = Array.from(heading.childNodes);
    const words = [];

    nodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        node.textContent.split(/\s+/).forEach((word) => {
          if (!word) return;
          const span = document.createElement("span");
          span.style.display = "inline-block";
          span.textContent = word;
          words.push(span);
        });
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        words.push(node.cloneNode(true));
      }
    });

    if (!words.length) return;

    heading.textContent = "";

    words.forEach((word, index) => {
      heading.appendChild(word);
      if (index < words.length - 1) heading.appendChild(document.createTextNode(" "));
    });

    const lines = [];
    let currentTop = null;

    words.forEach((word) => {
      const top = word.offsetTop;

      if (currentTop === null || Math.abs(top - currentTop) > 2) {
        lines.push([]);
        currentTop = top;
      }

      lines[lines.length - 1].push(word);
    });

    heading.textContent = "";

    lines.forEach((lineWords, index) => {
      const line = document.createElement("span");
      line.className = "mask-line";

      const inner = document.createElement("span");
      inner.className = "mask-line__inner";
      inner.style.setProperty("--line-i", String(index));

      lineWords.forEach((word, wordIndex) => {
        inner.appendChild(word);
        if (wordIndex < lineWords.length - 1) inner.appendChild(document.createTextNode(" "));
      });

      line.appendChild(inner);
      heading.appendChild(line);
    });

    heading.dataset.maskReady = "true";
    heading.classList.add("is-masked");
  };

  const maskedHeadings = Array.from(
    document.querySelectorAll(".page-intro h1, .section-head h2")
  );

  if (motionOK() && maskedHeadings.length) {
    const revealMasked = () => {
      maskedHeadings.forEach(splitHeading);

      if (!("IntersectionObserver" in window)) {
        maskedHeadings.forEach((heading) => heading.classList.add("is-revealed"));
        return;
      }

      const maskObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-revealed");
            maskObserver.unobserve(entry.target);
          });
        },
        { rootMargin: "0px 0px -10% 0px", threshold: 0.12 }
      );

      maskedHeadings.forEach((heading) => maskObserver.observe(heading));
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => window.requestAnimationFrame(revealMasked));
    } else {
      revealMasked();
    }
  }

  /* ------------------------------------------------------------------------
     Vertical scroll progress rail
     ------------------------------------------------------------------------ */

  const rail = document.createElement("div");
  rail.className = "scroll-rail";
  rail.setAttribute("aria-hidden", "true");
  rail.innerHTML = '<span class="scroll-rail__bar"></span><span class="scroll-rail__marker"></span>';
  document.body.appendChild(rail);

  const updateRail = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
    rail.style.setProperty("--progress", ratio.toFixed(4));
  };

  window.addEventListener("scroll", updateRail, { passive: true });
  window.addEventListener("resize", updateRail, { passive: true });
  window.addEventListener("load", updateRail);
  updateRail();
})();
