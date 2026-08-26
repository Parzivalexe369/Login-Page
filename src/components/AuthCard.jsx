import { useEffect, useState } from "react";
import { supabase, configError, setRemember, isRemembered, redirectTo } from "../lib/supabase.js";
import { readable } from "../lib/messages.js";
import {
  MailIcon, LockIcon, EyeIcon, EyeOffIcon,
  CheckIcon, ArrowIcon, GoogleIcon, FacebookIcon, AppleIcon
} from "./Icons.jsx";

const COPY = {
  signin: {
    title: "Welcome back",
    subtitle: "Sign in to continue your creative journey.",
    action: "Sign in",
    pending: "Signing in",
    switchText: "New here?",
    switchBtn: "Create an account",
    autoComplete: "current-password",
    placeholder: "Enter your password"
  },
  signup: {
    title: "Create account",
    subtitle: "Start your creative journey in a minute.",
    action: "Create account",
    pending: "Creating account",
    switchText: "Already have an account?",
    switchBtn: "Sign in",
    autoComplete: "new-password",
    placeholder: "At least 8 characters"
  }
};

const EMAIL_KEY = "loginEmail";
const PROVIDERS = [
  { id: "google", name: "Google", Icon: GoogleIcon },
  { id: "facebook", name: "Facebook", Icon: FacebookIcon },
  { id: "apple", name: "Apple", Icon: AppleIcon }
];

