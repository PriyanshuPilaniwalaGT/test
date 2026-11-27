import { useState } from "react";
import gtMark from "../../assets/gt-mark.png";
import { authMode } from "../../features/flags";
import { signInWithSso } from "../../utils/auth";
import Icon from "../Shell/Icon";
import LoginBackground from "./LoginBackground";
import "./LoginScreen.css";

interface LoginScreenProps {
  onLogin: () => void;
}

/**
 * SSO-only sign-in. There is no password form: analysts sign in with their
 * Grant Thornton Microsoft account (Entra ID), and access is governed by the
 * Entra app's assigned roles (checked by the backend on token exchange).
 * In demo mode the same button signs a demo analyst in directly.
 */
export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSignIn() {
    setError("");
    setSubmitting(true);
    try {
      await signInWithSso();
      onLogin();
    } catch (err) {
      // The analyst closing the Microsoft popup isn't an error worth shouting about.
      const message = (err as Error).message ?? "";
      setError(/user_cancelled|popup_window_error/i.test(message) ? "Sign-in was cancelled." : message || "Sign-in failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-screen">
      <div className="login-glow login-glow-top" aria-hidden="true" />
      <div className="login-glow login-glow-corner" aria-hidden="true" />
      <img className="login-mark" src={gtMark} alt="" aria-hidden="true" />
      <LoginBackground />

      <div className="login-logo" title="Approved Grant Thornton logo asset goes here">GT logo placeholder</div>

      <main className="login-main">
        <header className="login-heading">
          <p className="login-eyebrow">Cyber Fusion Center &amp; Intelligence</p>
          <h1 className="login-title">Queue Management Agent</h1>
          <p className="login-tagline">New incidents call down the hierarchy until someone accepts</p>
        </header>

        <section className="login-card" aria-labelledby="login-card-title">
          <div className="stack-4">
            <h2 className="section-title login-card-title" id="login-card-title">Sign in to continue</h2>
            <p className="meta-text">Use your Grant Thornton work account. Access is managed through Microsoft Entra ID.</p>
          </div>

          {error && <div className="login-error" role="alert">{error}</div>}

          <button className="btn btn-primary login-submit login-sso" type="button" onClick={handleSignIn} disabled={submitting}>
            {submitting ? <Icon name="running" size="sm" spin /> : <Icon name="microsoft" size="sm" />}
            {submitting ? "Signing in…" : "Sign in with Microsoft"}
          </button>

          <ul className="login-facts caption-text">
            <li className="cluster"><Icon name="benign" size="xs" />Single sign-on with Entra ID and MFA</li>
            <li className="cluster"><Icon name="user" size="xs" />Role-based access for SOC analysts and leads</li>
          </ul>

          {authMode === "demo" && (
            <p className="caption-text login-demo" role="note">
              Demo mode: SSO is simulated and you are signed in as a demo analyst. Set VITE_AUTH_MODE=entra to use Microsoft sign-in.
            </p>
          )}

          <p className="meta-text login-request">Need access? <a href="#request">Request the Queue agent role</a></p>
        </section>
      </main>

      <footer className="login-footer">
        <nav className="login-footer-links" aria-label="Legal and support">
          <a href="#privacy">Privacy Policy</a>
          <a href="#terms">Terms of Service</a>
          <a href="#support">Contact Support</a>
          <a href="#knowledge">Knowledge Base</a>
        </nav>
        <p>© 2026 [Company name]. All rights reserved.</p>
      </footer>
    </div>
  );
}
