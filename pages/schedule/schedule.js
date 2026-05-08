// pages/schedule/schedule.js
Page({
  data: {
    courses: []
  },

  onLoad() {
    this.loadCourses();
  },

  onShow() {
    // 每次页面显示时刷新课程列表
    this.loadCourses();
  },

  loadCourses() {
    const courses = wx.getStorageSync('courses') || [];
    // 按时间排序
    courses.sort((a, b) => {
      return a.startTime.localeCompare(b.startTime);
    });
    this.setData({ courses });
  },

  navigateToEdit() {
    wx.navigateTo({
      url: '/pages/edit/edit?mode=add'
    });
  },

  navigateToImport() {
    wx.navigateTo({
      url: '/pages/import/import'
    });
  },

  editCourse(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/edit/edit?mode=edit&id=${id}`
    });
  },

  deleteCourse(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这节课程吗？',
      success: (res) => {
        if (res.confirm) {
          let courses = wx.getStorageSync('courses') || [];
          courses = courses.filter(c => c.id !== id);
          wx.setStorageSync('courses', courses);
          this.loadCourses();
          wx.showToast({
            title: '删除成功',
            icon: 'success'
          });
        }
      }
    });
  },

  exportSchedule() {
    const courses = wx.getStorageSync('courses') || [];
    if (courses.length === 0) {
      wx.showToast({
        title: '暂无课程可导出',
        icon: 'none'
      });
      return;
    }

    const text = courses.map(c => 
      `${c.name}\n时间: ${c.startTime}-${c.endTime}\n地点: ${c.location || '-'}\n教师: ${c.teacher || '-'}\n备注: ${c.notes || '-'}\n`
    ).join('\n---\n');

    wx.setClipboardData({
      data: text,
      success() {
        wx.showToast({
          title: '已复制到剪贴板',
          icon: 'success'
        });
      }
    });
  }
});
