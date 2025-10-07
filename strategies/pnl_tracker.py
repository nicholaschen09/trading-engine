import pandas as pd
import numpy as np
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple
from datetime import datetime
import json

@dataclass
class Trade:
    symbol: str
    side: str  # 'buy' or 'sell'
    quantity: float
    price: float
    timestamp: datetime
    fees: float = 0.0
    trade_id: Optional[str] = None

@dataclass
class Position:
    symbol: str
    quantity: float = 0.0
    avg_price: float = 0.0
    realized_pnl: float = 0.0
    unrealized_pnl: float = 0.0
    total_fees: float = 0.0
    trades: List[Trade] = field(default_factory=list)

    def update(self, trade: Trade, current_price: float):
        old_quantity = self.quantity
        old_avg_price = self.avg_price

        if trade.side.lower() == 'buy':
            new_quantity = old_quantity + trade.quantity
            if new_quantity != 0:
                self.avg_price = (old_quantity * old_avg_price + trade.quantity * trade.price) / new_quantity
            self.quantity = new_quantity
        else:  # sell
            self.quantity = old_quantity - trade.quantity
            if old_quantity > 0:
                self.realized_pnl += trade.quantity * (trade.price - old_avg_price)

        self.total_fees += trade.fees
        self.trades.append(trade)
        self.update_unrealized_pnl(current_price)

    def update_unrealized_pnl(self, current_price: float):
        if self.quantity != 0:
            self.unrealized_pnl = self.quantity * (current_price - self.avg_price)
        else:
            self.unrealized_pnl = 0.0

    def total_pnl(self) -> float:
        return self.realized_pnl + self.unrealized_pnl - self.total_fees

class PnLTracker:
    def __init__(self):
        self.positions: Dict[str, Position] = {}
        self.trade_history: List[Trade] = []
        self.daily_pnl: Dict[str, float] = {}
        self.current_prices: Dict[str, float] = {}

    def record_trade(self, trade: Trade):
        self.trade_history.append(trade)

        if trade.symbol not in self.positions:
            self.positions[trade.symbol] = Position(symbol=trade.symbol)

        current_price = self.current_prices.get(trade.symbol, trade.price)
        self.positions[trade.symbol].update(trade, current_price)

        date_key = trade.timestamp.date().isoformat()
        if date_key not in self.daily_pnl:
            self.daily_pnl[date_key] = 0.0
        self.daily_pnl[date_key] += self.positions[trade.symbol].realized_pnl

    def update_market_price(self, symbol: str, price: float):
        self.current_prices[symbol] = price
        if symbol in self.positions:
            self.positions[symbol].update_unrealized_pnl(price)

    def get_position(self, symbol: str) -> Optional[Position]:
        return self.positions.get(symbol)

    def get_total_pnl(self) -> float:
        return sum(pos.total_pnl() for pos in self.positions.values())

    def get_realized_pnl(self) -> float:
        return sum(pos.realized_pnl for pos in self.positions.values())

    def get_unrealized_pnl(self) -> float:
        return sum(pos.unrealized_pnl for pos in self.positions.values())

    def get_portfolio_summary(self) -> Dict:
        return {
            'total_pnl': self.get_total_pnl(),
            'realized_pnl': self.get_realized_pnl(),
            'unrealized_pnl': self.get_unrealized_pnl(),
            'positions': {
                symbol: {
                    'quantity': pos.quantity,
                    'avg_price': pos.avg_price,
                    'current_price': self.current_prices.get(symbol, pos.avg_price),
                    'realized_pnl': pos.realized_pnl,
                    'unrealized_pnl': pos.unrealized_pnl,
                    'total_pnl': pos.total_pnl(),
                    'fees': pos.total_fees
                }
                for symbol, pos in self.positions.items()
            },
            'daily_pnl': self.daily_pnl
        }

    def generate_report(self) -> pd.DataFrame:
        trades_data = []
        for trade in self.trade_history:
            trades_data.append({
                'timestamp': trade.timestamp,
                'symbol': trade.symbol,
                'side': trade.side,
                'quantity': trade.quantity,
                'price': trade.price,
                'fees': trade.fees,
                'trade_id': trade.trade_id
            })

        if not trades_data:
            return pd.DataFrame()

        df = pd.DataFrame(trades_data)
        df['value'] = df['quantity'] * df['price']
        df['cumulative_fees'] = df['fees'].cumsum()

        return df

    def calculate_sharpe_ratio(self, returns: Optional[np.ndarray] = None, risk_free_rate: float = 0.02) -> float:
        if returns is None:
            if not self.daily_pnl:
                return 0.0
            returns = np.array(list(self.daily_pnl.values()))

        if len(returns) < 2:
            return 0.0

        excess_returns = returns - risk_free_rate / 252
        if np.std(excess_returns) == 0:
            return 0.0

        return np.sqrt(252) * np.mean(excess_returns) / np.std(excess_returns)

    def calculate_max_drawdown(self) -> Tuple[float, datetime, datetime]:
        if not self.daily_pnl:
            return 0.0, datetime.now(), datetime.now()

        dates = list(self.daily_pnl.keys())
        values = list(self.daily_pnl.values())
        cumulative = np.cumsum(values)

        if len(cumulative) == 0:
            return 0.0, datetime.now(), datetime.now()

        running_max = np.maximum.accumulate(cumulative)
        drawdown = (cumulative - running_max) / running_max

        max_dd_idx = np.argmin(drawdown)
        max_dd = drawdown[max_dd_idx]

        peak_idx = np.argmax(cumulative[:max_dd_idx + 1])

        return max_dd, dates[peak_idx], dates[max_dd_idx]

    def export_to_json(self, filepath: str):
        summary = self.get_portfolio_summary()
        summary['sharpe_ratio'] = self.calculate_sharpe_ratio()
        max_dd, peak_date, trough_date = self.calculate_max_drawdown()
        summary['max_drawdown'] = {
            'value': max_dd,
            'peak_date': peak_date,
            'trough_date': trough_date
        }

        with open(filepath, 'w') as f:
            json.dump(summary, f, indent=2, default=str)

if __name__ == "__main__":
    tracker = PnLTracker()

    sample_trades = [
        Trade("BTC-USD", "buy", 0.5, 50000, datetime(2024, 1, 1, 9, 0), fees=25),
        Trade("BTC-USD", "buy", 0.3, 51000, datetime(2024, 1, 1, 10, 0), fees=15),
        Trade("BTC-USD", "sell", 0.2, 52000, datetime(2024, 1, 1, 11, 0), fees=10),
        Trade("ETH-USD", "buy", 5, 3000, datetime(2024, 1, 1, 9, 30), fees=15),
    ]

    for trade in sample_trades:
        tracker.record_trade(trade)

    tracker.update_market_price("BTC-USD", 52500)
    tracker.update_market_price("ETH-USD", 3100)

    print(json.dumps(tracker.get_portfolio_summary(), indent=2, default=str))