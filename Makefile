.PHONY: all build clean test run-api run-engine docker-up docker-down check-deps

all: build

# Check for required build tools
check-deps:
	@echo "Checking build dependencies..."
	@command -v cmake >/dev/null 2>&1 || { echo "❌ CMake not found. Install with: brew install cmake"; exit 1; }
	@command -v cargo >/dev/null 2>&1 || { echo "❌ Rust/Cargo not found. Install from: https://rustup.rs"; exit 1; }
	@command -v go >/dev/null 2>&1 || { echo "❌ Go not found. Install with: brew install go"; exit 1; }
	@echo "✅ All build tools found"

# Use Docker build if local tools are missing
build-docker:
	@echo "Building with Docker (no local tools required)..."
	@docker build -t trading-engine .
	@echo "✅ Docker build complete. Run with: docker run -p 8080:8080 trading-engine"

# Local build (requires tools)
build-local: check-deps build-core build-risk build-api

build:
	@command -v cmake >/dev/null 2>&1 && make build-local || make build-docker

build-core:
	@echo "Building C++ core engine..."
	@mkdir -p build
	@cd build && cmake ../core && make -j$$(sysctl -n hw.ncpu)

build-risk:
	@echo "Building Rust risk engine..."
	@cd risk && cargo build --release

build-api:
	@echo "Building Go API server..."
	@cd api && go build -o ../build/api-server ./...

test: test-core test-risk test-strategies

test-core:
	@echo "Testing C++ core..."
	@cd build && ctest

test-risk:
	@echo "Testing Rust risk engine..."
	@cd risk && cargo test

test-strategies:
	@echo "Testing Python strategies..."
	@python -m pytest strategies/tests

run-api:
	@echo "Starting API server..."
	@./build/api-server

run-engine:
	@echo "Starting trading engine..."
	@./build/trading-engine

install-deps:
	@echo "Installing dependencies..."
	@pip install -r requirements.txt
	@cd api && go mod download
	@cd risk && cargo fetch

docker-up:
	@echo "Starting Docker services..."
	@docker-compose up -d

docker-down:
	@echo "Stopping Docker services..."
	@docker-compose down

monitor:
	@echo "Opening monitoring dashboard..."
	@open http://localhost:3000

clean:
	@echo "Cleaning build artifacts..."
	@rm -rf build
	@cd risk && cargo clean
	@find . -type d -name "__pycache__" -exec rm -rf {} +
	@find . -type f -name "*.pyc" -delete

benchmark:
	@echo "Running performance benchmarks..."
	@./scripts/benchmark.sh

deploy-dev:
	@echo "Deploying to development environment..."
	@./scripts/deploy.sh dev

deploy-prod:
	@echo "Deploying to production environment..."
	@./scripts/deploy.sh prod