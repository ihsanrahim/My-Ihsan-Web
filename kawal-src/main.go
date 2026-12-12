// My Ihsan Kawal: lets the My Ihsan app on a phone act as this computer's mouse and keyboard over Wi-Fi.
// Free. Works only on the same Wi-Fi: nothing goes through the internet. See https://myihsan.app/kawal
package main

import (
	"bufio"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"crypto/tls"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"encoding/pem"
	"flag"
	"fmt"
	"math/big"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"time"

	qrcode "github.com/skip2/go-qrcode"
)

const Version = "1.0.0"

// Port is the TCP port the phone connects to; the QR page is served on Port+1, only to this computer.
const Port = 47480

type Paired struct {
	Name  string `json:"name"`
	Token string `json:"token"` // SHA-256 of the token the phone keeps
	Last  int64  `json:"last"`
}

type State struct {
	mu     sync.Mutex
	dir    string
	ID     string             `json:"id"`
	Phones map[string]*Paired `json:"phones"`
	code   string
	fails  int
	cert   tls.Certificate
	fp     string
	inj    Injector
	busy   bool
	now    string // phone connected now
}

func main() {
	noBrowser := flag.Bool("nobrowser", false, "do not open the QR page in the browser")
	port := flag.Int("port", Port, "TCP port")
	forget := flag.Bool("forget", false, "forget every paired phone")
	dry := flag.Bool("dry", false, "print what the phone sends instead of moving the mouse (to test)")
	dir := flag.String("dir", "", "settings folder (default: the user's config folder)")
	fixed := flag.String("code", "", "use this pairing code (tests only)")
	flag.Parse()

	var st *State
	var err error
	if *dir != "" {
		st, err = loadFrom(*dir)
	} else {
		st, err = load()
	}
	if err != nil {
		fmt.Println("Cannot start:", err)
		pause()
		return
	}
	if *forget {
		st.Phones = map[string]*Paired{}
		st.save()
		fmt.Println("All phones forgotten.")
	}
	if *dry {
		st.inj = printInj{}
	} else {
		st.inj, err = NewInjector()
	}
	if err != nil {
		fmt.Println("Cannot control the mouse and keyboard:", err)
		pause()
		return
	}
	st.newCode()
	if *fixed != "" {
		st.code = strings.ToUpper(*fixed)
	}

	ln, err := tls.Listen("tcp", fmt.Sprintf(":%d", *port), &tls.Config{Certificates: []tls.Certificate{st.cert}, MinVersion: tls.VersionTLS12})
	if err != nil {
		fmt.Println("Cannot open port", *port, ":", err)
		pause()
		return
	}
	host := hostName()
	if !*dry {
		go advertise(host, st.ID, osName(), st.fp, *port)
		go st.qrPage(*port, *noBrowser)
	}
	st.banner(*port)
	for {
		c, err := ln.Accept()
		if err != nil {
			continue
		}
		go st.handle(c, host)
	}
}

func osName() string {
	switch runtime.GOOS {
	case "windows":
		return "win"
	case "darwin":
		return "mac"
	}
	return runtime.GOOS
}

func hostName() string {
	h, _ := os.Hostname()
	h = strings.TrimSuffix(h, ".local")
	if h == "" {
		h = "PC"
	}
	return h
}

func pause() {
	if runtime.GOOS == "windows" {
		fmt.Println("Press Enter to close.")
		bufio.NewReader(os.Stdin).ReadString('\n')
	}
}

// ---------- the QR shown on this computer ----------

func (s *State) qrText(port int) string {
	b, _ := json.Marshal(map[string]any{"host": localIP(), "port": port, "cert": s.fp, "code": s.code, "name": hostName()})
	return "myihsan-kawal:" + string(b)
}

func (s *State) banner(port int) {
	q, _ := qrcode.New(s.qrText(port), qrcode.Low)
	fmt.Println()
	fmt.Println("  My Ihsan Kawal", Version, " ·  phone as mouse & keyboard")
	fmt.Println("  On the phone: My Ihsan › Suite › Kit › Utility › Keyboard & Pad › Wi-Fi")
	fmt.Println("  Scan this QR, or pick", hostName(), "and type the code:", s.code)
	fmt.Println()
	if q != nil {
		fmt.Println(q.ToSmallString(false))
	}
	fmt.Printf("  Also at http://127.0.0.1:%d  ·  keep this window open (it can be minimised)\n\n", port+1)
}

