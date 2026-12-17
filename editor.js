(function () {
  "use strict";

  const DRAFT_KEY = "school_editor_draft_v1";
  const BASE_KEY = "school_editor_base_v1";
  const THEME_KEY = "school_theme";
  const DEFAULT_DAYS = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница"];
  const DEFAULT_NEWS_TAGS = ["Объявление", "Событие", "Олимпиада"];

  function initTheme() {
    const btn = document.getElementById("editor-theme-toggle");
    if (!btn) return;
    function sync() {
      const isDark = document.documentElement.classList.contains("dark-theme");
      btn.textContent = isDark ? "Светлая тема" : "Тёмная тема";
    }
    sync();
    btn.onclick = function () {
      const isDark = document.documentElement.classList.toggle("dark-theme");
      localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
      sync();
    };
  }

  function compressImageFile(file, onDone) {
    const reader = new FileReader();
    reader.onload = function () {
      const img = new Image();
      img.onload = function () {
        const maxW = 1200;
        let w = img.width;
        let h = img.height;
        if (w > maxW) {
          h = Math.round((h * maxW) / w);
          w = maxW;
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        onDone(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = function () {
        setStatus("Не удалось загрузить это изображение.", true);
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  }

  function renderPhotoPreview(boxEl, src) {
    if (!boxEl) return;
    if (src) {
      boxEl.hidden = false;
      boxEl.innerHTML = `<img src="${escapeHtml(src)}" alt="Предпросмотр"><span>Фото добавлено</span>`;
    } else {
      boxEl.hidden = true;
      boxEl.innerHTML = "";
    }
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj || {}));
  }

  function normalizeData(raw) {
    const d = deepClone(raw);
    d.school = d.school || {};
    d.bells = Array.isArray(d.bells) ? d.bells : [];
    d.schedule = d.schedule || {};
    d.schedule.classes = Array.isArray(d.schedule.classes) ? d.schedule.classes : ["5 класс"];
    d.schedule.days = Array.isArray(d.schedule.days) && d.schedule.days.length ? d.schedule.days : [...DEFAULT_DAYS];
    d.schedule.lessons = d.schedule.lessons || {};
    d.newsTags = Array.isArray(d.newsTags) && d.newsTags.length ? d.newsTags : [...DEFAULT_NEWS_TAGS];
    d.news = Array.isArray(d.news) ? d.news : [];
    d.projects = Array.isArray(d.projects) ? d.projects : [];
    d.teachers = Array.isArray(d.teachers) ? d.teachers : [];
    d.documents = Array.isArray(d.documents) ? d.documents : [];
    d.contacts = d.contacts || {};
    return d;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const baseData = normalizeData(window.SCHOOL_DATA);
  let state = baseData;
  let currentClass = state.schedule.classes[0] || "";
  let currentDay = state.schedule.days[0] || DEFAULT_DAYS[0];

  const statusEl = document.getElementById("editor-status");

  function setStatus(text, isError) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.style.color = isError ? "var(--danger)" : "var(--success)";
  }

  function saveDraft() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(state));
      setStatus("Черновик сохранён в браузере", false);
    } catch (e) {
      setStatus("Не удалось сохранить черновик в браузере", true);
    }
  }

  function loadInitialState() {
    const currentBaseStr = JSON.stringify(window.SCHOOL_DATA || {});
    const savedBaseStr = localStorage.getItem(BASE_KEY);

    if (savedBaseStr !== currentBaseStr) {
      localStorage.setItem(BASE_KEY, currentBaseStr);
      localStorage.removeItem(DRAFT_KEY);
    }

    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        state = normalizeData(JSON.parse(saved));
        currentClass = state.schedule.classes[0] || "";
        currentDay = state.schedule.days[0] || DEFAULT_DAYS[0];
        setStatus("Восстановлен несохранённый черновик", false);
        return;
      }
    } catch (e) {
      // Игнорируем повреждённый черновик
    }
    state = normalizeData(window.SCHOOL_DATA);
    currentClass = state.schedule.classes[0] || "";
    currentDay = state.schedule.days[0] || DEFAULT_DAYS[0];
    setStatus("Загружены текущие данные сайта", false);
  }

  // 1. Основные поля и контакты
  function bindStaticInputs() {
    const mappings = [
      ["ed-school-name", () => state.school.name, (v) => (state.school.name = v)],
      ["ed-school-short", () => state.school.shortName, (v) => (state.school.shortName = v)],
      ["ed-school-gosweb", () => state.school.goswebUrl, (v) => (state.school.goswebUrl = v)],
      ["ed-school-tagline", () => state.school.tagline, (v) => (state.school.tagline = v)],
      ["ed-contact-address", () => state.contacts.address, (v) => (state.contacts.address = v)],
      ["ed-contact-phone", () => state.contacts.phone, (v) => (state.contacts.phone = v)],
      ["ed-contact-email", () => state.contacts.email, (v) => (state.contacts.email = v)],
      ["ed-contact-vk", () => state.contacts.vk, (v) => (state.contacts.vk = v)],
      ["ed-contact-tg", () => state.contacts.telegram, (v) => (state.contacts.telegram = v)],
      ["ed-contact-map", () => state.contacts.mapNote, (v) => (state.contacts.mapNote = v)]
    ];

    mappings.forEach(([id, getter, setter]) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = getter() || "";
      el.oninput = function () {
        setter(el.value);
        saveDraft();
      };
    });

    // Фото здания школы
    const heroInput = document.getElementById("ed-school-hero");
    const heroFile = document.getElementById("ed-school-hero-file");
    const heroClear = document.getElementById("ed-school-hero-clear");
    const heroPreview = document.getElementById("ed-school-hero-preview");

    if (heroInput) {
      heroInput.value = state.school.heroImage || "";
      renderPhotoPreview(heroPreview, state.school.heroImage);
      heroInput.oninput = function () {
        state.school.heroImage = heroInput.value;
        renderPhotoPreview(heroPreview, heroInput.value);
        saveDraft();
      };
    }
    if (heroFile) {
      heroFile.onchange = function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        compressImageFile(file, (dataUrl) => {
          state.school.heroImage = dataUrl;
          if (heroInput) heroInput.value = dataUrl;
          renderPhotoPreview(heroPreview, dataUrl);
          saveDraft();
        });
        e.target.value = "";
      };
    }
    if (heroClear) {
      heroClear.onclick = function () {
        state.school.heroImage = "";
        if (heroInput) heroInput.value = "";
        renderPhotoPreview(heroPreview, "");
        saveDraft();
      };
    }
  }

  // 2. Звонки
  function renderBellsEditor() {
    const container = document.getElementById("ed-bells-list");
    if (!container) return;

    container.innerHTML = state.bells
      .map(
        (bell, idx) => `
        <div class="item-box">
          <div class="bell-editor-row">
            <div class="field">
              <label>Урок №</label>
              <input type="number" min="1" max="15" value="${escapeHtml(bell.number)}" data-bell-num="${idx}">
            </div>
            <div class="field">
              <label>Начало</label>
              <input type="time" value="${escapeHtml(bell.start)}" data-bell-start="${idx}">
            </div>
            <div class="field">
              <label>Конец</label>
              <input type="time" value="${escapeHtml(bell.end)}" data-bell-end="${idx}">
            </div>
            <button type="button" class="btn btn-danger btn-sm" data-bell-del="${idx}">Удалить</button>
          </div>
        </div>
      `
      )
      .join("");

    container.querySelectorAll("[data-bell-num]").forEach((el) => {
      el.oninput = () => {
        const idx = Number(el.getAttribute("data-bell-num"));
        state.bells[idx].number = Number(el.value) || idx + 1;
        saveDraft();
      };
    });

    container.querySelectorAll("[data-bell-start]").forEach((el) => {
      el.oninput = () => {
        const idx = Number(el.getAttribute("data-bell-start"));
        state.bells[idx].start = el.value;
        saveDraft();
      };
    });

    container.querySelectorAll("[data-bell-end]").forEach((el) => {
      el.oninput = () => {
        const idx = Number(el.getAttribute("data-bell-end"));
        state.bells[idx].end = el.value;
        saveDraft();
      };
    });

    container.querySelectorAll("[data-bell-del]").forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.getAttribute("data-bell-del"));
        state.bells.splice(idx, 1);
        saveDraft();
        renderBellsEditor();
      };
    });
  }

  // 3. Расписание уроков
  function renderScheduleSelectors() {
    const classSel = document.getElementById("ed-class-select");
    const daySel = document.getElementById("ed-day-select");
    if (!classSel || !daySel) return;

    if (!state.schedule.classes.includes(currentClass)) {
      currentClass = state.schedule.classes[0] || "";
    }
    if (!state.schedule.days.includes(currentDay)) {
      currentDay = state.schedule.days[0] || DEFAULT_DAYS[0];
    }

    classSel.innerHTML = state.schedule.classes
      .map((c) => `<option value="${escapeHtml(c)}" ${c === currentClass ? "selected" : ""}>${escapeHtml(c)}</option>`)
      .join("");

    daySel.innerHTML = state.schedule.days
      .map((d) => `<option value="${escapeHtml(d)}" ${d === currentDay ? "selected" : ""}>${escapeHtml(d)}</option>`)
      .join("");

    classSel.onchange = () => {
      currentClass = classSel.value;
      renderLessonsEditor();
    };

    daySel.onchange = () => {
      currentDay = daySel.value;
      renderLessonsEditor();
    };
  }

  function ensureLessonsArray() {
    if (!currentClass || !currentDay) return [];
    if (!state.schedule.lessons[currentClass]) {
      state.schedule.lessons[currentClass] = {};
    }
    if (!Array.isArray(state.schedule.lessons[currentClass][currentDay])) {
      state.schedule.lessons[currentClass][currentDay] = [];
    }
    return state.schedule.lessons[currentClass][currentDay];
  }

  function renderLessonsEditor() {
    const container = document.getElementById("ed-lessons-list");
    if (!container) return;

    if (!currentClass) {
      container.innerHTML = `<p class="editor-hint">Сначала добавьте хотя бы один класс.</p>`;
      return;
    }

    const lessons = ensureLessonsArray();
    if (lessons.length === 0) {
      container.innerHTML = `<p class="editor-hint">На этот день уроков пока нет. Нажмите «+ Добавить урок».</p>`;
      return;
    }

    container.innerHTML = lessons
      .map(
        (subj, idx) => `
        <div class="lesson-editor-row">
          <div class="lesson-editor-index">${idx + 1}.</div>
          <div class="field">
            <input type="text" value="${escapeHtml(subj)}" placeholder="Название предмета" data-lesson-idx="${idx}">
          </div>
          <button type="button" class="btn btn-danger btn-sm" data-lesson-del="${idx}">Удалить</button>
        </div>
      `
      )
      .join("");

    container.querySelectorAll("[data-lesson-idx]").forEach((el) => {
      el.oninput = () => {
        const idx = Number(el.getAttribute("data-lesson-idx"));
        lessons[idx] = el.value;
        saveDraft();
      };
    });

    container.querySelectorAll("[data-lesson-del]").forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.getAttribute("data-lesson-del"));
        lessons.splice(idx, 1);
        saveDraft();
        renderLessonsEditor();
      };
    });
  }

  // 4. Новости и темы новостей
  function renderNewsTagsEditor() {
    const container = document.getElementById("ed-news-tags-list");
    if (!container) return;

    container.innerHTML = state.newsTags
      .map(
        (tag, idx) => `
        <span class="btn btn-sm" style="cursor: default;">
          <span>${escapeHtml(tag)}</span>
          <button
            type="button"
            aria-label="Удалить тему ${escapeHtml(tag)}"
            data-tag-del="${idx}"
            style="border: 0; background: transparent; color: var(--danger); font-weight: 700; cursor: pointer; padding: 0 2px;"
          >×</button>
        </span>
      `
      )
      .join("");

    container.querySelectorAll("[data-tag-del]").forEach((el) => {
      el.onclick = () => {
        if (state.newsTags.length <= 1) {
          setStatus("Должна остаться хотя бы одна тема новостей.", true);
          return;
        }
        const idx = Number(el.getAttribute("data-tag-del"));
        state.newsTags.splice(idx, 1);
        saveDraft();
        renderNewsTagsEditor();
        renderNewsEditor();
      };
    });
  }

  function renderNewsEditor() {
    const container = document.getElementById("ed-news-list");
    if (!container) return;

    container.innerHTML = state.news
      .map((item, idx) => {
        const optionsList = [...state.newsTags];
        if (item.tag && !optionsList.includes(item.tag)) {
          optionsList.push(item.tag);
        }
        const optionsHtml = optionsList
          .map(
            (tag) =>
              `<option value="${escapeHtml(tag)}" ${item.tag === tag ? "selected" : ""}>${escapeHtml(tag)}</option>`
          )
          .join("");

        return `
        <div class="item-box">
          <div class="item-box-head">
            <strong>Новость #${idx + 1}</strong>
            <button type="button" class="btn btn-danger btn-sm" data-news-del="${idx}">Удалить</button>
          </div>
          <div class="form-grid">
            <div class="field">
              <label>Дата</label>
              <input type="date" value="${escapeHtml(item.date)}" data-news-field="date" data-idx="${idx}">
            </div>
            <div class="field">
              <label>Тема</label>
              <select data-news-field="tag" data-idx="${idx}">
                ${optionsHtml}
              </select>
            </div>
            <div class="field field-full">
              <label>Заголовок</label>
              <input type="text" value="${escapeHtml(item.title)}" data-news-field="title" data-idx="${idx}">
            </div>
            <div class="field field-full">
              <label>Текст</label>
              <textarea data-news-field="text" data-idx="${idx}">${escapeHtml(item.text)}</textarea>
            </div>
            <div class="field field-full">
              <label>Фотография к новости (необязательно)</label>
              <div class="photo-control">
                <div class="photo-control-row">
                  <input type="text" value="${escapeHtml(item.image || "")}" placeholder="Ссылка на фото или выберите файл с компьютера" data-news-field="image" data-idx="${idx}">
                  <label class="btn btn-soft btn-sm" style="margin: 0;">
                    Выбрать фото
                    <input type="file" accept="image/*" hidden data-news-file="${idx}">
                  </label>
                  <button type="button" class="btn btn-danger btn-sm" data-news-clear-img="${idx}">Удалить фото</button>
                </div>
                <div class="photo-preview-box" data-news-preview="${idx}" ${item.image ? "" : "hidden"}>
                  ${item.image ? `<img src="${escapeHtml(item.image)}" alt="Предпросмотр"><span>Фото добавлено</span>` : ""}
                </div>
              </div>
            </div>
            <div class="field field-full">
              <label>Видео (необязательно: ссылка на VK, Rutube, YouTube или путь к .mp4)</label>
              <input type="text" value="${escapeHtml(item.video || "")}" placeholder="Например: https://vk.com/video-123_456 или https://rutube.ru/video/..." data-news-field="video" data-idx="${idx}">
            </div>
          </div>
        </div>
      `;
      })
      .join("");

    container.querySelectorAll("[data-news-field]").forEach((el) => {
      const handler = () => {
        const idx = Number(el.getAttribute("data-idx"));
        const field = el.getAttribute("data-news-field");
        state.news[idx][field] = el.value;
        if (field === "image") {
          const prev = container.querySelector(`[data-news-preview="${idx}"]`);
          renderPhotoPreview(prev, el.value);
        }
        saveDraft();
      };
      el.oninput = handler;
      el.onchange = handler;
    });

    container.querySelectorAll("[data-news-file]").forEach((el) => {
      el.onchange = (e) => {
        const idx = Number(el.getAttribute("data-news-file"));
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        compressImageFile(file, (dataUrl) => {
          state.news[idx].image = dataUrl;
          saveDraft();
          renderNewsEditor();
        });
        e.target.value = "";
      };
    });

    container.querySelectorAll("[data-news-clear-img]").forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.getAttribute("data-news-clear-img"));
        state.news[idx].image = "";
        saveDraft();
        renderNewsEditor();
      };
    });

    container.querySelectorAll("[data-news-del]").forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.getAttribute("data-news-del"));
        state.news.splice(idx, 1);
        saveDraft();
        renderNewsEditor();
      };
    });
  }

  // 5. Проекты
  function renderProjectsEditor() {
    const container = document.getElementById("ed-projects-list");
    if (!container) return;

    container.innerHTML = state.projects
      .map(
        (proj, idx) => `
        <div class="item-box">
          <div class="item-box-head">
            <strong>Проект #${idx + 1}</strong>
            <button type="button" class="btn btn-danger btn-sm" data-proj-del="${idx}">Удалить</button>
          </div>
          <div class="form-grid">
            <div class="field">
              <label>Название проекта</label>
              <input type="text" value="${escapeHtml(proj.title)}" data-proj-field="title" data-idx="${idx}">
            </div>
            <div class="field">
              <label>Автор (и класс)</label>
              <input type="text" value="${escapeHtml(proj.author)}" data-proj-field="author" data-idx="${idx}">
            </div>
            <div class="field field-full">
              <label>Описание</label>
              <textarea data-proj-field="description" data-idx="${idx}">${escapeHtml(proj.description)}</textarea>
            </div>
            <div class="field field-full">
              <label>Фотография проекта (необязательно)</label>
              <div class="photo-control">
                <div class="photo-control-row">
                  <input type="text" value="${escapeHtml(proj.image || "")}" placeholder="Ссылка на фото или выберите файл с компьютера" data-proj-field="image" data-idx="${idx}">
                  <label class="btn btn-soft btn-sm" style="margin: 0;">
                    Выбрать фото
                    <input type="file" accept="image/*" hidden data-proj-file="${idx}">
                  </label>
                  <button type="button" class="btn btn-danger btn-sm" data-proj-clear-img="${idx}">Удалить фото</button>
                </div>
                <div class="photo-preview-box" data-proj-preview="${idx}" ${proj.image ? "" : "hidden"}>
                  ${proj.image ? `<img src="${escapeHtml(proj.image)}" alt="Предпросмотр"><span>Фото добавлено</span>` : ""}
                </div>
              </div>
            </div>
            <div class="field field-full">
              <label>Видео (необязательно: ссылка на VK, Rutube, YouTube или путь к .mp4)</label>
              <input type="text" value="${escapeHtml(proj.video || "")}" placeholder="Например: https://vk.com/video-123_456 или https://rutube.ru/video/..." data-proj-field="video" data-idx="${idx}">
            </div>
          </div>
        </div>
      `
      )
      .join("");

    container.querySelectorAll("[data-proj-field]").forEach((el) => {
      el.oninput = () => {
        const idx = Number(el.getAttribute("data-idx"));
        const field = el.getAttribute("data-proj-field");
        state.projects[idx][field] = el.value;
        if (field === "image") {
          const prev = container.querySelector(`[data-proj-preview="${idx}"]`);
          renderPhotoPreview(prev, el.value);
        }
        saveDraft();
      };
    });

    container.querySelectorAll("[data-proj-file]").forEach((el) => {
      el.onchange = (e) => {
        const idx = Number(el.getAttribute("data-proj-file"));
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        compressImageFile(file, (dataUrl) => {
          state.projects[idx].image = dataUrl;
          saveDraft();
          renderProjectsEditor();
        });
        e.target.value = "";
      };
    });

    container.querySelectorAll("[data-proj-clear-img]").forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.getAttribute("data-proj-clear-img"));
        state.projects[idx].image = "";
        saveDraft();
        renderProjectsEditor();
      };
    });

    container.querySelectorAll("[data-proj-del]").forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.getAttribute("data-proj-del"));
        state.projects.splice(idx, 1);
        saveDraft();
        renderProjectsEditor();
      };
    });
  }

  // 6. Педагоги
  function renderTeachersEditor() {
    const container = document.getElementById("ed-teachers-list");
    if (!container) return;

    container.innerHTML = state.teachers
      .map(
        (t, idx) => `
        <div class="item-box">
          <div class="item-box-head">
            <strong>Педагог #${idx + 1}</strong>
            <button type="button" class="btn btn-danger btn-sm" data-teacher-del="${idx}">Удалить</button>
          </div>
          <div class="form-grid">
            <div class="field field-full">
              <label>ФИО</label>
              <input type="text" value="${escapeHtml(t.name)}" data-teacher-field="name" data-idx="${idx}">
            </div>
            <div class="field">
              <label>Должность / предмет</label>
              <input type="text" value="${escapeHtml(t.role)}" data-teacher-field="role" data-idx="${idx}">
            </div>
            <div class="field">
              <label>Стаж или категория</label>
              <input type="text" value="${escapeHtml(t.experience || "")}" data-teacher-field="experience" data-idx="${idx}">
            </div>
            <div class="field field-full">
              <label>Фотография (необязательно)</label>
              <div class="photo-control">
                <div class="photo-control-row">
                  <input type="text" value="${escapeHtml(t.image || "")}" placeholder="Ссылка на фото или выберите файл с компьютера" data-teacher-field="image" data-idx="${idx}">
                  <label class="btn btn-soft btn-sm" style="margin: 0;">
                    Выбрать фото
                    <input type="file" accept="image/*" hidden data-teacher-file="${idx}">
                  </label>
                  <button type="button" class="btn btn-danger btn-sm" data-teacher-clear-img="${idx}">Удалить фото</button>
                </div>
                <div class="photo-preview-box" data-teacher-preview="${idx}" ${t.image ? "" : "hidden"}>
                  ${t.image ? `<img src="${escapeHtml(t.image)}" alt="Предпросмотр"><span>Фото добавлено</span>` : ""}
                </div>
              </div>
            </div>
          </div>
        </div>
      `
      )
      .join("");

    container.querySelectorAll("[data-teacher-field]").forEach((el) => {
      el.oninput = () => {
        const idx = Number(el.getAttribute("data-idx"));
        const field = el.getAttribute("data-teacher-field");
        state.teachers[idx][field] = el.value;
        if (field === "image") {
          const prev = container.querySelector(`[data-teacher-preview="${idx}"]`);
          renderPhotoPreview(prev, el.value);
        }
        saveDraft();
      };
    });

    container.querySelectorAll("[data-teacher-file]").forEach((el) => {
      el.onchange = (e) => {
        const idx = Number(el.getAttribute("data-teacher-file"));
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        compressImageFile(file, (dataUrl) => {
          state.teachers[idx].image = dataUrl;
          saveDraft();
          renderTeachersEditor();
        });
        e.target.value = "";
      };
    });

    container.querySelectorAll("[data-teacher-clear-img]").forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.getAttribute("data-teacher-clear-img"));
        state.teachers[idx].image = "";
        saveDraft();
        renderTeachersEditor();
      };
    });

    container.querySelectorAll("[data-teacher-del]").forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.getAttribute("data-teacher-del"));
        state.teachers.splice(idx, 1);
        saveDraft();
        renderTeachersEditor();
      };
    });
  }

  // 7. Документы
  function renderDocsEditor() {
    const container = document.getElementById("ed-docs-list");
    if (!container) return;

    container.innerHTML = state.documents
      .map(
        (doc, idx) => `
        <div class="item-box">
          <div class="item-box-head">
            <strong>Документ #${idx + 1}</strong>
            <button type="button" class="btn btn-danger btn-sm" data-doc-del="${idx}">Удалить</button>
          </div>
          <div class="form-grid">
            <div class="field field-full">
              <label>Название документа</label>
              <input type="text" value="${escapeHtml(doc.title)}" data-doc-field="title" data-idx="${idx}">
            </div>
            <div class="field">
              <label>Короткая пометка</label>
              <input type="text" value="${escapeHtml(doc.note)}" data-doc-field="note" data-idx="${idx}">
            </div>
            <div class="field">
              <label>Ссылка на файл (например, docs/ustav.pdf)</label>
              <input type="text" value="${escapeHtml(doc.url)}" data-doc-field="url" data-idx="${idx}">
            </div>
          </div>
        </div>
      `
      )
      .join("");

    container.querySelectorAll("[data-doc-field]").forEach((el) => {
      el.oninput = () => {
        const idx = Number(el.getAttribute("data-idx"));
        const field = el.getAttribute("data-doc-field");
        state.documents[idx][field] = el.value;
        saveDraft();
      };
    });

    container.querySelectorAll("[data-doc-del]").forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.getAttribute("data-doc-del"));
        state.documents.splice(idx, 1);
        saveDraft();
        renderDocsEditor();
      };
    });
  }

  function renderAll() {
    bindStaticInputs();
    renderBellsEditor();
    renderScheduleSelectors();
    renderLessonsEditor();
    renderNewsTagsEditor();
    renderNewsEditor();
    renderProjectsEditor();
    renderTeachersEditor();
    renderDocsEditor();
  }

  // Кнопки добавления
  document.getElementById("add-bell-btn").onclick = () => {
    const nextNum = state.bells.length + 1;
    state.bells.push({ number: nextNum, start: "14:20", end: "15:05" });
    saveDraft();
    renderBellsEditor();
  };

  document.getElementById("add-class-btn").onclick = () => {
    const name = window.prompt("Введите название нового класса (например: 10 класс):");
    if (!name || !name.trim()) return;
    const clean = name.trim();
    if (!state.schedule.classes.includes(clean)) {
      state.schedule.classes.push(clean);
      state.schedule.lessons[clean] = {};
    }
    currentClass = clean;
    saveDraft();
    renderScheduleSelectors();
    renderLessonsEditor();
  };

  document.getElementById("remove-class-btn").onclick = () => {
    if (!currentClass) return;
    if (state.schedule.classes.length <= 1) {
      window.alert("Должен остаться хотя бы один класс.");
      return;
    }
    if (!window.confirm(`Удалить расписание для «${currentClass}»?`)) return;
    state.schedule.classes = state.schedule.classes.filter((c) => c !== currentClass);
    delete state.schedule.lessons[currentClass];
    currentClass = state.schedule.classes[0];
    saveDraft();
    renderScheduleSelectors();
    renderLessonsEditor();
  };

  document.getElementById("add-lesson-btn").onclick = () => {
    const lessons = ensureLessonsArray();
    lessons.push("Новый предмет");
    saveDraft();
    renderLessonsEditor();
  };

  document.getElementById("add-news-tag-btn").onclick = () => {
    const input = document.getElementById("ed-new-tag-input");
    if (!input) return;
    const val = input.value.trim();
    if (!val) return;
    if (!state.newsTags.includes(val)) {
      state.newsTags.push(val);
      saveDraft();
      renderNewsTagsEditor();
      renderNewsEditor();
    }
    input.value = "";
  };

  document.getElementById("add-news-btn").onclick = () => {
    const today = new Date().toISOString().slice(0, 10);
    state.news.unshift({
      date: today,
      tag: state.newsTags[0] || "Объявление",
      title: "Новая новость",
      text: "Напишите здесь текст объявления...",
      image: "",
      video: ""
    });
    saveDraft();
    renderNewsEditor();
  };

  document.getElementById("add-project-btn").onclick = () => {
    state.projects.push({
      title: "Новый проект",
      author: "Ученик, 7 класс",
      description: "Короткое описание работы...",
      image: "",
      video: ""
    });
    saveDraft();
    renderProjectsEditor();
  };

  document.getElementById("add-teacher-btn").onclick = () => {
    state.teachers.push({
      name: "Новый педагог",
      role: "Учитель",
      experience: "",
      image: ""
    });
    saveDraft();
    renderTeachersEditor();
  };

  document.getElementById("add-doc-btn").onclick = () => {
    state.documents.push({
      title: "Новый документ (PDF)",
      url: "#",
      note: ""
    });
    saveDraft();
    renderDocsEditor();
  };

  // Сброс черновика
  document.getElementById("reset-draft-btn").onclick = () => {
    localStorage.removeItem(DRAFT_KEY);
    state = normalizeData(window.SCHOOL_DATA);
    currentClass = state.schedule.classes[0] || "";
    currentDay = state.schedule.days[0] || DEFAULT_DAYS[0];
    renderAll();
    setStatus("Правки сброшены, загружены данные сайта", false);
  };

  // Загрузка файла data.js
  function parseDataJsFile(text) {
    const cleaned = text
      .replace(/^\s*\/\/.*$/gm, "")
      .trim()
      .replace(/^window\.SCHOOL_DATA\s*=\s*/, "")
      .replace(/;\s*$/, "");

    try {
      return JSON.parse(cleaned);
    } catch (e) {
      const fn = new Function("const window = {}; " + text + "\nreturn window.SCHOOL_DATA;");
      return fn();
    }
  }

  document.getElementById("upload-data-input").onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseDataJsFile(String(reader.result || ""));
        if (!parsed || typeof parsed !== "object") {
          throw new Error("Empty");
        }
        state = normalizeData(parsed);
        currentClass = state.schedule.classes[0] || "";
        currentDay = state.schedule.days[0] || DEFAULT_DAYS[0];
        saveDraft();
        renderAll();
        setStatus("Файл data.js успешно загружен", false);
      } catch (err) {
        setStatus("Не удалось прочитать файл. Проверьте, что выбран именно data.js.", true);
      }
      e.target.value = "";
    };
    reader.readAsText(file, "UTF-8");
  };

  // Скачивание готового data.js (безопасное экранирование через JSON.stringify)
  document.getElementById("download-data-btn").onclick = () => {
    const fileContent =
      "// Этот файл содержит весь изменяемый контент сайта школы.\n" +
      "// Удобнее всего редактировать его через визуальный редактор editor.html.\n" +
      "window.SCHOOL_DATA = " +
      JSON.stringify(state, null, 2) +
      ";\n";

    const blob = new Blob([fileContent], { type: "text/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "data.js";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatus("Готовый файл data.js скачан!", false);
  };

  const previewLink = document.getElementById("preview-link");
  if (previewLink) {
    previewLink.onclick = () => saveDraft();
  }

  initTheme();
  loadInitialState();
  renderAll();
})();
