import React, { useState, useEffect } from 'react';
import useWebSocket from './hooks/useWebSocket';
import OrderFlow from './components/OrderFlow';
import PnLChart from './components/PnLChart';
import PositionHeatmap from './components/PositionHeatmap';
import LatencyMetrics from './components/LatencyMetrics';
import StrategyStatus from './components/StrategyStatus';


function App() {
  const [orders, setOrders] = useState([]);
  const [pnlData, setPnlData] = useState([]);
  const [positions, setPositions] = useState([]);
  const [latencyMetrics, setLatencyMetrics] = useState({});
  const [strategies, setStrategies] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');

  // WebSocket connection to real backend
  const { isConnected, lastMessage } = useWebSocket('ws://localhost:8080/ws');

  // Process real-time data from WebSocket
  useEffect(() => {
    if (lastMessage) {
      const message = lastMessage.data;
      console.log('Received WebSocket message:', message);

      try {
        switch (message.type) {
          case 'order':
            const orderData = message.data;
            console.log('Order data:', orderData);
            setOrders(prev => [...prev.slice(-50), {
              id: orderData.id,
              symbol: orderData.symbol,
              side: orderData.side,
              size: orderData.size,
              price: orderData.price,
              timestamp: orderData.timestamp
            }]);
            break;

          case 'pnl':
            const pnlData = message.data;
            console.log('PnL data:', pnlData);
            setPnlData(prev => {
              const newData = [...prev.slice(-100), {
                timestamp: pnlData.timestamp,
                value: pnlData.value
              }];
              return newData;
            });
            break;

          case 'position':
            const positionData = message.data;
            console.log('Position data:', positionData);
            setPositions(positionData.map(p => ({
              symbol: p.symbol,
              exposure: p.exposure,
              quantity: p.quantity,
              avgPrice: p.avgPrice,
              pnl: p.pnl
            })));
            break;

          case 'metrics':
            const metricsData = message.data;
            console.log('Metrics data:', metricsData);
            setLatencyMetrics({
              marketDataLatency: metricsData.marketDataLatency,
              signalLatency: metricsData.signalLatency,
              executionLatency: metricsData.executionLatency,
              roundTripLatency: metricsData.roundTripLatency,
              throughput: metricsData.throughput,
              ordersPerSecond: metricsData.ordersPerSecond
            });
            break;

          case 'strategy':
            const strategyData = message.data;
            console.log('Strategy data:', strategyData);
            setStrategies(strategyData.map(s => ({
              id: s.id,
              name: s.name,
              status: s.status,
              signalCount: s.signalCount,
              winRate: s.winRate,
              pnl: s.pnl,
              sharpeRatio: s.sharpeRatio,
              lastSignal: s.lastSignal
            })));
            break;

          default:
            console.log('Unknown message type:', message.type);
        }
      } catch (e) {
        console.error('Error processing WebSocket message:', e, message);
      }
    }
  }, [lastMessage]);

  // Update connection status
  useEffect(() => {
    setConnectionStatus(isConnected ? 'connected' : 'disconnected');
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