package strategy

import (
	"github.com/bryan/blackjack-buddy/internal/card"
	"github.com/bryan/blackjack-buddy/internal/hand"
)

var decisionMatrix = [hand.Pair2 + 1][10]Decision{
	hand.Hard21: {Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand},
	hand.Hard20: {Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand},
	hand.Hard19: {Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand},
	hand.Hard18: {Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand},
	hand.Hard17: {Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand},
	hand.Hard16: {Hit, Hit, Hit, Hit, Hit, Stand, Stand, Stand, Stand, Stand},
	hand.Hard15: {Hit, Hit, Hit, Hit, Hit, Stand, Stand, Stand, Stand, Stand},
	hand.Hard14: {Hit, Hit, Hit, Hit, Hit, Stand, Stand, Stand, Stand, Stand},
	hand.Hard13: {Hit, Hit, Hit, Hit, Hit, Stand, Stand, Stand, Stand, Stand},
	hand.Hard12: {Hit, Hit, Hit, Hit, Hit, Stand, Stand, Stand, Hit, Hit},
	hand.Hard11: {Hit, DoubleDown, DoubleDown, DoubleDown, DoubleDown, DoubleDown, DoubleDown, DoubleDown, DoubleDown, DoubleDown},
	hand.Hard10: {Hit, Hit, DoubleDown, DoubleDown, DoubleDown, DoubleDown, DoubleDown, DoubleDown, DoubleDown, DoubleDown},
	hand.Hard9:  {Hit, Hit, Hit, Hit, Hit, DoubleDown, DoubleDown, DoubleDown, DoubleDown, Hit},
	hand.Hard8:  {Hit, Hit, Hit, Hit, Hit, Hit, Hit, Hit, Hit, Hit},
	hand.Hard7:  {Hit, Hit, Hit, Hit, Hit, Hit, Hit, Hit, Hit, Hit},
	hand.Hard6:  {Hit, Hit, Hit, Hit, Hit, Hit, Hit, Hit, Hit, Hit},
	hand.Hard5:  {Hit, Hit, Hit, Hit, Hit, Hit, Hit, Hit, Hit, Hit},
	hand.Hard4:  {Hit, Hit, Hit, Hit, Hit, Hit, Hit, Hit, Hit, Hit},
	hand.SoftA9: {Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand},
	hand.SoftA8: {Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand},
	hand.SoftA7: {Hit, Hit, Hit, Stand, Stand, DoubleDown, DoubleDown, DoubleDown, DoubleDown, Stand},
	hand.SoftA6: {Hit, Hit, Hit, Hit, Hit, DoubleDown, DoubleDown, DoubleDown, DoubleDown, Hit},
	hand.SoftA5: {Hit, Hit, Hit, Hit, Hit, DoubleDown, DoubleDown, DoubleDown, Hit, Hit},
	hand.SoftA4: {Hit, Hit, Hit, Hit, Hit, DoubleDown, DoubleDown, DoubleDown, Hit, Hit},
	hand.SoftA3: {Hit, Hit, Hit, Hit, Hit, DoubleDown, DoubleDown, Hit, Hit, Hit},
	hand.SoftA2: {Hit, Hit, Hit, Hit, Hit, DoubleDown, DoubleDown, Hit, Hit, Hit},
	hand.PairA:  {Split, Split, Split, Split, Split, Split, Split, Split, Split, Split},
	hand.Pair10: {Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand, Stand},
	hand.Pair9:  {Stand, Stand, Split, Split, Stand, Split, Split, Split, Split, Split},
	hand.Pair8:  {Split, Split, Split, Split, Split, Split, Split, Split, Split, Split},
	hand.Pair7:  {Hit, Hit, Hit, Hit, Split, Split, Split, Split, Split, Split},
	hand.Pair6:  {Hit, Hit, Hit, Hit, Hit, Split, Split, Split, Split, Split},
	hand.Pair5:  {Hit, Hit, DoubleDown, DoubleDown, DoubleDown, DoubleDown, DoubleDown, DoubleDown, DoubleDown, DoubleDown},
	hand.Pair4:  {Hit, Hit, Hit, Hit, Hit, Split, Split, Hit, Hit, Hit},
	hand.Pair3:  {Hit, Hit, Hit, Hit, Split, Split, Split, Split, Split, Split},
	hand.Pair2:  {Hit, Hit, Hit, Hit, Split, Split, Split, Split, Split, Split},
}

type ChartRow struct {
	Label     string       `json:"label"`
	Decisions [10]Decision `json:"decisions"`
}

type ChartSection struct {
	Title string     `json:"title"`
	Rows  []ChartRow `json:"rows"`
}

type StrategyChart struct {
	DealerCards [10]string     `json:"dealerCards"`
	Sections    []ChartSection `json:"sections"`
}

// Chart returns the decision table labeled for display. Rows are copied, so callers may modify them.
func Chart() StrategyChart {
	row := func(label string, t hand.HandType) ChartRow {
		return ChartRow{Label: label, Decisions: decisionMatrix[t]}
	}
	return StrategyChart{
		DealerCards: [10]string{"A", "10", "9", "8", "7", "6", "5", "4", "3", "2"},
		Sections: []ChartSection{
			{Title: "Hard Hands", Rows: []ChartRow{
				// Hard 21-18 play like 17 and hard 7-4 like 8; a test checks this.
				row("17+", hand.Hard17), row("16", hand.Hard16), row("15", hand.Hard15), row("14", hand.Hard14),
				row("13", hand.Hard13), row("12", hand.Hard12), row("11", hand.Hard11), row("10", hand.Hard10),
				row("9", hand.Hard9), row("8-", hand.Hard8),
			}},
			{Title: "Soft Hands", Rows: []ChartRow{
				row("A9", hand.SoftA9), row("A8", hand.SoftA8), row("A7", hand.SoftA7), row("A6", hand.SoftA6),
				row("A5", hand.SoftA5), row("A4", hand.SoftA4), row("A3", hand.SoftA3), row("A2", hand.SoftA2),
			}},
			{Title: "Pairs", Rows: []ChartRow{
				row("AA", hand.PairA), row("10 10", hand.Pair10), row("9 9", hand.Pair9), row("8 8", hand.Pair8),
				row("7 7", hand.Pair7), row("6 6", hand.Pair6), row("5 5", hand.Pair5), row("4 4", hand.Pair4),
				row("3 3", hand.Pair3), row("2 2", hand.Pair2),
			}},
		},
	}
}

var dealerCardIndexes = [...]int{9, 8, 7, 6, 5, 4, 3, 2, 1, 1, 1, 1, 0}

func dealerCardIndex(dealerCard card.Card) int {
	rank := dealerCard.Rank()
	if rank < card.Two || rank > card.Ace {
		panic("invalid dealer card")
	}
	return dealerCardIndexes[rank]
}
