/**
 * WaveformVisualizer.tsx
 * ----------------------
 * Draws animated bars that react to live audio. It reads frequency data from
 * the AnalyserNode (created in useRecorder) on every animation frame and draws
 * bars onto a <canvas>.
 *
 * We accept a React ref to the AnalyserNode rather than the node directly,
 * because the node is created asynchronously when recording starts.
 */

"use client";

import { useEffect, useRef } from "react";

interface WaveformVisualizerProps {
  analyser: React.MutableRefObject<AnalyserNode | null>;
  active: boolean;
}

export default function WaveformVisualizer({ analyser, active }: WaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Match canvas resolution to its displayed size for crisp bars.
    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = canvas.clientWidth * ratio;
      canvas.height = canvas.clientHeight * ratio;
      ctx.scale(ratio, ratio);
    };
    resize();

    const draw = () => {
      rafRef.current = requestAnimationFrame(draw);
      const node = analyser.current;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      ctx.clearRect(0, 0, width, height);

      if (!node || !active) {
        // Idle: draw a flat baseline.
        ctx.fillStyle = "#232a3a";
        ctx.fillRect(0, height / 2 - 1, width, 2);
        return;
      }

      const bufferLength = node.frequencyBinCount;
      const data = new Uint8Array(bufferLength);
      node.getByteFrequencyData(data);

      const barCount = 48;
      const step = Math.floor(bufferLength / barCount);
      const gap = 3;
      const barWidth = (width - gap * (barCount - 1)) / barCount;

      for (let i = 0; i < barCount; i++) {
        const value = data[i * step] || 0; // 0..255
        const barHeight = Math.max(2, (value / 255) * height);
        const x = i * (barWidth + gap);
        const y = (height - barHeight) / 2;

        // Indigo gradient per bar.
        const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
        gradient.addColorStop(0, "#818cf8");
        gradient.addColorStop(1, "#6366f1");
        ctx.fillStyle = gradient;

        // Rounded bars.
        const r = Math.min(barWidth / 2, 3);
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + barWidth, y, x + barWidth, y + barHeight, r);
        ctx.arcTo(x + barWidth, y + barHeight, x, y + barHeight, r);
        ctx.arcTo(x, y + barHeight, x, y, r);
        ctx.arcTo(x, y, x + barWidth, y, r);
        ctx.closePath();
        ctx.fill();
      }
    };

    draw();

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [analyser, active]);

  return (
    <canvas
      ref={canvasRef}
      className="h-24 w-full rounded-lg bg-base"
      aria-label="Audio waveform"
    />
  );
}
