#!/bin/bash

# 腾讯云轻量应用服务器部署脚本

# 更新系统
echo "更新系统软件包..."
sudo apt update && sudo apt upgrade -y

# 安装Node.js
echo "安装Node.js..."
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 验证Node.js和npm安装
echo "验证Node.js和npm安装..."
node --version
npm --version

# 安装PM2进程管理器
echo "安装PM2进程管理器..."
sudo npm install pm2 -g

# 安装Nginx
echo "安装Nginx..."
sudo apt install nginx -y

# 启动并启用Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# 创建应用目录
echo "创建应用目录..."
sudo mkdir -p /var/www/office-converter
sudo chown -R $USER:$USER /var/www/office-converter

# 进入应用目录
cd /var/www/office-converter

# 创建上传和下载目录
mkdir -p uploads downloads

# 克隆或上传应用代码
echo "请将应用代码上传到 /var/www/office-converter 目录"
echo "或者使用git克隆您的代码仓库"

# 安装应用依赖
echo "安装应用依赖..."
npm install

# 创建环境变量文件
echo "创建环境变量文件..."
cp .env.example .env
echo "请编辑 .env 文件，填入您的阿里云API密钥和其他配置"

# 配置Nginx反向代理
echo "配置Nginx反向代理..."
sudo tee /etc/nginx/sites-available/office-converter > /dev/null <<EOF
server {
    listen 80;
    server_name your-domain.com;  # 替换为您的域名或IP地址

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }

    # 静态文件直接由Nginx提供服务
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
EOF

# 启用Nginx站点
sudo ln -s /etc/nginx/sites-available/office-converter /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# 测试Nginx配置
sudo nginx -t

# 重启Nginx
sudo systemctl restart nginx

# 使用PM2启动应用
echo "使用PM2启动应用..."
pm2 start app.js --name "office-converter"

# 保存PM2配置
pm2 save

# 设置PM2开机自启
pm2 startup

# 配置防火墙
echo "配置防火墙..."
sudo ufw allow ssh
sudo ufw allow 'Nginx Full'
sudo ufw --force enable

# 安装SSL证书（Let's Encrypt）
echo "安装SSL证书..."
sudo apt install certbot python3-certbot-nginx -y

# 获取SSL证书（请替换为您的域名）
echo "请运行以下命令获取SSL证书："
echo "sudo certbot --nginx -d your-domain.com"

# 设置自动续期
echo "设置SSL证书自动续期..."
sudo crontab -l | { cat; echo "0 12 * * * /usr/bin/certbot renew --quiet"; } | sudo crontab -

echo "部署完成！"
echo "请确保："
echo "1. 编辑 /var/www/office-converter/.env 文件，填入正确的配置"
echo "2. 将您的域名指向服务器IP地址"
echo "3. 运行 sudo certbot --nginx -d your-domain.com 获取SSL证书"
echo "4. 测试应用是否正常运行：curl http://localhost:3000/health"