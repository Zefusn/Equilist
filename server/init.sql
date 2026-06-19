-- 衡物 - 个人资产管理小程序数据库初始化脚本
-- 使用前请先创建数据库: CREATE DATABASE hengwu DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE hengwu;

-- 用户表
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `openid` VARCHAR(64) NOT NULL UNIQUE COMMENT '微信openid',
  `session_key` VARCHAR(128) DEFAULT NULL COMMENT '微信session_key',
  `nickname` VARCHAR(64) DEFAULT '微信用户' COMMENT '昵称',
  `avatar` VARCHAR(512) DEFAULT '' COMMENT '头像URL',
  `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX `idx_openid` (`openid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- 分类表
CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL COMMENT '用户ID',
  `name` VARCHAR(64) NOT NULL COMMENT '分类名称',
  `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  INDEX `idx_user_id` (`user_id`),
  UNIQUE KEY `uk_user_category` (`user_id`, `name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='分类表';

-- 物品表
CREATE TABLE IF NOT EXISTS `goods` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL COMMENT '用户ID',
  `name` VARCHAR(128) NOT NULL COMMENT '物品名称',
  `category_id` INT UNSIGNED DEFAULT NULL COMMENT '分类ID',
  `category_name` VARCHAR(64) DEFAULT NULL COMMENT '分类名称（冗余）',
  `price` DECIMAL(10,2) DEFAULT NULL COMMENT '购入价格',
  `buy_time` DATE DEFAULT NULL COMMENT '购入时间',
  `status` TINYINT UNSIGNED NOT NULL DEFAULT 1 COMMENT '使用状态：1=在用，2=闲置，3=维修，4=售出，5=报废',
  `warranty_end` DATE DEFAULT NULL COMMENT '保修到期',
  `remark` TEXT DEFAULT NULL COMMENT '备注',
  `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX `idx_user_id` (`user_id`),
  INDEX `idx_category_id` (`category_id`),
  INDEX `idx_status` (`status`),
  INDEX `idx_create_time` (`create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='物品表';

-- 物品图片表
CREATE TABLE IF NOT EXISTS `goods_images` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `goods_id` INT UNSIGNED NOT NULL COMMENT '物品ID',
  `image_url` VARCHAR(512) NOT NULL COMMENT '图片URL',
  `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  INDEX `idx_goods_id` (`goods_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='物品图片表';

-- 插入默认分类（可选）
-- INSERT INTO `categories` (`user_id`, `name`) VALUES
-- (1, '电子产品'),
-- (1, '生活用品'),
-- (1, '衣物鞋帽'),
-- (1, '书籍文具'),
-- (1, '运动器材'),
-- (1, '其他');
