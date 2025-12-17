// index.js
Page({
  /**
   * 页面的初始数据
   */
  data: {

  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {

  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {

  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {

  },

  /**
   * 跳转到转换页面
   */
  navigateToConvert(event) {
    // 处理事件对象和直接调用两种情况
    const conversionType = event.currentTarget ? event.currentTarget.dataset.type : event;
    wx.navigateTo({
      url: `/pages/convert/convert?conversionType=${conversionType}`,
      success: function(res) {
        console.log('跳转到转换页面成功');
      },
      fail: function(res) {
        console.error('跳转到转换页面失败', res);
      }
    });
  },

  /**
   * PDF转Word
   */
  navigateToPdfToWord() {
    this.navigateToConvert('pdfToWord');
  },

  /**
   * 图片转Word
   */
  navigateToImageToWord() {
    this.navigateToConvert('imageToWord');
  },

  /**
   * PDF转Excel
   */
  navigateToPdfToExcel() {
    this.navigateToConvert('pdfToExcel');
  },

  /**
   * 图片转Excel
   */
  navigateToImageToExcel() {
    this.navigateToConvert('imageToExcel');
  },

  /**
   * PDF转图片
   */
  navigateToPdfToImage() {
    this.navigateToConvert('pdfToImage');
  },

  /**
   * 图片转PDF
   */
  navigateToImageToPdf() {
    this.navigateToConvert('imageToPdf');
  },

  /**
   * 文档解析(大模型版)
   */
  navigateToDocAnalysis() {
    this.navigateToConvert('docAnalysis');
  },

  /**
   * 电子文档解析
   */
  navigateToElectronicDocAnalysis() {
    this.navigateToConvert('electronicDocAnalysis');
  },

  /**
   * 文档智能解析
   */
  navigateToSmartDocAnalysis() {
    this.navigateToConvert('smartDocAnalysis');
  },

  /**
   * 表格智能解析
   */
  navigateToSmartTableAnalysis() {
    this.navigateToConvert('smartTableAnalysis');
  }
})