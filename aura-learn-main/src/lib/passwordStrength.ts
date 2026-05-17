export type PasswordStrengthLevel = "weak" | "medium" | "strong";

export type PasswordRuleChecks = {
  len8: boolean;
  upper: boolean;
  lower: boolean;
  digit: boolean;
  special: boolean;
};

const SPECIAL_RE = /[!@#$%^&*]/;

export function passwordRuleChecks(password: string): PasswordRuleChecks {
  return {
    len8: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    digit: /\d/.test(password),
    special: SPECIAL_RE.test(password),
  };
}

export function passwordStrengthLevel(password: string): PasswordStrengthLevel {
  const r = passwordRuleChecks(password);
  const score = Object.values(r).filter(Boolean).length;
  if (score <= 2) return "weak";
  if (score <= 4) return "medium";
  return "strong";
}

export function isPasswordStrongEnough(password: string): boolean {
  return Object.values(passwordRuleChecks(password)).every(Boolean);
}

export function isValidUsername(username: string): boolean {
  return /^[\w]{3,}$/.test(username);
}
