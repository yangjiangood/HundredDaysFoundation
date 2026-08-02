# ===== Stage 1: 构建前端 =====
FROM node:22-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
COPY shared/ ../shared/
RUN npm run build

# ===== Stage 2: 后端运行时 =====
FROM node:22-alpine AS runtime
WORKDIR /app/backend

# 安装后端依赖（含 tsx，用于运行 TS 源码）
COPY backend/package*.json ./
RUN npm ci

# 复制后端源码
COPY backend/ ./

# 复制 shared 类型定义
COPY shared/ ../shared/

# 复制前端构建产物（后端 Express 静态托管）
COPY --from=frontend-build /app/frontend/dist ../frontend/dist

# 数据库持久化目录
RUN mkdir -p /app/backend/data
VOLUME /app/backend/data

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["npx", "tsx", "src/index.ts"]
