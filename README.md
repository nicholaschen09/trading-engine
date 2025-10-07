# High-Frequency Trading Engine

A low-latency trading engine optimized for prediction markets.

## Architecture Overview

### Core Components

1. **Market Data Gateway**
   - WebSocket/FIX connectivity to exchanges
   - Normalized data format
   - Sub-microsecond processing

2. **Execution Engine**
   - Smart order routing
   - Order type support (limit, market, stop)
   - Fill management

3. **Risk Management**
   - Pre-trade risk checks
   - Position limits
   - P&L monitoring

4. **Strategy Framework**
   - Signal generation
   - Alpha models
   - Portfolio optimization

## Performance Targets

- Market data to signal: < 10μs
- Signal to order: < 5μs
- Round-trip latency: < 50μs
- Throughput: 1M+ messages/sec

## Technology Stack

- C++ (Core engine)
- Rust (Risk module)
- Python (Strategies)
- Go (APIs)
- Kafka (Messaging)
- TimescaleDB (Time-series)

## Project Structure

```
trading-engine/
├── core/               # C++ execution engine
├── risk/              # Rust risk management
├── strategies/        # Python trading strategies
├── api/              # Go REST/WebSocket APIs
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

### 3. Access Services

- **Grafana Dashboard**: http://localhost:3000 (admin/admin)
- **Prometheus**: http://localhost:9090
- **API Server**: http://localhost:8080

For detailed setup instructions, see [QUICKSTART.md](./QUICKSTART.md)