# Quick Start Guide

## Prerequisites

- C++ compiler (GCC 11+ or Clang 14+)
- Rust 1.70+
- Go 1.21+
- Python 3.10+
- Docker & Docker Compose
- CMake 3.20+

## Installation

1. **Clone and install dependencies:**
```bash
make install-deps
```

2. **Start infrastructure services:**
```bash
make docker-up
```

3. **Build all components:**
```bash
make build
```

## Running the System

### Start the trading engine:
```bash
make run-engine
```

### Start the API server:
```bash
make run-api
```

### Monitor system performance:
```bash
make monitor
```

## Testing Your Setup

### WebSocket connection test:
```python
import asyncio
import websockets
import json

async def test_connection():
    uri = "ws://localhost:8080/ws"
    async with websockets.connect(uri) as websocket:
        # Subscribe to market data
        await websocket.send(json.dumps({
            "type": "subscribe",
            "symbol": "BTC-USD"
        }))

        # Receive data
        data = await websocket.recv()
        print(f"Received: {data}")

asyncio.run(test_connection())
```

### Submit a test order:
```bash
curl -X POST http://localhost:8080/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "symbol": "BTC-USD",
    "side": "buy",
    "quantity": 0.1,
    "type": "limit",
    "price": 50000
  }'
```

## Configuration

Edit `config/config.yaml` to customize:
- Market data sources
- Risk limits
- Strategy parameters
- Database connections

## Performance Tuning

### Linux kernel optimization:
```bash
# Increase network buffers
sudo sysctl -w net.core.rmem_max=134217728
sudo sysctl -w net.core.wmem_max=134217728

# Disable CPU frequency scaling
sudo cpupower frequency-set -g performance

# Pin processes to specific cores
taskset -c 0-3 ./build/trading-engine
```

### Network optimization:
- Consider kernel bypass (DPDK/Onload)
- Use SR-IOV for network virtualization
- Implement TCP_NODELAY for low latency

## Development Workflow

1. **Make changes to code**
2. **Run tests:** `make test`
3. **Build:** `make build`
4. **Deploy to dev:** `make deploy-dev`

## Troubleshooting

### Check service health:
```bash
docker-compose ps
```

### View logs:
```bash
docker-compose logs -f [service_name]
```

### Reset everything:
```bash
make clean
make docker-down
docker volume prune
```

## Next Steps

- Implement your custom strategies in `strategies/`
- Add exchange connectors in `data/feed/`
- Configure risk parameters
- Set up monitoring alerts
- Run backtests on historical data