/* АТП Слободянюк: мобільне меню і слайдер на головній (як на старому сайті: зміна кадру кожні 4 с). */
(function () {
  "use strict";

  // Мобільне меню
  var burger = document.querySelector(".burger");
  var mnav = document.getElementById("mnav");
  if (burger && mnav) {
    var setOpen = function (open) {
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Закрити меню" : "Відкрити меню");
      mnav.classList.toggle("is-open", open);
      mnav.hidden = !open;
      document.body.style.overflow = open ? "hidden" : "";
    };
    burger.addEventListener("click", function () {
      setOpen(burger.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && burger.getAttribute("aria-expanded") === "true") { setOpen(false); burger.focus(); }
    });
    window.matchMedia("(min-width: 1021px)").addEventListener("change", function (m) { if (m.matches) setOpen(false); });
  }

  // Слайдер
  var slider = document.querySelector("[data-slider]");
  if (slider) {
    var slides = slider.querySelectorAll("img");
    var dotsBox = slider.querySelector(".slider__dots");
    var pause = slider.querySelector(".slider__pause");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var current = 0, timer = null, playing = !reduce;
    var dots = [];

    var show = function (i) {
      slides[current].classList.remove("is-on");
      dots[current] && dots[current].setAttribute("aria-current", "false");
      current = (i + slides.length) % slides.length;
      slides[current].classList.add("is-on");
      dots[current] && dots[current].setAttribute("aria-current", "true");
    };
    var start = function () { stop(); timer = setInterval(function () { show(current + 1); }, 4000); };
    var stop = function () { if (timer) clearInterval(timer); timer = null; };
    var paintPause = function () {
      pause.setAttribute("aria-label", playing ? "Зупинити слайди" : "Запустити слайди");
      pause.innerHTML = playing
        ? '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1" fill="currentColor"/><rect x="9.5" y="2" width="3.5" height="12" rx="1" fill="currentColor"/></svg>'
        : '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 4 2.5z" fill="currentColor"/></svg>';
    };

    slides.forEach(function (img, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Слайд " + (i + 1) + " з " + slides.length);
      b.setAttribute("aria-current", i === 0 ? "true" : "false");
      b.addEventListener("click", function () { show(i); if (playing) start(); });
      dotsBox.appendChild(b);
      dots.push(b);
    });
    slides[0].classList.add("is-on");

    pause.addEventListener("click", function () {
      playing = !playing;
      playing ? start() : stop();
      paintPause();
    });
    paintPause();
    if (playing) start();

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else if (playing) start();
    });
  }
})();
