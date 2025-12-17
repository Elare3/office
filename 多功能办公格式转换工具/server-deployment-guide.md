// 腾讯云轻量应用服务器部署指南

## 1. 服务器购买与配置

### 1.1 购买腾讯云轻量应用服务器
1. 访问腾讯云官网：https://cloud.tencent.com/
2. 选择"轻量应用服务器"
3. 推荐配置：
   - 地域：选择离您最近的区域
   - 镜像：选择"Node.js 14.16"或"Ubuntu 20.04"
   - 实例规格：2核2G（起步配置）
   - 系统盘：50GB SSD云硬盘
   - 带宽：3Mbps（可根据需要调整）

### 1.2 服务器安全组配置
在腾讯云控制台配置安全组，开放以下端口：
- 22：SSH访问
- 80：HTTP访问
- 443：HTTPS访问
- 3000：Node.js应用端口（可根据需要调整）

## 2. 服务器环境搭建

### 2.1 连接服务器
使用SSH工具连接服务器：
```bash
ssh root@您的服务器IP
```

### 2.2 安装必要软件
```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装Node.js（如果选择Ubuntu镜像）
curl -fsSL https://deb.nodesource.com/setup_16.x | sudo -E bash -
sudo apt-get install -y nodejs

# 安装PM2（进程管理器）
sudo npm install pm2 -g

# 安装Nginx（反向代理）
sudo apt install nginx -y

# 安装Git
sudo apt install git -y
```

## 3. 后端服务开发

### 3.1 创建项目目录
```bash
mkdir -p /var/www/docmind-api
cd /var/www/docmind-api
```

### 3.2 初始化Node.js项目
```bash
npm init -y
npm install express multer axios crypto-js cors dotenv
```

### 3.3 创建主应用文件
创建/var/www/docmind-api/app.js文件，内容见app.js

### 3.4 创建阿里云API调用模块
创建/var/www/docmind-api/services/aliyun.js文件，内容见services/aliyun.js

### 3.5 创建文件上传处理模块
创建/var/www/docmind-api/services/fileUpload.js文件，内容见services/fileUpload.js

## 4. 配置环境变量

创建/var/www/docmind-api/.env文件：
```
# 服务器配置
PORT=3000
NODE_ENV=production

# 阿里云配置
ALIYUN_ACCESS_KEY_ID=您的AccessKey ID
ALIYUN_ACCESS_KEY_SECRET=您的AccessKey Secret
ALIYUN_ENDPOINT=https://pdf-to-word.aliyuncs.com

# 文件存储配置
UPLOAD_DIR=/var/www/docmind-api/uploads
MAX_FILE_SIZE=20971520
```

## 5. 配置Nginx反向代理

创建/etc/nginx/sites-available/docmind-api文件：
```nginx
server {
    listen 80;
    server_name 您的域名或IP;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # 文件上传大小限制
        client_max_body_size 20M;
    }
}
```

启用站点：
```bash
sudo ln -s /etc/nginx/sites-available/docmind-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## 6. 使用PM2启动应用

```bash
cd /var/www/docmind-api
pm2 start app.js --name docmind-api
pm2 save
pm2 startup
```

## 7. 配置SSL证书（可选但推荐）

### 7.1 安装Certbot
```bash
sudo apt install certbot python3-certbot-nginx -y
```

### 7.2 获取SSL证书
```bash
sudo certbot --nginx -d 您的域名
```

## 8. 修改小程序代码

### 8.1 修改API配置
修改小程序项目中的utils/api.js文件，将API调用指向您的服务器：
```javascript
// 将ALIYUN_CONFIG.endpoint修改为您的服务器地址
const API_BASE_URL = 'https://您的域名或IP';

// 修改callAliyunApi函数
async function callAliyunApi(action, params) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${API_BASE_URL}/api/${action}`,
      method: 'POST',
      data: params,
      header: {
        'content-type': 'application/json'
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data.success) {
          resolve(res.data.data);
        } else {
          reject(new Error(res.data.message || '请求失败'));
        }
      },
      fail: (error) => {
        console.error('API调用失败:', error);
        reject(error);
      }
    });
  });
}
```

### 8.2 修改文件上传逻辑
修改utils/api.js中的uploadFileToOBS函数：
```javascript
function uploadFileToOBS(file) {
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${API_BASE_URL}/api/upload`,
      filePath: file.path,
      name: 'file',
      formData: {
        'fileName': file.name
      },
      success: (res) => {
        const data = JSON.parse(res.data);
        if (data.success) {
          resolve({
            url: data.data.url,
            fileId: data.data.fileId
          });
        } else {
          reject(new Error(data.message || '上传失败'));
        }
      },
      fail: (error) => {
        console.error('文件上传失败:', error);
        reject(error);
      }
    });
  });
}
```

## 9. 微信小程序后台配置

1. 登录微信公众平台
2. 进入"开发"->"开发管理"->"开发设置"
3. 在"服务器域名"中添加您的域名到：
   - request合法域名：https://您的域名
   - uploadFile合法域名：https://您的域名
   - downloadFile合法域名：https://您的域名

## 10. 测试与部署

1. 重启服务器：
```bash
sudo reboot
```

2. 检查服务状态：
```bash
pm2 status
sudo systemctl status nginx
```

3. 测试API：
```bash
curl -X POST https://您的域名/api/health
```

## 11. 监控与维护

### 11.1 查看日志
```bash
# PM2日志
pm2 logs docmind-api

# Nginx日志
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### 11.2 更新应用
```bash
cd /var/www/docmind-api
git pull
pm2 restart docmind-api
```

### 11.3 备份数据
```bash
# 创建备份脚本
sudo nano /usr/local/bin/backup-docmind.sh

# 添加以下内容
#!/bin/bash
DATE=$(date +%Y%m%d)
tar -czf /backup/docmind-api-$DATE.tar.gz /var/www/docmind-api

# 设置执行权限
sudo chmod +x /usr/local/bin/backup-docmind.sh

# 添加到crontab
sudo crontab -e
# 添加以下行，每天凌晨3点备份
0 3 * * * /usr/local/bin/backup-docmind.sh
```

## 注意事项

1. **安全性**：
   - 定期更新系统和依赖包
   - 使用防火墙限制不必要的端口访问
   - 定期备份数据

2. **性能优化**：
   - 根据使用情况调整服务器配置
   - 考虑使用CDN加速文件下载
   - 监控服务器资源使用情况

3. **成本控制**：
   - 阿里云DocMind API按量计费，注意控制使用量
   - 定期检查腾讯云账单，避免意外费用

4. **扩展性**：
   - 可以考虑使用腾讯云COS存储文件，减轻服务器压力
   - 可以使用腾讯云CLB负载均衡，应对高并发场景