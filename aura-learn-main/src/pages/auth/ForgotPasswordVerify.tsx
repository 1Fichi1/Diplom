import { Link, useLocation, useNavigate } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/components/LanguageProvider";
import { AuthLangToggle } from "@/components/auth/AuthLangToggle";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { postAuthJson } from "@/lib/authPublicApi";

export default function ForgotPasswordVerify() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const email = (location.state as { email?: string } | null)?.email ?? "";
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (!email) navigate("/forgot-password", { replace: true });
  }, [email, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (code.length !== 6) return;
    setLoading(true);
    try {
      const { status } = await postAuthJson("/auth/recovery/verify/", { email, code });
      if (status !== 200) {
        toast.error(t("auth.invalidCode"));
        return;
      }
      navigate("/forgot-password/reset", { state: { email, code } });
    } catch {
      toast.error(t("auth.serverError"));
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    if (cooldown > 0 || !email) return;
    const { status } = await postAuthJson("/auth/recovery/request/", { email });
    if (status === 200) {
      setCooldown(60);
      toast.success(t("auth.recoveryCodeSent"));
    } else if (status === 404) {
      toast.error(t("auth.emailNotFound"));
    } else if (status === 503 || status === 500) {
      toast.error(t("auth.emailSendFailed"));
    } else {
      toast.error(t("auth.serverError"));
    }
  }

  if (!email) return null;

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
          <h1 className="text-2xl font-heading font-bold mb-1">{t("auth.verifyTitle")}</h1>
          <p className="text-sm text-muted-foreground">{t("auth.verifySubtitle", { email })}</p>
        </div>
        <form onSubmit={onSubmit} className="space-y-6">
          <div className="flex justify-center">
            <InputOTP maxLength={6} value={code} onChange={setCode}>
              <InputOTPGroup>
                {Array.from({ length: 6 }).map((_, i) => (
                  <InputOTPSlot key={i} index={i} />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>
          <button
            type="submit"
            disabled={loading || code.length !== 6}
            className="block w-full text-center gradient-bg text-primary-foreground h-11 rounded-xl font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {loading ? t("common.loading") : t("auth.verifySubmit")}
          </button>
          <button
            type="button"
            onClick={() => void resend()}
            disabled={cooldown > 0}
            className="block w-full text-sm text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
          >
            {cooldown > 0 ? t("auth.resendWait", { seconds: cooldown }) : t("auth.resend")}
          </button>
          <Link to="/login" className="block text-center text-sm text-muted-foreground hover:text-foreground">
            {t("auth.backLogin")}
          </Link>
        </form>
      </div>
    </div>
  );
}
