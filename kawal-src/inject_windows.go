//go:build windows

package main

import (
	"syscall"
	"unsafe"
)

// Windows: SendInput from user32 (no driver, no admin). Text is typed as Unicode, so any script works.

var (
	user32    = syscall.NewLazyDLL("user32.dll")
	sendInput = user32.NewProc("SendInput")
)

const (
	inMouse    = 0
	inKeyboard = 1

	keyExtended = 0x0001
	keyUp       = 0x0002
	keyUnicode  = 0x0004

	mMove     = 0x0001
	mLDown    = 0x0002
	mLUp      = 0x0004
	mRDown    = 0x0008
	mRUp      = 0x0010
	mMDown    = 0x0020
	mMUp      = 0x0040
	mXDown    = 0x0080
	mXUp      = 0x0100
	mWheel    = 0x0800
	mHWheel   = 0x1000
	wheelUnit = 120
)

// INPUT is 40 bytes on 64-bit Windows: type (4) + padding (4) + the 32-byte union.
type input struct {
	typ uint32
	_   uint32
	u   [32]byte
}

type keybd struct {
	vk, scan uint16
	flags    uint32
	time     uint32
	_        uint32
	extra    uintptr
}

type mouse struct {
	dx, dy      int32
	data, flags uint32
	time        uint32
	_           uint32
	extra       uintptr
}

type winInj struct{}

func NewInjector() (Injector, error) { return winInj{}, nil }

func send(in []input) {
	if len(in) == 0 {
		return
	}
	sendInput.Call(uintptr(len(in)), uintptr(unsafe.Pointer(&in[0])), unsafe.Sizeof(in[0]))
}

func kin(vk, scan uint16, flags uint32) input {
	var i input
	i.typ = inKeyboard
	*(*keybd)(unsafe.Pointer(&i.u[0])) = keybd{vk: vk, scan: scan, flags: flags}
	return i
}

func mouseIn(dx, dy int32, data, flags uint32) input {
	var i input
	i.typ = inMouse
	*(*mouse)(unsafe.Pointer(&i.u[0])) = mouse{dx: dx, dy: dy, data: data, flags: flags}
	return i
}

// HID usage → Windows virtual key
func vk(u int) (uint16, bool) {
	switch {
	case u >= 0x04 && u <= 0x1D:
		return uint16('A' + u - 0x04), false
	case u >= 0x1E && u <= 0x26:
		return uint16('1' + u - 0x1E), false
	case u == 0x27:
		return '0', false
	case u >= 0x3A && u <= 0x45:
		return uint16(0x70 + u - 0x3A), false
	}
	m := map[int][2]uint16{0x28: {0x0D, 0}, 0x29: {0x1B, 0}, 0x2A: {0x08, 0}, 0x2B: {0x09, 0}, 0x2C: {0x20, 0}, 0x2D: {0xBD, 0}, 0x2E: {0xBB, 0},
		0x2F: {0xDB, 0}, 0x30: {0xDD, 0}, 0x31: {0xDC, 0}, 0x32: {0xDE, 0}, 0x33: {0xBA, 0}, 0x34: {0xDE, 0}, 0x35: {0xC0, 0}, 0x36: {0xBC, 0},
		0x37: {0xBE, 0}, 0x38: {0xBF, 0}, 0x39: {0x14, 0}, 0x46: {0x2C, 1}, 0x47: {0x91, 0}, 0x48: {0x13, 0}, 0x49: {0x2D, 1}, 0x4A: {0x24, 1},
		0x4B: {0x21, 1}, 0x4C: {0x2E, 1}, 0x4D: {0x23, 1}, 0x4E: {0x22, 1}, 0x4F: {0x27, 1}, 0x50: {0x25, 1}, 0x51: {0x28, 1}, 0x52: {0x26, 1},
		0x64: {0xE2, 0}, 0x65: {0x5D, 1}, 0xE0: {0xA2, 0}, 0xE1: {0xA0, 0}, 0xE2: {0xA4, 0}, 0xE3: {0x5B, 1}}
	if v, ok := m[u]; ok {
		return v[0], true
	}
	return 0, false
}

func ext(u int) uint32 {
	if u >= 0x46 && u <= 0x52 || u == 0x65 || u == 0xE3 {
		return keyExtended
	}
	return 0
}

var modVK = []struct {
	bit int
	vk  uint16
	ext uint32
}{{1, 0xA2, 0}, {2, 0xA0, 0}, {4, 0xA4, 0}, {8, 0x5B, keyExtended}}

func (winInj) Key(mods, u int, down bool) {
	k, ok := vk(u)
	if !ok {
		return
	}
	var in []input
	if down {
		for _, m := range modVK {
			if mods&m.bit != 0 {
				in = append(in, kin(m.vk, 0, m.ext))
			}
		}
		in = append(in, kin(k, 0, ext(u)))
	} else {
		in = append(in, kin(k, 0, ext(u)|keyUp))
		for i := len(modVK) - 1; i >= 0; i-- {
			if mods&modVK[i].bit != 0 {
				in = append(in, kin(modVK[i].vk, 0, modVK[i].ext|keyUp))
			}
		}
	}
	send(in)
}

func (winInj) Text(s string) {
	var in []input
	for _, r := range s {
		if r == '\n' {
			in = append(in, kin(0x0D, 0, 0), kin(0x0D, 0, keyUp))
			continue
		}
		for _, c := range utf16(r) {
			in = append(in, kin(0, c, keyUnicode), kin(0, c, keyUnicode|keyUp))
		}
	}
	send(in)
}

func utf16(r rune) []uint16 {
	if r < 0x10000 {
		return []uint16{uint16(r)}
	}
	r -= 0x10000
	return []uint16{uint16(0xD800 + (r >> 10)), uint16(0xDC00 + (r & 0x3FF))}
}

func (winInj) Move(dx, dy int) { send([]input{mouseIn(int32(dx), int32(dy), 0, mMove)}) }

func (winInj) Buttons(changed, now int) {
	var in []input
	type b struct {
		bit      int
		down, up uint32
		data     uint32
	}
	for _, x := range []b{{1, mLDown, mLUp, 0}, {2, mRDown, mRUp, 0}, {4, mMDown, mMUp, 0}, {8, mXDown, mXUp, 1}, {16, mXDown, mXUp, 2}} {
		if changed&x.bit == 0 {
			continue
		}
		f := x.up
		if now&x.bit != 0 {
			f = x.down
		}
		in = append(in, mouseIn(0, 0, x.data, f))
	}
	send(in)
}

func (winInj) Wheel(v, h int) {
	var in []input
	if v != 0 {
		in = append(in, mouseIn(0, 0, uint32(int32(v*wheelUnit)), mWheel))
	}
	if h != 0 {
		in = append(in, mouseIn(0, 0, uint32(int32(h*wheelUnit)), mHWheel))
	}
	send(in)
}

func (winInj) Media(u int) {
	m := map[int]uint16{0xCD: 0xB3, 0xB5: 0xB0, 0xB6: 0xB1, 0xB7: 0xB2, 0xE9: 0xAF, 0xEA: 0xAE, 0xE2: 0xAD, 0x224: 0xA6, 0x225: 0xA7}
	if k, ok := m[u]; ok {
		send([]input{kin(k, 0, keyExtended), kin(k, 0, keyExtended|keyUp)})
	}
}
