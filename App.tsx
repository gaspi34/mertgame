import React, { useState, useEffect } from 'react';
import { multiplayerService } from './services/multiplayerService';
import { RoomState } from './types';
import OptionButton from './components/ColorBox'; // Re-purposed as OptionButton
import TimerBar from './components/TimerBar';
import { ROUND_TIME, ROUNDS_PER_MATCH } from './constants';

const App: React.FC = () => {
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const handleStateChange = (newState: RoomState) => {
      setRoomState(newState);
      if (newState.gameState === 'in-round') {
        setLoading(false);
      }
      if (newState.gameState === 'round-summary' || newState.gameState === 'waiting') {
          setLoading(true);
      }
    };

    multiplayerService.subscribe(handleStateChange);
    
    // Initial state setup
    handleFindMatch();

    return () => {
      multiplayerService.unsubscribe(handleStateChange);
    };
  }, []);

  const handleOptionClick = (index: number) => {
    multiplayerService.submitGuess('player1', index);
  };
  
  const handleFindMatch = () => {
    setLoading(true);
    multiplayerService.findMatch();
  }

  if (!roomState) {
    return <div className="text-xl">Loading Game...</div>;
  }

  const { gameState, players, currentRound, roundData, timeLeft } = roomState;
  const you = players[0];
  const opponent = players[1];

  const renderWaitingScreen = () => (
    <div className="flex flex-col items-center space-y-4">
      <h2 className="text-3xl font-bold animate-pulse">Finding Opponent...</h2>
      <p className="text-lg text-gray-400">Get ready for kickoff!</p>
    </div>
  );

  const renderGameScreen = () => {
      if (loading || !roundData) {
         return <div className="text-xl animate-pulse">Loading next question...</div>;
      }
      return (
        <div className="w-full max-w-2xl mx-auto space-y-4">
          <div className="grid grid-cols-2 text-center mb-4">
              <div>
                  <p className="text-2xl font-bold text-purple-400">{you.name}</p>
                  <p className="text-3xl font-bold">{you.score}</p>
              </div>
               <div>
                  <p className="text-2xl font-bold text-pink-500">{opponent.name}</p>
                  <p className="text-3xl font-bold">{opponent.score}</p>
              </div>
          </div>
          <div className="relative aspect-square w-full max-w-md mx-auto bg-gray-700 rounded-lg overflow-hidden shadow-lg">
             <img src={roundData.question.playerImageUrl} alt={roundData.question.playerName} className="w-full h-full object-cover" />
             {opponent.guessIndex !== null && <div className="absolute top-2 right-2 bg-pink-500 text-white px-3 py-1 rounded-full text-sm font-bold shadow-lg">Opponent Answered!</div>}
          </div>
           <TimerBar currentTime={timeLeft} maxTime={ROUND_TIME} />
           <p className="text-center text-lg font-semibold">Round {currentRound} / {ROUNDS_PER_MATCH}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {roundData.question.options.map((option, index) => (
              <OptionButton
                key={index}
                text={option}
                onClick={() => handleOptionClick(index)}
                disabled={you.guessIndex !== null}
                isSelectedByYou={you.guessIndex === index}
                showResults={false}
              />
            ))}
          </div>
        </div>
      );
  };
  
  const renderRoundSummary = () => {
    if (!roundData) return null;
    const { question } = roundData;
    return (
       <div className="flex flex-col items-center space-y-4">
            <h2 className="text-3xl font-bold">Round Over!</h2>
            <div className="relative w-48 h-48 bg-gray-700 rounded-full overflow-hidden shadow-lg border-4 border-green-500">
                <img src={question.playerImageUrl} alt={question.playerName} className="w-full h-full object-cover" />
            </div>
            <p className="text-2xl">The player was: <span className="font-bold text-green-400">{question.playerName}</span></p>

            <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-3">
                 {question.options.map((option, index) => (
                  <OptionButton
                    key={index}
                    text={option}
                    onClick={() => {}}
                    disabled={true}
                    isSelectedByYou={you.guessIndex === index}
                    isSelectedByOpponent={opponent.guessIndex === index}
                    isCorrect={index === question.correctAnswerIndex}
                    showResults={true}
                  />
                ))}
            </div>

            <div className="w-full grid grid-cols-2 gap-4 text-center mt-4">
                 <div>
                    <h3 className="text-xl font-bold text-purple-400">{you.name}</h3>
                    {you.lastRoundScore > 0 && <p className="text-xl font-bold text-green-400">+{you.lastRoundScore}</p>}
                    {you.isFastest && <p className="text-sm text-yellow-400">⚡️ Speed Bonus!</p>}
                    {you.isCorrect === false && <p className="text-lg text-red-400">Incorrect</p>}
                </div>
                 <div>
                    <h3 className="text-xl font-bold text-pink-500">{opponent.name}</h3>
                    {opponent.lastRoundScore > 0 && <p className="text-xl font-bold text-green-400">+{opponent.lastRoundScore}</p>}
                    {opponent.isFastest && <p className="text-sm text-yellow-400">⚡️ Speed Bonus!</p>}
                    {opponent.isCorrect === false && <p className="text-lg text-red-400">Incorrect</p>}
                </div>
            </div>
            <p className="text-lg animate-pulse">Next round starting soon...</p>
        </div>
    )
  }

  const renderGameOver = () => {
    const winner = you.score > opponent.score ? you : (opponent.score > you.score ? opponent : null);
    let resultText = "It's a Tie!";
    let resultColor = 'text-yellow-400';
    if (winner) {
        resultText = winner.id === 'player1' ? 'You Win!' : 'You Lose!';
        resultColor = winner.id === 'player1' ? 'text-green-400' : 'text-red-400';
    }
    
    return (
      <div className="flex flex-col items-center space-y-4">
        <h2 className="text-4xl font-bold">Game Over!</h2>
        <p className={`text-3xl font-bold ${resultColor}`}>{resultText}</p>
        <div className="text-2xl">
            <p>Final Score:</p>
            <p><span className="font-bold text-purple-400">{you.name}:</span> {you.score}</p>
            <p><span className="font-bold text-pink-500">{opponent.name}:</span> {opponent.score}</p>
        </div>
        <button className="btn btn-secondary btn-lg" onClick={handleFindMatch}>
          Play Again
        </button>
      </div>
    );
  };
  
  const renderContent = () => {
    switch(gameState) {
      case 'waiting':
        return renderWaitingScreen();
      case 'in-round':
        return renderGameScreen();
      case 'round-summary':
        return renderRoundSummary();
      case 'game-over':
        return renderGameOver();
      default:
        return <div className="text-xl animate-pulse">Initializing...</div>;
    }
  }

  return (
    <div className="bg-gray-900 text-white min-h-screen flex flex-col items-center justify-center p-4 font-sans">
      <div className="w-full max-w-3xl text-center p-8 bg-gray-800 rounded-2xl shadow-2xl min-h-[600px] flex flex-col justify-center">
        <h1 className="text-5xl font-bold mb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
          Gemini Football IQ
        </h1>
        <p className="text-gray-400 mb-8">Who's that player? Go head-to-head and prove your football knowledge!</p>
        {renderContent()}
      </div>
    </div>
  );
};

export default App;