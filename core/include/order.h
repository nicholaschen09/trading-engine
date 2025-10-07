#pragma once
#include <chrono>
#include <string>
#include <atomic>

namespace trading {

enum class OrderSide { BUY, SELL };
enum class OrderType { MARKET, LIMIT, STOP, STOP_LIMIT };
enum class OrderStatus {
    NEW,
    PARTIALLY_FILLED,
    FILLED,
    CANCELLED,
    REJECTED
};

struct Order {
    uint64_t order_id;
    std::string symbol;
    OrderSide side;
    OrderType type;
    double price;
    double quantity;
    double filled_quantity;
    OrderStatus status;
    std::chrono::nanoseconds timestamp;

    Order() : filled_quantity(0), status(OrderStatus::NEW) {}

    inline bool is_complete() const {
        return status == OrderStatus::FILLED ||
               status == OrderStatus::CANCELLED ||
               status == OrderStatus::REJECTED;
    }

    inline double remaining_quantity() const {
        return quantity - filled_quantity;
    }
};

class OrderManager {
public:
    OrderManager();
    ~OrderManager();

    uint64_t submit_order(const Order& order);
    bool cancel_order(uint64_t order_id);
    void update_order_status(uint64_t order_id, OrderStatus status);
    const Order* get_order(uint64_t order_id) const;

private:
    std::atomic<uint64_t> next_order_id_;
    class Impl;
    std::unique_ptr<Impl> impl_;
};

} // namespace trading