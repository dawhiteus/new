"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { XIcon } from "lucide-react";

import { cn } from "./utils";

const Dialog = DialogPrimitive.Root;

const DialogTrigger = DialogPrimitive.Trigger;

const DialogPortal = DialogPrimitive.Portal;

const DialogClose = DialogPrimitive.Close;

// v5.2 modal shell: Deep Sea scrim at 55%, radius 16, one 32px ghost close with a 20px icon,
// title 18/600 (20/600 for large and record modals), footer right-aligned with Cancel before the primary.
// Styles live in styles/app-v5.css (.ls-dlg*). Radix supplies focus trapping, Escape and focus return.

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay ref={ref} className={cn("ls-dlg-scrim", className)} {...props} />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

/** Tailwind max-width sizes, so a modal's own max-w-* sets its width (the old sm:max-w-lg default no longer wins). */
const TW_MAX: Record<string, string> = {
  xs: "320px", sm: "384px", md: "448px", lg: "512px", xl: "576px", "2xl": "672px", "3xl": "768px",
  "4xl": "896px", "5xl": "1024px", "6xl": "1152px", "7xl": "1280px", full: "100vw", screen: "100vw",
};
function widthFrom(className?: string): string | undefined {
  if (!className) return undefined;
  let w: string | undefined;
  // The last max-w-* wins, as it would in CSS; responsive prefixes (sm:, md:) count too.
  for (const m of className.matchAll(/(?:^|\s)(?:[a-z0-9]+:)*max-w-(\[[^\]]+\]|[a-z0-9]+)/g)) {
    const v = m[1];
    w = v.startsWith("[") ? v.slice(1, -1).replace(/_/g, " ") : TW_MAX[v] ?? w;
  }
  return w;
}
const SIZE: Record<string, string> = { sm: "480px", md: "640px", lg: "960px", xl: "1200px" };

type ContentProps = React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
  /** sm 480, md 640 (default), lg 960, xl 1200. A max-w-* class in className overrides it. */
  size?: "sm" | "md" | "lg" | "xl";
};

const DialogContent = React.forwardRef<React.ElementRef<typeof DialogPrimitive.Content>, ContentProps>(
  ({ className, children, size = "md", style, ...props }, ref) => {
  // Many modals draw their own close button in their header. When one does, the built-in X is left off,
  // so a modal never shows two. Checked again as the content changes (tabs, steps).
  const [node, setNode] = React.useState<HTMLDivElement | null>(null);
  const [ownClose, setOwnClose] = React.useState(false);
  const setRefs = React.useCallback((el: HTMLDivElement | null) => {
    setNode(el);
    if (typeof ref === "function") ref(el);
    else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = el;
  }, [ref]);
  React.useLayoutEffect(() => {
    if (!node) return;
    const check = () => setOwnClose(hasOwnClose(node));
    check();
    const mo = new MutationObserver(check);
    mo.observe(node, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [node]);
  const w = widthFrom(className) ?? SIZE[size];
  // Modals laid out with their own header, body and footer pass p-0; the rest get the standard padding.
  const plain = !/(^|\s)p-0(\s|$)/.test(className ?? "");
  const big = parseInt(w, 10) >= 900 || /vw/.test(w);
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={setRefs}
        className={cn("ls-dlg", plain && "is-plain", big && "ls-dlg--lg", className)}
        style={{ width: `min(calc(100vw - 32px), ${w})`, maxWidth: "calc(100vw - 32px)", ...style }}
        {...props}
      >
        {children}
        {!ownClose && (
          <DialogPrimitive.Close data-dialog-close="" className="ls-dlg__x" aria-label="Close">
            <XIcon aria-hidden="true" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});

/** Does the modal have its own close control: an X button (or one labelled Close) in its top-right corner? */
function hasOwnClose(root: HTMLElement) {
  const box = root.getBoundingClientRect();
  return Array.from(root.querySelectorAll<HTMLElement>('button, [role="button"]')).some((b) => {
    if (b.hasAttribute("data-dialog-close")) return false;
    const label = (b.getAttribute("aria-label") || b.getAttribute("title") || b.textContent || "").trim().toLowerCase();
    if (!b.querySelector("svg.lucide-x") && label !== "close" && label !== "\u00d7") return false;
    const r = b.getBoundingClientRect();
    return r.width > 0 && r.top - box.top < 110 && box.right - r.right < 140;
  });
}
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("ls-dlg__head", className)} {...props} />
);
DialogHeader.displayName = "DialogHeader";

/** Scrolling middle of a modal laid out with p-0. */
const DialogBody = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("ls-dlg__body", className)} {...props} />
);
DialogBody.displayName = "DialogBody";

/** Right-aligned actions: Cancel (secondary) first, then the primary. Put anything else in .ls-dlg__aside. */
const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("ls-dlg__foot", className)} {...props} />
);
DialogFooter.displayName = "DialogFooter";

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title ref={ref} className={cn("ls-dlg__title", className)} {...props} />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description ref={ref} className={cn("ls-dlg__sub", className)} {...props} />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogBody,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};