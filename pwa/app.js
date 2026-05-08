const STORAGE_KEY = "pwa_courses_v1";

const state = {
  courses: loadCourses(),
  deferredPrompt: null
};

const refs = {
  form: document.getElementById("courseForm"),
  courseId: document.getElementById("courseId"),
  name: document.getElementById("name"),
  startTime: document.getElementById("startTime"),
  endTime: document.getElementById("endTime"),
  location: document.getElementById("location"),
  teacher: document.getElementById("teacher"),
  notes: document.getElementById("notes"),
  list: document.getElementById("courseList"),
  emptyTip: document.getElementById("emptyTip"),
  resetBtn: document.getElementById("resetBtn"),
  exportBtn: document.getElementById("exportBtn"),
  textImport: document.getElementById("textImport"),
  parseTextBtn: document.getElementById("parseTextBtn"),
  imageInput: document.getElementById("imageInput"),
  ocrBtn: document.getElementById("ocrBtn"),
  ocrPreview: document.getElementById("ocrPreview"),
  installBtn: document.getElementById("installBtn"),
  toast: document.getElementById("toast")
};

boot();

function boot() {
  render();
  bindEvents();
  registerServiceWorker();
}

function bindEvents() {
  refs.form.addEventListener("submit", onSubmitCourse);
  refs.resetBtn.addEventListener("click", resetForm);
  refs.exportBtn.addEventListener("click", exportCourses);
  refs.parseTextBtn.addEventListener("click", importByText);
  refs.ocrBtn.addEventListener("click", importByImage);

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.deferredPrompt = event;
    refs.installBtn.hidden = false;
  });

  refs.installBtn.addEventListener("click", async () => {
    if (!state.deferredPrompt) {
      notify("当前环境不支持安装按钮，请用浏览器菜单添加到桌面");
      return;
    }
    state.deferredPrompt.prompt();
    await state.deferredPrompt.userChoice;
    state.deferredPrompt = null;
    refs.installBtn.hidden = true;
  });
}

function onSubmitCourse(event) {
  event.preventDefault();
  const payload = {
    id: refs.courseId.value || crypto.randomUUID(),
    name: refs.name.value.trim(),
    startTime: refs.startTime.value,
    endTime: refs.endTime.value,
    location: refs.location.value.trim(),
    teacher: refs.teacher.value.trim(),
    notes: refs.notes.value.trim()
  };

  if (!payload.name || !payload.startTime || !payload.endTime) {
    notify("课程名称与时间必填");
    return;
  }
  if (payload.startTime >= payload.endTime) {
    notify("开始时间需早于结束时间");
    return;
  }

  const index = state.courses.findIndex((item) => item.id === payload.id);
  if (index >= 0) {
    state.courses[index] = payload;
    notify("课程已更新");
  } else {
    state.courses.push(payload);
    notify("课程已添加");
  }

  persist();
  render();
  resetForm();
}

function resetForm() {
  refs.form.reset();
  refs.courseId.value = "";
}

function render() {
  const sorted = [...state.courses].sort((a, b) => a.startTime.localeCompare(b.startTime));
  refs.list.innerHTML = "";

  sorted.forEach((course) => {
    const li = document.createElement("li");
    li.className = "course-item";
    li.innerHTML = `
      <div class="course-head">
        <h3 class="course-title">${escapeHtml(course.name)}</h3>
        <div class="actions">
          <button class="btn ghost" data-edit="${course.id}">编辑</button>
          <button class="btn danger" data-delete="${course.id}">删除</button>
        </div>
      </div>
      <div class="course-meta">
        <span>时间：${escapeHtml(course.startTime)} - ${escapeHtml(course.endTime)}</span>
        <span>地点：${escapeHtml(course.location || "-")}</span>
        <span>教师：${escapeHtml(course.teacher || "-")}</span>
        <span>备注：${escapeHtml(course.notes || "-")}</span>
      </div>
    `;

    li.querySelector("[data-edit]").addEventListener("click", () => fillForm(course.id));
    li.querySelector("[data-delete]").addEventListener("click", () => removeCourse(course.id));
    refs.list.appendChild(li);
  });

  refs.emptyTip.hidden = sorted.length > 0;
}

