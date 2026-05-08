// pages/edit/edit.js
Page({
  data: {
    mode: 'add', // add 或 edit
    courseId: null,
    form: {
      name: '',
      startTime: '',
      endTime: '',
      location: '',
      teacher: '',
      notes: ''
    }
  },

  onLoad(options) {
    const { mode, id } = options;
    this.setData({ mode });

    if (mode === 'edit' && id) {
      this.loadCourseData(id);
    }
  },

  loadCourseData(id) {
    const courses = wx.getStorageSync('courses') || [];
    const course = courses.find(c => c.id === id);
    
    if (course) {
      this.setData({
        courseId: id,
        form: {
          name: course.name,
          startTime: course.startTime,
          endTime: course.endTime,
          location: course.location || '',
          teacher: course.teacher || '',
          notes: course.notes || ''
        }
      });
    }
  },

  onInputChange(e) {
    const { field } = e.currentTarget.dataset;
    const { value } = e.detail;
    this.setData({
      [`form.${field}`]: value
    });
  },

  validateForm() {
    const { name, startTime, endTime } = this.data.form;
    
    if (!name.trim()) {
      wx.showToast({
        title: '请输入课程名称',
        icon: 'none'
      });
      return false;
    }

    if (!startTime) {
      wx.showToast({
        title: '请选择开始时间',
        icon: 'none'
      });
      return false;
    }

    if (!endTime) {
      wx.showToast({
        title: '请选择结束时间',
        icon: 'none'
      });
      return false;
    }

    if (startTime >= endTime) {
      wx.showToast({
        title: '开始时间应早于结束时间',
        icon: 'none'
      });
      return false;
    }

    return true;
  },

  saveCourse() {
    if (!this.validateForm()) {
      return;
    }

    let courses = wx.getStorageSync('courses') || [];
    const { form, mode, courseId } = this.data;

    if (mode === 'add') {
      // 添加新课程
      const newCourse = {
        id: Date.now().toString(),
        ...form
      };
      courses.push(newCourse);
      wx.showToast({
        title: '课程添加成功',
        icon: 'success'
      });
    } else {
      // 编辑现有课程
      const index = courses.findIndex(c => c.id === courseId);
      if (index !== -1) {
        courses[index] = {
          ...courses[index],
          ...form
        };
      }
      wx.showToast({
        title: '课程更新成功',
        icon: 'success'
      });
    }

    wx.setStorageSync('courses', courses);
    
    // 延迟返回上一页
    setTimeout(() => {
      wx.navigateBack();
    }, 1000);
  },

  deleteCourse() {
    if (this.data.mode !== 'edit') {
      return;
    }

    wx.showModal({
      title: '确认删除',
      content: '确定要删除这节课程吗？',
      success: (res) => {
        if (res.confirm) {
          let courses = wx.getStorageSync('courses') || [];
          courses = courses.filter(c => c.id !== this.data.courseId);
          wx.setStorageSync('courses', courses);
          wx.showToast({
            title: '删除成功',
            icon: 'success'
          });
          setTimeout(() => {
            wx.navigateBack();
          }, 1000);
        }
      }
    });
  },

  goBack() {
    wx.navigateBack();
  }
});
