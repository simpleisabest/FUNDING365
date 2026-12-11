import type { Metadata } from "next";
import { CategoryHub, categoryMetadata } from "@/components/blog/category-hub";
import { requireCategory } from "@/lib/blog/categories";

const category = requireCategory("grant-eligibility");

export const metadata: Metadata = categoryMetadata(category);

export default function DirectoryPage() {
  return <CategoryHub category={category} />;
}
