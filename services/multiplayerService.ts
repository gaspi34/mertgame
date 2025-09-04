import { RoomState } from '../types';
import { generateFootballQuestion, FootballQuestion } from './geminiService';
import { ROUNDS_PER_MATCH, ROUND_TIME, ROUND_SUMMARY_DURATION, POINTS_CORRECT_ANSWER, POINTS_SPEED_BONUS } from '../constants';

type GameListener = (state: RoomState) => void;

class MultiplayerService {
  private roomState: RoomState | null = null;
  private listeners: GameListener[] = [];
  private timer: number | null = null;
  private opponentTimeout: number | null = null;

  constructor() {
    this.resetState();
  }

  private resetState() {
    this.roomState = {
      gameState: 'waiting',
      players: [
        { id: 'player1', name: 'You', score: 0, guessIndex: null, isCorrect: null, lastRoundScore: 0, isFastest: false },
        { id: 'player2', name: 'Opponent', score: 0, guessIndex: null, isCorrect: null, lastRoundScore: 0, isFastest: false },
      ],
      currentRound: 0,
      roundData: null,
      timeLeft: ROUND_TIME,
    };
  }

  public subscribe(listener: GameListener) {
    this.listeners.push(listener);
    if (this.roomState) {
      listener(this.roomState);
    }
  }

  public unsubscribe(listener: GameListener) {
    this.listeners = this.listeners.filter(l => l !== listener);
  }

  private broadcast() {
    if (this.roomState) {
      this.listeners.forEach(listener => listener(this.roomState!));
    }
  }

  private updateState(updater: (prevState: RoomState) => RoomState) {
    if (this.roomState) {
        this.roomState = updater(this.roomState);
        this.broadcast();
    }
  }

  public findMatch() {
    this.resetState();
    this.updateState(s => ({ ...s, gameState: 'waiting' }));
    
    setTimeout(() => {
      this.startGame();
    }, 2000);
  }

  private async startGame() {
    if(!this.roomState) return;
    this.roomState.currentRound = 0;
    this.roomState.players.forEach(p => { p.score = 0; });
    await this.startNewRound();
  }

  private async startNewRound() {
    if (!this.roomState || this.roomState.currentRound >= ROUNDS_PER_MATCH) {
      this.endGame();
      return;
    }
    
    const question = await generateFootballQuestion();
    
    this.updateState(s => {
      s.players.forEach(p => {
        p.guessIndex = null;
        p.isCorrect = null;
        p.lastRoundScore = 0;
        p.isFastest = false;
      });
      return {
        ...s,
        gameState: 'in-round',
        currentRound: s.currentRound + 1,
        roundData: {
          roundNumber: s.currentRound + 1,
          question: question,
        },
        timeLeft: ROUND_TIME,
      };
    });

    this.startTimer();
    this.simulateOpponentGuess();
  }

  public submitGuess(playerId: 'player1' | 'player2', guessIndex: number) {
    if (!this.roomState || this.roomState.gameState !== 'in-round') return;

    const playerIndex = this.roomState.players.findIndex(p => p.id === playerId);
    if (playerIndex === -1 || this.roomState.players[playerIndex].guessIndex !== null) return;

    const isCorrect = guessIndex === this.roomState.roundData?.question.correctAnswerIndex;
    
    this.updateState(s => {
      s.players[playerIndex].guessIndex = guessIndex;
      s.players[playerIndex].isCorrect = isCorrect;
      return { ...s };
    });

    if (this.roomState.players.every(p => p.guessIndex !== null)) {
      this.endRound();
    }
  }

  private simulateOpponentGuess() {
    if (this.opponentTimeout) clearTimeout(this.opponentTimeout);
    const guessTime = (Math.random() * (ROUND_TIME - 5) + 3) * 1000; // 3 to (ROUND_TIME-2) seconds
    this.opponentTimeout = window.setTimeout(() => {
        if(this.roomState?.gameState === 'in-round' && this.roomState.roundData) {
            // 80% chance of getting it right
            const isOpponentCorrect = Math.random() < 0.8;
            const guessIndex = isOpponentCorrect 
                ? this.roomState.roundData.question.correctAnswerIndex
                : (this.roomState.roundData.question.correctAnswerIndex + 1) % 4; // pick a wrong answer
            this.submitGuess('player2', guessIndex);
        }
    }, guessTime);
  }

  private startTimer() {
    if (this.timer) clearInterval(this.timer);
    this.timer = window.setInterval(() => {
      if (this.roomState) {
        if (this.roomState.timeLeft > 0) {
          this.updateState(s => ({ ...s, timeLeft: s.timeLeft - 1 }));
        } else {
          this.endRound();
        }
      }
    }, 1000);
  }

  private endRound() {
    if (this.timer) clearInterval(this.timer);
    if (this.opponentTimeout) clearTimeout(this.opponentTimeout);

    this.updateState(s => {
      const player1 = s.players[0];
      const player2 = s.players[1];
      
      player1.lastRoundScore = 0;
      player2.lastRoundScore = 0;
      player1.isFastest = false;
      player2.isFastest = false;

      // Assign base points
      if (player1.isCorrect) player1.lastRoundScore += POINTS_CORRECT_ANSWER;
      if (player2.isCorrect) player2.lastRoundScore += POINTS_CORRECT_ANSWER;
      
      // Assign speed bonus
      // This is a simplification; a real implementation would use timestamps.
      const player1Guessed = player1.guessIndex !== null;
      const player2Guessed = player2.guessIndex !== null;

      if(player1.isCorrect && player2.isCorrect) {
          // If both are correct, the one who hasn't been assigned the bonus yet is faster
          // (because submitGuess for player1 runs first)
          player1.isFastest = true;
      } else if (player1.isCorrect && !player2.isCorrect) {
          player1.isFastest = true;
      } else if (!player1.isCorrect && player2.isCorrect) {
          player2.isFastest = true;
      }
      
      if(player1.isFastest) player1.lastRoundScore += POINTS_SPEED_BONUS;
      if(player2.isFastest) player2.lastRoundScore += POINTS_SPEED_BONUS;

      player1.score += player1.lastRoundScore;
      player2.score += player2.lastRoundScore;

      return {
        ...s,
        gameState: 'round-summary',
      };
    });

    setTimeout(() => {
      this.startNewRound();
    }, ROUND_SUMMARY_DURATION + 2000); // add extra time for summary
  }

  private endGame() {
    if (this.timer) clearInterval(this.timer);
    this.updateState(s => ({ ...s, gameState: 'game-over' }));
  }
}

export const multiplayerService = new MultiplayerService();