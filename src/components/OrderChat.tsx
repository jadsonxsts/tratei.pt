"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Lock,
  PackageCheck,
  Paperclip,
  Send,
  Upload,
  X,
} from "lucide-react";
import { formatDateTimePT } from "@/lib/format";

type Role = "CLIENT" | "PROFESSIONAL" | "ADMIN";

interface Attachment {
  id: string;
  originalFileName: string;
  sizeBytes: number;
  mimeType: string;
  kind: string;
}

interface ChatMessage {
  id: string;
  body: string;
  kind: "TEXT" | "DELIVERY" | "SYSTEM";
  createdAt: string;
  senderUserId: string;
  senderUser: { fullName: string };
  attachments: Attachment[];
}

interface ChatData {
  viewer: { role: Role; userId: string };
  order: {
    id: string;
    status: string;
    title: string;
    paymentStatus: string;
    deliveredAt: string | null;
    payoutDueAt: string | null;
    deliveryNote: string | null;
    confirmedAt: string | null;
    clientName: string;
    professionalName: string;
  };
  messages: ChatMessage[];
}

const ACCEPT =
  ".pdf,.jpg,.jpeg,.png,.webp,.txt,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip";

const MAX_TOTAL_BYTES = 4 * 1024 * 1024;
const TOO_BIG = "Os ficheiros excedem 4 MB no total. Comprima-os (ZIP) ou envie-os em partes.";

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * Chat do pedido contratado, com anexos cifrados e entrega final.
 * `token` é o token do link de acompanhamento (clientes sem sessão).
 */
