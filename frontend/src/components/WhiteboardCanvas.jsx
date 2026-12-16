import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Pen,
  Eraser,
  Square,
  Circle,
  Minus,
  Undo2,
  Trash2,
  Download,
  Share2,
  Grid,
  Highlighter,
} from 'lucide-react';

const PALETTE = [
  '#0f172a',
  '#0284c7',
  '#e11d48',
  '#059669',
  '#d97706',
  '#7e22ce',
  '#06b6d4',
  '#ffffff',
];

export default function WhiteboardCanvas({ onShareBoard, canEdit = true }) {
  const canvasRef = useRef(null);
  const historyRef = useRef([]);
  const [tool, setTool] = useState('pen'); // pen | highlighter | eraser | line | rect | circle
  const [color, setColor] = useState('#0284c7');
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [boardBg, setBoardBg] = useState('white-grid'); // white-grid | white | dark
  const [isDrawing, setIsDrawing] = useState(false);
  const startPointRef = useRef({ x: 0, y: 0 });
  const preShapeSnapshotRef = useRef(null);

  const paintBackground = useCallback((ctx, width, height, mode) => {
    ctx.save();
    ctx.fillStyle = mode === 'dark' ? '#0f172a' : '#ffffff';
    ctx.fillRect(0, 0, width, height);

    if (mode === 'white-grid') {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      for (let x = 0; x <= width; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 1120;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    paintBackground(ctx, canvas.width, canvas.height, boardBg);
    historyRef.current = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
  }, [boardBg, paintBackground]);

  const getCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const pushHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    historyRef.current = [...historyRef.current.slice(-19), ctx.getImageData(0, 0, canvas.width, canvas.height)];
  };

  const handlePointerDown = (e) => {
    if (!canEdit) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pt = getCoords(e);
    setIsDrawing(true);
    startPointRef.current = pt;

    if (tool === 'line' || tool === 'rect' || tool === 'circle') {
      preShapeSnapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
      return;
    }

    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const handlePointerMove = (e) => {
    if (!isDrawing || !canEdit) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pt = getCoords(e);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (tool === 'eraser') {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = boardBg === 'dark' ? '#0f172a' : '#ffffff';
      ctx.lineWidth = Math.max(12, strokeWidth * 2.5);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      return;
    }

    if (tool === 'pen' || tool === 'highlighter') {
      ctx.globalAlpha = tool === 'highlighter' ? 0.35 : 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = tool === 'highlighter' ? Math.max(12, strokeWidth * 2.2) : strokeWidth;
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }

    if (preShapeSnapshotRef.current) {
      ctx.putImageData(preShapeSnapshotRef.current, 0, 0);
      const sx = startPointRef.current.x;
      const sy = startPointRef.current.y;
      ctx.strokeStyle = color;
      ctx.lineWidth = strokeWidth;
      ctx.beginPath();
      if (tool === 'line') {
        ctx.moveTo(sx, sy);
        ctx.lineTo(pt.x, pt.y);
      } else if (tool === 'rect') {
        ctx.strokeRect(sx, sy, pt.x - sx, pt.y - sy);
      } else if (tool === 'circle') {
        const radius = Math.hypot(pt.x - sx, pt.y - sy);
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      }
      ctx.stroke();
    }
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    preShapeSnapshotRef.current = null;
    pushHistory();
  };

  const handleUndo = () => {
    if (historyRef.current.length <= 1) return;
    const nextHistory = historyRef.current.slice(0, -1);
    historyRef.current = nextHistory;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.putImageData(nextHistory[nextHistory.length - 1], 0, 0);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    paintBackground(ctx, canvas.width, canvas.height, boardBg);
    pushHistory();
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `NGNTC-Whiteboard-${Date.now()}.png`;
    a.click();
  };

  const handleShareSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas || !onShareBoard) return;
    canvas.toBlob((blob) => {
      if (blob) onShareBoard(blob);
    }, 'image/png');
  };

  return (
    <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-lg flex flex-col">
      <div className="p-2.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'pen', label: 'Pen', icon: Pen },
            { id: 'highlighter', label: 'Highlight', icon: Highlighter },
            { id: 'eraser', label: 'Erase', icon: Eraser },
            { id: 'line', label: 'Line', icon: Minus },
            { id: 'rect', label: 'Box', icon: Square },
            { id: 'circle', label: 'Circle', icon: Circle },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTool(item.id)}
                className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 font-semibold cursor-pointer transition-colors ${
                  tool === item.id
                    ? 'bg-cyan-500 text-slate-950 font-bold'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
                title={item.label}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setColor(c);
                if (tool === 'eraser') setTool('pen');
              }}
              className={`w-5 h-5 rounded-full border-2 cursor-pointer transition-transform ${
                color === c && tool !== 'eraser' ? 'scale-125 border-cyan-500' : 'border-slate-400'
              }`}
              style={{ backgroundColor: c }}
              title={`Color ${c}`}
            />
          ))}
          <input
            type="color"
            value={color}
            onChange={(e) => {
              setColor(e.target.value);
              if (tool === 'eraser') setTool('pen');
            }}
            className="w-6 h-6 p-0 border-0 rounded cursor-pointer bg-transparent"
            title="Custom Color"
          />
          <input
            type="range"
            min="2"
            max="22"
            value={strokeWidth}
            onChange={(e) => setStrokeWidth(Number(e.target.value))}
            className="w-16 cursor-pointer"
            title={`Stroke width: ${strokeWidth}px`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setBoardBg(boardBg === 'white-grid' ? 'white' : boardBg === 'white' ? 'dark' : 'white-grid')}
            className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1 cursor-pointer"
            title="Switch Whiteboard Style"
          >
            <Grid className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden md:inline capitalize">{boardBg.replace('-', ' ')}</span>
          </button>
          <button
            type="button"
            onClick={handleUndo}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            title="Undo"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="p-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900/60 text-rose-400 border border-rose-800/60 cursor-pointer"
            title="Clear Board"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1 cursor-pointer"
            title="Download Whiteboard PNG"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Save PNG</span>
          </button>
          {onShareBoard && (
            <button
              type="button"
              onClick={handleShareSnapshot}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1 cursor-pointer"
              title="Upload & Share Whiteboard Snapshot to Classroom"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Board</span>
            </button>
          )}
        </div>
      </div>

      <div className="relative w-full aspect-video bg-white">
        <canvas
          ref={canvasRef}
          onMouseDown={handlePointerDown}
          onMouseMove={handlePointerMove}
          onMouseUp={handlePointerUp}
          onMouseLeave={handlePointerUp}
          onTouchStart={handlePointerDown}
          onTouchMove={handlePointerMove}
          onTouchEnd={handlePointerUp}
          className="w-full h-full touch-none cursor-crosshair block"
        />
      </div>
    </div>
  );
}
