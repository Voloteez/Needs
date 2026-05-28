import Link from "next/link";
import Image from "next/image";
import ScrollHeader from "../components/ScrollHeader";

export default function TermsPage() {
  return (
    <>
      {/* Navigation */}
      <ScrollHeader currentPath="/terms" variant="solid" />

      {/* Terms of Service Content */}
      <main className="legal-page">
        <div className="legal-container">
          <h1 className="legal-title">Terms of Service</h1>
          <p className="legal-updated">Last updated: January 15, 2026</p>

          <div className="legal-content">
            <p>
              Welcome to Needs. These Terms of Service (&quot;Terms&quot;) govern your access to and use of
              our AI concierge service for vacation rentals. By using our service, you agree to be
              bound by these Terms.
            </p>

            <h2>1. Acceptance of Terms</h2>
            <p>
              By accessing or using Needs, you agree to these Terms and our Privacy Policy. If you
              do not agree to these Terms, you may not use our service. We may modify these Terms
              at any time, and your continued use constitutes acceptance of those modifications.
            </p>

            <h2>2. Description of Service</h2>
            <p>
              Needs provides an AI-powered concierge service that answers guest questions on behalf
              of vacation rental hosts. Our service includes:
            </p>
            <ul>
              <li>Automated guest communication via AI chatbot</li>
              <li>Property knowledge management tools</li>
              <li>Escalation handling for complex inquiries</li>
              <li>Analytics and reporting on guest interactions</li>
              <li>Integration with property management systems</li>
            </ul>

            <h2>3. Account Registration</h2>
            <p>
              To use Needs, you must create an account and provide accurate, complete information.
              You are responsible for maintaining the security of your account credentials and for
              all activities that occur under your account. You must notify us immediately of any
              unauthorized use.
            </p>

            <h2>4. User Responsibilities</h2>
            <p>As a user of Needs, you agree to:</p>
            <ul>
              <li>Provide accurate and up-to-date property information</li>
              <li>Review and respond to escalated guest inquiries in a timely manner</li>
              <li>Comply with all applicable laws and regulations</li>
              <li>Not use the service for any unlawful or prohibited purpose</li>
              <li>Not attempt to reverse engineer, modify, or interfere with the service</li>
              <li>Not upload malicious content or attempt to compromise our systems</li>
            </ul>

            <h2>5. AI-Generated Responses</h2>
            <p>
              Our AI generates responses based on the information you provide. While we strive for
              accuracy, you acknowledge that:
            </p>
            <ul>
              <li>AI responses may occasionally contain errors or inaccuracies</li>
              <li>You are responsible for the accuracy of information you provide to the AI</li>
              <li>You should review AI responses periodically and correct any issues</li>
              <li>Critical or safety-related information should be verified by you</li>
            </ul>

            <h2>6. Fees and Payment</h2>
            <p>
              Needs is offered on a subscription basis. By subscribing, you agree to pay the
              applicable fees as described on our pricing page. Fees are billed in advance on a
              monthly basis and are non-refundable except as required by law. We may change our
              fees upon 30 days&apos; notice.
            </p>

            <h2>7. Intellectual Property</h2>
            <p>
              Needs and its original content, features, and functionality are owned by Needs and
              are protected by international copyright, trademark, and other intellectual property
              laws. You retain ownership of the content you provide, but grant us a license to use
              it to provide the service.
            </p>

            <h2>8. Limitation of Liability</h2>
            <p>
              To the maximum extent permitted by law, Needs shall not be liable for any indirect,
              incidental, special, consequential, or punitive damages, including loss of profits,
              data, or goodwill, arising from your use of the service. Our total liability shall
              not exceed the amount you paid us in the twelve months preceding the claim.
            </p>

            <h2>9. Disclaimer of Warranties</h2>
            <p>
              The service is provided &quot;as is&quot; and &quot;as available&quot; without warranties of any kind,
              either express or implied, including but not limited to implied warranties of
              merchantability, fitness for a particular purpose, and non-infringement. We do not
              warrant that the service will be uninterrupted, secure, or error-free.
            </p>

            <h2>10. Indemnification</h2>
            <p>
              You agree to indemnify and hold harmless Needs and its officers, directors, employees,
              and agents from any claims, damages, losses, or expenses arising from your use of the
              service, your violation of these Terms, or your violation of any rights of another party.
            </p>

            <h2>11. Termination</h2>
            <p>
              We may terminate or suspend your account at any time for any reason, including breach
              of these Terms. Upon termination, your right to use the service will cease immediately.
              You may cancel your subscription at any time through your account settings.
            </p>

            <h2>12. Governing Law</h2>
            <p>
              These Terms shall be governed by and construed in accordance with the laws of France,
              without regard to its conflict of law provisions. Any disputes arising from these Terms
              shall be resolved in the courts of Paris, France.
            </p>

            <h2>13. Contact Information</h2>
            <p>
              If you have any questions about these Terms, please contact us at:{" "}
              <a href="mailto:legal@needsai.com">legal@needsai.com</a>
            </p>
          </div>
        </div>
      </main>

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
                  <li><Link href="/contact">Contact</Link></li>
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
