import { Link } from "react-router-dom";
import { GraduationCap, Mail, MapPin, Phone, Send } from "lucide-react";
import { useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { PublicAuthLinks } from "@/components/PublicAuthLinks";
import { postPublicJson } from "@/lib/authPublicApi";
import { cn } from "@/lib/utils";

export default function Contact() {
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { status, data } = await postPublicJson<{ success?: boolean; error?: string; message?: string }>(
        "/contact/",
        { name: name.trim(), email: email.trim(), subject: subject.trim(), message: message.trim() }
      );
      if (status !== 200) {
        const msg = typeof data === "object" && data && "error" in data ? String((data as { error?: string }).error) : "";
        throw new Error(msg || t("common.error"));
      }
      setSuccess(true);
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  }

  const contactCards = [
    {
      icon: Mail,
      label: t("pub.emailLabel"),
      node: (
        <a href="mailto:fichisun@gmail.com" className="text-sm text-primary hover:underline">
          fichisun@gmail.com
        </a>
      ),
    },
    {
      icon: Phone,
      label: t("pub.phoneLabel"),
      node: <p className="text-sm text-muted-foreground">+1 (555) 123-4567</p>,
    },
    {
      icon: MapPin,
      label: t("events.educationalInstitution"),
      node: (
        <div className="text-sm text-muted-foreground space-y-1">
          <p>{t("events.institutionName")}</p>
          <p>{t("events.institutionAddress")}</p>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 w-full z-50 glass-strong">
        <div className="container mx-auto flex items-center justify-between h-16 px-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-heading text-lg font-bold">Mentora</span>
          </Link>
          <PublicAuthLinks />
        </div>
      </nav>

      <section className="pt-32 pb-20">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h1 className="text-4xl font-heading font-bold mb-4">
              Свяжитесь <span className="gradient-text">с нами</span>
            </h1>
            <p className="text-muted-foreground">Мы ответим на ваши вопросы</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-12">
            {contactCards.map((c) => (
              <div key={c.label} className="glass card-elevated rounded-2xl p-6 text-center">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                  <c.icon className="w-5 h-5 text-primary" />
                </div>
                <p className="text-sm font-medium">{c.label}</p>
                <div className="mt-2">{c.node}</div>
              </div>
            ))}
          </div>

          <div className="max-w-xl mx-auto glass card-elevated rounded-2xl p-8">
            {success ? (
              <p className="text-center text-sm font-medium text-[hsl(var(--success))]">{t("pub.contactSuccess")}</p>
            ) : (
              <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
                {error ? <p className="text-sm text-destructive">{error}</p> : null}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Имя</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Иван Иванов"
                      className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Тема</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Чем можем помочь?"
                    className="w-full h-11 px-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Сообщение</label>
                  <textarea
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ваше сообщение…"
                    className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className={cn(
                    "w-full gradient-bg text-primary-foreground h-11 rounded-xl font-medium hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2",
                    loading && "opacity-60 pointer-events-none"
                  )}
                >
                  <Send className="w-4 h-4" /> Отправить
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <footer className="border-t border-border/50 py-8">
        <div className="container mx-auto px-6 text-center text-sm text-muted-foreground">
          © 2026 Mentora.{" "}
          <Link to="/" className="text-primary hover:underline ml-2">
            {t("common.home")}
          </Link>
        </div>
      </footer>
    </div>
  );
}
