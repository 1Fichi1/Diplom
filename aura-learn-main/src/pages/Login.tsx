import { Link, useNavigate, useLocation } from "react-router-dom";
import { GraduationCap, Eye, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { isAxiosError } from "axios";
import { homePathForRole } from "@/components/RoleRoute";
import { useAuth } from "@/components/AuthProvider";
import { useAuthStore } from "@/stores/authStore";
import { useAdminMockStore } from "@/stores/adminMockStore";
import { useLanguage } from "@/components/LanguageProvider";
import { AuthLangToggle } from "@/components/auth/AuthLangToggle";

export default function Login() {
  const { t } = useLanguage();
  const [showPw, setShowPw] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const st = location.state as { registered?: boolean; passwordReset?: boolean; accountDeleted?: boolean } | null;
    if (st?.registered) {
      toast.success(t("auth.registerSuccess"));
      navigate(location.pathname, { replace: true, state: {} });
    } else if (st?.passwordReset) {
      toast.success(t("auth.passwordChanged"));
      navigate(location.pathname, { replace: true, state: {} });
    } else if (st?.accountDeleted) {
      toast.success(t("auth.accountDeleted"));
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.pathname, location.state, navigate, t]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (useAdminMockStore.getState().isEmailBlocked(email)) {
      toast.error(t("auth.accountBlocked"));
      return;
    }
    setLoading(true);
    try {
      await login(email, password);
      toast.success(t("auth.loginSuccess"));
      const r = useAuthStore.getState().uiRole;
      navigate(homePathForRole(r));
    } catch (err) {
      if (err instanceof Error && err.message === "PROFILE_LOAD_FAILED") {
        toast.error(t("auth.profileLoadFailed"));
        return;
      }
      let msg = t("auth.loginFailed");
      if (isAxiosError(err)) {
        if (!err.response) {
          toast.error(t("auth.noConnection"));
          return;
        }
        if (err.response.status === 403) {
          const data = err.response.data as { detail?: string; error?: string };
          if (typeof data?.error === "string" && data.error.trim()) {
            toast.error(data.error.trim());
            return;
          }
          if (data?.detail === "account_inactive") {
            toast.error(t("auth.accountBlockedLogin"));
            return;
          }
        }
        const d = err.response.data as { detail?: unknown; non_field_errors?: string[] };
        if (d && typeof d.detail === "string") msg = d.detail;
        else if (d && Array.isArray(d.non_field_errors) && d.non_field_errors[0]) msg = String(d.non_field_errors[0]);
        else if (d && typeof d.detail === "object" && d.detail !== null) msg = t("auth.checkCredentials");
      }
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all";

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 gradient-bg relative items-center justify-center noise-overlay">
        <div className="relative z-10 text-center px-12">
          <div className="w-16 h-16 rounded-2xl bg-primary-foreground/20 backdrop-blur-sm flex items-center justify-center mx-auto mb-6">
            <GraduationCap className="w-10 h-10 text-primary-foreground" />
          </div>
          <h2 className="text-3xl font-heading font-bold text-primary-foreground mb-3">{t("auth.welcomeBack")}</h2>
          <p className="text-primary-foreground/70 max-w-sm mx-auto">{t("auth.welcomeTagline")}</p>
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <Link to="/" className="flex items-center gap-2 mb-6 lg:hidden">
            <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-heading font-bold">{t("brand.name")}</span>
          </Link>
          <div className="mb-8 flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-heading font-bold mb-2">{t("auth.loginTitle")}</h1>
              <p className="text-sm text-muted-foreground">{t("auth.loginSubtitle")}</p>
            </div>
            <AuthLangToggle />
          </div>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">{t("auth.email")}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputClass}
                autoComplete="email"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">{t("auth.password")}</label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`${inputClass} pr-11`}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label="toggle password"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="rounded border-border" /> {t("auth.rememberMe")}
              </label>
              <Link to="/forgot-password" className="text-sm text-primary hover:underline">
                {t("auth.forgotPassword")}
              </Link>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="block w-full text-center gradient-bg text-primary-foreground h-11 rounded-xl font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {loading ? t("auth.loggingIn") : t("auth.submitLogin")}
            </button>
            <p className="text-sm text-center text-muted-foreground">
              <Link to="/register" className="text-primary hover:underline">
                {t("auth.noAccount")}
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
