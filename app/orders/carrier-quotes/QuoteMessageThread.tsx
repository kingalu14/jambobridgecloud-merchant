"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiFetch } from "../../api/client";

type QuoteMessage = {
  id: string;
  senderRole: "SUPPLIER" | "CARRIER";
  body: string;
  createdAt: string;
  senderUser: { firstName: string; lastName: string };
};

type QuoteMessageThreadProps = {
  orderId: string;
  requestId: string;
  quoteId: string;
  carrierName: string;
  canSend: boolean;
  onRead: () => void;
};

function messageError(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: string | string[] } } }
    ).response;
    const message = response?.data?.message;
    if (message) return Array.isArray(message) ? message.join(", ") : message;
  }
  return error instanceof Error ? error.message : "Unable to load messages.";
}

function formatMessageDate(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function QuoteMessageThread({
  orderId,
  requestId,
  quoteId,
  carrierName,
  canSend,
  onRead,
}: QuoteMessageThreadProps) {
  const [messages, setMessages] = useState<QuoteMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const messagesPath = `/orders/${encodeURIComponent(orderId)}/shipment-request/${encodeURIComponent(requestId)}/quotes/${encodeURIComponent(quoteId)}/messages`;
  const loadMessages = useCallback(async () => {
    try {
      const response = await apiFetch.get<QuoteMessage[]>(messagesPath, {
        withCredentials: true,
      });
      setMessages(response.data);
      setError("");
      onRead();
      window.dispatchEvent(new Event("merchant-notifications-updated"));
    } catch (loadError) {
      setError(messageError(loadError));
    } finally {
      setLoading(false);
    }
  }, [messagesPath, onRead]);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void loadMessages(), 0);
    const interval = window.setInterval(() => {
      if (!document.hidden) void loadMessages();
    }, 20_000);
    window.addEventListener("focus", loadMessages);
    return () => {
      window.clearTimeout(initialLoad);
      window.clearInterval(interval);
      window.removeEventListener("focus", loadMessages);
    };
  }, [loadMessages]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !canSend) return;

    setSending(true);
    setError("");
    try {
      await apiFetch.post(messagesPath, { body }, { withCredentials: true });
      setDraft("");
      await loadMessages();
    } catch (sendError) {
      setError(messageError(sendError));
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <h4 className="font-semibold text-slate-800">
        Discussion with {carrierName}
      </h4>
      <p className="mt-1 text-xs text-slate-500">
        Chat messages do not change the offer or decide a pending price
        proposal. Use Accept revised price or Decline proposal in the proposal
        card above to record your decision.
      </p>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div
        aria-live="polite"
        className="mt-3 max-h-64 space-y-3 overflow-y-auto rounded-lg bg-white p-3"
      >
        {loading && messages.length === 0 ? (
          <p className="text-sm text-slate-500">Loading discussion…</p>
        ) : messages.length === 0 ? (
          <p className="text-sm text-slate-500">
            No messages yet. Start the discussion with {carrierName}.
          </p>
        ) : (
          messages.map((message) => {
            const senderName = [
              message.senderUser.firstName,
              message.senderUser.lastName,
            ]
              .filter(Boolean)
              .join(" ");
            const isSupplier = message.senderRole === "SUPPLIER";
            return (
              <article
                className={`max-w-[90%] rounded-lg p-3 ${
                  isSupplier ? "ml-auto bg-teal-50" : "mr-auto bg-slate-100"
                }`}
                key={message.id}
              >
                <div className="flex flex-wrap justify-between gap-2 text-xs font-semibold text-slate-700">
                  <span>
                    {isSupplier
                      ? "You"
                      : `Carrier${senderName ? ` · ${senderName}` : ""}`}
                  </span>
                  <time className="font-normal text-slate-500">
                    {formatMessageDate(message.createdAt)}
                  </time>
                </div>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">
                  {message.body}
                </p>
              </article>
            );
          })
        )}
      </div>

      {canSend ? (
        <form
          className="mt-3 space-y-2"
          onSubmit={(event) => void sendMessage(event)}
        >
          <label className="block text-sm font-medium text-slate-700">
            Message to {carrierName}
            <textarea
              className="mt-1 min-h-20 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
              maxLength={2000}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask a question or discuss the carrier’s offer."
              value={draft}
            />
          </label>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500">{draft.length}/2000</span>
            <button
              className="rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278d84] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={sending || !draft.trim()}
              type="submit"
            >
              {sending ? "Sending…" : "Send message"}
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-3 text-sm text-slate-500">
          This discussion is closed because the quote is no longer available.
        </p>
      )}
    </section>
  );
}
