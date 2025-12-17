# 多功能办公格式转换工具 - 服务器部署指南

## 项目概述

本项目是基于微信小程序的多功能办公格式转换工具的后端服务，使用腾讯云轻量应用服务器部署。该服务提供文件上传、格式转换和文档解析等功能，通过调用阿里云DocMind API实现各种转换和解析操作。

## 功能特性

- 文件上传和管理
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

## 技术栈

- Node.js
- Express.js
- Multer (文件上传)
- Axios (HTTP请求)
- Crypto-JS (加密)
- PM2 (进程管理)
- Nginx (反向代理)

## 服务器要求

- 操作系统：Ubuntu 20.04 LTS 或更高版本
- 内存：至少 1GB RAM
- 存储：至少 20GB 可用空间
- 网络：公网IP地址

## 部署步骤

### 1. 购买腾讯云轻量应用服务器

1. 访问 [腾讯云官网](https://cloud.tencent.com/)
2. 选择"轻量应用服务器"
3. 选择镜像：Ubuntu 20.04 LTS
4. 选择配置：建议至少 1GB RAM，20GB SSD
5. 设置登录密码或SSH密钥
6. 完成购买并记录服务器IP地址

### 2. 连接服务器

使用SSH连接到您的服务器：

```bash
ssh root@your_server_ip
```

### 3. 部署应用

有两种方式部署应用：

#### 方式一：使用自动化部署脚本（推荐）

1. 上传项目文件到服务器：

```bash
# 在本地执行，将项目文件上传到服务器
scp -r server-code/ root@your_server_ip:/root/
```

2. 连接服务器并运行部署脚本：

```bash
ssh root@your_server_ip
cd server-code
chmod +x deploy.sh
./deploy.sh
```

#### 方式二：手动部署

1. 更新系统软件包：

```bash
sudo apt update && sudo apt upgrade -y
```

2. 安装Node.js：

```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

3. 验证安装：

```bash
node --version
npm --version
```

4. 安装PM2：

```bash
sudo npm install pm2 -g
```

5. 安装Nginx：

```bash
sudo apt install nginx -y
sudo systemctl start nginx
sudo systemctl enable nginx
```

6. 创建应用目录并上传代码：

```bash
sudo mkdir -p /var/www/office-converter
sudo chown -R $USER:$USER /var/www/office-converter
cd /var/www/office-converter
# 上传应用代码到此目录
mkdir -p uploads downloads
```

7. 安装应用依赖：

```bash
npm install
```

8. 配置环境变量：

```bash
cp .env.example .env
nano .env
```

编辑 `.env` 文件，填入您的阿里云API密钥和其他配置：

```
ALIYUN_ACCESS_KEY_ID=your_access_key_id
ALIYUN_ACCESS_KEY_SECRET=your_access_key_secret
ALIYUN_ENDPOINT=https://pdf-to-word.aliyuncs.com
PORT=3000
NODE_ENV=production
UPLOAD_DIR=/var/www/office-converter/uploads
BASE_URL=https://your-domain.com
```

9. 配置Nginx反向代理：

```bash
sudo nano /etc/nginx/sites-available/office-converter
```

添加以下内容：

```nginx
server {
    listen 80;
    server_name your-domain.com;  # 替换为您的域名或IP地址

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
    }

    location /uploads/ {
        alias /var/www/office-converter/uploads/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    location /downloads/ {
        alias /var/www/office-converter/downloads/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

启用站点：

```bash
sudo ln -s /etc/nginx/sites-available/office-converter /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
```

10. 使用PM2启动应用：

```bash
pm2 start app.js --name "office-converter"
pm2 save
pm2 startup
```

### 4. 配置SSL证书（可选但推荐）

1. 安装Certbot：

```bash
sudo apt install certbot python3-certbot-nginx -y
```

2. 获取SSL证书：

```bash
sudo certbot --nginx -d your-domain.com
```

3. 设置自动续期：

```bash
sudo crontab -l | { cat; echo "0 12 * * * /usr/bin/certbot renew --quiet"; } | sudo crontab -
```

### 5. 配置防火墙

```bash
sudo ufw allow ssh
sudo ufw allow 'Nginx Full'
sudo ufw --force enable
```

## API接口说明

### 文件上传

- **URL**: `POST /api/upload`
- **参数**: 文件（multipart/form-data）
- **返回**: 文件ID和文件信息

### 格式转换接口

所有转换接口都使用相同的请求格式：

- **URL**: `POST /api/convert/{conversion-type}`
- **参数**: `{ "fileId": "文件ID" }`
- **返回**: 转换任务ID和结果

支持的转换类型：
- `pdf-to-word`: PDF转Word
- `image-to-word`: 图片转Word
- `pdf-to-excel`: PDF转Excel
- `image-to-excel`: 图片转Excel
- `pdf-to-image`: PDF转图片
- `image-to-pdf`: 图片转PDF

### 文档解析接口

- **URL**: `POST /api/analyze/{analysis-type}`
- **参数**: `{ "fileId": "文件ID" }`
- **返回**: 解析结果

支持的解析类型：
- `document`: 文档解析(大模型版)
- `electronic-document`: 电子文档解析
- `smart-document`: 文档智能解析
- `smart-table`: 表格智能解析

### 获取任务状态

- **URL**: `GET /api/task/{taskId}`
- **返回**: 任务状态和结果

## 小程序配置

在小程序中，您需要修改API请求地址为您的服务器地址：

1. 修改 `utils/api.js` 文件中的 `BASE_URL`：

```javascript
const BASE_URL = 'https://your-domain.com/api';
```

2. 确保您的域名已添加到小程序的服务器域名白名单中。

## 监控和维护

### 查看应用状态

```bash
pm2 status
pm2 logs office-converter
```

### 重启应用

```bash
pm2 restart office-converter
```

### 查看Nginx日志

```bash
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

## 常见问题

### 1. 文件上传失败

- 检查文件大小是否超过限制（默认20MB）
- 检查文件类型是否被允许
- 检查上传目录权限

### 2. 转换失败

- 检查阿里云API密钥是否正确配置
- 检查网络连接是否正常
- 查看应用日志获取详细错误信息

### 3. Nginx 502错误

- 检查Node.js应用是否正常运行
- 检查Nginx配置是否正确
- 检查防火墙设置

## 安全建议

1. 定期更新系统和依赖包
2. 使用强密码和SSH密钥
3. 配置防火墙规则
4. 定期备份数据
5. 监控服务器资源使用情况

## 扩展功能

1. 添加用户认证和授权
2. 实现文件存储到对象存储服务（如腾讯云COS）
3. 添加转换任务队列和进度跟踪
4. 实现文件过期清理机制
5. 添加使用统计和限制

## 联系支持

如果您在部署过程中遇到问题，请查看日志文件或联系技术支持。