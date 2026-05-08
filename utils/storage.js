// utils/storage.js

/**
 * 获取所有课程
 * @returns {Array}
 */
function getAllCourses() {
  return wx.getStorageSync('courses') || [];
}

/**
 * 根据ID获取课程
 * @param {string} id
 * @returns {Object|null}
 */
function getCourseById(id) {
  const courses = getAllCourses();
  return courses.find(c => c.id === id) || null;
}

/**
 * 保存课程
 * @param {Array} courses
 */
function saveCourses(courses) {
  wx.setStorageSync('courses', courses);
}

/**
 * 添加课程
 * @param {Object} course
 * @returns {string} 课程ID
 */
function addCourse(course) {
  const courses = getAllCourses();
  const newCourse = {
    id: Date.now().toString() + Math.random(),
    ...course
  };
  courses.push(newCourse);
  saveCourses(courses);
  return newCourse.id;
}

/**
 * 更新课程
 * @param {string} id
 * @param {Object} updates
 * @returns {boolean}
 */
function updateCourse(id, updates) {
  const courses = getAllCourses();
  const index = courses.findIndex(c => c.id === id);
  if (index !== -1) {
    courses[index] = { ...courses[index], ...updates };
    saveCourses(courses);
    return true;
  }
  return false;
}

/**
 * 删除课程
 * @param {string} id
 * @returns {boolean}
 */
function deleteCourse(id) {
  let courses = getAllCourses();
  const originalLength = courses.length;
  courses = courses.filter(c => c.id !== id);
  
  if (courses.length < originalLength) {
    saveCourses(courses);
    return true;
  }
  return false;
}

/**
 * 清空所有课程
 */
function clearAllCourses() {
  wx.setStorageSync('courses', []);
}

/**
 * 批量添加课程
 * @param {Array} coursesToAdd
 */
function addMultipleCourses(coursesToAdd) {
  const courses = getAllCourses();
  const newCourses = coursesToAdd.map(c => ({
    id: Date.now().toString() + Math.random(),
    ...c
  }));
  courses.push(...newCourses);
  saveCourses(courses);
}

/**
 * 按时间排序课程
 * @returns {Array}
 */
function getSortedCourses() {
  const courses = getAllCourses();
  return courses.sort((a, b) => {
    return a.startTime.localeCompare(b.startTime);
  });
}

/**
 * 导出课程为JSON
 * @returns {string}
 */
function exportCoursesAsJSON() {
  const courses = getAllCourses();
  return JSON.stringify(courses, null, 2);
}

/**
 * 从JSON导入课程
 * @param {string} jsonString
 * @returns {boolean}
 */
function importCoursesFromJSON(jsonString) {
  try {
    const courses = JSON.parse(jsonString);
    if (Array.isArray(courses)) {
      saveCourses(courses);
      return true;
    }
    return false;
  } catch (error) {
    console.error('JSON导入失败:', error);
    return false;
  }
}

module.exports = {
  getAllCourses,
  getCourseById,
  saveCourses,
  addCourse,
  updateCourse,
  deleteCourse,
  clearAllCourses,
  addMultipleCourses,
  getSortedCourses,
  exportCoursesAsJSON,
  importCoursesFromJSON
};
