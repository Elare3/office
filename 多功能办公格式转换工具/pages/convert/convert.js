// convert.js
const api = require('../../utils/api');
const util = require('../../utils/util');

Page({
  /**
   * 页面的初始数据
   */
  data: {
    selectedFile: null,  // 已选择的文件
    isConverting: false,  // 是否正在转换
    conversionResult: null,  // 转换结果
    conversionError: null,  // 转换错误信息
    conversionType: 'pdfToWord',  // 默认转换类型
    conversionTypes: {
      pdfToWord: { name: 'PDF转Word', inputType: 'pdf', outputType: 'docx' },
      imageToWord: { name: '图片转Word', inputType: 'image', outputType: 'docx' },
      pdfToExcel: { name: 'PDF转Excel', inputType: 'pdf', outputType: 'xlsx' },
      imageToExcel: { name: '图片转Excel', inputType: 'image', outputType: 'xlsx' },
      pdfToImage: { name: 'PDF转图片', inputType: 'pdf', outputType: 'image' },
      imageToPdf: { name: '图片转PDF', inputType: 'image', outputType: 'pdf' },
      docAnalysis: { name: '文档解析(大模型版)', inputType: 'pdf', outputType: 'json' },
      electronicDocAnalysis: { name: '电子文档解析', inputType: 'pdf', outputType: 'json' },
      smartDocAnalysis: { name: '文档智能解析', inputType: 'pdf', outputType: 'json' },
      smartTableAnalysis: { name: '表格智能解析', inputType: 'pdf', outputType: 'json' }
    }
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    if (options.conversionType && this.data.conversionTypes[options.conversionType]) {
      this.setData({
        conversionType: options.conversionType
      });
    }
    
    // 设置页面标题
    wx.setNavigationBarTitle({
      title: this.data.conversionTypes[this.data.conversionType].name
    });
    
    // 初始化数据
    this.initData();
  },

  /**
   * 初始化页面数据
   */
  initData() {
    // 可以在这里添加其他初始化逻辑
    this.setData({
      selectedFile: null,
      conversionResult: null,
      conversionError: null,
      isConverting: false
    });
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 格式化文件大小
   */
  formatFileSize(size) {
    return util.formatFileSize(size);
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
   * 选择文件
   */
  chooseFile() {
    const that = this;
    const { conversionType, conversionTypes } = this.data;
    const currentType = conversionTypes[conversionType];
    
    // 根据转换类型设置文件选择参数
    let fileOptions = {
      count: 1,
      type: 'file'
    };
    
    // 构建允许的文件扩展名列表
    const allowedExtensions = currentType.inputType === 'pdf' ? ['pdf'] : 
                            currentType.inputType === 'image' ? ['jpg', 'jpeg', 'png', 'bmp'] : [];
    
    if (currentType.inputType === 'pdf') {
      fileOptions.extension = allowedExtensions;
    } else if (currentType.inputType === 'image') {
      fileOptions.type = 'image';
    }
    
    wx.chooseMessageFile({
      ...fileOptions,
      success(res) {
        const file = res.tempFiles[0];
        console.log('选择的文件:', file);
        
        // 检查文件大小（限制为20MB）
        if (file.size > 20 * 1024 * 1024) {
          util.showError('文件大小不能超过20MB');
          return;
        }
        
        // 检查文件类型（双重验证）
        if (currentType.inputType === 'pdf' || (currentType.inputType === 'image' && file.type !== 'image')) {
          const fileExtension = file.name.split('.').pop().toLowerCase();
          if (!allowedExtensions.includes(fileExtension)) {
            util.showError('请选择正确的文件类型');
            return;
          }
        }
        
        that.setData({
          selectedFile: file,
          conversionResult: null,
          conversionError: null
        });
        
        // 显示选择成功提示
        util.showSuccess('文件选择成功');
      },
      fail(res) {
        console.error('选择文件失败', res);
        if (res.errMsg !== 'chooseMessageFile:fail cancel') {
          util.showError('选择文件失败');
        }
      }
    });
  },

  /**
   * 移除已选择的文件
   */
  removeFile() {
    this.setData({
      selectedFile: null,
      conversionResult: null,
      conversionError: null
    });
  },

  /**
   * 开始转换
   */
  startConversion() {
    const that = this;
    const { selectedFile, conversionType, conversionTypes } = this.data;
    const currentType = conversionTypes[conversionType];
    
    if (!selectedFile) {
      wx.showToast({
        title: `请先选择${currentType.inputType === 'pdf' ? 'PDF' : '图片'}文件`,
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    // 显示加载状态
    util.showLoading(currentType.inputType === 'image' ? '处理中...' : '转换中...');
    
    this.setData({
      isConverting: true,
      conversionResult: null,
      conversionError: null
    });
    
    // 根据转换类型调用相应的API函数
    const apiFunctionMap = {
      pdfToWord: api.convertPdfToWord,
      imageToWord: api.convertImageToWord,
      pdfToExcel: api.convertPdfToExcel,
      imageToExcel: api.convertImageToExcel,
      pdfToImage: api.convertPdfToImage,
      imageToPdf: api.convertImageToPdf,
      docAnalysis: api.analyzeDocument,
      electronicDocAnalysis: api.analyzeElectronicDocument,
      smartDocAnalysis: api.analyzeSmartDocument,
      smartTableAnalysis: api.analyzeSmartTable
    };
    
    const apiFunction = apiFunctionMap[conversionType] || api.convertPdfToWord;
    
    // 调用API函数
    apiFunction(selectedFile)
      .then(result => {
        that.setData({
          isConverting: false,
          conversionResult: result,
          conversionError: null
        });
        
        util.hideLoading();
        util.showSuccess(currentType.inputType === 'image' ? '处理成功' : '转换成功');
      })
      .catch(error => {
        console.error('转换/处理失败:', error);
        that.setData({
          isConverting: false,
          conversionResult: null,
          conversionError: error.message || (currentType.inputType === 'image' ? '处理失败，请重试' : '转换失败，请重试')
        });
        
        util.hideLoading();
        util.showError(currentType.inputType === 'image' ? '处理失败' : '转换失败');
      });
  },



  /**
   * 下载转换后的文件
   */
  downloadFile() {
    const { conversionResult, conversionType, conversionTypes } = this.data;
    
    if (!conversionResult) {
      return;
    }
    
    util.showLoading('处理中...');
    
    const currentType = conversionTypes[conversionType];
    
    // 真实的下载代码
    wx.downloadFile({
      url: conversionResult.downloadUrl,
      filePath: wx.env.USER_DATA_PATH + '/' + conversionResult.fileName,
      success(res) {
        const filePath = res.filePath;
        
        // 根据输出类型处理文件
        if (currentType.outputType === 'json') {
          // JSON格式数据，显示解析结果
          wx.getFileSystemManager().readFile({
            filePath: filePath,
            encoding: 'utf-8',
            success: function(res) {
              try {
                const jsonData = JSON.parse(res.data);
                wx.showModal({
                  title: '解析结果',
                  content: JSON.stringify(jsonData, null, 2),
                  showCancel: false,
                  confirmText: '确定',
                  success: function() {
                    util.showSuccess('查看成功');
                  }
                });
              } catch (e) {
                console.error('解析JSON失败:', e);
                util.showError('解析JSON失败');
              }
            },
            fail: function(err) {
              console.error('读取文件失败:', err);
              util.showError('读取文件失败');
            }
          });
        } else {
          // 其他格式文件，直接打开
          wx.openDocument({
            filePath: filePath,
            fileType: currentType.outputType,
            showMenu: true,
            success: function(res) {
              console.log('打开文档成功');
              util.hideLoading(); // 手动隐藏加载，因为openDocument是异步的
            },
            fail: function(err) {
              console.error('打开文件失败:', err);
              util.showError('打开文件失败');
            }
          });
        }
      },
      fail(res) {
        console.error('下载失败', res);
        util.showError('下载失败');
      },
      complete() {
        // 如果是JSON类型，在success/fail中已处理加载状态
        if (conversionTypes[conversionType].outputType !== 'json') {
          util.hideLoading();
        }
      }
    });
  }
})