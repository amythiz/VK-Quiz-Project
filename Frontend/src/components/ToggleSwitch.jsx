import React from 'react';

const ToggleSwitch = ({
  label,
  value,
  onChange,
  leftLabel,
  leftValue,
  rightLabel,
  rightValue,
}) => {
  const isLeftActive = value === leftValue;
  const isRightActive = value === rightValue;

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-200">
        {label}
      </label>
      <div className="bg-[#1e173b] rounded-lg p-1">
        <div className="relative flex w-full h-12">
          {/* Плавающий индикатор активной опции */}
          <div
            className={`absolute top-0 w-1/2 h-full bg-[#6746f9] rounded-lg transition-all duration-300 ease-in-out ${
              isRightActive ? 'translate-x-full' : ''
            }`}
          />

          {/* Левая опция */}
          <button
            type="button"
            className={`relative flex-1 flex items-center justify-center font-medium rounded-lg transition-colors ${
              isLeftActive
                ? 'text-white'
                : 'text-gray-400 hover:text-gray-200'
            }`}
            onClick={() => onChange(leftValue)}
          >
            <span className="z-10">{leftLabel}</span>
          </button>

          {/* Правая опция */}
          <button
            type="button"
            className={`relative flex-1 flex items-center justify-center font-medium rounded-lg transition-colors ${
              isRightActive
                ? 'text-white'
                : 'text-gray-400 hover:text-gray-200'
            }`}
            onClick={() => onChange(rightValue)}
          >
            <span className="z-10">{rightLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ToggleSwitch;