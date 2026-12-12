//go:build darwin

package main

// macOS: Quartz events (CGEventPost). Needs one-time permission: System Settings › Privacy & Security › Accessibility › My Ihsan Kawal
// (or the Terminal it runs in). Text is typed as Unicode, so any script works. Media keys are system-defined NSEvents.

/*
#cgo CFLAGS: -x objective-c -mmacosx-version-min=10.15
#cgo LDFLAGS: -framework ApplicationServices -framework AppKit
#include <ApplicationServices/ApplicationServices.h>
#import <AppKit/AppKit.h>

static int btnState = 0;

static CGPoint curPos(void) { CGEventRef e = CGEventCreate(NULL); CGPoint p = CGEventGetLocation(e); CFRelease(e); return p; }

static void kKey(int code, int down, unsigned long long flags) {
	CGEventRef e = CGEventCreateKeyboardEvent(NULL, (CGKeyCode)code, down ? true : false);
	CGEventSetFlags(e, (CGEventFlags)flags);
	CGEventPost(kCGHIDEventTap, e); CFRelease(e);
}

static void kText(const UniChar *s, int n) {
	for (int i = 0; i < n; i += 16) {
		int m = n - i < 16 ? n - i : 16;
		CGEventRef d = CGEventCreateKeyboardEvent(NULL, 0, true); CGEventKeyboardSetUnicodeString(d, m, s + i); CGEventPost(kCGHIDEventTap, d); CFRelease(d);
		CGEventRef u = CGEventCreateKeyboardEvent(NULL, 0, false); CGEventKeyboardSetUnicodeString(u, m, s + i); CGEventPost(kCGHIDEventTap, u); CFRelease(u);
	}
}

static void kMove(int dx, int dy) {
	CGPoint p = curPos(); p.x += dx; p.y += dy;
	CGRect b = CGDisplayBounds(CGMainDisplayID());
	uint32_t n = 0; CGDirectDisplayID ids[16]; CGGetActiveDisplayList(16, ids, &n);
	for (uint32_t i = 0; i < n; i++) b = CGRectUnion(b, CGDisplayBounds(ids[i]));
	if (p.x < b.origin.x) p.x = b.origin.x; if (p.y < b.origin.y) p.y = b.origin.y;
	if (p.x > b.origin.x + b.size.width - 1) p.x = b.origin.x + b.size.width - 1; if (p.y > b.origin.y + b.size.height - 1) p.y = b.origin.y + b.size.height - 1;
	CGEventType t = kCGEventMouseMoved; CGMouseButton mb = kCGMouseButtonLeft;
	if (btnState & 1) t = kCGEventLeftMouseDragged; else if (btnState & 2) { t = kCGEventRightMouseDragged; mb = kCGMouseButtonRight; } else if (btnState & 4) { t = kCGEventOtherMouseDragged; mb = kCGMouseButtonCenter; }
	CGEventRef e = CGEventCreateMouseEvent(NULL, t, p, mb);
	CGEventSetIntegerValueField(e, kCGMouseEventDeltaX, dx); CGEventSetIntegerValueField(e, kCGMouseEventDeltaY, dy);
	CGEventPost(kCGHIDEventTap, e); CFRelease(e);
}

static void kButton(int bit, int down) {
	CGPoint p = curPos(); CGEventType t; CGMouseButton mb;
	if (bit == 1) { t = down ? kCGEventLeftMouseDown : kCGEventLeftMouseUp; mb = kCGMouseButtonLeft; }
	else if (bit == 2) { t = down ? kCGEventRightMouseDown : kCGEventRightMouseUp; mb = kCGMouseButtonRight; }
	else { t = down ? kCGEventOtherMouseDown : kCGEventOtherMouseUp; mb = bit == 4 ? kCGMouseButtonCenter : (bit == 8 ? 3 : 4); }
	if (down) btnState |= bit; else btnState &= ~bit;
	CGEventRef e = CGEventCreateMouseEvent(NULL, t, p, mb);
	if (bit >= 4) CGEventSetIntegerValueField(e, kCGMouseEventButtonNumber, bit == 4 ? 2 : (bit == 8 ? 3 : 4));
	CGEventPost(kCGHIDEventTap, e); CFRelease(e);
}

static void kWheel(int v, int h) {
	CGEventRef e = CGEventCreateScrollWheelEvent(NULL, kCGScrollEventUnitLine, 2, v, h);
	CGEventPost(kCGHIDEventTap, e); CFRelease(e);
}

static void kMedia(int key) {
	@autoreleasepool {
		for (int down = 1; down >= 0; down--) {
			NSEvent *ev = [NSEvent otherEventWithType:NSEventTypeSystemDefined location:NSZeroPoint modifierFlags:(down ? 0xa00 : 0xb00)
				timestamp:0 windowNumber:0 context:nil subtype:8 data1:((key << 16) | ((down ? 0xa : 0xb) << 8)) data2:-1];
			CGEventPost(kCGHIDEventTap, [ev CGEvent]);
		}
	}
}

static int trusted(void) {
	NSDictionary *o = @{(__bridge id)kAXTrustedCheckOptionPrompt: @YES};
	return AXIsProcessTrustedWithOptions((__bridge CFDictionaryRef)o) ? 1 : 0;
}
*/
import "C"

