export default async function SuccessPage({
  searchParams,
}: PageProps<"/success">) {
  const { canceled } = await searchParams;

  if (canceled) {
    console.log(
      "Order canceled -- continue to shop around and check out when you're ready.",
    );
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-16 text-center">
      <h1 className="text-2xl font-semibold text-purple-950">
        {canceled ? "Payment canceled" : "Payment successful"}
      </h1>
      <p className="text-sm text-purple-700">
        {canceled
          ? "No charge was made. You can try again whenever you're ready."
          : "Your payment was completed successfully."}
      </p>
    </main>
  );
}
