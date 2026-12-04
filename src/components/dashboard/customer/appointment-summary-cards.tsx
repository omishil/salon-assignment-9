import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import type { Appointment } from "@/components/dashboard/shared/appointment-badges";

type SummaryCard = {
  key: string;
  label: string;
  icon: LucideIcon;
  iconClassName: string;
  count: (appointments: Appointment[]) => number;
};

const summaryCards: SummaryCard[] = [
  {
    key: "total",
    label: "Total Appointment Requests",
    icon: CalendarDays,
    iconClassName: "bg-purple-50 text-purple-700",
    count: (appointments) => appointments.length,
  },
  {
    key: "pending",
    label: "Pending Appointments",
    icon: Clock3,
    iconClassName: "bg-amber-50 text-amber-700",
    count: (appointments) =>
      appointments.filter(
        (appointment) => appointment.appointmentStatus === "Pending",
      ).length,
  },
  {
    key: "confirmed",
    label: "Confirmed Appointments",
    icon: CheckCircle2,
    iconClassName: "bg-emerald-50 text-emerald-700",
    count: (appointments) =>
      appointments.filter(
        (appointment) => appointment.appointmentStatus === "Confirmed",
      ).length,
  },
  {
    key: "cancelled",
    label: "Cancelled Appointments",
    icon: XCircle,
    iconClassName: "bg-gray-100 text-gray-600",
    count: (appointments) =>
      appointments.filter(
        (appointment) => appointment.appointmentStatus === "Cancelled",
      ).length,
  },
];

export default function AppointmentSummaryCards({
  appointments,
}: {
  appointments: Appointment[];
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {summaryCards.map(({ key, label, icon: Icon, iconClassName, count }) => (
        <div
          key={key}
          className="rounded-2xl border border-purple-100 bg-white p-4 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-purple-700/70">{label}</p>
              <p className="mt-2 font-display text-3xl font-semibold text-purple-950">
                {count(appointments)}
              </p>
            </div>
            <span
              className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${iconClassName}`}
            >
              <Icon className="size-4" />
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
