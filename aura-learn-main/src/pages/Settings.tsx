import { DashboardLayout } from "@/components/DashboardLayout";
import { User, Shield, Eye, Palette, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/ThemeProvider";
import { useLanguage } from "@/components/LanguageProvider";
import { useAuth } from "@/components/AuthProvider";
import { useAuthStore, type ApiUser } from "@/stores/authStore";
import { toast } from "sonner";
import { api, clearTokens } from "@/lib/api";
import { isAxiosError } from "axios";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getInitials } from "@/lib/getInitials";

type StudentTeacherSection = "general" | "security";
type AdminSection = "general" | "security" | "privacy" | "appearance";

function isStudentTeacherTab(v: string | null): v is StudentTeacherSection {
  return v === "general" || v === "security";
}

function isAdminTab(v: string | null): v is AdminSection {
  return v === "general" || v === "security" || v === "privacy" || v === "appearance";
}

export default function Settings() {
  const { role, refreshMe } = useAuth();
  const navigate = useNavigate();
  const apiUser = useAuthStore((s) => s.user);
  const logoutStore = useAuthStore((s) => s.logout);
  const { language, setLanguage, t } = useLanguage();
  const { theme, setTheme } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();

  const [active, setActive] = useState<string>(() => {
    const tab = searchParams.get("tab");
    if (role === "admin") return isAdminTab(tab) ? tab : "general";
    return isStudentTeacherTab(tab) ? tab : "general";
  });

  const [localFirst, setLocalFirst] = useState("");
  const [localLast, setLocalLast] = useState("");
  const [localUser, setLocalUser] = useState("");
  const [profileLoading, setProfileLoading] = useState(true);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePw, setDeletePw] = useState("");

  const loadProfile = useCallback(async () => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      setProfileLoading(false);
      return;
    }
    setProfileLoading(true);
    try {
      const { data } = await api.get<ApiUser>("/api/users/me/");
      setLocalFirst(String(data.first_name ?? "").trim());
      setLocalLast(String(data.last_name ?? "").trim());
      setLocalUser(String(data.username ?? "").trim());
      if (data.language === "en" || data.language === "ru") setLanguage(data.language);
      useAuthStore.getState().setFromUser(data);
    } catch {
      toast.error(t("common.error"));
    } finally {
      setProfileLoading(false);
    }
    // `t` omitted from deps: it changes when UI language changes; including it re-ran this loader and reset language from the API.
  }, [setLanguage]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (role === "admin") {
      if (isAdminTab(tab)) setActive(tab);
    } else if (isStudentTeacherTab(tab)) setActive(tab);
  }, [searchParams, role]);

  function selectSection(id: string) {
    setActive(id);
    const next = new URLSearchParams(searchParams);
    next.set("tab", id);
    setSearchParams(next, { replace: true });
  }

  async function onSaveProfile() {
    try {
      await api.patch("/api/users/me/", {
        first_name: localFirst.trim(),
        last_name: localLast.trim(),
        username: localUser.trim(),
        language,
      });
      await refreshMe();
      toast.success(t("settings.saved"));
    } catch {
      toast.error(t("common.error"));
    }
  }

  function onSavePassword() {
    if (newPw !== confirmPw) {
      toast.error(t("settings.passwordMismatch"));
      return;
    }
    if (!currentPw.trim() || !newPw.trim()) return;
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    toast.success(t("settings.saved"));
  }

  async function onConfirmDeleteAccount() {
    if (!deletePw.trim()) return;
    try {
      await api.delete("/api/users/me/", { data: { password: deletePw } });
      clearTokens();
      logoutStore();
      setDeleteOpen(false);
      setDeletePw("");
      navigate("/login", { replace: true, state: { accountDeleted: true } });
    } catch (e) {
      if (isAxiosError(e) && e.response?.status === 401) {
        toast.error(t("settings.incorrectPassword"));
        return;
      }
      toast.error(t("common.error"));
    }
  }

  const studentTeacherNav: { id: StudentTeacherSection; labelKey: string; icon: typeof User }[] = [
    { id: "general", labelKey: "settings.general", icon: User },
    { id: "security", labelKey: "settings.security", icon: Shield },
  ];

  const adminNav: { id: AdminSection; labelKey: string; icon: typeof User }[] = [
    { id: "general", labelKey: "settings.general", icon: User },
    { id: "security", labelKey: "settings.security", icon: Shield },
    { id: "privacy", labelKey: "settings.privacy", icon: Eye },
    { id: "appearance", labelKey: "settings.appearance", icon: Palette },
  ];

  const nav = role === "admin" ? adminNav : studentTeacherNav;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-heading font-bold">{t("settings.title")}</h1>

        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex flex-row lg:flex-col gap-1 shrink-0 overflow-x-auto scrollbar-hide lg:overflow-visible lg:w-56 lg:space-y-1 pb-1 lg:pb-0">
            {nav.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => selectSection(s.id)}
                className={cn("settings-nav-btn shrink-0 lg:w-full", active === s.id && "settings-nav-btn-active")}
              >
                <s.icon className="w-4 h-4 shrink-0" /> {t(s.labelKey)}
              </button>
            ))}
          </div>

          <div className="flex-1 glass card-elevated rounded-2xl p-6 space-y-6 min-w-0 tab-content-animate">
            {active === "general" && (
              <>
                <h2 className="font-heading text-lg font-semibold">{t("settings.profileInfo")}</h2>
                <div className="flex flex-col gap-6 items-start">
                  <div
                    className="w-16 h-16 rounded-full border-2 border-border bg-primary/10 flex items-center justify-center text-lg font-bold text-primary shrink-0"
                    aria-hidden
                  >
                    {getInitials(localFirst, localLast, localUser || apiUser?.email || "?")}
                  </div>
                  <div className="flex-1 space-y-4 w-full">
                    {profileLoading ? (
                      <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
                    ) : (
                      <>
                        <div className="grid sm:grid-cols-2 gap-4">
                          <div>
                            <label className="text-sm font-medium mb-1.5 block">{t("settings.firstName")}</label>
                            <input
                              value={localFirst}
                              onChange={(e) => setLocalFirst(e.target.value)}
                              className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                            />
                          </div>
                          <div>
                            <label className="text-sm font-medium mb-1.5 block">{t("settings.lastName")}</label>
                            <input
                              value={localLast}
                              onChange={(e) => setLocalLast(e.target.value)}
                              className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1.5 block">{t("settings.username")}</label>
                          <input
                            value={localUser}
                            onChange={(e) => setLocalUser(e.target.value)}
                            className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1.5 block">{t("settings.email")}</label>
                          <input
                            readOnly
                            value={apiUser?.email ?? ""}
                            className="w-full h-11 px-4 rounded-xl bg-muted/40 border border-border text-sm text-muted-foreground"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1.5 block">{t("settings.language")}</label>
                          <select
                            value={language}
                            onChange={(e) => setLanguage(e.target.value as "ru" | "en")}
                            className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                          >
                            <option value="ru">Русский</option>
                            <option value="en">English</option>
                          </select>
                        </div>
                        {role === "student" && apiUser?.study_groups && apiUser.study_groups.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {apiUser.study_groups.map((g) => (
                              <span key={g.id} className="text-xs font-medium px-3 py-1.5 rounded-full badge-active border">
                                {t("dashboard.student.groups")} {g.name}
                              </span>
                            ))}
                          </div>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => void onSaveProfile()}
                          className="gradient-bg text-primary-foreground px-6 py-2.5 rounded-xl text-sm font-medium hover:opacity-90"
                        >
                          {t("settings.saveChanges")}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {(role === "student" || role === "teacher") && (
                  <div className="mt-8 pt-6 border-t border-destructive/30 space-y-3">
                    <h3 className="text-sm font-medium text-destructive">{t("settings.dangerZone")}</h3>
                    <p className="text-sm text-muted-foreground">{t("settings.deleteAccountDesc")}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setDeletePw("");
                        setDeleteOpen(true);
                      }}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-destructive/30 text-destructive text-sm hover:bg-destructive/10 transition-all"
                    >
                      <Trash2 className="w-4 h-4" /> {t("settings.deleteAccount")}
                    </button>
                  </div>
                )}
              </>
            )}

            {active === "security" && (
              <>
                <h2 className="font-heading text-lg font-semibold">{t("settings.securityTitle")}</h2>
                <div className="space-y-4 max-w-md">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">{t("settings.currentPassword")}</label>
                    <input
                      type="password"
                      value={currentPw}
                      onChange={(e) => setCurrentPw(e.target.value)}
                      className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">{t("settings.newPassword")}</label>
                    <input
                      type="password"
                      value={newPw}
                      onChange={(e) => setNewPw(e.target.value)}
                      className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">{t("settings.confirmPassword")}</label>
                    <input
                      type="password"
                      value={confirmPw}
                      onChange={(e) => setConfirmPw(e.target.value)}
                      className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={onSavePassword}
                    className="gradient-bg text-primary-foreground px-6 py-2.5 rounded-xl text-sm font-medium hover:opacity-90"
                  >
                    {t("settings.updatePassword")}
                  </button>
                </div>
              </>
            )}

            {role === "admin" && active === "appearance" && (
              <>
                <h2 className="font-heading text-lg font-semibold">{t("settings.themeTitle")}</h2>
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">{t("settings.themeHint")}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(["dark", "light", "system"] as const).map((themeKey) => (
                      <button
                        key={themeKey}
                        type="button"
                        onClick={() => setTheme(themeKey)}
                        className={cn(
                          "p-4 rounded-xl border text-sm font-medium capitalize transition-all",
                          theme === themeKey ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-secondary/50"
                        )}
                      >
                        {themeKey === "dark" ? "🌙" : themeKey === "light" ? "☀️" : "💻"}{" "}
                        {themeKey === "dark"
                          ? t("settings.theme.dark")
                          : themeKey === "light"
                            ? t("settings.theme.light")
                            : t("settings.theme.system")}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {role === "admin" && active === "privacy" && (
              <>
                <h2 className="font-heading text-lg font-semibold">{t("settings.privacyTitle")}</h2>
                <div className="border-t border-border/50 pt-6 mt-2">
                  <h3 className="text-sm font-medium text-destructive mb-2">{t("settings.dangerZone")}</h3>
                  <button
                    type="button"
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-destructive/30 text-destructive text-sm hover:bg-destructive/10 transition-all"
                  >
                    <Trash2 className="w-4 h-4" /> {t("settings.deleteAccount")}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive">{t("settings.deleteConfirmTitle")}</DialogTitle>
            <DialogDescription>{t("settings.deleteConfirmBody")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="del-pw">{t("settings.enterPasswordConfirm")}</Label>
            <Input
              id="del-pw"
              type="password"
              value={deletePw}
              onChange={(e) => setDeletePw(e.target.value)}
              className="rounded-xl"
              autoComplete="current-password"
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" className="rounded-xl" onClick={() => setDeleteOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="rounded-xl"
              onClick={() => void onConfirmDeleteAccount()}
            >
              {t("settings.deleteForever")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
