from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import List, Optional, Dict, Any
from enum import Enum
import numpy as np

class Side(Enum):
    BUY = "BUY"
    SELL = "SELL"

class OrderType(Enum):
    MARKET = "MARKET"
    LIMIT = "LIMIT"
    STOP = "STOP"

@dataclass
class Signal:
    symbol: str
    side: Side
    size: float
    confidence: float
    price: Optional[float] = None
    timestamp: float = 0

@dataclass
class MarketData:
    symbol: str
    bid: float
    ask: float
    bid_size: float
    ask_size: float
    last_price: float
    volume: float
    timestamp: float

class BaseStrategy(ABC):
    def __init__(self, symbols: List[str], params: Dict[str, Any]):
        self.symbols = symbols
        self.params = params
        self.position = {s: 0 for s in symbols}
        self.pnl = {s: 0.0 for s in symbols}

    @abstractmethod
    def on_market_data(self, data: MarketData) -> Optional[Signal]:
        pass

    @abstractmethod
    def calculate_signal(self, symbol: str) -> Optional[Signal]:
        pass

    def update_position(self, symbol: str, quantity: float, price: float):
        old_position = self.position[symbol]
        self.position[symbol] += quantity

        if old_position * quantity < 0:
            realized_pnl = abs(min(old_position, -quantity)) * price
            self.pnl[symbol] += realized_pnl

    def get_position(self, symbol: str) -> float:
        return self.position.get(symbol, 0)

    def get_total_pnl(self) -> float:
        return sum(self.pnl.values())

class MomentumStrategy(BaseStrategy):
    def __init__(self, symbols: List[str], params: Dict[str, Any]):
        super().__init__(symbols, params)
        self.lookback = params.get('lookback', 20)
        self.threshold = params.get('threshold', 0.02)
        self.price_history = {s: [] for s in symbols}

    def on_market_data(self, data: MarketData) -> Optional[Signal]:
        symbol = data.symbol
        if symbol not in self.symbols:
            return None

        self.price_history[symbol].append(data.last_price)
        if len(self.price_history[symbol]) > self.lookback:
            self.price_history[symbol].pop(0)

        return self.calculate_signal(symbol)

    def calculate_signal(self, symbol: str) -> Optional[Signal]:
        prices = self.price_history[symbol]
        if len(prices) < self.lookback:
            return None

        returns = np.diff(prices) / prices[:-1]
        momentum = np.mean(returns)

        if abs(momentum) > self.threshold:
            side = Side.BUY if momentum > 0 else Side.SELL
            confidence = min(abs(momentum) / self.threshold, 1.0)

            return Signal(
                symbol=symbol,
                side=side,
                size=100 * confidence,
                confidence=confidence
            )

        return None