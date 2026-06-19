# 物笺 - 后端部署完整教程（域名：www.w.luckymax.cn）

> 本教程面向零基础小白，每一步都有详细说明，请按顺序操作。

---

## 第一步：准备阿里云服务器

### 1.1 购买 ECS 服务器

1. 打开浏览器，访问 https://ecs.console.aliyun.com/
2. 登录你的阿里云账号
3. 点击 **创建实例**
4. 选择配置（推荐）：
   - 地域：选择离你最近的（如 **华东1-杭州**）
   - 实例规格：**2核4G**（ecs.t6-c1m2.large 或类似）
   - 镜像：**Ubuntu 22.04 64位**
   - 系统盘：**40GB SSD**
   - 带宽：**3Mbps**（够用）
   - 设置 **root 密码**（**记好这个密码！**）
5. 点击 **立即购买**，完成付款

### 1.2 配置安全组

> 安全组就是服务器的"门禁"，必须开放端口才能访问。

1. 进入阿里云控制台 → **ECS 实例列表**
2. 点击你的实例名称
3. 左侧菜单点击 **安全组**
4. 点击 **配置规则** → **手动添加**
5. 添加以下规则（每条都加）：

| 授权策略 | 优先级 | 协议类型 | 端口范围 | 授权对象 | 说明 |
|---------|--------|---------|---------|---------|------|
| 允许 | 1 | TCP | 22 | 0.0.0.0/0 | SSH远程连接 |
| 允许 | 1 | TCP | 80 | 0.0.0.0/0 | HTTP网页访问 |
| 允许 | 1 | TCP | 443 | 0.0.0.0/0 | HTTPS安全访问 |
| 允许 | 1 | TCP | 8888 | 0.0.0.0/0 | 宝塔面板 |
| 允许 | 1 | TCP | 3306 | 0.0.0.0/0 | MySQL数据库 |

6. 每条填好后点击 **保存**

### 1.3 记录服务器公网IP

在 ECS 实例列表页面，找到你的实例，复制 **公网IP地址**（如 `47.xxx.xxx.xxx`），后面会用到。

---

## 第二步：安装宝塔面板

### 2.1 远程连接服务器

