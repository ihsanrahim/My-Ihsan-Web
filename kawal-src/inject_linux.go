//go:build linux

package main

import (
	"encoding/binary"
	"errors"
	"os"
	"syscall"
	"time"
)

// Linux: a virtual keyboard + mouse through /dev/uinput (works on X11 and Wayland).
// Needs write access to /dev/uinput, e.g. `sudo setfacl -m u:$USER:rw /dev/uinput` or a udev rule (see myihsan.app/kawal).
// Text outside the US keyboard (Arabic, emoji) is skipped: Linux has no common way to type Unicode from a virtual keyboard.

const (
	evSyn = 0x00
	evKey = 0x01
	evRel = 0x02

	relX      = 0x00
	relY      = 0x01
	relHWheel = 0x06
	relWheel  = 0x08

	uiSetEvBit  = 0x40045564
	uiSetKeyBit = 0x40045565
	uiSetRelBit = 0x40045566
	uiDevCreate = 0x5501
)

// HID usage → Linux key code (the kernel's own hid_keyboard table)
var hidToLinux = [256]uint16{
	0, 0, 0, 0, 30, 48, 46, 32, 18, 33, 34, 35, 23, 36, 37, 38,
	50, 49, 24, 25, 16, 19, 31, 20, 22, 47, 17, 45, 21, 44, 2, 3,
	4, 5, 6, 7, 8, 9, 10, 11, 28, 1, 14, 15, 57, 12, 13, 26,
	27, 43, 43, 39, 40, 41, 51, 52, 53, 58, 59, 60, 61, 62, 63, 64,
	65, 66, 67, 68, 87, 88, 99, 70, 119, 110, 102, 104, 111, 107, 109, 106,
	105, 108, 103, 69, 98, 55, 74, 78, 96, 79, 80, 81, 75, 76, 77, 71,
	72, 73, 82, 83, 86, 127, 116, 117,
	0xE0: 29, 0xE1: 42, 0xE2: 56, 0xE3: 125, 0xE4: 97, 0xE5: 54, 0xE6: 100, 0xE7: 126,
}

var modKeys = []struct{ bit, key int }{{1, 29}, {2, 42}, {4, 56}, {8, 125}}

type linInj struct{ f *os.File }

func ioctl(fd uintptr, req, arg uintptr) error {
	if _, _, e := syscall.Syscall(syscall.SYS_IOCTL, fd, req, arg); e != 0 {
		return e
	}
	return nil
}

func NewInjector() (Injector, error) {
	f, err := os.OpenFile("/dev/uinput", os.O_WRONLY|syscall.O_NONBLOCK, 0)
	if err != nil {
		return nil, errors.New("no access to /dev/uinput. Run: sudo setfacl -m u:$USER:rw /dev/uinput  (see myihsan.app/kawal)")
	}
	fd := f.Fd()
	ioctl(fd, uiSetEvBit, evKey)
	ioctl(fd, uiSetEvBit, evRel)
	for k := 1; k < 256; k++ {
		ioctl(fd, uiSetKeyBit, uintptr(k))
	}
	for _, k := range []int{0x110, 0x111, 0x112, 0x113, 0x114, 113, 114, 115, 163, 164, 165, 166, 158, 159} { // buttons, media, back/forward
		ioctl(fd, uiSetKeyBit, uintptr(k))
	}
	for _, r := range []int{relX, relY, relWheel, relHWheel} {
		ioctl(fd, uiSetRelBit, uintptr(r))
	}
	// struct uinput_user_dev: name[80], input_id (4 × u16), ff_effects_max u32, absmax/absmin/absfuzz/absflat [64]i32
	dev := make([]byte, 80+8+4+64*4*4)
	copy(dev, "My Ihsan Kawal")
	binary.LittleEndian.PutUint16(dev[80:], 0x06) // BUS_VIRTUAL
	binary.LittleEndian.PutUint16(dev[82:], 0x1209)
	binary.LittleEndian.PutUint16(dev[84:], 0x4B57)
	binary.LittleEndian.PutUint16(dev[86:], 1)
	if _, err := f.Write(dev); err != nil {
		return nil, err
	}
	if err := ioctl(fd, uiDevCreate, 0); err != nil {
		return nil, err
	}
	time.Sleep(300 * time.Millisecond) // let the desktop pick up the new device
	return &linInj{f: f}, nil
}

func (l *linInj) ev(t, code uint16, v int32) {
	// struct input_event on 64-bit: timeval (16), type u16, code u16, value i32
	b := make([]byte, 24)
	binary.LittleEndian.PutUint16(b[16:], t)
	binary.LittleEndian.PutUint16(b[18:], code)
	binary.LittleEndian.PutUint32(b[20:], uint32(v))
	l.f.Write(b)
}
func (l *linInj) syn() { l.ev(evSyn, 0, 0) }

func (l *linInj) Key(mods, u int, down bool) {
	if u < 0 || u > 255 || hidToLinux[u] == 0 {
		return
	}
	v := int32(0)
	if down {
		v = 1
		for _, m := range modKeys {
			if mods&m.bit != 0 {
				l.ev(evKey, uint16(m.key), 1)
			}
		}
	}
	l.ev(evKey, hidToLinux[u], v)
	if !down {
		for _, m := range modKeys {
			if mods&m.bit != 0 {
				l.ev(evKey, uint16(m.key), 0)
			}
		}
	}
	l.syn()
}

func (l *linInj) Text(s string) {
	for _, r := range s {
		u, sh, ok := usAscii(r)
		if !ok {
			continue
		}
		m := 0
		if sh {
			m = 2
		}
		l.Key(m, u, true)
		l.Key(m, u, false)
	}
}

func (l *linInj) Move(dx, dy int) {
	if dx != 0 {
		l.ev(evRel, relX, int32(dx))
	}
	if dy != 0 {
		l.ev(evRel, relY, int32(dy))
	}
	l.syn()
}

func (l *linInj) Buttons(changed, now int) {
	for i, code := range []uint16{0x110, 0x111, 0x112, 0x113, 0x114} { // left, right, middle, side (back), extra (forward)
		bit := 1 << i
		if changed&bit != 0 {
			v := int32(0)
			if now&bit != 0 {
				v = 1
			}
			l.ev(evKey, code, v)
		}
	}
	l.syn()
}

func (l *linInj) Wheel(v, h int) {
	if v != 0 {
		l.ev(evRel, relWheel, int32(v))
	}
	if h != 0 {
		l.ev(evRel, relHWheel, int32(h))
	}
	l.syn()
}

func (l *linInj) Media(u int) {
	m := map[int]uint16{0xCD: 164, 0xB5: 163, 0xB6: 165, 0xB7: 166, 0xE9: 115, 0xEA: 114, 0xE2: 113, 0x224: 158, 0x225: 159}
	if k, ok := m[u]; ok {
		l.ev(evKey, k, 1)
		l.syn()
		l.ev(evKey, k, 0)
		l.syn()
	}
}
