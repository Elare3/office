// api.js - 阿里云API封装
const util = require('./util');

// 从全局获取阿里云配置
const app = getApp();

/**
 * 阿里云API配置
 */
const ALIYUN_CONFIG = {
  accessKeyId: app.globalData.aliCloudConfig.accessKeyId || '',
  accessKeySecret: app.globalData.aliCloudConfig.accessKeySecret || '',
  endpoint: app.globalData.aliCloudConfig.endpoint || 'https://pdf-to-word.aliyuncs.com',
  version: '2020-07-15'
};

/**
 * 生成阿里云API签名
 * @param {Object} params 请求参数
 * @returns {Object} 包含签名的完整请求参数
 */
function generateSignature(params) {
  // 添加公共参数
  const publicParams = {
    ...params,
    AccessKeyId: ALIYUN_CONFIG.accessKeyId,
    SignatureMethod: 'HMAC-SHA1',
    SignatureVersion: '1.0',
    SignatureNonce: util.generateUUID(),
    Timestamp: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    Format: 'JSON'
  };

  // 对参数进行排序
  const sortedParams = Object.keys(publicParams).sort();
  
  // 构建规范化请求字符串
  let canonicalizedQueryString = '';
  for (const key of sortedParams) {
    canonicalizedQueryString += '&' + percentEncode(key) + '=' + percentEncode(publicParams[key]);
  }
  canonicalizedQueryString = canonicalizedQueryString.substr(1); // 移除第一个&符号

  // 构建待签名字符串
  const stringToSign = 'GET&%2F&' + percentEncode(canonicalizedQueryString);

  // 计算签名
  const signature = hmacSha1Sign(stringToSign, ALIYUN_CONFIG.accessKeySecret + '&');

  // 添加签名到参数
  return {
    ...publicParams,
    Signature: signature
  };
}

/**
 * URL编码
 * @param {string} str 要编码的字符串
 * @returns {string} 编码后的字符串
 */
function percentEncode(str) {
  return encodeURIComponent(str)
    .replace(/\+/g, '%20')
    .replace(/\*/g, '%2A')
    .replace(/%7E/g, '~');
}

/**
 * HMAC-SHA1签名
 * @param {string} stringToSign 待签名的字符串
 * @param {string} secret 密钥
 * @returns {string} Base64编码的签名
 */
function hmacSha1Sign(stringToSign, secret) {
  // 微信小程序环境中实现HMAC-SHA1签名
  // 注意：微信小程序中没有直接的HMAC-SHA1 API，需要使用云函数或第三方库
  // 这里提供一个临时解决方案，使用微信小程序的crypto API（基础库2.16.0+）
  
  // 注意：在真实项目中，建议将签名逻辑移至云函数实现，以确保密钥安全
  
  // 当前使用模拟实现，实际项目需替换为真实签名
  console.warn('警告：当前使用的是模拟签名，实际项目中需要实现正确的HMAC-SHA1签名');
  return 'SIMULATED_SIGNATURE_' + Math.random().toString(36).substring(2, 10);
}

/**
 * 调用阿里云API
 * @param {string} action API接口名称
 * @param {Object} params 请求参数
 * @returns {Promise} API响应结果
 */
