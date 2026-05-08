// utils/ocr.js

/**
 * 从文本中提取课程信息
 * @param {string} text - 输入的文本
 * @returns {Array} 课程数组
 */
function extractCoursesFromText(text) {
  if (!text) return [];

  const courses = [];
  const lines = text.split('\n').filter(line => line.trim());

  for (const line of lines) {
    const course = parseCourseLine(line);
    if (course) {
      courses.push(course);
    }
  }

  return courses;
}

/**
 * 解析单行课程信息
 * @param {string} line - 一行文本
 * @returns {Object|null} 课程对象或null
 */
function parseCourseLine(line) {
  line = line.trim();
  if (!line) return null;

  // 移除多余空格
  line = line.replace(/\s+/g, ' ');

  // 正则表达式匹配多种格式
  // 格式1: 课程名 时间 地点 教师
  // 格式2: 课程名 开始时间-结束时间 地点 教师
  // 格式3: 课程名 8:00-9:50 ...

  const timeRegex = /(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/;
  const match = line.match(timeRegex);

  if (!match) return null;

  const startHour = match[1].padStart(2, '0');
  const startMin = match[2];
  const endHour = match[3].padStart(2, '0');
  const endMin = match[4];

  const startTime = `${startHour}:${startMin}`;
  const endTime = `${endHour}:${endMin}`;

  // 从原始行中提取课程名、地点、教师
  const beforeTime = line.substring(0, match.index).trim();
  const afterTime = line.substring(match.index + match[0].length).trim();

  const name = beforeTime || '课程';
  
  // 解析地点和教师
  const parts = afterTime.split(/\s+/);
  const location = parts[0] || '';
  const teacher = parts[1] || '';

  return {
    id: Date.now().toString() + Math.random(),
    name: name,
    startTime: startTime,
    endTime: endTime,
    location: location,
    teacher: teacher,
    notes: ''
  };
}

/**
 * 从图片进行OCR识别（需要集成真实的OCR服务）
 * @param {string} imagePath - 图片路径
 * @returns {Promise<Array>} 识别出的课程数组
 */
async function recognizeImageOCR(imagePath) {
  // 这是一个占位符，实际应用需要集成真实的OCR服务
  // 例如：腾讯云OCR、阿里云OCR、百度OCR等
  
  try {
    // 示例：调用微信小程序云开发的OCR服务
    // 或者上传到服务器进行识别
    
    console.log('图片路径:', imagePath);
    console.log('OCR识别功能需要集成第三方服务');
    
    // 返回空数组作为占位符
    return [];
  } catch (error) {
    console.error('OCR识别出错:', error);
    return [];
  }
}

/**
 * 验证时间格式
 * @param {string} time - 时间字符串，格式为 HH:MM
 * @returns {boolean}
 */
function validateTime(time) {
  const timeRegex = /^([0-1]\d|2[0-3]):([0-5]\d)$/;
  return timeRegex.test(time);
}

/**
 * 比较两个时间大小
 * @param {string} time1 - 时间字符串1
 * @param {string} time2 - 时间字符串2
 * @returns {number} time1 < time2 返回 -1, time1 > time2 返回 1, 相等返回 0
 */
function compareTime(time1, time2) {
  const [h1, m1] = time1.split(':').map(Number);
  const [h2, m2] = time2.split(':').map(Number);
  
  const minutes1 = h1 * 60 + m1;
  const minutes2 = h2 * 60 + m2;
  
  if (minutes1 < minutes2) return -1;
  if (minutes1 > minutes2) return 1;
  return 0;
}

module.exports = {
  extractCoursesFromText,
  parseCourseLine,
  recognizeImageOCR,
  validateTime,
  compareTime
};
