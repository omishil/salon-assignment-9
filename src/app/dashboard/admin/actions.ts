"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { auth, connectMongo } from "@/lib/auth";
import { authfetch } from "@/lib/auth-fetch";
import { isBlockedSession } from "@/lib/auth-guards";
import { ADMIN_DASHBOARD, CUSTOMER_DASHBOARD } from "@/lib/routes";
import {
  SERVICE_CATEGORIES,
  type ServiceCategory,
} from "@/lib/service-categories";

const API_URL = process.env.SALON_API_URL ?? "http://localhost:5000";

export type CreateServiceResult =
  | { success: true; message: string }
  | { success: false; message: string };

function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

type ParsedServicePayload = {
  serviceName: string;
  category: ServiceCategory;
  description: string;
  price: number;
  duration: number;
  image: string;
  status: "Active" | "Inactive";
};

function parseServiceFormData(formData: FormData) {
  const serviceName = String(formData.get("serviceName") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const image = String(formData.get("image") ?? "").trim();
  const status = String(formData.get("status") ?? "Active");
  const priceValue = String(formData.get("price") ?? "");
  const durationValue = String(formData.get("duration") ?? "");
  const price = Number(priceValue);
  const duration = Number(durationValue);

  const errors: string[] = [];
  if (!serviceName) errors.push("Service name is required.");
  if (!(SERVICE_CATEGORIES as readonly string[]).includes(category)) {
    errors.push("Select a valid service category.");
  }
  if (!description) errors.push("Description is required.");
  if (!priceValue || !Number.isFinite(price) || price <= 0) {
    errors.push("Enter a valid price greater than 0.");
  }
  if (
    !durationValue ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    !Number.isInteger(duration)
  ) {
    errors.push("Enter a valid duration in whole minutes greater than 0.");
  }
  if (!isValidHttpUrl(image)) errors.push("Enter a valid http(s) image URL.");
  if (status !== "Active" && status !== "Inactive") {
    errors.push("Select a valid service status.");
  }

  if (errors.length > 0) {
    return { ok: false as const, message: errors.join(" ") };
  }

  return {
    ok: true as const,
    service: {
      serviceName,
      category: category as ServiceCategory,
      description,
      price,
      duration,
      image,
      status: status as ParsedServicePayload["status"],
    } satisfies ParsedServicePayload,
  };
}

export async function createService(
  formData: FormData,
): Promise<CreateServiceResult> {
  await connectMongo();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return { success: false, message: "You must be signed in to add a service." };
  }

  if (isBlockedSession(session)) {
    return { success: false, message: "Your account is blocked." };
  }

  if (session.user.role !== "admin") {
    return { success: false, message: "Only admins can add services." };
  }

  const parsed = parseServiceFormData(formData);

  if (!parsed.ok) {
    return { success: false, message: parsed.message };
  }

  try {
    const response = await authfetch(`${API_URL}/services`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.service),
      cache: "no-store",
    });

    const payload = (await response.json()) as {
      success?: boolean;
      message?: string;
    };

    if (!response.ok || !payload.success) {
      return {
        success: false,
        message: payload.message ?? "Failed to add service.",
      };
    }

    revalidatePath(ADMIN_DASHBOARD);
    revalidatePath("/services");

    return { success: true, message: "Service added successfully." };
  } catch {
    return {
      success: false,
      message: "Could not reach the salon service API. Please try again.",
    };
  }
}

