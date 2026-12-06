package handler

import (
	"encoding/json"
	"net/http"

	"github.com/bryan/blackjack-buddy/internal/strategy"
)

func Strategy(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(strategy.Chart())
}
