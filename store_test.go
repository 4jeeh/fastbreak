package main

import (
	"bufio"
	"bytes"
	"encoding/json"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"
)

func fixture(t *testing.T) *store {
	t.Helper()
	s, err := loadStore(filepath.Join(t.TempDir(), "data", "book.json"))
	if err != nil {
		t.Fatal(err)
	}
	return s
}

func sample(t *testing.T) book {
	t.Helper()
	var b book
	if err := json.Unmarshal(example, &b); err != nil {
		t.Fatal(err)
	}
	return b
}

func encode(t *testing.T, b book) []byte {
	t.Helper()
	data, err := json.Marshal(b)
	if err != nil {
		t.Fatal(err)
	}
	return data
}

func TestRestartAndConflict(t *testing.T) {
	s := fixture(t)
	changed := sample(t)
	changed.Plays[0].Frames[0].Note = "Timing operan"
	payload := encode(t, changed)
	if _, err := s.replace(bytes.NewReader(payload)); err != nil {
		t.Fatal(err)
	}
	latest, err := s.replace(bytes.NewReader(example))
	if err != errConflict || latest.Revision != 2 {
		t.Fatal("versi lama lolos")
	}
	restarted, err := loadStore(s.path)
	if err != nil {
		t.Fatal(err)
	}
	saved := restarted.snapshot()
	if saved.Plays[0].Frames[0].Note != "Timing operan" || saved.Revision != 2 {
		t.Fatal("data berubah setelah restart")
	}
	if _, err := restarted.replace(bytes.NewReader(encode(t, saved))); err != nil {
		t.Fatal(err)
	}
}

func TestCorruptFileIsPreserved(t *testing.T) {
	s := fixture(t)
	path := filepath.Join(t.TempDir(), "rusak.json")
	if err := os.WriteFile(path, []byte("{"), 0600); err != nil {
		t.Fatal(err)
	}
	if _, err := loadStore(path); err == nil {
		t.Fatal("tidak boleh mengganti berkas rusak")
	}
	s.path = filepath.Join(path, "x.json")
	if _, err := s.replace(bytes.NewReader(example)); err == nil {
		t.Fatal("kegagalan tulis tersembunyi")
	}
	if s.snapshot().Revision != 1 {
		t.Fatal("revisi berubah sebelum berkas tersimpan")
	}
}

func TestValidation(t *testing.T) {
	bad := []func(*book){
		func(b *book) { b.Plays = nil },
		func(b *book) { b.Plays[0].ID = b.Plays[1].ID },
		func(b *book) { b.Plays[0].Title = "   " },
		func(b *book) { b.Plays[0].Frames[0].Duration = 0 },
		func(b *book) { b.Plays[0].Frames[0].Ball = 5 },
		func(b *book) { b.Plays[0].Frames[0].Positions[0] = point{8000, 99} },
		func(b *book) { b.Plays[0].Frames[0].Positions = nil },
		func(b *book) { b.Plays[0].Frames[0].Marks = []mark{{Kind: "arrow", To: point{40}}} },
		func(b *book) { b.Plays[0].Frames[0].Note = strings.Repeat("a", 501) },
	}
	s := fixture(t)
	for i, mutate := range bad {
		b := sample(t)
		mutate(&b)
		if _, err := s.replace(bytes.NewReader(encode(t, b))); err != errInvalid {
			t.Errorf("kasus %d gagal, %v", i, err)
		}
	}
	if _, err := s.replace(strings.NewReader(string(example) + "{}")); err != errInvalid {
		t.Error("JSON kedua diterima")
	}
}

func TestConcurrentWriteAndSlowReader(t *testing.T) {
	s := fixture(t)
	c, cancel := s.subscribe()
	const n = 12
	var wg sync.WaitGroup
	result := make(chan error, n)
	for i := 0; i < n; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			_, err := s.replace(bytes.NewReader(example))
			result <- err
		}()
	}
	wg.Wait()
	close(result)
	wins := 0
	for err := range result {
		if err == nil {
			wins++
		} else if err != errConflict {
			t.Fatal(err)
		}
	}
	if wins != 1 || len(c) != 1 || (<-c).Revision != 2 {
		t.Fatal("konflik penulisan")
	}
	cancel()
	if len(s.watchers) != 0 {
		t.Error("langganan tertinggal")
	}
}

func TestAPIAndEvents(t *testing.T) {
	s := fixture(t)
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	server := &http.Server{Handler: s.handler(listener.Addr().String()), ReadHeaderTimeout: time.Second}
	defer server.Close()
	go func() {
		if err := server.Serve(listener); err != nil && err != http.ErrServerClosed {
			t.Error(err)
		}
	}()
	base := "http://" + listener.Addr().String()
	client := http.Client{Timeout: 5 * time.Second}
	res, err := client.Get(base + "/api/events")
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	scan := bufio.NewScanner(res.Body)
	checkEvent := func(revision int64) {
		t.Helper()
		var event book
		if !scan.Scan() || json.Unmarshal([]byte(strings.TrimPrefix(scan.Text(), "data: ")), &event) != nil ||
			event.Revision != revision || !scan.Scan() || scan.Text() != "" {
			t.Fatalf("event %d tidak diterima: %v", revision, scan.Err())
		}
	}
	checkEvent(1)
	for _, tc := range []struct {
		contentType string
		status      int
	}{{"text/plain", 415}, {"application/json", 200}, {"application/json", 409}} {
		req, err := http.NewRequest("PUT", base+"/api/book", bytes.NewReader(example))
		if err != nil {
			t.Fatal(err)
		}
		req.Header.Set("Content-Type", tc.contentType)
		resp, err := client.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		if resp.StatusCode != tc.status {
			t.Errorf("status %d, ingin %d", resp.StatusCode, tc.status)
		}
		io.Copy(io.Discard, resp.Body)
		resp.Body.Close()
	}
	checkEvent(2)
	rec := httptest.NewRecorder()
	s.handler(listener.Addr().String()).ServeHTTP(rec, httptest.NewRequest("GET", "http://other.example/api/book", nil))
	if rec.Code != 403 {
		t.Error("host asing lolos")
	}
}
