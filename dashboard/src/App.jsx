import React, { useState, useEffect } from 'react';
import useWebSocket from './hooks/useWebSocket';
import OrderFlow from './components/OrderFlow';
import PnLChart from './components/PnLChart';
import PositionHeatmap from './components/PositionHeatmap';
import LatencyMetrics from './components/LatencyMetrics';
import StrategyStatus from './components/StrategyStatus';
import { motion } from 'framer-motion';

// Mock data generator for demo purposes
const generateMockData = () => {
  const symbols = ['BTC-USD', 'ETH-USD', 'SOL-USD', 'MATIC-USD', 'AVAX-USD'];
  const sides = ['BUY', 'SELL'];

  return {
    order: {
      id: Math.random().toString(36).substr(2, 9),
      symbol: symbols[Math.floor(Math.random() * symbols.length)],
      side: sides[Math.floor(Math.random() * sides.length)],
      size: Math.floor(Math.random() * 1000) + 100,
      price: Math.random() * 50000 + 10000,
      timestamp: Date.now()
    },
    pnl: {
      timestamp: Date.now(),
      value: (Math.random() - 0.45) * 10000
    },
    latency: {
      marketDataLatency: Math.random() * 15,
      signalLatency: Math.random() * 8,
      executionLatency: Math.random() * 25,
      roundTripLatency: Math.random() * 60,
      throughput: Math.random() * 1500000,
      ordersPerSecond: Math.floor(Math.random() * 1000)
    }
  };
};

function App() {
  const [orders, setOrders] = useState([]);
  const [pnlData, setPnlData] = useState([]);
  const [positions, setPositions] = useState([]);
  const [latencyMetrics, setLatencyMetrics] = useState({});
  const [strategies, setStrategies] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');

  // WebSocket connection (will connect to real backend when available)
  const { isConnected, lastMessage } = useWebSocket('ws://localhost:8080/ws');

  // Demo data simulation
  useEffect(() => {
    // Initial mock data
    setPositions([
      { symbol: 'BTC-USD', exposure: 150000, quantity: 3, avgPrice: 50000, pnl: 2500 },
      { symbol: 'ETH-USD', exposure: -80000, quantity: -40, avgPrice: 2000, pnl: -1200 },
      { symbol: 'SOL-USD', exposure: 25000, quantity: 500, avgPrice: 50, pnl: 800 },
      { symbol: 'MATIC-USD', exposure: 12000, quantity: 10000, avgPrice: 1.2, pnl: 150 }
    ]);

    setStrategies([
      {
        id: '1',
        name: 'Momentum Alpha',
        status: 'running',
        signalCount: 245,
        winRate: 58.3,
        pnl: 125000,
        sharpeRatio: 2.4,
        lastSignal: { side: 'BUY', symbol: 'BTC-USD', timestamp: Date.now() - 30000 }
      },
      {
        id: '2',
        name: 'Mean Reversion',
        status: 'running',
        signalCount: 189,
        winRate: 52.1,
        pnl: 45000,
        sharpeRatio: 1.8,
        lastSignal: { side: 'SELL', symbol: 'ETH-USD', timestamp: Date.now() - 60000 }
      },
      {
        id: '3',
        name: 'Arbitrage Bot',
        status: 'stopped',
        signalCount: 412,
        winRate: 71.2,
        pnl: 89000,
        sharpeRatio: 3.1,
        lastSignal: null
      }
    ]);

    // Simulate real-time data updates
    const interval = setInterval(() => {
      const mockData = generateMockData();

      // Update orders
      setOrders(prev => [...prev.slice(-50), mockData.order]);

      // Update P&L chart
      setPnlData(prev => {
        const newData = [...prev];
        const lastValue = newData.length > 0 ? newData[newData.length - 1].value : 100000;
        newData.push({
          timestamp: mockData.pnl.timestamp,
          value: lastValue + mockData.pnl.value
        });
        return newData.slice(-100); // Keep last 100 points
      });

      // Update latency metrics
      setLatencyMetrics(mockData.latency);

      // Randomly update positions
      if (Math.random() > 0.7) {
        setPositions(prev => prev.map(p => ({
          ...p,
          pnl: p.pnl + (Math.random() - 0.5) * 500,
          exposure: p.exposure * (1 + (Math.random() - 0.5) * 0.02)
        })));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Update connection status
  useEffect(() => {
    setConnectionStatus(isConnected ? 'connected' : 'simulated');
  }, [isConnected]);

  return (
    <div className="min-h-screen bg-black terminal-green overflow-hidden">
      {/* Terminal Header */}
      <div className="terminal-header flex justify-between items-center">
        <div className="flex items-center gap-8">
          <span>HFT-ENGINE-001 TERMINAL</span>
          <span>PRED-MKTS</span>
        </div>
        <div className="flex items-center gap-4">
          <span className={connectionStatus === 'connected' ? 'terminal-green' :
                          connectionStatus === 'simulated' ? 'terminal-amber' :
                          'terminal-red'}>
            [{connectionStatus === 'connected' ? 'LIVE' :
             connectionStatus === 'simulated' ? 'SIM' :
             'DISC'}]
          </span>
          <span className="terminal-white">{new Date().toLocaleTimeString('en-US', {hour12: false})}</span>
        </div>
      </div>

      {/* Main Terminal Layout */}
      <div className="h-screen-minus-header flex flex-col overflow-hidden">
        {/* Top Row - Orders and P&L */}
        <div className="flex flex-1 min-h-0">
          <div className="w-1/3 border-r terminal-border">
            <OrderFlow orders={orders} />
          </div>
          <div className="flex-1">
            <PnLChart data={pnlData} />
          </div>
        </div>

        {/* Middle Row - Positions and Metrics */}
        <div className="flex flex-1 min-h-0 border-t terminal-border">
          <div className="flex-1 border-r terminal-border">
            <PositionHeatmap positions={positions} />
          </div>
          <div className="w-80">
            <LatencyMetrics metrics={latencyMetrics} />
          </div>
        </div>

        {/* Bottom Row - Strategy Status */}
        <div className="h-48 border-t terminal-border">
          <StrategyStatus strategies={strategies} />
        </div>
      </div>

      {/* Status Bar */}
      <div className="terminal-header flex justify-between">
        <span>ENGINE:ACTIVE LATENCY:&lt;10US THROUGHPUT:1M+MSG/S</span>
        <span>SYS:READY</span>
      </div>
    </div>
  );
}

export default App;