#include "../include/execution_engine.h"
#include <iostream>

namespace trading
{

    ExecutionEngine::ExecutionEngine() : running_(false) {}

    ExecutionEngine::~ExecutionEngine()
    {
        stop();
    }

    void ExecutionEngine::start()
    {
        if (running_)
            return;

        running_ = true;
        processing_thread_ = std::thread(&ExecutionEngine::process_loop, this);
        std::cout << "Execution engine started" << std::endl;
    }

    void ExecutionEngine::stop()
    {
        if (!running_)
            return;

        running_ = false;
        queue_cv_.notify_all();

        if (processing_thread_.joinable())
        {
            processing_thread_.join();
        }
        std::cout << "Execution engine stopped" << std::endl;
    }

    void ExecutionEngine::process_order(const Order &order)
    {
        {
            std::lock_guard<std::mutex> lock(queue_mutex_);
            order_queue_.push({order, std::chrono::high_resolution_clock::now()});
        }
        queue_cv_.notify_one();
    }

    void ExecutionEngine::process_loop()
    {
        while (running_)
        {
            std::unique_lock<std::mutex> lock(queue_mutex_);
            queue_cv_.wait(lock, [this]
                           { return !order_queue_.empty() || !running_; });

            if (!running_)
                break;

            if (!order_queue_.empty())
            {
                auto event = order_queue_.front();
                order_queue_.pop();
                lock.unlock();

                execute_order(event);
            }
        }
    }

    void ExecutionEngine::execute_order(const OrderEvent &event)
    {
        auto now = std::chrono::high_resolution_clock::now();
        auto latency = std::chrono::duration_cast<std::chrono::microseconds>(now - event.received_time).count();

        if (latency > latency_target_us_)
        {
            std::cout << "Warning: Latency " << latency << "us exceeds target " << latency_target_us_ << "us" << std::endl;
        }

        if (!check_risk_limits(event.order))
        {
            std::cout << "Order rejected by risk check" << std::endl;
            return;
        }

        route_order(event.order);
    }

    bool ExecutionEngine::check_risk_limits(const Order &order)
    {
        // Simple risk check - implement real logic here
        return order.quantity > 0 && order.price > 0;
    }

    void ExecutionEngine::route_order(const Order &order)
    {
        std::cout << "Routing order: " << order.symbol
                  << " " << (order.side == OrderSide::BUY ? "BUY" : "SELL")
                  << " " << order.quantity << "@" << order.price << std::endl;
    }

    void ExecutionEngine::on_market_data(const OrderBook &book)
    {
        std::lock_guard<std::mutex> lock(market_cache_.mutex);
        market_cache_.orderbooks[book.symbol] = book;
    }

    void ExecutionEngine::on_trade(const Trade &trade)
    {
        // Process trade data
    }

} // namespace trading