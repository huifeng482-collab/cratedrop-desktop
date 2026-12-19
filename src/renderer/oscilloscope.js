/**
 * CrateDrop CD-02 精密实验室示波器引擎 (Braun / Teenage Engineering 哑光工业风格)
 * - 优先通过 Electron WASAPI Loopback 捕获真实实时音频流接入 Web Audio AnalyserNode
 * - 支持三种示波视图: 'wave' (时域双迹波形 + 过零触发) | 'fft' (频率包络刻度) | 'xy' (李萨如相位图)
 * - 同时驱动沉浸态歌词下方的纤细实时示波基线
 */
export class OscilloscopeEngine {
  constructor() {
    this.audioCtx = null;
    this.analyser = null;
    this.timeData = null;
    this.freqData = null;
    this.sourceMode = 'SIM'; // 'LIVE' | 'SIM'
    this.captureAttempted = false;

    this.mainCanvas = null;
    this.baselineCanvas = null;
    this.readoutEl = null;

    this.mode = 'wave'; // 'wave' | 'fft' | 'xy'
    this.isPlaying = false;
    this.volume = 0.85;
    this.simPhase = 0;
    this.peaks = new Float32Array(44);
    this.rafId = null;
    this.lastFrameTime = performance.now();
    this.lastReadoutTime = 0;
    this.liveSignalEnergy = 0;
  }

  attach({ mainCanvas, baselineCanvas, readoutEl }) {
    this.mainCanvas = mainCanvas;
    this.baselineCanvas = baselineCanvas;
    this.readoutEl = readoutEl;
    if (!this.rafId) {
      this.loop(performance.now());
    }
  }

  setMode(mode) {
    if (['wave', 'fft', 'xy'].includes(mode)) {
      this.mode = mode;
    }
  }

  setPlaybackState({ isPlaying, volume }) {
    this.isPlaying = !!isPlaying;
    if (typeof volume === 'number') this.volume = volume;
    if (this.isPlaying && !this.captureAttempted) {
      this.tryEnableLiveLoopback();
    }
  }

  async tryEnableLiveLoopback() {
    if (this.captureAttempted) return;
    this.captureAttempted = true;
    try {
      if (!navigator.mediaDevices?.getDisplayMedia) return;
      const stream = await navigator.mediaDevices.getDisplayMedia({
        audio: true,
        video: true,
      });
      // 立即释放视频轨道，仅保留纯音频回环流
      stream.getVideoTracks().forEach((t) => t.stop());
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) return;

      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(new MediaStream(audioTracks));
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);

