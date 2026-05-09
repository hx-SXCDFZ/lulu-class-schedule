const STORAGE_KEY = "pwa_courses_v1";
const DAY_ORDER = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
const DAY_SORT = DAY_ORDER.reduce((map, day, index) => ({ ...map, [day]: index }), {});
const OCR_STOP_WORDS = new Set(["早", "中", "晚", "上", "下", "周", "日", "和", "与", "及", "第", "节", "课", "课程", "课表", "时间", "地点", "教师", "老师", "备注", "编辑", "删除", "导出"]);
const PERIOD_TIME_RANGES = {
  1: ["08:00", "08:45"],
  2: ["08:55", "09:40"],
  3: ["10:00", "10:45"],
  4: ["10:55", "11:40"],
  5: ["14:00", "14:45"],
  6: ["14:55", "15:40"],
  7: ["16:00", "16:45"],
  8: ["16:55", "17:40"],
  9: ["19:00", "19:45"],
  10: ["19:55", "20:40"],
  11: ["20:50", "21:35"],
  12: ["21:40", "22:25"]
};

const state = {
  courses: loadCourses(),
  pendingOcrCourses: [],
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
  ocrResult: document.getElementById("ocrResult"),
  ocrResultList: document.getElementById("ocrResultList"),
  confirmOcrBtn: document.getElementById("confirmOcrBtn"),
  cancelOcrBtn: document.getElementById("cancelOcrBtn"),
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
  refs.confirmOcrBtn.addEventListener("click", confirmOcrImport);
  refs.cancelOcrBtn.addEventListener("click", clearOcrResult);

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
  const existing = state.courses.find((item) => item.id === refs.courseId.value);
  const payload = {
    ...(existing || {}),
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
  const sorted = [...state.courses].sort(compareCourses);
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
        <span>时间：${escapeHtml(formatCourseTime(course))}</span>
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
    .sort(compareCourses)
    .map((c) => `${c.day ? `${c.day} ` : ""}${c.name} ${c.startTime}-${c.endTime} ${c.location || "-"} ${c.teacher || "-"}`)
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

  clearOcrResult();
  refs.ocrBtn.disabled = true;
  refs.ocrBtn.textContent = "识别中...";

  try {
    const image = await prepareImageForOcr(file);
    const result = await Tesseract.recognize(image, "chi_sim+eng", {
      preserve_interword_spaces: "1",
      tessedit_pageseg_mode: "6"
    });
    const text = result.data.text || "";
    const parsed = parseCourses(text);
    refs.ocrPreview.hidden = false;
    refs.ocrPreview.textContent = parsed.length
      ? formatOcrPreview(parsed, text)
      : text.trim() || "未识别到文本";

    if (!parsed.length) {
      notify("OCR完成，但没有可靠课程，请裁剪清晰课表后重试");
      return;
    }

    state.pendingOcrCourses = parsed;
    renderOcrCandidates();
    notify(`识别到 ${parsed.length} 个候选，请确认后导入`);
  } catch (error) {
    notify("图片识别失败，请换清晰图片重试");
  } finally {
    refs.ocrBtn.disabled = false;
    refs.ocrBtn.textContent = "识别图片";
  }
}

function confirmOcrImport() {
  if (!state.pendingOcrCourses.length) {
    notify("没有可导入的候选课程");
    return;
  }

  state.courses.push(...state.pendingOcrCourses.map((item) => ({ ...item, id: crypto.randomUUID() })));
  persist();
  render();
  notify(`已导入 ${state.pendingOcrCourses.length} 节课程`);
  clearOcrResult();
}

function clearOcrResult() {
  state.pendingOcrCourses = [];
  refs.ocrResult.hidden = true;
  refs.ocrResultList.innerHTML = "";
  refs.ocrPreview.hidden = true;
  refs.ocrPreview.textContent = "";
}

function renderOcrCandidates() {
  refs.ocrResultList.innerHTML = "";
  state.pendingOcrCourses.forEach((course) => {
    const li = document.createElement("li");
    li.className = "candidate-item";
    li.innerHTML = `
      <strong>${escapeHtml(course.name)}</strong>
      <span>${escapeHtml(formatCourseTime(course))}</span>
      <span>${escapeHtml(course.location || "-")}${course.teacher ? ` · ${escapeHtml(course.teacher)}` : ""}</span>
    `;
    refs.ocrResultList.appendChild(li);
  });
  refs.ocrResult.hidden = state.pendingOcrCourses.length === 0;
}

async function prepareImageForOcr(file) {
  const image = await loadImageFromFile(file);
  const maxSide = 2600;
  const enlargeTo = 1600;
  const naturalWidth = image.naturalWidth || image.width;
  const naturalHeight = image.naturalHeight || image.height;
  const largestSide = Math.max(naturalWidth, naturalHeight);
  const scale = Math.min(maxSide / largestSide, Math.max(1, enlargeTo / largestSide));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(naturalWidth * scale);
  canvas.height = Math.round(naturalHeight * scale);

  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  for (let index = 0; index < data.length; index += 4) {
    const gray = data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114;
    let value = (gray - 128) * 1.35 + 128;
    if (value > 218) value = 255;
    if (value < 82) value = 0;
    data[index] = value;
    data[index + 1] = value;
    data[index + 2] = value;
  }

  context.putImageData(imageData, 0, 0);
  return canvas;
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image load failed"));
    };
    image.src = url;
  });
}

