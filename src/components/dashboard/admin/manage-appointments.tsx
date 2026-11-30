"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Eye,
  LoaderCircle,
  Mail,
  Scissors,
  UserRound,
  XCircle,
} from "lucide-react";
import { Dialog } from "radix-ui";
import { toast } from "sonner";

import {
  cancelAppointmentAsAdmin,
  confirmAppointment,
} from "@/app/dashboard/admin/actions";
import {
  appointmentStatusStyles,
  formatDate,
  formatDateTime,
  paymentStatusStyles,
  StatusBadge,
  type Appointment,
} from "@/components/dashboard/shared/appointment-badges";
import { Button } from "@/components/ui/button";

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

const filters = ["All", "Pending", "Confirmed", "Cancelled"] as const;

export default function ManageAppointments({
  appointments,
  unavailable = false,
}: {
  appointments: Appointment[];
  unavailable?: boolean;
}) {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      All: appointments.length,
      Pending: appointments.filter(
        (item) => item.appointmentStatus === "Pending",
      ).length,
      Confirmed: appointments.filter(
        (item) => item.appointmentStatus === "Confirmed",
      ).length,
      Cancelled: appointments.filter(
        (item) => item.appointmentStatus === "Cancelled",
      ).length,
    }),
    [appointments],
  );

  const visibleAppointments = useMemo(
    () =>
      filter === "All"
        ? appointments
        : appointments.filter((item) => item.appointmentStatus === filter),
    [appointments, filter],
  );

  async function handleConfirm(appointment: Appointment) {
    if (busyId) return;

    setBusyId(appointment._id);
    try {
      const result = await confirmAppointment(appointment._id);

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      setSelected(null);
    } catch {
      toast.error("Failed to confirm appointment. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancel(appointment: Appointment) {
    if (busyId) return;

    setBusyId(appointment._id);
    try {
      const result = await cancelAppointmentAsAdmin(appointment._id);

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      setSelected(null);
    } catch {
      toast.error("Failed to cancel appointment. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  if (unavailable) {
    return (
      <div className="rounded-2xl border border-purple-100 bg-white p-8 shadow-sm">
        <h2 className="font-display text-lg font-semibold text-purple-950">
          Manage Appointments
        </h2>
        <p className="mt-2 rounded-2xl border border-purple-100 bg-purple-50/60 p-6 text-center text-sm text-purple-700">
          Appointments are unavailable right now. Please try again later.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-purple-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-purple-950">
            Manage Appointments
          </h2>
          <p className="mt-1 text-sm text-purple-700/70">
            Review all appointment requests and manage their status.
          </p>
        </div>
        <span className="w-fit rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
          {appointments.length}{" "}
          {appointments.length === 1 ? "request" : "requests"}
        </span>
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

      {visibleAppointments.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-purple-50/60 text-[10px] font-semibold uppercase tracking-wide text-purple-400 sm:text-[11px]">
              <tr>
                <th className="px-4 py-3 sm:px-5">Customer</th>
                <th className="hidden px-5 py-3 md:table-cell">Service</th>
                <th className="hidden px-5 py-3 lg:table-cell">Appointment</th>
                <th className="hidden px-5 py-3 sm:table-cell">Price</th>
                <th className="hidden px-5 py-3 sm:table-cell">Status</th>
                <th className="hidden px-5 py-3 lg:table-cell">Requested</th>
                <th className="px-4 py-3 sm:px-5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50">
              {visibleAppointments.map((appointment) => (
                <tr
                  key={appointment._id}
                  className="align-top text-purple-800"
                >
                  <td className="px-4 py-4 sm:px-5">
                    <div className="flex items-start justify-between gap-3 md:block">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-purple-950 sm:text-sm">
                          {appointment.userName || "Unknown customer"}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-purple-500">
                          <Mail className="size-3 shrink-0" />
                          <span className="truncate">
                            {appointment.userEmail || "No email on file"}
                          </span>
                        </p>
                        <div className="mt-1.5 space-y-1 text-[11px] text-purple-500 md:hidden">
                          <p>
                            {appointment.serviceName} · {appointment.category}
                          </p>
                          <p>
                            {formatDate(appointment.appointmentDate)} ·{" "}
                            {appointment.startTime} - {appointment.endTime}
                          </p>
                          <p>{appointment.price.toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="flex w-28 shrink-0 flex-col items-stretch gap-1.5 md:hidden">
                        <StatusBadge
                          status={appointment.appointmentStatus}
                          styles={appointmentStatusStyles}
                          className="w-full"
                        />
                        <StatusBadge
                          status={appointment.paymentStatus}
                          styles={paymentStatusStyles}
                          className="w-full"
                        />
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-5 py-4 md:table-cell">
                    <p className="font-medium text-purple-950">
                      {appointment.serviceName}
                    </p>
                    <p className="mt-0.5 text-xs text-purple-500">
                      {appointment.category}
                    </p>
                    {appointment.bookedMinutes || appointment.duration ? (
                      <p className="mt-0.5 text-xs text-purple-400">
                        {appointment.bookedMinutes ?? appointment.duration} min
                      </p>
                    ) : null}
                  </td>
                  <td className="hidden px-5 py-4 text-purple-700/80 lg:table-cell">
                    <p>{formatDate(appointment.appointmentDate)}</p>
                    <p className="mt-0.5 text-xs text-purple-400">
                      {appointment.startTime} - {appointment.endTime}
                    </p>
                  </td>
                  <td className="hidden px-5 py-4 font-medium text-purple-950 sm:table-cell">
                    {appointment.price.toLocaleString()}
                    {appointment.hourlyRate ? (
                      <span className="mt-0.5 block text-xs font-normal text-purple-400">
                        {appointment.hourlyRate.toLocaleString()}/hr
                      </span>
                    ) : null}
                  </td>
                  <td className="hidden px-5 py-4 sm:table-cell">
                    <div className="flex flex-col items-start gap-1.5">
                      <StatusBadge
                        status={appointment.appointmentStatus}
                        styles={appointmentStatusStyles}
                      />
                      <StatusBadge
                        status={appointment.paymentStatus}
                        styles={paymentStatusStyles}
                      />
                    </div>
                  </td>
                  <td className="hidden px-5 py-4 text-purple-700/80 lg:table-cell">
                    {formatDateTime(appointment.createdAt)}
                  </td>
                  <td className="px-4 py-4 sm:px-5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setSelected(appointment)}
                      aria-label={`View details for ${appointment.serviceName}`}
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
          {appointments.length
            ? `No ${filter.toLowerCase()} appointment requests.`
            : "No appointment requests yet."}
        </div>
      )}

      <Dialog.Root
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open && !busyId) setSelected(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-purple-950/40 backdrop-blur-sm data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
          <Dialog.Content
            className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100vh-2rem)] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-purple-100 bg-white p-6 shadow-xl data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
            onEscapeKeyDown={(event) => {
              if (busyId) event.preventDefault();
            }}
            onPointerDownOutside={(event) => {
              if (busyId) event.preventDefault();
            }}
            onInteractOutside={(event) => {
              if (busyId) event.preventDefault();
            }}
          >
            {selected ? (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Dialog.Title className="font-display text-xl font-semibold text-purple-950">
                      Appointment details
                    </Dialog.Title>
                    <Dialog.Description className="mt-2 text-sm leading-relaxed text-purple-700/70">
                      Review this request and manage its status.
                    </Dialog.Description>
                  </div>
                  <Dialog.Close asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Close details"
                      disabled={Boolean(busyId)}
                    >
                      <XCircle />
                    </Button>
                  </Dialog.Close>
                </div>

                <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                  <Detail label="Customer">
                    <span className="inline-flex items-center gap-1.5">
                      <UserRound className="size-3.5 text-purple-400" />
                      {selected.userName || "—"}
                    </span>
                  </Detail>
                  <Detail label="Email">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="size-3.5 text-purple-400" />
                      {selected.userEmail || "—"}
                    </span>
                  </Detail>
                  <Detail label="Customer ID">
                    <span className="break-all text-xs">{selected.userId}</span>
                  </Detail>
                  <Detail label="Service">
                    <span className="inline-flex items-center gap-1.5">
                      <Scissors className="size-3.5 text-purple-400" />
                      {selected.serviceName}
                    </span>
                  </Detail>
                  <Detail label="Category">{selected.category}</Detail>
                  <Detail label="Appointment date">
                    {formatDate(selected.appointmentDate)}
                  </Detail>
                  <Detail label="Time">
                    {selected.startTime} - {selected.endTime}
                    {selected.bookedMinutes ? (
                      <span className="mt-0.5 block text-xs text-purple-400">
                        {selected.bookedMinutes} min
                      </span>
                    ) : null}
                  </Detail>
                  <Detail label="Service price">
                    {selected.price.toLocaleString()}
                    {selected.hourlyRate ? (
                      <span className="mt-0.5 block text-xs text-purple-400">
                        {selected.hourlyRate.toLocaleString()}/hr
                      </span>
                    ) : null}
                  </Detail>
                  <Detail label="Appointment status">
                    <StatusBadge
                      status={selected.appointmentStatus}
                      styles={appointmentStatusStyles}
                    />
                  </Detail>
                  <Detail label="Payment status">
                    <StatusBadge
                      status={selected.paymentStatus}
                      styles={paymentStatusStyles}
                    />
                  </Detail>
                  <Detail label="Booking requested">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="size-3.5 text-purple-400" />
                      {formatDateTime(selected.createdAt)}
                    </span>
                  </Detail>
                  {selected.message ? (
                    <div className="sm:col-span-2">
                      <Detail label="Customer message">
                        <p className="whitespace-pre-wrap leading-relaxed text-purple-700/80">
                          {selected.message}
                        </p>
                      </Detail>
                    </div>
                  ) : null}
                </dl>

                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Dialog.Close asChild>
                    <Button type="button" variant="outline" disabled={Boolean(busyId)}>
                      Close
                    </Button>
                  </Dialog.Close>
                  {selected.appointmentStatus === "Pending" ? (
                    <Button
                      type="button"
                      onClick={() => handleConfirm(selected)}
                      disabled={Boolean(busyId)}
                    >
                      {busyId === selected._id ? (
                        <LoaderCircle className="animate-spin" />
                      ) : (
                        <CheckCircle2 />
                      )}
                      {busyId === selected._id
                        ? "Saving..."
                        : "Confirm appointment"}
                    </Button>
                  ) : null}
                  {selected.appointmentStatus === "Pending" ||
                  selected.appointmentStatus === "Confirmed" ? (
                    selected.paymentStatus === "Paid" ? null : (
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => handleCancel(selected)}
                        disabled={Boolean(busyId)}
                      >
                        {busyId === selected._id ? (
                          <LoaderCircle className="animate-spin" />
                        ) : (
                          <XCircle />
                        )}
                        {busyId === selected._id
                          ? "Saving..."
                          : "Cancel appointment"}
                      </Button>
                    )
                  ) : null}
                </div>
              </>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
