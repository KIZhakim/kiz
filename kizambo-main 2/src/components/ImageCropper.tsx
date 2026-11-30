import { useRef, useState, useEffect, useCallback } from 'react';
import { Check, X, RotateCw, Camera, RefreshCw } from 'lucide-react';

interface Props {
  imageSrc: string;
  aspectRatio: number;
  maxWidth: number;
  onConfirm: (dataUrl: string) => void;
  onCancel: () => void;
  onRetake?: () => void;
  title?: string;
}

export default function ImageCropper({ imageSrc, aspectRatio, maxWidth, onConfirm, onCancel, onRetake, title = 'Rogner la photo' }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [rotation, setRotation] = useState(0);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const lastPos = useRef({ x: 0, y: 0 });
  const [imgLoaded, setImgLoaded] = useState(false);
  const [baseScale, setBaseScale] = useState(1);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgLoaded(true);
    };
    img.src = imageSrc;
  }, [imageSrc]);

  useEffect(() => {
    if (!imgLoaded || !canvasRef.current || !imgRef.current) return;
    drawCanvas();
  }, [imgLoaded, rotation, scale, offset, baseScale]);

  const computeBaseScale = useCallback(() => {
    if (!imgRef.current || !containerRef.current) return 1;
    const img = imgRef.current;
    const container = containerRef.current;
    const containerW = container.clientWidth;
    const containerH = container.clientHeight;

    const swap = rotation % 180 !== 0;
    const imgW = swap ? img.height : img.width;
    const imgH = swap ? img.width : img.height;

    return Math.min(containerW / imgW, containerH / imgH, 1);
  }, [rotation]);

  useEffect(() => {
    if (imgLoaded) {
      const bs = computeBaseScale();
      setBaseScale(bs);
      setScale(bs);
    }
  }, [imgLoaded, computeBaseScale]);

  function drawCanvas() {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !containerRef.current) return;

    const container = containerRef.current;
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, cw, ch);

    const totalScale = baseScale * scale;
    const swap = rotation % 180 !== 0;
    const drawnW = (swap ? img.height : img.width) * totalScale;
    const drawnH = (swap ? img.width : img.height) * totalScale;
    const cx = cw / 2 + offset.x;
    const cy = ch / 2 + offset.y;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(totalScale, totalScale);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    ctx.restore();

    const cropW = Math.min(cw * 0.8, ch * 0.8 * aspectRatio);
    const cropH = cropW / aspectRatio;
    const cropX = (cw - cropW) / 2;
    const cropY = (ch - cropH) / 2;

    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, cw, cropY);
    ctx.fillRect(0, cropY, cropX, cropH);
    ctx.fillRect(cropX + cropW, cropY, cw - cropX - cropW, cropH);
    ctx.fillRect(0, cropY + cropH, cw, ch - cropY - cropH);

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(cropX, cropY, cropW, cropH);

    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(cropX + cropW / 3, cropY);
    ctx.lineTo(cropX + cropW / 3, cropY + cropH);
    ctx.moveTo(cropX + (cropW * 2) / 3, cropY);
    ctx.lineTo(cropX + (cropW * 2) / 3, cropY + cropH);
    ctx.moveTo(cropX, cropY + cropH / 3);
    ctx.lineTo(cropX + cropW, cropY + cropH / 3);
    ctx.moveTo(cropX, cropY + (cropH * 2) / 3);
    ctx.lineTo(cropX + cropW, cropY + (cropH * 2) / 3);
    ctx.stroke();
  }

  function handlePointerDown(e: React.PointerEvent) {
    setDragging(true);
    lastPos.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragging) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    lastPos.current = { x: e.clientX, y: e.clientY };
    setOffset((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
  }

  function handlePointerUp() {
    setDragging(false);
  }

  function handleWheel(e: React.WheelEvent) {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.95 : 1.05;
    setScale((prev) => Math.max(0.3, Math.min(prev * delta, 8)));
  }

  function handleConfirm() {
    if (!canvasRef.current || !imgRef.current || !containerRef.current) return;
    const canvas = canvasRef.current;
    const img = imgRef.current;
    const container = containerRef.current;
    const cw = container.clientWidth;
    const ch = container.clientHeight;

    const cropW = Math.min(cw * 0.8, ch * 0.8 * aspectRatio);
    const cropH = cropW / aspectRatio;
    const cropX = (cw - cropW) / 2;
    const cropY = (ch - cropH) / 2;

    const totalScale = baseScale * scale;
    const swap = rotation % 180 !== 0;
    const drawnW = (swap ? img.height : img.width) * totalScale;
    const drawnH = (swap ? img.width : img.height) * totalScale;

    const outCanvas = document.createElement('canvas');
    let outW = Math.round(cropW);
    let outH = Math.round(cropH);
    const ratio2 = outW / outH;
    if (Math.max(outW, outH) > maxWidth) {
      if (outW >= outH) {
        outW = maxWidth;
        outH = Math.round(maxWidth / ratio2);
      } else {
        outH = maxWidth;
        outW = Math.round(maxWidth * ratio2);
      }
    }
    outCanvas.width = outW;
    outCanvas.height = outH;
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) return;

    const sx = cropX / cw;
    const sy = cropY / ch;
    const sw = cropW / cw;
    const sh = cropH / ch;

    outCtx.fillStyle = '#fff';
    outCtx.fillRect(0, 0, outW, outH);

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = cw;
    tempCanvas.height = ch;
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) return;
    tempCtx.fillStyle = '#fff';
    tempCtx.fillRect(0, 0, cw, ch);
    const cx = cw / 2 + offset.x;
    const cy = ch / 2 + offset.y;
    tempCtx.save();
    tempCtx.translate(cx, cy);
    tempCtx.rotate((rotation * Math.PI) / 180);
    tempCtx.scale(totalScale, totalScale);
    tempCtx.drawImage(img, -img.width / 2, -img.height / 2);
    tempCtx.restore();

    outCtx.drawImage(tempCanvas, sx * cw, sy * ch, sw * cw, sh * ch, 0, 0, outW, outH);

    let quality = 0.7;
    let dataUrl = outCanvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > 153600 && quality > 0.2) {
      quality -= 0.1;
      dataUrl = outCanvas.toDataURL('image/jpeg', quality);
    }
    onConfirm(dataUrl);
  }

  return (
    <div className="fixed inset-0 z-[60] bg-black flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 bg-gray-900 text-white">
        <h2 className="text-base font-bold">{title}</h2>
        <button onClick={onCancel} className="p-2 rounded-lg hover:bg-gray-800">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div
        ref={containerRef}
        className="flex-1 relative overflow-hidden touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" style={{ touchAction: 'none' }} />
      </div>

      <div className="bg-gray-900 px-4 py-3 space-y-3">
        <div className="flex items-center gap-3">
          <span className="text-white text-xs">Zoom</span>
          <input
            type="range"
            min={0.3}
            max={8}
            step={0.05}
            value={scale / baseScale}
            onChange={(e) => setScale(parseFloat(e.target.value) * baseScale)}
            className="flex-1 accent-red-600"
          />
          <button
            onClick={() => { setRotation((r) => (r + 90) % 360); setOffset({ x: 0, y: 0 }); }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-700 text-white text-sm font-medium hover:bg-gray-600 transition-colors"
          >
            <RotateCw className="w-4 h-4" />
            <span className="hidden sm:inline">Rotation</span>
          </button>
        </div>

        <div className="flex items-center justify-center gap-3">
          {onRetake && (
            <button
              onClick={onRetake}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gray-700 text-white font-semibold hover:bg-gray-600 transition-colors"
            >
              <RefreshCw className="w-5 h-5" />
              Reprendre
            </button>
          )}
          <button
            onClick={handleConfirm}
            className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-red-700 text-white font-bold hover:bg-red-800 transition-colors shadow-lg"
          >
            <Check className="w-5 h-5" />
            Valider
          </button>
          <button
            onClick={onCancel}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gray-600 text-white font-semibold hover:bg-gray-500 transition-colors"
          >
            <X className="w-5 h-5" />
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
}
