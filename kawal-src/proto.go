package main

// The phone side is My Ihsan › Suite › Kit › Utility › Keyboard & Pad (Wi-Fi mode).
//
// After TLS: hello 'H' u16(len) JSON both ways, then frames (little-endian):
//   K mods u16(usage) down   one key (HID usage), modifiers ctrl 1, shift 2, alt 4, gui 8
//   T u16(len) UTF-8         text, any script (Arabic, emoji)
//   M i16 i16                pointer move
//   B bits                   buttons: 1 left, 2 right, 4 middle, 8 back, 16 forward
//   W i8 i8                  wheel (vertical, horizontal), in notches
//   C u16                    consumer key (play 0xCD, next 0xB5, prev 0xB6, vol 0xE9 / 0xEA, mute 0xE2, AC Back 0x224)
//   P                        ping; answered with P

import (
	"bufio"
	"encoding/binary"
	"encoding/json"
	"errors"
	"io"
)

// Injector turns frames into real input on this computer.
type Injector interface {
	Key(mods int, usage int, down bool)
	Text(s string)
	Move(dx, dy int)
	Buttons(changed, now int)
	Wheel(v, h int)
	Media(usage int)
}

type Hello struct {
	V     int    `json:"v"`
	Code  string `json:"code,omitempty"`
	Token string `json:"token,omitempty"`
	ID    string `json:"id"`
	Name  string `json:"name"`
}

type HelloReply struct {
	OK    bool   `json:"ok"`
	Err   string `json:"err,omitempty"`
	Token string `json:"token,omitempty"`
	ID    string `json:"id,omitempty"`
	Name  string `json:"name,omitempty"`
	OS    string `json:"os,omitempty"`
}

func readHello(r *bufio.Reader) (Hello, error) {
	var h Hello
	t, err := r.ReadByte()
	if err != nil {
		return h, err
	}
	if t != 'H' {
		return h, errors.New("no hello")
	}
	var n uint16
	if err := binary.Read(r, binary.LittleEndian, &n); err != nil {
		return h, err
	}
	if n > 4096 {
		return h, errors.New("hello too long")
	}
	b := make([]byte, n)
	if _, err := io.ReadFull(r, b); err != nil {
		return h, err
	}
	err = json.Unmarshal(b, &h)
	return h, err
}

func writeHello(w io.Writer, r HelloReply) error {
	b, _ := json.Marshal(r)
	out := []byte{'H', byte(len(b)), byte(len(b) >> 8)}
	_, err := w.Write(append(out, b...))
	return err
}

// Serve reads frames until the phone goes away. pong is called for each ping.
func Serve(r *bufio.Reader, in Injector, pong func()) error {
	btns := 0
	u16 := func() (int, error) {
		var v uint16
		err := binary.Read(r, binary.LittleEndian, &v)
		return int(v), err
	}
	i16 := func() (int, error) {
		var v int16
		err := binary.Read(r, binary.LittleEndian, &v)
		return int(v), err
	}
	for {
		t, err := r.ReadByte()
		if err != nil {
			return err
		}
		switch t {
		case 'K':
			m, err := r.ReadByte()
			if err != nil {
				return err
			}
			u, err := u16()
			if err != nil {
				return err
			}
			d, err := r.ReadByte()
			if err != nil {
				return err
			}
			in.Key(int(m), u, d != 0)
		case 'T':
			n, err := u16()
			if err != nil {
				return err
			}
			b := make([]byte, n)
			if _, err := io.ReadFull(r, b); err != nil {
				return err
			}
			in.Text(string(b))
		case 'M':
			dx, err := i16()
			if err != nil {
				return err
			}
			dy, err := i16()
			if err != nil {
				return err
			}
			in.Move(dx, dy)
		case 'B':
			b, err := r.ReadByte()
			if err != nil {
				return err
			}
			now := int(b) & 31
			if now != btns {
				in.Buttons(now^btns, now)
				btns = now
			}
		case 'W':
			v, err := r.ReadByte()
			if err != nil {
				return err
			}
			h, err := r.ReadByte()
			if err != nil {
				return err
			}
			in.Wheel(int(int8(v)), int(int8(h)))
		case 'C':
			u, err := u16()
			if err != nil {
				return err
			}
			in.Media(u)
		case 'P':
			pong()
		default:
			return errors.New("unknown frame")
		}
	}
}

// usAscii maps a character to a HID usage + shift on a US keyboard (used where the system cannot type Unicode directly).
func usAscii(c rune) (usage int, shift bool, ok bool) {
	switch {
	case c >= 'a' && c <= 'z':
		return 4 + int(c-'a'), false, true
	case c >= 'A' && c <= 'Z':
		return 4 + int(c-'A'), true, true
	case c >= '1' && c <= '9':
		return 0x1E + int(c-'1'), false, true
	case c == '0':
		return 0x27, false, true
	}
	const shifted = "!@#$%^&*()"
	for i, s := range shifted {
		if s == c {
			return 0x1E + i, true, true
		}
	}
	m := map[rune][2]int{' ': {0x2C, 0}, '\n': {0x28, 0}, '\t': {0x2B, 0}, '-': {0x2D, 0}, '_': {0x2D, 1}, '=': {0x2E, 0}, '+': {0x2E, 1},
		'[': {0x2F, 0}, '{': {0x2F, 1}, ']': {0x30, 0}, '}': {0x30, 1}, '\\': {0x31, 0}, '|': {0x31, 1}, ';': {0x33, 0}, ':': {0x33, 1},
		'\'': {0x34, 0}, '"': {0x34, 1}, '`': {0x35, 0}, '~': {0x35, 1}, ',': {0x36, 0}, '<': {0x36, 1}, '.': {0x37, 0}, '>': {0x37, 1}, '/': {0x38, 0}, '?': {0x38, 1}}
	if v, ok := m[c]; ok {
		return v[0], v[1] == 1, true
	}
	return 0, false, false
}
