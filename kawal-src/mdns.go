package main

// A small mDNS responder so the phone finds this computer by name (_myihsan-kawal._tcp.local), like a printer.
// It answers questions for our service only and announces itself at start.

import (
	"net"
	"strings"
	"time"

	"golang.org/x/net/dns/dnsmessage"
	"golang.org/x/net/ipv4"
)

const svcType = "_myihsan-kawal._tcp.local."

func advertise(host, id, osn, fp string, port int) {
	group := &net.UDPAddr{IP: net.IPv4(224, 0, 0, 251), Port: 5353}
	c, err := net.ListenPacket("udp4", "0.0.0.0:5353")
	if err != nil {
		return // another responder holds the port without SO_REUSEADDR: the phone can still use the QR
	}
	p := ipv4.NewPacketConn(c)
	ifs, _ := net.Interfaces()
	for _, i := range ifs {
		if i.Flags&net.FlagMulticast != 0 && i.Flags&net.FlagUp != 0 {
			p.JoinGroup(&i, group)
		}
	}
	p.SetMulticastTTL(255)
	inst := strings.ReplaceAll(host, ".", "-") + "." + svcType
	hostFQ := strings.ReplaceAll(host, ".", "-") + "-kawal.local."
	answer := func() []byte {
		return mdnsAnswer(inst, hostFQ, net.ParseIP(localIP()), port, []string{"name=" + host, "id=" + id, "os=" + osn, "fp=" + fp, "v=1"})
	}
	for i := 0; i < 3; i++ { // announce
		c.WriteTo(answer(), group)
		time.Sleep(time.Second)
	}
	buf := make([]byte, 9000)
	for {
		n, from, err := c.ReadFrom(buf)
		if err != nil {
			return
		}
		if asksFor(buf[:n], inst) {
			c.WriteTo(answer(), group)
			_ = from
		}
	}
}

// asksFor: is this an mDNS question about our service type, our instance, or "all services"?
func asksFor(b []byte, inst string) bool {
	var p dnsmessage.Parser
	h, err := p.Start(b)
	if err != nil || h.Response {
		return false
	}
	for {
		q, err := p.Question()
		if err != nil {
			return false
		}
		n := strings.ToLower(q.Name.String())
		if n == svcType || n == strings.ToLower(inst) || n == "_services._dns-sd._udp.local." {
			return true
		}
	}
}

func mdnsAnswer(inst, host string, ip net.IP, port int, txt []string) []byte {
	b := dnsmessage.NewBuilder(nil, dnsmessage.Header{Response: true, Authoritative: true})
	b.EnableCompression()
	b.StartAnswers()
	nm := func(s string) dnsmessage.Name { return dnsmessage.MustNewName(s) }
	hdr := func(name string, t dnsmessage.Type, ttl uint32, flush bool) dnsmessage.ResourceHeader {
		cl := dnsmessage.ClassINET
		if flush {
			cl |= 1 << 15
		}
		return dnsmessage.ResourceHeader{Name: nm(name), Type: t, Class: cl, TTL: ttl}
	}
	b.PTRResource(hdr(svcType, dnsmessage.TypePTR, 4500, false), dnsmessage.PTRResource{PTR: nm(inst)})
	b.SRVResource(hdr(inst, dnsmessage.TypeSRV, 120, true), dnsmessage.SRVResource{Port: uint16(port), Target: nm(host)})
	b.TXTResource(hdr(inst, dnsmessage.TypeTXT, 4500, true), dnsmessage.TXTResource{TXT: txt})
	if v4 := ip.To4(); v4 != nil {
		var a [4]byte
		copy(a[:], v4)
		b.AResource(hdr(host, dnsmessage.TypeA, 120, true), dnsmessage.AResource{A: a})
	}
	out, _ := b.Finish()
	return out
}
