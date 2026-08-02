import client from './client';
import type { ViolationLog } from '@shared/types';

export const violationApi = {
  // 触发禁色戒忏悔
  lust: (recordDate?: string) =>
    client.post<{ success: boolean; violation: ViolationLog }>('/violation/lust', { record_date: recordDate }).then((r) => r.data),
  // 待复盘检测
  pendingReview: () =>
    client.get<{ pending: ViolationLog | null }>('/violation/pending-review').then((r) => r.data),
  // 提交复盘
  review: (id: number, content: string) =>
    client.post<{ success: boolean }>(`/violation/${id}/review`, { content }).then((r) => r.data),
};
