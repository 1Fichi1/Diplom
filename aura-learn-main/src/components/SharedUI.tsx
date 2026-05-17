import { useState } from "react";
import { cn } from "@/lib/utils";
import { LucideIcon, ArrowUpRight, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/components/LanguageProvider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface StatCardProps {
  label: string;
  value: string | number;
  change?: string;
  icon: LucideIcon;
  trend?: "up" | "down" | "neutral";
  /** If set, entire card is a link (admin dashboard navigation). */
  href?: string;
  className?: string;
  /** Opens a short info dialog when the card is clicked (ignored when `href` is set). */
  brief?: { title: string; body: string };
}

export function StatCard({
  label,
  value,
  change,
  icon: Icon,
  trend = "neutral",
  href,
  brief,
  className,
}: StatCardProps) {
  const [briefOpen, setBriefOpen] = useState(false);

  const inner = (
    <>
      {href ? (
        <span className="absolute right-3 top-3 text-muted-foreground group-hover:text-foreground transition-colors" aria-hidden>
          <ArrowUpRight className="w-4 h-4" />
        </span>
      ) : null}
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
          <Icon className="w-5 h-5 text-primary" />
        </div>
        {change && (
          <span className={cn(
            "text-xs font-medium px-2 py-1 rounded-full",
            trend === "up" && "badge-active",
            trend === "down" && "bg-destructive/15 text-destructive",
            trend === "neutral" && "badge-draft"
          )}>
            {change}
          </span>
        )}
      </div>
      <p className="text-2xl font-bold font-heading">{value}</p>
      <p className="text-sm text-muted-foreground mt-1">{label}</p>
    </>
  );

  const cardClass = cn(
    "stat-card group relative",
    !href && brief && "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    className
  );

  if (href) {
    return (
      <Link
        to={href}
        className={cn(
          cardClass,
          "block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        )}
      >
        {inner}
      </Link>
    );
  }

  if (brief) {
    return (
      <>
        <button type="button" className={cn(cardClass, "w-full text-left")} onClick={() => setBriefOpen(true)}>
          {inner}
        </button>
        <Dialog open={briefOpen} onOpenChange={setBriefOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{brief.title}</DialogTitle>
              <DialogDescription className="text-left text-foreground/90 whitespace-pre-wrap">{brief.body}</DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return <div className={cardClass}>{inner}</div>;
}

interface StatusBadgeProps {
  status: "active" | "pending" | "completed" | "draft";
  children: React.ReactNode;
}

export function StatusBadge({ status, children }: StatusBadgeProps) {
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full",
      status === "active" && "badge-active",
      status === "pending" && "badge-pending",
      status === "completed" && "badge-completed",
      status === "draft" && "badge-draft"
    )}>
      <span className={cn(
        "w-1.5 h-1.5 rounded-full",
        status === "active" && "bg-success",
        status === "pending" && "bg-warning",
        status === "completed" && "bg-primary",
        status === "draft" && "bg-muted-foreground"
      )} />
      {children}
    </span>
  );
}

interface CourseCardProps {
  title: string;
  instructor: string;
  progress: number;
  image?: string;
  /** @deprecated use studentCount */
  students?: number;
  studentCount?: number;
  category?: string;
  /** Course status from API, e.g. PUBLISHED */
  courseStatus?: string;
  /** When false, progress bar is hidden (e.g. teacher view). */
  showProgress?: boolean;
}

function courseStatusBadgeClass(s: string) {
  if (s === "PUBLISHED") return "badge-active";
  if (s === "DRAFT") return "badge-draft";
  return "bg-destructive/15 text-destructive border border-destructive/20";
}

export function CourseCard({
  title,
  instructor,
  progress,
  students,
  studentCount,
  category,
  courseStatus,
  showProgress = true,
}: CourseCardProps) {
  const { t } = useLanguage();
  const count = studentCount ?? students;
  const status = courseStatus?.toUpperCase() ?? "";
  const statusLabel =
    status === "PUBLISHED"
      ? t("courses.status.active")
      : status === "DRAFT"
        ? t("courses.status.draft")
        : status
          ? t("courses.status.archived")
          : null;

  return (
    <div className="glass card-elevated rounded-2xl overflow-hidden group transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
      <div className="h-28 gradient-bg opacity-80 group-hover:opacity-100 transition-opacity relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-card/80 to-transparent" />
        <div className="absolute top-3 left-3 right-3 flex flex-wrap items-start justify-between gap-2">
          {category ? (
            <span className="text-xs font-medium bg-card/30 backdrop-blur-sm text-primary-foreground px-2.5 py-1 rounded-full max-w-[70%] truncate">
              {category}
            </span>
          ) : (
            <span />
          )}
          {statusLabel ? (
            <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full shrink-0", courseStatusBadgeClass(status))}>
              {statusLabel}
            </span>
          ) : null}
        </div>
      </div>
      <div className="p-4 space-y-3">
        <div>
          <h3 className="font-heading font-semibold text-base text-foreground mb-1 line-clamp-2">{title}</h3>
          <p className="text-sm text-muted-foreground line-clamp-1">{instructor}</p>
        </div>
        {count != null && count > 0 ? (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Users className="w-3.5 h-3.5 shrink-0 text-primary/80" aria-hidden />
            {t("courses.cardStudents", { count: String(count) })}
          </p>
        ) : null}
        {showProgress ? (
          <>
            <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
              <div className="h-full gradient-bg rounded-full transition-all duration-500" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {t("courses.progressLabel")} {Math.round(progress)}%
              </span>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

export function EmptyState({ title, description, icon: Icon }: { title: string; description: string; icon: LucideIcon }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-primary" />
      </div>
      <h3 className="font-heading text-lg font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-sm">{description}</p>
    </div>
  );
}
