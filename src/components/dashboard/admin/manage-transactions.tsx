"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  CalendarDays,
  CreditCard,
  Eye,
  Hash,
  Lock,
  Mail,
  Phone,
  Scissors,
  UserRound,
} from "lucide-react";
import { Dialog } from "radix-ui";

import {
  formatDate,
  formatDateTime,
  paymentStatusStyles,
  StatusBadge,
} from "@/components/dashboard/shared/appointment-badges";
import { Button } from "@/components/ui/button";
import type { Transaction } from "@/lib/transactions";

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-purple-400">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-purple-900">{children}</dd>
    </div>
  );
}

const filters = ["All", "Paid", "Unpaid"] as const;

function formatAmount(amount: number | null, currency: string | null) {
  if (amount === null) return "—";

  const value = amount / 100;

  if (!currency) {
    return value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(value);
  } catch {
    return `${value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${currency.toUpperCase()}`;
  }
}

function shortSessionId(sessionId: string) {
  if (!sessionId) return "—";
  if (sessionId.length <= 20) return sessionId;

  return `${sessionId.slice(0, 10)}…${sessionId.slice(-6)}`;
}

export default function ManageTransactions({
  transactions,
  unavailable = false,
}: {
  transactions: Transaction[];
  unavailable?: boolean;
}) {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [selected, setSelected] = useState<Transaction | null>(null);

  const counts = useMemo(
    () => ({
      All: transactions.length,
      Paid: transactions.filter((item) => item.paymentStatus === "Paid").length,
      Unpaid: transactions.filter((item) => item.paymentStatus === "Unpaid")
        .length,
    }),
    [transactions],
  );

  const visibleTransactions = useMemo(
    () =>
      filter === "All"
        ? transactions
        : transactions.filter((item) => item.paymentStatus === filter),
    [transactions, filter],
  );

  if (unavailable) {
    return (
      <div className="rounded-2xl border border-purple-100 bg-white p-8 shadow-sm">
        <h2 className="font-display text-lg font-semibold text-purple-950">
          Transactions
        </h2>
        <p className="mt-2 rounded-2xl border border-purple-100 bg-purple-50/60 p-6 text-center text-sm text-purple-700">
          Payment records are unavailable right now. Please try again later.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-purple-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-purple-950">
            Transactions
          </h2>
          <p className="mt-1 text-sm text-purple-700/70">
            Payment records confirmed by Stripe for completed checkouts.
          </p>
        </div>
        <span className="w-fit rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
          {transactions.length}{" "}
          {transactions.length === 1 ? "transaction" : "transactions"}
        </span>
      </div>

      <div className="flex items-start gap-2 border-b border-purple-50 bg-purple-50/30 px-5 py-3 text-xs leading-relaxed text-purple-600">
        <Lock className="mt-0.5 size-3.5 shrink-0" />
        <p>
          Payment records are read-only. Status is synced from Stripe and cannot
          be changed manually.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-purple-50 px-5 py-4">
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={
              filter === item
                ? "inline-flex items-center gap-1.5 rounded-full bg-purple-900 px-3.5 py-1.5 text-xs font-semibold text-white"
                : "inline-flex items-center gap-1.5 rounded-full border border-purple-100 bg-purple-50/40 px-3.5 py-1.5 text-xs font-medium text-purple-700 transition hover:border-purple-300 hover:bg-purple-50"
            }
          >
            {item}
            <span
              className={
                filter === item
                  ? "rounded-full bg-white/20 px-1.5 py-0.5 text-[10px]"
                  : "rounded-full bg-white px-1.5 py-0.5 text-[10px]"
              }
            >
              {counts[item]}
            </span>
          </button>
        ))}
      </div>

      {visibleTransactions.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-purple-50/60 text-[10px] font-semibold uppercase tracking-wide text-purple-400 sm:text-[11px]">
              <tr>
                <th className="px-4 py-3 sm:px-5">Customer</th>
                <th className="hidden px-5 py-3 md:table-cell">Service</th>
                <th className="hidden px-5 py-3 lg:table-cell">Appointment</th>
                <th className="hidden px-5 py-3 sm:table-cell">Amount</th>
                <th className="hidden px-5 py-3 xl:table-cell">Currency</th>
                <th className="hidden px-5 py-3 xl:table-cell">Reference</th>
                <th className="hidden px-5 py-3 sm:table-cell">Status</th>
                <th className="hidden px-5 py-3 lg:table-cell">
                  Transaction date
                </th>
                <th className="px-4 py-3 sm:px-5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50">
              {visibleTransactions.map((transaction) => (
                <tr key={transaction.id} className="align-top text-purple-800">
                  <td className="px-4 py-4 sm:px-5">
                    <div className="flex items-start justify-between gap-3 md:block">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-purple-950 sm:text-sm">
                          {transaction.customerName}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-purple-500">
                          <Mail className="size-3 shrink-0" />
                          <span className="truncate">
                            {transaction.customerEmail || "No email on file"}
                          </span>
                        </p>
                        <div className="mt-1.5 space-y-1 text-[11px] text-purple-500 md:hidden">
                          <p>
                            {transaction.serviceName ?? "No linked service"}
                            {transaction.serviceCategory
                              ? ` · ${transaction.serviceCategory}`
                              : ""}
                          </p>
                          <p>
                            {transaction.appointmentDate
                              ? formatDate(transaction.appointmentDate)
                              : "No appointment date"}
                          </p>
                          <p>
                            {formatAmount(
                              transaction.amountTotal,
                              transaction.currency,
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex w-24 shrink-0 flex-col items-stretch gap-1.5 md:hidden">
                        <StatusBadge
                          status={transaction.paymentStatus}
                          styles={paymentStatusStyles}
                          className="w-full"
                        />
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-5 py-4 md:table-cell">
                    <p className="font-medium text-purple-950">
                      {transaction.serviceName ?? "—"}
                    </p>
                    <p className="mt-0.5 text-xs text-purple-500">
                      {transaction.serviceCategory ?? "No linked service"}
                    </p>
                  </td>
                  <td className="hidden px-5 py-4 text-purple-700/80 lg:table-cell">
                    {transaction.appointmentDate ? (
                      <>
                        <p>{formatDate(transaction.appointmentDate)}</p>
                        {transaction.startTime && transaction.endTime ? (
                          <p className="mt-0.5 text-xs text-purple-400">
                            {transaction.startTime} - {transaction.endTime}
                          </p>
                        ) : null}
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="hidden whitespace-nowrap px-5 py-4 font-medium text-purple-950 sm:table-cell">
                    {formatAmount(transaction.amountTotal, transaction.currency)}
                  </td>
                  <td className="hidden px-5 py-4 uppercase text-purple-700/80 xl:table-cell">
                    {transaction.currency ?? "—"}
                  </td>
                  <td className="hidden px-5 py-4 xl:table-cell">
                    <span
                      className="font-mono text-xs text-purple-700"
                      title={transaction.sessionId || undefined}
                    >
                      {shortSessionId(transaction.sessionId)}
                    </span>
                  </td>
                  <td className="hidden px-5 py-4 sm:table-cell">
                    <StatusBadge
                      status={transaction.paymentStatus}
                      styles={paymentStatusStyles}
                    />
                  </td>
                  <td className="hidden px-5 py-4 text-purple-700/80 lg:table-cell">
                    {formatDateTime(transaction.createdAt)}
                  </td>
                  <td className="px-4 py-4 sm:px-5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setSelected(transaction)}
                      aria-label={`View transaction ${transaction.sessionId}`}
                    >
                      <Eye />
                      <span className="hidden sm:inline">View</span>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="px-5 py-12 text-center text-sm text-purple-700/70">
          {transactions.length
            ? `No ${filter.toLowerCase()} transactions.`
            : "No transactions yet."}
        </div>
      )}

      <Dialog.Root
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-purple-950/40 backdrop-blur-sm data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100vh-2rem)] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-purple-100 bg-white p-6 shadow-xl data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
            {selected ? (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Dialog.Title className="font-display text-xl font-semibold text-purple-950">
                      Transaction details
                    </Dialog.Title>
                    <Dialog.Description className="mt-2 text-sm leading-relaxed text-purple-700/70">
                      Recorded automatically from the Stripe checkout session.
                    </Dialog.Description>
                  </div>
                  <Dialog.Close asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Close details"
                    >
                      <span aria-hidden="true" className="text-lg leading-none">
                        ×
                      </span>
                    </Button>
                  </Dialog.Close>
                </div>

                <div className="mt-5 flex items-start gap-2 rounded-xl border border-purple-100 bg-purple-50/50 px-3 py-2 text-xs leading-relaxed text-purple-600">
                  <Lock className="mt-0.5 size-3.5 shrink-0" />
                  <p>This record is read-only and cannot be edited manually.</p>
                </div>

                <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                  <Detail label="Customer">
                    <span className="inline-flex items-center gap-1.5">
                      <UserRound className="size-3.5 text-purple-400" />
                      {selected.customerName}
                    </span>
                  </Detail>
                  <Detail label="Email">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="size-3.5 text-purple-400" />
                      {selected.customerEmail || "—"}
                    </span>
                  </Detail>
                  <Detail label="Phone">
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="size-3.5 text-purple-400" />
                      {selected.customerPhone || "—"}
                    </span>
                  </Detail>
                  <Detail label="Customer ID">
                    <span className="break-all text-xs">
                      {selected.userId || "—"}
                    </span>
                  </Detail>
                  <Detail label="Related service">
                    <span className="inline-flex items-center gap-1.5">
                      <Scissors className="size-3.5 text-purple-400" />
                      {selected.serviceName ?? "—"}
                    </span>
                  </Detail>
                  <Detail label="Category">
                    {selected.serviceCategory ?? "—"}
                  </Detail>
                  <Detail label="Appointment date">
                    {selected.appointmentDate ? (
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="size-3.5 text-purple-400" />
                        {formatDate(selected.appointmentDate)}
                      </span>
                    ) : (
                      "—"
                    )}
                  </Detail>
                  <Detail label="Appointment time">
                    {selected.startTime && selected.endTime
                      ? `${selected.startTime} - ${selected.endTime}`
                      : "—"}
                  </Detail>
                  <Detail label="Payment amount">
                    <span className="inline-flex items-center gap-1.5">
                      <CreditCard className="size-3.5 text-purple-400" />
                      {formatAmount(selected.amountTotal, selected.currency)}
                    </span>
                  </Detail>
                  <Detail label="Currency">
                    <span className="uppercase">
                      {selected.currency ?? "—"}
                    </span>
                  </Detail>
                  <Detail label="Payment status">
                    <StatusBadge
                      status={selected.paymentStatus}
                      styles={paymentStatusStyles}
                    />
                  </Detail>
                  <Detail label="Transaction date">
                    {formatDateTime(selected.createdAt)}
                  </Detail>
                  <div className="sm:col-span-2">
                    <Detail label="Stripe checkout session ID">
                      <span className="inline-flex items-start gap-1.5 break-all font-mono text-xs">
                        <Hash className="mt-0.5 size-3.5 shrink-0 text-purple-400" />
                        {selected.sessionId || "—"}
                      </span>
                    </Detail>
                  </div>
                  {selected.paymentIntentId ? (
                    <div className="sm:col-span-2">
                      <Detail label="Stripe payment intent ID">
                        <span className="break-all font-mono text-xs">
                          {selected.paymentIntentId}
                        </span>
                      </Detail>
                    </div>
                  ) : null}
                </dl>

                <div className="mt-6 flex justify-end">
                  <Dialog.Close asChild>
                    <Button type="button" variant="outline">
                      Close
                    </Button>
                  </Dialog.Close>
                </div>
              </>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
