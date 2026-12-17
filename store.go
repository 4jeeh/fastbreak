package main

import (
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"unicode/utf8"
)

//go:embed example.json
var example []byte

type point []float64

type mark struct {
	Kind string `json:"kind"`
	From point  `json:"from"`
	To   point  `json:"to"`
}

type frame struct {
	Name      string  `json:"name"`
	Note      string  `json:"note"`
	Duration  float64 `json:"duration"`
	Ball      int     `json:"ball"`
	Positions []point `json:"positions"`
	Marks     []mark  `json:"marks"`
}

type play struct {
	ID     string  `json:"id"`
	Title  string  `json:"title"`
	Frames []frame `json:"frames"`
}

type book struct {
	Revision int64  `json:"revision"`
	Plays    []play `json:"plays"`
}

func (p point) valid() bool {
	return len(p) == 2 && p[0] >= 0 && p[0] <= 1000 && p[1] >= 0 && p[1] <= 620
}

func titled(s string) bool {
	return strings.TrimSpace(s) != "" && utf8.RuneCountInString(s) <= 48
}

func (b book) valid() bool {
	if b.Revision < 1 || len(b.Plays) < 1 || len(b.Plays) > 24 {
		return false
	}
	ids := map[string]bool{}
	for _, p := range b.Plays {
		if ids[p.ID] || !titled(p.ID) || !titled(p.Title) || len(p.Frames) < 1 || len(p.Frames) > 12 {
			return false
		}
		ids[p.ID] = true
		for _, f := range p.Frames {
			if !titled(f.Name) || utf8.RuneCountInString(f.Note) > 500 || f.Duration < 0.5 || f.Duration > 8 ||
				f.Ball < 0 || f.Ball > 4 || len(f.Positions) != 5 || f.Marks == nil || len(f.Marks) > 24 {
				return false
			}
			for _, v := range f.Positions {
				if !v.valid() || v[0] < 36 || v[0] > 964 || v[1] < 36 || v[1] > 584 {
					return false
				}
			}
			for _, m := range f.Marks {
				if (m.Kind != "arrow" && m.Kind != "pass") || !m.From.valid() || !m.To.valid() {
					return false
				}
			}
		}
	}
	return true
}

var errConflict = errors.New("revisi berubah")
var errInvalid = errors.New("isi skema tidak valid")

// Published snapshots are immutable. Slow readers only need the latest revision.
type store struct {
	mu       sync.Mutex
	path     string
	current  book
	watchers map[chan book]struct{}
}

func loadStore(path string) (*store, error) {
	data, err := os.ReadFile(path)
	if errors.Is(err, os.ErrNotExist) {
		data = example
	} else if err != nil {
		return nil, err
	}
	s := &store{path: path, watchers: make(map[chan book]struct{})}
	if err := json.Unmarshal(data, &s.current); err != nil {
		return nil, fmt.Errorf("%s: %w", path, err)
	}
	if !s.current.valid() {
		return nil, errInvalid
	}
	return s, nil
}

func (s *store) snapshot() book {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.current
}

func (s *store) subscribe() (chan book, func()) {
	s.mu.Lock()
	defer s.mu.Unlock()
	c := make(chan book, 1)
	s.watchers[c] = struct{}{}
	c <- s.current
	return c, func() {
		s.mu.Lock()
		defer s.mu.Unlock()
		delete(s.watchers, c)
	}
}

func persist(path string, b book) error {
	dir := filepath.Dir(path)
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	f, err := os.CreateTemp(dir, ".save-*.tmp")
	if err != nil {
		return err
	}
	defer os.Remove(f.Name())
	encoder := json.NewEncoder(f)
	encoder.SetEscapeHTML(false)
	writeErr := encoder.Encode(b)
	if writeErr == nil {
		writeErr = f.Sync()
	}
	closeErr := f.Close()
	if err := errors.Join(writeErr, closeErr); err != nil {
		return err
	}
	return os.Rename(f.Name(), path)
}

func (s *store) replace(r io.Reader) (book, error) {
	var next book
	dec := json.NewDecoder(r)
	dec.DisallowUnknownFields()
	if dec.Decode(&next) != nil || dec.Decode(new(any)) != io.EOF || !next.valid() {
		return book{}, errInvalid
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.current.Revision != next.Revision {
		return s.current, errConflict
	}
	next.Revision++
	if err := persist(s.path, next); err != nil {
		return book{}, err
	}
	s.current = next
	for c := range s.watchers {
		select {
		case <-c:
		default:
		}
		c <- next
	}
	return next, nil
}
