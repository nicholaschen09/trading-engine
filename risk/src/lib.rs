use dashmap::DashMap;
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use std::sync::atomic::{AtomicI64, Ordering};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RiskLimits {
    pub max_position_size: f64,
    pub max_order_size: f64,
    pub max_daily_loss: f64,
    pub max_exposure: f64,
    pub max_orders_per_second: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Position {
    pub symbol: String,
    pub quantity: f64,
    pub avg_price: f64,
    pub realized_pnl: f64,
    pub unrealized_pnl: f64,
}

#[derive(Debug, Clone)]
pub struct OrderRequest {
    pub symbol: String,
    pub side: OrderSide,
    pub quantity: f64,
    pub price: f64,
}

#[derive(Debug, Clone, PartialEq)]
pub enum OrderSide {
    Buy,
    Sell,
}

#[derive(Debug)]
pub enum RiskCheckResult {
    Approved,
    Rejected(String),
}

pub struct RiskEngine {
    limits: RiskLimits,
    positions: Arc<DashMap<String, Position>>,
    daily_pnl: AtomicI64,
    order_count: Arc<DashMap<i64, u32>>,
}

impl RiskEngine {
    pub fn new(limits: RiskLimits) -> Self {
        Self {
            limits,
            positions: Arc::new(DashMap::new()),
            daily_pnl: AtomicI64::new(0),
            order_count: Arc::new(DashMap::new()),
        }
    }

    pub fn check_order(&self, order: &OrderRequest) -> RiskCheckResult {
        if order.quantity > self.limits.max_order_size {
            return RiskCheckResult::Rejected(
                format!("Order size {} exceeds limit {}",
                    order.quantity, self.limits.max_order_size)
            );
        }

        if let Some(position) = self.positions.get(&order.symbol) {
            let new_position = match order.side {
                OrderSide::Buy => position.quantity + order.quantity,
                OrderSide::Sell => position.quantity - order.quantity,
            };

            if new_position.abs() > self.limits.max_position_size {
                return RiskCheckResult::Rejected(
                    format!("Position size {} would exceed limit {}",
                        new_position, self.limits.max_position_size)
                );
            }
        }

        let current_loss = self.daily_pnl.load(Ordering::Relaxed) as f64 / 100.0;
        if current_loss < -self.limits.max_daily_loss {
            return RiskCheckResult::Rejected(
                format!("Daily loss {} exceeds limit {}",
                    current_loss, self.limits.max_daily_loss)
            );
        }

        if !self.check_rate_limit() {
            return RiskCheckResult::Rejected(
                "Order rate limit exceeded".to_string()
            );
        }

        RiskCheckResult::Approved
    }

    pub fn update_position(&self, symbol: String, quantity: f64, price: f64) {
        self.positions.entry(symbol.clone())
            .and_modify(|p| {
                let old_value = p.quantity * p.avg_price;
                let new_value = quantity * price;
                p.avg_price = (old_value + new_value) / (p.quantity + quantity);
                p.quantity += quantity;
            })
            .or_insert(Position {
                symbol,
                quantity,
                avg_price: price,
                realized_pnl: 0.0,
                unrealized_pnl: 0.0,
            });
    }

    pub fn update_pnl(&self, realized: f64) {
        self.daily_pnl.fetch_add((realized * 100.0) as i64, Ordering::Relaxed);
    }

    pub fn get_total_exposure(&self) -> f64 {
        self.positions.iter()
            .map(|entry| entry.quantity.abs() * entry.avg_price)
            .sum()
    }

    fn check_rate_limit(&self) -> bool {
        let current_second = chrono::Utc::now().timestamp();
        let mut count = self.order_count.entry(current_second).or_insert(0);
        *count += 1;
        *count <= self.limits.max_orders_per_second
    }

    pub fn reset_daily_stats(&self) {
        self.daily_pnl.store(0, Ordering::Relaxed);
        self.order_count.clear();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_order_size_check() {
        let limits = RiskLimits {
            max_position_size: 1000.0,
            max_order_size: 100.0,
            max_daily_loss: 10000.0,
            max_exposure: 100000.0,
            max_orders_per_second: 10,
        };

        let engine = RiskEngine::new(limits);

        let order = OrderRequest {
            symbol: "BTC-USD".to_string(),
            side: OrderSide::Buy,
            quantity: 150.0,
            price: 50000.0,
        };

        match engine.check_order(&order) {
            RiskCheckResult::Rejected(msg) => {
                assert!(msg.contains("exceeds limit"));
            }
            _ => panic!("Should have rejected order"),
        }
    }
}