import { Suspense } from "react";
import type { Metadata } from "next";
import { ReviewsContent } from "@/components/shop/reviews-content";

export const metadata: Metadata = {
  title: "Customer reviews | Gatistwam",
  description: "Read customer reviews of handmade Gatistwam cotton, canvas, and jute bags.",
  alternates: { canonical: "/reviews" },
};

export default function ReviewsPage() {
  return (
    <Suspense fallback={null}>
      <ReviewsContent />
    </Suspense>
  );
}
