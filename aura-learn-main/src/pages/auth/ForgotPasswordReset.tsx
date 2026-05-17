import { Link, useLocation, useNavigate } from "react-router-dom";
import { GraduationCap, Eye, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/components/LanguageProvider";
import { AuthLangToggle } from "@/components/auth/AuthLangToggle";
import { PasswordStrengthBlock } from "@/components/auth/PasswordStrengthBlock";
import { postAuthJson } from "@/lib/authPublicApi";
import { isPasswordStrongEnough } from "@/lib/passwordStrength";
import { cn } from "@/lib/utils";

export default function ForgotPasswordReset() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { email?: string; code?: string } | null;
  const email = state?.email ?? "";
  const code = state?.code ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pwErr, setPwErr] = useState("");

  useEffect(() => {
    if (!email || !code) navigate("/forgot-password", { replace: true });
  }, [email, code, navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPwErr("");
    if (!isPasswordStrongEnough(password)) {
      setPwErr(t("auth.passwordWeak"));
      return;
    }
    if (password !== confirm) {
      setPwErr(t("auth.passwordMismatch"));
      return;
    }
    setLoading(true);
    try {
      const { status } = await postAuthJson("/auth/recovery/reset/", { email, code, new_password: password });
      if (status !== 200) {
        toast.error(t("auth.invalidCode"));
        return;
      }
      navigate("/login", { state: { passwordReset: true } });
    } catch {
      toast.error(t("auth.serverError"));
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all";

  if (!email || !code) return null;

  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-heading font-bold">{t("brand.name")}</span>
          </Link>
          <AuthLangToggle />
        </div>
        <div>
          <h1 className="text-2xl font-heading font-bold mb-1">{t("auth.resetTitle")}</h1>
          <p className="text-sm text-muted-foreground">{t("auth.resetSubtitle")}</p>
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1.5 block">{t("auth.password")}</label>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                className={cn(inputClass, "pr-11")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="mt-2">
              <PasswordStrengthBlock password={password} />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">{t("auth.confirmPassword")}</label>
            <input type="password" className={inputClass} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
          </div>
          {pwErr ? <p className="text-xs text-destructive">{pwErr}</p> : null}
          <button
            type="submit"
            disabled={loading}
            className="block w-full text-center gradient-bg text-primary-foreground h-11 rounded-xl font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {loading ? t("common.loading") : t("auth.savePassword")}
          </button>
          <Link to="/login" className="block text-center text-sm text-muted-foreground hover:text-foreground">
            {t("auth.backLogin")}
          </Link>
        </form>
      </div>
    </div>
  );
}
