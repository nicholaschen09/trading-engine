# Multi-stage build for trading engine
FROM rust:1.75 AS rust-builder
WORKDIR /build
COPY risk/ ./risk/
RUN cd risk && cargo build --release

FROM golang:1.21 AS go-builder
WORKDIR /build
COPY api/ ./api/
RUN cd api && go mod download
RUN cd api && go build -o ../bin/api-server .

FROM gcc:13 AS cpp-builder
RUN apt-get update && apt-get install -y cmake
WORKDIR /build
COPY core/ ./core/
RUN mkdir build && cd build && \
    cmake ../core && \
    make -j$(nproc)

FROM python:3.11-slim
RUN apt-get update && apt-get install -y \
    libstdc++6 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy built binaries
COPY --from=rust-builder /build/risk/target/release/risk-engine ./bin/
COPY --from=go-builder /build/bin/api-server ./bin/
COPY --from=cpp-builder /build/build/trading-engine ./bin/

# Copy Python strategies and config
COPY strategies/ ./strategies/
COPY config/ ./config/
COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

ENV PATH="/app/bin:${PATH}"

CMD ["api-server"]