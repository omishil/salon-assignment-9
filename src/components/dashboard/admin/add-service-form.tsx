"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, CheckCircle2, ImageUp } from "lucide-react";
import { toast } from "sonner";

import {
  createService,
  updateService,
} from "@/app/dashboard/admin/actions";
import { Button } from "@/components/ui/button";
import type { Service } from "@/components/services/service-card";
import {
  SERVICE_CATEGORIES,
  type ServiceCategory,
} from "@/lib/service-categories";
import { uploadImage } from "@/lib/upload-image";

const inputClassName =
  "mt-2 h-11 w-full rounded-xl border border-purple-200 bg-[#fdfbff] px-3.5 text-sm text-purple-950 outline-none transition placeholder:text-purple-300 focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-500/10 disabled:cursor-not-allowed disabled:opacity-60";

const textareaClassName =
  "mt-2 min-h-28 w-full rounded-xl border border-purple-200 bg-[#fdfbff] px-3.5 py-3 text-sm text-purple-950 outline-none transition placeholder:text-purple-300 focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-500/10 disabled:cursor-not-allowed disabled:opacity-60";

type ServiceStatus = "Active" | "Inactive";

type FormErrors = Partial<
  Record<
    | "serviceName"
    | "category"
    | "description"
    | "price"
    | "duration"
    | "image"
    | "status",
    string
  >
