import Link from "next/link";
import Image from "next/image";
import { Home as HomeIcon, Lightbulb, Send, KeyRound, MessageCircle, BookOpen, ClipboardCheck, Clock, MapPin, Map, Wifi, MessageSquare, Globe, Bell, BarChart3, Link as LinkIcon, Star, ChevronRight, FileText, Info, ArrowRight } from "lucide-react";
import FAQ from "./components/FAQ";
import CitiesBar from "./components/CitiesBar";
import ScrollReveal, { StaggerContainer, StaggerItem } from "./components/ScrollReveal";

import BackToTop from "./components/BackToTop";
import HeroGuideImageCard from "./components/HeroGuideImageCard";

export default function Home() {
  return (
    <>
      {/* Hero Section */}
      <section className="hero3-section">
        {/* Background — blurred house + blue overlay */}
        <div className="hero3-bg">
          <Image
            src="/hero-bg-house.png"
            alt="Vacation rental house"
            fill
            priority
            className="hero3-bg-image"
          />
          <div className="hero3-bg-overlay" />
        </div>

        {/* Nav */}
        <nav className="hero3-nav">
          <div className="hero3-nav-inner">
            <Link href="/" className="hero3-nav-logo">
              <HomeIcon size={18} />
              <span>NEEDS</span>
            </Link>
            <div className="hero3-nav-center">
              <Link href="/">Home</Link>
              <Link href="#how-it-works">Services</Link>
              <Link href="#about">About</Link>
              <Link href="#contact">Contact</Link>
            </div>
            <div className="hero3-nav-right">
              <button className="hero3-nav-lang">
                <Globe size={16} />
                <span>English</span>
              </button>
              <Link href="/login" className="hero3-nav-cta">Get Started</Link>
            </div>
          </div>
        </nav>

        {/* Content */}
        <div className="hero3-content">
          <h1 className="hero3-headline">
            <span className="hero3-headline-line"><span style={{fontWeight: 400}}>Innovation</span> <span style={{fontWeight: 600}}>Meets</span></span>
            <span className="hero3-headline-line"><span style={{fontWeight: 700}}>Vacation</span> <span style={{fontWeight: 500}}>Rental Hosts</span></span>
          </h1>

          <div className="hero3-columns">
            {/* Left — Text */}
            <div className="hero3-left-content">
              <h2 className="hero3-left-title"><strong>NEEDS AI</strong> Concierge</h2>
              <p className="hero3-left-subtitle">
                Hosts sleep. Guests get instant AI answers
                <br />
                to common questions.
                <br />
                <span className="hero3-left-problem"><strong>Problem Solved:</strong> No more 2AM calls.</span>
              </p>
              <Link href="#how-it-works" className="hero3-learn-more-btn">
                Learn More <ArrowRight size={14} />
              </Link>
            </div>

            {/* Center — iPhone */}
            <div className="hero3-phone-wrapper">
              <div className="hero3-phone">
                <Image src="/iphone-frame.png" alt="" width={600} height={1220} className="hero3-phone-frame" aria-hidden="true" />
                <div className="hero3-phone-screen">
                  <div className="hero3-phone-screen-scroll">
                  <div className="hero3-guide-header">
                    <div className="hero3-guide-header-left">
                      <div className="hero3-guide-header-icon">
                        <HomeIcon size={13} strokeWidth={1.5} />
                      </div>
                      <span className="hero3-guide-header-title">
                        <strong>NEEDS</strong> Digital Guide
                      </span>
                    </div>
                    <div className="hero3-guide-header-bell">
                      <Bell size={15} />
                      <span className="hero3-bell-dot" />
                    </div>
                  </div>

                  <div className="hero3-guide-hero">
                    <Image src="/hero-bg-house.webp" alt="Property" fill className="hero3-guide-hero-img" />
                    <div className="hero3-guide-hero-overlay">
                      <h3>Your Stay</h3>
                      <p>Key info to your accommodation</p>
                      <button className="hero3-guide-hero-btn">
                        Key info <ArrowRight size={10} strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>

                  <div className="hero3-guide-grid">
                    <div className="hero3-guide-card">
                      <div className="hero3-guide-card-icon"><Wifi size={18} strokeWidth={1.5} /></div>
                      <span className="hero3-guide-card-title">WiFi &amp; Check-in</span>
                      <span className="hero3-guide-card-desc">Connect and check in easily</span>
                    </div>
                    <div className="hero3-guide-card">
                      <div className="hero3-guide-card-icon"><Info size={18} strokeWidth={1.5} /></div>
                      <span className="hero3-guide-card-title">Info</span>
                      <span className="hero3-guide-card-desc">Key details about your stay</span>
                    </div>
                    <div className="hero3-guide-card">
                      <div className="hero3-guide-card-icon"><Map size={18} strokeWidth={1.5} /></div>
                      <span className="hero3-guide-card-title">Map</span>
                      <span className="hero3-guide-card-desc">Explore the area</span>
                    </div>
                    <HeroGuideImageCard />
                  </div>

                  <div className="hero3-guide-prompt">
                    <div className="hero3-guide-prompt-label">
                      <div className="hero3-guide-prompt-icon">
                        <MessageCircle size={20} strokeWidth={1.5} />
                      </div>
                      <div className="hero3-guide-prompt-label-text">
                        <span className="hero3-guide-prompt-title">AI Chat</span>
                        <span className="hero3-guide-prompt-sub">Ask me anything. 24/7</span>
                      </div>
                    </div>
                    <div className="hero3-guide-prompt-input-row">
                      <input
                        type="text"
                        className="hero3-guide-prompt-input"
                        placeholder="Type your question..."
                        aria-label="Ask the AI assistant"
                      />
                      <button type="button" className="hero3-guide-prompt-send" aria-label="Send">
                        <ArrowRight size={18} strokeWidth={2} />
                      </button>
                    </div>
                  </div>
                  </div>

                  <nav className="hero3-phone-tab-bar" aria-label="Main navigation">
                    <div className="hero3-phone-tab hero3-phone-tab--active">
                      <HomeIcon size={22} strokeWidth={1.8} />
                      <span>Home</span>
                    </div>
                    <div className="hero3-phone-tab">
                      <Info size={22} strokeWidth={1.8} />
                      <span>Info</span>
                    </div>
                    <div className="hero3-phone-tab">
                      <Map size={22} strokeWidth={1.8} />
                      <span>Map</span>
                    </div>
                    <div className="hero3-phone-tab">
                      <MessageCircle size={22} strokeWidth={1.8} />
                      <span>AI</span>
                    </div>
                  </nav>
                </div>
              </div>
            </div>

            {/* Right — Glass Cards */}
            <div className="hero3-right-cards">
              <div className="hero3-glass-card">
                <div className="hero3-chat-card-header">
                  <span className="hero3-chat-card-title">AI Chat Example</span>
                  <span className="hero3-chat-card-menu">
                    <svg width="16" height="4" viewBox="0 0 16 4" fill="currentColor"><circle cx="2" cy="2" r="1.8"/><circle cx="8" cy="2" r="1.8"/><circle cx="14" cy="2" r="1.8"/></svg>
                  </span>
                </div>
                <div className="hero3-chat-card-pills">
                  <span className="hero3-chat-pill">What&apos;s the WiFi password?</span>
                  <span className="hero3-chat-pill hero3-chat-pill--blue">Best nearby cafe?</span>
                </div>
              </div>

              <div className="hero3-glass-card">
                <span className="hero3-tabs-card-title">Smart Digital Guide</span>
                <div className="hero3-tabs-row">
                  <div className="hero3-tab-item hero3-tab-item--active">
                    <HomeIcon size={24} strokeWidth={2} />
                    <span>Home</span>
                  </div>
                  <div className="hero3-tab-item">
                    <Info size={24} strokeWidth={1.5} />
                    <span>Info</span>
                  </div>
                  <div className="hero3-tab-item">
                    <Map size={24} strokeWidth={1.5} />
                    <span>Map</span>
                  </div>
                  <div className="hero3-tab-item">
                    <MessageCircle size={24} strokeWidth={1.5} />
                    <span>Chat</span>
                  </div>
                </div>
              </div>

              <div className="hero3-badges">
                <div className="hero3-badge hero3-badge-new">
                  <Image
                    src="/hero3-badge-new.png"
                    alt="New Feature Available"
                    fill
                    className="hero3-badge-new-img"
                    sizes="(max-width: 400px) 168px, 220px"
                    quality={92}
                  />
                </div>
                <div className="hero3-badge hero3-badge-map">
                  <span>Share with guests</span>
                  <p className="hero3-badge-map-sub">One link · QR code</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Partner Logos */}
        <div className="hero3-trust-bar">
          <svg viewBox="0 0 80 24" aria-label="Nike" style={{ height: 22 }}>
            <path d="M7.5 20.5C5.5 20.5 4 19.5 4 17.5C4 15 6.5 12 12 8.5C17.5 5 25 2 35 2C45 2 55 5 62 8L76 2L30 20C25 22 20 23 16 23C12 23 9.5 22 7.5 20.5Z" fill="#ffffff" />
          </svg>
          <svg viewBox="0 0 80 24" aria-label="Adidas" style={{ height: 22 }}>
            <rect x="10" y="2" width="8" height="20" rx="1" fill="#ffffff" transform="skewX(-12)" />
            <rect x="24" y="2" width="8" height="20" rx="1" fill="#ffffff" transform="skewX(-12)" />
            <rect x="38" y="2" width="8" height="20" rx="1" fill="#ffffff" transform="skewX(-12)" />
          </svg>
          <svg viewBox="0 0 60 24" aria-label="New Balance" style={{ height: 22 }}>
            <text x="30" y="19" textAnchor="middle" fill="#ffffff" fontSize="20" fontWeight="700" fontFamily="Inter, sans-serif" letterSpacing="-1">NB</text>
          </svg>
          <svg viewBox="0 0 60 24" aria-label="Under Armour" style={{ height: 22 }}>
            <text x="30" y="19" textAnchor="middle" fill="#ffffff" fontSize="18" fontWeight="700" fontFamily="Inter, sans-serif" letterSpacing="1">UA</text>
          </svg>
        </div>
      </section>

      {/* Cities Bar */}
      <CitiesBar />

      {/* Problem Section */}
      <section className="problem-section">
        <div className="problem-container">
          <div className="problem-text">
            <ScrollReveal animation="fadeUp">
              <span className="section-label">The Problem</span>
              <h2 className="solution-headline">Sound familiar?</h2>
              <p className="solution-subheadline">Vacation rental hosts spend 2-3 hours daily answering repetitive questions.</p>
            </ScrollReveal>

            <StaggerContainer className="value-props" staggerDelay={0.15}>
              <StaggerItem>
                <div className="value-prop">
                  <div className="value-prop-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <div className="value-prop-content">
                    <h4>2AM: &quot;What&apos;s the WiFi password?&quot;</h4>
                    <p>You&apos;re asleep. They&apos;re frustrated. Nobody wins.</p>
                  </div>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="value-prop">
                  <div className="value-prop-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <div className="value-prop-content">
                    <h4>The same 20 questions, over and over</h4>
                    <p>WiFi, parking, checkout time — you&apos;ve answered these hundreds of times.</p>
                  </div>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="value-prop">
                  <div className="value-prop-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <div className="value-prop-content">
                    <h4>Guests waiting, reviews suffering</h4>
                    <p>Slow replies = bad reviews. It&apos;s that simple.</p>
                  </div>
                </div>
              </StaggerItem>
            </StaggerContainer>
          </div>
        </div>
      </section>

      {/* Solution Section */}
      <section className="solution-section">
        <div className="solution-container">
          <ScrollReveal animation="fadeRight" className="solution-text">
            <span className="section-label">The Solution</span>
            <h2 className="solution-headline">Meet Needs</h2>
            <p className="solution-subheadline">Your AI concierge that knows everything about your property</p>

            <div className="value-props">
              <div className="value-prop">
                <div className="value-prop-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <div className="value-prop-content">
                  <h4>Instant answers, 24/7</h4>
                  <p>WiFi password? Door code? Best coffee nearby? Handled in seconds, not hours.</p>
                </div>
              </div>

              <div className="value-prop">
                <div className="value-prop-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <div className="value-prop-content">
                  <h4>Your voice, your knowledge</h4>
                  <p>Trained on YOUR property details. Sounds like you wrote it — because you did.</p>
                </div>
              </div>

              <div className="value-prop">
                <div className="value-prop-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <div className="value-prop-content">
                  <h4>Escalates when it matters</h4>
                  <p>Complex requests or complaints go straight to you. AI handles the rest.</p>
                </div>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fadeLeft" delay={0.2} className="solution-mockup">
            <div className="iphone-frame">
              {/* iPhone 15 Pro Frame */}
              <div className="iphone-notch">
                <div className="iphone-dynamic-island"></div>
              </div>
              <div className="iphone-screen">
                {/* Chat Header */}
                <div className="chat-header">
                  <div className="chat-header-back">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M15 18l-6-6 6-6" />
                    </svg>
                  </div>
                  <div className="chat-header-info">
                    <span className="chat-header-title">Beach House AI</span>
                    <span className="chat-header-status">Online</span>
                  </div>
                  <div className="chat-header-avatar">N</div>
                </div>

                {/* Chat Messages */}
                <div className="chat-messages">
                  <div className="chat-bubble user">What&apos;s the WiFi password?</div>
                  <div className="chat-bubble ai">
                    <p>The WiFi network is <strong>&quot;Beach House Guest&quot;</strong></p>
                    <p>Password: <strong>CoastalBreeze2024</strong></p>
                  </div>
                  <div className="chat-bubble user">And where do I park?</div>
                  <div className="chat-bubble ai">
                    <p>You have 2 dedicated parking spots:</p>
                    <p><strong>Spots 14 &amp; 15</strong>, Level B1</p>
                    <p>Your key fob opens the garage gate.</p>
                  </div>
                </div>

                {/* Chat Input */}
                <div className="chat-input-bar">
                  <input type="text" placeholder="Ask anything..." className="chat-input-field" readOnly />
                  <button className="chat-send-btn">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                    </svg>
                  </button>
                </div>

                {/* iPhone Home Indicator */}
                <div className="iphone-home-indicator"></div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Steps Section */}
      <section id="how-it-works" className="steps-section">
        <div className="steps-container">
          <ScrollReveal animation="fadeUp">
            <h2 className="steps-headline">Live in 15 minutes</h2>
          </ScrollReveal>
          <StaggerContainer className="steps-grid" staggerDelay={0.15}>
            <StaggerItem>
              <div className="step-card">
                <div className="step-number">1</div>
                <div className="step-icon">
                  <HomeIcon size={28} />
                </div>
                <h3>Add your property</h3>
                <p>Sync with Hospitable or add manually — your choice.</p>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="step-card">
                <div className="step-number">2</div>
                <div className="step-icon">
                  <Lightbulb size={28} />
                </div>
                <h3>Answer AI&apos;s questions</h3>
                <p>Our AI generates questions based on YOUR property. Just fill in the blanks.</p>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="step-card">
                <div className="step-number">3</div>
                <div className="step-icon">
                  <Send size={28} />
                </div>
                <h3>Share link with guests</h3>
                <p>Send the link. Needs handles the rest. You handle the exceptions.</p>
              </div>
            </StaggerItem>
          </StaggerContainer>
        </div>
      </section>

      {/* Guest Experience Section */}
      <section className="experience-section">
        <div className="experience-container">
          <div className="experience-layout">
            <ScrollReveal animation="fadeRight" className="experience-phone">
              <div className="guest-iphone-frame">
                <div className="guest-iphone-notch">
                  <div className="guest-iphone-dynamic-island"></div>
                </div>
                <div className="guest-iphone-screen">
                  <div className="phone-content">
                    <h3 className="phone-welcome">Welcome!</h3>
                    <p className="phone-property-name">Sunset Beach House</p>

                    <div className="phone-checkin-info">
                      <div className="phone-info-row">
                        <Clock size={16} className="phone-info-icon" />
                        <span>Check-in: <strong>3:00 PM</strong></span>
                      </div>
                      <div className="phone-info-row">
                        <MapPin size={16} className="phone-info-icon" />
                        <span>123 Coastal Drive, Nice</span>
                        <button className="phone-maps-btn">Maps</button>
                      </div>
                    </div>

                    <div className="phone-checkin-steps">
                      <p className="phone-steps-title">Check-in instructions</p>
                      <div className="phone-step">
                        <span className="phone-step-num">1</span>
                        <span>Enter code <strong>4829</strong> on the lockbox</span>
                      </div>
                      <div className="phone-step">
                        <span className="phone-step-num">2</span>
                        <span>Take the key and enter through front door</span>
                      </div>
                    </div>
                  </div>
                  <div className="phone-tab-bar">
                    <div className="phone-tab active">
                      <HomeIcon size={18} />
                      <span>Home</span>
                    </div>
                    <div className="phone-tab">
                      <Map size={18} />
                      <span>Map</span>
                    </div>
                    <div className="phone-tab">
                      <MessageCircle size={18} />
                      <span>AI</span>
                    </div>
                    <div className="phone-tab">
                      <BookOpen size={18} />
                      <span>Manual</span>
                    </div>
                  </div>
                  <div className="guest-iphone-home-indicator"></div>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal animation="fadeLeft" delay={0.2} className="experience-features">
              <span className="section-label">Guest Experience</span>
              <h2 className="experience-headline">What your guests experience</h2>
              <p className="experience-subheadline">A personal concierge in their pocket. No app download required.</p>

              <div className="experience-list">
                <div className="experience-item">
                  <div className="experience-item-icon">
                    <HomeIcon size={20} />
                  </div>
                  <div className="experience-item-content">
                    <h4>Home</h4>
                    <p>Welcome message, check-in time, key info at a glance</p>
                  </div>
                </div>
                <div className="experience-item">
                  <div className="experience-item-icon">
                    <Map size={20} />
                  </div>
                  <div className="experience-item-content">
                    <h4>Around</h4>
                    <p>Interactive map with restaurants, cafes, and local recommendations</p>
                  </div>
                </div>
                <div className="experience-item">
                  <div className="experience-item-icon">
                    <MessageCircle size={20} />
                  </div>
                  <div className="experience-item-content">
                    <h4>AI Assistant</h4>
                    <p>&quot;What time is checkout?&quot; → Instant answer</p>
                  </div>
                </div>
                <div className="experience-item">
                  <div className="experience-item-icon">
                    <BookOpen size={20} />
                  </div>
                  <div className="experience-item-content">
                    <h4>Manual</h4>
                    <p>House rules, appliances, how-to guides</p>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <div className="features-container">
          <ScrollReveal animation="fadeUp">
            <h2 className="features-headline">Everything you need. Nothing you don&apos;t.</h2>
          </ScrollReveal>

          <StaggerContainer className="features-grid" staggerDelay={0.1}>
            <StaggerItem>
              <div className="feature-card">
                <div className="feature-card-icon">
                  <MessageSquare size={24} />
                </div>
                <h4>AI-Powered Chat</h4>
                <p>Answers 60%+ of questions automatically</p>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="feature-card">
                <div className="feature-card-icon">
                  <Globe size={24} />
                </div>
                <h4>Multi-language Support</h4>
                <p>French, English, German, Spanish — auto-detects guest&apos;s language</p>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="feature-card">
                <div className="feature-card-icon">
                  <MapPin size={24} />
                </div>
                <h4>Local Recommendations</h4>
                <p>Restaurants, attractions, powered by Foursquare</p>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="feature-card">
                <div className="feature-card-icon">
                  <Bell size={24} />
                </div>
                <h4>Smart Escalation</h4>
                <p>Low confidence? Complaint? Instantly notifies you</p>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="feature-card">
                <div className="feature-card-icon">
                  <BarChart3 size={24} />
                </div>
                <h4>Deflection Analytics</h4>
                <p>See what&apos;s being asked, track AI performance</p>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="feature-card">
                <div className="feature-card-icon">
                  <LinkIcon size={24} />
                </div>
                <h4>One Link Per Property</h4>
                <p>No app download for guests. Works on any device</p>
              </div>
            </StaggerItem>
          </StaggerContainer>
        </div>
      </section>

      {/* Testimonial Section */}
      <section className="testimonial-section">
        <div className="testimonial-container">
          <ScrollReveal animation="fadeUp">
            <h2 className="testimonial-headline">What hosts are saying</h2>
          </ScrollReveal>
          <StaggerContainer className="testimonial-grid" staggerDelay={0.15}>
            <StaggerItem><div className="testimonial-card">
              <div className="testimonial-stars">
                <Star size={16} fill="currentColor" />
                <Star size={16} fill="currentColor" />
                <Star size={16} fill="currentColor" />
                <Star size={16} fill="currentColor" />
                <Star size={16} fill="currentColor" />
              </div>
              <p className="testimonial-quote">
                &ldquo;I manage 6 apartments and every single guest asks the same things — WiFi, parking, how to use the washing machine. I was spending my mornings just copy-pasting answers. Needs handles all of that now. Last month I had 340 guest questions and only 12 needed me. That&apos;s my weekend back.&rdquo;
              </p>
              <div className="testimonial-attribution">
                <div className="testimonial-avatar">MD</div>
                <div className="testimonial-info">
                  <div className="testimonial-name">Marie D.</div>
                  <div className="testimonial-details">6 properties, Nice</div>
                </div>
              </div>
            </div></StaggerItem>

            <StaggerItem><div className="testimonial-card">
              <div className="testimonial-stars">
                <Star size={16} fill="currentColor" />
                <Star size={16} fill="currentColor" />
                <Star size={16} fill="currentColor" />
                <Star size={16} fill="currentColor" />
                <Star size={16} fill="currentColor" />
              </div>
              <p className="testimonial-quote">
                &ldquo;My biggest problem was the gap between booking and check-in. Guests would message at midnight asking for the door code, and I&apos;d wake up to angry messages. Now they get the code, the WiFi, directions — everything — the second they need it. My Airbnb rating went from 4.6 to 4.9 in two months.&rdquo;
              </p>
              <div className="testimonial-attribution">
                <div className="testimonial-avatar">JR</div>
                <div className="testimonial-info">
                  <div className="testimonial-name">James R.</div>
                  <div className="testimonial-details">3 properties, Barcelona</div>
                </div>
              </div>
            </div></StaggerItem>

            <StaggerItem><div className="testimonial-card">
              <div className="testimonial-stars">
                <Star size={16} fill="currentColor" />
                <Star size={16} fill="currentColor" />
                <Star size={16} fill="currentColor" />
                <Star size={16} fill="currentColor" />
                <Star size={16} fill="currentColor" />
              </div>
              <p className="testimonial-quote">
                &ldquo;I was paying a virtual assistant €800/month to answer guest messages. She was great but she slept, took holidays, and sometimes got things wrong. Needs costs me a fraction of that and it&apos;s available 24/7 with the exact answers I wrote myself. I still handle the personal stuff, but the repetitive questions? Gone.&rdquo;
              </p>
              <div className="testimonial-attribution">
                <div className="testimonial-avatar">SL</div>
                <div className="testimonial-info">
                  <div className="testimonial-name">Sofia L.</div>
                  <div className="testimonial-details">12 properties, Lisbon</div>
                </div>
              </div>
            </div></StaggerItem>
          </StaggerContainer>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="pricing-section">
        <div className="pricing-container">
          <ScrollReveal animation="fadeUp">
            <h2 className="pricing-headline">Simple pricing. No surprises.</h2>
          </ScrollReveal>

          <ScrollReveal animation="scale" delay={0.2}>
            <div className="pricing-card">
            <span className="pricing-badge">BETA — FREE</span>
            <div className="pricing-price">
              <span className="pricing-amount">€9</span>
              <span className="pricing-suffix">/property/month</span>
            </div>

            <div className="pricing-features">
              <div className="pricing-feature">
                <span className="pricing-feature-check">✓</span>
                <span>Unlimited guest conversations</span>
              </div>
              <div className="pricing-feature">
                <span className="pricing-feature-check">✓</span>
                <span>AI-powered responses</span>
              </div>
              <div className="pricing-feature">
                <span className="pricing-feature-check">✓</span>
                <span>Local recommendations</span>
              </div>
              <div className="pricing-feature">
                <span className="pricing-feature-check">✓</span>
                <span>Multi-language support</span>
              </div>
              <div className="pricing-feature">
                <span className="pricing-feature-check">✓</span>
                <span>Escalation management</span>
              </div>
              <div className="pricing-feature">
                <span className="pricing-feature-check">✓</span>
                <span>Analytics dashboard</span>
              </div>
            </div>

            <p className="pricing-fine-print">Only charged for properties with active bookings</p>

            <Link href="/login" className="pricing-cta">JOIN BETA — FREE</Link>

            <p className="pricing-sub-cta">Beta hosts get free access while we perfect the product together</p>
          </div>
          </ScrollReveal>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="faq-section">
        <div className="faq-container">
          <ScrollReveal animation="fadeUp">
            <h2 className="faq-headline">Questions?</h2>
          </ScrollReveal>
          <ScrollReveal animation="fadeUp" delay={0.15}>
            <FAQ />
          </ScrollReveal>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="cta-container">
          <ScrollReveal animation="blur">
            <h2 className="cta-headline">Ready to sleep through the night?</h2>
            <p className="cta-subheadline">Join hosts across France already testing Needs</p>
            <div className="cta-buttons">
              <Link href="/login" className="cta-btn-primary">JOIN BETA</Link>
              <Link href="#" className="cta-btn-secondary">BOOK A DEMO</Link>
            </div>
            <p className="cta-fine-print">No credit card required. 1 property free during beta.</p>
          </ScrollReveal>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="footer-container">
          <div className="footer-top">
            <div className="footer-brand">
              <Link href="/" className="footer-logo">
                <Image src="/logo.png" alt="Needs" width={28} height={28} className="footer-logo-image" />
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
            <p className="footer-copyright">© 2026 Needs. Made with love in France.</p>
          </div>
        </div>
      </footer>

      {/* Back to Top Button */}
      <BackToTop />
    </>
  );
}
