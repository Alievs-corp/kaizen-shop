const maxEmail = 254;
const minPassword = 8;
const maxPasswordBytes = 72;
const address = /^[^\s@<>"]+@[^\s@<>".]+(\.[^\s@<>".]+)+$/;

export type SignInMode = "login" | "register";

export type CredentialProblem = "emailInvalid" | "passwordMissing" | "passwordInvalid";

export function normalizeEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  return email.length <= maxEmail && address.test(email) ? email : null;
}

export function checkCredentials(mode: SignInMode, email: string, password: string): CredentialProblem | null {
  if (!normalizeEmail(email)) return "emailInvalid";
  if (mode === "login") return password ? null : "passwordMissing";
  const fits = password.length >= minPassword && new TextEncoder().encode(password).length <= maxPasswordBytes;
  return fits ? null : "passwordInvalid";
}
