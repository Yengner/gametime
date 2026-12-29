// Command gate is the agent's only way out. It lets through a short list of sites.
package main

import (
	"io"
	"log"
	"net"
	"net/http"
	"slices"
	"time"
)

var allowed = []string{
	"api.anthropic.com",   // Claude
	"claude.ai",           // signing in
	"platform.claude.com", // signing in
	"registry.npmjs.org",  // npm packages
	"proxy.golang.org",    // Go packages
	"sum.golang.org",      // checks that Go packages weren't changed
}

func main() {
	go showApp()
	log.Println("gate is open for", allowed)
	log.Fatal(http.ListenAndServe(":3128", http.HandlerFunc(tunnel)))
}

// tunnel connects the agent to an allowed site. It can't read what they say.
func tunnel(w http.ResponseWriter, r *http.Request) {
	host, port, err := net.SplitHostPort(r.Host)
	if r.Method != http.MethodConnect || err != nil || port != "443" || !slices.Contains(allowed, host) {
		log.Println("BLOCKED", r.Method, r.Host)
		http.Error(w, "not on the list", http.StatusForbidden)
		return
	}
	site, err := net.DialTimeout("tcp", r.Host, 10*time.Second)
	if err != nil {
		http.Error(w, "can't reach it", http.StatusBadGateway)
		return
	}
	w.WriteHeader(http.StatusOK)
	agent, _, err := http.NewResponseController(w).Hijack()
	if err != nil {
		site.Close()
		return
	}
	join(agent, site)
}

// showApp passes your browser's visits in to the app on port 3000.
func showApp() {
	l, err := net.Listen("tcp", ":3000")
	if err != nil {
		log.Fatal(err)
	}
	for {
		browser, err := l.Accept()
		if err != nil {
			log.Fatal(err)
		}
		go func() {
			app, err := net.DialTimeout("tcp", "agent:3000", 5*time.Second)
			if err != nil {
				browser.Close()
				return
			}
			join(browser, app)
		}()
	}
}

// join copies both ways until either side hangs up.
func join(a, b net.Conn) {
	defer a.Close()
	defer b.Close()
	done := make(chan struct{}, 2)
	go func() { io.Copy(a, b); done <- struct{}{} }()
	go func() { io.Copy(b, a); done <- struct{}{} }()
	<-done
}
