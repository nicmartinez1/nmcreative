"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

type LeadDetails = {
  businessName: string;
  phone: string;
  email: string;
  address: string;
  isStartup: boolean;
  services: string[];
  message: string;
};

const emptyLead: LeadDetails = {
  businessName: "",
  phone: "",
  email: "",
  address: "",
  isStartup: false,
  services: [],
  message: "",
};

const serviceOptions = [
  "Web Design",
  "Social Media Management",
  "Ad Campaigns",
  "SEO Optimization",
];

export default function SiteAssistant() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const [leadStage, setLeadStage] = useState<"form" | "confirm" | null>(null);
  const [lead, setLead] = useState<LeadDetails>(emptyLead);
  const [leadError, setLeadError] = useState("");
  const [isSavingLead, setIsSavingLead] = useState(false);
  const [leadSubmitted, setLeadSubmitted] = useState(false);
  const conversationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    conversationRef.current?.scrollTo({
      top: conversationRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, leadStage]);

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/client-access")) {
    return null;
  }

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = input.trim();
    if (!content || isSending) return;

    const nextMessages = [...messages, { role: "user" as const, content }];
    setMessages(nextMessages);
    setInput("");
    setChatError("");
    setIsSending(true);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages.slice(-12) }),
      });
      const result = await response.json();
      if (!response.ok) {
        setChatError(result.error || "The assistant couldn't reply. Please try again.");
        return;
      }
      setMessages([...nextMessages, { role: "assistant", content: result.reply }]);
    } catch {
      setChatError("The assistant couldn't connect. Please try again in a moment.");
    } finally {
      setIsSending(false);
    }
  };

  const reviewLead = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLeadError("");
    setLeadStage("confirm");
  };

  const saveLead = async () => {
    if (isSavingLead) return;
    setIsSavingLead(true);
    setLeadError("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lead),
      });
      const result = await response.json();
      if (!response.ok) {
        setLeadError(result.error || "Your details couldn't be sent. Please try again.");
        return;
      }
      setLeadSubmitted(true);
    } catch {
      setLeadError("Your details couldn't be sent. Please try again in a moment.");
    } finally {
      setIsSavingLead(false);
    }
  };

  const toggleService = (service: string) => {
    setLead((current) => ({
      ...current,
      services: current.services.includes(service)
        ? current.services.filter((item) => item !== service)
        : [...current.services, service],
    }));
  };

  return (
    <div className="ws-assistant">
      {isOpen && (
        <section className="ws-assistant-panel" role="dialog" aria-modal="false" aria-labelledby="ws-assistant-title">
          <header className="ws-assistant-header">
            <div>
              <span className="ws-assistant-eyebrow">WEB SKILLET</span>
              <h2 id="ws-assistant-title">How can we help?</h2>
            </div>
            <button
              type="button"
              className="ws-assistant-close"
              aria-label="Close chat"
              onClick={() => setIsOpen(false)}
            >
              ×
            </button>
          </header>

          <div className="ws-assistant-conversation" ref={conversationRef} aria-live="polite">
            {!messages.length && !leadStage && (
              <div className="ws-assistant-message ws-assistant-message-bot">
                Hi! I can explain our services and plans, or help you get ready to schedule a call.
              </div>
            )}
            {messages.map((message, index) => (
              <div
                key={`${index}-${message.role}`}
                className={`ws-assistant-message ${message.role === "user" ? "ws-assistant-message-user" : "ws-assistant-message-bot"}`}
              >
                {message.content}
              </div>
            ))}
            {isSending && <div className="ws-assistant-message ws-assistant-message-bot">Thinking…</div>}
            {chatError && <p className="ws-assistant-error" role="alert">{chatError}</p>}

            {leadSubmitted ? (
              <div className="ws-assistant-message ws-assistant-message-bot">
                Thanks, {lead.businessName}. Your details have been sent to Web Skillet. Use the link below to schedule your call.
                <a className="ws-assistant-inline-link" href="/contact">Go to scheduling</a>
              </div>
            ) : leadStage === "form" ? (
              <form className="ws-assistant-lead-form" onSubmit={reviewLead}>
                <p className="ws-assistant-form-intro">Share a few details so our team can follow up.</p>
                <label>
                  Business name
                  <input
                    value={lead.businessName}
                    onChange={(event) => setLead({ ...lead, businessName: event.target.value })}
                    autoComplete="organization"
                    required
                  />
                </label>
                <label>
                  Email
                  <input
                    type="email"
                    value={lead.email}
                    onChange={(event) => setLead({ ...lead, email: event.target.value })}
                    autoComplete="email"
                    required
                  />
                </label>
                <label>
                  Phone
                  <input
                    type="tel"
                    value={lead.phone}
                    onChange={(event) => setLead({ ...lead, phone: event.target.value })}
                    autoComplete="tel"
                    required
                  />
                </label>
                {!lead.isStartup && (
                  <label>
                    Business address
                    <input
                      value={lead.address}
                      onChange={(event) => setLead({ ...lead, address: event.target.value })}
                      autoComplete="street-address"
                      required
                    />
                  </label>
                )}
                <label className="ws-assistant-startup">
                  <input
                    type="checkbox"
                    checked={lead.isStartup}
                    onChange={(event) => setLead({ ...lead, isStartup: event.target.checked, address: "" })}
                  />
                  New business without an address yet
                </label>
                <fieldset>
                  <legend>Services you’re interested in</legend>
                  {serviceOptions.map((service) => (
                    <label className="ws-assistant-service" key={service}>
                      <input
                        type="checkbox"
                        checked={lead.services.includes(service)}
                        onChange={() => toggleService(service)}
                      />
                      {service}
                    </label>
                  ))}
                </fieldset>
                <label>
                  Anything else? (optional)
                  <textarea
                    rows={2}
                    value={lead.message}
                    onChange={(event) => setLead({ ...lead, message: event.target.value })}
                  />
                </label>
                <p className="ws-assistant-privacy">
                  Your details are sent to Web Skillet only after you review and confirm them.
                </p>
                <button className="ws-assistant-submit" type="submit">Review my details</button>
              </form>
            ) : leadStage === "confirm" ? (
              <div className="ws-assistant-confirm">
                <p className="ws-assistant-form-intro">Please confirm these details before sending:</p>
                <dl>
                  <dt>Business</dt><dd>{lead.businessName}</dd>
                  <dt>Email</dt><dd>{lead.email}</dd>
                  <dt>Phone</dt><dd>{lead.phone}</dd>
                  {!lead.isStartup && <><dt>Address</dt><dd>{lead.address}</dd></>}
                  <dt>Services</dt><dd>{lead.services.length ? lead.services.join(", ") : "Not specified"}</dd>
                  {lead.message && <><dt>Note</dt><dd>{lead.message}</dd></>}
                </dl>
                {leadError && <p className="ws-assistant-error" role="alert">{leadError}</p>}
                <div className="ws-assistant-confirm-actions">
                  <button type="button" className="ws-assistant-secondary" onClick={() => setLeadStage("form")}>
                    Edit details
                  </button>
                  <button type="button" className="ws-assistant-submit" onClick={saveLead} disabled={isSavingLead}>
                    {isSavingLead ? "Sending…" : "Confirm and send"}
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {!leadStage && !leadSubmitted && (
            <form className="ws-assistant-chat-form" onSubmit={sendMessage}>
              <input
                aria-label="Message the Web Skillet assistant"
                placeholder="Ask about services or plans…"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={1500}
                disabled={isSending}
              />
              <button type="submit" aria-label="Send message" disabled={isSending || !input.trim()}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 21 3l-5.8 18-3.1-7.1L3 11.5Zm9.1 2.4L21 3" /></svg>
              </button>
            </form>
          )}
          {!leadSubmitted && (
            <div className="ws-assistant-footer">
              {!leadStage ? (
                <button
                  type="button"
                  className="ws-assistant-secondary"
                  onClick={() => {
                    setLead(emptyLead);
                    setLeadError("");
                    setLeadStage("form");
                  }}
                >
                  Share details &amp; schedule
                </button>
              ) : (
                <button
                  type="button"
                  className="ws-assistant-secondary"
                  onClick={() => {
                    setLeadStage(null);
                    setLeadError("");
                  }}
                >
                  Back to chat
                </button>
              )}
              <span>Messages are processed by our AI provider. Please don’t share sensitive information.</span>
            </div>
          )}
        </section>
      )}

      <button
        type="button"
        className="ws-assistant-launcher"
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close Web Skillet assistant" : "Chat with Web Skillet"}
        onClick={() => setIsOpen((open) => !open)}
      >
        {isOpen ? (
          <span aria-hidden="true">×</span>
        ) : (
          <>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2 1-5a7.5 7.5 0 1 1 16-4.5Z" />
              <path d="M8 11h8M8 14h5" />
            </svg>
            <span>Ask us</span>
          </>
        )}
      </button>
    </div>
  );
}
