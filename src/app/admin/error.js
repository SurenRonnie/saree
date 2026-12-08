"use client";

/** Admin error boundary. */
export default function AdminError({ error, reset }) {
  return (
    <div className="adm grid place-items-center p-6">
      <div className="a-card max-w-md p-6 text-center">
        <p className="eyebrow">Something went wrong</p>
        <h1 className="mt-2 text-xl font-bold text-bone">This screen could not load</h1>
        <p className="mt-2 text-[13px] text-mute">{error?.digest ? `Reference: ${error.digest}` : error?.message || "Please try again."}</p>
        <div className="mt-5 flex justify-center gap-2">
          <button className="a-btn a-btn-gold" onClick={() => reset()}>Try again</button>
          <a className="a-btn a-btn-ghost" href="/admin">Dashboard</a>
        </div>
      </div>
    </div>
  );
}
