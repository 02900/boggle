import React, { useEffect, useEffectEvent, useState } from "react";
import { useSocketsStore } from "@/stores/sockets.store";
import { useSocket } from "@/hooks/useSocket";
import type { DiceRoll } from "@/interfaces/game";

// Animar dados en grupos de 4 para hacer la animación más emocionante
const ANIMATION_STEPS = [
  [0, 1, 2, 3], // Primera fila
  [4, 5, 6, 7], // Segunda fila
  [8, 9, 10, 11], // Tercera fila
  [12, 13, 14, 15], // Cuarta fila
];
const ROLL_MS = 1500; // Simular lanzamiento de dados por 1.5 segundos
const PAUSE_MS = 300; // Pausa entre grupos
const HOLD_MS = 1000; // El tablero completo, antes de cerrar

export const DiceRollingAnimation = () => {
  const { diceRolling } = useSocketsStore();
  const { clearDiceRolling } = useSocket();

  if (!diceRolling) return null;
  // Se monta una vez por tirada: su estado empieza limpio, sin nada que reiniciar.
  return <DiceRollingBoard dice={diceRolling} onDone={clearDiceRolling} />;
};

const DiceRollingBoard = ({ dice, onDone }: { dice: DiceRoll[]; onDone: () => void }) => {
  // El primer grupo ya está rodando al montar
  const [currentStep, setCurrentStep] = useState(0);
  const [animatingDice, setAnimatingDice] = useState<number[]>(ANIMATION_STEPS[0]);
  const [finalResults, setFinalResults] = useState<{ [key: number]: string }>(
    {}
  );
  const [completedDice, setCompletedDice] = useState<Set<number>>(new Set());

  // Read the latest props from the timers without restarting the animation
  const finish = useEffectEvent(() => onDone());
  const letterOf = useEffectEvent((diceIndex: number) => dice[diceIndex].letter);
  const hasDice = useEffectEvent(() => dice.length > 0);

  useEffect(() => {
    if (!hasDice()) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms));
    let stepIndex = 0;

    const rollStep = () => {
      setAnimatingDice(ANIMATION_STEPS[stepIndex]);
      setCurrentStep(stepIndex);
      later(revealStep, ROLL_MS);
    };

    // Mostrar resultados finales para estos dados
    const revealStep = () => {
      const currentDiceIndices = ANIMATION_STEPS[stepIndex];
      const letters = Object.fromEntries(currentDiceIndices.map((i) => [i, letterOf(i)]));
      setFinalResults((prev) => ({ ...prev, ...letters }));
      setCompletedDice((prev) => new Set([...prev, ...currentDiceIndices]));
      setAnimatingDice([]);

      stepIndex++;
      if (stepIndex < ANIMATION_STEPS.length) later(rollStep, PAUSE_MS);
      else later(finish, PAUSE_MS + HOLD_MS); // Animación completada
    };

    later(revealStep, ROLL_MS);
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-4 sm:p-8 max-w-2xl w-full mx-4 max-h-[90dvh] overflow-y-auto">
        <div className="text-center mb-6">
          <h2 className="text-3xl font-bold text-gray-800 mb-2">
            🎲 Lanzando los Dados
          </h2>
          <p className="text-gray-600">
            Generando el tablero de Boggle con dados auténticos...
          </p>
        </div>

        {/* Tablero de dados */}
        <div className="grid grid-cols-4 gap-3 max-w-md mx-auto mb-6">
          {dice.map((_, index) => (
            <RenderDice
              key={index}
              diceIndex={index}
              animatingDice={animatingDice}
              completedDice={completedDice}
              finalResults={finalResults}
            />
          ))}
        </div>

        {/* Progreso */}
        <div className="text-center">
          <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
            <div
              className="bg-blue-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(currentStep / 4) * 100}%` }}
            ></div>
          </div>
          <p className="text-sm text-gray-600">
            Paso {currentStep + 1} de 4 - Lanzando dados...
          </p>
        </div>

        {/* Información adicional */}
        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <h3 className="font-semibold text-blue-800 mb-2">
            ℹ️ Sobre los Dados
          </h3>
          <p className="text-sm text-blue-700">
            Cada dado tiene 6 caras con diferentes letras. Los dados se lanzan y
            mezclan aleatoriamente para crear un tablero único en cada partida,
            igual que en el Boggle tradicional.
          </p>
        </div>
      </div>
    </div>
  );
};

const RenderDice = ({
  diceIndex,
  animatingDice,
  completedDice,
  finalResults,
}: {
  diceIndex: number;
  animatingDice: number[];
  completedDice: Set<number>;
  finalResults: { [key: number]: string };
}) => {
  const { diceRolling } = useSocketsStore();
  const dice = diceRolling?.[diceIndex];
  const isAnimating =
    animatingDice.includes(diceIndex) && !completedDice.has(diceIndex);
  const finalResult = finalResults[diceIndex];
  const isCompleted = completedDice.has(diceIndex);

  const getDicePosition = (diceIndex: number) => {
    const row = Math.floor(diceIndex / 4);
    const col = diceIndex % 4;
    return { row, col };
  };

  const { row, col } = getDicePosition(diceIndex);

  return (
    <div
      key={diceIndex}
      className={`
        relative w-16 h-16 border-2 rounded-lg flex items-center justify-center
        transition-all duration-300 transform
        ${
          isAnimating
            ? "animate-bounce bg-blue-200 border-blue-400 scale-110"
            : ""
        }
        ${
          isCompleted
            ? "bg-green-100 border-green-400"
            : "bg-white border-gray-400"
        }
        ${!isAnimating && !isCompleted ? "bg-gray-50 border-gray-300" : ""}
      `}
      style={{
        gridRow: row + 1,
        gridColumn: col + 1,
      }}
    >
      {/* Contenido del dado */}
      <div className="text-lg font-bold text-gray-800">
        {isAnimating ? (
          <div className="animate-spin text-2xl">🎲</div>
        ) : isCompleted ? (
          <span className="text-green-800">{finalResult}</span>
        ) : (
          <span className="text-gray-400">?</span>
        )}
      </div>

      {/* Número del dado */}
      <div className="absolute -top-2 -left-2 bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
        {diceIndex + 1}
      </div>

      {/* Información del dado (mostrar en hover cuando no está animando) */}
      {!isAnimating && (
        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 hover:opacity-100 transition-opacity duration-200 z-10">
          <div className="bg-gray-800 text-white text-xs rounded px-2 py-1 whitespace-nowrap">
            Dado {diceIndex + 1}: [{dice?.faces.join(", ")}]
            {isCompleted && ` → ${finalResult}`}
          </div>
        </div>
      )}
    </div>
  );
};
