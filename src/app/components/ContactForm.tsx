"use client";

import { useState } from "react";
import Link from "next/link";

export default function ContactForm() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    properties: "",
    message: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email";
    }

    if (!formData.subject) {
      newErrors.subject = "Please select a subject";
    }

    if (!formData.message.trim()) {
      newErrors.message = "Message is required";
    }

    if (formData.subject === "Join the beta" && !formData.properties) {
      newErrors.properties = "Please select the number of properties";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    // Simulate form submission
    try {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      setIsSuccess(true);
    } catch {
      setSubmitError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  if (isSuccess) {
    return (
      <div className="contact-success">
        <div className="contact-success-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
        </div>
        <p className="contact-success-text">Thanks! We&apos;ll be in touch soon.</p>
        <Link href="/" className="contact-success-link">Back to home</Link>
      </div>
    );
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      {submitError && (
        <div className="contact-form-error">
          {submitError}
        </div>
      )}

      <div className="contact-field">
        <label htmlFor="name" className="contact-label">Name</label>
        <input
          type="text"
          id="name"
          name="name"
          className={`contact-input ${errors.name ? "error" : ""}`}
          placeholder="Your name"
          value={formData.name}
          onChange={handleChange}
        />
        {errors.name && <span className="contact-field-error">{errors.name}</span>}
      </div>

      <div className="contact-field">
        <label htmlFor="email" className="contact-label">Email</label>
        <input
          type="email"
          id="email"
          name="email"
          className={`contact-input ${errors.email ? "error" : ""}`}
          placeholder="you@example.com"
          value={formData.email}
          onChange={handleChange}
        />
        {errors.email && <span className="contact-field-error">{errors.email}</span>}
      </div>

      <div className="contact-field">
        <label htmlFor="subject" className="contact-label">What&apos;s this about?</label>
        <select
          id="subject"
          name="subject"
          className={`contact-input contact-select ${errors.subject ? "error" : ""}`}
          value={formData.subject}
          onChange={handleChange}
        >
          <option value="">Select a topic</option>
          <option value="Join the beta">Join the beta</option>
          <option value="Product question">Product question</option>
          <option value="Partnership inquiry">Partnership inquiry</option>
          <option value="Press/media">Press/media</option>
          <option value="Other">Other</option>
        </select>
        {errors.subject && <span className="contact-field-error">{errors.subject}</span>}
      </div>

      {formData.subject === "Join the beta" && (
        <div className="contact-field">
          <label htmlFor="properties" className="contact-label">How many properties do you manage?</label>
          <select
            id="properties"
            name="properties"
            className={`contact-input contact-select ${errors.properties ? "error" : ""}`}
            value={formData.properties}
            onChange={handleChange}
          >
            <option value="">Select an option</option>
            <option value="1">1</option>
            <option value="2-5">2-5</option>
            <option value="6-10">6-10</option>
            <option value="11+">11+</option>
          </select>
          {errors.properties && <span className="contact-field-error">{errors.properties}</span>}
        </div>
      )}

      <div className="contact-field">
        <label htmlFor="message" className="contact-label">Message</label>
        <textarea
          id="message"
          name="message"
          className={`contact-input contact-textarea ${errors.message ? "error" : ""}`}
          placeholder="Tell us more..."
          rows={5}
          value={formData.message}
          onChange={handleChange}
        />
        {errors.message && <span className="contact-field-error">{errors.message}</span>}
      </div>

      <button type="submit" className="contact-submit" disabled={isSubmitting}>
        {isSubmitting ? "Sending..." : "Send message"}
      </button>
    </form>
  );
}
