import { useGetProfileByEmail } from "@/features/authentication/hooks/useProfiles";
import { getProductsBySku } from "@/features/inventory/api/getProducts";
import type { Product } from "@/features/inventory/types/types";
import { createTestQueryClient } from "@/lib/utils";
import { QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCreateOrder } from "../hooks/useOrders";
import type { CreateOrderItemType } from "../types/types";
import CreateOrderDialog from "./CreateOrderDialog";
import { Toaster } from "@/components/ui/atoms/toast";

vi.mock("@/features/authentication/hooks/useProfiles");
vi.mock("../hooks/useOrders");
vi.mock("@/features/inventory/api/getProducts");
vi.mock("@/hooks/use-debounce", () => ({
	useDebounce: vi.fn(({ value }) => value),
}));

const mockProducts = [
	{ id: "pro1", name: "name_pro1", sku: "sku_pro1", price: 100 },
	{ id: "pro2", name: "name_pro2", sku: "sku_pro2", price: 200 },
	{ id: "pro3", name: "name_pro3", sku: "sku_pro3", price: 300 },
] as Product[];

const mockProfile = { id: "1", email: "johnmail@mail.com", full_name: "John Doe" };

describe("CreateOrderDialog", () => {
	let user: ReturnType<typeof userEvent.setup>;
	let testQueryClient: ReturnType<typeof createTestQueryClient>;
	let mockCreateOrder: ReturnType<typeof vi.fn>;

	// For table-related tests
	const addItem = async (sku?: string, qty?: string) => {
		const skuInput = screen.getByLabelText(/sku/i);
		const qtyInput = screen.getByLabelText(/qty/i);

		if (sku !== undefined) {
			await user.clear(skuInput);
			await user.type(skuInput, sku);
		}
		if (qty !== undefined) {
			await user.clear(qtyInput);
			await user.type(qtyInput, qty);
		}

		await user.click(screen.getByRole("button", { name: /add order item/i }));
	};

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	beforeEach(() => {
		user = userEvent.setup();
		testQueryClient = createTestQueryClient();
		mockCreateOrder = vi.fn();

		vi.mocked(useGetProfileByEmail).mockImplementation(({ email, enabled }) => {
			if (!enabled) {
				return {
					profile: undefined,
					isFetching: false,
					isError: false,
					error: null,
				} as unknown as ReturnType<typeof useGetProfileByEmail>;
			}

			if (email === "johnmail@mail.com") {
				return {
					profile: mockProfile,
					isFetching: false,
					isError: false,
					error: null,
				} as unknown as ReturnType<typeof useGetProfileByEmail>;
			}

			return {
				profile: undefined,
				isFetching: false,
				isError: true,
				error: new Error("No user found with this email"),
			} as unknown as ReturnType<typeof useGetProfileByEmail>;
		});

		vi.mocked(getProductsBySku).mockImplementation(({ sku }) => {
			const found = mockProducts.find((p) => p.sku === sku);

			if (found) return found as unknown as ReturnType<typeof getProductsBySku>;
			else return null as unknown as ReturnType<typeof getProductsBySku>;
		});

		vi.mocked(useCreateOrder).mockReturnValue({
			createOrder: mockCreateOrder,
			isPending: false,
		} as unknown as ReturnType<typeof useCreateOrder>);
	});

	it("renders normally when open prop is true, and closes when it is false", () => {
		const { rerender } = render(
			<QueryClientProvider client={testQueryClient}>
				<CreateOrderDialog open={true} onOpenChange={() => {}}></CreateOrderDialog>
			</QueryClientProvider>,
		);

		expect(screen.getByRole("dialog")).toBeInTheDocument();

		// Inputs
		screen.getByLabelText(/user email/i);
		screen.getByLabelText(/customer name/i);
		screen.getByLabelText(/sku/i);

		const qty = screen.getByLabelText(/qty/i);
		const orderItemsList = screen.getByRole("group", { name: /order items list/i });

		expect(qty).toHaveValue(1);
		expect(orderItemsList).toHaveTextContent(/no order items added yet/i);
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();

		// Buttons
		screen.getByRole("button", { name: /add order item/i });
		screen.getByRole("button", { name: /submit/i });
		screen.getByRole("button", { name: /cancel/i });

		rerender(
			<QueryClientProvider client={testQueryClient}>
				<CreateOrderDialog open={false} onOpenChange={() => {}}></CreateOrderDialog>
			</QueryClientProvider>,
		);

		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	});

	it("it calls onOpenChange with false when prompted to close", async () => {
		const onOpenChange = vi.fn();

		render(
			<QueryClientProvider client={testQueryClient}>
				<CreateOrderDialog open={true} onOpenChange={onOpenChange}></CreateOrderDialog>
			</QueryClientProvider>,
		);

		const closeBtn = screen.getByRole("button", { name: /cancel/i });

		await user.click(closeBtn);

		expect(onOpenChange).toHaveBeenCalledWith(false);
		expect(onOpenChange).toHaveBeenCalledOnce();
	});

	it("shows loading state while fetching profile and resolves when found", async () => {
		// Start in the pending/fetching state
		vi.mocked(useGetProfileByEmail).mockReturnValue({
			profile: undefined,
			isFetching: true,
			isError: false,
			error: null,
		} as unknown as ReturnType<typeof useGetProfileByEmail>);

		const { rerender } = render(
			<QueryClientProvider client={testQueryClient}>
				<CreateOrderDialog open={true} onOpenChange={() => {}} />
			</QueryClientProvider>,
		);

		const email = screen.getByLabelText(/user email/i);
		await user.type(email, "johnmail@mail.com");

		// Assert pending UI state
		expect(email).toHaveAttribute("aria-busy", "true");
		expect(email).not.toHaveAccessibleDescription();

		// Simulate the query finishing with a found profile
		vi.mocked(useGetProfileByEmail).mockReturnValue({
			profile: { id: "1", email: "johnmail@mail.com", full_name: "John Doe" },
			isFetching: false,
			isError: false,
			error: null,
		} as unknown as ReturnType<typeof useGetProfileByEmail>);

		rerender(
			<QueryClientProvider client={testQueryClient}>
				<CreateOrderDialog open={true} onOpenChange={() => {}} />
			</QueryClientProvider>,
		);

		// Assert resolved UI state
		expect(email).toHaveAttribute("aria-busy", "false");
		expect(email).not.toBeInvalid();
		expect(email).toHaveAccessibleDescription(/email found: john doe/i);
	});

	it("shows error when fetching profile fails", async () => {
		const { rerender } = render(
			<QueryClientProvider client={testQueryClient}>
				<CreateOrderDialog open={true} onOpenChange={() => {}} />
			</QueryClientProvider>,
		);

		const email = screen.getByLabelText(/user email/i);
		await user.type(email, "doesnotexist@mail.com");

		rerender(
			<QueryClientProvider client={testQueryClient}>
				<CreateOrderDialog open={true} onOpenChange={() => {}} />
			</QueryClientProvider>,
		);

		expect(email).toBeInvalid();
		expect(email).toHaveAttribute("aria-busy", "false");
		expect(email).toHaveAccessibleDescription("No user found with this email");
	});

	it("renders order item table when successfully adding an order item with provided information", async () => {
		render(
			<QueryClientProvider client={testQueryClient}>
				<CreateOrderDialog open={true} onOpenChange={() => {}} />
			</QueryClientProvider>,
		);

		const getTable = () => screen.getByRole("table");

		// Prevent adding item when info isn't provided
		await addItem();
		expect(screen.queryByRole("table")).not.toBeInTheDocument();
		expect(screen.getByRole("alert")).toBeInTheDocument();

		// Add 1 order item (findByRole waits for async SKU fetch to mount the table)
		await addItem("sku_pro1", "2");
		getTable();

		expect(within(getTable()).getAllByRole("row").slice(1)).toHaveLength(1);
		expect(within(getTable()).getByRole("row", { name: /name_pro1/ })).toBeInTheDocument();
		expect(within(getTable()).getByRole("row", { name: /2/ })).toBeInTheDocument();

		// Add more items
		await addItem("sku_pro2", "3");
		await addItem("sku_pro3", "4");

		expect(within(getTable()).getAllByRole("row").slice(1)).toHaveLength(3);

		for (const pattern of [/name_pro1/, /name_pro2/, /name_pro3/]) {
			expect(within(getTable()).getByRole("row", { name: pattern })).toBeInTheDocument();
		}

		// Displays correct total price (also means displaying correct quantity)
		expect(screen.getByRole("definition", { name: /total price/i })).toHaveTextContent("2000");
	});

	it("removes the added order item when prompted", async () => {
		render(
			<QueryClientProvider client={testQueryClient}>
				<CreateOrderDialog open={true} onOpenChange={() => {}} />
			</QueryClientProvider>,
		);

		const getTable = () => screen.getByRole("table");

		// Add items
		await addItem("sku_pro1", "2");
		await addItem("sku_pro2", "3");
		await addItem("sku_pro3", "4");

		// Check if order items are correctly removed when prompted
		const removeBtns = screen.getAllByRole("button", { name: /remove order item/i });

		await user.click(removeBtns[0]);
		await user.click(removeBtns[2]);

		expect(within(getTable()).queryByRole("row", { name: /pro1/ })).not.toBeInTheDocument();
		expect(within(getTable()).getByRole("row", { name: /pro2/ })).toBeInTheDocument();
		expect(within(getTable()).queryByRole("row", { name: /pro3/ })).not.toBeInTheDocument();
	});

	it("makes a new order with the provided email, customer name and order items", async () => {
		// Mocks createOrder to be in pending state
		vi.mocked(useCreateOrder).mockReturnValue({
			createOrder: mockCreateOrder,
			isPending: true,
		} as unknown as ReturnType<typeof useCreateOrder>);

		const { rerender } = render(
			<QueryClientProvider client={testQueryClient}>
				<CreateOrderDialog open={true} onOpenChange={() => {}} />
			</QueryClientProvider>,
		);

		const email = screen.getByLabelText(/user email/i);
		const name = screen.getByLabelText(/customer name/i);

		// Makes Saving Button (initially Submit button) busy and disabled
		const savingBtn = screen.getByRole("button", { name: /saving/i });
		expect(savingBtn).toHaveAttribute("aria-busy", "true");
		expect(savingBtn).toBeDisabled();

		// Mocks createOrder to NOT be in pending state
		vi.mocked(useCreateOrder).mockReturnValue({
			createOrder: mockCreateOrder,
			isPending: false,
		} as unknown as ReturnType<typeof useCreateOrder>);

		rerender(
			<QueryClientProvider client={testQueryClient}>
				<CreateOrderDialog open={true} onOpenChange={() => {}} />
			</QueryClientProvider>,
		);

		// User types in information and add order items
		await user.type(email, mockProfile.email);
		await user.type(name, mockProfile.full_name);

		await addItem("sku_pro1", "2");
		await addItem("sku_pro2", "3");
		await addItem("sku_pro3", "4");

		const submitBtn = screen.getByRole("button", { name: /submit/i });
		expect(submitBtn).toHaveAttribute("aria-busy", "false"); // Submit button must not be busy

		await user.click(submitBtn);

		// Runs createOrder
		expect(mockCreateOrder).toHaveBeenCalledWith(
			expect.objectContaining({
				customer_name: mockProfile.full_name,
				customer_id: mockProfile.id,
				status: "Pending",
				orderItems: [
					{
						product_id: "pro1",
						name: "name_pro1",
						quantity: 2,
						unit_price: 100,
					},
					{
						product_id: "pro2",
						name: "name_pro2",
						quantity: 3,
						unit_price: 200,
					},
					{
						product_id: "pro3",
						name: "name_pro3",
						quantity: 4,
						unit_price: 300,
					},
				] satisfies CreateOrderItemType[],
			}),
			expect.anything(),
		);
	});

	it("shows a success toast when an order is created", async () => {
		mockCreateOrder.mockImplementation((_payload, options) => {
			options?.onSuccess?.();
		});

		render(
			<QueryClientProvider client={testQueryClient}>
				<Toaster />
				<CreateOrderDialog open={true} onOpenChange={() => {}} />
			</QueryClientProvider>,
		);

		await user.type(screen.getByLabelText(/user email/i), "johnmail@mail.com");
		await user.type(screen.getByLabelText(/customer name/i), "John Doe");
		await addItem("sku_pro1", "2");

		await user.click(screen.getByRole("button", { name: /submit/i }));

		const toastDialog = await screen.findByRole("dialog", {
			name: /create order/i,
			description: /order created successfully!/i,
		});

		expect(toastDialog).toBeInTheDocument();
	});
});
