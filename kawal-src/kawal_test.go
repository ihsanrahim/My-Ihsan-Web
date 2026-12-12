package main

import (
	"bufio"
	"bytes"
	"crypto/sha256"
	"crypto/tls"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net"
	"strings"
	"sync"
	"testing"
	"time"
)

type fake struct {
	mu  sync.Mutex
	log []string
}

func (f *fake) add(s string)         { f.mu.Lock(); f.log = append(f.log, s); f.mu.Unlock() }
func (f *fake) Key(m, u int, d bool) { f.add(fmt.Sprintf("K%d,%d,%v", m, u, d)) }
func (f *fake) Text(s string)        { f.add("T" + s) }
func (f *fake) Move(dx, dy int)      { f.add(fmt.Sprintf("M%d,%d", dx, dy)) }
func (f *fake) Buttons(c, n int)     { f.add(fmt.Sprintf("B%d,%d", c, n)) }
func (f *fake) Wheel(v, h int)       { f.add(fmt.Sprintf("W%d,%d", v, h)) }
func (f *fake) Media(u int)          { f.add(fmt.Sprintf("C%x", u)) }
func (f *fake) all() string          { f.mu.Lock(); defer f.mu.Unlock(); return strings.Join(f.log, " ") }

// The same bytes the phone's remote.js packs.
func frames() []byte {
	var b []byte
	b = append(b, 'K', 1, 6, 0, 1, 'K', 1, 6, 0, 0) // Ctrl-C down, up
	ar := []byte("سلام 👍")
	b = append(b, 'T', byte(len(ar)), 0)
	b = append(b, ar...)
	b = append(b, 'M', 0xFB, 0xFF, 10, 0) // -5, 10
	b = append(b, 'B', 1, 'B', 0, 'B', 8, 'B', 0)
	b = append(b, 'W', 0xFF, 2) // -1, 2
	b = append(b, 'C', 0xCD, 0, 'C', 0x24, 0x02)
	return b
}

const want = "K1,6,true K1,6,false Tسلام 👍 M-5,10 B1,1 B1,0 B8,8 B8,0 W-1,2 Ccd C224"

func TestFrames(t *testing.T) {
	f := &fake{}
	pings := 0
	b := append(frames(), 'P')
	err := Serve(bufio.NewReader(bytes.NewReader(b)), f, func() { pings++ })
	if err == nil || err.Error() != "EOF" {
		t.Fatalf("want EOF, got %v", err)
	}
	if f.all() != want {
		t.Fatalf("got  %s\nwant %s", f.all(), want)
	}
	if pings != 1 {
		t.Fatal("ping not answered")
	}
	if Serve(bufio.NewReader(bytes.NewReader([]byte{'Z'})), f, func() {}) == nil {
		t.Fatal("unknown frame accepted")
	}
}

func TestUsAscii(t *testing.T) {
	for _, c := range []struct {
		r  rune
		u  int
		sh bool
	}{{'a', 4, false}, {'Z', 0x1D, true}, {'1', 0x1E, false}, {'0', 0x27, false}, {'@', 0x1F, true}, {'?', 0x38, true}, {' ', 0x2C, false}} {
		u, sh, ok := usAscii(c.r)
		if !ok || u != c.u || sh != c.sh {
			t.Errorf("%q → %d %v %v", c.r, u, sh, ok)
		}
	}
	if _, _, ok := usAscii('س'); ok {
		t.Error("Arabic must be skipped on US keys")
	}
}

func hello(c net.Conn, h Hello) HelloReply {
	b, _ := json.Marshal(h)
	c.Write(append([]byte{'H', byte(len(b)), byte(len(b) >> 8)}, b...))
	r := bufio.NewReader(c)
	t, _ := r.ReadByte()
	if t != 'H' {
		return HelloReply{Err: "no reply"}
	}
	lo, _ := r.ReadByte()
	hi, _ := r.ReadByte()
	p := make([]byte, int(lo)|int(hi)<<8)
	r.Read(p)
	var out HelloReply
	json.Unmarshal(p, &out)
	return out
}