export function OrderChat({
  orderId,
  token,
  readOnly = false,
}: {
  orderId: string;
  token?: string | null;
  readOnly?: boolean;
}) {
  const [data, setData] = useState<ChatData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [showDelivery, setShowDelivery] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const lastCount = useRef(0);

  const qs = token ? `?token=${encodeURIComponent(token)}` : "";

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/${orderId}/messages${qs}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erro ao carregar a conversa.");
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao carregar a conversa.");
    }
  }, [orderId, qs]);

  useEffect(() => {
    load();
    const iv = setInterval(load, 6000);
    return () => clearInterval(iv);
  }, [load]);

  // Desce para a última mensagem quando chegam mensagens novas
  useEffect(() => {
    const count = data?.messages.length ?? 0;
    if (count !== lastCount.current && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
    lastCount.current = count;
  }, [data?.messages.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() && files.length === 0) return;
    if (files.reduce((t, f) => t + f.size, 0) > MAX_TOTAL_BYTES) {
      setError(TOO_BIG);
      return;
    }
    setSending(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set("body", body);
      files.forEach((f) => fd.append("files", f));
      const res = await fetch(`/api/orders/${orderId}/messages${qs}`, { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Não foi possível enviar.");
      setBody("");
      setFiles([]);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível enviar.");
    } finally {
      setSending(false);
    }
  }

  async function confirmDelivery() {
    setConfirming(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/confirm${qs}`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Não foi possível confirmar.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível confirmar.");
    } finally {
      setConfirming(false);
    }
  }

  if (!data) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        {error ?? "A carregar a conversa..."}
      </div>
    );
  }

  const { viewer, order, messages } = data;
  const isAdmin = viewer.role === "ADMIN" || readOnly;
  const closed = order.status === "COMPLETED" || order.status === "CANCELLED";
  const otherName = viewer.role === "PROFESSIONAL" ? order.clientName : order.professionalName;
  const deliveries = messages.filter((m) => m.kind === "DELIVERY");
  const latestDelivery = deliveries[deliveries.length - 1];

  const fileHref = (docId: string) => `/api/orders/${orderId}/files/${docId}${qs}`;

  return (
    <div className="space-y-4">
      {/* Cartão de estado da entrega */}
      <DeliveryStatus
        role={viewer.role}
        readOnly={isAdmin}
        order={order}
        latestDelivery={latestDelivery}
        fileHref={fileHref}
        confirming={confirming}
        onConfirm={confirmDelivery}
        onOpenDelivery={() => setShowDelivery(true)}
      />

      {showDelivery && viewer.role === "PROFESSIONAL" && !isAdmin && (
        <DeliveryForm
          orderId={orderId}
          resend={Boolean(order.deliveredAt)}
          onClose={() => setShowDelivery(false)}
          onDone={async () => {
            setShowDelivery(false);
            await load();
          }}
        />
      )}

      <div className="rounded-2xl border border-[#E6E4DD] bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-slate-900">Conversa com {otherName}</p>
            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              <Lock className="w-3 h-3" /> Ficheiros cifrados (AES-256) · Contactos externos bloqueados até ao pagamento
            </p>
          </div>
          {isAdmin && (
            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[11px] font-bold">
              Só leitura
            </span>
          )}
        </div>

        <div ref={listRef} className="h-[380px] overflow-y-auto p-4 space-y-3 bg-[#F8F7F4]">
          {messages.map((m) => {
            if (m.kind === "SYSTEM") {
              return (
                <p key={m.id} className="text-center text-[11px] text-slate-500 py-1">
                  {m.body} · {formatDateTimePT(m.createdAt)}
                </p>
              );
            }
            const mine = !isAdmin && m.senderUserId === viewer.userId;
            const isDelivery = m.kind === "DELIVERY";
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm shadow-xs ${
                    isDelivery
                      ? "bg-emerald-50 border border-emerald-300 text-slate-900"
                      : mine
                        ? "bg-[#0F4C5C] text-white"
                        : "bg-white border border-[#E6E4DD] text-slate-900"
                  }`}
                >
                  {isDelivery && (
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#0E7C66] flex items-center gap-1 mb-1">
                      <PackageCheck className="w-3.5 h-3.5" /> Entrega do serviço
                    </p>
                  )}
                  {!mine && !isDelivery && (
                    <p className="text-[11px] font-bold text-[#0F4C5C] mb-0.5">{m.senderUser.fullName}</p>
                  )}
                  {m.body && <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>}
                  {m.attachments.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {m.attachments.map((a) => (
                        <a
                          key={a.id}
                          href={fileHref(a.id)}
                          className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                            mine && !isDelivery
                              ? "bg-white/15 hover:bg-white/25 text-white"
                              : "bg-white border border-slate-200 hover:border-[#0F4C5C]/40 text-slate-800"
                          }`}
                        >
                          <FileText className="w-4 h-4 shrink-0" />
                          <span className="truncate flex-1">{a.originalFileName}</span>
                          <span className="opacity-70 shrink-0">{formatSize(a.sizeBytes)}</span>
                          <Download className="w-3.5 h-3.5 shrink-0" />
                        </a>
                      ))}
                    </div>
                  )}
                  <p className={`text-[10px] mt-1 ${mine && !isDelivery ? "text-white/70" : "text-slate-400"}`}>
                    {formatDateTimePT(m.createdAt)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {error && (
          <div className="px-4 py-2.5 bg-rose-50 border-t border-rose-200 text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        {!isAdmin && !closed && (
          <form onSubmit={send} className="border-t border-slate-100 p-3 space-y-2">
            {files.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {files.map((f, i) => (
                  <span
                    key={`${f.name}-${i}`}
                    className="inline-flex items-center gap-1 pl-2 pr-1 py-1 rounded-lg bg-[#F8F7F4] border border-[#E6E4DD] text-[11px] font-semibold text-slate-700"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span className="max-w-[160px] truncate">{f.name}</span>
                    <button
                      type="button"
                      onClick={() => setFiles((fs) => fs.filter((_, j) => j !== i))}
                      className="p-0.5 rounded hover:bg-slate-200 cursor-pointer"
                      aria-label={`Remover ${f.name}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-end gap-2">
              <input
                ref={fileInput}
                type="file"
                multiple
                accept={ACCEPT}
                className="hidden"
                onChange={(e) => {
                  const picked = Array.from(e.target.files ?? []);
                  setFiles((fs) => [...fs, ...picked].slice(0, 5));
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="h-11 w-11 shrink-0 rounded-xl border border-[#E6E4DD] text-slate-600 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
                aria-label="Anexar ficheiro"
                title="Anexar ficheiros (até 4 MB no total)"
              >
                <Paperclip className="w-5 h-5" />
              </button>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    (e.currentTarget.form as HTMLFormElement).requestSubmit();
                  }
                }}
                rows={1}
                placeholder="Escreva uma mensagem..."
                className="flex-1 min-h-11 max-h-32 resize-y px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
              />
              <button
                type="submit"
                disabled={sending || (!body.trim() && files.length === 0)}
                className="h-11 px-4 shrink-0 rounded-xl bg-[#0F4C5C] text-white text-sm font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Enviar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function DeliveryStatus({
  role,
  readOnly,
  order,
  latestDelivery,
  fileHref,
  confirming,
  onConfirm,
  onOpenDelivery,
}: {
  role: Role;
  readOnly: boolean;
  order: ChatData["order"];
  latestDelivery?: ChatMessage;
  fileHref: (id: string) => string;
  confirming: boolean;
  onConfirm: () => void;
  onOpenDelivery: () => void;
}) {
  if (order.confirmedAt) {
    return (
      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
        <CheckCircle2 className="w-5 h-5 text-[#0E7C66] shrink-0 mt-0.5" />
        <div className="text-sm text-emerald-900">
          <p className="font-bold">Pedido concluído</p>
          <p className="text-xs">Entrega confirmada em {formatDateTimePT(order.confirmedAt)}.</p>
          {role === "PROFESSIONAL" && order.payoutDueAt && (
            <p className="text-xs mt-0.5">
              Repasse disponível a partir de {formatDateTimePT(order.payoutDueAt)} (retenção de 15 dias).
            </p>
          )}
        </div>
      </div>
    );
  }

  if (order.deliveredAt && latestDelivery) {
    return (
      <div className="p-4 sm:p-5 rounded-2xl bg-white border-2 border-[#0E7C66]/40 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#0E7C66] flex items-center gap-1">
              <PackageCheck className="w-4 h-4" /> Entrega recebida
            </p>
            <p className="text-sm text-slate-700 mt-0.5">
              {order.professionalName} entregou em {formatDateTimePT(order.deliveredAt)}.
            </p>
          </div>
          {role === "PROFESSIONAL" && !readOnly && (
            <button
              type="button"
              onClick={onOpenDelivery}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E6E4DD] text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Enviar nova versão
            </button>
          )}
        </div>
        {order.deliveryNote && (
          <p className="text-sm text-slate-700 bg-[#F8F7F4] rounded-xl p-3 whitespace-pre-wrap">{order.deliveryNote}</p>
        )}
        <div className="grid sm:grid-cols-2 gap-2">
          {latestDelivery.attachments.map((a) => (
            <a
              key={a.id}
              href={fileHref(a.id)}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2.5 hover:border-[#0E7C66]/50 hover:bg-emerald-50/40"
            >
              <span className="h-9 w-9 rounded-lg bg-[#0E7C66]/10 text-[#0E7C66] flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-900 truncate">{a.originalFileName}</span>
                <span className="block text-[11px] text-slate-500">{formatSize(a.sizeBytes)} · cifrado</span>
              </span>
              <Download className="w-4 h-4 text-slate-500" />
            </a>
          ))}
        </div>
        {role === "CLIENT" && !readOnly && (
          <button
            type="button"
            onClick={onConfirm}
            disabled={confirming}
            className="w-full py-3 rounded-xl font-bold text-sm text-white bg-[#0E7C66] hover:bg-[#0B6352] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            {confirming ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            Confirmar que recebi a entrega
          </button>
        )}
      </div>
    );
  }

  if (order.paymentStatus === "PENDING") {
    return (
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-center gap-2">
        <Loader2 className="w-4 h-4 shrink-0" />
        {role === "PROFESSIONAL"
          ? "A aguardar o pagamento do cliente. Pode combinar detalhes no chat; a entrega fica disponível depois do pagamento."
          : role === "CLIENT" && !readOnly
            ? "Conclua o pagamento acima para o profissional iniciar o trabalho."
            : "A aguardar o pagamento do cliente."}
      </div>
    );
  }

  if (role === "PROFESSIONAL" && !readOnly) {
    return (
      <div className="p-4 rounded-2xl bg-[#0F4C5C]/[0.04] border border-[#0F4C5C]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-sm">
          <p className="font-bold text-slate-900">Trabalho concluído?</p>
          <p className="text-xs text-slate-600">
            Anexe aqui o ficheiro final. O cliente recebe-o e confirma a receção.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenDelivery}
          className="px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-[#D96B43] hover:bg-[#C35A34] flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <Upload className="w-4 h-4" /> Enviar entrega final
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DD] text-sm text-slate-600 flex items-center gap-2">
      <Loader2 className="w-4 h-4 text-slate-400" />
      Em curso: {order.professionalName} está a trabalhar no seu pedido. A entrega aparecerá aqui.
    </div>
  );
}

function DeliveryForm({
  orderId,
  resend,
  onClose,
  onDone,
}: {
  orderId: string;
  resend: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (files.length === 0) {
      setError("Anexe pelo menos um ficheiro.");
      return;
    }
    if (files.reduce((t, f) => t + f.size, 0) > MAX_TOTAL_BYTES) {
      setError(TOO_BIG);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set("note", note);
      files.forEach((f) => fd.append("files", f));
      const res = await fetch(`/api/orders/${orderId}/delivery`, { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Não foi possível enviar a entrega.");
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar a entrega.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="p-4 sm:p-5 rounded-2xl bg-white border-2 border-[#D96B43]/40 space-y-3">
      <div className="flex items-center justify-between">
        <p className="font-bold text-slate-900 flex items-center gap-2">
          <Upload className="w-4 h-4 text-[#D96B43]" />
          {resend ? "Enviar nova versão da entrega" : "Entrega final"}
        </p>
        <button type="button" onClick={onClose} className="p-1 rounded hover:bg-slate-100 cursor-pointer" aria-label="Fechar">
          <X className="w-4 h-4" />
        </button>
      </div>
      <label className="block rounded-xl border-2 border-dashed border-slate-300 hover:border-[#D96B43]/60 p-5 text-center cursor-pointer">
        <input
          type="file"
          multiple
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 5))}
        />
        <Upload className="w-6 h-6 text-slate-400 mx-auto" />
        <p className="text-sm font-semibold text-slate-700 mt-1">Escolher ficheiros da entrega</p>
        <p className="text-[11px] text-slate-500">PDF, Word, Excel, PowerPoint, imagem ou ZIP · até 4 MB no total (para mais, use ZIP ou envie em partes)</p>
      </label>
      {files.length > 0 && (
        <ul className="text-xs text-slate-700 space-y-1">
          {files.map((f) => (
            <li key={f.name} className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" /> {f.name} <span className="text-slate-400">({formatSize(f.size)})</span>
            </li>
          ))}
        </ul>
      )}
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={3}
        placeholder="Nota para o cliente (opcional): o que está incluído, próximos passos..."
        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
      />
      {error && <p className="text-xs text-rose-700">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="w-full py-3 rounded-xl font-bold text-sm text-white bg-[#D96B43] hover:bg-[#C35A34] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <PackageCheck className="w-4 h-4" />}
        Enviar entrega ao cliente
      </button>
    </form>
  );
}