import (
	"fmt"
	"unicode/utf16"
	"unsafe"
)

type macInj struct{}

func NewInjector() (Injector, error) {
	if C.trusted() == 0 {
		fmt.Println("  Allow My Ihsan Kawal in System Settings › Privacy & Security › Accessibility, then open it again.")
	}
	return macInj{}, nil
}

// HID usage → macOS virtual key code
var macKey = map[int]int{
	0x04: 0x00, 0x05: 0x0B, 0x06: 0x08, 0x07: 0x02, 0x08: 0x0E, 0x09: 0x03, 0x0A: 0x05, 0x0B: 0x04, 0x0C: 0x22, 0x0D: 0x26,
	0x0E: 0x28, 0x0F: 0x25, 0x10: 0x2E, 0x11: 0x2D, 0x12: 0x1F, 0x13: 0x23, 0x14: 0x0C, 0x15: 0x0F, 0x16: 0x01, 0x17: 0x11,
	0x18: 0x20, 0x19: 0x09, 0x1A: 0x0D, 0x1B: 0x07, 0x1C: 0x10, 0x1D: 0x06,
	0x1E: 0x12, 0x1F: 0x13, 0x20: 0x14, 0x21: 0x15, 0x22: 0x17, 0x23: 0x16, 0x24: 0x1A, 0x25: 0x1C, 0x26: 0x19, 0x27: 0x1D,
	0x28: 0x24, 0x29: 0x35, 0x2A: 0x33, 0x2B: 0x30, 0x2C: 0x31, 0x2D: 0x1B, 0x2E: 0x18, 0x2F: 0x21, 0x30: 0x1E, 0x31: 0x2A,
	0x32: 0x2A, 0x33: 0x29, 0x34: 0x27, 0x35: 0x32, 0x36: 0x2B, 0x37: 0x2F, 0x38: 0x2C, 0x39: 0x39,
	0x3A: 0x7A, 0x3B: 0x78, 0x3C: 0x63, 0x3D: 0x76, 0x3E: 0x60, 0x3F: 0x61, 0x40: 0x62, 0x41: 0x64, 0x42: 0x65, 0x43: 0x6D, 0x44: 0x67, 0x45: 0x6F,
	0x49: 0x72, 0x4A: 0x73, 0x4B: 0x74, 0x4C: 0x75, 0x4D: 0x77, 0x4E: 0x79, 0x4F: 0x7C, 0x50: 0x7B, 0x51: 0x7D, 0x52: 0x7E, 0x64: 0x0A,
	0xE0: 0x3B, 0xE1: 0x38, 0xE2: 0x3A, 0xE3: 0x37,
}

func macFlags(mods int) C.ulonglong {
	var f uint64
	if mods&1 != 0 {
		f |= 0x40000
	}
	if mods&2 != 0 {
		f |= 0x20000
	}
	if mods&4 != 0 {
		f |= 0x80000
	}
	if mods&8 != 0 {
		f |= 0x100000
	}
	return C.ulonglong(f)
}

func (macInj) Key(mods, u int, down bool) {
	k, ok := macKey[u]
	if !ok {
		return
	}
	d := 0
	if down {
		d = 1
	}
	C.kKey(C.int(k), C.int(d), macFlags(mods))
}

func (macInj) Text(s string) {
	u := utf16.Encode([]rune(s))
	if len(u) == 0 {
		return
	}
	C.kText((*C.UniChar)(unsafe.Pointer(&u[0])), C.int(len(u)))
}

func (macInj) Move(dx, dy int) { C.kMove(C.int(dx), C.int(dy)) }

func (macInj) Buttons(changed, now int) {
	for _, bit := range []int{1, 2, 4, 8, 16} {
		if changed&bit != 0 {
			d := 0
			if now&bit != 0 {
				d = 1
			}
			C.kButton(C.int(bit), C.int(d))
		}
	}
}

func (macInj) Wheel(v, h int) { C.kWheel(C.int(v), C.int(h)) }

func (macInj) Media(u int) {
	// NX_KEYTYPE_*: play 16, next 17, previous 18, sound up 0, down 1, mute 7
	m := map[int]int{0xCD: 16, 0xB5: 17, 0xB6: 18, 0xE9: 0, 0xEA: 1, 0xE2: 7}
	if k, ok := m[u]; ok {
		C.kMedia(C.int(k))
	} else if u == 0x224 { // AC Back: ⌘[
		C.kKey(0x21, 1, macFlags(8))
		C.kKey(0x21, 0, macFlags(8))
	}
}
