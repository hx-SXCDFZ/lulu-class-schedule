# 开发者文档

## 项目架构

这个微信小程序采用分层架构设计：

```
┌─────────────────────────────┐
│    Pages (页面层)            │
├─────────────────────────────┤
│  schedule | edit | import   │
│  index                      │
└──────────────┬──────────────┘
               │
┌──────────────v──────────────┐
│    Utils (工具层)           │
├─────────────────────────────┤
│  ocr.js | storage.js        │
└──────────────┬──────────────┘
               │
┌──────────────v──────────────┐
│  WeChat API (微信API)        │
├─────────────────────────────┤
│  Storage | Navigation | UI  │
└─────────────────────────────┘
```

## 页面详解

### pages/schedule/schedule 课表页面

**主要功能**：
- 显示所有课程列表
- 按时间排序
- 编辑、删除课程
- 导出功能

**关键变量**：
```javascript
courses: []  // 课程数组
```

**关键方法**：
- `loadCourses()` - 加载并排序课程
- `editCourse(e)` - 编辑课程
- `deleteCourse(e)` - 删除课程
- `exportSchedule()` - 导出课程

---

### pages/edit/edit 编辑页面

**主要功能**：
- 添加新课程
- 编辑现有课程
- 表单验证
- 删除课程

**数据结构**：
```javascript
form: {
  name: '',           // 课程名称
  startTime: '',      // 开始时间
  endTime: '',        // 结束时间
  location: '',       // 上课地点
  teacher: '',        // 任课教师
  notes: ''           // 备注
}
```

**关键方法**：
- `validateForm()` - 表单验证
- `saveCourse()` - 保存课程
- `deleteCourse()` - 删除课程

---

### pages/import/import 导入页面

**主要功能**：
- 图片识别导入（OCR）
- 文本粘贴导入
- 手动添加导航
- 导入结果预览

**关键方法**：
- `chooseImage()` - 选择图片
- `recognizeScheduleFromImage()` - 图片识别
- `parsePasteText()` - 解析粘贴文本
- `saveOcrResult()` - 保存识别结果

---

### pages/index/index 首页

**主要功能**：
- 欢迎页面
- 显示课程统计
- 快速导航

**关键方法**：
- `loadCourseCount()` - 加载课程数

---

## 工具函数文档

### utils/ocr.js - OCR识别和文本解析

#### extractCoursesFromText(text)
从文本中提取课程信息

**参数**：
- `text` (string) - 输入的文本

**返回值**：
- 课程数组

**示例**：
```javascript
const courses = extractCoursesFromText(
  '高等数学 08:00-09:50 教学楼A101 王老师\n' +
  '英语 10:00-11:50 教学楼B202 李老师'
);
// 返回：
// [
//   { id: '...', name: '高等数学', startTime: '08:00', endTime: '09:50', location: '教学楼A101', teacher: '王老师', notes: '' },
//   { id: '...', name: '英语', startTime: '10:00', endTime: '11:50', location: '教学楼B202', teacher: '李老师', notes: '' }
// ]
```

#### parseCourseLine(line)
解析单行课程信息

**参数**：
- `line` (string) - 一行文本

**返回值**：
- 课程对象或 null

**支持的格式**：
- `课程名 08:00-09:50 地点 教师`
- `课程名 8:0-9:50 地点 教师`
- 其他相似格式

#### validateTime(time)
验证时间格式

**参数**：
- `time` (string) - 时间字符串，格式为 HH:MM

**返回值**：
- boolean - 格式是否正确

#### compareTime(time1, time2)
比较两个时间大小

**参数**：
- `time1` (string) - 时间字符串1
- `time2` (string) - 时间字符串2

**返回值**：
- -1: time1 < time2
- 0: time1 == time2
- 1: time1 > time2

---

### utils/storage.js - 数据存储管理

#### getAllCourses()
获取所有课程

**返回值**：
- 课程数组

```javascript
const courses = getAllCourses();
```

#### getCourseById(id)
根据ID获取课程

**参数**：
- `id` (string) - 课程ID

**返回值**：
- 课程对象或 null

```javascript
const course = getCourseById('123456');
```

#### addCourse(course)
添加课程

