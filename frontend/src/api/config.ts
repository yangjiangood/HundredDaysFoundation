import client from './client';

export interface StageTextItem {
  label: string;
  title: string;
  desc: string;
}

export const configApi = {
  // 静心指引文案
  meditation: () => client.get<{ text: string }>('/config/meditation').then((r) => r.data),
  // 阶段文案
  stageText: () =>
    client.get<{ stages: Record<string, StageTextItem> }>('/config/stage-text').then((r) => r.data),
};
