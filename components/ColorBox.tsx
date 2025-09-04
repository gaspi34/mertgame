import React from 'react';

interface OptionButtonProps {
  text: string;
  onClick: () => void;
  disabled: boolean;
  isSelectedByYou?: boolean;
  isSelectedByOpponent?: boolean;
  isCorrect?: boolean;
  showResults: boolean;
}

const OptionButton: React.FC<OptionButtonProps> = ({
  text,
  onClick,
  disabled,
  isSelectedByYou,
  isSelectedByOpponent,
  isCorrect,
  showResults,
}) => {
  let buttonClasses = 'btn w-full h-16 text-lg justify-start';

  if (showResults) {
    if (isCorrect) {
      buttonClasses += ' bg-green-500 border-green-400';
    } else if (isSelectedByYou) {
      buttonClasses += ' bg-red-500 border-red-400';
    } else {
      buttonClasses += ' bg-gray-600 border-gray-500 opacity-70';
    }
  } else {
    if (isSelectedByYou) {
      buttonClasses += ' btn-primary';
    } else {
      buttonClasses += ' bg-gray-700 hover:bg-gray-600';
    }
  }

  return (
    <button onClick={onClick} disabled={disabled} className={buttonClasses}>
      <div className="flex items-center justify-between w-full">
        <span>{text}</span>
        <div className="flex items-center space-x-2">
            {isSelectedByYou && <div className="w-4 h-4 rounded-full bg-purple-400" title="Your choice"></div>}
            {isSelectedByOpponent && <div className="w-4 h-4 rounded-full bg-pink-500" title="Opponent's choice"></div>}
        </div>
      </div>
    </button>
  );
};

export default OptionButton;