function parseCourses(text) {
  const rows = getNormalizedRows(text);
  const list = [];

  rows.forEach((row) => {
    const explicitTimeCourse = parseTimeCourse(row);
    if (explicitTimeCourse) list.push(explicitTimeCourse);

    const periodCourse = parsePeriodCourse(row);
    if (periodCourse) list.push(periodCourse);
  });

  list.push(...parseTableCourses(text));
  return uniqueCourses(list).filter(isReliableCourse).sort(compareCourses);
}

function getNormalizedRows(text) {
  return String(text || "")
    .split(/\n+/)
    .map(normalizeOcrText)
    .filter(Boolean);
}

function normalizeOcrText(value) {
  return String(value || "")
    .replace(/[０-９]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0))
    .replace(/[：﹕]/g, ":")
    .replace(/[－—–~～]/g, "-")
    .replace(/[|｜]/g, " | ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseTimeCourse(row) {
  const timeReg = /(\d{1,2})[:.点](\d{1,2})\s*(?:-|至|到)\s*(\d{1,2})[:.点](\d{1,2})/;
  const match = row.match(timeReg);
  if (!match) return null;

  const start = normalizeTime(match[1], match[2]);
  const end = normalizeTime(match[3], match[4]);
  const day = findDay(row);
  const beforeTime = cleanupCourseText(row.slice(0, match.index), { removeDay: true });
  const afterTime = cleanupCourseText(row.slice(match.index + match[0].length), { removeDay: true });
  const beforeDetails = splitCourseDetails(beforeTime);
  const afterDetails = splitCourseDetails(afterTime);
  const details = {
    name: beforeDetails.name || afterDetails.name,
    location: afterDetails.location || beforeDetails.location,
    teacher: afterDetails.teacher || beforeDetails.teacher
  };

  if (!details.name) return null;

  return {
    day,
    name: details.name,
    startTime: start,
    endTime: end,
    location: details.location,
    teacher: details.teacher,
    notes: day ? "图片导入" : ""
  };
}

function parsePeriodCourse(row) {
  const day = findDay(row);
  const period = findPeriod(row);
  if (!day || !period) return null;

  const timeRange = getTimeRangeFromPeriod(period.start, period.end);
  if (!timeRange) return null;

  const text = cleanupCourseText(
    row
      .replace(period.raw, " ")
      .replace(getDayPattern(day), " "),
    { removeDay: true }
  );
  const details = splitCourseDetails(text);
  if (!details.name) return null;

  return {
    day,
    name: details.name,
    startTime: timeRange.startTime,
    endTime: timeRange.endTime,
    location: details.location,
    teacher: details.teacher,
    notes: `图片导入 ${period.label}`
  };
}