export async function updateService(
  id: string,
  formData: FormData,
): Promise<CreateServiceResult> {
  await connectMongo();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return {
      success: false,
      message: "You must be signed in to update a service.",
    };
  }

  if (isBlockedSession(session)) {
    return { success: false, message: "Your account is blocked." };
  }

  if (session.user.role !== "admin") {
    return { success: false, message: "Only admins can update services." };
  }

  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return { success: false, message: "Invalid service id." };
  }

  const parsed = parseServiceFormData(formData);

  if (!parsed.ok) {
    return { success: false, message: parsed.message };
  }

  try {
    const response = await authfetch(
      `${API_URL}/services/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.service),
        cache: "no-store",
      },
    );

    const payload = (await response.json()) as {
      success?: boolean;
      message?: string;
    };

    if (!response.ok || !payload.success) {
      return {
        success: false,
        message: payload.message ?? "Failed to update service.",
      };
    }

    revalidatePath(ADMIN_DASHBOARD);
    revalidatePath("/services");

    return { success: true, message: "Service updated successfully." };
  } catch {
    return {
      success: false,
      message: "Could not reach the salon service API. Please try again.",
    };
  }
}

export type DeleteServiceResult =
  | { success: true; message: string }
  | { success: false; message: string };

export async function deleteService(id: string): Promise<DeleteServiceResult> {
  await connectMongo();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return {
      success: false,
      message: "You must be signed in to delete a service.",
    };
  }

  if (isBlockedSession(session)) {
    return { success: false, message: "Your account is blocked." };
  }

  if (session.user.role !== "admin") {
    return { success: false, message: "Only admins can delete services." };
  }

  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return { success: false, message: "Invalid service id." };
  }

  try {
    const response = await authfetch(
      `${API_URL}/services/${encodeURIComponent(id)}`,
      { method: "DELETE", cache: "no-store" },
    );

    const payload = (await response.json().catch(() => ({}))) as {
      success?: boolean;
      message?: string;
    };

    if (!response.ok || !payload.success) {
      return {
        success: false,
        message: payload.message ?? "Failed to delete service.",
      };
    }

    revalidatePath(ADMIN_DASHBOARD);
    revalidatePath("/services");

    return { success: true, message: "Service deleted successfully." };
  } catch {
    return {
      success: false,
      message: "Could not reach the salon service API. Please try again.",
    };
  }
}

export type ServiceStatus = "Active" | "Inactive";

export type UpdateServiceStatusResult =
  | { success: true; message: string }
  | { success: false; message: string };

export async function updateServiceStatus(
  id: string,
  status: ServiceStatus,
): Promise<UpdateServiceStatusResult> {
  await connectMongo();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return {
      success: false,
      message: "You must be signed in to update a service.",
    };
  }

  if (isBlockedSession(session)) {
    return { success: false, message: "Your account is blocked." };
  }

  if (session.user.role !== "admin") {
    return { success: false, message: "Only admins can update services." };
  }

  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return { success: false, message: "Invalid service id." };
  }

  if (status !== "Active" && status !== "Inactive") {
    return { success: false, message: "Invalid service status." };
  }

  try {
    const response = await authfetch(
      `${API_URL}/services/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
        cache: "no-store",
      },
    );

    const payload = (await response.json().catch(() => ({}))) as {
      success?: boolean;
      message?: string;
    };

    if (!response.ok || !payload.success) {
      return {
        success: false,
        message: payload.message ?? "Failed to update service status.",
      };
    }

    revalidatePath(ADMIN_DASHBOARD);
    revalidatePath("/services");

    return { success: true, message: `Service marked ${status}.` };
  } catch {
    return {
      success: false,
      message: "Could not reach the salon service API. Please try again.",
    };
  }
}

export type AppointmentActionResult =
  | { success: true; message: string }
  | { success: false; message: string };

export async function confirmAppointment(
  id: string,
): Promise<AppointmentActionResult> {
  await connectMongo();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return {
      success: false,
      message: "You must be signed in to confirm appointments.",
    };
  }

  if (isBlockedSession(session)) {
    return { success: false, message: "Your account is blocked." };
  }

  if (session.user.role !== "admin") {
    return { success: false, message: "Only admins can confirm appointments." };
  }

  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return { success: false, message: "Invalid appointment id." };
  }

  try {
    const response = await authfetch(
      `${API_URL}/appointments/${encodeURIComponent(id)}/confirm`,
      { method: "PATCH", cache: "no-store" },
    );

    const payload = (await response.json().catch(() => ({}))) as {
      success?: boolean;
      message?: string;
    };

    if (!response.ok || !payload.success) {
      return {
        success: false,
        message: payload.message ?? "Failed to confirm appointment.",
      };
    }

    revalidatePath(ADMIN_DASHBOARD);
    revalidatePath(CUSTOMER_DASHBOARD);

    return { success: true, message: "Appointment confirmed." };
  } catch {
    return {
      success: false,
      message: "Could not reach the salon service API. Please try again.",
    };
  }
}

