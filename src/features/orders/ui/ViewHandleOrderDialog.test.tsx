import { createTestQueryClient } from "@/lib/utils";
import { QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useGetOrder } from "../hooks/useOrders";
import { useOrderStatuses, useUpdateOrderStatus } from "../hooks/useOrderStatuses";
import type { Order, OrderItem, OrderStatus } from "../types/types";
import ViewHandleOrderDialog from "./ViewHandleOrderDialog";

vi.mock("../hooks/useOrders");
vi.mock("../hooks/useOrderStatuses");
vi.mock("./OrderItemsTable", () => ({
	OrderItemsTable: ({ orderId }: { orderId: string }) => (
		<div data-testid="order-items-table">Items for {orderId}</div>
	),
}));

const propOrderItem = {
	id: "item1",
	order_id: "ord1",
	product_id: "pro1",
	name: "item1",
	quantity: 1,
	unit_price: 100,
} as OrderItem;

const propOrder = {
	id: "ord1",
	customer_name: "customer1",
	status: "Pending",
	total_amount: 100,
	order_items: [propOrderItem],
} as Order;

const propOrderStatuses = [
	{ id: "Cancelled" },
	{ id: "Delivered" },
	{ id: "Pending" },
] as OrderStatus[];

describe("ViewHandleOrderDialog", () => {
	let user: ReturnType<typeof userEvent.setup>;
	let testQueryClient: ReturnType<typeof createTestQueryClient>;
	let mockUpdateStatus: ReturnType<typeof vi.fn>;

	afterEach(() => {
		cleanup();
	});

	beforeEach(() => {
		user = userEvent.setup();
		testQueryClient = createTestQueryClient();
		mockUpdateStatus = vi.fn();

		vi.mocked(useGetOrder).mockReturnValue({
			order: propOrder,
			isPending: false,
		} as ReturnType<typeof useGetOrder>);

		vi.mocked(useOrderStatuses).mockReturnValue({
			orderStatuses: [{ id: "Pending" }, { id: "Completed" }] as OrderStatus[],
			isPending: false,
			isError: false,
		} as ReturnType<typeof useOrderStatuses>);

		vi.mocked(useUpdateOrderStatus).mockReturnValue({
			mutate: mockUpdateStatus,
			isPending: false,
			isError: false,
		} as unknown as ReturnType<typeof useUpdateOrderStatus>);
	});

	it("mounts dialog with the order when open prop is true, and unmounts when it is false", () => {
		const { rerender } = render(
			<QueryClientProvider client={testQueryClient}>
				<ViewHandleOrderDialog orderId="ord1" open={true} onOpenChange={() => {}} />
			</QueryClientProvider>,
		);

		expect(screen.getByRole("dialog")).toBeInTheDocument();
		expect(screen.getByRole("definition", { name: "Customer Name" })).toHaveTextContent(
			"customer1",
		);
		expect(screen.getByRole("combobox", { name: "Status" })).toHaveTextContent("Pending");
		expect(screen.getByRole("group", { name: "Ordered Products" })).toHaveTextContent(
			"Items for ord1",
		);

		rerender(
			<QueryClientProvider client={testQueryClient}>
				<ViewHandleOrderDialog orderId="ord1" open={false} onOpenChange={() => {}} />
			</QueryClientProvider>,
		);

		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	});

	it("calls onOpenChange(false) when close buttons are clicked", async () => {
		const onOpenChange = vi.fn();

		render(
			<QueryClientProvider client={testQueryClient}>
				<ViewHandleOrderDialog orderId="ord1" open={true} onOpenChange={onOpenChange} />
			</QueryClientProvider>,
		);

		const footerCloseBtn = screen.getByText("Close", { selector: "button" });

		await user.click(footerCloseBtn);

		expect(onOpenChange).toHaveBeenCalledWith(false);
		expect(onOpenChange).toHaveBeenCalledOnce();
	});

	it("changes the order's status when user selects a different one and clicks Save", async () => {
		vi.mocked(useOrderStatuses).mockReturnValue({
			orderStatuses: propOrderStatuses,
			isError: false,
			isPending: false,
		} as ReturnType<typeof useOrderStatuses>);

		render(
			<QueryClientProvider client={testQueryClient}>
				<ViewHandleOrderDialog orderId="ord1" open={true} onOpenChange={() => {}} />
			</QueryClientProvider>,
		);

		const select = screen.getByRole("combobox", { name: "Status" });
		expect(screen.queryByRole("button", { name: /save/i })).not.toBeInTheDocument();

		// Open dropdown first, then query options
		await user.click(select);

		const cancelled = await screen.findByRole("option", { name: "Cancelled" });
		const delivered = screen.getByRole("option", { name: "Delivered" });
		const pending = screen.getByRole("option", { name: "Pending" });

        expect(select).toHaveAttribute("aria-expanded", "true");
        expect(screen.queryByRole("listbox")).toBeInTheDocument();

		expect(pending).toHaveAttribute("aria-selected", "true");
		expect(cancelled).toHaveAttribute("aria-selected", "false");
		expect(delivered).toHaveAttribute("aria-selected", "false");

		// Select new status to update and trigger text and reveals save button
		await user.click(cancelled);
		expect(select).toHaveTextContent("Cancelled");
		expect(mockUpdateStatus).not.toHaveBeenCalled();

        expect(select).toHaveAttribute("aria-expanded", "false");
		expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

		// Click Save to trigger update
		await user.click(screen.getByRole("button", { name: /save/i }));
		expect(mockUpdateStatus).toHaveBeenCalledOnce();
		expect(mockUpdateStatus).toHaveBeenCalledWith({
			orderId: "ord1",
			newStatus: "Cancelled",
		});
	});
});
