# 多功能办公格式转换工具

这是一个基于微信小程序开发的多功能办公格式转换工具，集成了阿里云DocMind API提供的多种文档转换和解析功能。

## 功能列表

### 转换功能
- 📄 PDF转Word
- 🖼️ 图片转Word
- 📊 PDF转Excel
- 🖼️ 图片转Excel
- 📄 PDF转图片
- 🖼️ 图片转PDF

### 解析功能
- 🔍 文档解析(大模型版)
- 📑 电子文档解析
- 🧠 文档智能解析
- 📈 表格智能解析

## 阿里云配置步骤

要使用本工具，您需要在阿里云开通相关服务并获取API配置参数：

### 1. 开通阿里云DocMind API服务
1. 登录阿里云控制台：https://console.aliyun.com/
2. 搜索并进入"DocMind API"服务
3. 开通以下服务：
   - PDF转Word
   - 图片转Word
   - PDF转Excel
   - 图片转Excel
   - PDF转图片
   - 图片转PDF
   - 文档解析(大模型版)
   - 电子文档解析
   - 文档智能解析
   - 表格智能解析

### 2. 获取AccessKey
1. 进入阿里云控制台的"AccessKey管理"页面
2. 创建或使用已有AccessKey
3. 记录AccessKey ID和AccessKey Secret

### 3. 配置小程序
1. 打开小程序项目中的`app.js`文件
2. 在`globalData.aliCloudConfig`中填入您的AccessKey信息：
   ```javascript
   aliCloudConfig: {
     accessKeyId: '您的AccessKey ID',
     accessKeySecret: '您的AccessKey Secret',
     endpoint: 'https://pdf-to-word.aliyuncs.com' // 根据不同功能可能需要调整
   }
   ```

## 小程序使用方法

### 1. 选择功能
在首页点击您需要使用的功能卡片，进入相应的转换或解析页面。

### 2. 上传文件
根据页面提示，点击"选择文件"按钮，从手机中选择需要转换或解析的文件。

### 3. 开始转换/解析
点击"立即开始"按钮，等待转换或解析完成。

### 4. 查看结果
- 对于转换功能，转换完成后点击"下载文件"按钮获取转换结果
- 对于解析功能，解析完成后点击"查看解析结果"按钮查看解析数据

## 注意事项

1. 文件大小限制：单文件大小不超过20MB
2. 网络要求：所有功能需要联网使用
3. 阿里云费用：使用阿里云DocMind API会产生相应费用，请关注阿里云控制台的费用信息
4. 数据安全：文件转换和解析过程在阿里云服务器上进行，请确保您的文件内容符合相关法律法规

## 技术说明

- 小程序框架：微信小程序原生开发
- API服务：阿里云DocMind API
- 核心功能：文件转换、文档解析

## 更新日志

- v1.0.0：初始版本，集成10种阿里云DocMind API功能

## 联系方式

如有问题或建议，请联系开发者。