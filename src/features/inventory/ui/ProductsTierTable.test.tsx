import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, test, vi } from "vitest";
import ProductsTierTable from "./ProductsTierTable";
import { useGetTopSellingProducts } from "../hooks/useProducts";
import type { TopSellingProduct } from "../types/types";
import { userEvent } from '@testing-library/user-event';

vi.mock("../hooks/useProducts", () => ({
	useGetTopSellingProducts: vi.fn(() => ({ topSellingProducts: [], isPending: true })),
}));

const makeProduct = (overrides: Partial<TopSellingProduct> = {}): TopSellingProduct => ({
	id: "p1",
	index: 1,
	sku: "SKU-1",
	price: 500,
	stock_level: 500,
	created_at: "",
	categories: [],
	name: "Mechanical Keyboard",
	total_revenue: 1500,
	order_count: 12,
	total_ordered: 12,
	...overrides,
});

describe("ProductsTierTable", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		cleanup()
	})

	it("shows loading rows while loading", () => {
		render(<ProductsTierTable></ProductsTierTable>);

		expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
		expect(screen.getAllByRole("row", { hidden: true })).toHaveLength(6);
	});

	test("verifies that real product rows render with formatted currency and order counts", () => {
		vi.mocked(useGetTopSellingProducts).mockReturnValueOnce({
			topSellingProducts: [
				makeProduct(),
				makeProduct({ id: "2", name: "fake2", total_revenue: 100, order_count: 25 }),
			],
			isPending: false,
			isPlaceholderData: false,
		} as ReturnType<typeof useGetTopSellingProducts>);

		render(<ProductsTierTable />);

		// Row 1
		expect(screen.getByText("Mechanical Keyboard")).toBeInTheDocument();
		expect(screen.getByText(/1,500/)).toBeInTheDocument();
		expect(screen.getByText("12")).toBeInTheDocument();

		// Row 2
		expect(screen.getByText("fake2")).toBeInTheDocument();
		expect(screen.getByText(/100/)).toBeInTheDocument();
		expect(screen.getByText("25")).toBeInTheDocument();
	});

	it("applies the correct date filter when clicking date triggers", async () => {
		const user = userEvent.setup();
		render(<ProductsTierTable />);

		// 1. Defaults to 30 days on initial mount
		expect(useGetTopSellingProducts).toHaveBeenLastCalledWith({
			amount: 5,
			daysBack: 30,
		});

		// 2. Clicking "3 months" updates daysBack to 90
		await user.click(screen.getByRole("button", { name: "3 months" }));
		expect(useGetTopSellingProducts).toHaveBeenLastCalledWith({
			amount: 5,
			daysBack: 90,
		});

		// 3. Clicking "1 year" updates daysBack to 360
		await user.click(screen.getByRole("button", { name: "1 year" }));
		expect(useGetTopSellingProducts).toHaveBeenLastCalledWith({
			amount: 5,
			daysBack: 360,
		});
	});
});
