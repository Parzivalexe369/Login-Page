/* Supabase error text is decent, but a few cases read better reworded. */
export function readable(error) {
  const message = error?.message || "Something went wrong. Try again.";

  if (/invalid login credentials/i.test(message)) {
    return "That email and password do not match an account.";
  }
  if (/email not confirmed/i.test(message)) {
    return "Confirm your email address first — check your inbox for the link.";
  }
  if (/user already registered|already been registered/i.test(message)) {
    return "That email already has an account. Try signing in instead.";
  }
  if (/password should be at least/i.test(message)) {
    return "Password is too short for this project's policy.";
  }
  if (/rate limit|too many|for security purposes/i.test(message)) {
    return "Too many attempts. Wait a minute and try again.";
  }
  if (/failed to fetch|networkerror/i.test(message)) {
    return "Could not reach Supabase. Check your connection.";
  }
  return message;
}
