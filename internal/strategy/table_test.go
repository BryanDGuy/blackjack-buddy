package strategy

import (
	"testing"

	"github.com/bryan/blackjack-buddy/internal/card"
	"github.com/bryan/blackjack-buddy/internal/hand"
)

func TestDecisionMatrix(t *testing.T) {
	tests := []struct {
		name         string
		playerCards  []card.Card
		dealerCard   card.Card
		wantDecision Decision
	}{
		{"hard 20 vs 10", []card.Card{card.NewCard(card.Ten), card.NewCard(card.Ten)}, card.NewCard(card.Ten), Stand},
		{"hard 16 vs 6", []card.Card{card.NewCard(card.Ten), card.NewCard(card.Six)}, card.NewCard(card.Six), Stand},
		{"hard 16 vs 10", []card.Card{card.NewCard(card.Ten), card.NewCard(card.Six)}, card.NewCard(card.Ten), Hit},
		{"hard 11 vs 5", []card.Card{card.NewCard(card.Seven), card.NewCard(card.Four)}, card.NewCard(card.Five), DoubleDown},
		{"hard 11 vs A hits under S17", []card.Card{card.NewCard(card.Seven), card.NewCard(card.Four)}, card.NewCard(card.Ace), Hit},
		{"soft 18 with three cards vs 4 stands", []card.Card{card.NewCard(card.Ace), card.NewCard(card.Two), card.NewCard(card.Five)}, card.NewCard(card.Four), Stand},
		{"soft 17 vs 6", []card.Card{card.NewCard(card.Ace), card.NewCard(card.Six)}, card.NewCard(card.Six), DoubleDown},
		{"soft 20 vs 10", []card.Card{card.NewCard(card.Ace), card.NewCard(card.Nine)}, card.NewCard(card.Ten), Stand},
		{"pair 8s vs 6", []card.Card{card.NewCard(card.Eight), card.NewCard(card.Eight)}, card.NewCard(card.Six), Split},
		{"pair 10s vs 10", []card.Card{card.NewCard(card.Ten), card.NewCard(card.Ten)}, card.NewCard(card.Ten), Stand},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			playerHand := hand.NewHand(tt.playerCards)
			dealerHand := hand.NewHand([]card.Card{tt.dealerCard})
			got, err := MakeDecision(playerHand, dealerHand)
			if err != nil {
				t.Fatal(err)
			}
			if got != tt.wantDecision {
				t.Errorf("MakeDecision() = %v, want %v", got, tt.wantDecision)
			}
		})
	}
}

func TestDealerCardIndex(t *testing.T) {
	tests := []struct {
		card card.Card
		want int
	}{
		{card.NewCard(card.Ace), 0},
		{card.NewCard(card.Ten), 1},
		{card.NewCard(card.Jack), 1},
		{card.NewCard(card.Queen), 1},
		{card.NewCard(card.King), 1},
		{card.NewCard(card.Nine), 2},
		{card.NewCard(card.Eight), 3},
		{card.NewCard(card.Seven), 4},
		{card.NewCard(card.Six), 5},
		{card.NewCard(card.Five), 6},
		{card.NewCard(card.Four), 7},
		{card.NewCard(card.Three), 8},
		{card.NewCard(card.Two), 9},
	}

	for _, tt := range tests {
		if got := dealerCardIndex(tt.card); got != tt.want {
			t.Errorf("dealerCardIndex(%v) = %d, want %d", tt.card, got, tt.want)
		}
	}
}

func TestChartLabelsRowsAndHidesOnlyIdenticalRows(t *testing.T) {
	chart := Chart()
	if len(chart.DealerCards) != 10 || chart.DealerCards[0] != "A" || chart.DealerCards[9] != "2" {
		t.Fatalf("dealer cards = %v", chart.DealerCards)
	}
	rows := map[string][10]Decision{}
	for _, section := range chart.Sections {
		for _, row := range section.Rows {
			rows[section.Title+" "+row.Label] = row.Decisions
		}
	}
	if len(rows) != 28 || rows["Hard Hands 11"] != decisionMatrix[hand.Hard11] || rows["Pairs AA"] != decisionMatrix[hand.PairA] {
		t.Fatalf("unexpected chart rows: %v", rows)
	}
	// "17+" and "8-" stand for several hand types, so those must all play the same.
	for _, h := range []hand.HandType{hand.Hard21, hand.Hard20, hand.Hard19, hand.Hard18} {
		if decisionMatrix[h] != rows["Hard Hands 17+"] {
			t.Errorf("hand type %d differs from the 17+ row", h)
		}
	}
	for _, h := range []hand.HandType{hand.Hard7, hand.Hard6, hand.Hard5, hand.Hard4} {
		if decisionMatrix[h] != rows["Hard Hands 8-"] {
			t.Errorf("hand type %d differs from the 8- row", h)
		}
	}
}

// Fixed-size rows reject extra cells at compile time; this catches missing ones, which Go leaves empty.
func TestDecisionMatrixHasNoEmptyCells(t *testing.T) {
	for handType, row := range decisionMatrix {
		for column, decision := range row {
			if decision == "" {
				t.Errorf("hand type %d, column %d is empty", handType, column)
			}
		}
	}
}