func (s *State) qrPage(port int, noBrowser bool) {
	mux := http.NewServeMux()
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		s.mu.Lock()
		code, who := s.code, s.now
		s.mu.Unlock()
		png, _ := qrcode.Encode(s.qrText(port), qrcode.Medium, 320)
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Content-Security-Policy", "default-src 'none'; img-src data:; style-src 'unsafe-inline'")
		status := "Waiting for the phone…"
		if who != "" {
			status = "Connected: " + who
		}
		fmt.Fprintf(w, `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="4"><title>My Ihsan Kawal</title>
<body style="font:16px system-ui;background:#0b1a33;color:#fff;text-align:center;padding:24px">
<h2 style="color:#e9c46a">My Ihsan Kawal</h2><p>On the phone: My Ihsan › Suite › Kit › Utility › Keyboard &amp; Pad › Wi-Fi</p>
<img alt="QR" style="background:#fff;padding:12px;border-radius:12px" src="data:image/png;base64,%s">
<p>Or pick <b>%s</b> and type the code <b style="font-size:28px;letter-spacing:4px">%s</b></p><p>%s</p>
<p style="opacity:.6">Same Wi-Fi only. Nothing goes through the internet.</p></body>`,
			base64.StdEncoding.EncodeToString(png), htmlEsc(hostName()), code, htmlEsc(status))
	})
	srv := &http.Server{Addr: fmt.Sprintf("127.0.0.1:%d", port+1), Handler: mux}
	if !noBrowser {
		go func() { time.Sleep(600 * time.Millisecond); openBrowser(fmt.Sprintf("http://127.0.0.1:%d", port+1)) }()
	}
	srv.ListenAndServe()
}

func htmlEsc(s string) string {
	return strings.NewReplacer("&", "&amp;", "<", "&lt;", ">", "&gt;", "\"", "&quot;").Replace(s)
}

func openBrowser(u string) {
	switch runtime.GOOS {
	case "windows":
		exec.Command("rundll32", "url.dll,FileProtocolHandler", u).Start()
	case "darwin":
		exec.Command("open", u).Start()
	default:
		exec.Command("xdg-open", u).Start()
	}
}

// localIP is this computer's address on the Wi-Fi (the one used to reach the internet, without sending anything).
func localIP() string {
	c, err := net.Dial("udp", "192.0.2.1:9")
	if err == nil {
		defer c.Close()
		return c.LocalAddr().(*net.UDPAddr).IP.String()
	}
	return "127.0.0.1"
}

// ---------- one phone ----------

func (s *State) handle(c net.Conn, host string) {
	defer c.Close()
	c.SetDeadline(time.Now().Add(10 * time.Second))
	r := bufio.NewReader(c)
	h, err := readHello(r)
	if err != nil {
		return
	}
	reply, ok := s.check(h)
	reply.ID, reply.Name, reply.OS = s.ID, host, osName()
	if err := writeHello(c, reply); err != nil || !ok {
		return
	}
	s.mu.Lock()
	if s.busy {
		s.mu.Unlock()
		return
	}
	s.busy, s.now = true, h.Name
	s.mu.Unlock()
	fmt.Println(" ", time.Now().Format("15:04"), "connected:", h.Name)
	defer func() {
		s.mu.Lock()
		s.busy, s.now = false, ""
		s.mu.Unlock()
		fmt.Println(" ", time.Now().Format("15:04"), "disconnected:", h.Name)
	}()
	var wmu sync.Mutex
	pong := func() {
		wmu.Lock()
		c.SetWriteDeadline(time.Now().Add(5 * time.Second))
		c.Write([]byte{'P'})
		wmu.Unlock()
	}
	// the phone pings every 3 s while idle: 15 s of silence means it is gone
	dc := &deadlineConn{Conn: c}
	Serve(bufio.NewReader(dc), s.inj, pong)
}

type deadlineConn struct{ net.Conn }

func (d *deadlineConn) Read(b []byte) (int, error) {
	d.Conn.SetReadDeadline(time.Now().Add(15 * time.Second))
	return d.Conn.Read(b)
}

