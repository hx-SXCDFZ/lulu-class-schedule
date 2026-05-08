// pages/import/import.js
const ocrUtil = require('../../utils/ocr');

Page({
  data: {
    pasteText: '',
    showOcrResult: false,
    ocrCourses: []
  },

  onPasteTextChange(e) {
    this.setData({
      pasteText: e.detail.value
    });
  },

  navigateToEdit() {
    wx.navigateTo({
      url: '/pages/edit/edit?mode=add'
    });
  },

  chooseImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFilePaths[0];
        wx.showLoading({
          title: '识别中...'
        });
        
        // 调用OCR识别
        this.recognizeScheduleFromImage(tempFilePath);
      },
      fail: () => {
        wx.showToast({
          title: '选择图片失败',
          icon: 'none'
        });
      }
    });
  },

  recognizeScheduleFromImage(imagePath) {
    // 这里使用第三方OCR服务或本地识别逻辑
    // 为演示目的，我们使用一个简单的正则表达式匹配示例
    
    setTimeout(() => {
      wx.hideLoading();
      
      // 模拟OCR识别结果
      // 实际应用中应该调用真实的OCR服务（如腾讯云、阿里云等）
      const mockCourses = ocrUtil.extractCoursesFromText(
        '高等数学 08:00-09:50 教学楼A101 王老师\n' +
        '英语 10:00-11:50 教学楼B202 李老师\n' +
        '物理 14:00-15:50 实验楼C305 张老师'
      );
      
      if (mockCourses.length > 0) {
        this.setData({
          showOcrResult: true,
          ocrCourses: mockCourses
        });
      } else {
        wx.showToast({
          title: '未能识别到课程信息，请重试',
          icon: 'none'
        });
      }
    }, 1500);
  },

  saveOcrResult() {
    const courses = wx.getStorageSync('courses') || [];
    const { ocrCourses } = this.data;
    
    // 添加新识别的课程
    const newCourses = ocrCourses.map(c => ({
      ...c,
      id: Date.now().toString() + Math.random()
    }));
    
    courses.push(...newCourses);
    wx.setStorageSync('courses', courses);
    
    this.setData({
      showOcrResult: false,
      ocrCourses: []
    });
    
    wx.showToast({
      title: `成功导入 ${newCourses.length} 节课程`,
      icon: 'success'
    });
    
    setTimeout(() => {
      wx.switchTab({
        url: '/pages/schedule/schedule'
      });
    }, 1500);
  },

  cancelOcrResult() {
    this.setData({
      showOcrResult: false,
      ocrCourses: []
    });
  },

  parsePasteText() {
    const { pasteText } = this.data;
    
    if (!pasteText.trim()) {
      wx.showToast({
        title: '请先输入课程信息',
        icon: 'none'
      });
      return;
    }
    
    const courses = ocrUtil.extractCoursesFromText(pasteText);
    
    if (courses.length === 0) {
      wx.showToast({
        title: '未能解析课程信息，请检查格式',
        icon: 'none'
      });
      return;
    }
    
    // 显示识别结果
    this.setData({
      showOcrResult: true,
      ocrCourses: courses
    });
  }
});