      this.audioCtx = ctx;
      this.analyser = analyser;
      this.timeData = new Float32Array(analyser.fftSize);
      this.freqData = new Uint8Array(analyser.frequencyBinCount);
      this.sourceMode = 'LIVE';
    } catch {
      this.sourceMode = 'SIM';
    }
  }

  sampleAudio(dt) {
    // 尝试读取真实 Loopback 音频数据
    let hasLiveSignal = false;
    let rms = 0;
    let peakHz = 0;
    let wave = null;
    let freq = null;

    if (this.analyser && this.timeData && this.freqData) {
      if (this.audioCtx?.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      this.analyser.getFloatTimeDomainData(this.timeData);
      this.analyser.getByteFrequencyData(this.freqData);

      let sumSq = 0;
      for (let i = 0; i < this.timeData.length; i += 1) {
        sumSq += this.timeData[i] * this.timeData[i];
      }
      rms = Math.sqrt(sumSq / this.timeData.length);
      if (rms > 0.0025) {
        hasLiveSignal = true;
        this.liveSignalEnergy = Math.min(1, this.liveSignalEnergy + dt * 4);
      } else {
        this.liveSignalEnergy = Math.max(0, this.liveSignalEnergy - dt * 1.5);
      }

      if (hasLiveSignal) {
        let maxVal = 0;
        let maxIdx = 1;
        for (let i = 2; i < Math.min(512, this.freqData.length); i += 1) {
          if (this.freqData[i] > maxVal) {
            maxVal = this.freqData[i];
            maxIdx = i;
          }
        }
        const nyquist = (this.audioCtx?.sampleRate || 48000) / 2;
        peakHz = Math.round((maxIdx / this.freqData.length) * nyquist);
        wave = this.timeData;
        freq = this.freqData;
      }
    }

    // 如果尚未捕获到真实音频或处于极静默，播放时使用精致物理律动模型平滑兜底
    if (!hasLiveSignal) {
      this.simPhase += dt * (this.isPlaying ? 3.2 : 0.45);
      const amp = this.isPlaying ? 0.32 * Math.max(0.25, this.volume) : 0.008;
      const len = 512;
      if (!this._simWave) this._simWave = new Float32Array(len);
      if (!this._simFreq) this._simFreq = new Uint8Array(128);

      const env = this.isPlaying
        ? 0.55 + 0.35 * Math.sin(this.simPhase * 1.35) + 0.2 * Math.sin(this.simPhase * 3.1)
        : 0.04;
      const f1 = 2.2 + 0.7 * Math.sin(this.simPhase * 0.41);
      const f2 = 5.4 + 1.2 * Math.cos(this.simPhase * 0.63);
      const f3 = 9.1 + 1.8 * Math.sin(this.simPhase * 0.92);

      let sumSq = 0;
      for (let i = 0; i < len; i += 1) {
        const u = (i / len) * Math.PI * 2;
        const val =
          amp *
          env *
          (0.62 * Math.sin(u * f1 + this.simPhase * 2.1) +
            0.28 * Math.sin(u * f2 - this.simPhase * 3.4) +
            0.14 * Math.sin(u * f3 + this.simPhase * 5.2));
        this._simWave[i] = val;
        sumSq += val * val;
      }
      rms = Math.sqrt(sumSq / len);

      for (let i = 0; i < this._simFreq.length; i += 1) {
        const norm = i / this._simFreq.length;
        const bell = Math.exp(-Math.pow((norm - 0.16) * 4.5, 2)) + 0.55 * Math.exp(-Math.pow((norm - 0.42) * 5.2, 2));
        const ripple = 0.7 + 0.3 * Math.sin(this.simPhase * 2.7 + i * 0.45);
        this._simFreq[i] = this.isPlaying ? Math.min(240, Math.round(bell * ripple * env * 220)) : 4;
      }
      peakHz = this.isPlaying ? Math.round(220 + 280 * (0.5 + 0.5 * Math.sin(this.simPhase * 0.8))) : 0;
      wave = this._simWave;
      freq = this._simFreq;
    }

    const db = rms > 0.0001 ? Math.max(-60, Math.min(0, 20 * Math.log10(rms))) : -60;
    return {
      isLive: hasLiveSignal,
      rms,
      db,
      peakHz,
      wave,
      freq,
    };
  }

  loop = (now) => {
    const dt = Math.min(0.05, Math.max(0.004, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    const sample = this.sampleAudio(dt);
    this.drawMainOscilloscope(sample);
    this.drawBaseline(sample);

    if (this.readoutEl && now - this.lastReadoutTime > 120) {
      this.lastReadoutTime = now;
      const modeTag = this.mode.toUpperCase();
      const srcTag = sample.isLive ? 'LIVE' : this.isPlaying ? 'SIM' : 'IDLE';
      const dbStr = sample.db <= -58 ? '-∞ dB' : `${sample.db.toFixed(1)} dB`;
      const hzStr = sample.peakHz > 0 ? `${sample.peakHz} Hz` : '-- Hz';
      this.readoutEl.textContent = `${modeTag} · ${srcTag} · RMS ${dbStr} · PEAK ${hzStr}`;
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  syncCanvasSize(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { dpr, width: rect.width, height: rect.height };
  }

  drawMainOscilloscope(sample) {
    const canvas = this.mainCanvas;
    if (!canvas || canvas.offsetParent === null) return;
    const { dpr, width, height } = this.syncCanvasSize(canvas);
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. 哑光工程坐标纸底色
    ctx.fillStyle = '#ECE8DF';
    ctx.fillRect(0, 0, width, height);

    // 2. 精密 8x8 主网格 + 十字主轴细分刻度
    const cols = 8;
    const rows = 8;
    ctx.strokeStyle = 'rgba(182, 177, 166, 0.45)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    for (let i = 1; i < cols; i += 1) {
      const x = (width / cols) * i;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let j = 1; j < rows; j += 1) {
      const y = (height / rows) * j;
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // 十字基准中轴
    const cx = width / 2;
    const cy = height / 2;
    ctx.strokeStyle = 'rgba(122, 119, 112, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(width, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, height);
    ctx.stroke();

    // 中心细微刻度齿
    ctx.beginPath();
    for (let i = 1; i < 40; i += 1) {
      const x = (width / 40) * i;
      ctx.moveTo(x, cy - 2.5);
      ctx.lineTo(x, cy + 2.5);
      const y = (height / 40) * i;
      ctx.moveTo(cx - 2.5, y);
      ctx.lineTo(cx + 2.5, y);
    }
    ctx.stroke();

    // 角落等宽标尺文字
    ctx.fillStyle = '#7A7770';
    ctx.font = '10px Consolas, "SF Mono", monospace';
    ctx.fillText('0 dB', 8, 16);
    ctx.fillText('-12 dB', 8, cy - 6);
    ctx.fillText(sample.isLive ? '● LIVE' : '○ SYNC', width - 52, 16);

    if (this.mode === 'wave') {
      this.renderWaveTrace(ctx, width, height, sample);
    } else if (this.mode === 'fft') {
      this.renderFftBars(ctx, width, height, sample);
    } else {
      this.renderLissajous(ctx, width, height, sample);
    }

    ctx.restore();
  }

  renderWaveTrace(ctx, width, height, sample) {
    const wave = sample.wave;
    const freq = sample.freq;
    const cy = height / 2;

    // 寻找上升沿过零点，让示波器曲线稳定锁相
    let startIdx = 0;
    const searchLimit = Math.floor(wave.length * 0.45);
    for (let i = 1; i < searchLimit; i += 1) {
      if (wave[i - 1] <= 0 && wave[i] > 0) {
        startIdx = i;
        break;
      }
    }
    const span = Math.min(wave.length - startIdx, 480);

    // 辅迹：信号红精细频率能量包络线
    ctx.strokeStyle = 'rgba(217, 56, 30, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    const bins = Math.min(72, freq.length);
    for (let i = 0; i < bins; i += 1) {
      const x = (i / (bins - 1)) * width;
      const mag = (freq[i] / 255) * (height * 0.26);
      const y = height - 18 - mag;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // 主迹：深炭黑精密时域示波波形
    ctx.strokeStyle = '#1E1E1D';
    ctx.lineWidth = 1.85;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const gain = height * 0.72;
    for (let i = 0; i < span; i += 1) {
      const x = (i / (span - 1)) * width;
      const v = Math.max(-0.48, Math.min(0.48, wave[startIdx + i] * 1.45));
      const y = cy - v * gain;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  renderFftBars(ctx, width, height, sample) {
    const freq = sample.freq;
    const bars = this.peaks.length;
    const padX = 14;
    const usableW = width - padX * 2;
    const step = usableW / bars;
    const barW = Math.max(2, step * 0.56);
    const bottomY = height - 20;
    const maxH = height - 48;

    for (let i = 0; i < bars; i += 1) {
      // 对数映射频率分布，低中高频更均衡
      const binIdx = Math.min(freq.length - 1, Math.floor(Math.pow(i / bars, 1.55) * (freq.length * 0.65)));
      const norm = (freq[binIdx] || 0) / 255;
      const h = norm * maxH;

      if (h > this.peaks[i]) {
        this.peaks[i] = h;
      } else {
        this.peaks[i] = Math.max(0, this.peaks[i] - 0.9);
      }

      const x = padX + i * step + (step - barW) / 2;
      ctx.fillStyle = '#1E1E1D';
      ctx.fillRect(x, bottomY - h, barW, Math.max(1.5, h));

      // 信号红峰值保持点
      ctx.fillStyle = '#D9381E';
      ctx.fillRect(x, bottomY - this.peaks[i] - 3, barW, 2);
    }
  }

  renderLissajous(ctx, width, height, sample) {
    const wave = sample.wave;
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) * 0.36;
    const shift = 24;
    const count = Math.min(360, wave.length - shift);

    ctx.strokeStyle = '#1E1E1D';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < count; i += 1) {
      const vx = Math.max(-1, Math.min(1, wave[i] * 2.4));
      const vy = Math.max(-1, Math.min(1, wave[i + shift] * 2.4));
      const x = cx + vx * radius;
      const y = cy - vy * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // 信号红相位焦点
    const lx = cx + Math.max(-1, Math.min(1, wave[count - 1] * 2.4)) * radius;
    const ly = cy - Math.max(-1, Math.min(1, wave[count - 1 + shift] * 2.4)) * radius;
    ctx.fillStyle = '#D9381E';
    ctx.beginPath();
    ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBaseline(sample) {
    const canvas = this.baselineCanvas;
    if (!canvas || canvas.offsetParent === null) return;
    const { dpr, width, height } = this.syncCanvasSize(canvas);
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const cy = height / 2;
    // 极细基线
    ctx.strokeStyle = 'rgba(214, 210, 200, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(width, cy);
    ctx.stroke();

    // 纤细实时示波波形
    const wave = sample.wave;
    const span = Math.min(220, wave.length);
    ctx.strokeStyle = this.isPlaying ? 'rgba(30, 30, 29, 0.72)' : 'rgba(122, 119, 112, 0.35)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let i = 0; i < span; i += 1) {
      const x = (i / (span - 1)) * width;
      // 两端渐隐包络，视觉优雅收敛
      const taper = Math.sin((i / (span - 1)) * Math.PI);
      const v = Math.max(-1, Math.min(1, wave[i] * 2.2)) * taper;
      const y = cy - v * (height * 0.44);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // 左侧信号红极小指针点
    ctx.fillStyle = '#D9381E';
    ctx.beginPath();
    ctx.arc(3, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
