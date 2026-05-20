import Link from "next/link";
import Image from "next/image";
import ScrollHeader from "../components/ScrollHeader";

export default function BlogPage() {
  return (
    <>
      {/* Navigation */}
      <ScrollHeader currentPath="/blog" variant="solid" />

      {/* Blog Hero Section */}
      <section className="blog-hero-section">
        <div className="blog-hero-container">
          <h1 className="blog-hero-headline">Blog</h1>
          <p className="blog-hero-subheadline">
            Tips for vacation rental hosts, product updates, and industry insights
          </p>
        </div>
      </section>

      {/* Featured Post Section */}
      <section className="blog-featured-section">
        <div className="blog-featured-container">
          <div className="blog-featured-image">
            <div className="blog-featured-image-placeholder">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 21"></polyline>
              </svg>
            </div>
          </div>
          <div className="blog-featured-content">
            <span className="blog-category-badge">PRODUCT UPDATE</span>
            <h2 className="blog-featured-title">Introducing Smart Escalations: Let AI Handle the First Response</h2>
            <p className="blog-featured-excerpt">
              We&apos;re excited to announce Smart Escalations, a new feature that lets your AI concierge draft responses to questions it can&apos;t answer confidently...
            </p>
            <p className="blog-featured-meta">January 15, 2026 · 5 min read</p>
            <Link href="/blog/smart-escalations" className="blog-read-more">
              Read article →
            </Link>
          </div>
        </div>
      </section>

      {/* Blog Posts Grid Section */}
      <section className="blog-grid-section">
        <div className="blog-grid-container">
          {/* Filter Tabs */}
          <div className="blog-filter-tabs">
            <button className="blog-filter-tab active">All</button>
            <button className="blog-filter-tab">Product Updates</button>
            <button className="blog-filter-tab">Host Tips</button>
            <button className="blog-filter-tab">Industry</button>
          </div>

          {/* Posts Grid */}
          <div className="blog-posts-grid">
            {/* Post Card 1 */}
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
                <p className="blog-card-excerpt">Proactive communication is key to a smooth guest experience. Here are five strategies that top hosts use to anticipate...</p>
                <p className="blog-card-meta">January 10, 2026 · 4 min read</p>
              </div>
            </article>

            {/* Post Card 2 */}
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

            {/* Post Card 3 */}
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
                <span className="blog-card-badge">INDUSTRY</span>
                <h3 className="blog-card-title">The Future of Guest Communication in Vacation Rentals</h3>
                <p className="blog-card-excerpt">As AI technology evolves, so do guest expectations. We explore what the next five years might look like...</p>
                <p className="blog-card-meta">December 28, 2025 · 6 min read</p>
              </div>
            </article>

            {/* Post Card 4 */}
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
                <h3 className="blog-card-title">Creating the Perfect Digital Welcome Guide</h3>
                <p className="blog-card-excerpt">Your welcome guide is your guest&apos;s first impression. Learn how to make it informative, beautiful, and easy to use...</p>
                <p className="blog-card-meta">December 20, 2025 · 5 min read</p>
              </div>
            </article>

            {/* Post Card 5 */}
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

            {/* Post Card 6 */}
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
                <span className="blog-card-badge">INDUSTRY</span>
                <h3 className="blog-card-title">Why Response Time Matters More Than You Think</h3>
                <p className="blog-card-excerpt">Studies show that guests who receive responses within 5 minutes are 3x more likely to leave positive reviews...</p>
                <p className="blog-card-meta">December 10, 2025 · 3 min read</p>
              </div>
            </article>
          </div>

          {/* Pagination */}
          <div className="blog-pagination">
            <button className="blog-pagination-btn disabled">← Previous</button>
            <div className="blog-pagination-pages">
              <button className="blog-pagination-page active">1</button>
              <button className="blog-pagination-page">2</button>
              <button className="blog-pagination-page">3</button>
            </div>
            <button className="blog-pagination-btn">Next →</button>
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
