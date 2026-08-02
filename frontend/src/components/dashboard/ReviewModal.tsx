import React, { useState } from 'react';
import SystemDialog from '../SystemDialog';
import type { ViolationLog } from '@shared/types';
import { violationApi } from '../../api/violation';
import { extractError } from '../../api/client';

interface ReviewModalProps {
  violation: ViolationLog | null;
  onReviewed: () => void; // 复盘成功后回调（重新检测 pending-review）
  onError: (msg: string) => void;
}

export default function ReviewModal({ violation, onReviewed, onError }: ReviewModalProps) {
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (!violation) return;
    if (!content.trim()) {
      onError('复盘内容不能为空');
      return;
    }
    setSubmitting(true);
    try {
      await violationApi.review(violation.id, content.trim());
      setContent('');
      onReviewed();
    } catch (err) {
      onError(extractError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!violation) return null;

  return (
    <SystemDialog
      open={!!violation}
      title="强制复盘"
      variant="warn"
      dismissible={false} // 不可关闭，必须提交复盘
      onClose={() => {
        /* 不可关闭 */
      }}
      content={
        <div className="space-y-3">
          <div className="text-xs text-danger">
            检测到未复盘的禁色戒记录（{violation.record_date}），宿主必须撰写违戒复盘方可继续修行。
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-text-dim">
              违戒复盘（反思根因、改进措施，至少一字一句）
            </label>
            <textarea
              className="neon-input min-h-[120px] resize-y text-sm"
              placeholder="归源守一，如实反思……"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={submitting}
              maxLength={2000}
            />
            <div className="mt-1 text-right text-[10px] text-text-dim/60">{content.length}/2000</div>
          </div>
        </div>
      }
      actions={[
        {
          label: submitting ? '提交中……' : '提交复盘',
          type: 'primary',
          onAction: submit,
        },
      ]}
    />
  );
}
