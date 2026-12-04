import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FeatureTablePagination } from "./feature-table-pagination";
import userEvent from "@testing-library/user-event";

describe("feature-table-pagination", () => {
	let user: ReturnType<typeof userEvent.setup>;

	beforeEach(() => {
		user = userEvent.setup();
	});

	afterEach(() => {
		cleanup();
	});

	it("renders pagination when provided with correct currentPage, totalPages and onPageChange", () => {
		render(
			<FeatureTablePagination
				totalPages={10}
				currentPage={4}
				onPageChange={() => {}}
			></FeatureTablePagination>,
		);

		const nav = screen.getByRole("navigation");
		expect(nav).toBeInTheDocument();

        // Test if 4 is seen as the current page and not 6
        expect(screen.getByRole("button", {name: "4"})).toHaveAttribute("aria-current", "page");
        expect(screen.getByRole("button", {name: "10"})).not.toHaveAttribute("aria-current", "page");

        // Test if 4 is disabled
        expect(screen.getByRole("button", {name: "4"})).toHaveAttribute("aria-disabled", "true");
	});

	it("runs onChange when user clicks pagination buttons", async () => {
		const onPageChange = vi.fn();

        // Renders to select middle page
		const { rerender } = render(
			<FeatureTablePagination
				totalPages={10}
				currentPage={5}
				onPageChange={onPageChange}
			></FeatureTablePagination>,
		);

		await user.click(screen.getByRole("button", { name: "10" }));
		expect(onPageChange).toHaveBeenCalledWith(10);

		await user.click(screen.getByRole("button", { name: "Go to previous page" }));
		expect(onPageChange).toHaveBeenCalledWith(4);

		await user.click(screen.getByRole("button", { name: "Go to next page" }));
		expect(onPageChange).toHaveBeenCalledWith(6);

        // Rerenders to select first page
		rerender(
			<FeatureTablePagination
				totalPages={10}
				currentPage={1}
				onPageChange={onPageChange}
			></FeatureTablePagination>,
		);
		expect(screen.getByRole("button", { name: "Go to previous page" })).toHaveAttribute(
			"aria-disabled",
			"true",
		);

        // Rerenders to select last page
		rerender(
			<FeatureTablePagination
				totalPages={10}
				currentPage={10}
				onPageChange={onPageChange}
			></FeatureTablePagination>,
		);
		expect(screen.getByRole("button", { name: "Go to next page" })).toHaveAttribute(
			"aria-disabled",
			"true",
		);
	});
});
