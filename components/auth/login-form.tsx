"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { APP_ROUTES } from "@/constants/app-routes";
import { PENDING_TOAST_STORAGE_KEY, useToast } from "@/hooks/use-toast";
import { login, saveAuthCredentials } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export default function LoginForm() {
  const router = useRouter();
  const { notify } = useToast();
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      debugger;
      await login({ userName, password });
      saveAuthCredentials({ userName, password });
      try {
        window.sessionStorage.setItem(
          PENDING_TOAST_STORAGE_KEY,
          "Login successful.",
        );
      } catch {
        notify("Login successful.", "success");
      }
      router.replace(APP_ROUTES.dashboard);
      router.refresh();
    } catch (loginError) {
      const message =
        loginError instanceof Error
          ? loginError.message
          : "Unable to sign in. Please try again.";
      setError(message);
      notify(message, "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-layout">
        <section className="auth-promo" aria-label="G-Mart point of sale">
          <a className="auth-brand" href={APP_ROUTES.login} aria-label="Nandilath G-Mart">
            <span className="brand-mark"><Icon name="shop" size={21} /></span>
            <span className="brand-name">Nandilath <span>G-Mart</span></span>
          </a>
          <div className="auth-promo-copy">
            <span className="auth-promo-kicker"><Icon name="spark" size={15} /> STORE WORKSPACE</span>
            <h1>Everything your store needs, in one place.</h1>
            <p>Manage billing, inventory, payments, and customers from your G-Mart workspace.</p>
          </div>
          <div className="auth-promo-features">
            <span><Icon name="check" size={15} /> Faster billing and sales</span>
            <span><Icon name="check" size={15} /> Inventory at a glance</span>
            <span><Icon name="check" size={15} /> Secure account access</span>
          </div>
          <span className="auth-promo-footer">NANDILATH G-MART · POINT OF SALE</span>
        </section>

        <section className="auth-card" aria-labelledby="login-title">
          <div className="auth-heading">
            <span className="auth-form-kicker">WELCOME BACK</span>
            <h2 id="login-title">Sign in to your account</h2>
            <p>Enter your store username and password to continue.</p>
          </div>

          <form className="auth-form" onSubmit={submitLogin}>
            <label className="auth-field">
              <span>Username</span>
              <input
                type="text"
                name="userName"
                autoComplete="username"
                placeholder="Enter your username"
                value={userName}
                onChange={(event) => setUserName(event.target.value)}
                required
              />
            </label>
            <label className="auth-field">
              <span>Password</span>
              <span className="auth-password-control">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  className="auth-password-toggle"
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  <Icon name={showPassword ? "eye-off" : "eye"} size={18} />
                </button>
              </span>
            </label>

            {error && <p className="auth-error" role="alert">{error}</p>}

            <Button className="auth-submit" type="submit" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign in"}
              {!submitting && <Icon name="arrow-right" size={17} />}
            </Button>
          </form>
          <p className="auth-card-footer"><Icon name="check" size={14} /> Your sign-in is protected by a secure session.</p>
        </section>
      </div>
    </main>
  );
}
