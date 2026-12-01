import { Download, LoaderCircle, Pause, RotateCcw } from 'lucide-react';
import type { EngineStatus, ModelOption, ModelProgress, ModelSetupStage } from '../types';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

const formatBytes = (bytes: number) => bytes >= 1e9 ? `${(bytes / 1e9).toFixed(2)} GB` : `${(bytes / 1e6).toFixed(1)} MB`;
const formatContext = (tokens: number) => `${tokens.toLocaleString()} tokens`;

interface Props {
  engine: EngineStatus | null;
  selectedModelId: string;
  stage: ModelSetupStage;
  progress: ModelProgress | null;
  error: string;
  pausing: boolean;
  disabled: boolean;
  onModelChange: (modelId: string) => void;
  onSetup: (install: boolean) => void;
  onPause: () => void;
}

export default function ModelPreparation({ engine, selectedModelId, stage, progress, error, pausing, disabled, onModelChange, onSetup, onPause }: Props) {
  const options = engine?.models ?? [];
  const selected = options.find(option => option.id === selectedModelId);
  const selectedIsRunning = engine?.ready === true && engine.modelId === selectedModelId;
  const assetsReady = selected?.installed === true && engine?.runtimeInstalled === true;
  const installing = stage === 'installing';
  const active = stage !== 'idle';
  const downloading = installing && progress?.phase === 'downloading';
  const paused = progress?.phase === 'paused';
  const failure = error || (progress?.phase === 'error' ? progress.message : '');
  const asset = progress?.source === 'Albatross 运行时' ? 'Albatross 运行时' : (selected?.name ?? '模型');
  const message = stage === 'checking' ? '正在检查模型状态'
    : stage === 'starting' ? '正在启动所选模型'
    : downloading ? `正在下载${asset}`
    : installing && progress?.phase === 'verifying' ? `正在校验${asset}`
    : installing && progress?.phase === 'importing' ? (asset === '模型' ? '正在导入模型' : `正在准备${asset}`)
    : installing ? '正在准备所选模型'
    : paused ? '下载已暂停'
    : failure ? '模型未就绪'
    : selectedIsRunning ? `当前运行：${selected?.name ?? '所选模型'}`
    : engine?.ready ? `当前运行：${engine.model || 'Albatross'}，可切换到所选模型`
    : assetsReady ? '所选模型和 Albatross 已安装'
    : selected?.installed ? '模型已下载，还需安装 Albatross 运行时'
    : '所选模型尚未下载';
  const percent = progress?.totalBytes ? Math.min(100, progress.downloadedBytes * 100 / progress.totalBytes) : null;
  const unsupported = engine !== null && !engine.canPrepare && !selectedIsRunning;
  const actionLabel = selectedIsRunning ? '当前模型运行中'
    : unsupported ? '本机暂不支持'
    : engine && !engine.localSupported ? '连接 Albatross'
    : assetsReady ? (engine?.ready ? '切换并启动' : '启动模型')
    : paused ? '继续下载并启动'
    : failure ? '重试下载并启动'
    : '下载并启动';
  const onAction = () => onSetup(!assetsReady && engine?.localSupported === true);
  const noModelOptions = options.length === 0;

  return <section className="model-preparation" aria-label="本地模型准备" aria-busy={active}>
    <div className="model-preparation-selection">
      <label htmlFor="inference-model">推理模型</label>
      <Select value={selected ? selected.id : undefined} onValueChange={onModelChange} disabled={disabled || active || noModelOptions}>
        <SelectTrigger id="inference-model" aria-label="选择推理模型" className="model-preparation-select">
          <SelectValue placeholder="正在读取模型列表…"/>
        </SelectTrigger>
        <SelectContent>
          {options.map((option: ModelOption) => <SelectItem key={option.id} value={option.id}>
            {option.name} · {formatContext(option.contextLength)}{option.installed ? ' · 已下载' : ' · 需下载'}
          </SelectItem>)}
        </SelectContent>
      </Select>
      {selected && <p className="model-preparation-model-meta">
        {selected.parameters} 参数 · {formatContext(selected.contextLength)} · {formatBytes(selected.bytes)}
        {selected.installed ? ' · 已下载' : ' · 需下载'}
      </p>}
    </div>

    <div className="model-preparation-heading">
      <p role="status">
        {active ? <LoaderCircle size={16} className="spin" aria-hidden="true"/> : <Download size={16} aria-hidden="true"/>}
        <strong>{message}</strong>
      </p>
      {downloading && <Button type="button" variant="outline" onClick={onPause} disabled={pausing}>
        <Pause size={14} aria-hidden="true"/>{pausing ? '暂停中…' : '暂停'}
      </Button>}
      {!active && <Button type="button" onClick={onAction} disabled={disabled || unsupported || selectedIsRunning || noModelOptions}>
        {paused || failure ? <RotateCcw size={14} aria-hidden="true"/> : <Download size={14} aria-hidden="true"/>}
        {actionLabel}
      </Button>}
    </div>

    {(downloading || paused) && progress && <div className="model-preparation-progress">
      <progress aria-label={`${asset}下载进度`} max={progress.totalBytes || 1}
        value={progress.totalBytes ? Math.min(progress.downloadedBytes, progress.totalBytes) : undefined}/>
      <div>
        <span>{formatBytes(progress.downloadedBytes)}{percent !== null && ` / ${formatBytes(progress.totalBytes)} · ${percent.toFixed(1)}%`}</span>
        {progress.speedBps > 0 && <span>{formatBytes(progress.speedBps)}/s</span>}
      </div>
    </div>}
    {failure && <p className="model-preparation-error" role="alert">{failure}</p>}
    {unsupported && <p className="model-support" role="status">
      {engine?.error || '本地生成支持配有 NVIDIA 显卡的 Windows 和 Linux 设备。'}
    </p>}
    {!active && !paused && !failure && !assetsReady && !unsupported && <p className="model-preparation-hint">
      {engine?.localSupported
        ? `首次会下载 Albatross 运行时（如尚未安装）和约 ${selected ? formatBytes(selected.bytes) : '3.06 GB'} 的所选模型；安装后可离线生成。`
        : engine?.canPrepare
          ? '当前通过 Albatross 服务推理；实际使用的模型由该服务配置决定。'
          : '选择模型后，可在支持本地推理的 Windows 或 Linux 设备上下载并运行。'}
    </p>}
  </section>;
}
