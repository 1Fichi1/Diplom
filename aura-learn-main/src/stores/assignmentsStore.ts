import { create } from "zustand";
import { ASSIGNMENTS_SEED, type DeskAssignment } from "@/data/assignmentsSeed";

type AssignmentsState = {
  list: DeskAssignment[];
  addAssignment: (row: Omit<DeskAssignment, "id"> & { id?: string }) => void;
};

function nextId(list: DeskAssignment[]): string {
  const numeric = list.map((x) => parseInt(x.id, 10)).filter((n) => !Number.isNaN(n));
  const n = numeric.length ? Math.max(...numeric) : 0;
  return String(n + 1);
}

export const useAssignmentsStore = create<AssignmentsState>((set) => ({
  list: [...ASSIGNMENTS_SEED],
  addAssignment: (row) =>
    set((s) => {
      const id = row.id ?? nextId(s.list);
      return { list: [...s.list, { ...row, id }] };
    }),
}));
