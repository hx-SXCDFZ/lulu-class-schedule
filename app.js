App({
  onLaunch() {
    // 初始化应用
    this.initializeApp();
  },

  initializeApp() {
    // 检查本地存储中是否有课程数据
    const courses = wx.getStorageSync('courses');
    if (!courses) {
      wx.setStorageSync('courses', []);
    }
  },

  // 获取全局应用实例
  globalData: {
    userInfo: null,
    courses: []
  }
});
