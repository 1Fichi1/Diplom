import { Link, useNavigate } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/components/LanguageProvider";
import { AuthLangToggle } from "@/components/auth/AuthLangToggle";
import { postAuthJson } from "@/lib/authPublicApi";

export default function ForgotPassword() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErr(t("auth.emailInvalid"));
      return;
    }
    setLoading(true);
    try {
      const { status } = await postAuthJson<{ detail?: string }>("/auth/recovery/request/", {
        email: email.trim().toLowerCase(),
      });
      if (status === 404) {
        setErr(t("auth.emailNotFound"));
        return;
      }
      if (status === 503 || status === 500) {
        toast.error(t("auth.emailSendFailed"));
        return;
      }
      if (status !== 200) {
        toast.error(t("auth.serverError"));
        return;
      }
      toast.success(t("auth.recoveryCodeSent"));
      navigate("/forgot-password/verify", { state: { email: email.trim().toLowerCase() } });
    } catch {
      toast.error(t("auth.serverError"));
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all";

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
          <h1 className="text-2xl font-heading font-bold mb-1">{t("auth.forgotTitle")}</h1>
          <p className="text-sm text-muted-foreground">{t("auth.forgotSubtitle")}</p>
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1.5 block">{t("auth.email")}</label>
            <input type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            {err ? <p className="text-xs text-destructive mt-1">{err}</p> : null}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="block w-full text-center gradient-bg text-primary-foreground h-11 rounded-xl font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {loading ? t("common.loading") : t("auth.sendCode")}
          </button>
          <Link to="/login" className="block text-center text-sm text-muted-foreground hover:text-foreground">
            {t("auth.backLogin")}
          </Link>
        </form>
      </div>
    </div>
  );
}
