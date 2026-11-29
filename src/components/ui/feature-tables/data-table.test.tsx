import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DataTable, type DataTableColumn } from "./data-table";
import type { Category } from "@/features/inventory/types/types";

describe("data-table", () => {
	afterEach(() => {
		cleanup();
	});

	const emptyCategories: Category[] = [];

	const testCategories: Category[] = [
		{ id: "1", name: "name1", description: "1", created_at: "1" },
		{ id: "2", name: "name2", description: "2", created_at: "2" },
		{ id: "3", name: "name3", description: "3", created_at: "3" },
		{ id: "4", name: "name4", description: "4", created_at: "4" },
	];

	const testCategories2: Category[] = [
		{ id: "5", name: "name5", description: "5", created_at: "5" },
		{ id: "6", name: "name6", description: "6", created_at: "6" },
	];

	const testColumns: DataTableColumn<Category>[] = [
		{ key: "id", label: "Id" },
		{ key: "name", label: "Name" },
		{ key: "description", label: "Description" },
		{ key: "created_at", label: "Created At" },
	];

	it("renders normally when provided with enough props", () => {
		render(<DataTable data={testCategories} columns={testColumns} rowKey={"id"}></DataTable>);
		expect(screen.getAllByRole("row")).toHaveLength(5); // Includes the header
		expect(screen.getByText("name1")).toBeInTheDocument();
		expect(screen.getByText("name2")).toBeInTheDocument();
		expect(screen.getByText("name3")).toBeInTheDocument();
		expect(screen.getByText("name4")).toBeInTheDocument();
	});

	it("renders empty state when provided with empty data", () => {
		render(<DataTable data={emptyCategories} rowKey={"id"} columns={testColumns}></DataTable>);
		expect(screen.queryByRole("table")).not.toBeInTheDocument();
		expect(screen.getByText("No results found.")).toBeInTheDocument();
	});

	it("renders rows after waiting for initial data", () => {
		const { rerender } = render(
			<DataTable
				data={emptyCategories}
				rowKey={"id"}
				columns={testColumns}
				isLoading={true}
				// loadingRowCount={10} - DEFAULT
			></DataTable>,
		);
		expect(screen.getAllByRole("row", { hidden: true })).toHaveLength(11); // Includes Header
		expect(screen.getByRole("table")).toHaveAttribute("aria-busy");

		// Test if it renders data after loading
		rerender(
			<DataTable
				data={testCategories}
				rowKey={"id"}
				columns={testColumns}
				isLoading={false}
				// loadingRowCount={10} - DEFAULT
			></DataTable>,
		);
		expect(screen.getAllByRole("row")).toHaveLength(5);
		expect(screen.getByRole("table")).not.toHaveAttribute("aria-busy");
	});

	it("does not render loading rows when waiting for initial data with loadingRowCount set to 0", () => {
		render(
			<DataTable
				data={emptyCategories}
				rowKey={"id"}
				columns={testColumns}
				isLoading={true}
				loadingRowCount={0}
			></DataTable>,
		);
		expect(screen.getAllByRole("row", { hidden: true })).toHaveLength(1); // Includes Header
		expect(screen.getByRole("table")).toHaveAttribute("aria-busy");
	});

	it("render loading rows when waiting for initial data with loadingRowCount set to a custom value", () => {
		render(
			<DataTable
				data={emptyCategories}
				rowKey={"id"}
				columns={testColumns}
				isLoading={true}
				loadingRowCount={3}
			></DataTable>,
		);
		expect(screen.getAllByRole("row", { hidden: true })).toHaveLength(4); // Includes Header
		expect(screen.getByRole("table")).toHaveAttribute("aria-busy");
	});

	it("renders loading indicator when request for another data", () => {
		const { rerender } = render(
			<DataTable
				data={testCategories} // Data already in table
				isLoading={true}
				rowKey={"id"}
				columns={testColumns}
			></DataTable>,
		);

		expect(screen.getAllByRole("row")).toHaveLength(5); // Includes Header AND the initial data

        // Verifies loading state change
		expect(screen.getByRole("table")).toHaveAttribute("aria-busy");
		expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
        expect(screen.getByRole("status", { name: "Loading" })).not.toBeEmptyDOMElement();

		rerender(
			<DataTable
				data={testCategories2}
				isLoading={false}
				rowKey={"id"}
				columns={testColumns}
			></DataTable>,
		);

        // Verifies new data
        expect(screen.getByText("name5")).toBeInTheDocument();
		expect(screen.getByText("name6")).toBeInTheDocument();
		expect(screen.getAllByRole("row")).toHaveLength(3); // Includes Header AND the initial data

        // Verifies loading state change
		expect(screen.getByRole("table")).not.toHaveAttribute("aria-busy");
		expect(screen.queryByRole("status", { name: "Loading" })).not.toBeInTheDocument();
	});
});
