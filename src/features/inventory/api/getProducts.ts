import { supabase } from "@/lib/supabase";
import type {
	Category,
	Product,
	ProductCategoryJunction,
	ProductFilterType,
	RawProduct,
	TopSellingProduct,
} from "../types/types";
import { calcTotalPages, formatTimeToDMY, getPageRange } from "@/lib/utils";
import type {
	FeatureTablePagesProps,
	FeatureTablePagesResponse,
} from "@/components/ui/feature-tables/types";

export async function getProductsPage({
	sortBy = { column: "created_at", isAscending: false },
	filterBy = { categories: [], minPrice: 0, maxPrice: Number.MAX_VALUE, search: "" },
	page,
	pageSize,
}: FeatureTablePagesProps<Product, ProductFilterType>): Promise<
	FeatureTablePagesResponse<Product>
> {
	const { from, to } = getPageRange(page, pageSize);

	// Conditionally apply the !inner join ONLY when we are filtering by categories.
	// This forces supabase to filter out the Products themselves, not just their nested categories.
	const hasCategoryFilters = filterBy?.categories?.length > 0;
	const selectQuery = hasCategoryFilters
		? "*, categories:product_categories!inner(categories!inner(id, name))"
		: "*, categories:product_categories(categories(id, name))";

	// Initialize the base query
	let query = supabase.from("products").select(selectQuery, { count: "exact" });

	// Filter by filterable columns
	if (filterBy) {
		const searchTerm =
			filterBy.search?.trim() ||
			(filterBy.name && filterBy.name === filterBy.sku ? filterBy.name.trim() : null);

		if (searchTerm) {
			query = query.or(`name.ilike.%${searchTerm}%,sku.ilike.%${searchTerm}%`);
		} else {
			if (filterBy.name) {
				query = query.ilike("name", `%${filterBy.name}%`);
			}
			if (filterBy.sku) {
				query = query.ilike("sku", `%${filterBy.sku}%`);
			}
		}

		if (hasCategoryFilters) {
			// Map the Category objects to an array of IDs
			const categoryIds = filterBy.categories.map((c) => c.id);

			// Use .in() to match products that have ANY of the selected category IDs
			// For AND operations it is more complex so im leaving this be
			query = query.in("categories.categories.id", categoryIds);
		}

		query = query.lte("price", filterBy.maxPrice);
		query = query.gte("price", filterBy.minPrice);
	}

	const sortColumn: string = sortBy.column;

	// Chain the sorting and pagination
	const { data, error, count } = await query
		.order(sortColumn, { ascending: sortBy.isAscending })
		.order("id", { ascending: true }) // Secondary sort to guarantee stable pagination
		.range(from, to);

	if (error) {
		throw new Error("Failed fetching products");
	}

	const formattedData: Product[] = (data ?? []).map(
		(product: RawProduct): Product => {
			// Unpacks categories from the data because its nested
			const flatCategories: Category[] =
				product?.categories?.map((pc) => pc.categories).filter((c): c is Category => c !== null) ||
				[];
			const categoryName = flatCategories.map((c) => c.name).join(", ");
			const createdDate = formatTimeToDMY(product.created_at);

			return {
				...product,
				categories: flatCategories,
				created_at: createdDate,
				category_name: categoryName || "Uncategorized",
			};
		},
	);

	const totalPages = calcTotalPages(count, pageSize);

	return { data: formattedData, error, count, totalPages };
}

export async function getProduct({ id }: { id: string }): Promise<Product> {
	const { data, error } = await supabase
		.from("products")
		.select("*, categories:product_categories(categories(id, name))")
		.eq("id", id)
		.single();

	if (error) {
		throw new Error("Failed fetching this product");
	}

	// Unpacks categories from the data because its nested */
	const flatCategories: Category[] =
		data?.categories
			?.map((pc: ProductCategoryJunction) => pc.categories)
			.filter((c: Category): c is Category => c !== null) || [];
	const categoryName = flatCategories.map((c) => c.name).join(", ");

	return {
		...data,
		categories: flatCategories,
		category_name: categoryName || "Uncategorized",
	};
}

export async function getProductsBySku({ sku }: { sku: string }): Promise<Product> {
	const { data, error } = await supabase.from("products").select("*").eq("sku", sku).maybeSingle();

	if (error) throw new Error("Failed fetching this product");

	if (!data) throw new Error("Product not found by provided SKU");

	return data;
}

export interface getTopSellingProductsProps {
	amount: number;
	daysBack: number;
}

export async function getTopSellingProducts({ amount, daysBack }: getTopSellingProductsProps): Promise<TopSellingProduct[]> {
	const { data, error } = await supabase
		.rpc("get_most_ordered_products", { days_back: daysBack })
		.range(0, amount - 1);

	if (error) {
		throw new Error("Error fetching top selling products");
	}

	if (!data) return [];

	const formattedData = data.map((d: TopSellingProduct) => ({
		...d,
		created_at: formatTimeToDMY(d.created_at.toString()),
	}));

	return formattedData;
}
