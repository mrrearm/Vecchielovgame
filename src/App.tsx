import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import appIconUrl from './assets/images/app-icon.png';
import { GameCanvas } from './components/GameCanvas';
import { BombIcon, EggIcon, GoldenEggIcon } from './components/ItemIcons';
import { EggCatchEngine } from './game/engine';
import { DIFFICULTIES } from './game/levels';
import { sound } from './game/sound';
import { DifficultyMode, HudSnapshot } from './game/types';

const DIFFICULTY_LIST: DifficultyMode[] = ['solo_bombe', 'classica', 'esperto'];

export default function App() {
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [muted, setMuted] = useState(false);

  const engine = useMemo(() => {
    return new EggCatchEngine((snapshot) => {
      setHud(snapshot);
    });
  }, []);

  const currentHud = hud ?? engine.getHudSnapshot();

  const handleToggleMute = () => {
    const nextMuted = sound.toggleMute();
    setMuted(nextMuted);
  };

  const handleDifficultySelect = (mode: DifficultyMode) => {
    engine.setDifficulty(mode);
  };

  const progressPct = Math.min(
    100,
    Math.round((currentHud.eggsInLevel / Math.max(1, currentHud.targetEggs)) * 100)
  );

  return (
    <div className="h-dvh w-screen overflow-hidden bg-[#16120F] text-[#F5EFE6] flex flex-col">
      {/* Compact Unobtrusive Top HUD Bar with safe-area-inset-top protection for Android status bar */}
      <header className="shrink-0 border-b border-stone-800/90 bg-[#1F1A16] pt-[env(safe-area-inset-top,0px)] px-2.5 sm:px-4 md:px-5">
        <div className="h-12 flex items-center justify-between gap-2 sm:gap-3">
          {/* Zone 1: Brand Title (always shown in Title Menu; hidden on narrow mobile during gameplay so score has full room) */}
          <div
            className={`items-center gap-2 min-w-0 ${
              currentHud.state === 'TITLE_MENU' ? 'flex flex-1' : 'hidden sm:flex'
            }`}
          >
            <img
              src={appIconUrl}
              alt=""
              aria-hidden="true"
              className="w-7 h-7 shrink-0 object-contain drop-shadow-sm"
            />
            <span className="font-display text-sm sm:text-base md:text-lg font-bold tracking-tight text-[#FAF3E8] truncate">
              {currentHud.state === 'TITLE_MENU' ? (
                <>La Vecchia e L&apos;Ov Game by Ray D</>
              ) : (
                <>
                  <span className="xl:hidden">La Vecchia e L&apos;Ov</span>
                  <span className="hidden xl:inline">La Vecchia e L&apos;Ov Game by Ray D</span>
                </>
              )}
            </span>
            {currentHud.state !== 'TITLE_MENU' && (
              <div className="hidden md:flex items-center gap-2 text-xs text-stone-400 min-w-0">
                <span aria-hidden="true" className="text-stone-600 shrink-0">
                  ·
                </span>
                <span className="text-amber-300/95 font-medium whitespace-nowrap shrink-0">
                  Livello {currentHud.level}
                </span>
                <span aria-hidden="true" className="text-stone-600 shrink-0 hidden lg:inline">
                  /
                </span>
                <span className="truncate hidden lg:inline">{currentHud.levelTitle}</span>
              </div>
            )}
          </div>

          {/* Zone 2: Clean Unboxed Tabular Metrics (shrink-0 so score is never covered) */}
          {currentHud.state !== 'TITLE_MENU' ? (
            <div className="flex items-center gap-2 sm:gap-3 md:gap-5 text-xs md:text-sm shrink-0">
              <span className="sm:hidden text-amber-300/95 font-semibold whitespace-nowrap">
                Lv.{currentHud.level}
              </span>
              <span aria-hidden="true" className="sm:hidden text-stone-700">
                ·
              </span>

              <div className="flex items-baseline gap-1 sm:gap-1.5 whitespace-nowrap">
                <span className="hidden sm:inline text-stone-400">Punti</span>
                <span className="font-mono-tabular text-sm md:text-base font-bold text-[#FAF3E8]">
                  {currentHud.score.toLocaleString('it-IT')}
                </span>
                <span className="sm:hidden text-[11px] text-stone-400">pt</span>
              </div>

              <span aria-hidden="true" className="text-stone-700">
                ·
              </span>

              <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
                <span className="hidden sm:inline text-stone-400">Uova</span>
                <span className="font-mono-tabular font-semibold text-amber-300">
                  {Math.min(currentHud.eggsInLevel, currentHud.targetEggs)}/{currentHud.targetEggs}
                </span>
                <div
                  className="hidden sm:block w-16 lg:w-24 h-1.5 bg-stone-800 rounded-full overflow-hidden"
                  role="progressbar"
                  aria-valuenow={currentHud.eggsInLevel}
                  aria-valuemin={0}
                  aria-valuemax={currentHud.targetEggs}
                  aria-label="Progresso uova del livello"
                >
                  <div
                    className="h-full bg-amber-400 transition-transform duration-150 origin-left"
                    style={{ transform: `scaleX(${progressPct / 100})` }}
                  />
                </div>
              </div>

              <span aria-hidden="true" className="hidden lg:inline text-stone-700">
                ·
              </span>

              <div className="hidden lg:flex items-baseline gap-1.5 whitespace-nowrap">
                <span className="text-stone-400">Ritmo</span>
                <span className="font-mono-tabular font-semibold text-stone-200">
                  {currentHud.speedMultiplier.toFixed(2)}x
                </span>
              </div>

              {currentHud.combo >= 3 && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline text-stone-700">
                    ·
                  </span>
                  <div className="hidden sm:flex items-baseline gap-1 whitespace-nowrap text-amber-400 font-semibold">
                    <span>Serie</span>
                    <span className="font-mono-tabular">x{currentHud.combo}</span>
                  </div>
                </>
              )}

              {currentHud.brokenEggsLimit !== null && (
                <>
                  <span aria-hidden="true" className="hidden xl:inline text-stone-700">
                    ·
                  </span>
                  <div className="hidden xl:flex items-baseline gap-1.5 whitespace-nowrap text-stone-400">
                    <span>Rotte</span>
                    <span
                      className={`font-mono-tabular font-semibold ${
                        currentHud.brokenEggsCounter >= currentHud.brokenEggsLimit - 1
                          ? 'text-amber-400'
                          : 'text-stone-300'
                      }`}
                    >
                      {currentHud.brokenEggsCounter}/{currentHud.brokenEggsLimit}
                    </span>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2 text-xs text-stone-400 whitespace-nowrap shrink-0">
              <span>Record</span>
              <span aria-hidden="true" className="text-stone-600">
                ·
              </span>
              <span className="font-mono-tabular font-semibold text-amber-300">
                {currentHud.bestScore.toLocaleString('it-IT')} pt
              </span>
            </div>
          )}

          {/* Zone 3: Lives + Audio & Pause Affordances */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {currentHud.state !== 'TITLE_MENU' && (
              <div
                className="flex items-center gap-1 pr-0.5 sm:pr-1"
                aria-label={`Vite rimaste: ${currentHud.lives} su ${currentHud.maxLives}`}
              >
                <div className="flex items-center gap-0.5 sm:gap-1">
                  {Array.from({ length: currentHud.maxLives }).map((_, idx) => {
                    const active = idx < currentHud.lives;
                    return (
                      <Heart
                        key={idx}
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-150 ${
                          active
                            ? 'text-red-500 fill-red-500 scale-100'
                            : 'text-stone-700 fill-transparent scale-90'
                        }`}
                        aria-hidden="true"
                      />
                    );
                  })}
                </div>
                <span className="hidden sm:inline font-mono-tabular text-xs font-semibold text-stone-300 ml-0.5">
                  {currentHud.lives}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'Attiva audio' : 'Disattiva audio'}
              title={muted ? 'Attiva audio' : 'Disattiva audio'}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-stone-700/80 bg-stone-900/70 hover:bg-stone-800 text-stone-200 flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {(currentHud.state === 'PLAYING' || currentHud.state === 'PAUSED') && (
              <button
                type="button"
                onClick={() => engine.togglePause()}
                aria-label={currentHud.state === 'PAUSED' ? 'Riprendi partita' : 'Metti in pausa'}
                title={currentHud.state === 'PAUSED' ? 'Riprendi (P)' : 'Pausa (P)'}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-stone-700/80 bg-stone-900/70 hover:bg-stone-800 text-stone-200 flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer"
              >
                {currentHud.state === 'PAUSED' ? (
                  <Play className="w-4 h-4" />
                ) : (
                  <Pause className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Maximized 9:16 Portrait Stage */}
      <main className="flex-1 min-h-0 w-full px-1 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom,0px))] sm:p-2 flex items-center justify-center relative">
        <div className="relative w-[min(100%,calc((100dvh-3.5rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))*9/16))] max-h-full aspect-[9/16] flex items-center justify-center">
          <GameCanvas engine={engine} />

          {/* TITLE MENU OVERLAY */}
          {currentHud.state === 'TITLE_MENU' && (
            <div className="absolute inset-0 rounded-xl bg-stone-950/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5">
              <div className="w-full max-w-[440px] max-h-full overflow-y-auto bg-[#1F1A16]/95 border border-stone-700/80 rounded-2xl p-4 sm:p-5 shadow-2xl">
                <div className="text-center">
                  <img
                    src={appIconUrl}
                    alt="La Vecchia e L'Ov"
                    className="w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-2 object-contain drop-shadow-md"
                  />
                  <p className="text-xs font-medium tracking-wide text-amber-400/95 mb-0.5">
                    Game by Ray D
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF3E8] text-balance">
                    La Vecchia e L&apos;Ov
                  </h1>
                  <p className="mt-1.5 text-xs sm:text-sm text-stone-300 leading-relaxed">
                    Muovi la vecchietta con la sua cesta per raccogliere le uova dai cesti sospesi. Ogni livello accelera: evita le bombe o perdi una vita.
                  </p>
                </div>

                {/* Clean 3-column item legend */}
                <div className="mt-4 pt-3.5 border-t border-stone-800 grid grid-cols-3 gap-2 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <EggIcon className="w-9 h-9" />
                    <span className="text-xs font-semibold text-[#FAF3E8]">
                      Uovo fresco
                    </span>
                    <span className="text-[11px] text-stone-400 font-mono-tabular">
                      +10 pt · +1
                    </span>
                  </div>

                  <div className="flex flex-col items-center gap-1">
                    <GoldenEggIcon className="w-9 h-9" />
                    <span className="text-xs font-semibold text-amber-300">
                      Uovo d&apos;oro
                    </span>
                    <span className="text-[11px] text-stone-400 font-mono-tabular">
                      +50 pt · x2
                    </span>
                  </div>

                  <div className="flex flex-col items-center gap-1">
                    <BombIcon className="w-9 h-9" />
                    <span className="text-xs font-semibold text-red-400">
                      Bomba
                    </span>
                    <span className="text-[11px] text-stone-400">
                      Evita · -1 vita
                    </span>
                  </div>
                </div>

                {/* Difficulty Segmented Selector */}
                <div className="mt-5 pt-4 border-t border-stone-800">
                  <div className="flex items-center justify-between text-[11px] sm:text-xs text-stone-400 mb-2 gap-2">
                    <span>Modalità</span>
                    <span className="text-stone-300 truncate">
                      {DIFFICULTIES[currentHud.difficulty].shortDesc}
                    </span>
                  </div>
                  <div
                    className="grid grid-cols-3 gap-1 p-1 bg-stone-900 rounded-xl border border-stone-800"
                    role="radiogroup"
                    aria-label="Seleziona difficoltà"
                  >
                    {DIFFICULTY_LIST.map((mode) => {
                      const active = currentHud.difficulty === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => handleDifficultySelect(mode)}
                          className={`min-h-[40px] px-2 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer ${
                            active
                              ? 'bg-amber-500 text-stone-950 shadow-sm'
                              : 'text-stone-300 hover:text-white hover:bg-stone-800/70'
                          }`}
                        >
                          {DIFFICULTIES[mode].label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Primary Action + Controls */}
                <div className="mt-5 flex flex-col items-center gap-3">
                  <button
                    type="button"
                    onClick={() => engine.startNewGame(currentHud.difficulty)}
                    className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-stone-950 font-bold text-base transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Inizia Partita</span>
                  </button>
                  <div className="text-[11px] sm:text-xs text-stone-400 text-center">
                    Comandi: <span className="text-stone-200 font-medium">Frecce / A-D</span> oppure{' '}
                    <span className="text-stone-200 font-medium">Mouse / Touch</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PAUSE OVERLAY */}
          {currentHud.state === 'PAUSED' && (
            <div className="absolute inset-0 rounded-xl bg-stone-950/65 backdrop-blur-[2px] flex items-center justify-center p-4">
              <div className="w-full max-w-[340px] bg-[#1F1A16]/95 border border-stone-700/80 rounded-2xl p-6 shadow-2xl text-center">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF3E8]">
                  Gioco in Pausa
                </h2>
                <p className="mt-1.5 text-sm text-stone-400">
                  Livello {currentHud.level} · {currentHud.levelTitle}
                </p>

                <div className="mt-6 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => engine.togglePause()}
                    className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Riprendi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => engine.startNewGame()}
                    className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Ricomincia da capo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => engine.returnToMenu()}
                    className="w-full min-h-[44px] px-5 py-2.5 rounded-xl border border-stone-700 hover:bg-stone-800/70 text-stone-300 font-medium text-sm transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Menu Principale
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* LEVEL COMPLETE OVERLAY */}
          {currentHud.state === 'LEVEL_COMPLETE' && currentHud.levelSummary && (
            <div className="absolute inset-0 rounded-xl bg-stone-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
              <div className="w-full max-w-[380px] bg-[#1F1A16]/95 border border-amber-500/35 rounded-2xl p-6 shadow-2xl">
                <div className="text-center">
                  <p className="text-xs font-semibold text-amber-400">
                    Livello {currentHud.levelSummary.level} Completato
                    {currentHud.levelSummary.perfectLevel ? ' · Raccolto Perfetto' : ''}
                  </p>
                  <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#FAF3E8]">
                    {currentHud.levelSummary.levelTitle}
                  </h2>
                </div>

                <div className="mt-5 pt-4 border-t border-stone-800 grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="text-xs text-stone-400">Bonus</div>
                    <div className="mt-0.5 font-mono-tabular text-lg font-bold text-amber-300">
                      +{currentHud.levelSummary.levelBonus}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-stone-400">Serie max</div>
                    <div className="mt-0.5 font-mono-tabular text-lg font-bold text-[#FAF3E8]">
                      x{currentHud.levelSummary.maxComboInLevel}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-stone-400">Rotte</div>
                    <div className="mt-0.5 font-mono-tabular text-lg font-bold text-[#FAF3E8]">
                      {currentHud.levelSummary.eggsMissedInLevel}
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-stone-800 flex items-center justify-between text-xs sm:text-sm text-stone-300 gap-2">
                  <span className="truncate">
                    Prossimo:{' '}
                    <strong className="text-[#FAF3E8]">
                      Lv. {currentHud.levelSummary.level + 1} ·{' '}
                      {currentHud.levelSummary.nextLevelTitle}
                    </strong>
                  </span>
                  <span className="font-mono-tabular text-amber-400 font-semibold whitespace-nowrap">
                    {currentHud.levelSummary.nextSpeedMultiplier.toFixed(2)}x
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => engine.startNextLevel()}
                  className="mt-6 w-full min-h-[48px] px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-base transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>Prossimo Livello</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* GAME OVER OVERLAY */}
          {currentHud.state === 'GAME_OVER' && (
            <div className="absolute inset-0 rounded-xl bg-stone-950/70 backdrop-blur-[2px] flex items-center justify-center p-4">
              <div className="w-full max-w-[380px] bg-[#1F1A16]/95 border border-stone-700/90 rounded-2xl p-6 shadow-2xl">
                <div className="text-center">
                  <p className="text-xs font-semibold text-red-400">
                    {currentHud.deathReason === 'bomb'
                      ? 'Esplosione nel cesto · Vite esaurite'
                      : 'Troppe uova rotte · Vite esaurite'}
                  </p>
                  <h2 className="mt-1 font-display text-3xl font-bold text-[#FAF3E8]">
                    Partita Terminata
                  </h2>
                  <div className="mt-3 font-mono-tabular text-4xl font-bold text-amber-400">
                    {currentHud.score.toLocaleString('it-IT')}
                    <span className="text-sm font-normal text-stone-400 ml-1.5">pt</span>
                  </div>
                  <p className="mt-1 text-xs text-stone-400">
                    Record personale:{' '}
                    <span className="font-mono-tabular text-stone-200 font-semibold">
                      {currentHud.bestScore.toLocaleString('it-IT')} pt
                    </span>
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-stone-800 grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="text-xs text-stone-400">Livello</div>
                    <div className="mt-0.5 font-mono-tabular text-lg font-bold text-[#FAF3E8]">
                      {currentHud.level}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-stone-400">Uova prese</div>
                    <div className="mt-0.5 font-mono-tabular text-lg font-bold text-[#FAF3E8]">
                      {currentHud.totalEggsCaught}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-stone-400">Schivate</div>
                    <div className="mt-0.5 font-mono-tabular text-lg font-bold text-[#FAF3E8]">
                      {currentHud.bombsDodged}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => engine.startNewGame()}
                    className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-base transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Gioca Ancora</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => engine.returnToMenu()}
                    className="w-full min-h-[44px] px-5 py-2.5 rounded-xl border border-stone-700 hover:bg-stone-800 text-stone-200 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Menu Principale
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
