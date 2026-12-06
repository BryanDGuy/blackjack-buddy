package handler

import (
	"encoding/json"
	"net/http"

	"github.com/bryan/blackjack-buddy/api/store"
	"github.com/bryan/blackjack-buddy/internal/game"
)

func NewDeal(sessions *store.SessionStore) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var response struct {
			PlayerCards []string       `json:"playerCards"`
			DealerCards []string       `json:"dealerCards"`
			RoundState  string         `json:"roundState"`
			Outcomes    []game.Outcome `json:"outcomes"`
		}
		success := false
		if !sessions.WithGame(r.PathValue("id"), func(g *game.Game) {
			if g.RoundState == game.RoundStateActive {
				writeError(w, http.StatusConflict, "ROUND_ALREADY_ACTIVE", "Round is already active")
				return
			}
			g.StartRound()
			player, dealer := g.ActiveHand, g.DealerHand.Cards[:1]
			if g.RoundState == game.RoundStateComplete { // a natural settled at once: show the hole card
				player, dealer = g.ResolvedHands[0], g.DealerHand.Cards
			}
			response.PlayerCards = cardsToStrings(player.Cards)
			response.DealerCards = cardsToStrings(dealer)
			response.RoundState = string(g.RoundState)
			response.Outcomes = append([]game.Outcome{}, g.Outcomes...)
			success = true
		}) {
			writeError(w, http.StatusNotFound, "GAME_NOT_FOUND", "Game not found")
			return
		}
		if !success {
			return
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(response)
	}
}
