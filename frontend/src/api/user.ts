import client from './client';

export const userApi = {
  // 修改密码（POST /api/auth/password）
  changePassword: (oldPassword: string, newPassword: string) =>
    client
      .post<{ success: boolean }>('/auth/password', { oldPassword, newPassword })
      .then((r) => r.data),
  // 修改修行开始日期（PUT /api/config/cultivation-start）
  changeCultivationStart: (date: string) =>
    client
      .put<{ success: boolean; cultivation_start_date: string }>('/config/cultivation-start', {
        cultivation_start_date: date,
      })
      .then((r) => r.data),
};
