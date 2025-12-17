// 修改小程序API配置，指向腾讯云服务器

// 基础API URL - 替换为您的腾讯云服务器域名
const BASE_URL = 'https://your-domain.com/api'; // 替换为您的实际域名

// 阿里云API配置 - 这些配置现在由服务器端管理，小程序不需要直接使用
// 保留这些配置是为了兼容现有代码，但实际不会在小程序端使用
const ALIYUN_CONFIG = {
  accessKeyId: '', // 小程序端不需要
  accessKeySecret: '', // 小程序端不需要
  endpoint: '' // 小程序端不需要
};

/**
 * 调用API的通用方法
 * @param {string} url API地址
 * @param {Object} options 请求选项
 * @returns {Promise} API响应结果
 */
function callApi(url, options = {}) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${BASE_URL}${url}`,
      method: options.method || 'GET',
      data: options.data || {},
      header: {
        'content-type': 'application/json',
        ...options.header
      },
      success: (res) => {
        if (res.statusCode === 200) {
          if (res.data.success) {
            resolve(res.data.data);
          } else {
            reject(new Error(res.data.message || '请求失败'));
          }
        } else {
          reject(new Error(`HTTP错误: ${res.statusCode}`));
        }
      },
      fail: (error) => {
        reject(error);
      }
    });
  });
}

/**
 * 上传文件到服务器
 * @param {string} filePath 本地文件路径
 * @returns {Promise} 上传结果，包含文件ID
 */
function uploadFile(filePath) {
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${BASE_URL}/upload`,
      filePath: filePath,
      name: 'file',
      formData: {},
      success: (res) => {
        if (res.statusCode === 200) {
          const data = JSON.parse(res.data);
          if (data.success) {
            resolve(data.data);
          } else {
            reject(new Error(data.message || '上传失败'));
          }
        } else {
          reject(new Error(`上传失败: ${res.statusCode}`));
        }
      },
      fail: (error) => {
        reject(error);
      }
    });
  });
}

/**
 * PDF转Word功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 转换结果
 */
function convertPdfToWord(fileId) {
  return callApi('/convert/pdf-to-word', {
    method: 'POST',
    data: { fileId }
  });
}

/**
 * 图片转Word功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 转换结果
 */
function convertImageToWord(fileId) {
  return callApi('/convert/image-to-word', {
    method: 'POST',
    data: { fileId }
  });
}

/**
 * PDF转Excel功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 转换结果
 */
function convertPdfToExcel(fileId) {
  return callApi('/convert/pdf-to-excel', {
    method: 'POST',
    data: { fileId }
  });
}

/**
 * 图片转Excel功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 转换结果
 */
function convertImageToExcel(fileId) {
  return callApi('/convert/image-to-excel', {
    method: 'POST',
    data: { fileId }
  });
}

/**
 * PDF转图片功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 转换结果
 */
function convertPdfToImage(fileId) {
  return callApi('/convert/pdf-to-image', {
    method: 'POST',
    data: { fileId }
  });
}

/**
 * 图片转PDF功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 转换结果
 */
function convertImageToPdf(fileId) {
  return callApi('/convert/image-to-pdf', {
    method: 'POST',
    data: { fileId }
  });
}

/**
 * 文档解析(大模型版)功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 解析结果
 */
function analyzeDocument(fileId) {
  return callApi('/analyze/document', {
    method: 'POST',
    data: { fileId }
  });
}

/**
 * 电子文档解析功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 解析结果
 */
function analyzeElectronicDocument(fileId) {
  return callApi('/analyze/electronic-document', {
    method: 'POST',
    data: { fileId }
  });
}

/**
 * 文档智能解析功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 解析结果
 */
function analyzeSmartDocument(fileId) {
  return callApi('/analyze/smart-document', {
    method: 'POST',
    data: { fileId }
  });
}

/**
 * 表格智能解析功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 解析结果
 */
function analyzeSmartTable(fileId) {
  return callApi('/analyze/smart-table', {
    method: 'POST',
    data: { fileId }
  });
}

/**
 * 获取任务状态
 * @param {string} taskId 任务ID
 * @returns {Promise} 任务状态和结果
 */
function getTaskStatus(taskId) {
  return callApi(`/task/${taskId}`);
}

module.exports = {
  uploadFile,
  convertPdfToWord,
  convertImageToWord,
  convertPdfToExcel,
  convertImageToExcel,
  convertPdfToImage,
  convertImageToPdf,
  analyzeDocument,
  analyzeElectronicDocument,
  analyzeSmartDocument,
  analyzeSmartTable,
  getTaskStatus,
  BASE_URL
};