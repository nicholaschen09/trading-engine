package handlers

import (
    "context"
    "encoding/json"
    "net/http"
    "sync"
    "time"

    "github.com/gorilla/websocket"
    "github.com/rs/zerolog/log"
)

type MessageType string

const (
    Subscribe   MessageType = "subscribe"
    Unsubscribe MessageType = "unsubscribe"
    OrderBook   MessageType = "orderbook"
    Trade       MessageType = "trade"
    Order       MessageType = "order"
    Fill        MessageType = "fill"
    PnL         MessageType = "pnl"
    Position    MessageType = "position"
    Metrics     MessageType = "metrics"
    Strategy    MessageType = "strategy"
)

type WSMessage struct {
    Type      MessageType     `json:"type"`
    Symbol    string          `json:"symbol,omitempty"`
    Data      json.RawMessage `json:"data,omitempty"`
    Timestamp int64           `json:"timestamp"`
}

type OrderBookData struct {
    Bids [][2]float64 `json:"bids"`
    Asks [][2]float64 `json:"asks"`
}

type TradeData struct {
    Price    float64 `json:"price"`
    Quantity float64 `json:"quantity"`
    Side     string  `json:"side"`
}

type OrderData struct {
    ID       string  `json:"id"`
    Symbol   string  `json:"symbol"`
    Side     string  `json:"side"`
    Size     float64 `json:"size"`
    Price    float64 `json:"price"`
    Timestamp int64  `json:"timestamp"`
}

type PnLData struct {
    Timestamp int64   `json:"timestamp"`
    Value     float64 `json:"value"`
}

type PositionData struct {
    Symbol    string  `json:"symbol"`
    Exposure  float64 `json:"exposure"`
    Quantity  float64 `json:"quantity"`
    AvgPrice  float64 `json:"avgPrice"`
    PnL       float64 `json:"pnl"`
}

type MetricsData struct {
    MarketDataLatency float64 `json:"marketDataLatency"`
    SignalLatency     float64 `json:"signalLatency"`
    ExecutionLatency  float64 `json:"executionLatency"`
    RoundTripLatency  float64 `json:"roundTripLatency"`
    Throughput        float64 `json:"throughput"`
    OrdersPerSecond   int     `json:"ordersPerSecond"`
}

type StrategyData struct {
    ID          string  `json:"id"`
    Name        string  `json:"name"`
    Status      string  `json:"status"`
    SignalCount int     `json:"signalCount"`
    WinRate     float64 `json:"winRate"`
    PnL         float64 `json:"pnl"`
    SharpeRatio float64 `json:"sharpeRatio"`
    LastSignal  *struct {
        Side      string `json:"side"`
        Symbol    string `json:"symbol"`
        Timestamp int64  `json:"timestamp"`
    } `json:"lastSignal"`
}

type Client struct {
    conn         *websocket.Conn
    send         chan []byte
    subscriptions map[string]bool
    mu           sync.RWMutex
}

type Hub struct {
    clients    map[*Client]bool
    broadcast  chan []byte
    register   chan *Client
    unregister chan *Client
    mu         sync.RWMutex
}

var upgrader = websocket.Upgrader{
    ReadBufferSize:  1024,
    WriteBufferSize: 1024,
    CheckOrigin: func(r *http.Request) bool {
        return true
    },
}

func NewHub() *Hub {
    return &Hub{
        clients:    make(map[*Client]bool),
        broadcast:  make(chan []byte, 256),
        register:   make(chan *Client),
        unregister: make(chan *Client),
    }
}

func (h *Hub) Run(ctx context.Context) {
    ticker := time.NewTicker(time.Millisecond * 100)
    defer ticker.Stop()

    for {
        select {
        case <-ctx.Done():
            return

        case client := <-h.register:
            h.mu.Lock()
            h.clients[client] = true
            h.mu.Unlock()
            log.Info().Msg("Client connected")

        case client := <-h.unregister:
            h.mu.Lock()
            if _, ok := h.clients[client]; ok {
                delete(h.clients, client)
                close(client.send)
            }
            h.mu.Unlock()
            log.Info().Msg("Client disconnected")

        case message := <-h.broadcast:
            h.mu.RLock()
            for client := range h.clients {
                select {
                case client.send <- message:
                default:
                    close(client.send)
                    delete(h.clients, client)
                }
            }
            h.mu.RUnlock()

        case <-ticker.C:
            h.sendTradingData()
        }
    }
}

