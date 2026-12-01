import { forwardRef, InputHTMLAttributes, SelectHTMLAttributes, ButtonHTMLAttributes, ReactNode, HTMLAttributes, LabelHTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from "react"

type WithClassName<T> = T & { className?: string }

const cn = (...classes: Array<string | undefined | null | false>) => classes.filter(Boolean).join(" ")

// Layout primitives
export const Card = ({ className, ...props }: WithClassName<HTMLAttributes<HTMLDivElement>>) => (
  <div
    className={cn(
      "rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900",
      className
    )}
    {...props}
  />
)

export const CardHeader = ({ className, ...props }: WithClassName<HTMLAttributes<HTMLDivElement>>) => (
  <div className={cn("border-b border-slate-200 px-6 py-4 dark:border-slate-800", className)} {...props} />
)

export const CardContent = ({ className, ...props }: WithClassName<HTMLAttributes<HTMLDivElement>>) => (
  <div className={cn("px-6 py-5", className)} {...props} />
)

export const CardTitle = ({ className, ...props }: WithClassName<HTMLAttributes<HTMLHeadingElement>>) => (
  <h3 className={cn("text-lg font-semibold leading-tight", className)} {...props} />
)

export const CardDescription = ({ className, ...props }: WithClassName<HTMLAttributes<HTMLParagraphElement>>) => (
  <p className={cn("text-sm text-slate-500 dark:text-slate-300", className)} {...props} />
)

// Form primitives
export const Label = ({ className, ...props }: WithClassName<LabelHTMLAttributes<HTMLLabelElement>>) => (
  <label className={cn("text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300", className)} {...props} />
)

export const Input = forwardRef<HTMLInputElement, WithClassName<InputHTMLAttributes<HTMLInputElement>>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs transition focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white",
        className
      )}
      {...props}
    />
  )
)
Input.displayName = "Input"

export const Select = forwardRef<HTMLSelectElement, WithClassName<SelectHTMLAttributes<HTMLSelectElement>>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-xs transition focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white",
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
)
Select.displayName = "Select"

export const Button = ({ className, children, variant, size, ...props }: WithClassName<ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string; size?: string }>) => (
  <button
    className={cn(
      "inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-blue-500 dark:hover:bg-blue-600",
      variant === "outline" && "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800",
      variant === "ghost" && "bg-transparent text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800",
      variant === "destructive" && "bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600",
      size === "sm" && "px-3 py-1.5 text-xs",
      className
    )}
    {...props}
  >
    {children}
  </button>
)

export const Badge = ({ className, children, ...props }: { className?: string; children: ReactNode } & HTMLAttributes<HTMLSpanElement>) => (
  <span
    className={cn(
      "inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200",
      className
    )}
    {...props}
  >
    {children}
  </span>
)

// Table primitives
export const Table = ({ className, ...props }: WithClassName<HTMLAttributes<HTMLTableElement>>) => (
  <table className={cn("w-full border-collapse text-left text-sm", className)} {...props} />
)

export const TableHead = ({ className, ...props }: WithClassName<HTMLAttributes<HTMLTableSectionElement>>) => (
  <thead className={cn("bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-300", className)} {...props} />
)

export const TableRow = ({ className, ...props }: WithClassName<HTMLAttributes<HTMLTableRowElement>>) => (
  <tr className={cn("border-b border-slate-100 last:border-0 dark:border-slate-800", className)} {...props} />
)

export const TableHeader = ({ className, ...props }: WithClassName<HTMLAttributes<HTMLTableCellElement>>) => (
  <th className={cn("px-4 py-3 font-semibold", className)} {...props} />
)

export const TableBody = ({ className, ...props }: WithClassName<HTMLAttributes<HTMLTableSectionElement>>) => (
  <tbody className={cn("divide-y divide-slate-100 dark:divide-slate-800", className)} {...props} />
)

export const TableCell = ({ className, ...props }: WithClassName<HTMLAttributes<HTMLTableCellElement>>) => (
  <td className={cn("px-4 py-3 align-middle text-slate-700 dark:text-slate-200", className)} {...props} />
)

// Misc
export const Skeleton = ({ className, ...props }: WithClassName<HTMLAttributes<HTMLDivElement>>) => (
  <div className={cn("animate-pulse rounded-md bg-slate-200 dark:bg-slate-700", className)} {...props} />
)
