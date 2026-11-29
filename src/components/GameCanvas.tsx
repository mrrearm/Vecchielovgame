import React, { useEffect, useRef } from 'react';
import { EggCatchEngine } from '../game/engine';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../game/levels';
import { GameRenderer } from '../game/renderer';

interface GameCanvasProps {
  engine: EggCatchEngine;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({ engine }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<GameRenderer | null>(null);
  const pointerActiveRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!rendererRef.current) {
      rendererRef.current = new GameRenderer();
    }
    const renderer = rendererRef.current;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(LOGICAL_WIDTH * dpr);
      canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dt = (ts - lastTs) / 1000;
      lastTs = ts;

      engine.update(dt);
      renderer.render(ctx, engine.getRenderState());
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [engine]);

  // Keyboard controls (Arrows / A-D / Pause / Enter)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        engine.setKey('left', true);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        engine.setKey('right', true);
      } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        const st = engine.getState();
        if (st === 'PLAYING' || st === 'PAUSED') {
          e.preventDefault();
          engine.togglePause();
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        const st = engine.getState();
        if (st === 'LEVEL_COMPLETE') {
          e.preventDefault();
          engine.startNextLevel();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        engine.setKey('left', false);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        engine.setKey('right', false);
      }
    };

    const onBlur = () => {
      engine.setKey('left', false);
      engine.setKey('right', false);
      engine.setPointerTargetX(null);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [engine]);

  const mapClientXToLogical = (clientX: number): number | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return null;
    return ((clientX - rect.left) / rect.width) * LOGICAL_WIDTH;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (engine.getState() !== 'PLAYING') return;
    pointerActiveRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const lx = mapClientXToLogical(e.clientX);
    if (lx !== null) {
      engine.setPointerTargetX(lx);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (engine.getState() !== 'PLAYING') return;
    // Mouse tracks smoothly on hover; touch tracks while dragging
    if (e.pointerType === 'mouse' || pointerActiveRef.current) {
      const lx = mapClientXToLogical(e.clientX);
      if (lx !== null) {
        engine.setPointerTargetX(lx);
      }
    }
  };

  const handlePointerUp = () => {
    pointerActiveRef.current = false;
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse') {
      pointerActiveRef.current = false;
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      aria-label="Campo di gioco La Vecchia e L'Ov Game by Ray D"
      className="block w-full h-full rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.65)] ring-1 ring-amber-200/15 cursor-crosshair touch-none"
    />
  );
};
