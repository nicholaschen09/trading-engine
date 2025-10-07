mod lib;

use lib::{RiskEngine, RiskLimits, OrderRequest, OrderSide, RiskCheckResult};
use std::thread;
use std::time::Duration;

fn main() {
    println!("Risk Engine v1.0 starting...");

    let limits = RiskLimits {
        max_position_size: 10000.0,
        max_order_size: 1000.0,
        max_daily_loss: 50000.0,
        max_exposure: 1000000.0,
        max_orders_per_second: 100,
    };

    let engine = RiskEngine::new(limits);

    println!("Risk limits configured:");
    println!("  Max position size: 10,000");
    println!("  Max order size: 1,000");
    println!("  Max daily loss: $50,000");
    println!("  Max orders/second: 100");

    // Example risk check
    let test_order = OrderRequest {
        symbol: "BTC-USD".to_string(),
        side: OrderSide::Buy,
        quantity: 100.0,
        price: 50000.0,
    };

    match engine.check_order(&test_order) {
        RiskCheckResult::Approved => println!("✅ Test order approved"),
        RiskCheckResult::Rejected(reason) => println!("❌ Test order rejected: {}", reason),
    }

    println!("Risk engine ready for incoming orders...");

    // Keep the engine running
    loop {
        thread::sleep(Duration::from_secs(1));
    }
}