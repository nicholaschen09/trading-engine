import React from 'react';

const PositionHeatmap = ({ positions = [] }) => {
  const totalExposure = positions.reduce((sum, p) => sum + p.exposure, 0);
  const totalPositions = positions.length;

  return (
    <div className="bg-black h-full terminal-border flex flex-col">
      <div className="terminal-header flex justify-between items-center">
        <span>POSITIONS</span>
        <span className={`${totalExposure >= 0 ? 'terminal-green' : 'terminal-red'}`}>
          EXP:{Math.abs(totalExposure).toLocaleString()}
        </span>
      </div>

      <div className="flex-1 terminal-content overflow-y-auto">
        <div className="grid grid-cols-2 gap-1">
          {positions.map((position, index) => (
            <div
              key={position.symbol}
              className="terminal-border p-2 bg-black"
            >
              <div className="terminal-white">{position.symbol}</div>
              <div className={`${position.exposure >= 0 ? 'terminal-green' : 'terminal-red'}`}>
                {position.exposure >= 0 ? '+' : ''}{position.exposure.toLocaleString()}
              </div>
              <div className="terminal-gray terminal-row">
                QTY:{position.quantity} @{position.avgPrice.toFixed(2)}
              </div>
              <div className={`terminal-row ${position.pnl >= 0 ? 'terminal-green' : 'terminal-red'}`}>
                PNL:{position.pnl.toFixed(2)}
              </div>
            </div>
          ))}
        </div>

        {positions.length === 0 && (
          <div className="text-center py-8 terminal-gray">
            NO-POSITIONS
          </div>
        )}
      </div>

      <div className="terminal-header flex justify-between">
        <span>TOTAL:{totalPositions}</span>
        <span className="terminal-green">LONG:{positions.filter(p => p.exposure > 0).length}</span>
        <span className="terminal-red">SHORT:{positions.filter(p => p.exposure < 0).length}</span>
      </div>
    </div>
  );
};

export default PositionHeatmap;