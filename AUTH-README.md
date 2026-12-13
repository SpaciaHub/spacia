# Spacia auth: Roofline + one question at a time

- Log in: one screen under the logo's roofline.
- Sign up: one question per step (who, name, email, phone, school for students, password). The roof fills in as you go. Enter moves to the next step, and Back keeps your answers. `?role=landlord` skips the first question.
- Forgot and reset password use the same shell.
- Auth logic and API calls are unchanged: same `api.auth.*` calls, same redirects, same `/check-email` after sign up.
- Colours come from the homepage theme variables, so light mode works.

Files
- src/app/(auth)/layout.tsx (replaced: no more photo half, AuthAside is no longer used)
- src/app/(auth)/auth.css (new)
- src/components/auth/AuthShell.tsx (new)
- src/app/(auth)/login, signup, forgot-password, reset-password/page.tsx (replaced)