function parseTableCourses(text) {
  const rows = getNormalizedRows(text);
  const headerIndex = rows.findIndex((row) => findHeaderDays(row).length >= 2);
  if (headerIndex < 0) return [];

  const days = findHeaderDays(rows[headerIndex]);
  const list = [];

  rows.slice(headerIndex + 1).forEach((row) => {
    const period = findPeriod(row);
    if (!period) return;

    const timeRange = getTimeRangeFromPeriod(period.start, period.end);
    if (!timeRange) return;

    const body = cleanupCourseText(row.replace(period.raw, " "), { removeDay: false });
    const cells = splitTableCells(body);
    const usableCells = cells.length >= days.length ? cells.slice(0, days.length) : cells;

    usableCells.forEach((cell, index) => {
      const details = splitCourseDetails(cell);
      if (!details.name) return;

      list.push({
        day: days[index],
        name: details.name,
        startTime: timeRange.startTime,
        endTime: timeRange.endTime,
        location: details.location,
        teacher: details.teacher,
        notes: `图片导入 ${period.label}`
      });
    });
  });

  return list;
}

function splitTableCells(text) {
  const normalized = text
    .replace(/[|｜]/g, "\t")
    .replace(/[,，;；]/g, "\t")
    .trim();

  let cells = normalized
    .split(/\t+|\s{2,}/)
    .map((cell) => cleanupCourseText(cell, { removeDay: true }))
    .filter(Boolean);

  if (cells.length <= 1) {
    cells = normalized
      .split(/\s+/)
      .map((cell) => cleanupCourseText(cell, { removeDay: true }))
      .filter(Boolean);
  }

  return cells.filter(isCourseLikeText);
}

function splitCourseDetails(text) {
  const tokens = cleanupCourseText(text, { removeDay: true })
    .split(/\s+/)
    .filter(isCourseLikeText)
    .filter((token) => !OCR_STOP_WORDS.has(token));

  if (!tokens.length) {
    return { name: "", location: "", teacher: "" };
  }

  const teacherIndex = tokens.findIndex((token) => /老师|教师|教授|讲师|助教/.test(token));
  const locationIndex = tokens.findIndex((token) => /楼|室|教室|校区|馆|实验|机房|中心|[A-Z]\d{2,}/i.test(token));
  const firstMetaIndex = [locationIndex, teacherIndex].filter((index) => index >= 0).sort((a, b) => a - b)[0];
  const nameTokens = firstMetaIndex === undefined ? [tokens[0]] : tokens.slice(0, firstMetaIndex);
  const restTokens = firstMetaIndex === undefined ? tokens.slice(1) : tokens.slice(firstMetaIndex);

  return {
    name: nameTokens.join(" ").trim(),
    location: restTokens.find((token) => /楼|室|教室|校区|馆|实验|机房|中心|[A-Z]\d{2,}/i.test(token)) || "",
    teacher: restTokens.find((token) => /老师|教师|教授|讲师|助教/.test(token)) || ""
  };
}

function cleanupCourseText(text, options = {}) {
  let result = normalizeOcrText(text)
    .replace(/(?:第?\d{1,2}(?:-\d{1,2})?节|上课|课程|课表|节次|时间|上午|下午|晚上)/g, " ")
    .replace(/\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?:day)?\b/gi, " ")
    .replace(/[-_—|｜]+/g, " ");

  if (options.removeDay) {
    DAY_ORDER.forEach((day) => {
      result = result.replace(getDayPattern(day), " ");
    });
  }

  return result.replace(/\s+/g, " ").trim();
}

function isCourseLikeText(text) {
  const value = String(text || "").trim();
  if (!value) return false;
  if (/^(?:周一|周二|周三|周四|周五|周六|周日|星期|节次|时间|课程|上午|下午|晚上|\d+)$/.test(value)) return false;
  if (OCR_STOP_WORDS.has(value)) return false;
  return /[\u4e00-\u9fa5A-Za-z]/.test(value);
}

function isReliableCourse(course) {
  return isValidCourseName(course.name) && course.startTime < course.endTime;
}

