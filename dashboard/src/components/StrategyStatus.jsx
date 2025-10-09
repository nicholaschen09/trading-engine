import React from 'react';

const StrategyStatus = ({ strategies = [] }) => {
  const getStatusColor = (status) => {
    switch(status) {
      case 'running': return 'terminal-green';
      case 'stopped': return 'terminal-gray';
      case 'error': return 'terminal-red';
      default: return 'terminal-amber';
    }
  };

  const getPerformanceColor = (performance) => {
    if (performance > 0) return 'terminal-green';
    if (performance < 0) return 'terminal-red';
    return 'terminal-gray';
  };

  return (
    <div className="bg-black h-full terminal-border flex flex-col">
      <div className="terminal-header">
        <span>STRATEGIES</span>
      </div>

      <div className="flex-1 terminal-content overflow-y-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-1">
          {strategies.map((strategy) => (
            <div
              key={strategy.id}
              className="terminal-border bg-black p-2"
            >
              <div className="flex justify-between items-center mb-1">
                <span className="terminal-white">{strategy.name}</span>
                <span className={getStatusColor(strategy.status)}>
                  [{strategy.status.toUpperCase()}]
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="terminal-row">
                  <span className="terminal-gray">SIGNALS:</span>
                  <span className="terminal-white">{strategy.signalCount}</span>
                </div>
                <div className="terminal-row">
                  <span className="terminal-gray">WINRATE:</span>
                  <span className={strategy.winRate >= 50 ? 'terminal-green' : 'terminal-red'}>
                    {strategy.winRate.toFixed(1)}%
                  </span>
                </div>
                <div className="terminal-row">
                  <span className="terminal-gray">PNL:</span>
                  <span className={getPerformanceColor(strategy.pnl)}>
                    {strategy.pnl.toLocaleString()}
                  </span>
                </div>
                <div className="terminal-row">
                  <span className="terminal-gray">SHARPE:</span>
                  <span className="terminal-white">{strategy.sharpeRatio.toFixed(2)}</span>
                </div>
              </div>

              {strategy.lastSignal && (
                <div className="mt-1 pt-1 terminal-border-t">
                  <div className="terminal-gray">LAST-SIGNAL:</div>
                  <div className="flex justify-between mt-1">
                    <span className={strategy.lastSignal.side === 'BUY' ? 'terminal-green' : 'terminal-red'}>
                      {strategy.lastSignal.side} {strategy.lastSignal.symbol}
                    </span>
                    <span className="terminal-gray">
                      {new Date(strategy.lastSignal.timestamp).toLocaleTimeString('en-US', {hour12: false})}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {strategies.length === 0 && (
          <div className="text-center py-8 terminal-gray">
            NO-STRATEGIES
          </div>
        )}
      </div>

      <div className="terminal-header flex justify-between">
        <span>TOTAL:{strategies.length}</span>
        <span className="terminal-green">ACTIVE:{strategies.filter(s => s.status === 'running').length}</span>
        <span className="terminal-red">STOPPED:{strategies.filter(s => s.status === 'stopped').length}</span>
      </div>
    </div>
  );
};

export default StrategyStatus;