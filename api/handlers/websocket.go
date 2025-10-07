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
            h.sendMarketData()
        }
    }
}

func (h *Hub) sendMarketData() {
    mockData := WSMessage{
        Type:      OrderBook,
        Symbol:    "BTC-USD",
        Timestamp: time.Now().UnixNano(),
        Data: json.RawMessage(`{
            "bids": [[50000.00, 1.5], [49999.00, 2.0]],
            "asks": [[50001.00, 1.2], [50002.00, 2.5]]
        }`),
    }

    data, err := json.Marshal(mockData)
    if err != nil {
        return
    }

    h.broadcast <- data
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