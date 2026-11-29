import { supabase } from "@/lib/supabase";
import type { OrderStatus } from "../types/types";

interface getOrderStatusesProps {
	data: OrderStatus[];
	count: number | null;
}

export async function getOrderStatuses(): Promise<getOrderStatusesProps> {
	const { data, count, error } = await supabase
		.from("order_statuses")
		.select("*", { count: "exact" })
		.order("sort_order", { ascending: true });

	if (error) {
		throw new Error("Error when fetching order statuses");
	}

	return { data, count };
}