function fillForm(id) {
  const course = state.courses.find((item) => item.id === id);
  if (!course) return;
  refs.courseId.value = course.id;
  refs.name.value = course.name;
  refs.startTime.value = course.startTime;
  refs.endTime.value = course.endTime;
  refs.location.value = course.location || "";
  refs.teacher.value = course.teacher || "";
  refs.notes.value = course.notes || "";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function removeCourse(id) {
  state.courses = state.courses.filter((item) => item.id !== id);
  persist();
  render();
  notify("课程已删除");
}

function exportCourses() {
  if (!state.courses.length) {
    notify("暂无课程可导出");
    return;
  }
  const text = [...state.courses]
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
    .map((c) => `${c.name} ${c.startTime}-${c.endTime} ${c.location || "-"} ${c.teacher || "-"}`)
    .join("\n");

  navigator.clipboard.writeText(text)
    .then(() => notify("已复制到剪贴板"))
    .catch(() => notify("复制失败，请手动复制"));
}

function importByText() {
  const raw = refs.textImport.value.trim();
  if (!raw) {
    notify("请先输入要导入的文本");
    return;
  }
  const parsed = parseCourses(raw);
  if (!parsed.length) {
    notify("未识别到课程，请检查格式");
    return;
  }
  state.courses.push(...parsed.map((item) => ({ ...item, id: crypto.randomUUID() })));
  persist();
  render();
  notify(`已导入 ${parsed.length} 节课程`);
}

async function importByImage() {
  const file = refs.imageInput.files && refs.imageInput.files[0];
  if (!file) {
    notify("请先选择一张课表图片");
    return;
  }
  if (!window.Tesseract) {
    notify("OCR库加载失败，请检查网络后重试");
    return;
  }

  refs.ocrBtn.disabled = true;
  refs.ocrBtn.textContent = "识别中...";

  try {
    const result = await Tesseract.recognize(file, "chi_sim+eng");
    const text = result.data.text || "";
    refs.ocrPreview.hidden = false;
    refs.ocrPreview.textContent = text.trim() || "未识别到文本";

    const parsed = parseCourses(text);
    if (!parsed.length) {
      notify("OCR完成，但未解析到课程，可复制结果后手动修正");
      return;
    }

    state.courses.push(...parsed.map((item) => ({ ...item, id: crypto.randomUUID() })));
    persist();
    render();
    notify(`图片导入成功，新增 ${parsed.length} 节课程`);
  } catch (error) {
    notify("图片识别失败，请换清晰图片重试");
  } finally {
    refs.ocrBtn.disabled = false;
    refs.ocrBtn.textContent = "识别图片并导入";
  }
}

function parseCourses(text) {
  const rows = text
    .split(/\n+/)
    .map((line) => line.trim().replace(/\s+/g, " "))
    .filter(Boolean);

  const list = [];
  const timeReg = /(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/;

  for (const row of rows) {
    const match = row.match(timeReg);
    if (!match) continue;

    const start = `${match[1].padStart(2, "0")}:${match[2]}`;
    const end = `${match[3].padStart(2, "0")}:${match[4]}`;
    const name = row.slice(0, match.index).trim() || "未命名课程";
    const tail = row.slice(match.index + match[0].length).trim().split(" ");

    list.push({
      name,
      startTime: start,
      endTime: end,
      location: tail[0] || "",
      teacher: tail[1] || "",
      notes: ""
    });
  }
  return list;
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.courses));
}

function loadCourses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : [];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function notify(message) {
  refs.toast.textContent = message;
  refs.toast.classList.add("show");
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => refs.toast.classList.remove("show"), 1800);
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      notify("离线缓存注册失败");
    });
  });
}
