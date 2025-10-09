# High-Frequency Trading Engine

A low-latency trading engine optimized for cryptocurrency and prediction markets with real-time market data integration.

## Architecture Overview

### Core Components

1. **Market Data Gateway**
   - Real-time cryptocurrency prices from CoinGecko API
   - WebSocket/FIX connectivity to exchanges
   - Normalized data format
   - Sub-microsecond processing
   - Automatic price updates every 10 seconds

2. **Execution Engine**
   - Smart order routing
   - Order type support (limit, market, stop)
   - Fill management
   - Real price-based order generation

3. **Risk Management**
   - Pre-trade risk checks
   - Position limits
   - Real-time P&L monitoring based on live market prices

4. **Strategy Framework**
   - Signal generation
   - Alpha models
   - Portfolio optimization

5. **Real-Time Dashboard**
   - Terminal-style trading interface
   - Live order flow visualization
   - Real-time P&L charts
   - Position heatmaps with current market values
   - Latency metrics monitoring
   - Strategy performance tracking

## Performance Targets

- Market data to signal: < 10μs
- Signal to order: < 5μs
- Round-trip latency: < 50μs
- Throughput: 1M+ messages/sec

## Technology Stack

- **C++** - Core execution engine
- **Rust** - Risk management module
- **Python** - Trading strategies
- **Go** - REST/WebSocket APIs with real-time data streaming
- **React** - Real-time trading dashboard
- **Kafka** - Message streaming
- **TimescaleDB** - Time-series data storage
- **CoinGecko API** - Live cryptocurrency market data

## Project Structure

```
trading-engine/
├── core/               # C++ execution engine
├── risk/              # Rust risk management
├── strategies/        # Python trading strategies
├── api/              # Go REST/WebSocket APIs with live market data
├── dashboard/         # React real-time trading terminal
├── data/             # Market data handlers
├── backtest/         # Backtesting framework
├── monitoring/       # Metrics and alerting
└── config/           # Configuration files
```

## Quick Start

### 1. Start Infrastructure Services

```bash
make docker-up
# or
docker-compose up -d
```

This starts TimescaleDB, Redis, Kafka, Prometheus, and Grafana.

### 2. Build Components (requires build tools)

**Note:** Building requires CMake, Cargo (Rust), and Go installed locally.

If you have the tools installed:
```bash
make build
```

Otherwise, use Docker for building (recommended):
```bash
docker build -t trading-engine .
```

### 3. Start Trading Dashboard

```bash
cd dashboard
npm install
npm run dev
```

Access at http://localhost:5173

### 4. Start API Server

```bash
cd api
go run main.go
```

The API server will:
- Fetch real-time cryptocurrency prices from CoinGecko
- Stream live trading data via WebSocket
- Update prices every 10 seconds

### 5. Access Services

- **Trading Dashboard**: http://localhost:5173 (Real-time terminal UI)
- **API WebSocket**: ws://localhost:8080/ws
- **Grafana Dashboard**: http://localhost:3000 (admin/admin)
- **Prometheus**: http://localhost:9090
- **API Server**: http://localhost:8080

## Market Data Integration

The system integrates with **CoinGecko API** for real-time cryptocurrency prices:

- **Supported Assets**: BTC, ETH, SOL, MATIC
- **Update Frequency**: Every 10 seconds
- **Data Used**:
  - Order generation with real market prices
  - Position valuation and P&L calculation
  - Real-time portfolio exposure tracking

## Dashboard Features

The terminal-style dashboard provides:

- **Order Flow**: Real-time order execution feed
- **P&L Chart**: Live profit/loss visualization
- **Position Heatmap**: Current market exposure by asset
- **Latency Metrics**: System performance monitoring
- **Strategy Status**: Algorithm performance tracking

For detailed setup instructions, see [QUICKSTART.md](./QUICKSTART.md)