export default function AuthCard({ onSignedIn }) {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRememberState] = useState(isRemembered);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  /* Tracked apart from `busy` so a provider redirect never relabels the
     email submit button. */
  const [pendingProvider, setPendingProvider] = useState(null);

  const copy = COPY[mode];

  /* Prefill the address from last time. */
  useEffect(() => {
    try {
      const saved = localStorage.getItem(EMAIL_KEY);
      if (saved) setEmail(saved);
    } catch {
      /* storage unavailable */
    }
  }, []);

  useEffect(() => {
    if (configError) setStatus({ text: configError, kind: "error" });
  }, []);

  /* Called both as a click handler (receives an event) and directly with a
     target mode, so only trust a string argument. */
  function switchMode(target) {
    setMode(typeof target === "string" ? target : mode === "signin" ? "signup" : "signin");
    setErrors({ email: "", password: "" });
    setStatus(null);
  }

  function validateEmail(value = email) {
    const trimmed = value.trim();
    if (!trimmed) return "Enter your email address.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      return "That does not look like a valid email address.";
    }
    return "";
  }

  /* Only enforce a minimum when creating an account — an existing account may
     predate the rule, and Supabase is the real authority either way. */
  function validatePassword(value = password) {
    if (!value) return "Enter your password.";
    if (mode === "signup" && value.length < 8) return "Use at least 8 characters.";
    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy || pendingProvider || configError) return;

    const next = { email: validateEmail(), password: validatePassword() };
    setErrors(next);
    if (next.email || next.password) return;

    const address = email.trim();
    setStatus(null);
    setBusy(true);
    setRemember(remember);

    try {
      if (remember) localStorage.setItem(EMAIL_KEY, address);
      else localStorage.removeItem(EMAIL_KEY);
    } catch {
      /* storage unavailable */
    }

    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email: address,
        password,
        options: { emailRedirectTo: redirectTo() }
      });
      setBusy(false);

      if (error) return setStatus({ text: readable(error), kind: "error" });

      /* No session back means the project requires email confirmation. */
      if (!data.session) {
        setMode("signin");
        setPassword("");
        setStatus({
          text: `Account created. Check ${address} for a confirmation link, then sign in.`,
          kind: "success"
        });
        return;
      }
      return onSignedIn(data.user);
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: address,
      password
    });
    setBusy(false);

    if (error) {
      /* A correct password still fails when no account exists yet, so offer
         the way out instead of leaving a dead end. */
      const noAccount = /invalid login credentials/i.test(error.message || "");
      return setStatus({
        text: readable(error),
        kind: "error",
        action: noAccount
          ? { label: "Create one", onClick: () => switchMode("signup") }
          : undefined
      });
    }
    onSignedIn(data.user);
  }

  async function handleForgot() {
    if (busy || configError) return;

    const problem = validateEmail();
    if (problem) {
      setErrors({ ...errors, email: problem });
      return setStatus({
        text: "Enter your email address first, then tap Forgot password.",
        kind: "info"
      });
    }

    const address = email.trim();
    setStatus({ text: "Sending reset link…", kind: "info" });

    const { error } = await supabase.auth.resetPasswordForEmail(address, {
      redirectTo: redirectTo()
    });

    if (error) return setStatus({ text: readable(error), kind: "error" });
    setStatus({
      text: `If an account exists for ${address}, a reset link is on its way.`,
      kind: "success"
    });
  }

  /* On success the browser leaves for the provider and comes back with tokens
     in the URL, which detectSessionInUrl picks up — so there is nothing to do
     here but surface a failure. Asking Supabase directly means each button
     starts working the moment its provider is switched on, with no code change. */
  async function handleProvider(id, name) {
    if (busy || pendingProvider || configError) return;

    setStatus(null);
    setPendingProvider(id);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: id,
      options: { redirectTo: redirectTo() }
    });

    if (!error) return;
    setPendingProvider(null);

    const off = /not enabled|unsupported provider|provider is not/i.test(error.message || "");
    setStatus({
      text: off
        ? `${name} sign-in is not enabled yet. Turn the provider on in Supabase to use it.`
        : readable(error),
      kind: off ? "info" : "error"
    });
  }

  return (
    <>
      <header className="card__head">
        <h1>{copy.title}</h1>
        <p>{copy.subtitle}</p>
      </header>

      {status && (
        <p className={`status status--${status.kind}`} role="status">
          {status.text}
          {status.action && (
            <button type="button" className="status__action" onClick={status.action.onClick}>
              {status.action.label}
            </button>
          )}
        </p>
      )}

      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className={`field${errors.email ? " is-invalid" : ""}`}>
          <label htmlFor="email">Email</label>
          <div className="input">
            <MailIcon />
            <input
              type="email"
              id="email"
              name="email"
              placeholder="jane.doe@email.com"
              autoComplete="email"
              spellCheck="false"
              value={email}
              aria-invalid={errors.email ? "true" : "false"}
              aria-describedby="emailError"
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors({ ...errors, email: validateEmail(e.target.value) });
              }}
              onBlur={() => setErrors({ ...errors, email: validateEmail() })}
            />
          </div>
          <p className="error" id="emailError" role="alert">{errors.email}</p>
        </div>

        <div className={`field${errors.password ? " is-invalid" : ""}`}>
          <label htmlFor="password">Password</label>
          <div className="input">
            <LockIcon />
            <input
              type={showPassword ? "text" : "password"}
              id="password"
              name="password"
              placeholder={copy.placeholder}
              autoComplete={copy.autoComplete}
              value={password}
              aria-invalid={errors.password ? "true" : "false"}
              aria-describedby="passwordError"
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) {
                  setErrors({ ...errors, password: validatePassword(e.target.value) });
                }
              }}
              onBlur={() => setErrors({ ...errors, password: validatePassword() })}
            />
            <button
              type="button"
              className="reveal"
              aria-pressed={showPassword}
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)}
            >
              <EyeIcon />
              <EyeOffIcon />
            </button>
          </div>
          <p className="error" id="passwordError" role="alert">{errors.password}</p>
        </div>

        {/* Remember me and password reset only mean something when signing in. */}
        {mode === "signin" && (
          <div className="row">
            <label className="check">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => {
                  setRememberState(e.target.checked);
                  setRemember(e.target.checked);
                }}
              />
              <span className="check__box" aria-hidden="true"><CheckIcon /></span>
              <span className="check__label">Remember me</span>
            </label>
            <button type="button" className="link" onClick={handleForgot}>
              Forgot password?
            </button>
          </div>
        )}

        <button
          className={`submit${busy ? " is-busy" : ""}`}
          type="submit"
          disabled={Boolean(configError)}
        >
          <span>{busy ? copy.pending : copy.action}</span>
          <ArrowIcon />
        </button>
      </form>

      {/* Kept directly under the button: below the divider and socials it
          fell past the fold, hiding the only route to registration. */}
      <p className="switch">
        <span>{copy.switchText}</span>
        <button type="button" className="switch__btn" onClick={switchMode}>
          {copy.switchBtn}
        </button>
      </p>

      <div className="divider"><span>or continue with</span></div>

      <div className="socials">
        {PROVIDERS.map(({ id, name, Icon }) => (
          <button
            key={id}
            type="button"
            className={`social${pendingProvider === id ? " is-busy" : ""}`}
            aria-label={`Continue with ${name}`}
            aria-busy={pendingProvider === id}
            disabled={Boolean(pendingProvider)}
            onClick={() => handleProvider(id, name)}
          >
            <Icon />
          </button>
        ))}
      </div>
    </>
  );
}