>;

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export default function AddServiceForm({ service }: { service?: Service }) {
  const router = useRouter();
  const isEditing = Boolean(service);
  const [serviceName, setServiceName] = useState(service?.serviceName ?? "");
  const [category, setCategory] = useState<ServiceCategory | "">(
    (service?.category as ServiceCategory | undefined) ?? "",
  );
  const [description, setDescription] = useState(service?.description ?? "");
  const [price, setPrice] = useState(
    service ? String(service.price) : "",
  );
  const [duration, setDuration] = useState(
    service ? String(service.duration) : "",
  );
  const [status, setStatus] = useState<ServiceStatus>(
    service?.status?.toLowerCase() === "inactive" ? "Inactive" : "Active",
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState(service?.image ?? "");
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  function resetForm() {
    if (localPreview) URL.revokeObjectURL(localPreview);
    setServiceName(service?.serviceName ?? "");
    setCategory((service?.category as ServiceCategory | undefined) ?? "");
    setDescription(service?.description ?? "");
    setPrice(service ? String(service.price) : "");
    setDuration(service ? String(service.duration) : "");
    setStatus(
      service?.status?.toLowerCase() === "inactive" ? "Inactive" : "Active",
    );
    setImageFile(null);
    setImagePreview(service?.image ?? "");
    setLocalPreview(null);
    setErrors({});
    setSuccess("");
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      const message = "Select a valid image file (JPG, PNG, WEBP, or GIF).";
      setErrors((prev) => ({ ...prev, image: message }));
      toast.error(message);
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      const message = "Image must be 5 MB or smaller.";
      setErrors((prev) => ({ ...prev, image: message }));
      toast.error(message);
      event.target.value = "";
      return;
    }

    if (localPreview) URL.revokeObjectURL(localPreview);
    const previewUrl = URL.createObjectURL(file);
    setImageFile(file);
    setImagePreview(previewUrl);
    setLocalPreview(previewUrl);
    setErrors((prev) => ({ ...prev, image: undefined }));
    setSuccess("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    setSuccess("");

    const trimmedName = String(formData.get("serviceName") ?? "").trim();
    const trimmedCategory = String(formData.get("category") ?? "").trim();
    const trimmedDescription = String(formData.get("description") ?? "").trim();
    const statusValue = String(formData.get("status") ?? "") as ServiceStatus;
    const priceValue = String(formData.get("price") ?? "");
    const durationValue = String(formData.get("duration") ?? "");
    const parsedPrice = Number(priceValue);
    const parsedDuration = Number(durationValue);

    const isValidCategory = (SERVICE_CATEGORIES as readonly string[]).includes(
      trimmedCategory,
    );

    const nextErrors: FormErrors = {};
    if (!trimmedName) nextErrors.serviceName = "Service name is required.";
    if (!trimmedCategory) nextErrors.category = "Service category is required.";
    else if (!isValidCategory)
      nextErrors.category = "Select a valid service category.";
    if (!trimmedDescription)
      nextErrors.description = "Description is required.";
    if (!priceValue || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      nextErrors.price = "Enter a valid price greater than 0.";
    }
    if (
      !durationValue ||
      !Number.isFinite(parsedDuration) ||
      parsedDuration <= 0 ||
      !Number.isInteger(parsedDuration)
    ) {
      nextErrors.duration =
        "Enter a valid duration in whole minutes greater than 0.";
    }
    if (!imageFile && !service?.image) {
      nextErrors.image = "Service image is required.";
    }
    if (statusValue !== "Active" && statusValue !== "Inactive") {
      nextErrors.status = "Service status is required.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      let imageUrl = service?.image ?? "";
      if (imageFile) {
        try {
          imageUrl = await uploadImage(imageFile);
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Image upload failed.";
          setErrors((prev) => ({ ...prev, image: message }));
          toast.error(message);
          return;
        }
      }

      formData.set("image", imageUrl);

      const result = service
        ? await updateService(service._id, formData)
        : await createService(formData);

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      setSuccess(result.message);

      if (service) {
        setImageFile(null);
        setImagePreview(imageUrl);
        if (localPreview) URL.revokeObjectURL(localPreview);
        setLocalPreview(null);
        toast.success(result.message);
        router.refresh();
      } else {
        resetForm();
        setSuccess(result.message);
        toast.success("Service added successfully.");
      }
    } catch {
      toast.error(
        service
          ? "Failed to update service. Please try again."
          : "Failed to add service. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
      <div className="border-b border-purple-100 px-5 py-4">
        <h2 className="font-display text-lg font-semibold text-purple-950">
          {isEditing ? "Edit Service" : "Add Service"}
        </h2>
        <p className="mt-1 text-sm text-purple-700/70">
          {isEditing
            ? "Update the details for this salon service."
            : "Add a new salon service to the menu."}
        </p>
      </div>

      <form className="space-y-5 p-5" onSubmit={handleSubmit} noValidate>
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label
              htmlFor="service-name"
              className="text-sm font-medium text-purple-950"
            >
              Service Name
            </label>
            <input
              id="service-name"
              name="serviceName"
              type="text"
              value={serviceName}
              onChange={(event) => {
                setServiceName(event.target.value);
                setErrors((prev) => ({ ...prev, serviceName: undefined }));
              }}
              className={inputClassName}
              placeholder="e.g. Classic Haircut"
            />
            {errors.serviceName ? (
              <p className="mt-2 text-xs text-rose-600">{errors.serviceName}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="service-category"
              className="text-sm font-medium text-purple-950"
            >
              Service Category
            </label>
            <select
              id="service-category"
              name="category"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value as ServiceCategory | "");
                setErrors((prev) => ({ ...prev, category: undefined }));
              }}
              className={inputClassName}
            >
              <option value="">Select a category</option>
              {SERVICE_CATEGORIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {errors.category ? (
              <p className="mt-2 text-xs text-rose-600">{errors.category}</p>
            ) : null}
          </div>
        </div>

        <div>
          <label
            htmlFor="service-description"
            className="text-sm font-medium text-purple-950"
          >
            Description
          </label>
          <textarea
            id="service-description"
            name="description"
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              setErrors((prev) => ({ ...prev, description: undefined }));
            }}
            className={textareaClassName}
            placeholder="Describe the service..."
          />
          {errors.description ? (
            <p className="mt-2 text-xs text-rose-600">{errors.description}</p>
          ) : null}
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div>
            <label
              htmlFor="service-price"
              className="text-sm font-medium text-purple-950"
            >
              Price
            </label>
            <input
              id="service-price"
              name="price"
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(event) => {
                setPrice(event.target.value);
                setErrors((prev) => ({ ...prev, price: undefined }));
              }}
              className={inputClassName}
              placeholder="0.00"
            />
            {errors.price ? (
              <p className="mt-2 text-xs text-rose-600">{errors.price}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="service-duration"
              className="text-sm font-medium text-purple-950"
            >
              Estimated Duration (minutes)
            </label>
            <input
              id="service-duration"
              name="duration"
              type="number"
              min="1"
              step="1"
              value={duration}
              onChange={(event) => {
                setDuration(event.target.value);
                setErrors((prev) => ({ ...prev, duration: undefined }));
              }}
              className={inputClassName}
              placeholder="e.g. 45"
            />
            {errors.duration ? (
              <p className="mt-2 text-xs text-rose-600">{errors.duration}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="service-status"
              className="text-sm font-medium text-purple-950"
            >
              Service Status
            </label>
            <select
              id="service-status"
              name="status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as ServiceStatus);
                setErrors((prev) => ({ ...prev, status: undefined }));
              }}
              className={inputClassName}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
            {errors.status ? (
              <p className="mt-2 text-xs text-rose-600">{errors.status}</p>
            ) : null}
          </div>
        </div>

        <div>
          <label
            htmlFor="service-image"
            className="flex items-center gap-2 text-sm font-medium text-purple-950"
          >
            <ImageUp className="size-4 text-purple-600" />
            Service Image
          </label>
          <input
            id="service-image"
            name="imageFile"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleImageChange}
            className="mt-2 block w-full rounded-xl border border-purple-200 bg-[#fdfbff] px-3.5 py-2.5 text-sm text-purple-950 file:mr-3 file:rounded-full file:border-0 file:bg-purple-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-purple-800 hover:file:bg-purple-200"
          />
          <p className="mt-1.5 text-xs text-purple-500">
            Upload a service image (JPG, PNG, WEBP, or GIF, max 5 MB).
            {isEditing && service?.image && !imageFile
              ? " Leave empty to keep the current image."
              : ""}
          </p>
          {imagePreview ? (
            <div className="mt-3 overflow-hidden rounded-xl border border-purple-100 bg-purple-50/40 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imagePreview}
                alt={serviceName || "Service preview"}
                className="h-40 w-full rounded-lg object-cover"
              />
            </div>
          ) : null}
          {errors.image ? (
            <p className="mt-2 text-xs text-rose-600">{errors.image}</p>
          ) : null}
        </div>

        {success ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-700"
          >
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            {success}
          </div>
        ) : null}

        {Object.keys(errors).length > 0 && !success ? (
          <div
            role="alert"
            aria-live="polite"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
            Please review the form fields and try again.
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2 border-t border-purple-100 pt-5">
          <Button
            type="submit"
            disabled={isSubmitting}
            className="rounded-full bg-purple-900 px-6 text-white hover:bg-purple-800"
          >
            {isSubmitting
              ? isEditing
                ? "Updating Service..."
                : "Adding Service..."
              : isEditing
                ? "Update Service"
                : "Add Service"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            onClick={resetForm}
            disabled={isSubmitting}
          >
            Reset
          </Button>
        </div>
      </form>
    </div>
  );
}
