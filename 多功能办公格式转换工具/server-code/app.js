const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const dotenv = require('dotenv');
const aliyunService = require('./services/aliyun');
const fileUploadService = require('./services/fileUpload');

// 加载环境变量
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件配置
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务（用于下载转换后的文件）
app.use('/downloads', express.static(path.join(__dirname, 'downloads')));

// 确保上传和下载目录存在
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, 'uploads');
const downloadDir = path.join(__dirname, 'downloads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

if (!fs.existsSync(downloadDir)) {
  fs.mkdirSync(downloadDir, { recursive: true });
}

// 配置文件上传
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // 使用时间戳和随机数生成唯一文件名
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, uniqueSuffix + ext);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 20 * 1024 * 1024 // 默认20MB
  }
});

// API路由

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: '服务正常运行' });
});

// 文件上传
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: '没有上传文件' });
    }

    const fileInfo = await fileUploadService.saveFileInfo(req.file);
    
    res.json({
      success: true,
      data: {
        fileId: fileInfo.fileId,
        url: fileInfo.url,
        originalName: req.file.originalname,
        size: req.file.size
      }
    });
  } catch (error) {
    console.error('文件上传失败:', error);
    res.status(500).json({ success: false, message: '文件上传失败' });
  }
});

// PDF转Word
app.post('/api/convertPdfToWord', async (req, res) => {
  try {
    const { fileId } = req.body;
    const result = await aliyunService.convertPdfToWord(fileId);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('PDF转Word失败:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 图片转Word
app.post('/api/convertImageToWord', async (req, res) => {
  try {
    const { fileId } = req.body;
    const result = await aliyunService.convertImageToWord(fileId);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('图片转Word失败:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PDF转Excel
app.post('/api/convertPdfToExcel', async (req, res) => {
  try {
    const { fileId } = req.body;
    const result = await aliyunService.convertPdfToExcel(fileId);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('PDF转Excel失败:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 图片转Excel
app.post('/api/convertImageToExcel', async (req, res) => {
  try {
    const { fileId } = req.body;
    const result = await aliyunService.convertImageToExcel(fileId);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('图片转Excel失败:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PDF转图片
app.post('/api/convertPdfToImage', async (req, res) => {
  try {
    const { fileId } = req.body;
    const result = await aliyunService.convertPdfToImage(fileId);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('PDF转图片失败:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 图片转PDF
app.post('/api/convertImageToPdf', async (req, res) => {
  try {
    const { fileId } = req.body;
    const result = await aliyunService.convertImageToPdf(fileId);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('图片转PDF失败:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 文档解析(大模型版)
app.post('/api/analyzeDocument', async (req, res) => {
  try {
    const { fileId } = req.body;
    const result = await aliyunService.analyzeDocument(fileId);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('文档解析失败:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 电子文档解析
app.post('/api/analyzeElectronicDocument', async (req, res) => {
  try {
    const { fileId } = req.body;
    const result = await aliyunService.analyzeElectronicDocument(fileId);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('电子文档解析失败:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 文档智能解析
app.post('/api/analyzeSmartDocument', async (req, res) => {
  try {
    const { fileId } = req.body;
    const result = await aliyunService.analyzeSmartDocument(fileId);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('文档智能解析失败:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 表格智能解析
app.post('/api/analyzeSmartTable', async (req, res) => {
  try {
    const { fileId } = req.body;
    const result = await aliyunService.analyzeSmartTable(fileId);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('表格智能解析失败:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取转换结果
app.get('/api/getTaskResult/:taskId', async (req, res) => {
  try {
    const { taskId } = req.params;
    const result = await aliyunService.getTaskResult(taskId);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('获取任务结果失败:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({ success: false, message: '服务器内部错误' });
});

// 404处理
app.use((req, res) => {
  res.status(404).json({ success: false, message: '接口不存在' });
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT}`);
});