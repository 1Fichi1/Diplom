import { DashboardLayout } from "@/components/DashboardLayout";
import { MessagesSquare } from "lucide-react";

export default function Discussions() {
  return (
    <DashboardLayout>
      <div className="space-y-4">
        <h1 className="text-2xl font-heading font-bold">Обсуждения</h1>
        <p className="text-muted-foreground text-sm max-w-xl">
          Форумы курсов и треды. Данные загружаются через API форумов и веток обсуждений.
        </p>
        <div className="glass card-elevated rounded-2xl p-12 flex flex-col items-center justify-center text-center text-muted-foreground">
          <MessagesSquare className="w-12 h-12 mb-4 text-primary/60" />
          <p className="text-sm">Выберите курс, чтобы открыть форум — интеграция со списком курсов на следующем шаге.</p>
        </div>
      </div>
    </DashboardLayout>
  );
}
