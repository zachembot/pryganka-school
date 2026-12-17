(function () {
  "use strict";

  const A11Y_KEY = "school_a11y_mode";
  const THEME_KEY = "school_theme";
  const DRAFT_KEY = "school_editor_draft_v1";

  let data = window.SCHOOL_DATA || {};
  (function checkPreviewDraft() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("preview") === "1") {
      try {
        const draft = localStorage.getItem(DRAFT_KEY);
        if (draft) {
          data = JSON.parse(draft);
          const banner = document.getElementById("preview-banner");
          if (banner) banner.hidden = false;
        }
      } catch (e) {
        // Если черновик повреждён, используем data.js
      }
    }
  })();

  // Безопасная вставка текста
  function setText(id, value, fallback = "") {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = value || fallback;
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function safeUrl(url, allowDataImage = false) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    if (raw.startsWith("#") || raw.startsWith("/") || !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)) {
      return raw;
    }
    const lower = raw.toLowerCase();
    if (lower.startsWith("http://") || lower.startsWith("https://") || lower.startsWith("mailto:") || lower.startsWith("tel:")) {
      return raw;
    }
    if (allowDataImage && lower.startsWith("data:image/")) {
      return raw;
    }
    return "";
  }

  function renderVideoHtml(rawUrl, title) {
    const url = safeUrl(rawUrl);
    if (!url) return "";

    // VK Видео: vk.com/video-123_456 или vkvideo.ru/video-123_456
    const vkMatch = url.match(/(?:vk\.com|vkvideo\.ru)\/video(-?\d+)_(\d+)/i);
    if (vkMatch) {
      const src = `https://vk.com/video_ext.php?oid=${vkMatch[1]}&id=${vkMatch[2]}`;
      return `<div class="video-wrap"><iframe src="${escapeHtml(src)}" title="${escapeHtml(title || "Видео")}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
    }

    // Rutube: rutube.ru/video/<id>/ или rutube.ru/shorts/<id>/
    const rutubeMatch = url.match(/rutube\.ru\/(?:video|shorts)\/([a-zA-Z0-9_-]+)/i);
    if (rutubeMatch) {
      const src = `https://rutube.ru/play/embed/${rutubeMatch[1]}/`;
      return `<div class="video-wrap"><iframe src="${escapeHtml(src)}" title="${escapeHtml(title || "Видео")}" allow="clipboard-write; autoplay; fullscreen" allowfullscreen loading="lazy"></iframe></div>`;
    }

    // YouTube: youtube.com/watch?v=..., youtu.be/..., youtube.com/shorts/...
    const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/i);
    if (ytMatch) {
      const src = `https://www.youtube.com/embed/${ytMatch[1]}`;
      return `<div class="video-wrap"><iframe src="${escapeHtml(src)}" title="${escapeHtml(title || "Видео")}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
    }

    // Прямой видеофайл (.mp4, .webm, .ogg)
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
      return `<div class="video-wrap"><video controls preload="metadata" src="${escapeHtml(url)}"></video></div>`;
    }

    return `<div style="margin-top: 10px;"><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-sm">Смотреть видео</a></div>`;
  }

  // 1. Версия для слабовидящих и тёмная тема
  function initTheme() {
    const btn = document.getElementById("theme-toggle");
    if (!btn) return;

    function syncThemeBtn() {
      const isDark = document.documentElement.classList.contains("dark-theme");
      btn.setAttribute("aria-pressed", isDark ? "true" : "false");
      btn.textContent = isDark ? "Светлая тема" : "Тёмная тема";
    }

    syncThemeBtn();

    btn.addEventListener("click", function () {
      const isDark = document.documentElement.classList.toggle("dark-theme");
      localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
      syncThemeBtn();
    });
  }

  function initMobileMenu() {
    const btn = document.getElementById("mobile-menu-toggle");
    const nav = document.getElementById("main-nav");
    const header = document.querySelector(".site-header");
    if (!btn || !nav) return;

    btn.addEventListener("click", function () {
      const open = nav.classList.toggle("is-open");
      if (header) header.classList.toggle("menu-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "Закрыть" : "Меню";
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        if (header) header.classList.remove("menu-open");
        btn.setAttribute("aria-expanded", "false");
        btn.textContent = "Меню";
      });
    });
  }

  function initAccessibility() {
    const btn = document.getElementById("a11y-toggle");
    if (!btn) return;

    function syncState() {
      const enabled = document.documentElement.classList.contains("a11y-mode");
      btn.setAttribute("aria-pressed", enabled ? "true" : "false");
      btn.textContent = enabled ? "Обычная версия" : "Версия для слабовидящих";
    }

    syncState();

    btn.addEventListener("click", function () {
      const enabled = document.documentElement.classList.toggle("a11y-mode");
      localStorage.setItem(A11Y_KEY, enabled ? "1" : "0");
      syncState();
    });
  }

  // 2. Шапка, Hero и Футер
  function renderSchoolInfo() {
    const school = data.school || {};
    const contacts = data.contacts || {};

    const fullName = school.name || "[НАЗВАНИЕ ШКОЛЫ]";
    const shortName = school.shortName || fullName;

    document.title = fullName;
    setText("header-short-name", shortName);
    setText("school-name", fullName);
    setText("school-tagline", school.tagline, "Школа, где каждый ученик важен.");
    setText("footer-school-name", shortName);
    setText("footer-year", String(new Date().getFullYear()));
    setText("footer-developer", contacts.developer, "[ИМЯ / НИК]");

    const heroMedia = document.getElementById("hero-media");
    if (heroMedia) {
      const heroSrc = safeUrl(school.heroImage, true);
      if (heroSrc) {
        heroMedia.innerHTML = `<img src="${escapeHtml(heroSrc)}" alt="Здание школы">`;
      } else {
        heroMedia.innerHTML = `
          <div class="media-placeholder">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6M9 11h.01M15 11h.01"></path>
            </svg>
            <strong>Фото здания школы</strong>
            <span>Добавьте ссылку на фотографию в редакторе (editor.html)</span>
          </div>
        `;
      }
    }
  }

  // 3. Таймер звонков в реальном времени
  function toMinutes(hhmm) {
    const parts = String(hhmm || "00:00").split(":");
    const h = parseInt(parts[0], 10) || 0;
    const m = parseInt(parts[1], 10) || 0;
    return h * 60 + m;
  }

  function formatCountdown(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const h = Math.floor(safe / 3600);
    const m = Math.floor((safe % 3600) / 60);
    const s = safe % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }

  function renderBellsList(activeIndex) {
    const list = document.getElementById("bells-list");
    const bells = Array.isArray(data.bells) ? data.bells : [];
    if (!list) return;

    list.innerHTML = bells
      .map((bell, idx) => {
        const activeClass = idx === activeIndex ? " is-active" : "";
        return `
          <li class="bell-item${activeClass}">
            <span>${escapeHtml(bell.number)} урок</span>
            <span class="bell-time">${escapeHtml(bell.start)} – ${escapeHtml(bell.end)}</span>
          </li>
        `;
      })
      .join("");
  }

  function updateBellTimer() {
    const bells = (Array.isArray(data.bells) ? [...data.bells] : []).sort(
      (a, b) => toMinutes(a.start) - toMinutes(b.start)
    );
    const statusEl = document.getElementById("timer-status");
    const headlineEl = document.getElementById("timer-headline");
    const subEl = document.getElementById("timer-sub");
    const clockEl = document.getElementById("timer-clock");
    const captionEl = document.getElementById("timer-caption");

    if (!statusEl || !headlineEl || !subEl || !clockEl || !captionEl) return;

    if (bells.length === 0) {
      statusEl.textContent = "Расписание звонков";
      headlineEl.textContent = "Звонки пока не заданы";
      subEl.textContent = "Добавьте время уроков в редакторе.";
      clockEl.textContent = "--:--";
      captionEl.textContent = "";
      renderBellsList(-1);
      return;
    }

    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 - вс, 6 - сб
    const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

    if (dayOfWeek === 0 || dayOfWeek === 6) {
      statusEl.textContent = "Выходной день";
      headlineEl.textContent = "Сегодня уроков нет";
      subEl.textContent = "Занятия возобновятся в понедельник в " + bells[0].start + ".";
      clockEl.textContent = "Отдых";
      captionEl.textContent = "суббота / воскресенье";
      renderBellsList(-1);
      return;
    }

    const firstStartSec = toMinutes(bells[0].start) * 60;
    const lastEndSec = toMinutes(bells[bells.length - 1].end) * 60;

    if (nowSec < firstStartSec) {
      statusEl.textContent = "До начала занятий";
      headlineEl.textContent = "Учебный день скоро начнётся";
      subEl.textContent = `Первый урок начнётся в ${bells[0].start}.`;
      clockEl.textContent = formatCountdown(firstStartSec - nowSec);
      captionEl.textContent = "до первого звонка";
      renderBellsList(-1);
      return;
    }

    if (nowSec >= lastEndSec) {
      statusEl.textContent = "Учебный день завершён";
      headlineEl.textContent = "Уроки на сегодня закончились";
      subEl.textContent = `Последний звонок прозвенел в ${bells[bells.length - 1].end}.`;
      clockEl.textContent = "До завтра";
      captionEl.textContent = "занятия окончены";
      renderBellsList(-1);
      return;
    }

    for (let i = 0; i < bells.length; i++) {
      const startSec = toMinutes(bells[i].start) * 60;
      const endSec = toMinutes(bells[i].end) * 60;

      if (nowSec >= startSec && nowSec < endSec) {
        statusEl.textContent = "Идёт занятие";
        headlineEl.textContent = `Сейчас ${bells[i].number}-й урок`;
        subEl.textContent = `Время урока: ${bells[i].start} – ${bells[i].end}.`;
        clockEl.textContent = formatCountdown(endSec - nowSec);
        captionEl.textContent = "до конца урока";
        renderBellsList(i);
        return;
      }

      if (i < bells.length - 1) {
        const nextStartSec = toMinutes(bells[i + 1].start) * 60;
        if (nowSec >= endSec && nowSec < nextStartSec) {
          statusEl.textContent = "Перемена";
          headlineEl.textContent = `Перемена перед ${bells[i + 1].number}-м уроком`;
          subEl.textContent = `Следующий урок начнётся в ${bells[i + 1].start}.`;
          clockEl.textContent = formatCountdown(nextStartSec - nowSec);
          captionEl.textContent = "до начала урока";
          renderBellsList(-1);
          return;
        }
      }
    }
  }

  // 4. Расписание уроков по классам и дням
  function initScheduleTabs() {
    const schedule = data.schedule || {};
    const classes = Array.isArray(schedule.classes) ? schedule.classes : [];
    const days = Array.isArray(schedule.days) ? schedule.days : [];
    const lessonsMap = schedule.lessons || {};
    const bells = Array.isArray(data.bells) ? data.bells : [];

    const classTabsEl = document.getElementById("class-tabs");
    const dayTabsEl = document.getElementById("day-tabs");
    const lessonsListEl = document.getElementById("lessons-list");

    if (!classTabsEl || !dayTabsEl || !lessonsListEl) return;

    if (classes.length === 0 || days.length === 0) {
      lessonsListEl.innerHTML = `<li class="lesson-row"><span></span><span class="lesson-name">Расписание пока не заполнено</span><span></span></li>`;
      return;
    }

    const weekdayIndex = new Date().getDay(); // 1..5
    const defaultDay = weekdayIndex >= 1 && weekdayIndex <= days.length ? days[weekdayIndex - 1] : days[0];

    let selectedClass = classes[0];
    let selectedDay = defaultDay;

    function renderLessons() {
      const classSchedule = lessonsMap[selectedClass] || {};
      const dayLessons = Array.isArray(classSchedule[selectedDay]) ? classSchedule[selectedDay] : [];

      if (dayLessons.length === 0) {
        lessonsListEl.innerHTML = `
          <li class="lesson-row">
            <span class="lesson-num">—</span>
            <span class="lesson-name">На этот день уроки не указаны</span>
            <span class="lesson-time"></span>
          </li>
        `;
        return;
      }

      lessonsListEl.innerHTML = dayLessons
        .map((subject, idx) => {
          const bell = bells[idx];
          const timeText = bell ? `${bell.start} – ${bell.end}` : "";
          return `
            <li class="lesson-row">
              <span class="lesson-num">${idx + 1}</span>
              <span class="lesson-name">${escapeHtml(subject)}</span>
              <span class="lesson-time">${escapeHtml(timeText)}</span>
            </li>
          `;
        })
        .join("");
    }

    function renderTabs() {
      classTabsEl.innerHTML = classes
        .map(
          (cls) => `
          <button
            type="button"
            class="tab-btn"
            role="tab"
            aria-selected="${cls === selectedClass ? "true" : "false"}"
            data-class="${escapeHtml(cls)}"
          >${escapeHtml(cls)}</button>
        `
        )
        .join("");

      dayTabsEl.innerHTML = days
        .map(
          (day) => `
          <button
            type="button"
            class="tab-btn"
            role="tab"
            aria-selected="${day === selectedDay ? "true" : "false"}"
            data-day="${escapeHtml(day)}"
          >${escapeHtml(day)}</button>
        `
        )
        .join("");
    }

    classTabsEl.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-class]");
      if (!btn) return;
      selectedClass = btn.getAttribute("data-class");
      renderTabs();
      renderLessons();
    });

    dayTabsEl.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-day]");
      if (!btn) return;
      selectedDay = btn.getAttribute("data-day");
      renderTabs();
      renderLessons();
    });

    renderTabs();
    renderLessons();
  }

  // 5. Новости
  function formatDateRu(isoDate) {
    if (!isoDate) return "";
    const date = new Date(isoDate + "T00:00:00");
    if (Number.isNaN(date.getTime())) return isoDate;
    return date.toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  function getTagClass(tag) {
    if (tag === "Олимпиада") return "tag-olympiad";
    if (tag === "Событие") return "tag-event";
    if (tag === "Объявление") return "tag-announcement";
    return "tag-custom";
  }

  function renderNews() {
    const grid = document.getElementById("news-grid");
    const filtersEl = document.getElementById("news-filters");
    const items = Array.isArray(data.news) ? data.news : [];
    if (!grid) return;

    const configuredTags = Array.isArray(data.newsTags) && data.newsTags.length
      ? data.newsTags
      : ["Объявление", "Событие", "Олимпиада"];
    const uniqueTags = [];
    configuredTags.forEach((t) => {
      if (t && !uniqueTags.includes(t)) uniqueTags.push(t);
    });
    const filterTags = ["Все", ...uniqueTags];
    let activeTag = "Все";

    function drawNews() {
      const filtered = activeTag === "Все" ? items : items.filter((item) => (item.tag || "Объявление") === activeTag);

      if (filtered.length === 0) {
        grid.innerHTML = `<p class="section-desc">В этой категории пока нет записей.</p>`;
        return;
      }

      grid.innerHTML = filtered
        .map((item) => {
          const imgSrc = safeUrl(item.image, true);
          const media = imgSrc
            ? `<div class="news-thumb"><img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.title)}"></div>`
            : "";
          return `
          <article class="card card-hover news-card">
            ${media}
            <div class="news-body">
              <div class="news-meta">
                <span class="tag ${getTagClass(item.tag)}">${escapeHtml(item.tag || "Объявление")}</span>
                <time datetime="${escapeHtml(item.date)}">${escapeHtml(formatDateRu(item.date))}</time>
              </div>
              <h3 class="news-title">${escapeHtml(item.title)}</h3>
              <p class="news-text">${escapeHtml(item.text)}</p>
              ${renderVideoHtml(item.video, item.title)}
            </div>
          </article>
        `;
        })
        .join("");
    }

    if (filtersEl) {
      function drawFilters() {
        filtersEl.innerHTML = filterTags
          .map(
            (tag) => `
            <button
              type="button"
              class="tab-btn"
              role="tab"
              aria-selected="${tag === activeTag ? "true" : "false"}"
              data-news-filter="${escapeHtml(tag)}"
            >${escapeHtml(tag)}</button>
          `
          )
          .join("");
      }

      filtersEl.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-news-filter]");
        if (!btn) return;
        activeTag = btn.getAttribute("data-news-filter");
        drawFilters();
        drawNews();
      });

      drawFilters();
    }

    drawNews();
  }

  // 6. Проекты учеников
  function renderProjects() {
    const grid = document.getElementById("projects-grid");
    const items = Array.isArray(data.projects) ? data.projects : [];
    if (!grid) return;

    if (items.length === 0) {
      grid.innerHTML = `<p class="section-desc">Проекты скоро появятся.</p>`;
      return;
    }

    grid.innerHTML = items
      .map((proj) => {
        const imgSrc = safeUrl(proj.image, true);
        const media = imgSrc
          ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(proj.title)}">`
          : `
            <div class="media-placeholder">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                <path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.5-.8L12 3z"></path>
              </svg>
              <span>Фото проекта</span>
            </div>
          `;

        return `
          <article class="card card-hover project-card">
            <div class="project-thumb">${media}</div>
            <div class="project-body">
              <div class="project-author">${escapeHtml(proj.author)}</div>
              <h3 class="news-title">${escapeHtml(proj.title)}</h3>
              <p class="news-text">${escapeHtml(proj.description)}</p>
              ${renderVideoHtml(proj.video, proj.title)}
            </div>
          </article>
        `;
      })
      .join("");
  }

  // 7. Педагогический коллектив
  function renderTeachers() {
    const grid = document.getElementById("teachers-grid");
    const items = Array.isArray(data.teachers) ? data.teachers : [];
    if (!grid) return;

    if (items.length === 0) {
      grid.innerHTML = `<p class="section-desc">Информация о педагогах скоро появится.</p>`;
      return;
    }

    grid.innerHTML = items
      .map((t) => {
        const imgSrc = safeUrl(t.image, true);
        const photo = imgSrc
          ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(t.name)}">`
          : `
            <div class="media-placeholder">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                <circle cx="12" cy="8" r="4"></circle>
                <path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6"></path>
              </svg>
              <span>Фото педагога</span>
            </div>
          `;
        return `
          <article class="card card-hover teacher-card">
            <div class="teacher-photo">${photo}</div>
            <div>
              <h3 class="news-title">${escapeHtml(t.name)}</h3>
              <div class="teacher-role">${escapeHtml(t.role)}</div>
              ${t.experience ? `<div class="teacher-exp">${escapeHtml(t.experience)}</div>` : ""}
            </div>
          </article>
        `;
      })
      .join("");
  }

  // 8. Документы и Госвеб
  function renderDocuments() {
    const list = document.getElementById("docs-list");
    const items = Array.isArray(data.documents) ? data.documents : [];
    const school = data.school || {};

    if (list) {
      list.innerHTML = items
        .map(
          (doc) => `
          <a href="${escapeHtml(safeUrl(doc.url) || "#")}" class="doc-item" target="_blank" rel="noopener noreferrer">
            <div class="doc-info">
              <span class="doc-title">${escapeHtml(doc.title)}</span>
              ${doc.note ? `<span class="doc-note">${escapeHtml(doc.note)}</span>` : ""}
            </div>
            <span class="btn btn-soft btn-sm">Открыть</span>
          </a>
        `
        )
        .join("");
    }

    const goswebLink = document.getElementById("gosweb-link");
    if (goswebLink) {
      goswebLink.href = safeUrl(school.goswebUrl) || "https://gosuslugi.ru";
    }
  }

  // 8. Контакты
  function renderContacts() {
    const c = data.contacts || {};
    setText("contact-address", c.address, "[АДРЕС]");
    setText("contact-map-note", c.mapNote, "Школа расположена в центре села.");

    const phoneEl = document.getElementById("contact-phone");
    if (phoneEl) {
      const phoneVal = c.phone || "[ТЕЛЕФОН]";
      phoneEl.textContent = phoneVal;
      phoneEl.href = c.phone ? "tel:" + c.phone.replace(/[^\d+]/g, "") : "#";
    }

    const emailEl = document.getElementById("contact-email");
    if (emailEl) {
      const emailVal = c.email || "[EMAIL]";
      emailEl.textContent = emailVal;
      emailEl.href = c.email ? "mailto:" + c.email : "#";
    }

    const socialEl = document.getElementById("social-links");
    if (socialEl) {
      const links = [];
      const vkUrl = safeUrl(c.vk);
      const tgUrl = safeUrl(c.telegram);
      if (vkUrl) {
        links.push(`<a href="${escapeHtml(vkUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm">ВКонтакте</a>`);
      }
      if (tgUrl) {
        links.push(`<a href="${escapeHtml(tgUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm">Telegram</a>`);
      }
      socialEl.innerHTML = links.join("");
    }

    const mapContainer = document.getElementById("map-container");
    if (mapContainer) {
      const addressQuery = c.address || "Алтайский край, Крутихинский район, село Прыганка, Крутихинская улица, 1";
      const yandexUrl = `https://yandex.ru/maps/?text=${encodeURIComponent(addressQuery)}`;

      mapContainer.innerHTML = `
        <div style="margin: 12px 0 14px;">
          <a href="${yandexUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">
            Открыть школу на Яндекс Картах
          </a>
        </div>
      `;
    }
  }

  // Запуск
  initTheme();
  initMobileMenu();
  initAccessibility();
  renderSchoolInfo();
  updateBellTimer();
  setInterval(updateBellTimer, 1000);
  initScheduleTabs();
  renderNews();
  renderProjects();
  renderTeachers();
  renderDocuments();
  renderContacts();
})();
