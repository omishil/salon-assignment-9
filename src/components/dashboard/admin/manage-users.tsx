"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  Ban,
  CheckCircle2,
  Eye,
  LoaderCircle,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  UserRound,
  XCircle,
} from "lucide-react";
import { Dialog } from "radix-ui";
import { toast } from "sonner";

import { blockUser, unblockUser } from "@/app/dashboard/admin/actions";
import { formatDateTime } from "@/components/dashboard/shared/appointment-badges";
import { Button } from "@/components/ui/button";

export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  createdAt: string | null;
  emailVerified: boolean;
  banned: boolean;
  banReason: string | null;
  banExpires: string | null;
};

type Filter = "All" | "Active" | "Blocked";
type UserAction = {
  user: ManagedUser;
  type: "block" | "unblock";
};

const filters: Filter[] = ["All", "Active", "Blocked"];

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

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function UserStatusBadge({ blocked }: { blocked: boolean }) {
  return (
    <span
      className={
        blocked
          ? "inline-flex w-fit items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 ring-1 ring-red-200"
          : "inline-flex w-fit items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200"
      }
    >
      {blocked ? <Ban className="size-3" /> : <CheckCircle2 className="size-3" />}
      {blocked ? "Blocked" : "Active"}
    </span>
  );
}

export default function ManageUsers({
  users,
  unavailable = false,
  currentUserId,
}: {
  users: ManagedUser[];
  unavailable?: boolean;
  currentUserId: string;
}) {
  const [filter, setFilter] = useState<Filter>("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ManagedUser | null>(null);
  const [action, setAction] = useState<UserAction | null>(null);
  const [reason, setReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      All: users.length,
      Active: users.filter((user) => !user.banned).length,
      Blocked: users.filter((user) => user.banned).length,
    }),
    [users],
  );

  const visibleUsers = useMemo(() => {
    const term = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesFilter =
        filter === "All" ||
        (filter === "Blocked" ? user.banned : !user.banned);
      const matchesSearch =
        !term ||
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term);

      return matchesFilter && matchesSearch;
    });
  }, [users, filter, search]);

  async function handleBlock() {
    if (!action || action.type !== "block" || busyId) return;

    setBusyId(action.user.id);
    try {
      const result = await blockUser(action.user.id, reason.trim());

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      setAction(null);
      setSelected(null);
      setReason("");
    } catch {
      toast.error("Failed to block customer. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleUnblock() {
    if (!action || action.type !== "unblock" || busyId) return;

    setBusyId(action.user.id);
    try {
      const result = await unblockUser(action.user.id);

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      setAction(null);
      setSelected(null);
    } catch {
      toast.error("Failed to unblock customer. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  if (unavailable) {
    return (
      <div className="rounded-2xl border border-purple-100 bg-white p-8 shadow-sm">
        <h2 className="font-display text-lg font-semibold text-purple-950">
          Manage Users
        </h2>
        <p className="mt-2 rounded-2xl border border-purple-100 bg-purple-50/60 p-6 text-center text-sm text-purple-700">
          Customers are unavailable right now. Please try again later.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-purple-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-purple-950">
            Manage Users
          </h2>
          <p className="mt-1 text-sm text-purple-700/70">
            View registered customers and manage account access.
          </p>
        </div>
        <span className="w-fit rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
          {users.length} {users.length === 1 ? "customer" : "customers"}
        </span>
      </div>

      <div className="flex flex-col gap-3 border-b border-purple-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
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

        <label className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-purple-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name or email"
            className="h-9 w-full rounded-full border border-purple-100 bg-purple-50/40 pl-9 pr-3 text-xs text-purple-950 outline-none transition placeholder:text-purple-400 focus:border-purple-300 focus:bg-white"
          />
        </label>
      </div>

      {visibleUsers.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-purple-50/60 text-[10px] font-semibold uppercase tracking-wide text-purple-400 sm:text-[11px]">
              <tr>
                <th className="px-4 py-3 sm:px-5">Customer</th>
                <th className="hidden px-5 py-3 sm:table-cell">Contact</th>
                <th className="px-4 py-3 sm:px-5">Status</th>
                <th className="hidden px-5 py-3 lg:table-cell">Registered</th>
                <th className="px-4 py-3 text-right sm:px-5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50">
              {visibleUsers.map((user) => (
                <tr key={user.id} className="align-top text-purple-800">
                  <td className="px-4 py-4 sm:px-5">
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-purple-900 text-xs font-semibold text-white">
                        {getInitials(user.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-purple-950 sm:text-sm">
                          {user.name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-purple-500 sm:hidden">
                          {user.email}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-purple-400">
                          <ShieldCheck className="size-3" />
                          {user.role}
                          {user.id === currentUserId ? " · You" : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-5 py-4 sm:table-cell">
                    <p className="flex items-center gap-1.5 text-purple-700/80">
                      <Mail className="size-3.5 text-purple-400" />
                      <span className="truncate">{user.email}</span>
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-[11px] text-purple-500">
                      <Phone className="size-3.5 text-purple-400" />
                      {user.phone || "—"}
                    </p>
                  </td>
                  <td className="px-4 py-4 sm:px-5">
                    <UserStatusBadge blocked={user.banned} />
                  </td>
                  <td className="hidden px-5 py-4 text-purple-700/80 lg:table-cell">
                    {formatDateTime(user.createdAt)}
                  </td>
                  <td className="px-4 py-4 sm:px-5">
                    <div className="flex flex-col items-stretch justify-end gap-1.5 sm:flex-row">
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => setSelected(user)}
                        aria-label={`View details for ${user.name}`}
                      >
                        <Eye />
                        <span className="hidden sm:inline">Details</span>
                      </Button>
                      {user.banned ? (
                        <Button
                          type="button"
                          size="xs"
                          variant="secondary"
                          onClick={() =>
                            setAction({ user, type: "unblock" })
                          }
                          disabled={Boolean(busyId)}
                        >
                          <CheckCircle2 />
                          <span className="hidden sm:inline">Unblock</span>
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="xs"
                          variant="destructive"
                          onClick={() => {
                            setReason("");
                            setAction({ user, type: "block" });
                          }}
                          disabled={Boolean(busyId) || user.id === currentUserId}
                          title={
                            user.id === currentUserId
                              ? "You cannot block yourself"
                              : undefined
                          }
                        >
                          <Ban />
                          <span className="hidden sm:inline">Block</span>
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="px-5 py-12 text-center text-sm text-purple-700/70">
          {users.length
            ? `No ${filter.toLowerCase()} customers match your search.`
            : "No registered customers yet."}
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
            className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100vh-2rem)] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-purple-100 bg-white p-6 shadow-xl data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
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
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-purple-900 text-sm font-semibold text-white">
                      {getInitials(selected.name)}
                    </span>
                    <div>
                      <Dialog.Title className="font-display text-xl font-semibold text-purple-950">
                        {selected.name}
                      </Dialog.Title>
                      <Dialog.Description className="mt-1 text-sm text-purple-700/70">
                        Customer account details.
                      </Dialog.Description>
                    </div>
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
                  <Detail label="Email">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="size-3.5 text-purple-400" />
                      {selected.email}
                    </span>
                  </Detail>
                  <Detail label="Phone">
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="size-3.5 text-purple-400" />
                      {selected.phone || "—"}
                    </span>
                  </Detail>
                  <Detail label="Role">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="size-3.5 text-purple-400" />
                      {selected.role}
                    </span>
                  </Detail>
                  <Detail label="Account status">
                    <UserStatusBadge blocked={selected.banned} />
                  </Detail>
                  <Detail label="Registered">
                    {formatDateTime(selected.createdAt)}
                  </Detail>
                  <Detail label="Email verified">
                    {selected.emailVerified ? "Verified" : "Not verified"}
                  </Detail>
                  <Detail label="User ID">
                    <span className="break-all text-xs">{selected.id}</span>
                  </Detail>
                  {selected.banned ? (
                    <>
                      <Detail label="Block reason">
                        {selected.banReason || "No reason provided"}
                      </Detail>
                      <Detail label="Block expires">
                        {formatDateTime(selected.banExpires)}
                      </Detail>
                    </>
                  ) : null}
                </dl>

                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Dialog.Close asChild>
                    <Button type="button" variant="outline" disabled={Boolean(busyId)}>
                      Close
                    </Button>
                  </Dialog.Close>
                  {selected.banned ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setAction({ user: selected, type: "unblock" });
                        setSelected(null);
                      }}
                      disabled={Boolean(busyId)}
                    >
                      <CheckCircle2 />
                      Unblock customer
                    </Button>
                  ) : selected.id === currentUserId ? null : (
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => {
                        setReason("");
                        setAction({ user: selected, type: "block" });
                        setSelected(null);
                      }}
                      disabled={Boolean(busyId)}
                    >
                      <Ban />
                      Block customer
                    </Button>
                  )}
                </div>
              </>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root
        open={action !== null}
        onOpenChange={(open) => {
          if (!open && !busyId) setAction(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-purple-950/40 backdrop-blur-sm data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
          <Dialog.Content
            className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-purple-100 bg-white p-6 shadow-xl data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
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
            {action ? (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Dialog.Title className="font-display text-xl font-semibold text-purple-950">
                      {action.type === "block"
                        ? "Block customer"
                        : "Unblock customer"}
                    </Dialog.Title>
                    <Dialog.Description className="mt-2 text-sm leading-relaxed text-purple-700/70">
                      {action.type === "block"
                        ? `${action.user.name} will be signed out and unable to access protected features.`
                        : `${action.user.name} will regain access to protected features.`}
                    </Dialog.Description>
                  </div>
                  <Dialog.Close asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Close"
                      disabled={Boolean(busyId)}
                    >
                      <XCircle />
                    </Button>
                  </Dialog.Close>
                </div>

                {action.type === "block" ? (
                  <label className="mt-6 block">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-purple-400">
                      Reason (optional)
                    </span>
                    <textarea
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      rows={3}
                      disabled={Boolean(busyId)}
                      placeholder="e.g. Repeated misuse of booking system"
                      className="mt-2 w-full resize-none rounded-xl border border-purple-200 bg-[#fdfbff] px-3.5 py-2.5 text-sm text-purple-950 outline-none transition placeholder:text-purple-300 focus:border-purple-400 focus:bg-white"
                    />
                  </label>
                ) : (
                  <p className="mt-6 flex items-start gap-2 rounded-xl border border-purple-100 bg-purple-50/60 p-4 text-sm text-purple-700">
                    <UserRound className="mt-0.5 size-4 shrink-0 text-purple-400" />
                    The customer can sign in again after this action.
                  </p>
                )}

                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Dialog.Close asChild>
                    <Button type="button" variant="outline" disabled={Boolean(busyId)}>
                      Cancel
                    </Button>
                  </Dialog.Close>
                  <Button
                    type="button"
                    variant={action.type === "block" ? "destructive" : "default"}
                    onClick={action.type === "block" ? handleBlock : handleUnblock}
                    disabled={Boolean(busyId)}
                  >
                    {busyId === action.user.id ? (
                      <LoaderCircle className="animate-spin" />
                    ) : action.type === "block" ? (
                      <Ban />
                    ) : (
                      <CheckCircle2 />
                    )}
                    {busyId === action.user.id
                      ? "Saving..."
                      : action.type === "block"
                        ? "Block customer"
                        : "Unblock customer"}
                  </Button>
                </div>
              </>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
