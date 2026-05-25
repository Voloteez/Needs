import Link from "next/link";
import Image from "next/image";
import HostConsoleTabs from "../components/HostConsoleTabs";
import ScrollHeader from "../components/ScrollHeader";

export default function ProductPage() {
  return (
    <>
      {/* Navigation */}
      <ScrollHeader currentPath="/product" variant="solid" />

      {/* Hero Section */}
      <section className="product-hero">
        <div className="product-hero-container">
          <span className="section-label">PRODUCT</span>
          <h1 className="product-hero-headline">The AI concierge your guests deserve</h1>
          <p className="product-hero-subheadline">
            Needs combines intelligent chat, local recommendations, and seamless escalation into one beautiful guest experience.
          </p>
        </div>
      </section>

      {/* Host Console Section */}
      <section className="host-console-section">
        <div className="host-console-container">
          <span className="section-label">FOR HOSTS</span>
          <h2 className="host-console-headline">Your command center</h2>
          <p className="host-console-description">
            Monitor all your properties, handle escalations, and watch your AI get smarter — all from one dashboard.
          </p>
          <HostConsoleTabs />
        </div>
      </section>

      {/* Guest Experience Preview Section */}
      <section className="guest-preview-section">
        <div className="guest-preview-container">
          <div className="guest-preview-mockup">
            <div className="phone-frame">
              <div className="phone-notch"></div>
              <div className="phone-screen">
                <div className="guest-chat-header">
                  <span className="guest-chat-title">Villa Sunset</span>
                  <span className="guest-chat-subtitle">AI Concierge</span>
                </div>
                <div className="guest-chat-messages">
                  <div className="guest-message incoming">
                    <p>Welcome to Villa Sunset! 🌅 I&apos;m your AI concierge. How can I help you today?</p>
                  </div>
                  <div className="guest-message outgoing">
                    <p>What&apos;s the WiFi password?</p>
                  </div>
                  <div className="guest-message incoming">
                    <p>The WiFi network is &quot;VillaSunset-Guest&quot; and the password is &quot;sunset2024&quot; 📶</p>
                  </div>
                  <div className="guest-message outgoing">
                    <p>Any good restaurants nearby?</p>
                  </div>
                  <div className="guest-message incoming typing">
                    <span className="typing-dot"></span>
                    <span className="typing-dot"></span>
                    <span className="typing-dot"></span>
                  </div>
                </div>
                <div className="guest-chat-input">
                  <span>Ask anything...</span>
                </div>
              </div>
            </div>
          </div>

          <div className="guest-preview-content">
            <span className="section-label">FOR GUESTS</span>
            <h2 className="guest-preview-headline">Their personal guide</h2>
            <p className="guest-preview-description">
              No app download. No account creation. Just instant answers to every question.
            </p>

            <div className="guest-features-list">
              <div className="guest-feature">
                <div className="guest-feature-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                    <polyline points="9 22 9 12 15 12 15 22"></polyline>
                  </svg>
                </div>
                <div className="guest-feature-text">
                  <h4>Essential info at a glance</h4>
                  <p>WiFi, door codes, check-in/out times — all one tap away</p>
                </div>
              </div>

              <div className="guest-feature">
                <div className="guest-feature-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                  </svg>
                </div>
                <div className="guest-feature-text">
                  <h4>Natural conversation</h4>
                  <p>Guests ask questions like they&apos;re texting a friend</p>
                </div>
              </div>

              <div className="guest-feature">
                <div className="guest-feature-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
                  </svg>
                </div>
                <div className="guest-feature-text">
                  <h4>Personalized recommendations</h4>
                  <p>Restaurants, attractions, activities based on their preferences</p>
                </div>
              </div>

              <div className="guest-feature">
                <div className="guest-feature-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                  </svg>
                </div>
                <div className="guest-feature-text">
                  <h4>Easy escalation</h4>
                  <p>When they need you, one tap connects them directly</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AI Capabilities Section */}
      <section className="ai-capabilities-section">
        <div className="ai-capabilities-container">
          <span className="section-label">THE AI</span>
          <h2 className="ai-capabilities-headline">Smart enough to help. Humble enough to escalate.</h2>

          <div className="ai-features-grid">
            <div className="ai-feature-card">
              <div className="ai-feature-icon">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2a8 8 0 0 0-8 8c0 3.5 2 6.5 5 8v2a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-2c3-1.5 5-4.5 5-8a8 8 0 0 0-8-8z"></path>
                  <path d="M12 2v4"></path>
                  <path d="M8 10h8"></path>
                  <path d="M10 14h4"></path>
                </svg>
              </div>
              <h3 className="ai-feature-title">Grounded in YOUR knowledge</h3>
              <p className="ai-feature-description">Only answers from information you&apos;ve provided. No hallucinations, no made-up facts.</p>
            </div>

            <div className="ai-feature-card">
              <div className="ai-feature-icon">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="2" y1="12" x2="22" y2="12"></line>
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                </svg>
              </div>
              <h3 className="ai-feature-title">Speaks their language</h3>
              <p className="ai-feature-description">Auto-detects guest language. Responds in French, English, German, or Spanish.</p>
            </div>

            <div className="ai-feature-card">
              <div className="ai-feature-icon">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                </svg>
              </div>
              <h3 className="ai-feature-title">Knows its limits</h3>
              <p className="ai-feature-description">Uncertain? Escalates to you immediately. You&apos;re always in control.</p>
            </div>

            <div className="ai-feature-card">
              <div className="ai-feature-icon">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"></path>
                  <path d="M5 19l1 3 3-1-1-3-3 1z"></path>
                  <path d="M19 19l-1 3-3-1 1-3 3 1z"></path>
                </svg>
              </div>
              <h3 className="ai-feature-title">Gets smarter over time</h3>
              <p className="ai-feature-description">Every escalation you handle becomes knowledge for next time.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Integrations Section */}
      <section className="integrations-section">
        <div className="integrations-container">
          <h2 className="integrations-headline">Plays well with others</h2>

          <div className="integrations-grid">
            <div className="integration-card">
              <div className="integration-logo airbnb">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.6 0 12 0zm5.7 17.3c-.6 1.2-1.9 2-3.2 2-.8 0-1.5-.2-2.2-.7-.8-.5-1.5-1.3-2.3-2.5-.8 1-1.5 1.7-2.2 2.1-.5.3-1.1.5-1.8.5-1 0-1.9-.5-2.5-1.4-.5-.8-.7-1.7-.7-2.8 0-1.5.5-3.1 1.5-4.8 1.1-1.9 2.5-3.4 4-4.3.3-.2.7-.3 1-.3.4 0 .7.1 1 .4.2.2.4.5.4.9 0 .3-.1.6-.2.9l-2 4.3c-.3.7-.5 1.3-.5 1.8 0 .4.1.7.3.9.2.2.4.3.7.3.5 0 1-.3 1.6-1 .6-.7 1.1-1.5 1.5-2.5.4-1 .6-1.9.6-2.6 0-.7-.2-1.2-.5-1.6-.4-.4-.9-.6-1.7-.6-1.2 0-2.4.5-3.5 1.4-1.1 1-1.9 2.2-2.4 3.7-.5 1.3-.7 2.5-.7 3.6 0 1 .2 1.8.7 2.3.4.5 1 .8 1.7.8.6 0 1.2-.2 1.8-.6.6-.4 1.3-1.2 2.2-2.4l.3.2c-1 1.5-1.8 2.5-2.6 3.1z"/>
                </svg>
              </div>
              <div className="integration-content">
                <div className="integration-header">
                  <h3 className="integration-title">Airbnb</h3>
                  <span className="integration-badge">Paste Link</span>
                </div>
                <p className="integration-description">Paste your listing URL. We auto-import property details instantly.</p>
              </div>
            </div>

            <div className="integration-card">
              <div className="integration-logo foursquare">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.727 3H6.272c-.757 0-1.272.527-1.272 1.318 0 0 .829 9.946.917 10.637.087.691.342 1.045 1.024 1.045h2.257l.943 5.5c.068.318.318.5.636.5h2.545c.318 0 .568-.182.636-.5l.943-5.5h2.348c.682 0 .937-.354 1.024-1.045.088-.691.917-10.637.917-10.637C18.999 3.527 18.485 3 17.727 3zM15 9h-2v2c0 .55-.45 1-1 1s-1-.45-1-1V9H9c-.55 0-1-.45-1-1s.45-1 1-1h2V5c0-.55.45-1 1-1s1 .45 1 1v2h2c.55 0 1 .45 1 1s-.45 1-1 1z"/>
                </svg>
              </div>
              <div className="integration-content">
                <div className="integration-header">
                  <h3 className="integration-title">Foursquare</h3>
                </div>
                <p className="integration-description">Powers local recommendations with real user tips.</p>
              </div>
            </div>

            <div className="integration-card">
              <div className="integration-logo tripadvisor">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="6.5" cy="13.5" r="3"/>
                  <circle cx="17.5" cy="13.5" r="3"/>
                  <path d="M12 6C7.58 6 4 9.58 4 14h2c0-3.31 2.69-6 6-6s6 2.69 6 6h2c0-4.42-3.58-8-8-8z"/>
                  <path d="M12 2L8 6h8l-4-4z"/>
                </svg>
              </div>
              <div className="integration-content">
                <div className="integration-header">
                  <h3 className="integration-title">TripAdvisor</h3>
                </div>
                <p className="integration-description">Restaurant reviews and ratings your guests trust.</p>
              </div>
            </div>
          </div>

          <p className="integrations-coming-soon">More integrations coming: Guesty, Hostaway, and more</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="footer-container">
          <div className="footer-top">
            <div className="footer-brand">
              <Link href="/" className="footer-logo">
                <Image
                  src="/logo.png"
                  alt="Needs"
                  width={28}
                  height={28}
                  className="footer-logo-image"
                />
                Needs
              </Link>
              <p className="footer-tagline">AI concierge for vacation rentals</p>
            </div>

            <div className="footer-links-grid">
              <div className="footer-column">
                <h4>Product</h4>
                <ul>
                  <li><a href="#how-it-works">How it works</a></li>
                  <li><a href="#features">Features</a></li>
                  <li><a href="#pricing">Pricing</a></li>
                  <li><a href="#faq">FAQ</a></li>
                </ul>
              </div>
              <div className="footer-column">
                <h4>Company</h4>
                <ul>
                  <li><a href="#">About</a></li>
                  <li><a href="#">Blog</a></li>
                  <li><a href="#">Contact</a></li>
                </ul>
              </div>
              <div className="footer-column">
                <h4>Legal</h4>
                <ul>
                  <li><Link href="/privacy">Privacy Policy</Link></li>
                  <li><Link href="/terms">Terms of Service</Link></li>
                </ul>
              </div>
            </div>

            <div className="footer-social">
              <a href="#" aria-label="Twitter">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
              </a>
              <a href="#" aria-label="LinkedIn">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                </svg>
              </a>
            </div>
          </div>

          <div className="footer-bottom">
            <p className="footer-copyright">© 2026 Needs. Made with ☕ in France.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