export async function cancelAppointmentAsAdmin(
  id: string,
): Promise<AppointmentActionResult> {
  await connectMongo();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return {
      success: false,
      message: "You must be signed in to cancel appointments.",
    };
  }

  if (isBlockedSession(session)) {
    return { success: false, message: "Your account is blocked." };
  }

  if (session.user.role !== "admin") {
    return { success: false, message: "Only admins can cancel appointments." };
  }

  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return { success: false, message: "Invalid appointment id." };
  }

  try {
    const response = await authfetch(
      `${API_URL}/appointments/${encodeURIComponent(id)}/admin-cancel`,
      { method: "PATCH", cache: "no-store" },
    );

    const payload = (await response.json().catch(() => ({}))) as {
      success?: boolean;
      message?: string;
    };

    if (!response.ok || !payload.success) {
      return {
        success: false,
        message: payload.message ?? "Failed to cancel appointment.",
      };
    }

    revalidatePath(ADMIN_DASHBOARD);
    revalidatePath(CUSTOMER_DASHBOARD);

    return { success: true, message: "Appointment cancelled." };
  } catch {
    return {
      success: false,
      message: "Could not reach the salon service API. Please try again.",
    };
  }
}

export type UserActionResult =
  | { success: true; message: string }
  | { success: false; message: string };

async function getManagedUser(userId: string) {
  if (!userId || typeof userId !== "string") return null;

  try {
    await connectMongo();
    const user = await auth.api.getUser({
      query: { id: userId },
      headers: await headers(),
    });
    return user ?? null;
  } catch {
    return null;
  }
}

export async function blockUser(
  userId: string,
  reason?: string,
): Promise<UserActionResult> {
  await connectMongo();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return { success: false, message: "You must be signed in." };
  }

  if (isBlockedSession(session)) {
    return { success: false, message: "Your account is blocked." };
  }

  if (session.user.role !== "admin") {
    return { success: false, message: "Only admins can block customers." };
  }

  if (!userId || typeof userId !== "string") {
    return { success: false, message: "Invalid customer id." };
  }

  if (userId === session.user.id) {
    return { success: false, message: "You cannot block yourself." };
  }

  const target = await getManagedUser(userId);

  if (!target) {
    return { success: false, message: "Customer not found." };
  }

  if (target.role !== "customer") {
    return { success: false, message: "Only customers can be blocked." };
  }

  try {
    await connectMongo();
    await auth.api.banUser({
      body: {
        userId,
        banReason: reason?.trim() || "Blocked by admin",
      },
      headers: await headers(),
    });

    revalidatePath(ADMIN_DASHBOARD);
    revalidatePath(CUSTOMER_DASHBOARD);

    return { success: true, message: "Customer blocked." };
  } catch {
    return { success: false, message: "Could not block customer." };
  }
}

export async function unblockUser(
  userId: string,
): Promise<UserActionResult> {
  await connectMongo();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return { success: false, message: "You must be signed in." };
  }

  if (isBlockedSession(session)) {
    return { success: false, message: "Your account is blocked." };
  }

  if (session.user.role !== "admin") {
    return { success: false, message: "Only admins can unblock customers." };
  }

  if (!userId || typeof userId !== "string") {
    return { success: false, message: "Invalid customer id." };
  }

  const target = await getManagedUser(userId);

  if (!target) {
    return { success: false, message: "Customer not found." };
  }

  if (target.role !== "customer") {
    return { success: false, message: "Only customers can be unblocked." };
  }

  try {
    await connectMongo();
    await auth.api.unbanUser({
      body: { userId },
      headers: await headers(),
    });

    revalidatePath(ADMIN_DASHBOARD);
    revalidatePath(CUSTOMER_DASHBOARD);

    return { success: true, message: "Customer unblocked." };
  } catch {
    return { success: false, message: "Could not unblock customer." };
  }
}
