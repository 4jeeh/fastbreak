package main

import (
	"embed"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io/fs"
	"log"
	"mime"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"
)

//go:embed dist
var website embed.FS

func sendJSON(w http.ResponseWriter, status int, value book) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(value); err != nil {
		log.Printf("Koneksi terputus: %v", err)
	}
}

func (s *store) save(w http.ResponseWriter, r *http.Request) {
	media, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if err != nil || media != "application/json" {
		http.Error(w, "Kirim JSON", http.StatusUnsupportedMediaType)
		return
	}
	b, err := s.replace(http.MaxBytesReader(w, r.Body, 4<<20))
	switch {
	case errors.Is(err, errConflict):
		sendJSON(w, http.StatusConflict, b)
	case errors.Is(err, errInvalid):
		http.Error(w, err.Error(), http.StatusBadRequest)
	case err != nil:
		log.Printf("Gagal menyimpan: %v", err)
		http.Error(w, "Gagal menyimpan di disk", http.StatusInternalServerError)
	default:
		sendJSON(w, http.StatusOK, b)
	}
}

func (s *store) stream(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "text/event-stream")
	events, cancel := s.subscribe()
	defer cancel()
	ctl := http.NewResponseController(w)
	for {
		select {
		case <-r.Context().Done():
			return
		case b := <-events:
			payload, err := json.Marshal(b)
			if err != nil {
				log.Printf("Tidak bisa menyusun data: %v", err)
				return
			}
			if _, err := fmt.Fprintf(w, "data: %s\n\n", payload); err != nil {
				return
			}
			if err := ctl.Flush(); err != nil {
				return
			}
		}
	}
}

func (s *store) handler(host string) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/book", func(w http.ResponseWriter, r *http.Request) { sendJSON(w, 200, s.snapshot()) })
	mux.HandleFunc("PUT /api/book", s.save)
	mux.HandleFunc("GET /api/events", s.stream)
	files, err := fs.Sub(website, "dist")
	if err != nil {
		log.Fatal(err)
	}
	mux.Handle("GET /", http.FileServerFS(files))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != host {
			http.Error(w, "Alamat tidak cocok", http.StatusForbidden)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; frame-ancestors 'none'; base-uri 'none'")
		w.Header().Set("X-App", "X3")
		mux.ServeHTTP(w, r)
	})
}

func launch(url string) {
	if runtime.GOOS == "windows" {
		if err := exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", url).Run(); err != nil {
			log.Printf("Buka manual %s (%v)", url, err)
		}
	}
}

func main() {
	port := flag.Int("port", 47361, "Port HTTP lokal")
	path := flag.String("data", "", "Lokasi data JSON")
	open := flag.Bool("open", true, "Buka peramban di Windows")
	flag.Parse()
	if *path == "" {
		exe, err := os.Executable()
		if err != nil {
			log.Fatal(err)
		}
		*path = filepath.Join(filepath.Dir(exe), "data", "plays.json")
	}
	host := fmt.Sprintf("127.0.0.1:%d", *port)
	url := "http://" + host + "/"
	startURL := url + "?mode=arena"
	listener, err := net.Listen("tcp", host)
	if err != nil {
		if *open {
			client := http.Client{Timeout: 2 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
			if res, e := client.Get(url + "api/book"); e == nil {
				res.Body.Close()
				if res.Header.Get("X-App") == "X3" {
					launch(startURL)
					return
				}
			}
		}
		log.Fatal(err)
	}
	s, err := loadStore(*path)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Printf("Buka %s\nTekan Ctrl+C untuk menutup.\n", startURL)
	if *open {
		go launch(startURL)
	}
	server := http.Server{Handler: s.handler(host), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second}
	log.Fatal(server.Serve(listener))
}
