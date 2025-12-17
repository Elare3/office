const axios = require('axios');
const crypto = require('crypto-js');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// 阿里云API配置
const ALIYUN_CONFIG = {
  accessKeyId: process.env.ALIYUN_ACCESS_KEY_ID,
  accessKeySecret: process.env.ALIYUN_ACCESS_KEY_SECRET,
  endpoint: process.env.ALIYUN_ENDPOINT || 'https://pdf-to-word.aliyuncs.com',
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
    SignatureNonce: uuidv4(),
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
  const signature = crypto.HmacSHA1(stringToSign, secret);
  return crypto.enc.Base64.stringify(signature);
}

/**
 * 调用阿里云API
 * @param {string} action API接口名称
 * @param {Object} params 请求参数
 * @returns {Promise} API响应结果
 */
async function callAliyunApi(action, params) {
  try {
    // 生成请求参数
    const requestParams = generateSignature({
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
    
    const response = await axios.get(url, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      timeout: 30000 // 30秒超时
    });
    
    if (response.status === 200 && response.data) {
      return response.data;
    } else {
      throw new Error(`API请求失败: ${response.status}`);
    }
  } catch (error) {
    console.error('阿里云API调用失败', error);
    throw error;
  }
}

/**
 * 获取文件URL
 * @param {string} fileId 文件ID
 * @returns {string} 文件URL
 */
function getFileUrl(fileId) {
  // 这里应该返回文件的可访问URL
  // 实际项目中可能需要配置文件服务器或使用对象存储服务
  const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '../uploads');
  const filePath = path.join(uploadDir, fileId);
  
  // 检查文件是否存在
  if (!fs.existsSync(filePath)) {
    throw new Error('文件不存在');
  }
  
  // 返回文件的HTTP访问URL
  // 这里假设文件可以通过HTTP直接访问
  // 实际项目中可能需要配置文件服务器
  const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
  return `${baseUrl}/uploads/${fileId}`;
}

/**
 * 下载转换后的文件
 * @param {string} url 文件URL
 * @param {string} taskId 任务ID
 * @returns {string} 本地文件路径
 */
async function downloadConvertedFile(url, taskId) {
  try {
    const response = await axios({
      method: 'GET',
      url: url,
      responseType: 'stream',
      timeout: 60000 // 60秒超时
    });
    
    // 确定文件扩展名
    let extension = '.pdf'; // 默认扩展名
    const contentType = response.headers['content-type'];
    if (contentType) {
      if (contentType.includes('word') || contentType.includes('docx')) {
        extension = '.docx';
      } else if (contentType.includes('excel') || contentType.includes('xlsx')) {
        extension = '.xlsx';
      } else if (contentType.includes('zip')) {
        extension = '.zip';
      } else if (contentType.includes('json')) {
        extension = '.json';
      }
    }
    
    // 创建下载目录
    const downloadDir = path.join(__dirname, '../downloads');
    if (!fs.existsSync(downloadDir)) {
      fs.mkdirSync(downloadDir, { recursive: true });
    }
    
    // 生成本地文件名
    const localFileName = `${taskId}${extension}`;
    const localFilePath = path.join(downloadDir, localFileName);
    
    // 保存文件
    const writer = fs.createWriteStream(localFilePath);
    response.data.pipe(writer);
    
    return new Promise((resolve, reject) => {
      writer.on('finish', () => {
        resolve({
          fileName: localFileName,
          filePath: localFilePath,
          downloadUrl: `${process.env.BASE_URL || 'http://localhost:3000'}/downloads/${localFileName}`
        });
      });
      writer.on('error', reject);
    });
  } catch (error) {
    console.error('下载转换文件失败:', error);
    throw error;
  }
}

/**
 * 获取转换结果
 * @param {string} taskId 转换任务ID
 * @returns {Promise} 转换结果
 */
