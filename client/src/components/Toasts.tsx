import { useEffect, useState } from "react";
import { X } from "lucide-react";
type Notice = { id: number; title: string; message: string };
let sequence = 0;
export function notify(title: string, message: string) {
  window.dispatchEvent(new CustomEvent("calibrate-toast", { detail: { id: ++sequence, title, message } }));
}
export function Toasts() {
  const [items, setItems] = useState<Notice[]>([]);
  useEffect(() => {
    const timers = new Set<number>();
    const listener = (event: Event) => {
      const item = (event as CustomEvent<Notice>).detail;
      setItems(old => [...old.slice(-2), item]);
      const timer = window.setTimeout(() => { setItems(old => old.filter(n => n.id !== item.id)); timers.delete(timer); }, 9000);
      timers.add(timer);
    };
    window.addEventListener("calibrate-toast", listener);
    return () => { window.removeEventListener("calibrate-toast", listener); timers.forEach(t => window.clearTimeout(t)); };
  }, []);
  return <div className="fixed bottom-4 right-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3" aria-live="polite">
    {items.map(item => <div key={item.id} className="rounded-2xl border border-[#dce0d6] border-l-4 border-l-[#ff3c64] bg-[#fafaf2] p-4 text-[#103b46] shadow-lg">
      <div className="flex items-start justify-between gap-3"><strong>{item.title}</strong><button type="button" aria-label="Dismiss notification" onClick={() => setItems(old => old.filter(n => n.id !== item.id))}><X className="h-5 w-5" /></button></div>
      <p className="mt-1 text-sm leading-relaxed">{item.message}</p>
    </div>)}
  </div>;
}
