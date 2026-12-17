"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { createAsteroids, type AsteroidsEngine } from "../_games/asteroides/engine";
import { H, W } from "../_games/asteroides/utils";

export interface AsteroidsHandle {
  getScore(): number;
}

interface Props {
  paused: boolean;
  /** Al cambiar, se destruye el motor y se crea una partida nueva. */
  runId: number;
  onGameOver: (score: number) => void;
  ref?: Ref<AsteroidsHandle>;
}

export function AsteroidsCanvas({ paused, runId, onGameOver, ref }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<AsteroidsEngine | null>(null);
  // Últimos valores de las props, para leerlos dentro del efecto del motor sin
  // convertirlos en dependencias (que reiniciarían la partida).
  const pausedRef = useRef(paused);
  const onGameOverRef = useRef(onGameOver);

  useEffect(() => {
    pausedRef.current = paused;
    onGameOverRef.current = onGameOver;
  });

  useImperativeHandle(ref, () => ({ getScore: () => engineRef.current?.getScore() ?? 0 }), []);

  // Ciclo de vida del motor. El cleanup cubre el doble montaje de StrictMode y
  // el ocultar/mostrar de <Activity> con cacheComponents: nunca queda más de un
  // loop ni listeners duplicados.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = createAsteroids(canvas, {
      onGameOver: (score) => onGameOverRef.current(score),
    });
    engineRef.current = engine;
    engine.start();
    if (pausedRef.current) engine.pause();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [runId]);

  // Pausa y reanudación sin recrear la partida.
  useEffect(() => {
    if (paused) engineRef.current?.pause();
    else engineRef.current?.resume();
  }, [paused]);

  return (
    <canvas
      ref={canvasRef}
      className="asteroids-canvas"
      width={W}
      height={H}
      aria-label="Juego ASTEROIDES"
    />
  );
}
