import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/LanguageProvider";
import { isPasswordStrongEnough, passwordRuleChecks, passwordStrengthLevel } from "@/lib/passwordStrength";

export function PasswordStrengthBlock({ password }: { password: string }) {
  const { t } = useLanguage();
  const checks = passwordRuleChecks(password);
  const level = passwordStrengthLevel(password);
  const ok = isPasswordStrongEnough(password);

  const rules: { key: keyof typeof checks; labelKey: string }[] = [
    { key: "len8", labelKey: "auth.rule.len" },
    { key: "upper", labelKey: "auth.rule.upper" },
    { key: "lower", labelKey: "auth.rule.lower" },
    { key: "digit", labelKey: "auth.rule.digit" },
    { key: "special", labelKey: "auth.rule.special" },
  ];

  const barClass =
    level === "weak" ? "bg-destructive" : level === "medium" ? "bg-primary/60" : "bg-primary";
  const width = level === "weak" ? "33%" : level === "medium" ? "66%" : "100%";
  const label =
    level === "weak" ? t("auth.strength.weak") : level === "medium" ? t("auth.strength.medium") : t("auth.strength.strong");

  return (
    <div className="space-y-2">
      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
        <div className={cn("h-full transition-all duration-300", barClass)} style={{ width }} />
      </div>
      <p className="text-xs text-muted-foreground">
        {label}
        {ok ? <span className="text-primary"> — OK</span> : null}
      </p>
      <ul className="space-y-1 text-xs">
        {rules.map((r) => (
          <li key={r.key} className="flex items-center gap-2">
            {checks[r.key] ? (
              <Check className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden />
            ) : (
              <X className="w-3.5 h-3.5 text-destructive shrink-0" aria-hidden />
            )}
            <span className={checks[r.key] ? "text-foreground" : "text-muted-foreground"}>{t(r.labelKey)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