func (h *Hub) sendTradingData() {
    now := time.Now()

    // Send different types of data in rotation
    switch now.Second() % 5 {
    case 0:
        h.sendOrderData()
    case 1:
        h.sendPnLData()
    case 2:
        h.sendPositionData()
    case 3:
        h.sendMetricsData()
    case 4:
        h.sendStrategyData()
    }
}

func (h *Hub) sendOrderData() {
    symbols := []string{"BTC-USD", "ETH-USD", "SOL-USD", "MATIC-USD"}
    sides := []string{"BUY", "SELL"}

    orderData := OrderData{
        ID:       generateOrderID(),
        Symbol:   symbols[time.Now().Second()%len(symbols)],
        Side:     sides[time.Now().Second()%len(sides)],
        Size:     float64(100 + (time.Now().UnixNano()%900)),
        Price:    50000.0 + float64((time.Now().UnixNano()%1000)-500),
        Timestamp: time.Now().UnixMilli(),
    }

    data, _ := json.Marshal(orderData)
    message := WSMessage{
        Type:      Order,
        Timestamp: time.Now().UnixNano(),
        Data:      data,
    }

    if msgBytes, err := json.Marshal(message); err == nil {
        log.Info().Str("type", "order").Str("data", string(msgBytes)).Msg("Broadcasting order")
        h.broadcast <- msgBytes
    }
}

func (h *Hub) sendPnLData() {
    static := struct{ lastPnL float64 }{100000.0}
    change := float64((time.Now().UnixNano()%2000)-1000) * 10
    static.lastPnL += change

    pnlData := PnLData{
        Timestamp: time.Now().UnixMilli(),
        Value:     static.lastPnL,
    }

    data, _ := json.Marshal(pnlData)
    message := WSMessage{
        Type:      PnL,
        Timestamp: time.Now().UnixNano(),
        Data:      data,
    }

    if msgBytes, err := json.Marshal(message); err == nil {
        h.broadcast <- msgBytes
    }
}

func (h *Hub) sendPositionData() {
    positions := []PositionData{
        {Symbol: "BTC-USD", Exposure: 150000, Quantity: 3, AvgPrice: 50000, PnL: 2500 + float64((time.Now().Second()%100)-50)*10},
        {Symbol: "ETH-USD", Exposure: -80000, Quantity: -40, AvgPrice: 2000, PnL: -1200 + float64((time.Now().Second()%50)-25)*5},
        {Symbol: "SOL-USD", Exposure: 25000, Quantity: 500, AvgPrice: 50, PnL: 800 + float64((time.Now().Second()%30)-15)*3},
        {Symbol: "MATIC-USD", Exposure: 12000, Quantity: 10000, AvgPrice: 1.2, PnL: 150 + float64((time.Now().Second()%20)-10)*2},
    }

    data, _ := json.Marshal(positions)
    message := WSMessage{
        Type:      Position,
        Timestamp: time.Now().UnixNano(),
        Data:      data,
    }

    if msgBytes, err := json.Marshal(message); err == nil {
        h.broadcast <- msgBytes
    }
}

func (h *Hub) sendMetricsData() {
    metricsData := MetricsData{
        MarketDataLatency: 5.0 + float64(time.Now().UnixNano()%10),
        SignalLatency:     2.0 + float64(time.Now().UnixNano()%6),
        ExecutionLatency:  15.0 + float64(time.Now().UnixNano()%10),
        RoundTripLatency:  25.0 + float64(time.Now().UnixNano()%25),
        Throughput:        1000000 + float64(time.Now().UnixNano()%500000),
        OrdersPerSecond:   800 + int(time.Now().UnixNano()%200),
    }

    data, _ := json.Marshal(metricsData)
    message := WSMessage{
        Type:      Metrics,
        Timestamp: time.Now().UnixNano(),
        Data:      data,
    }

    if msgBytes, err := json.Marshal(message); err == nil {
        h.broadcast <- msgBytes
    }
}

