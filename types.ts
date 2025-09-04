import { FootballQuestion } from './services/geminiService';

export interface Player {
  id: 'player1' | 'player2';
  name: string;
  score: number;
  guessIndex: number | null; // Index of the option they guessed
  isCorrect: boolean | null;
  lastRoundScore: number;
  isFastest: boolean;
}

export interface RoundData {
  roundNumber: number;
  question: FootballQuestion;
}

export type MultiplayerGameState = 'waiting' | 'in-round' | 'round-summary' | 'game-over';

export interface RoomState {
  gameState: MultiplayerGameState;
  players: [Player, Player];
  currentRound: number;
  roundData: RoundData | null;
  timeLeft: number;
}