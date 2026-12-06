"use client";

import { useRef, useState } from "react";
import { RotateCcw } from "lucide-react";

/** Canvas signature pad. Calls onChange with a PNG data URL after each stroke, or null when cleared. */
export default function SignaturePad({ onChange }: { onChange: (dataUrl: string | null) => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    // Scale from CSS pixels to the canvas's internal resolution.
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function start(e: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const { x, y } = point(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = point(e);
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#ff066d";
    ctx.lineTo(x, y);
    ctx.stroke();
    if (!hasDrawn) setHasDrawn(true);
  }

  function end() {
    if (!drawing.current) return;
    drawing.current = false;
    if (hasDrawn && canvasRef.current) onChange(canvasRef.current.toDataURL("image/png"));
  }

  function clear() {
    const canvas = canvasRef.current;
    canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
    onChange(null);
  }

  return (
    <div className="space-y-1">
      <div className="p-1 rounded-xl bg-[#1d0225] border border-brand-purple/20">
        <canvas
          ref={canvasRef}
          width={600}
          height={140}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          className="w-full h-32 bg-[#130219] rounded-lg cursor-crosshair touch-none"
        />
      </div>
      <div className="flex justify-between text-[10px] text-brand-lilac/50">
        <span>Sign with your mouse, finger or stylus.</span>
        <button type="button" onClick={clear} className="inline-flex items-center gap-1 hover:text-white cursor-pointer">
          <RotateCcw className="h-3 w-3" /> Clear
        </button>
      </div>
    </div>
  );
}
