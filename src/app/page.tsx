import { Suspense } from "react";
import { connection } from "next/server";

import Banner from "@/components/home/Banner";
import FeaturedServices from "@/components/home/featured-services";
import HomeSectionsSkeleton from "@/components/home/home-sections-skeleton";
import ServiceCategories from "@/components/home/service-categories";
import WhySalonBook from "@/components/home/why-salonbook";
import { SERVICE_CATEGORIES } from "@/lib/service-categories";
import type { Service } from "@/components/services/service-card";

const API_URL = process.env.SALON_API_URL ?? "http://localhost:5000";

async function HomeSections() {
  await connection();

  let services: Service[] = [];

  try {
    const response = await fetch(`${API_URL}/services?status=Active`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Request failed with ${response.status}`);
    }

    const payload = (await response.json()) as { data: Service[] };
    services = payload.data ?? [];
  } catch {
    services = [];
  }

  const categoryCounts = services.reduce<Record<string, number>>(
    (counts, service) => {
      counts[service.category] = (counts[service.category] ?? 0) + 1;
      return counts;
    },
    {},
  );

  const categories = [
    ...SERVICE_CATEGORIES.map((name) => ({
      name,
      count: categoryCounts[name] ?? 0,
    })),
    ...Object.entries(categoryCounts)
      .filter(
        ([name]) => !(SERVICE_CATEGORIES as readonly string[]).includes(name),
      )
      .map(([name, count]) => ({ name, count })),
  ];

  return (
    <>
      {services.length > 0 ? (
        <FeaturedServices services={services.slice(0, 6)} />
      ) : null}
      <ServiceCategories categories={categories} />
      <WhySalonBook
        serviceCount={services.length}
        categoryCount={categories.length}
      />
    </>
  );
}

export default function Home() {
  return (
    <main className="flex-1">
      <Banner />
      <Suspense fallback={<HomeSectionsSkeleton />}>
        <HomeSections />
      </Suspense>
    </main>
  );
}
