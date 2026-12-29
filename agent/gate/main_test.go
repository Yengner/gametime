package main

import (
	"net/http/httptest"
	"testing"
)

func TestTunnelBlocksEverythingElse(t *testing.T) {
	for _, tt := range []struct{ method, host string }{
		{"CONNECT", "example.com:443"},
		{"CONNECT", "registry.npmjs.org.evil.com:443"},
		{"CONNECT", "registry.npmjs.org:22"},
		{"CONNECT", "host.docker.internal:7070"},
		{"CONNECT", "127.0.0.1:443"},
		{"GET", "registry.npmjs.org"},
	} {
		r := httptest.NewRequest(tt.method, "/", nil)
		r.Host = tt.host
		w := httptest.NewRecorder()
		tunnel(w, r)
		if w.Code != 403 {
			t.Errorf("%s %s: got %d, want 403", tt.method, tt.host, w.Code)
		}
	}
}
