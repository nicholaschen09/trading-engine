#pragma once
#include <vector>
#include <functional>
#include <chrono>
#include "order.h"

namespace trading {

struct PriceLevel {
    double price;
    double quantity;
    int order_count;
};

struct OrderBook {
    std::string symbol;
    std::chrono::nanoseconds timestamp;
    std::vector<PriceLevel> bids;
    std::vector<PriceLevel> asks;

    inline double best_bid() const {
        return bids.empty() ? 0.0 : bids[0].price;
    }

    inline double best_ask() const {
        return asks.empty() ? 0.0 : asks[0].price;
    }

    inline double mid_price() const {
        return (best_bid() + best_ask()) / 2.0;
    }

    inline double spread() const {
        return best_ask() - best_bid();
    }
};

struct Trade {
    std::string symbol;
    double price;
    double quantity;
    OrderSide side;
    std::chrono::nanoseconds timestamp;
};

using OrderBookCallback = std::function<void(const OrderBook&)>;
using TradeCallback = std::function<void(const Trade&)>;

class MarketDataFeed {
public:
    virtual ~MarketDataFeed() = default;

    virtual void connect() = 0;
    virtual void disconnect() = 0;
    virtual void subscribe(const std::string& symbol) = 0;
    virtual void unsubscribe(const std::string& symbol) = 0;

    void register_orderbook_callback(OrderBookCallback cb) {
        orderbook_callback_ = cb;
    }

    void register_trade_callback(TradeCallback cb) {
        trade_callback_ = cb;
    }

protected:
    OrderBookCallback orderbook_callback_;
    TradeCallback trade_callback_;
};

} // namespace trading