#include <iostream>
#include <thread>
#include <chrono>
#include <signal.h>
#include <atomic>
#include "../include/execution_engine.h"
#include "../include/market_data.h"

std::atomic<bool> running{true};

void signal_handler(int signal) {
    if (signal == SIGINT || signal == SIGTERM) {
        std::cout << "Shutting down trading engine..." << std::endl;
        running = false;
    }
}

int main() {
    signal(SIGINT, signal_handler);
    signal(SIGTERM, signal_handler);

    std::cout << "Trading Engine v1.0 starting..." << std::endl;
    std::cout << "Target latency: <10μs" << std::endl;
    std::cout << "Press Ctrl+C to stop" << std::endl;

    trading::ExecutionEngine engine;
    engine.set_latency_target_us(10);
    engine.start();

    // Main event loop
    while (running) {
        std::this_thread::sleep_for(std::chrono::milliseconds(100));
    }

    engine.stop();
    std::cout << "Trading engine stopped." << std::endl;

    return 0;
}