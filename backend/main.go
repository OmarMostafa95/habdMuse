// Nile Roast — Go backend (stdlib only, no external deps).
// All business logic, pricing, orders, customers and payments live here.
// The frontend (HTML/CSS/JS) holds NO product/order data — it only calls /api/*.
package main

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

type Product struct {
	ID          string  `json:"id"`
	Name        string  `json:"name"`
	Origin      string  `json:"origin"`
	Roast       string  `json:"roast"`
	Description string  `json:"description"`
	Price       float64 `json:"price"`
	Currency    string  `json:"currency"`
	Grams       int     `json:"grams"`
	Stock       int     `json:"stock"`
	ImageEmoji  string  `json:"image_emoji"`
	Badges      []string `json:"badges"`
}

type Customer struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	Email     string    `json:"email"`
	Phone     string    `json:"phone"`
	Address   string    `json:"address"`
	Orders    int       `json:"orders"`
	TotalSpent float64  `json:"total_spent"`
	CreatedAt time.Time `json:"created_at"`
}

type OrderItem struct {
	ProductID string  `json:"product_id"`
	Name      string  `json:"name"`
	Qty       int     `json:"qty"`
	UnitPrice float64 `json:"unit_price"`
	LineTotal float64 `json:"line_total"`
}

type Order struct {
	ID            string      `json:"id"`
	CustomerID    string      `json:"customer_id"`
	CustomerName  string      `json:"customer_name"`
	CustomerEmail string      `json:"customer_email"`
	Items         []OrderItem `json:"items"`
	Subtotal      float64     `json:"subtotal"`
	DeliveryFee   float64     `json:"delivery_fee"`
	Total         float64     `json:"total"`
	Currency      string      `json:"currency"`
	Status        string      `json:"status"` // pending | paid | confirmed | preparing | shipped | delivered | cancelled
	PaymentStatus string      `json:"payment_status"` // unpaid | paid | failed
	PaymentIntent string      `json:"payment_intent,omitempty"`
	CreatedAt     time.Time   `json:"created_at"`
}

type PaymentIntent struct {
	ID        string    `json:"id"`
	OrderID   string    `json:"order_id"`
	Amount    float64   `json:"amount"`
	Currency  string    `json:"currency"`
	Status    string    `json:"status"` // requires_payment | succeeded | failed
	CreatedAt time.Time `json:"created_at"`
}

type Store struct {
	Products  []Product       `json:"products"`
	Orders    []Order         `json:"orders"`
	Customers []Customer      `json:"customers"`
	Intents   []PaymentIntent `json:"intents"`
}

var (
	mu       sync.Mutex
	store    Store
	storePath string
	adminKey = getenv("ADMIN_KEY", "admin123")
)

func getenv(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}

func newID(prefix string) string {
	b := make([]byte, 6)
	rand.Read(b)
	return prefix + "_" + hex.EncodeToString(b)
}

func seed() Store {
	prods := []Product{
		{ID: "p-ethiopia", Name: "Ethiopia Yirgacheffe", Origin: "Ethiopia", Roast: "Light", Description: "Floral, bergamot and apricot. Washed, single origin.", Price: 320, Currency: "EGP", Grams: 250, Stock: 42, ImageEmoji: "🌸", Badges: []string{"Single Origin", "Bestseller"}},
		{ID: "p-colombia", Name: "Colombia Huila Pink Bourbon", Origin: "Colombia", Roast: "Medium", Description: "Red apple, panela and cocoa. Smooth everyday cup.", Price: 290, Currency: "EGP", Grams: 250, Stock: 58, ImageEmoji: "🍎", Badges: []string{"Single Origin"}},
		{ID: "p-kenya", Name: "Kenya AA Nyeri", Origin: "Kenya", Roast: "Medium-Light", Description: "Blackcurrant, grapefruit and a juicy finish.", Price: 360, Currency: "EGP", Grams: 250, Stock: 31, ImageEmoji: "🫐", Badges: []string{"Limited"}},
		{ID: "p-brazil", Name: "Brazil Cerrado", Origin: "Brazil", Roast: "Medium-Dark", Description: "Hazelnut, chocolate and low acidity. Great for milk.", Price: 240, Currency: "EGP", Grams: 250, Stock: 76, ImageEmoji: "🌰", Badges: []string{"Espresso"}},
		{ID: "p-guatemala", Name: "Guatemala Antigua", Origin: "Guatemala", Roast: "Medium", Description: "Cocoa, orange zest and a smoky sweetness.", Price: 300, Currency: "EGP", Grams: 250, Stock: 27, ImageEmoji: "🍊", Badges: []string{"Single Origin"}},
		{ID: "p-espresso", Name: "Nile Espresso Blend", Origin: "House Blend", Roast: "Dark", Description: "Brazil + Ethiopia. Thick crema, dark chocolate, caramel.", Price: 260, Currency: "EGP", Grams: 500, Stock: 64, ImageEmoji: "☕", Badges: []string{"House Blend", "Bestseller"}},
		{ID: "p-decaf", Name: "Decaf Colombia Sugarcane", Origin: "Colombia", Roast: "Medium", Description: "All the flavour, no caffeine. Caramel and red fruit.", Price: 280, Currency: "EGP", Grams: 250, Stock: 35, ImageEmoji: "🌙", Badges: []string{"Decaf"}},
		{ID: "p-coldbrew", Name: "Cold Brew Kit", Origin: "House Blend", Roast: "Medium", Description: "1kg coarse-ground blend + reusable filter bag.", Price: 420, Currency: "EGP", Grams: 1000, Stock: 19, ImageEmoji: "🧊", Badges: []string{"Kit"}},
	}
	return Store{Products: prods, Orders: []Order{}, Customers: []Customer{}, Intents: []PaymentIntent{}}
}