// check accepts a phone paired before (token) or a new one with the code on this screen.
func (s *State) check(h Hello) (HelloReply, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if h.Token != "" {
		p := s.Phones[h.ID]
		sum := sha256.Sum256([]byte(h.Token))
		if p != nil && subtle.ConstantTimeCompare([]byte(p.Token), []byte(hex.EncodeToString(sum[:]))) == 1 {
			p.Last = time.Now().Unix()
			s.save()
			return HelloReply{OK: true}, true
		}
		return HelloReply{Err: "token"}, false
	}
	if h.Code == "" || subtle.ConstantTimeCompare([]byte(strings.ToUpper(strings.TrimSpace(h.Code))), []byte(s.code)) != 1 {
		s.fails++
		if s.fails >= 5 { // too many wrong codes: a new code
			s.newCodeLocked()
			fmt.Println("  Too many wrong codes. New code:", s.code)
		}
		return HelloReply{Err: "code"}, false
	}
	tok := randStr(24)
	sum := sha256.Sum256([]byte(tok))
	id := h.ID
	if id == "" {
		id = randStr(9)
	}
	s.Phones[id] = &Paired{Name: h.Name, Token: hex.EncodeToString(sum[:]), Last: time.Now().Unix()}
	s.save()
	s.newCodeLocked() // a code works once
	return HelloReply{OK: true, Token: tok}, true
}

const codeChars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

func (s *State) newCode() { s.mu.Lock(); s.newCodeLocked(); s.mu.Unlock() }
func (s *State) newCodeLocked() {
	b := make([]byte, 6)
	rand.Read(b)
	for i := range b {
		b[i] = codeChars[int(b[i])%len(codeChars)]
	}
	s.code, s.fails = string(b), 0
}

func randStr(n int) string {
	b := make([]byte, n)
	rand.Read(b)
	return base64.RawURLEncoding.EncodeToString(b)
}

// ---------- settings and the certificate, kept in the user's config folder ----------

func load() (*State, error) {
	base, err := os.UserConfigDir()
	if err != nil {
		base = "."
	}
	dir := filepath.Join(base, "MyIhsanKawal")
	return loadFrom(dir)
}

func loadFrom(dir string) (*State, error) {
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return nil, err
	}
	s := &State{dir: dir, Phones: map[string]*Paired{}}
	if b, err := os.ReadFile(filepath.Join(dir, "kawal.json")); err == nil {
		json.Unmarshal(b, s)
		if s.Phones == nil {
			s.Phones = map[string]*Paired{}
		}
	}
	if s.ID == "" {
		s.ID = randStr(9)
		s.save()
	}
	cf, kf := filepath.Join(dir, "cert.pem"), filepath.Join(dir, "key.pem")
	cert, err := tls.LoadX509KeyPair(cf, kf)
	if err != nil {
		if err := makeCert(cf, kf); err != nil {
			return nil, err
		}
		if cert, err = tls.LoadX509KeyPair(cf, kf); err != nil {
			return nil, err
		}
	}
	s.cert = cert
	sum := sha256.Sum256(cert.Certificate[0])
	s.fp = hex.EncodeToString(sum[:])
	return s, nil
}

func (s *State) save() {
	b, _ := json.MarshalIndent(s, "", " ")
	os.WriteFile(filepath.Join(s.dir, "kawal.json"), b, 0o600)
}

func makeCert(cf, kf string) error {
	k, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		return err
	}
	sn, _ := rand.Int(rand.Reader, big.NewInt(1<<62))
	t := &x509.Certificate{SerialNumber: sn, Subject: pkix.Name{CommonName: "My Ihsan Kawal"}, NotBefore: time.Now().Add(-time.Hour),
		NotAfter: time.Now().AddDate(20, 0, 0), KeyUsage: x509.KeyUsageDigitalSignature, ExtKeyUsage: []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth}}
	der, err := x509.CreateCertificate(rand.Reader, t, t, &k.PublicKey, k)
	if err != nil {
		return err
	}
	kb, _ := x509.MarshalECPrivateKey(k)
	if err := os.WriteFile(cf, pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: der}), 0o600); err != nil {
		return err
	}
	return os.WriteFile(kf, pem.EncodeToMemory(&pem.Block{Type: "EC PRIVATE KEY", Bytes: kb}), 0o600)
}

// printInj shows what arrives (-dry).
type printInj struct{}

func (printInj) Key(m, u int, d bool) { fmt.Printf("key %d %d %v\n", m, u, d) }
func (printInj) Text(s string)        { fmt.Printf("text %q\n", s) }
func (printInj) Move(dx, dy int)      { fmt.Printf("move %d %d\n", dx, dy) }
func (printInj) Buttons(c, n int)     { fmt.Printf("buttons %d\n", n) }
func (printInj) Wheel(v, h int)       { fmt.Printf("wheel %d %d\n", v, h) }
func (printInj) Media(u int)          { fmt.Printf("media %x\n", u) }