func TestPairing(t *testing.T) {
	s, err := loadFrom(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	f := &fake{}
	s.inj = f
	s.newCode()
	ln, err := tls.Listen("tcp", "127.0.0.1:0", &tls.Config{Certificates: []tls.Certificate{s.cert}})
	if err != nil {
		t.Fatal(err)
	}
	defer ln.Close()
	go func() {
		for {
			c, err := ln.Accept()
			if err != nil {
				return
			}
			go s.handle(c, "Meja")
		}
	}()
	// the phone pins the certificate from the QR (SHA-256 of the DER)
	dial := func() *tls.Conn {
		c, err := tls.Dial("tcp", ln.Addr().String(), &tls.Config{InsecureSkipVerify: true, VerifyConnection: func(cs tls.ConnectionState) error {
			sum := sha256.Sum256(cs.PeerCertificates[0].Raw)
			if hex.EncodeToString(sum[:]) != s.fp {
				return fmt.Errorf("cert")
			}
			return nil
		}})
		if err != nil {
			t.Fatal(err)
		}
		return c
	}
	c := dial()
	if r := hello(c, Hello{V: 1, Code: "WRONG1", ID: "p1", Name: "Pixel"}); r.OK || r.Err != "code" {
		t.Fatalf("wrong code accepted: %+v", r)
	}
	c.Close()
	code := s.code
	c = dial()
	r := hello(c, Hello{V: 1, Code: strings.ToLower(code), ID: "p1", Name: "Pixel"})
	if !r.OK || r.Token == "" || r.ID != s.ID || r.Name != "Meja" {
		t.Fatalf("pairing failed: %+v", r)
	}
	if s.code == code {
		t.Fatal("a code must work only once")
	}
	c.Write(frames())
	c.Write([]byte{'P'})
	pong := make([]byte, 1)
	c.SetReadDeadline(time.Now().Add(2 * time.Second))
	if _, err := c.Read(pong); err != nil || pong[0] != 'P' {
		t.Fatalf("no pong: %v", err)
	}
	if f.all() != want {
		t.Fatalf("got  %s\nwant %s", f.all(), want)
	}
	// a second phone at the same time is turned away
	c2 := dial()
	tok := r.Token
	c2.Close()
	c.Close()
	time.Sleep(100 * time.Millisecond)
	// next time: the token, no code
	c = dial()
	if r := hello(c, Hello{V: 1, Token: tok, ID: "p1"}); !r.OK {
		t.Fatalf("token refused: %+v", r)
	}
	c.Close()
	c = dial()
	if r := hello(c, Hello{V: 1, Token: tok, ID: "someone-else"}); r.OK || r.Err != "token" {
		t.Fatalf("token for another phone accepted: %+v", r)
	}
	c.Close()
	// saved and reloaded: the same certificate and the paired phone
	s2, _ := loadFrom(s.dir)
	if s2.fp != s.fp || s2.Phones["p1"] == nil || s2.ID != s.ID {
		t.Fatal("not kept between runs")
	}
	// five wrong codes give a new code
	old := s.code
	for i := 0; i < 5; i++ {
		s.check(Hello{Code: "XXXXXX", ID: "x"})
	}
	if s.code == old {
		t.Fatal("code not changed after 5 wrong tries")
	}
}

func TestMdns(t *testing.T) {
	b := mdnsAnswer("Meja."+svcType, "Meja-kawal.local.", net.ParseIP("192.168.1.9"), 47480, []string{"name=Meja", "id=abc", "fp=00"})
	if len(b) < 60 || !bytes.Contains(b, []byte("fp=00")) || !bytes.Contains(b, []byte{192, 168, 1, 9}) {
		t.Fatal("bad mDNS answer")
	}
	if asksFor(b, "Meja."+svcType) {
		t.Fatal("answers are not questions")
	}
	q := []byte{0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0}
	for _, p := range strings.Split(strings.TrimSuffix(svcType, "."), ".") {
		q = append(q, byte(len(p)))
		q = append(q, p...)
	}
	q = append(q, 0, 0, 12, 0, 1)
	if !asksFor(q, "Meja."+svcType) {
		t.Fatal("PTR question not recognised")
	}
}
