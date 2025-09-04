
import React from 'react';

interface TimerBarProps {
  currentTime: number;
  maxTime: number;
}

const TimerBar: React.FC<TimerBarProps> = ({ currentTime, maxTime }) => {
  const percentage = (currentTime / maxTime) * 100;
  
  let barColor = 'bg-green-500';
  if (percentage < 50) {
    barColor = 'bg-yellow-500';
  }
  if (percentage < 25) {
    barColor = 'bg-red-500';
  }

  return (
    <div className="w-full bg-gray-700 rounded-full h-4 overflow-hidden shadow-inner">
      <div
        className={`h-4 rounded-full transition-all duration-100 ease-linear ${barColor}`}
        style={{ width: `${percentage}%` }}
      ></div>
    </div>
  );
};

export default TimerBar;
