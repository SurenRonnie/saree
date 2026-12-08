import { Suspense } from "react";
import { Toaster } from "sonner";
import "@/components/admin/admin.css";

export const metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

function Booting() {
  return (
    <div className="adm grid place-items-center">
      <div className="flex items-center gap-3 text-[13px] text-mute">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-gold border-t-transparent" />
        Loading admin…
      </div>
    </div>
  );
}

/** Every admin screen reads the session cookie and live data, so it all renders at request time. */
export default function AdminRootLayout({ children }) {
  return (
    <>
      <Suspense fallback={<Booting />}>{children}</Suspense>
      <Toaster position="top-right" richColors closeButton toastOptions={{ style: { fontSize: 13 } }} />
    </>
  );
}
