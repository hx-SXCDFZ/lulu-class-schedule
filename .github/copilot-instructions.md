<!-- 课程表小程序项目自定义指令 -->

## 项目概述

这是一个微信小程序项目，提供课程表管理功能，包括：
- 手动添加课程
- 从图片识别导入课程
- 编辑和删除课程
- 本地存储管理

## 项目结构规范

- **pages/** - 页面文件（schedule、edit、import、index）
- **utils/** - 工具函数（ocr.js、storage.js）
- **app.js/app.json/app.wxss** - 应用全局文件

## 编码规范

### 命名规范
- 文件名：小驼峰或下划线分隔（如：schedule.js、ocr.js）
- 变量名：小驼峰（如：courseList、startTime）
- 常量：大写下划线分隔（如：MAX_COURSES）
- 类名/组件名：大驼峰（如：CourseCard）

### 文件组织
- 每个页面在 pages/ 下有独立文件夹
- 同一功能的 WXML、JS、WXSS 在同一文件夹
- 共用工具放在 utils/ 目录

## 开发建议

### 添加新功能时
1. 优先使用现有的 utils/ 中的工具函数
2. 更新 README.md 中的相应文档
3. 确保数据存储使用 storage.js 中的函数

### 修改课程数据结构时
- 必须同时更新：
  - pages/edit/edit.js 中的表单验证
  - pages/schedule/schedule.js 中的显示逻辑
  - utils/storage.js 中的存储函数
  - README.md 中的数据格式说明

### 集成OCR服务
- 修改 utils/ocr.js 中的 recognizeImageOCR() 函数
- 更新 pages/import/import.js 中的调用逻辑

## 常用命令

- **预览**：微信开发者工具 > 预览
- **上传**：微信开发者工具 > 上传
- **清除数据**：微信开发者工具 > 调试器 > Storage > 删除相关键值

## 已知限制

1. OCR识别功能当前为演示版本，需集成真实OCR服务
2. 不支持多个课表
3. 数据仅保存在本地，不支持云同步
