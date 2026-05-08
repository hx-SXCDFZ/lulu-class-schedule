// pages/index/index.js
Page({
  data: {
    courseCount: 0
  },

  onLoad() {
    this.loadCourseCount();
  },

  onShow() {
    // 每次页面显示时更新课程数
    this.loadCourseCount();
  },

  loadCourseCount() {
    const courses = wx.getStorageSync('courses') || [];
    this.setData({
      courseCount: courses.length
    });
  },

  navigateToSchedule() {
    wx.switchTab({
      url: '/pages/schedule/schedule'
    });
  },

  navigateToImport() {
    wx.navigateTo({
      url: '/pages/import/import'
    });
  },

  navigateToEdit() {
    wx.navigateTo({
      url: '/pages/edit/edit?mode=add'
    });
  }
});