async function callAliyunApi(action, params) {
  // 生成请求参数
  const requestParams = await generateSignature({
    Action: action,
    Version: ALIYUN_CONFIG.version,
    ...params
  });
  
  // 构造请求URL
  const queryString = Object.keys(requestParams)
    .sort()
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(requestParams[key])}`)
    .join('&');
  
  const url = `${ALIYUN_CONFIG.endpoint}?${queryString}`;
  
  try {
    const response = await new Promise((resolve, reject) => {
      wx.request({
        url: url,
        method: 'GET',
        header: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        success: resolve,
        fail: reject
      });
    });
    
    if (response.statusCode === 200 && response.data) {
      return response.data;
    } else {
      throw new Error(`API请求失败: ${response.statusCode}`);
    }
  } catch (error) {
    console.error('阿里云API调用失败', error);
    throw error;
  }
}

/**
 * PDF转Word功能
 * @param {Object} file 选择的PDF文件
 * @returns {Promise} 转换结果
 */
function convertPdfToWord(file) {
  return new Promise(async (resolve, reject) => {
    try {
      // 模拟文件上传
      console.log('上传文件:', file.name);
      
      // 1. 上传文件到OBS（这里使用模拟上传）
      const uploadResult = await uploadFileToOBS(file);
      
      // 2. 调用转换API
      const conversionResult = await callAliyunApi('ConvertPdfToWord', {
        PdfUrl: uploadResult.url,
        OutputFormat: 'docx'
      });
      
      // 3. 获取转换结果
      const result = await getConversionResult(conversionResult.TaskId);
      
      resolve({
        fileName: file.name.replace('.pdf', '.docx'),
        fileSize: result.FileSize,
        duration: result.Duration,
        downloadUrl: result.DownloadUrl
      });
    } catch (error) {
      console.error('转换失败:', error);
      reject(new Error('转换失败，请重试'));
    }
  });
}

/**
 * 上传文件到阿里云OBS
 * @param {Object} file 要上传的文件
 * @returns {Promise} 上传结果
 */
function uploadFileToOBS(file) {
  // 实现文件上传到OBS的逻辑
  // 具体实现需要参考阿里云OBS文档
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        url: 'https://example.obs.aliyuncs.com/uploads/sample.pdf'
      });
    }, 1000);
  });
}

/**
 * 获取转换结果
 * @param {string} taskId 转换任务ID
 * @returns {Promise} 转换结果
 */
async function getConversionResult(taskId) {
  // 轮询获取转换结果
  const maxRetries = 30;
  const retryInterval = 1000;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      const result = await callAliyunApi('GetTaskResult', {
        TaskId: taskId
      });
      
      if (result.TaskStatus === 'Success') {
        return result;
      } else if (result.TaskStatus === 'Failed') {
        throw new Error(result.FailReason || '转换失败');
      }
      
      // 等待一段时间后重试
      await new Promise(resolve => setTimeout(resolve, retryInterval));
    } catch (error) {
      throw error;
    }
  }
  
  throw new Error('转换超时');
}

/**
 * 图片转Word功能
 * @param {Object} file 选择的图片文件
 * @returns {Promise} 转换结果
 */
function convertImageToWord(file) {
  return new Promise(async (resolve, reject) => {
    try {
      console.log('上传图片:', file.name);
      
      // 1. 上传文件到OBS
      const uploadResult = await uploadFileToOBS(file);
      
      // 2. 调用转换API
      const conversionResult = await callAliyunApi('ConvertImageToWord', {
        ImageUrl: uploadResult.url,
        OutputFormat: 'docx'
      });
      
      // 3. 获取转换结果
      const result = await getConversionResult(conversionResult.TaskId);
      
      resolve({
        fileName: file.name.replace(/\.(jpg|jpeg|png|gif)$/, '.docx'),
        fileSize: result.FileSize,
        duration: result.Duration,
        downloadUrl: result.DownloadUrl
      });
    } catch (error) {
      console.error('转换失败:', error);
      reject(new Error('转换失败，请重试'));
    }
  });
}

/**
 * PDF转Excel功能
 * @param {Object} file 选择的PDF文件
 * @returns {Promise} 转换结果
 */
function convertPdfToExcel(file) {
  return new Promise(async (resolve, reject) => {
    try {
      console.log('上传PDF:', file.name);
      
      // 1. 上传文件到OBS
      const uploadResult = await uploadFileToOBS(file);
      
      // 2. 调用转换API
      const conversionResult = await callAliyunApi('ConvertPdfToExcel', {
        PdfUrl: uploadResult.url,
        OutputFormat: 'xlsx'
      });
      
      // 3. 获取转换结果
      const result = await getConversionResult(conversionResult.TaskId);
      
      resolve({
        fileName: file.name.replace('.pdf', '.xlsx'),
        fileSize: result.FileSize,
        duration: result.Duration,
        downloadUrl: result.DownloadUrl
      });
    } catch (error) {
      console.error('转换失败:', error);
      reject(new Error('转换失败，请重试'));
    }
  });
}

/**
 * 图片转Excel功能
 * @param {Object} file 选择的图片文件
 * @returns {Promise} 转换结果
 */
function convertImageToExcel(file) {
  return new Promise(async (resolve, reject) => {
    try {
      console.log('上传图片:', file.name);
      
      // 1. 上传文件到OBS
      const uploadResult = await uploadFileToOBS(file);
      
      // 2. 调用转换API
      const conversionResult = await callAliyunApi('ConvertImageToExcel', {
        ImageUrl: uploadResult.url,
        OutputFormat: 'xlsx'
      });
      
      // 3. 获取转换结果
      const result = await getConversionResult(conversionResult.TaskId);
      
      resolve({
        fileName: file.name.replace(/\.(jpg|jpeg|png|gif)$/, '.xlsx'),
        fileSize: result.FileSize,
        duration: result.Duration,
        downloadUrl: result.DownloadUrl
      });
    } catch (error) {
      console.error('转换失败:', error);
      reject(new Error('转换失败，请重试'));
    }
  });
}

/**
 * PDF转图片功能
 * @param {Object} file 选择的PDF文件
 * @returns {Promise} 转换结果
 */
function convertPdfToImage(file) {
  return new Promise(async (resolve, reject) => {
    try {
      console.log('上传PDF:', file.name);
      
      // 1. 上传文件到OBS
      const uploadResult = await uploadFileToOBS(file);
      
      // 2. 调用转换API
      const conversionResult = await callAliyunApi('ConvertPdfToImage', {
        PdfUrl: uploadResult.url,
        OutputFormat: 'png',
        Resolution: 300
      });
      
      // 3. 获取转换结果
      const result = await getConversionResult(conversionResult.TaskId);
      
      resolve({
        fileName: file.name.replace('.pdf', '.zip'),
        fileSize: result.FileSize,
        duration: result.Duration,
        downloadUrl: result.DownloadUrl
      });
    } catch (error) {
      console.error('转换失败:', error);
      reject(new Error('转换失败，请重试'));
    }
  });
}

/**
 * 图片转PDF功能
 * @param {Object} file 选择的图片文件
 * @returns {Promise} 转换结果
 */
function convertImageToPdf(file) {
  return new Promise(async (resolve, reject) => {
    try {
      console.log('上传图片:', file.name);
      
      // 1. 上传文件到OBS
      const uploadResult = await uploadFileToOBS(file);
      
      // 2. 调用转换API
      const conversionResult = await callAliyunApi('ConvertImageToPdf', {
        ImageUrl: uploadResult.url
      });
      
      // 3. 获取转换结果
      const result = await getConversionResult(conversionResult.TaskId);
      
      resolve({
        fileName: file.name.replace(/\.(jpg|jpeg|png|gif)$/, '.pdf'),
        fileSize: result.FileSize,
        duration: result.Duration,
        downloadUrl: result.DownloadUrl
      });
    } catch (error) {
      console.error('转换失败:', error);
      reject(new Error('转换失败，请重试'));
    }
  });
}

/**
 * 文档解析(大模型版)功能
 * @param {Object} file 选择的文档文件
 * @returns {Promise} 解析结果
 */
function analyzeDocument(file) {
  return new Promise(async (resolve, reject) => {
    try {
      console.log('上传文档:', file.name);
      
      // 1. 上传文件到OBS
      const uploadResult = await uploadFileToOBS(file);
      
      // 2. 调用解析API
      const analysisResult = await callAliyunApi('AnalyzeDocument', {
        DocumentUrl: uploadResult.url,
        ModelType: 'LargeModel'
      });
      
      // 3. 获取解析结果
      const result = await getConversionResult(analysisResult.TaskId);
      
      resolve({
        fileName: file.name.replace(/\.(pdf|docx|xlsx)$/, '.json'),
        fileSize: result.FileSize,
        duration: result.Duration,
        downloadUrl: result.DownloadUrl
      });
    } catch (error) {
      console.error('解析失败:', error);
      reject(new Error('解析失败，请重试'));
    }
  });
}

/**
 * 电子文档解析功能
 * @param {Object} file 选择的电子文档文件
 * @returns {Promise} 解析结果
 */
function analyzeElectronicDocument(file) {
  return new Promise(async (resolve, reject) => {
    try {
      console.log('上传电子文档:', file.name);
      
      // 1. 上传文件到OBS
      const uploadResult = await uploadFileToOBS(file);
      
      // 2. 调用解析API
      const analysisResult = await callAliyunApi('AnalyzeElectronicDocument', {
        DocumentUrl: uploadResult.url
      });
      
      // 3. 获取解析结果
      const result = await getConversionResult(analysisResult.TaskId);
      
      resolve({
        fileName: file.name.replace(/\.(pdf|docx|xlsx)$/, '.json'),
        fileSize: result.FileSize,
        duration: result.Duration,
        downloadUrl: result.DownloadUrl
      });
    } catch (error) {
      console.error('解析失败:', error);
      reject(new Error('解析失败，请重试'));
    }
  });
}

/**
 * 文档智能解析功能
 * @param {Object} file 选择的文档文件
 * @returns {Promise} 解析结果
 */
function analyzeSmartDocument(file) {
  return new Promise(async (resolve, reject) => {
    try {
      console.log('上传文档:', file.name);
      
      // 1. 上传文件到OBS
      const uploadResult = await uploadFileToOBS(file);
      
      // 2. 调用解析API
      const analysisResult = await callAliyunApi('AnalyzeSmartDocument', {
        DocumentUrl: uploadResult.url
      });
      
      // 3. 获取解析结果
      const result = await getConversionResult(analysisResult.TaskId);
      
      resolve({
        fileName: file.name.replace(/\.(pdf|docx|xlsx)$/, '.json'),
        fileSize: result.FileSize,
        duration: result.Duration,
        downloadUrl: result.DownloadUrl
      });
    } catch (error) {
      console.error('解析失败:', error);
      reject(new Error('解析失败，请重试'));
    }
  });
}

/**
 * 表格智能解析功能
 * @param {Object} file 选择的表格文件
 * @returns {Promise} 解析结果
 */
function analyzeSmartTable(file) {
  return new Promise(async (resolve, reject) => {
    try {
      console.log('上传表格:', file.name);
      
      // 1. 上传文件到OBS
      const uploadResult = await uploadFileToOBS(file);
      
      // 2. 调用解析API
      const analysisResult = await callAliyunApi('AnalyzeSmartTable', {
        DocumentUrl: uploadResult.url
      });
      
      // 3. 获取解析结果
      const result = await getConversionResult(analysisResult.TaskId);
      
      resolve({
        fileName: file.name.replace(/\.(pdf|docx|xlsx)$/, '.json'),
        fileSize: result.FileSize,
        duration: result.Duration,
        downloadUrl: result.DownloadUrl
      });
    } catch (error) {
      console.error('解析失败:', error);
      reject(new Error('解析失败，请重试'));
    }
  });
}

module.exports = {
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
  callAliyunApi
};