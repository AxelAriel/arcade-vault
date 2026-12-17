"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Game } from "../_data/games";
import { AsteroidsCanvas, type AsteroidsHandle } from "./asteroids-canvas";
import { useSession } from "./session";

const SCORES_KEY = "av_scores";
const LIVES = 3;
const POINTS_PER_LEVEL = 2500;

// Juegos con motor real. El resto usa el simulador (puntuación aleatoria)
// hasta que tengan su propia spec.
const REAL_GAMES = new Set(["asteroides"]);

// Teclas que el juego usa y que no deben mover ni activar nada en la página.
const GAME_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"]);

function saveScore(entry: { game: string; score: number; name: string }) {
  try {
    const all = JSON.parse(localStorage.getItem(SCORES_KEY) || "[]");
    all.push({ ...entry, at: Date.now() });
    localStorage.setItem(SCORES_KEY, JSON.stringify(all));
  } catch {}
}

export function GamePlayer({ game }: { game: Game }) {
  const { user } = useSession();
  const [score, setScore] = useState(0);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [saved, setSaved] = useState(false);
  const [typedName, setTypedName] = useState<string | null>(null);
  const [runId, setRunId] = useState(0);
  const asteroidsRef = useRef<AsteroidsHandle>(null);

  const real = REAL_GAMES.has(game.id);
  const name = typedName ?? user?.name ?? "INVITADO";
  const level = 1 + Math.floor(score / POINTS_PER_LEVEL);

  // Simulador: solo para los juegos sin motor real.
  useEffect(() => {
    if (real || over || paused) return;
    const t = setInterval(() => setScore((s) => s + Math.floor(10 + Math.random() * 90)), 220);
    return () => clearInterval(t);
  }, [real, over, paused]);

  // Motor real: evita el scroll de la página y la activación de botones con las
  // teclas del juego. No actúa en pausa, con el modal abierto ni sobre inputs.
  useEffect(() => {
    if (!real || over || paused) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!GAME_KEYS.has(e.code)) return;
      const t = e.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [real, over, paused]);

  // Con cacheComponents la ruta se oculta (<Activity>) en vez de desmontarse y el
  // canvas se recrea de cero al volver. Al ocultarse se limpia el estado de la
  // partida para que la barra y el modal no queden desfasados del canvas.
  useEffect(() => {
    if (!real) return;
    return () => {
      setPaused(false);
      setOver(false);
      setSaved(false);
      setScore(0);
    };
  }, [real]);

  const restart = () => {
    setScore(0);
    setPaused(false);
    setOver(false);
    setSaved(false);
    if (real) setRunId((r) => r + 1); // el canvas crea una partida nueva
  };

  const finish = () => {
    if (real) setScore(asteroidsRef.current?.getScore() ?? 0);
    setOver(true);
  };

  const handleGameOver = (finalScore: number) => {
    setScore(finalScore);
    setOver(true);
  };

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v" style={{ color: "var(--ink)" }}>{name}</div>
          </div>
          {/* Con motor real, puntuación, vidas y nivel ya se ven en el HUD del canvas */}
          {!real && (
            <>
              <div className="hud-stat">
                <div className="l">Puntuación</div>
                <div className="v">{score.toLocaleString("es-ES")}</div>
              </div>
              <div className="hud-stat lives">
                <div className="l">Vidas</div>
                <div className="v">{"♥ ".repeat(LIVES).trim()}</div>
              </div>
              <div className="hud-stat level">
                <div className="l">Nivel</div>
                <div className="v">{String(level).padStart(2, "0")}</div>
              </div>
            </>
          )}
        </div>
        <div className="hud-actions">
          <button
            className="btn yellow"
            onClick={(e) => {
              // Quita el foco para que Espacio (disparo) no vuelva a pulsar el botón
              if (real) e.currentTarget.blur();
              setPaused((p) => !p);
            }}
          >
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <button
            className="btn magenta"
            onClick={(e) => {
              if (real) e.currentTarget.blur();
              finish();
            }}
          >
            FIN
          </button>
          <Link href={`/juegos/${game.id}`} className="btn ghost">SALIR</Link>
        </div>
      </div>

      <div className="crt">
        <div className="crt-screen">
          {real ? (
            <AsteroidsCanvas
              ref={asteroidsRef}
              paused={paused || over}
              runId={runId}
              onGameOver={handleGameOver}
            />
          ) : (
            <div className="game-arena">
              <div className="grid-floor"></div>
              <div className="enemy e1"></div>
              <div className="enemy e2"></div>
              <div className="enemy e3"></div>
              <div className="player-ship"></div>
            </div>
          )}
          {paused && (
            <div className="crt-content" style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}>
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>EN PAUSA</div>
                <div className="mono" style={{ fontSize: 11, color: "var(--ink-dim)", marginTop: 10, letterSpacing: "0.16em" }}>
                  PULSA REANUDAR PARA CONTINUAR
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>{game.title} · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>

      {over && (
        <div className="modal-bd">
          <div className="modal">
            <h2>FIN DEL JUEGO</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{score.toLocaleString("es-ES")}</div>
            {!saved ? (
              <div className="input-row">
                <input
                  value={name}
                  onChange={(e) => setTypedName(e.target.value.toUpperCase().slice(0, 10))}
                  placeholder="TUS INICIALES"
                />
                <button
                  className="btn yellow"
                  onClick={() => {
                    saveScore({ game: game.id, score, name });
                    setSaved(true);
                  }}
                >
                  GUARDAR PUNTUACIÓN
                </button>
              </div>
            ) : (
              <div className="toast-saved">▸ PUNTUACIÓN GUARDADA_</div>
            )}
            <div className="actions">
              <button className="btn" onClick={restart}>JUGAR DE NUEVO</button>
              <Link href="/biblioteca" className="btn magenta">VOLVER AL VAULT</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
