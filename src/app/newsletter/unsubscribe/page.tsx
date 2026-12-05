import type { Metadata } from "next";
import { NewsletterUnsubscribeCard } from "@/components/portfolio/newsletter-unsubscribe-card";

export const metadata: Metadata = {
  title: "Unsubscribe",
  robots: { index: false, follow: false },
};

interface UnsubscribePageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function NewsletterUnsubscribePage({ searchParams }: UnsubscribePageProps) {
  const { token } = await searchParams;
  return <NewsletterUnsubscribeCard token={token} />;
}
