const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

/**
 * 保存文件信息
 * @param {Object} file 上传的文件对象
 * @returns {Promise} 文件信息对象
 */
async function saveFileInfo(file) {
  try {
    // 生成唯一的文件ID
    const fileId = uuidv4();
    
    // 获取文件扩展名
    const originalName = file.originalname;
    const ext = path.extname(originalName);
    
    // 构建新的文件名
    const newFileName = fileId + ext;
    
    // 获取上传目录
    const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '../uploads');
    
    // 构建新文件路径
    const newFilePath = path.join(uploadDir, newFileName);
    
    // 重命名文件
    if (fs.existsSync(file.path)) {
      fs.renameSync(file.path, newFilePath);
    }
    
    // 构建文件访问URL
    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    const fileUrl = `${baseUrl}/uploads/${newFileName}`;
    
    // 返回文件信息
    return {
      fileId: fileId,
      fileName: newFileName,
      originalName: originalName,
      filePath: newFilePath,
      url: fileUrl,
      size: file.size,
      mimetype: file.mimetype
    };
  } catch (error) {
    console.error('保存文件信息失败:', error);
    throw error;
  }
}

/**
 * 获取文件信息
 * @param {string} fileId 文件ID
 * @returns {Object} 文件信息对象
 */
function getFileInfo(fileId) {
  try {
    const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '../uploads');
    
    // 查找匹配的文件
    const files = fs.readdirSync(uploadDir);
    const matchedFile = files.find(file => file.startsWith(fileId));
    
    if (!matchedFile) {
      throw new Error('文件不存在');
    }
    
    const filePath = path.join(uploadDir, matchedFile);
    const stats = fs.statSync(filePath);
    
    // 构建文件访问URL
    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    const fileUrl = `${baseUrl}/uploads/${matchedFile}`;
    
    return {
      fileId: fileId,
      fileName: matchedFile,
      filePath: filePath,
      url: fileUrl,
      size: stats.size,
      createdAt: stats.birthtime,
      modifiedAt: stats.mtime
    };
  } catch (error) {
    console.error('获取文件信息失败:', error);
    throw error;
  }
}

/**
 * 删除文件
 * @param {string} fileId 文件ID
 * @returns {boolean} 删除是否成功
 */
function deleteFile(fileId) {
  try {
    const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '../uploads');
    
    // 查找匹配的文件
    const files = fs.readdirSync(uploadDir);
    const matchedFile = files.find(file => file.startsWith(fileId));
    
    if (!matchedFile) {
      throw new Error('文件不存在');
    }
    
    const filePath = path.join(uploadDir, matchedFile);
    fs.unlinkSync(filePath);
    
    return true;
  } catch (error) {
    console.error('删除文件失败:', error);
    throw error;
  }
}

module.exports = {
  saveFileInfo,
  getFileInfo,
  deleteFile
};