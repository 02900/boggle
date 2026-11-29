export const TIME_LIMIT = 188; // 3 minutos + 8 segundos de animación inicial
export const ROTATION_COOLDOWN = 30000; // 30 segundos en milisegundos
/** Players in one Boggle room. The game itself has no limit; this keeps a room bounded. */
export const BOGGLE_MAX_PLAYERS = Number(process.env.BOGGLE_MAX_PLAYERS) || 10;
