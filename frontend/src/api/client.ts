import axios, { AxiosError } from 'axios';

// localStorage 键名（与 AuthContext 保持一致）
export const TOKEN_KEY = 'hdf_token';
export const USER_KEY = 'hdf_user';

// axios 实例：baseURL = /api，开发环境由 vite proxy 转发到 Express:3000
const client = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// 请求拦截器：注入 Authorization: Bearer <token>
client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (err) => Promise.reject(err)
);

// 响应拦截器：401 → 清 token + 跳 /login（避免在登录页自身触发死循环）
client.interceptors.response.use(
  (resp) => resp,
  (error: AxiosError) => {
    const status = error.response?.status;
    if (status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      // 排除登录接口自身（避免登录失败误跳转）以及当前已在 /login 的情况
      const url = error.config?.url ?? '';
      const isLoginRequest = url.includes('/auth/login');
      const isOnLoginPage = window.location.pathname.startsWith('/login');
      if (!isLoginRequest && !isOnLoginPage) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// 统一错误信息提取
export function extractError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: string; message?: string } | undefined;
    return data?.error || data?.message || err.message || '请求失败';
  }
  return (err as Error)?.message || '未知错误';
}

export default client;
