import React from 'react';

const LatencyMetrics = ({ metrics = {} }) => {
  const {
    marketDataLatency = 0,
    signalLatency = 0,
    executionLatency = 0,
    roundTripLatency = 0,
    throughput = 0,
    ordersPerSecond = 0
  } = metrics;

  const getLatencyColor = (latency, target) => {
    if (latency <= target) return 'terminal-green';
    if (latency <= target * 2) return 'terminal-amber';
    return 'terminal-red';
  };

  const formatLatency = (value) => {
    if (value < 1000) return `${value.toFixed(1)}US`;
    return `${(value / 1000).toFixed(1)}MS`;
  };

  return (
    <div className="bg-black h-full terminal-border flex flex-col">
      <div className="terminal-header">
        <span>PERF-METRICS</span>
      </div>

      <div className="flex-1 terminal-content space-y-1">
        <div className="terminal-border bg-black p-2">
          <div className="terminal-gray">MKDATA-TO-SIGNAL</div>
          <div className={`${getLatencyColor(marketDataLatency, 10)}`}>
            {formatLatency(marketDataLatency)}
          </div>
          <div className="terminal-gray">TARGET:&lt;10US</div>
        </div>

        <div className="terminal-border bg-black p-2">
          <div className="terminal-gray">SIGNAL-TO-ORDER</div>
          <div className={`${getLatencyColor(signalLatency, 5)}`}>
            {formatLatency(signalLatency)}
          </div>
          <div className="terminal-gray">TARGET:&lt;5US</div>
        </div>

        <div className="terminal-border bg-black p-2">
          <div className="terminal-gray">ORDER-EXECUTION</div>
          <div className={`${getLatencyColor(executionLatency, 20)}`}>
            {formatLatency(executionLatency)}
          </div>
          <div className="terminal-gray">TARGET:&lt;20US</div>
        </div>

        <div className="terminal-border bg-black p-2">
          <div className="terminal-gray">ROUND-TRIP</div>
          <div className={`${getLatencyColor(roundTripLatency, 50)}`}>
            {formatLatency(roundTripLatency)}
          </div>
          <div className="terminal-gray">TARGET:&lt;50US</div>
        </div>
      </div>

      <div className="terminal-header flex justify-between">
        <span>THRU:{(throughput / 1000000).toFixed(1)}M/S</span>
        <span>ORD:{ordersPerSecond}</span>
        <span>LOAD:{Math.min((throughput / 1000000) * 100, 100).toFixed(0)}%</span>
      </div>
    </div>
  );
};

export default LatencyMetrics;