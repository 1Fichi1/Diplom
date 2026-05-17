import { Link, useNavigate } from "react-router-dom";
import { GraduationCap, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/components/LanguageProvider";
import { AuthLangToggle } from "@/components/auth/AuthLangToggle";
import { PasswordStrengthBlock } from "@/components/auth/PasswordStrengthBlock";
import { postAuthJson } from "@/lib/authPublicApi";
import { api, setTokens } from "@/lib/api";
import { isPasswordStrongEnough, isValidUsername } from "@/lib/passwordStrength";
import { cn } from "@/lib/utils";
import { useAuthStore, type ApiUser } from "@/stores/authStore";
import { useAdminMockStore } from "@/stores/adminMockStore";

type RegisterErr = Record<string, string>;

function parseRegisterErrors(data: unknown): RegisterErr {
  const out: RegisterErr = {};
  if (!data || typeof data !== "object") return out;
  const d = data as Record<string, unknown>;
  for (const [k, v] of Object.entries(d)) {
    if (k === "detail" && typeof v === "string") out._detail = v;
    if (Array.isArray(v) && v[0] && typeof v[0] === "string") {
      out[k] = v[0];
    } else if (typeof v === "object" && v && !Array.isArray(v)) {
      const nested = parseRegisterErrors(v);
      Object.assign(out, nested);
    }
  }
  return out;
}

export default function Register() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErr, setFieldErr] = useState<RegisterErr>({});

  function validate(): RegisterErr {
    const e: RegisterErr = {};
    if (!firstName.trim()) e.first_name = t("auth.required");
    if (!lastName.trim()) e.last_name = t("auth.required");
    if (!email.trim()) e.email = t("auth.required");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = t("auth.emailInvalid");
    if (!username.trim()) e.username = t("auth.required");
    else if (!isValidUsername(username.trim())) e.username = t("auth.usernameInvalid");
    if (!password) e.password = t("auth.required");
    else if (!isPasswordStrongEnough(password)) e.password = t("auth.passwordWeak");
    if (password !== confirm) e.confirm = t("auth.passwordMismatch");
    return e;
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    const v = validate();
    setFieldErr(v);
    if (Object.keys(v).length) return;
    setLoading(true);
    try {
      const { status, data } = await postAuthJson<Record<string, unknown>>("/auth/register/", {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim().toLowerCase(),
        username: username.trim(),
        password,
      });
      if (status === 201) {
        const tok = data as { access?: string; refresh?: string };
        if (tok.access && tok.refresh) {
          setTokens(tok.access, tok.refresh);
          try {
            const { data: me } = await api.get<ApiUser>("/api/users/me/");
            useAuthStore.getState().setFromUser(me);
            if (String(me.role).toUpperCase() === "ADMIN") {
              void useAdminMockStore.getState().loadAll();
            }
          } catch {
            /* AuthProvider will reconcile on next navigation */
          }
          navigate("/dashboard", { replace: true });
          return;
        }
        navigate("/login", { state: { registered: true } });
        return;
      }
      if (status === 400) {
        const pe = parseRegisterErrors(data);
        const next: RegisterErr = {};
        if (pe.email) next.email = String(pe.email).includes("exists") ? t("auth.emailTaken") : String(pe.email);
        if (pe.username) next.username = String(pe.username).includes("taken") ? t("auth.usernameTaken") : String(pe.username);
        if (pe.password) next.password = String(pe.password);
        setFieldErr(next);
        if (pe._detail && !next.email && !next.username) toast.error(pe._detail);
        return;
      }
      toast.error(t("auth.serverError"));
    } catch {
      toast.error(t("auth.serverError"));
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
          <h2 className="text-3xl font-heading font-bold text-primary-foreground mb-3">{t("auth.registerTitle")}</h2>
          <p className="text-primary-foreground/70 max-w-sm mx-auto">{t("auth.registerSubtitle")}</p>
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-heading font-bold">{t("brand.name")}</span>
            </Link>
            <AuthLangToggle />
          </div>
          <div>
            <h1 className="text-2xl font-heading font-bold mb-1">{t("auth.registerTitle")}</h1>
            <p className="text-sm text-muted-foreground">{t("auth.registerSubtitle")}</p>
          </div>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium mb-1.5 block">{t("auth.firstName")}</label>
                <input className={inputClass} value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" />
                {fieldErr.first_name ? <p className="text-xs text-destructive mt-1">{fieldErr.first_name}</p> : null}
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">{t("auth.lastName")}</label>
                <input className={inputClass} value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" />
                {fieldErr.last_name ? <p className="text-xs text-destructive mt-1">{fieldErr.last_name}</p> : null}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">{t("auth.email")}</label>
              <input type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              {fieldErr.email ? <p className="text-xs text-destructive mt-1">{fieldErr.email}</p> : null}
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">{t("auth.username")}</label>
              <input className={inputClass} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
              {fieldErr.username ? <p className="text-xs text-destructive mt-1">{fieldErr.username}</p> : null}
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed border border-border/60 rounded-xl px-3 py-2 bg-secondary/30">
              {t("auth.studentOnlyRegistration")}
            </p>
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
                  aria-label="toggle"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="mt-2">
                <PasswordStrengthBlock password={password} />
              </div>
              {fieldErr.password ? <p className="text-xs text-destructive mt-1">{fieldErr.password}</p> : null}
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">{t("auth.confirmPassword")}</label>
              <input type="password" className={inputClass} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
              {fieldErr.confirm ? <p className="text-xs text-destructive mt-1">{fieldErr.confirm}</p> : null}
            </div>
            <button
              type="submit"
              disabled={loading}
              className="block w-full text-center gradient-bg text-primary-foreground h-11 rounded-xl font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {loading ? t("common.loading") : t("auth.submitRegister")}
            </button>
            <p className="text-sm text-center text-muted-foreground">
              <Link to="/login" className="text-primary hover:underline">
                {t("auth.haveAccount")}
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
