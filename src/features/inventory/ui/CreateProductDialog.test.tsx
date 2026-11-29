import { createTestQueryClient } from "@/lib/utils";
import { QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CreateProductDialog from "./CreateProductDialog";
import { useState } from "react";
import type { Category } from "../types/types";
import { useCreateProduct } from "../hooks/useProducts";

vi.mock("../hooks/useProducts");

vi.mock("../hooks/useCategories", () => ({
	useGetCategories: vi.fn(() => ({
		categories: [
			{ id: "1", name: "test1", description: "test2D", created_at: "1" },
			{ id: "2", name: "test2", description: "test2D", created_at: "1" },
			{ id: "3", name: "test3", description: "test3D", created_at: "1" },
		] as Category[],
	})),
}));

describe("CreateProductDialog", () => {
	let mockMutate: ReturnType<typeof vi.fn>;
	let testQueryClient: ReturnType<typeof createTestQueryClient>;
	let user: ReturnType<typeof userEvent.setup>;

	afterEach(() => {
		cleanup();
	});

	beforeEach(() => {
		mockMutate = vi.fn();
		testQueryClient = createTestQueryClient();
		user = userEvent.setup();

		vi.mocked(useCreateProduct).mockReturnValue({
			mutate: mockMutate, 
			isPending: false,
			isError: false,
			error: null,
		} as unknown as ReturnType<typeof useCreateProduct>);
	});

	it("opens when open prop is true", () => {
		render(
			<QueryClientProvider client={testQueryClient}>
				<CreateProductDialog title="test" open={true} />
			</QueryClientProvider>,
		);

		expect(screen.getByRole("dialog")).toBeInTheDocument();
	});

	it("calls onOpenChange with false when cancel button is clicked", async () => {
		const Wrapper = () => {
			const [open, setOpen] = useState(true);
			return (
				<QueryClientProvider client={testQueryClient}>
					<CreateProductDialog
						title="test"
						open={open}
						onOpenChange={setOpen}
					></CreateProductDialog>
				</QueryClientProvider>
			);
		};

		render(<Wrapper></Wrapper>);

		await user.click(screen.getByRole("button", { name: /Cancel/i }));
		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	});

	it("renders with the provided title", () => {
		const title = "   Test Title 123 @    ";
		render(
			<QueryClientProvider client={testQueryClient}>
				<CreateProductDialog title={title} open={true}></CreateProductDialog>
			</QueryClientProvider>,
		);

		expect(screen.getByText("Test Title 123 @")).toBeInTheDocument();
	});

	it("shows name, SKU, Price, Stock Level, Categories fields", () => {
		render(
			<QueryClientProvider client={testQueryClient}>
				<CreateProductDialog title={"Test"} open={true}></CreateProductDialog>
			</QueryClientProvider>,
		);

		expect(screen.getByRole("textbox", { name: /name/i })).toBeInTheDocument();
		expect(screen.getByRole("textbox", { name: /SKU/i })).toBeInTheDocument();
		expect(screen.getByRole("spinbutton", { name: /Price/i })).toBeInTheDocument();
		expect(screen.getByRole("spinbutton", { name: /Stock Level/i })).toBeInTheDocument();
		expect(screen.getByRole("combobox", { name: /Categories/i })).toBeInTheDocument();
	});

	it("blocks submission and marks required inputs invalid when fields are empty", async () => {
		render(
			<QueryClientProvider client={testQueryClient}>
				<CreateProductDialog title={"Test"} open={true}></CreateProductDialog>
			</QueryClientProvider>,
		);

		await user.click(screen.getByRole("button", { name: "Create Product" }));

		expect(mockMutate).not.toHaveBeenCalled();
		expect(screen.getByLabelText("Name")).toBeInvalid();
		expect(screen.getByLabelText("SKU")).toBeInvalid();
		expect(screen.getByLabelText("Price")).toBeInvalid();
		expect(screen.getByLabelText("Stock Level")).toBeInvalid();
	});

	it("creates a new product with the provided information and closes on success", async () => {
		const onOpenChange = vi.fn();

		mockMutate.mockImplementation((_variables, options) => {
			options?.onSuccess?.();
		});

		render(
			<QueryClientProvider client={testQueryClient}>
				<CreateProductDialog
					title={"Test"}
					onOpenChange={onOpenChange}
					open={true}
				></CreateProductDialog>
			</QueryClientProvider>,
		);

		const name = screen.getByLabelText("Name");
		const sku = screen.getByLabelText("SKU");
		const price = screen.getByLabelText("Price");
		const stock = screen.getByLabelText("Stock Level");

		await user.type(name, "Name");
		await user.type(sku, "SKU");
		await user.type(price, "20");
		await user.type(stock, "10");

		const submitBtn = screen.getByRole("button", { name: /Create Product/i });
		await user.click(submitBtn);

		expect(mockMutate).toHaveBeenCalledWith(
			{
				name: "Name",
				sku: "SKU",
				price: 20,
				stock_level: 10,
				categories: [],
			},
			expect.objectContaining({ onSuccess: expect.any(Function) }),
		);
		expect(onOpenChange).toHaveBeenCalledWith(false);
	});

	it("displays create product errors", async () => {
		vi.mocked(useCreateProduct).mockReturnValue({
			mutate: mockMutate,
			error: new Error("Test Error"),
			isError: true,
			isPending: false,
		} as unknown as ReturnType<typeof useCreateProduct>);

		render(
			<QueryClientProvider client={testQueryClient}>
				<CreateProductDialog title="Test" open={true} />
			</QueryClientProvider>,
		);

		expect(screen.getByText("Error: Test Error")).toBeInTheDocument();
	});
});