func (h *Hub) sendStrategyData() {
    strategies := []StrategyData{
        {
            ID:          "1",
            Name:        "Momentum Alpha",
            Status:      "running",
            SignalCount: 245,
            WinRate:     58.3,
            PnL:         125000 + float64((time.Now().Second()%100)-50)*100,
            SharpeRatio: 2.4,
            LastSignal:  &struct {
                Side      string `json:"side"`
                Symbol    string `json:"symbol"`
                Timestamp int64  `json:"timestamp"`
            }{"BUY", "BTC-USD", time.Now().UnixMilli() - 30000},
        },
        {
            ID:          "2",
            Name:        "Mean Reversion",
            Status:      "running",
            SignalCount: 189,
            WinRate:     52.1,
            PnL:         45000 + float64((time.Now().Second()%50)-25)*50,
            SharpeRatio: 1.8,
            LastSignal:  &struct {
                Side      string `json:"side"`
                Symbol    string `json:"symbol"`
                Timestamp int64  `json:"timestamp"`
            }{"SELL", "ETH-USD", time.Now().UnixMilli() - 60000},
        },
        {
            ID:          "3",
            Name:        "Arbitrage Bot",
            Status:      "stopped",
            SignalCount: 412,
            WinRate:     71.2,
            PnL:         89000,
            SharpeRatio: 3.1,
            LastSignal:  nil,
        },
    }

    data, _ := json.Marshal(strategies)
    message := WSMessage{
        Type:      Strategy,
        Timestamp: time.Now().UnixNano(),
        Data:      data,
    }

    if msgBytes, err := json.Marshal(message); err == nil {
        h.broadcast <- msgBytes
    }
}

func generateOrderID() string {
    return time.Now().Format("20060102150405") + "-" + string(rune(65+time.Now().UnixNano()%26))
}

func (h *Hub) HandleWebSocket(w http.ResponseWriter, r *http.Request) {
    conn, err := upgrader.Upgrade(w, r, nil)
    if err != nil {
        log.Error().Err(err).Msg("Failed to upgrade connection")
        return
    }

    client := &Client{
        conn:          conn,
        send:          make(chan []byte, 256),
        subscriptions: make(map[string]bool),
    }

    h.register <- client

    go client.writePump()
    go client.readPump(h)
}

func (c *Client) readPump(hub *Hub) {
    defer func() {
        hub.unregister <- c
        c.conn.Close()
    }()

    c.conn.SetReadDeadline(time.Now().Add(60 * time.Second))
    c.conn.SetPongHandler(func(string) error {
        c.conn.SetReadDeadline(time.Now().Add(60 * time.Second))
        return nil
    })

    for {
        var msg WSMessage
        err := c.conn.ReadJSON(&msg)
        if err != nil {
            if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
                log.Error().Err(err).Msg("WebSocket error")
            }
            break
        }

        c.handleMessage(msg)
    }
}

func (c *Client) writePump() {
    ticker := time.NewTicker(54 * time.Second)
    defer func() {
        ticker.Stop()
        c.conn.Close()
    }()

    for {
        select {
        case message, ok := <-c.send:
            c.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
            if !ok {
                c.conn.WriteMessage(websocket.CloseMessage, []byte{})
                return
            }

            c.conn.WriteMessage(websocket.TextMessage, message)

        case <-ticker.C:
            c.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
            if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
                return
            }
        }
    }
}

func (c *Client) handleMessage(msg WSMessage) {
    switch msg.Type {
    case Subscribe:
        c.mu.Lock()
        c.subscriptions[msg.Symbol] = true
        c.mu.Unlock()
        log.Info().Str("symbol", msg.Symbol).Msg("Client subscribed")

    case Unsubscribe:
        c.mu.Lock()
        delete(c.subscriptions, msg.Symbol)
        c.mu.Unlock()
        log.Info().Str("symbol", msg.Symbol).Msg("Client unsubscribed")

    case Order:
        log.Info().Msg("Received order")
    }
}