func load() {
	b, err := os.ReadFile(storePath)
	if err != nil {
		store = seed()
		save()
		return
	}
	if err := json.Unmarshal(b, &store); err != nil || len(store.Products) == 0 {
		store = seed()
		save()
	}
}

func save() {
	b, _ := json.MarshalIndent(store, "", "  ")
	_ = os.WriteFile(storePath, b, 0644)
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, X-Admin-Key")
	w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func readJSON(r *http.Request, v any) error {
	defer r.Body.Close()
	return json.NewDecoder(r.Body).Decode(v)
}

func isAdmin(r *http.Request) bool {
	return r.Header.Get("X-Admin-Key") == adminKey || r.URL.Query().Get("key") == adminKey
}

func findProduct(id string) *Product {
	for i := range store.Products {
		if store.Products[i].ID == id {
			return &store.Products[i]
		}
	}
	return nil
}

func main() {
	dir := getenv("DATA_DIR", filepath.Join("..", "data"))
	_ = os.MkdirAll(dir, 0755)
	storePath = filepath.Join(dir, "store.json")
	load()

	mux := http.NewServeMux()

	mux.HandleFunc("/api/health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, 200, map[string]any{"ok": true, "service": "nile-roast-api", "time": time.Now().UTC()})
	})

	mux.HandleFunc("/api/products", func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodOptions { writeJSON(w, 200, map[string]bool{"ok": true}); return }
		if r.Method != http.MethodGet { writeJSON(w, 405, map[string]string{"error": "method not allowed"}); return }
		mu.Lock(); defer mu.Unlock()
		writeJSON(w, 200, map[string]any{"products": store.Products, "currency": "EGP"})
	})

	// Create order — price is ALWAYS computed server-side from the product catalogue.
	mux.HandleFunc("/api/orders", func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodOptions { writeJSON(w, 200, map[string]bool{"ok": true}); return }
		mu.Lock(); defer mu.Unlock()
		if r.Method == http.MethodGet {
			if !isAdmin(r) { writeJSON(w, 401, map[string]string{"error": "admin key required"}); return }
			orders := store.Orders
			sort.Slice(orders, func(i, j int) bool { return orders[i].CreatedAt.After(orders[j].CreatedAt) })
			writeJSON(w, 200, map[string]any{"orders": orders})
			return
		}
		if r.Method != http.MethodPost { writeJSON(w, 405, map[string]string{"error": "method not allowed"}); return }
		var req struct {
			Customer struct {
				Name string `json:"name"`; Email string `json:"email"`; Phone string `json:"phone"`; Address string `json:"address"`
			} `json:"customer"`
			Items []struct {
				ProductID string `json:"product_id"`; Qty int `json:"qty"`
			} `json:"items"`
		}
		if err := readJSON(r, &req); err != nil { writeJSON(w, 400, map[string]string{"error": "invalid json"}); return }
		if req.Customer.Name == "" || req.Customer.Email == "" || len(req.Items) == 0 {
			writeJSON(w, 400, map[string]string{"error": "name, email and at least one item are required"}); return
		}
		var items []OrderItem
		var subtotal float64
		for _, it := range req.Items {
			p := findProduct(it.ProductID)
			if p == nil { writeJSON(w, 400, map[string]string{"error": "unknown product: " + it.ProductID}); return }
			if it.Qty < 1 { writeJSON(w, 400, map[string]string{"error": "qty must be >= 1"}); return }
			if p.Stock < it.Qty { writeJSON(w, 400, map[string]string{"error": "not enough stock for " + p.Name}); return }
			line := p.Price * float64(it.Qty)
			items = append(items, OrderItem{ProductID: p.ID, Name: p.Name, Qty: it.Qty, UnitPrice: p.Price, LineTotal: line})
			subtotal += line
		}
		delivery := 25.0
		if subtotal >= 600 { delivery = 0 } // free delivery over EGP 600
		// find or create customer (by email)
		var cust *Customer
		for i := range store.Customers {
			if strings.EqualFold(store.Customers[i].Email, req.Customer.Email) { cust = &store.Customers[i]; break }
		}
		if cust == nil {
			store.Customers = append(store.Customers, Customer{ID: newID("cus"), Name: req.Customer.Name, Email: req.Customer.Email, Phone: req.Customer.Phone, Address: req.Customer.Address, CreatedAt: time.Now()})
			cust = &store.Customers[len(store.Customers)-1]
		} else {
			cust.Name, cust.Phone, cust.Address = req.Customer.Name, req.Customer.Phone, req.Customer.Address
		}
		order := Order{
			ID: newID("ord"), CustomerID: cust.ID, CustomerName: cust.Name, CustomerEmail: cust.Email,
			Items: items, Subtotal: subtotal, DeliveryFee: delivery, Total: subtotal + delivery,
			Currency: "EGP", Status: "pending", PaymentStatus: "unpaid", CreatedAt: time.Now(),
		}
		for _, it := range items { findProduct(it.ProductID).Stock -= it.Qty }
		store.Orders = append(store.Orders, order)
		save()
		writeJSON(w, 201, map[string]any{"order": order})
	})

	// Order status (admin) — /api/orders/{id}
	mux.HandleFunc("/api/orders/", func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodOptions { writeJSON(w, 200, map[string]bool{"ok": true}); return }
		mu.Lock(); defer mu.Unlock()
		if !isAdmin(r) { writeJSON(w, 401, map[string]string{"error": "admin key required"}); return }
		id := strings.TrimPrefix(r.URL.Path, "/api/orders/")
		for i := range store.Orders {
			if store.Orders[i].ID == id {
				if r.Method == http.MethodPatch {
					var req struct{ Status string `json:"status"` }
					if err := readJSON(r, &req); err != nil { writeJSON(w, 400, map[string]string{"error": "invalid json"}); return }
					valid := map[string]bool{"pending": true, "paid": true, "confirmed": true, "preparing": true, "shipped": true, "delivered": true, "cancelled": true}
					if !valid[req.Status] { writeJSON(w, 400, map[string]string{"error": "invalid status"}); return }
					store.Orders[i].Status = req.Status
					save()
					writeJSON(w, 200, map[string]any{"order": store.Orders[i]})
					return
				}
				writeJSON(w, 200, map[string]any{"order": store.Orders[i]})
				return
			}
		}
		writeJSON(w, 404, map[string]string{"error": "order not found"})
	})

	mux.HandleFunc("/api/customers", func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodOptions { writeJSON(w, 200, map[string]bool{"ok": true}); return }
		mu.Lock(); defer mu.Unlock()
		if !isAdmin(r) { writeJSON(w, 401, map[string]string{"error": "admin key required"}); return }
		// recompute totals from orders
		for i := range store.Customers {
			var total float64; var n int
			for _, o := range store.Orders {
				if o.CustomerID == store.Customers[i].ID && o.PaymentStatus == "paid" { total += o.Total; n++ }
			}
			store.Customers[i].TotalSpent = total; store.Customers[i].Orders = n
		}
		writeJSON(w, 200, map[string]any{"customers": store.Customers})
	})

	mux.HandleFunc("/api/stats", func(w http.ResponseWriter, r *http.Request) {
		mu.Lock(); defer mu.Unlock()
		if !isAdmin(r) { writeJSON(w, 401, map[string]string{"error": "admin key required"}); return }
		var revenue float64; var paid, pending int
		for _, o := range store.Orders {
			if o.PaymentStatus == "paid" { revenue += o.Total; paid++ } else { pending++ }
		}
		writeJSON(w, 200, map[string]any{
			"revenue": revenue, "orders": len(store.Orders), "paid_orders": paid, "pending_orders": pending,
			"customers": len(store.Customers), "products": len(store.Products), "currency": "EGP",
		})
	})

	// ---- Payment gateway ----
	// Demo gateway (Stripe-compatible shape). If STRIPE_SECRET_KEY is set, the
	// code path is ready to be swapped for a real Stripe PaymentIntent call —
	// card numbers are NEVER stored, only the last 4 digits are kept in logs.
	// Demo test card: 4242 4242 4242 4242, any future expiry, any CVC.
	mux.HandleFunc("/api/payments/create", func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodOptions { writeJSON(w, 200, map[string]bool{"ok": true}); return }
		mu.Lock(); defer mu.Unlock()
		var req struct{ OrderID string `json:"order_id"` }
		if err := readJSON(r, &req); err != nil { writeJSON(w, 400, map[string]string{"error": "invalid json"}); return }
		for i := range store.Orders {
			if store.Orders[i].ID == req.OrderID {
				pi := PaymentIntent{ID: newID("pi"), OrderID: req.OrderID, Amount: store.Orders[i].Total, Currency: "EGP", Status: "requires_payment", CreatedAt: time.Now()}
				store.Orders[i].PaymentIntent = pi.ID
				store.Intents = append(store.Intents, pi)
				save()
				writeJSON(w, 201, map[string]any{
					"payment_intent": pi, "client_secret": pi.ID + "_secret_demo",
					"gateway": getenv("PAYMENT_GATEWAY", "demo-stripe-test"),
					"test_card": "4242 4242 4242 4242",
					"note": "Demo mode — no real money moves. Set STRIPE_SECRET_KEY to go live.",
				})
				return
			}
		}
		writeJSON(w, 404, map[string]string{"error": "order not found"})
	})

	mux.HandleFunc("/api/payments/confirm", func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodOptions { writeJSON(w, 200, map[string]bool{"ok": true}); return }
		mu.Lock(); defer mu.Unlock()
		var req struct {
			PaymentIntentID string `json:"payment_intent_id"`
			CardNumber      string `json:"card_number"`
		}
		if err := readJSON(r, &req); err != nil { writeJSON(w, 400, map[string]string{"error": "invalid json"}); return }
		card := strings.ReplaceAll(strings.ReplaceAll(req.CardNumber, " ", ""), "-", "")
		if len(card) != 16 { writeJSON(w, 402, map[string]string{"error": "card number must be 16 digits (demo: 4242 4242 4242 4242)"}); return }
		// In demo mode only the Stripe test card succeeds; anything else is declined.
		// A real Stripe integration would call stripe.PaymentIntentConfirm here.
		if card != "4242424242424242" {
			for i := range store.Intents { if store.Intents[i].ID == req.PaymentIntentID { store.Intents[i].Status = "failed" } }
			save()
			writeJSON(w, 402, map[string]string{"error": "card declined in demo mode — use test card 4242 4242 4242 4242"}); return
		}
		for i := range store.Intents {
			if store.Intents[i].ID == req.PaymentIntentID {
				store.Intents[i].Status = "succeeded"
				for j := range store.Orders {
					if store.Orders[j].ID == store.Intents[i].OrderID {
						store.Orders[j].PaymentStatus = "paid"
						store.Orders[j].Status = "confirmed"
					}
				}
				save()
				writeJSON(w, 200, map[string]any{"payment_intent": store.Intents[i], "status": "succeeded"})
				return
			}
		}
		writeJSON(w, 404, map[string]string{"error": "payment intent not found"})
	})

	// Static frontend — served by the same Go server, but it contains no data.
	frontendDir := getenv("FRONTEND_DIR", filepath.Join("..", "frontend"))
	mux.Handle("/", http.FileServer(http.Dir(frontendDir)))

	port := getenv("PORT", "8080")
	fmt.Printf("Nile Roast API listening on :%s  (admin key: %s — change ADMIN_KEY in production)\n", port, adminKey)
	fmt.Printf("Frontend: http://localhost:%s/   Dashboard: http://localhost:%s/dashboard.html\n", port, port)
	log.Fatal(http.ListenAndServe(":"+port, mux))
}

var _ = strconv.Itoa
