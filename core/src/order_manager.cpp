#include "../include/order.h"
#include <unordered_map>
#include <mutex>

namespace trading {

class OrderManager::Impl {
public:
    std::unordered_map<uint64_t, Order> orders;
    mutable std::mutex mutex;
};

OrderManager::OrderManager()
    : next_order_id_(1), impl_(std::make_unique<Impl>()) {}

OrderManager::~OrderManager() = default;

uint64_t OrderManager::submit_order(const Order& order) {
    std::lock_guard<std::mutex> lock(impl_->mutex);
    uint64_t id = next_order_id_.fetch_add(1);

    Order new_order = order;
    new_order.order_id = id;
    new_order.timestamp = std::chrono::high_resolution_clock::now().time_since_epoch();

    impl_->orders[id] = new_order;
    return id;
}

bool OrderManager::cancel_order(uint64_t order_id) {
    std::lock_guard<std::mutex> lock(impl_->mutex);

    auto it = impl_->orders.find(order_id);
    if (it != impl_->orders.end() && !it->second.is_complete()) {
        it->second.status = OrderStatus::CANCELLED;
        return true;
    }
    return false;
}

void OrderManager::update_order_status(uint64_t order_id, OrderStatus status) {
    std::lock_guard<std::mutex> lock(impl_->mutex);

    auto it = impl_->orders.find(order_id);
    if (it != impl_->orders.end()) {
        it->second.status = status;
    }
}

const Order* OrderManager::get_order(uint64_t order_id) const {
    std::lock_guard<std::mutex> lock(impl_->mutex);

    auto it = impl_->orders.find(order_id);
    if (it != impl_->orders.end()) {
        return &it->second;
    }
    return nullptr;
}

} // namespace trading