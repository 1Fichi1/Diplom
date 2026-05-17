import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { SearchInputField } from "@/components/SearchInputField";
import { useLanguage } from "@/components/LanguageProvider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import type { SupportTicket, SupportTicketStatus } from "@/stores/adminMockStore";
import { useAdminMockStore } from "@/stores/adminMockStore";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function ticketStatusBadge(status: SupportTicketStatus) {
  if (status === "unread") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full badge-pending">
        <span className="w-1.5 h-1.5 rounded-full bg-[hsl(var(--warning))]" />
        Не прочитано
      </span>
    );
  }
  if (status === "read") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full badge-draft">
        <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
        Прочитано
      </span>
    );
  }
  if (status === "completed") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full badge-active">
        <span className="w-1.5 h-1.5 rounded-full bg-[hsl(var(--success))]" />
        Выполнено
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full badge-draft">
      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/70" />
      Закрыто
    </span>
  );
}

function formatSubmitted(iso: string) {
  try {
    return format(new Date(iso), "d MMM yyyy, HH:mm", { locale: ru });
  } catch {
    return iso;
  }
}

type SortOrder = "desc" | "asc";

export default function AdminSupport() {
  const { t } = useLanguage();
  const tickets = useAdminMockStore((s) => s.tickets);
  const loadAll = useAdminMockStore((s) => s.loadAll);
  const setTicketStatus = useAdminMockStore((s) => s.setTicketStatus);
  const deleteTicket = useAdminMockStore((s) => s.deleteTicket);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [openId, setOpenId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const filteredSorted = useMemo(() => {
    let list = [...tickets];
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (tk) =>
          tk.subject.toLowerCase().includes(q) ||
          tk.senderName.toLowerCase().includes(q) ||
          tk.senderEmail.toLowerCase().includes(q)
      );
    }
    list.sort((a, b) =>
      sortOrder === "desc" ? b.dateSubmitted.localeCompare(a.dateSubmitted) : a.dateSubmitted.localeCompare(b.dateSubmitted)
    );
    return list;
  }, [tickets, search, sortOrder]);

  const active: SupportTicket | undefined = openId ? tickets.find((t) => t.id === openId) : undefined;

  function onConfirmDelete() {
    if (!deleteId) return;
    deleteTicket(deleteId);
    if (openId === deleteId) setOpenId(null);
    setDeleteId(null);
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-heading font-bold">Обращения в поддержку</h1>

        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-xs min-w-0">
            <SearchInputField value={search} onChange={setSearch} placeholder={t("search.support")} aria-label={t("search.support")} />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="support-sort" className="text-sm text-muted-foreground whitespace-nowrap">
              Сортировка
            </label>
            <select
              id="support-sort"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              className="h-10 px-3 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="desc">Сначала новые</option>
              <option value="asc">Сначала старые</option>
            </select>
          </div>
        </div>

        <div className="glass card-elevated rounded-2xl overflow-x-auto">
          <table className="w-full text-sm min-w-[900px]">
            <thead>
              <tr className="border-b border-border/50 text-xs text-muted-foreground uppercase tracking-wider">
                <th className="p-4 text-left font-medium">Тема</th>
                <th className="p-4 text-left font-medium">Отправитель</th>
                <th className="p-4 text-left font-medium">Дата</th>
                <th className="p-4 text-left font-medium">Статус</th>
                <th className="p-4 text-right font-medium">Действия</th>
              </tr>
            </thead>
            <tbody>
              {filteredSorted.map((t) => (
                <tr
                  key={t.id}
                  className={cn("border-b border-border/30 hover:bg-secondary/30 transition-colors cursor-pointer")}
                  onClick={() => setOpenId(t.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setOpenId(t.id);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                >
                  <td className="p-4 font-medium">{t.subject}</td>
                  <td className="p-4 text-muted-foreground">{t.senderName}</td>
                  <td className="p-4 text-muted-foreground whitespace-nowrap">{formatSubmitted(t.dateSubmitted)}</td>
                  <td className="p-4">{ticketStatusBadge(t.status)}</td>
                  <td className="p-4 text-right">
                    <div className="flex flex-wrap justify-end gap-2">
                      {t.status === "unread" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="rounded-xl"
                          onClick={(e) => {
                            e.stopPropagation();
                            setTicketStatus(t.id, "read");
                          }}
                        >
                          Пометить прочитанным
                        </Button>
                      ) : null}
                      {t.status === "read" ? (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="rounded-xl"
                            onClick={(e) => {
                              e.stopPropagation();
                              setTicketStatus(t.id, "unread");
                            }}
                          >
                            Пометить не прочитанным
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            className="rounded-xl"
                            onClick={(e) => {
                              e.stopPropagation();
                              setTicketStatus(t.id, "completed");
                            }}
                          >
                            Отметить выполненным
                          </Button>
                        </>
                      ) : null}
                      {t.status === "completed" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          className="rounded-xl"
                          onClick={(e) => {
                            e.stopPropagation();
                            setTicketStatus(t.id, "closed");
                          }}
                        >
                          Закрыть
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={!!openId && !!active} onOpenChange={(o) => !o && setOpenId(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto sm:max-w-lg">
          {active ? (
            <>
              <DialogHeader>
                <DialogTitle>{active.subject}</DialogTitle>
                <DialogDescription className="sr-only">Детали обращения в поддержку</DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm text-muted-foreground">
                <p>
                  <span className="font-medium text-foreground">От:</span> {active.senderName} ({active.senderEmail})
                </p>
                <p>
                  <span className="font-medium text-foreground">Дата:</span> {formatSubmitted(active.dateSubmitted)}
                </p>
                <div className="flex flex-col gap-2">
                  <span className="font-medium text-foreground text-sm">Статус</span>
                  <Select value={active.status} onValueChange={(v) => setTicketStatus(active.id, v as SupportTicketStatus)}>
                    <SelectTrigger className="rounded-xl w-full sm:w-72" aria-label="Статус обращения">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unread">Не прочитано</SelectItem>
                      <SelectItem value="read">Прочитано</SelectItem>
                      <SelectItem value="completed">Выполнено</SelectItem>
                      <SelectItem value="closed">Закрыто</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="rounded-xl border border-border bg-secondary/30 p-4 text-sm whitespace-pre-wrap text-foreground">{active.message}</div>
              <DialogFooter className="flex-col sm:flex-row gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteId(active.id);
                  }}
                >
                  Удалить
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить обращение?</AlertDialogTitle>
            <AlertDialogDescription>Вы уверены?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={onConfirmDelete}>
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
