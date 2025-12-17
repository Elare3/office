// app.js
App({
  onLaunch() {
    // 小程序初始化时执行
    console.log('小程序启动');
    
    // 可以在这里初始化阿里云API配置等
    // 注：在生产环境中，建议通过安全方式获取配置，不要直接硬编码
  },
  
  onShow() {
    // 小程序显示时执行
    console.log('小程序显示');
  },
  
  onHide() {
    // 小程序隐藏时执行
    console.log('小程序隐藏');
  },
  
  globalData: {
    // 全局数据
    userInfo: null,
    // 阿里云API相关配置
    aliCloudConfig: {
      accessKeyId: 'LTAI5tFVr3ssqbeGjeNJi5HN',
      accessKeySecret: 'Qy8xMKiH6bmffjFZTziyJYOP9SEDSp',
      endpoint: 'https://pdf-to-word.aliyuncs.com'
    }
  }
})