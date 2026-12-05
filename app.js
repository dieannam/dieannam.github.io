(() => {
  "use strict";

  gsap.registerPlugin(ScrollTrigger);

  let lenis = null;

  function initSmoothScroll() {
    if (typeof Lenis === "undefined") { console.warn("Lenis chua tai duoc (kiem tra mang/CDN)"); return; }
    lenis = new Lenis({
      duration: 1.7,
      easing: (t) => 1 - Math.pow(1 - t, 4),
      smoothWheel: true,
      wheelMultiplier: 0.9
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  function initMarquee(defaultSpeed = 50) {
    document.querySelectorAll("[data-marquee]").forEach((marquee) => {
      const items = marquee.children;
      if (!items.length) return;

      const speed = parseFloat(marquee.dataset.speed) || defaultSpeed;

      const updateDuration = () => {
        const width = items[0].offsetWidth;
        if (width > 0) {
          const duration = width / speed;
          Array.from(items).forEach((item) => {
            item.style.setProperty("--marquee-duration", `${duration}s`);
          });
        }
      };

      const observer = new ResizeObserver(updateDuration);
      observer.observe(items[0]);
    });
  }

  function playLinesAnimation(el) {
    const content = el.querySelector("[data-content]");
    const delay = parseFloat(el.dataset.delay) || 0;

    const wrap = document.createElement("div");
    wrap.classList.add("line-wrap");
    for (let i = 0; i < 4; i++) {
      const line = document.createElement("span");
      line.classList.add("line");
      wrap.appendChild(line);
    }
    el.appendChild(wrap);

    const lines = gsap.utils.toArray(wrap.querySelectorAll(".line"));
    const horizontals = lines.slice(0, 2);
    const verticals = lines.slice(2, 4);

    const clip = {
      horizontal: { hidden: "inset(0 100% 0 0)", shown: "inset(0 0% 0 0)", erased: "inset(0 0 0 100%)" },
      vertical:   { hidden: "inset(100% 0 0 0)", shown: "inset(0% 0 0 0)", erased: "inset(0 0 100% 0)" }
    };

    const shuffle = (arr) =>
      arr.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

    gsap.set(horizontals, { clipPath: clip.horizontal.hidden });
    gsap.set(verticals, { clipPath: clip.vertical.hidden });

    gsap.delayedCall(delay, () => {
      const shuffledIn = shuffle([...horizontals, ...verticals]);
      const tlIn = gsap.timeline({
        onComplete: () => {
          gsap.to(content, { autoAlpha: 1, duration: 0.9, ease: "power1.inOut" });

          const shuffledOut = shuffle([...horizontals, ...verticals]);
          const tlOut = gsap.timeline({ delay: 0.35, onComplete: () => wrap.remove() });
          shuffledOut.forEach((line, idx) => {
            const dir = horizontals.includes(line) ? "horizontal" : "vertical";
            tlOut.to(line, { clipPath: clip[dir].erased, duration: 0.6, ease: "power3.inOut" }, idx * 0.14);
          });
        }
      });

      shuffledIn.forEach((line, idx) => {
        const dir = horizontals.includes(line) ? "horizontal" : "vertical";
        tlIn.to(line, { clipPath: clip[dir].shown, duration: 0.6, ease: "power3.inOut" }, idx * 0.18);
      });
    });
  }

  function initScrollAnimations() {
    document.querySelectorAll("[data-anim]").forEach((el) => {
      const type = el.dataset.anim;
      const duration = parseFloat(el.dataset.duration) || 0.9;
      const delay = parseFloat(el.dataset.delay) || 0;
      const ease = el.dataset.ease || "power3.out";
      const inPinned = window.matchMedia("(min-width: 1025px)").matches && el.closest(".chapter__info");
      const start = el.dataset.start || "top 90%";

      const fire = () => {
          if (type === "mask") {
            gsap.timeline()
              .fromTo(el, { "--value": "0", autoAlpha: 1 }, { "--value": "1", duration, delay, ease })
              .to(el, { "--value": "2", duration, ease });
          }
          if (type === "lines") playLinesAnimation(el);
          if (type === "fade") gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration, delay, ease });
          if (type === "up") gsap.fromTo(el, { yPercent: 35, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration, delay, ease });
          if (type === "down") gsap.fromTo(el, { yPercent: -35, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration, delay, ease });
          if (type === "clip") gsap.fromTo(el, { clipPath: "inset(20%)", autoAlpha: 1 }, { clipPath: "inset(0%)", autoAlpha: 1, duration: duration * 1.3, delay, ease });
          if (type === "extend") {
            const fromClip = el.dataset.direction === "left" ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)";
            gsap.fromTo(el, { clipPath: fromClip, autoAlpha: 1 }, { clipPath: "inset(0% 0% 0% 0%)", autoAlpha: 1, duration: duration * 1.4, delay, ease });
          }
      };

      if (inPinned && "IntersectionObserver" in window) {
        const io = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            io.disconnect();
            fire();
          }
        }, { threshold: 0.9, rootMargin: "0px 0px -10% 0px" });
        io.observe(el);
      } else {
        ScrollTrigger.create({ trigger: el, start, once: true, onEnter: fire });
      }
    });
  }

  function initHoverTextRotate() {
    document.querySelectorAll('[data-text="rotate"]').forEach((wrap) => {
      const texts = wrap.querySelectorAll(".text");
      if (texts.length < 2) return;

      const [first, second] = texts;
      const trigger = wrap.closest("a, button") || wrap;
      let isAnimating = false;

      gsap.set(first, { yPercent: 0 });
      gsap.set(second, { yPercent: 100 });

      trigger.addEventListener("mouseenter", () => {
        if (isAnimating) return;
        isAnimating = true;

        gsap.timeline({
          onComplete: () => {
            gsap.set(first, { yPercent: 0 });
            gsap.set(second, { yPercent: 100 });
            isAnimating = false;
          }
        })
          .to(first, { yPercent: -100, duration: 0.3, ease: "power1.out" }, 0)
          .to(second, { yPercent: 0, duration: 0.3, ease: "power1.out" }, 0);
      });
    });
  }

  function initStickyChapters() {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1025px)", () => {
      document.querySelectorAll("[data-chapter]").forEach((chapter) => {
        const stickyBox = chapter.querySelector(".chapter__info--sticky");
        if (!stickyBox) return;

        ScrollTrigger.create({
          trigger: chapter,
          start: "top top",
          end: "bottom bottom",
          pin: stickyBox
        });
      });
    });
  }

  function initSmoothAnchors() {
    document.querySelectorAll(".js-anchor").forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        const targetId = anchor.getAttribute("href");
        const targetEl = document.querySelector(targetId);
        if (!targetEl) return;

        e.preventDefault();
        if (lenis) lenis.scrollTo(targetEl, { offset: 0 });
        else targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  function initModal() {
    document.querySelectorAll("dialog").forEach((d) => d.setAttribute("data-lenis-prevent", ""));
    document.querySelectorAll("[data-open-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const modal = document.getElementById(btn.dataset.openModal);
        if (modal && typeof modal.showModal === "function") modal.showModal();
      });
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const modal = btn.closest("dialog");
        if (modal) modal.close();
      });
    });
  }

  function initPageLoader() {
    const body = document.body;
    body.classList.add("is-loaded");

    window.addEventListener("load", () => {
      const waitFonts = document.fonts ? document.fonts.ready : Promise.resolve();
      waitFonts.then(() => {
        ScrollTrigger.refresh();
        body.classList.add("is-complete");
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initSmoothScroll();
    initMarquee(50);
    initScrollAnimations();
    initHoverTextRotate();
    initStickyChapters();
    initSmoothAnchors();
    initModal();
    initPageLoader();
  });
})();