#### Windows 用户：
1. 下载并安装 [MobaXterm](https://mobaxterm.mobatek.net/download.html)（免费的SSH工具）
2. 打开 MobaXterm，点击 **Session** → **SSH**
3. 填写：
   - Remote host: `你的服务器公网IP`
   - Port: `22`
   - Username: `root`
4. 点击 **OK**，输入 root 密码连接

#### 或者用阿里云自带的终端：
1. 在 ECS 实例列表，点击实例右侧的 **远程连接**
2. 选择 **Workbench远程连接**
3. 输入 root 和密码登录

### 2.2 一键安装宝塔面板

连接成功后，在终端中粘贴以下命令并回车：

**Ubuntu 系统：**
```bash
wget -O install.sh https://download.bt.cn/install/install-ubuntu_6.0.sh && sudo bash install.sh
```

**CentOS 系统：**
```bash
yum install -y wget && wget -O install.sh https://download.bt.cn/install/install_6.0.sh && sh install.sh
```

安装过程大约 2-5 分钟，完成后会显示类似这样的信息：

```
==================================================================
外网面板地址: http://47.xxx.xxx.xxx:8888/abcdef12
内网面板地址: http://172.xx.xx.xx:8888/abcdef12
username: abc12345
password: xyz67890
==================================================================
```

**⚠️ 请务必截图或复制保存以上信息！特别是外网面板地址、用户名和密码！**

### 2.3 首次登录宝塔面板

1. 浏览器打开 **外网面板地址**（上面显示的那个链接）
2. 输入 **username** 和 **password** 登录
3. 首次登录会弹出 **推荐安装套件**，选择：
   - **LNMP（推荐）**
   - Nginx: `1.24`
   - MySQL: `5.7`（推荐5.7，兼容性好）
   - PHP: **不选**（我们用Node.js，不需要PHP）
   - FTP: **不选**
   - phpMyAdmin: **不选**
4. 点击 **一键安装**，等待安装完成（约5-15分钟）

### 2.4 安装 Node.js

1. 在宝塔面板左侧菜单点击 **软件商店**
2. 在搜索框输入 **Node.js**
3. 找到 **Node.js版本管理器**，点击 **安装**
4. 安装完成后，点击 **设置**
5. 点击 **安装新版本**，选择 **18.19.0**（或18.x最新版）
6. 安装完成后，点击 **设置为默认版本**

---

## 第三步：域名解析配置

### 3.1 配置域名 DNS

> 让 `www.w.luckymax.cn` 指向你的服务器

1. 登录你的域名管理平台（阿里云万网 / 腾讯云 / Cloudflare 等）
2. 找到 `luckymax.cn` 的 DNS 解析设置
3. 添加以下记录：

| 记录类型 | 主机记录 | 记录值 | TTL |
|---------|---------|--------|-----|
| A | w | 你的服务器公网IP | 600 |
| A | www.w | 你的服务器公网IP | 600 |

4. 保存后等待 5-10 分钟生效

### 3.2 验证域名解析

在终端中执行：
```bash
ping www.w.luckymax.cn
```

如果显示的 IP 是你的服务器公网IP，说明解析成功。

---

## 第四步：创建 MySQL 数据库

### 4.1 创建数据库

1. 在宝塔面板左侧菜单点击 **数据库**
2. 点击右上角 **添加数据库**
3. 填写：
   - 数据库名：`hengwu`
   - 用户名：`hengwu`
   - 密码：**设置一个强密码**（如 `Hengwu@2024!`）
   - 访问权限：**本地服务器**（重要！不要选"所有人"，不安全）
4. 点击 **提交**
5. **记住数据库密码！** 后面要用

### 4.2 导入建表 SQL

1. 在数据库列表找到 `hengwu`，点击右侧的 **管理**（或 phpMyAdmin）
2. 在左侧点击数据库名 `hengwu`
3. 点击顶部的 **导入** 标签
4. 点击 **选择文件**，上传 `server/init.sql` 文件
5. 点击底部的 **执行**
6. 如果显示"导入成功"，左侧应该能看到4张新表：
   - `users`
   - `categories`
   - `goods`
   - `goods_images`

---

## 第五步：上传后端代码

### 5.1 创建网站目录

1. 在宝塔面板左侧菜单点击 **文件**
2. 进入 `/www/wwwroot/` 目录
3. 点击左上角 **新建文件夹**，命名为 `hengwu-server`

### 5.2 上传文件

1. 打开 `D:\Code\Equilist\server\` 文件夹（你本地的后端代码）
2. 选中以下所有文件和文件夹（**不要选 node_modules 和 package-lock.json**）：
   ```
   .env
   app.js
   init.sql
   package.json
   README.md
   config/
   controllers/
   middleware/
   routes/
   uploads/
   ```
3. 拖拽到宝塔面板的 `/www/wwwroot/hengwu-server/` 目录中
4. 等待上传完成

### 5.3 修改 .env 配置

1. 在宝塔面板文件管理器中，找到 `/www/wwwroot/hengwu-server/.env`
2. 双击打开，修改为以下内容：

```env
# 服务器配置
PORT=3000

# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=hengwu
DB_PASSWORD=你在第四步设置的数据库密码
DB_NAME=hengwu

# JWT密钥（随便打一串复杂的字符）
JWT_SECRET=hengwu_jwt_secret_2024_abc123def456xyz

# 微信小程序配置（后面第六步获取）
WX_APPID=先不填后面再改
WX_SECRET=先不填后面再改

# 文件上传配置
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=5242880
```

3. 点击 **保存**

### 5.4 安装依赖并启动

1. 在宝塔面板左侧菜单点击 **终端**
2. 依次执行以下命令：

```bash
# 进入项目目录
cd /www/wwwroot/hengwu-server

# 安装依赖
npm install --production

# 安装 PM2（进程守护工具）
npm install -g pm2

# 用 PM2 启动项目
pm2 start app.js --name hengwu-server

# 查看运行状态
pm2 list
```

3. 如果看到 `hengwu-server` 状态是 `online`，说明启动成功！

```bash
# 查看日志确认
pm2 logs hengwu-server
```

4. 应该看到：
```
✅ 数据库连接成功
✅ 服务器已启动，监听端口 3000
```

5. 设置开机自启：
```bash
pm2 startup
pm2 save
```

### 5.5 测试接口

在终端执行：
```bash
curl http://127.0.0.1:3000/api/health
```

如果返回 `{"code":0,"msg":"服务器运行正常",...}` 说明后端运行正常。

---

## 第六步：配置 Nginx 反向代理 + HTTPS

> 这一步让外部通过域名访问你的后端 API

### 6.1 添加网站

1. 在宝塔面板左侧菜单点击 **网站**
2. 点击 **添加站点**
3. 填写：
   - 域名：`www.w.luckymax.cn` 和 `w.luckymax.cn`（两个都填，换行分隔）
   - 根目录：`/www/wwwroot/hengwu-server`
   - PHP版本：**纯静态**
4. 点击 **提交**

### 6.2 配置反向代理

1. 在网站列表中找到 `www.w.luckymax.cn`
2. 点击右侧 **设置**
3. 左侧菜单点击 **反向代理**
4. 点击 **添加反向代理**
5. 填写：
   - 代理名称：`hengwu-api`
   - 目标URL：`http://127.0.0.1:3000`
6. 点击 **提交**

### 6.3 配置 HTTPS（SSL证书）

1. 在网站设置中，左侧点击 **SSL**
2. 点击 **Let's Encrypt** 标签
3. 申请方式选择 **文件验证**
4. 勾选 `www.w.luckymax.cn` 和 `w.luckymax.cn`
5. 点击 **申请**
6. 等待申请成功后，开启 **强制HTTPS**
7. 关闭设置窗口

### 6.4 验证部署

打开浏览器访问：
```
https://www.w.luckymax.cn/api/health
```

如果看到 `{"code":0,"msg":"服务器运行正常",...}` 🎉 **恭喜！后端部署成功！**

---

## 第七步：微信小程序配置

### 7.1 获取 AppID 和 AppSecret

1. 打开 https://mp.weixin.qq.com/
2. 登录你的小程序账号
3. 左侧菜单：**开发** → **开发管理** → **开发设置**
4. 找到 **开发者ID**，复制：
   - AppID(小程序ID)
   - AppSecret(小程序密钥)（点击查看并复制）

### 7.2 更新服务器 .env 中的微信配置

1. 回到宝塔面板 → 文件 → `/www/wwwroot/hengwu-server/.env`
2. 修改：
```env
WX_APPID=你复制的AppID
WX_SECRET=你复制的AppSecret
```
3. 保存后重启服务：
   - 打开终端，执行：`pm2 restart hengwu-server`

### 7.3 配置小程序服务器域名

1. 在微信公众平台 → **开发** → **开发管理** → **开发设置**
2. 往下找到 **服务器域名**，点击 **修改**
3. 填写：
   - request合法域名：`https://www.w.luckymax.cn`
   - uploadFile合法域名：`https://www.w.luckymax.cn`
   - downloadFile合法域名：`https://www.w.luckymax.cn`
4. 点击 **保存并提交**

### 7.4 修改前端 request.js

将你的前端项目中 `utils/request.js` 的 BASE_URL 改为：

```javascript
const BASE_URL = 'https://www.w.luckymax.cn'
```

---

## 第八步：完整验证清单

按以下顺序逐项检查：

- [ ] 访问 `https://www.w.luckymax.cn/api/health` 返回正常
- [ ] 宝塔面板 MySQL 服务运行中
- [ ] PM2 中 `hengwu-server` 状态为 `online`
- [ ] `.env` 中数据库密码、JWT密钥、AppID、AppSecret 都已填写
- [ ] 微信公众平台服务器域名已配置为 `https://www.w.luckymax.cn`
- [ ] 前端 `request.js` 的 BASE_URL 改为 `https://www.w.luckymax.cn`

---

## 常用运维命令

```bash
# 查看服务状态
pm2 list

# 查看实时日志
pm2 logs hengwu-server

# 重启服务
pm2 restart hengwu-server

# 停止服务
pm2 stop hengwu-server

# 进入项目目录
cd /www/wwwroot/hengwu-server

# 查看 .env 配置
cat .env

# 测试数据库连接
mysql -u hengwu -p hengwu
```

---

## 常见问题排查

### 问题1：访问域名返回 502 Bad Gateway
**原因：** Node.js 服务没启动
**解决：**
```bash
cd /www/wwwroot/hengwu-server
pm2 restart hengwu-server
```

### 问题2：数据库连接失败
**原因：** `.env` 中数据库密码不对
**解决：**
1. 去宝塔面板 → 数据库，确认密码
2. 修改 `.env` 中的 `DB_PASSWORD`
3. `pm2 restart hengwu-server`

### 问题3：微信小程序请求报错
**原因：** 域名没配置或 AppID/Secret 错误
**解决：**
1. 确认微信公众平台 → 开发设置 → 服务器域名填写正确
2. 确认 `.env` 中 `WX_APPID` 和 `WX_SECRET` 正确
3. 开发阶段可在微信开发者工具中勾选 **"不校验合法域名"**（仅调试用）

### 问题4：HTTPS 证书申请失败
**原因：** 域名解析还没生效
**解决：**
1. 确认 DNS 解析已添加（第三步）
2. `ping www.w.luckymax.cn` 确认 IP 正确
3. 等待 10 分钟后重试

### 问题5：上传图片失败
**原因：** uploads 目录权限不足
**解决：**
```bash
chmod -R 755 /www/wwwroot/hengwu-server/uploads
```

---

## API 接口速查

| 方法 | 路径 | 说明 | 需要Token |
|------|------|------|----------|
| POST | /api/auth/wx-login | 微信登录 | ❌ |
| GET | /api/auth/profile | 获取用户信息 | ✅ |
| PUT | /api/auth/profile | 更新用户信息 | ✅ |
| GET | /api/goods/list | 物品列表 | ✅ |
| GET | /api/goods/stats | 统计数据 | ✅ |
| GET | /api/goods/:id | 物品详情 | ✅ |
| POST | /api/goods | 创建物品 | ✅ |
| PUT | /api/goods/:id | 更新物品 | ✅ |
| DELETE | /api/goods/:id | 删除物品 | ✅ |
| GET | /api/categories | 分类列表 | ✅ |
| POST | /api/categories | 创建分类 | ✅ |
| PUT | /api/categories/:id | 更新分类 | ✅ |
| DELETE | /api/categories/:id | 删除分类 | ✅ |
| POST | /api/upload/image | 上传图片 | ✅ |
| POST | /api/sync/backup | 备份数据 | ✅ |
| GET | /api/sync/restore | 恢复数据 | ✅ |

Token 格式：`Authorization: Bearer <你的token>`

---

**🎉 恭喜你完成部署！如有问题随时问我。**