async function getTaskResult(taskId) {
  const maxRetries = 30;
  const retryInterval = 2000; // 2秒
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      const result = await callAliyunApi('GetTaskResult', {
        TaskId: taskId
      });
      
      if (result.TaskStatus === 'Success') {
        // 下载转换后的文件
        const fileInfo = await downloadConvertedFile(result.FileUrl, taskId);
        
        return {
          taskId: result.TaskId,
          status: result.TaskStatus,
          fileSize: result.FileSize || 0,
          duration: result.Duration || 0,
          fileName: fileInfo.fileName,
          downloadUrl: fileInfo.downloadUrl
        };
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
 * PDF转Word功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 转换结果
 */
async function convertPdfToWord(fileId) {
  try {
    // 获取文件URL
    const fileUrl = getFileUrl(fileId);
    
    // 调用转换API
    const conversionResult = await callAliyunApi('ConvertPdfToWord', {
      PdfUrl: fileUrl,
      OutputFormat: 'docx'
    });
    
    // 获取转换结果
    const result = await getTaskResult(conversionResult.TaskId);
    
    return {
      taskId: result.taskId,
      fileName: result.fileName,
      fileSize: result.fileSize,
      duration: result.duration,
      downloadUrl: result.downloadUrl
    };
  } catch (error) {
    console.error('PDF转Word失败:', error);
    throw new Error('转换失败，请重试');
  }
}

/**
 * 图片转Word功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 转换结果
 */
async function convertImageToWord(fileId) {
  try {
    // 获取文件URL
    const fileUrl = getFileUrl(fileId);
    
    // 调用转换API
    const conversionResult = await callAliyunApi('ConvertImageToWord', {
      ImageUrl: fileUrl,
      OutputFormat: 'docx'
    });
    
    // 获取转换结果
    const result = await getTaskResult(conversionResult.TaskId);
    
    return {
      taskId: result.taskId,
      fileName: result.fileName,
      fileSize: result.fileSize,
      duration: result.duration,
      downloadUrl: result.downloadUrl
    };
  } catch (error) {
    console.error('图片转Word失败:', error);
    throw new Error('转换失败，请重试');
  }
}

/**
 * PDF转Excel功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 转换结果
 */
async function convertPdfToExcel(fileId) {
  try {
    // 获取文件URL
    const fileUrl = getFileUrl(fileId);
    
    // 调用转换API
    const conversionResult = await callAliyunApi('ConvertPdfToExcel', {
      PdfUrl: fileUrl,
      OutputFormat: 'xlsx'
    });
    
    // 获取转换结果
    const result = await getTaskResult(conversionResult.TaskId);
    
    return {
      taskId: result.taskId,
      fileName: result.fileName,
      fileSize: result.fileSize,
      duration: result.duration,
      downloadUrl: result.downloadUrl
    };
  } catch (error) {
    console.error('PDF转Excel失败:', error);
    throw new Error('转换失败，请重试');
  }
}

/**
 * 图片转Excel功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 转换结果
 */
async function convertImageToExcel(fileId) {
  try {
    // 获取文件URL
    const fileUrl = getFileUrl(fileId);
    
    // 调用转换API
    const conversionResult = await callAliyunApi('ConvertImageToExcel', {
      ImageUrl: fileUrl,
      OutputFormat: 'xlsx'
    });
    
    // 获取转换结果
    const result = await getTaskResult(conversionResult.TaskId);
    
    return {
      taskId: result.taskId,
      fileName: result.fileName,
      fileSize: result.fileSize,
      duration: result.duration,
      downloadUrl: result.downloadUrl
    };
  } catch (error) {
    console.error('图片转Excel失败:', error);
    throw new Error('转换失败，请重试');
  }
}

/**
 * PDF转图片功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 转换结果
 */
async function convertPdfToImage(fileId) {
  try {
    // 获取文件URL
    const fileUrl = getFileUrl(fileId);
    
    // 调用转换API
    const conversionResult = await callAliyunApi('ConvertPdfToImage', {
      PdfUrl: fileUrl,
      OutputFormat: 'png',
      Resolution: 300
    });
    
    // 获取转换结果
    const result = await getTaskResult(conversionResult.TaskId);
    
    return {
      taskId: result.taskId,
      fileName: result.fileName,
      fileSize: result.fileSize,
      duration: result.duration,
      downloadUrl: result.downloadUrl
    };
  } catch (error) {
    console.error('PDF转图片失败:', error);
    throw new Error('转换失败，请重试');
  }
}

/**
 * 图片转PDF功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 转换结果
 */
async function convertImageToPdf(fileId) {
  try {
    // 获取文件URL
    const fileUrl = getFileUrl(fileId);
    
    // 调用转换API
    const conversionResult = await callAliyunApi('ConvertImageToPdf', {
      ImageUrl: fileUrl
    });
    
    // 获取转换结果
    const result = await getTaskResult(conversionResult.TaskId);
    
    return {
      taskId: result.taskId,
      fileName: result.fileName,
      fileSize: result.fileSize,
      duration: result.duration,
      downloadUrl: result.downloadUrl
    };
  } catch (error) {
    console.error('图片转PDF失败:', error);
    throw new Error('转换失败，请重试');
  }
}

/**
 * 文档解析(大模型版)功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 解析结果
 */
async function analyzeDocument(fileId) {
  try {
    // 获取文件URL
    const fileUrl = getFileUrl(fileId);
    
    // 调用解析API
    const analysisResult = await callAliyunApi('AnalyzeDocument', {
      DocumentUrl: fileUrl,
      ModelType: 'LargeModel'
    });
    
    // 获取解析结果
    const result = await getTaskResult(analysisResult.TaskId);
    
    return {
      taskId: result.taskId,
      fileName: result.fileName,
      fileSize: result.fileSize,
      duration: result.duration,
      downloadUrl: result.downloadUrl
    };
  } catch (error) {
    console.error('文档解析失败:', error);
    throw new Error('解析失败，请重试');
  }
}

/**
 * 电子文档解析功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 解析结果
 */
async function analyzeElectronicDocument(fileId) {
  try {
    // 获取文件URL
    const fileUrl = getFileUrl(fileId);
    
    // 调用解析API
    const analysisResult = await callAliyunApi('AnalyzeElectronicDocument', {
      DocumentUrl: fileUrl
    });
    
    // 获取解析结果
    const result = await getTaskResult(analysisResult.TaskId);
    
    return {
      taskId: result.taskId,
      fileName: result.fileName,
      fileSize: result.fileSize,
      duration: result.duration,
      downloadUrl: result.downloadUrl
    };
  } catch (error) {
    console.error('电子文档解析失败:', error);
    throw new Error('解析失败，请重试');
  }
}

/**
 * 文档智能解析功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 解析结果
 */
async function analyzeSmartDocument(fileId) {
  try {
    // 获取文件URL
    const fileUrl = getFileUrl(fileId);
    
    // 调用解析API
    const analysisResult = await callAliyunApi('AnalyzeSmartDocument', {
      DocumentUrl: fileUrl
    });
    
    // 获取解析结果
    const result = await getTaskResult(analysisResult.TaskId);
    
    return {
      taskId: result.taskId,
      fileName: result.fileName,
      fileSize: result.fileSize,
      duration: result.duration,
      downloadUrl: result.downloadUrl
    };
  } catch (error) {
    console.error('文档智能解析失败:', error);
    throw new Error('解析失败，请重试');
  }
}

/**
 * 表格智能解析功能
 * @param {string} fileId 文件ID
 * @returns {Promise} 解析结果
 */
async function analyzeSmartTable(fileId) {
  try {
    // 获取文件URL
    const fileUrl = getFileUrl(fileId);
    
    // 调用解析API
    const analysisResult = await callAliyunApi('AnalyzeSmartTable', {
      DocumentUrl: fileUrl
    });
    
    // 获取解析结果
    const result = await getTaskResult(analysisResult.TaskId);
    
    return {
      taskId: result.taskId,
      fileName: result.fileName,
      fileSize: result.fileSize,
      duration: result.duration,
      downloadUrl: result.downloadUrl
    };
  } catch (error) {
    console.error('表格智能解析失败:', error);
    throw new Error('解析失败，请重试');
  }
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
  getTaskResult
};