import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const PnLChart = ({ data = [] }) => {
  const formatValue = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}k`;
    return `$${value.toFixed(0)}`;
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const currentPnL = data.length > 0 ? data[data.length - 1].value : 0;
  const isProfit = currentPnL >= 0;

  return (
    <div className="bg-black h-full terminal-border flex flex-col">
      <div className="terminal-header flex justify-between items-center">
        <span>PNL-PERFORMANCE</span>
        <span className={`${isProfit ? 'terminal-green' : 'terminal-red'}`}>
          {formatValue(currentPnL)} [{isProfit ? '+' : ''}{Math.abs((currentPnL / 100000) * 100).toFixed(1)}%]
        </span>
      </div>

      <div className="flex-1 terminal-content">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
          <defs>
            <linearGradient id="colorPnL" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={isProfit ? '#00ff88' : '#ff3366'} stopOpacity={0.8}/>
              <stop offset="95%" stopColor={isProfit ? '#00ff88' : '#ff3366'} stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis
            dataKey="timestamp"
            tickFormatter={formatTime}
            stroke="#9ca3af"
            style={{ fontSize: 12 }}
          />
          <YAxis
            tickFormatter={formatValue}
            stroke="#9ca3af"
            style={{ fontSize: 12 }}
          />
          <Tooltip
            formatter={(value) => formatValue(value)}
            labelFormatter={(label) => formatTime(label)}
            contentStyle={{
              backgroundColor: '#151922',
              border: '1px solid #1f2937',
              borderRadius: '4px'
            }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={isProfit ? '#00ff88' : '#ff3366'}
            fillOpacity={1}
            fill="url(#colorPnL)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
      </div>

      <div className="terminal-header flex justify-between">
        <span className="terminal-green">MAX:{formatValue(Math.max(...data.map(d => d.value), 0))}</span>
        <span className="terminal-red">MIN:{formatValue(Math.min(...data.map(d => d.value), 0))}</span>
        <span className="terminal-white">VOL:{data.length > 1 ? Math.sqrt(data.reduce((sum, d, i, arr) => { if (i === 0) return 0; return sum + Math.pow(d.value - arr[i-1].value, 2); }, 0) / data.length).toFixed(0) : '0'}</span>
      </div>
    </div>
  );
};

export default PnLChart;