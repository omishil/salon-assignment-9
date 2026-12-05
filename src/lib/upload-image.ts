export async function uploadImage(file: File): Promise<string> {
  const apiBase = (
    process.env.NEXT_PUBLIC_SALON_API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://localhost:5000"
  ).replace(/\/$/, "");

  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(`${apiBase}/upload-image`, {
    method: "POST",
    body: formData,
  });

  const data = (await response.json().catch(() => null)) as
    | { success?: boolean; imageUrl?: string; message?: string }
    | null;

  if (!response.ok || !data?.success || !data.imageUrl) {
    throw new Error(data?.message || "Image upload failed.");
  }

  return data.imageUrl;
}
