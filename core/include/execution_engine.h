#pragma once
#include "order.h"
#include "market_data.h"
#include <queue>
#include <mutex>
#include <condition_variable>
#include <thread>
#include <atomic>
#include <map>
#include <memory>
#include <chrono>

namespace trading {

class ExecutionEngine {
public:
    ExecutionEngine();
    ~ExecutionEngine();

    void start();
    void stop();

    void process_order(const Order& order);
    void on_market_data(const OrderBook& book);
    void on_trade(const Trade& trade);

    void set_latency_target_us(uint32_t target) {
        latency_target_us_ = target;
    }

private:
    struct OrderEvent {
        Order order;
        std::chrono::high_resolution_clock::time_point received_time;
    };

    void process_loop();
    void execute_order(const OrderEvent& event);
    bool check_risk_limits(const Order& order);
    void route_order(const Order& order);

    std::queue<OrderEvent> order_queue_;
    std::mutex queue_mutex_;
    std::condition_variable queue_cv_;
    std::thread processing_thread_;
    std::atomic<bool> running_;

    uint32_t latency_target_us_ = 10;
    OrderManager order_manager_;

    struct MarketCache {
        std::map<std::string, OrderBook> orderbooks;
        std::mutex mutex;
    } market_cache_;
};

} // namespace trading