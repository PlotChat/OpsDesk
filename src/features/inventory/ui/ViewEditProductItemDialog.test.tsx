import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ViewEditProductItemDialog from "./ViewEditProductItemDialog";
import { useEditProduct, useGetProduct } from "../hooks/useProducts";
import type { Product } from "../types/types";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTestQueryClient } from "@/lib/utils";

vi.mock("../hooks/useProducts");

const propProduct = {
	id: "1",
	sku: "sku-1",
	name: "product 1",
	price: 100,
	stock_level: 100,
	created_at: "10/10/10",
	categories: [],
	category_name: "category",
} as Product;

describe("ViewEditProductItemDialog", () => {
	let mockMutate: ReturnType<typeof vi.fn>;
	let testQueryClient: ReturnType<typeof createTestQueryClient>;

	beforeEach(() => {
		testQueryClient = createTestQueryClient();

		vi.mocked(useGetProduct).mockImplementation(({ id }) => {
			if (id === "1") {
				return {
					data: propProduct,
					isPending: false,
					isError: false,
					error: null,
				} as ReturnType<typeof useGetProduct>;
			}

			return {
				data: undefined,
				isPending: false,
				isError: false,
				error: null,
			} as unknown as ReturnType<typeof useGetProduct>;
		});

		mockMutate = vi.fn();

		vi.mocked(useEditProduct).mockReturnValue({
			mutate: mockMutate,
			isPending: false,
		} as unknown as ReturnType<typeof useEditProduct>);
	});

	it("renders with open prop as true", () => {
		render(
			<QueryClientProvider client={testQueryClient}>
				<ViewEditProductItemDialog
					productId="1"
					title={"Test Dialog"}
					open={true}
					onOpenChange={() => {}}
				></ViewEditProductItemDialog>
				,
			</QueryClientProvider>,
		);

		expect(screen.getByRole("dialog")).toBeInTheDocument();
		expect(screen.getByText("Test Dialog")).toBeInTheDocument();
		expect(screen.getByRole("region", { name: "Id" })).toHaveTextContent("1");
	});
});
