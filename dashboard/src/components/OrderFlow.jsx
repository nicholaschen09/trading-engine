import React from 'react';

const OrderFlow = ({ orders = [] }) => {
  const recentOrders = orders.slice(-20); // Show last 20 orders

  return (
    <div className="bg-black h-full terminal-border relative flex flex-col">
      <div className="terminal-header">
        <span>ORDER-FLOW</span>
      </div>

      <div className="flex-1 terminal-content overflow-y-auto no-scrollbar">
        <div className="grid grid-cols-5 pb-1 terminal-border-b mb-1 sticky top-0 bg-black terminal-green">
          <span>TIME</span>
          <span>SYMBOL</span>
          <span>SIDE</span>
          <span className="text-right">SIZE</span>
          <span className="text-right">PRICE</span>
        </div>

        {recentOrders.map((order, index) => (
          <div
            key={`${order.id}-${index}`}
            className="grid grid-cols-5 terminal-row"
          >
            <span className="terminal-gray">
              {new Date(order.timestamp).toLocaleTimeString('en-US', {
                hour12: false,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
              })}
            </span>
            <span className="terminal-white">{order.symbol}</span>
            <span className={order.side === 'BUY' ? 'terminal-green' : 'terminal-red'}>
              {order.side}
            </span>
            <span className="text-right terminal-white">{order.size.toLocaleString()}</span>
            <span className="text-right terminal-white">{order.price.toFixed(2)}</span>
          </div>
        ))}

        {recentOrders.length === 0 && (
          <div className="text-center py-8 terminal-gray">
            NO-ORDERS
          </div>
        )}
      </div>

      <div className="terminal-header">
        <div className="flex justify-between">
          <span>TOT:{orders.length}</span>
          <span className="terminal-green">BUY:{orders.filter(o => o.side === 'BUY').length}</span>
          <span className="terminal-red">SELL:{orders.filter(o => o.side === 'SELL').length}</span>
        </div>
      </div>
    </div>
  );
};

export default OrderFlow;