function isValidCourseName(name) {
  const value = String(name || "").replace(/\s+/g, "").trim();
  if (!value || OCR_STOP_WORDS.has(value)) return false;
  if (/^[\u4e00-\u9fa5]$/.test(value)) return false;
  if (/^[A-Za-z]$/.test(value)) return false;
  if (/^(?:周.|星期.|礼拜.|上午|下午|晚上|时间|地点|教师|备注|编辑|删除|导出)$/.test(value)) return false;
  return /[\u4e00-\u9fa5A-Za-z]/.test(value);
}

function findDay(text) {
  for (const day of DAY_ORDER) {
    if (getDayPattern(day).test(text)) return day;
  }
  return "";
}

function getDayPattern(day) {
  const dayName = day.replace("周", "");
  const english = {
    一: "Mon(?:day)?",
    二: "Tue(?:sday)?",
    三: "Wed(?:nesday)?",
    四: "Thu(?:rsday)?",
    五: "Fri(?:day)?",
    六: "Sat(?:urday)?",
    日: "Sun(?:day)?"
  }[dayName];
  const chinese = dayName === "日" ? "(?:周|星期|礼拜)\\s*(?:日|天)" : `(?:周|星期|礼拜)\\s*${dayName}`;
  return new RegExp(`${chinese}|\\b${english}\\b`, "i");
}

function findHeaderDays(row) {
  const found = [];
  DAY_ORDER.forEach((day) => {
    const match = row.match(getDayPattern(day));
    if (match) found.push({ day, index: match.index });
  });

  if (found.length >= 2) {
    return found.sort((a, b) => a.index - b.index).map((item) => item.day);
  }

  const bareDays = row
    .split(/\s+|[|｜,，]/)
    .map((token) => ({ 一: "周一", 二: "周二", 三: "周三", 四: "周四", 五: "周五", 六: "周六", 日: "周日", 天: "周日" }[token]))
    .filter(Boolean);

  return bareDays.length >= 2 ? bareDays : [];
}

function findPeriod(text) {
  const match =
    text.match(/(?:第\s*)?(\d{1,2})\s*(?:-|至|到)?\s*(\d{1,2})?\s*(?:节|课时|大节)/) ||
    text.match(/(?:^|\s)(\d{1,2})\s*(?:-|至|到)\s*(\d{1,2})(?=\s|$)/);
  if (!match) return null;

  const start = Number(match[1]);
  const end = Number(match[2] || match[1]);

  return {
    raw: match[0],
    start: Math.min(start, end),
    end: Math.max(start, end),
    label: start === end ? `第${start}节` : `第${Math.min(start, end)}-${Math.max(start, end)}节`
  };
}

function getTimeRangeFromPeriod(start, end) {
  const startRange = PERIOD_TIME_RANGES[start];
  const endRange = PERIOD_TIME_RANGES[end];
  if (!startRange || !endRange) return null;

  return {
    startTime: startRange[0],
    endTime: endRange[1]
  };
}

function normalizeTime(hour, minute) {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function uniqueCourses(courses) {
  const seen = new Set();
  return courses.filter((course) => {
    if (!course.name || !course.startTime || !course.endTime || !isValidCourseName(course.name)) return false;
    const key = [course.day || "", course.name, course.startTime, course.endTime, course.location || ""].join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function compareCourses(a, b) {
  const dayA = DAY_SORT[a.day] !== undefined ? DAY_SORT[a.day] : 99;
  const dayB = DAY_SORT[b.day] !== undefined ? DAY_SORT[b.day] : 99;
  const dayDiff = dayA - dayB;
  if (dayDiff !== 0) return dayDiff;
  return a.startTime.localeCompare(b.startTime);
}

function formatCourseTime(course) {
  return `${course.day ? `${course.day} ` : ""}${course.startTime} - ${course.endTime}`;
}

function formatOcrPreview(courses, rawText) {
  const parsedText = courses
    .map((course) => `${formatCourseTime(course)} ${course.name}${course.location ? ` ${course.location}` : ""}${course.teacher ? ` ${course.teacher}` : ""}`)
    .join("\n");
  const source = rawText.trim();

  return source
    ? `已自动解析 ${courses.length} 节课：\n${parsedText}\n\nOCR原文：\n${source}`
    : `已自动解析 ${courses.length} 节课：\n${parsedText}`;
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