**参数**：
- `course` (object) - 课程对象

**返回值**：
- 课程ID

```javascript
const courseId = addCourse({
  name: '高等数学',
  startTime: '08:00',
  endTime: '09:50',
  location: '教学楼A101',
  teacher: '王老师',
  notes: ''
});
```

#### updateCourse(id, updates)
更新课程

**参数**：
- `id` (string) - 课程ID
- `updates` (object) - 更新内容

**返回值**：
- boolean - 是否成功

```javascript
updateCourse('123456', { teacher: '李老师' });
```

#### deleteCourse(id)
删除课程

**参数**：
- `id` (string) - 课程ID

**返回值**：
- boolean - 是否成功

```javascript
deleteCourse('123456');
```

#### addMultipleCourses(coursesToAdd)
批量添加课程

**参数**：
- `coursesToAdd` (array) - 课程数组

```javascript
addMultipleCourses([
  { name: '课程1', ... },
  { name: '课程2', ... }
]);
```

#### getSortedCourses()
获取按时间排序的课程

**返回值**：
- 排序后的课程数组

#### exportCoursesAsJSON()
导出课程为JSON

**返回值**：
- JSON字符串

---

## 样式系统

### 颜色配置

主要颜色定义在各页面的 `.wxss` 文件中：

```css
/* 主色 */
#2c3e50 - 深蓝

/* 辅助色 */
#3498db - 亮蓝
#95a5a6 - 灰色

/* 反馈色 */
#27ae60 - 成功（绿色）
#e74c3c - 错误（红色）
#f39c12 - 警告（橙色）
```

### 响应式设计

项目使用 `rpx`（响应式像素）单位：
- 1rpx = 1/750 屏幕宽度
- 自动适配不同屏幕尺寸

### 常用样式类

- `.container` - 页面容器
- `.section-title` - 区域标题
- `.form-item` - 表单项
- `.btn-primary` - 主操作按钮
- `.btn-secondary` - 次级按钮
- `.btn-danger` - 危险操作按钮

---

## 数据流

### 添加课程流程

```
用户输入
  ↓
验证表单
  ↓
生成ID
  ↓
保存到本地存储
  ↓
返回到课表页面
  ↓
刷新显示
```

### 导入课程流程

```
选择来源（图片/文本）
  ↓
识别/解析
  ↓
预览结果
  ↓
用户确认
  ↓
批量保存
  ↓
返回课表页面
```

---

## 常见扩展点

### 1. 集成真实OCR服务

修改 `utils/ocr.js` 中的 `recognizeImageOCR()` 函数：

```javascript
async function recognizeImageOCR(imagePath) {
  // 上传图片到服务器
  const response = await wx.uploadFile({
    url: 'https://your-server.com/ocr',
    filePath: imagePath,
    name: 'image'
  });
  
  // 解析返回的OCR结果
  const result = JSON.parse(response.data);
  return extractCoursesFromText(result.text);
}
```

### 2. 添加云存储

修改 `utils/storage.js` 添加云同步：

```javascript
async function syncToCloud(courses) {
  await wx.cloud.callFunction({
    name: 'saveSchedule',
    data: { courses }
  });
}
```

### 3. 添加本地通知提醒

在 `pages/schedule/schedule.js` 中添加：

```javascript
function setReminder(course) {
  const [hour, minute] = course.startTime.split(':');
  // 使用小程序定时器或推送服务
}
```

---

## 测试指南

### 单元测试 OCR 函数

```javascript
// 测试文本解析
const result = extractCoursesFromText(
  '数学 08:00-09:50 101 王老师'
);
console.assert(result.length === 1);
console.assert(result[0].name === '数学');
```

### 集成测试

1. 添加课程
2. 编辑课程
3. 删除课程
4. 导入课程
5. 查看课表
6. 导出数据

---

## 性能优化

### 存储优化

- 避免频繁读写存储
- 使用批量操作
- 定期清理过期课程

### 渲染优化

- 使用 `wx:key` 优化列表渲染
- 避免过度绑定
- 合理使用 `setData()`

### 网络优化

- 使用图片压缩
- 实现请求缓存
- 批量请求合并

---

**最后更新**：2026年5月8日
