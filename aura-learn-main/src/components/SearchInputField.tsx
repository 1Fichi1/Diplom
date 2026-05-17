import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

const defaultClass =
  "w-full h-10 pl-10 pr-10 rounded-xl bg-secondary/50 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all";

type Props = {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  className?: string;
  inputClassName?: string;
  "aria-label"?: string;
};

export function SearchInputField({ value, onChange, placeholder, className, inputClassName, "aria-label": ariaLabel }: Props) {
  return (
    <div className={cn("relative w-full min-w-0", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 z-[1] h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className={cn(defaultClass, inputClassName)}
      />
      {value ? (
        <button
          type="button"
          className="absolute right-2 top-1/2 z-[1] -translate-y-1/2 rounded-md px-1.5 py-0.5 text-sm text-muted-foreground hover:bg-secondary/80 hover:text-foreground"
          onClick={() => onChange("")}
          aria-label="Clear"
        >
          ✕
        </button>
      ) : null}
    </div>
  );
}
