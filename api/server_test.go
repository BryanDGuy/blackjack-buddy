package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestServerRejectsInvalidAPIRoutes(t *testing.T) {
	server := newServer()
	for _, test := range []struct {
		name   string
		method string
		path   string
		status int
	}{
		{"wrong method", http.MethodGet, "/api/game/id/deal", http.StatusMethodNotAllowed},
		{"unknown path", http.MethodGet, "/api/unknown", http.StatusNotFound},
	} {
		t.Run(test.name, func(t *testing.T) {
			response := httptest.NewRecorder()
			server.handler().ServeHTTP(response, httptest.NewRequest(test.method, test.path, nil))
			if response.Code != test.status {
				t.Fatalf("status = %d, want %d", response.Code, test.status)
			}
			if strings.Contains(response.Body.String(), "<!DOCTYPE html>") {
				t.Fatal("API request returned SPA HTML")
			}
		})
	}
}

func TestServerServesStrategyChart(t *testing.T) {
	response := httptest.NewRecorder()
	newServer().handler().ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/api/strategy", nil))

	var chart struct {
		DealerCards []string `json:"dealerCards"`
		Sections    []struct {
			Title string `json:"title"`
			Rows  []struct {
				Label     string   `json:"label"`
				Decisions []string `json:"decisions"`
			} `json:"rows"`
		} `json:"sections"`
	}
	if err := json.NewDecoder(response.Body).Decode(&chart); err != nil {
		t.Fatal(err)
	}
	if response.Code != http.StatusOK || len(chart.DealerCards) != 10 || len(chart.Sections) != 3 {
		t.Fatalf("status = %d, chart = %+v", response.Code, chart)
	}
	pairs := chart.Sections[2].Rows
	if last := pairs[len(pairs)-1]; last.Label != "2 2" || last.Decisions[0] != "HIT" {
		t.Fatalf("last pair row = %+v, want 2 2 starting with HIT", last)
	}
}

func TestServerServesUIAtRoot(t *testing.T) {
	response := httptest.NewRecorder()
	newServer().handler().ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/", nil))

	if response.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusOK)
	}
	if contentType := response.Header().Get("Content-Type"); !strings.HasPrefix(contentType, "text/html") {
		t.Fatalf("Content-Type = %q, want HTML", contentType)
	}
	if !strings.Contains(response.Body.String(), "<!DOCTYPE html>") {
		t.Fatal("root response did not contain UI HTML")
	}
}
