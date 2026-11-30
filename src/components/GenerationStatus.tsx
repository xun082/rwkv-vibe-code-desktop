import { Check, CircleAlert, LoaderCircle, Square } from 'lucide-react';
import type { InferenceMetrics, PageJob } from '../types';
import { formatTokens, formatTps, seconds, summarizePerformance } from '../lib/performance';
export default function GenerationStatus({ results, loading, isGenerating, now, stop, batchStats }: { results: PageJob[]; loading: boolean; isGenerating: boolean; now: number; stop: () => void; batchStats: InferenceMetrics | null }) {
  if (!results.length) return null;
  const complete = results.filter(job => !['queued', 'running'].includes(job.status)).length;
  const metrics = summarizePerformance(results, now);
  const hasError = results.some(job => job.status === 'error');
  const tps = formatTps(batchStats?.tps);
  const tokens = formatTokens(batchStats ? batchStats.promptTokens + batchStats.outputTokens : undefined);
  const streamRate = batchStats?.rateKind === 'stream';
  const rateLabel = isGenerating ? '当前 TPS' : streamRate ? '最后 TPS' : '解码 TPS';
  const rateTitle = streamRate
    ? '按 Albatross 的流式输出 token 计数变化估算'
    : tps !== '—'
      ? 'Albatross 上报的本批平均解码速度'
      : '等待 Albatross 的吞吐量统计';

  return <div className="generation-status">
    <div className="generation-badge">
      <span className="completion-count" title={loading ? '准备推理…' : `已结束 ${complete} 个方案，共 ${results.length} 个`}>
        {isGenerating ? <LoaderCircle size={14} className="spin" aria-hidden="true"/> : hasError ? <CircleAlert size={14} aria-hidden="true"/> : <Check size={14} aria-hidden="true"/>}
        {complete}/{results.length}
      </span>
      <dl className="generation-metrics" aria-label="生成统计">
        <div title={rateTitle}>
          <dt>{rateLabel}</dt>
          <dd>{streamRate && tps !== '—' && '约 '}{tps}</dd>
        </div>
        <div title="从点击生成开始计时">
          <dt>耗时</dt>
          <dd>{seconds(metrics.elapsedMs, ' 秒')}</dd>
        </div>
        <div title="本批输入和输出 token 的合计">
          <dt>总 Token</dt>
          <dd>{streamRate && tokens !== '—' && '约 '}{tokens}</dd>
        </div>
      </dl>
    </div>
    {isGenerating && <button className="stop-button" onClick={stop} title="终止生成" aria-label="终止生成"><Square size={13} fill="currentColor"/></button>}
  </div>;
}
