import Link from "next/link";
import Image from "next/image";
import ScrollHeader from "../../components/ScrollHeader";

export default function BlogPostPage() {
  return (
    <>
      {/* Navigation */}
      <ScrollHeader currentPath="/blog" variant="solid" />

      {/* Blog Post Header */}
      <article className="blog-post-section">
        <div className="blog-post-container">
          <Link href="/blog" className="blog-back-link">
            ← Back to Blog
          </Link>

          <span className="blog-post-badge">PRODUCT UPDATE</span>
          <h1 className="blog-post-title">Introducing Smart Escalations: Let AI Handle the First Response</h1>
          <p className="blog-post-meta">January 15, 2026 · 5 min read</p>

          <div className="blog-post-author">
            <div className="blog-author-photo">
              <span>AC</span>
            </div>
            <div className="blog-author-info">
              <span className="blog-author-name">Alex Chen</span>
              <span className="blog-author-title">Founder</span>
            </div>
          </div>

          {/* Featured Image */}
          <div className="blog-featured-img">
            <div className="blog-featured-img-placeholder">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 21"></polyline>
              </svg>
            </div>
          </div>
        </div>

        {/* Post Content */}
        <div className="blog-post-content">
          <p>
            We&apos;re thrilled to announce one of our most requested features: Smart Escalations.
            This powerful new capability transforms how your AI concierge handles questions it
            can&apos;t answer with full confidence.
          </p>

          <p>
            Until now, when your AI wasn&apos;t sure about something, it would simply escalate to you
            with the guest&apos;s question. You&apos;d read it, type out a response, and move on. But we
            realized there was an opportunity to make this process much smoother.
          </p>

          <h2>How Smart Escalations Work</h2>

          <p>
            When your AI concierge encounters a question it&apos;s not confident about, it now does
            something clever: it drafts a suggested response for you. This draft is based on
            similar questions it has seen, general hospitality best practices, and the context
            of your property.
          </p>

          <blockquote>
            &quot;Smart Escalations cut my response time in half. Instead of writing from scratch,
            I just review and tweak the AI&apos;s suggestion.&quot;
          </blockquote>

          <h3>The Three-Step Process</h3>

          <ul>
            <li>AI receives a question it can&apos;t answer confidently</li>
            <li>AI drafts a suggested response and escalates to you</li>
            <li>You review, edit if needed, and send with one click</li>
          </ul>

          <p>
            The best part? Every time you approve or edit a response, the AI learns. Over time,
            it will handle similar questions automatically, reducing your workload even further.
          </p>

          <h2>Setting Up Smart Escalations</h2>

          <p>
            Getting started is simple. Head to your dashboard, navigate to Settings, and enable
            Smart Escalations. You can customize how aggressive the AI should be with its
            suggestions — conservative mode only suggests when it&apos;s fairly confident, while
            bold mode will always offer a draft.
          </p>

          <pre><code>{`// Example notification payload
{
  "type": "smart_escalation",
  "guest_question": "Is there a hairdryer?",
  "suggested_response": "Yes! You'll find a hairdryer...",
  "confidence": 0.72
}`}</code></pre>

          <p>
            For developers integrating with our API, smart escalation events include a new
            <code>suggested_response</code> field alongside the confidence score.
          </p>

          <h3>What&apos;s Next</h3>

          <p>
            We&apos;re already working on the next evolution: scheduled responses. Imagine the AI
            drafting a response at 2 AM, but waiting until 8 AM to send it (unless it&apos;s urgent).
            Stay tuned for more updates.
          </p>

          <p>
            Have questions about Smart Escalations? <a href="#">Reach out to our support team</a> —
            we&apos;d love to hear your feedback.
          </p>

          {/* Post Footer */}
          <div className="blog-post-footer">
            {/* Share Section */}
            <div className="blog-share-section">
              <span className="blog-share-label">Share this article</span>
              <div className="blog-share-icons">
                <a href="#" className="blog-share-icon" aria-label="Share on Twitter">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                </a>
                <a href="#" className="blog-share-icon" aria-label="Share on LinkedIn">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                  </svg>
                </a>
                <button className="blog-share-icon" aria-label="Copy link">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                  </svg>
                </button>
              </div>
            </div>

            {/* Author Bio */}
            <div className="blog-author-bio">
              <div className="blog-author-bio-photo">
                <span>AC</span>
              </div>
              <div className="blog-author-bio-content">
                <div className="blog-author-bio-header">
                  <div>
                    <span className="blog-author-bio-name">Alex Chen</span>
                    <span className="blog-author-bio-title">Founder</span>
                  </div>
                  <div className="blog-author-bio-social">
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
                <p className="blog-author-bio-text">
                  Alex is the founder of Needs, passionate about making vacation rental hosting less stressful.
                  Before starting Needs, he managed a portfolio of properties in the French Riviera and experienced
                  firsthand the challenges of guest communication.
                </p>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Related Posts Section */}
      <section className="blog-related-section">
        <div className="blog-related-container">
          <h2 className="blog-related-headline">Related articles</h2>

          <div className="blog-related-grid">
            {/* Related Post 1 */}
            <article className="blog-post-card">
              <div className="blog-card-image">
                <div className="blog-card-image-placeholder">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                    <circle cx="8.5" cy="8.5" r="1.5"></circle>
                    <polyline points="21 15 16 10 5 21"></polyline>
                  </svg>
                </div>
              </div>
              <div className="blog-card-content">
                <span className="blog-card-badge">HOST TIPS</span>
                <h3 className="blog-card-title">5 Ways to Reduce Guest Questions Before They Ask</h3>
                <p className="blog-card-excerpt">Proactive communication is key to a smooth guest experience. Here are five strategies that top hosts use...</p>
                <p className="blog-card-meta">January 10, 2026 · 4 min read</p>
              </div>
            </article>

            {/* Related Post 2 */}
            <article className="blog-post-card">
              <div className="blog-card-image">
                <div className="blog-card-image-placeholder">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                    <circle cx="8.5" cy="8.5" r="1.5"></circle>
                    <polyline points="21 15 16 10 5 21"></polyline>
                  </svg>
                </div>
              </div>
              <div className="blog-card-content">
                <span className="blog-card-badge">PRODUCT UPDATE</span>
                <h3 className="blog-card-title">New: Multi-Language Support Now Live</h3>
                <p className="blog-card-excerpt">Your AI concierge now automatically detects and responds in French, English, German, and Spanish...</p>
                <p className="blog-card-meta">January 5, 2026 · 3 min read</p>
              </div>
            </article>

            {/* Related Post 3 */}
            <article className="blog-post-card">
              <div className="blog-card-image">
                <div className="blog-card-image-placeholder">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                    <circle cx="8.5" cy="8.5" r="1.5"></circle>
                    <polyline points="21 15 16 10 5 21"></polyline>
                  </svg>
                </div>
              </div>
              <div className="blog-card-content">
                <span className="blog-card-badge">PRODUCT UPDATE</span>
                <h3 className="blog-card-title">Analytics Dashboard: See What Your Guests Ask Most</h3>
                <p className="blog-card-excerpt">Knowledge is power. Our new analytics dashboard helps you identify common questions and knowledge gaps...</p>
                <p className="blog-card-meta">December 15, 2025 · 4 min read</p>
              </div>
            </article>
          </div>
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
                  <li><Link href="/#how-it-works">How it works</Link></li>
                  <li><Link href="/#features">Features</Link></li>
                  <li><Link href="/#pricing">Pricing</Link></li>
                  <li><Link href="/#faq">FAQ</Link></li>
                </ul>
              </div>
              <div className="footer-column">
                <h4>Company</h4>
                <ul>
                  <li><a href="#">About</a></li>
                  <li><Link href="/blog">Blog</Link></li>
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
            <p className="footer-copyright">© 2026 Needs. Made with coffee in France.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
