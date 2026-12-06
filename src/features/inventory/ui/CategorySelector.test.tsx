import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useGetCategories } from "../hooks/useCategories";
import type { Category } from "../types/types";
import { CategorySelector } from "./CategorySelector";

const testCategories = [
	{ id: "1", name: "cate1", description: "cate1d", created_at: "1" },
	{ id: "2", name: "cate2", description: "cate2d", created_at: "2" },
	{ id: "3", name: "cate3", description: "cate3d", created_at: "3" },
] as const as Category[];

vi.mock("../hooks/useCategories");

describe("CategorySelector", () => {
	let user: ReturnType<typeof userEvent.setup>;

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	beforeEach(() => {
		user = userEvent.setup();

		vi.mocked(useGetCategories).mockReturnValue({
			categories: testCategories,
			isPending: false,
			isError: false,
			error: null,
		} as ReturnType<typeof useGetCategories>);
	});

	it("renders normally when there are categories in the server", async () => {
		render(<CategorySelector chosenCategories={[]} onChange={() => {}}></CategorySelector>);

		await user.click(screen.getByRole("combobox"));
		expect(await screen.findByRole("option", { name: /cate1/i })).toBeInTheDocument();
		expect(await screen.findByRole("option", { name: /cate2/i })).toBeInTheDocument();
		expect(await screen.findByRole("option", { name: /cate3/i })).toBeInTheDocument();
	});

	it("chooses and displays categories when the user clicks on an option", async () => {
		let chosenCategories: Category[] = [];
		const onChange = vi.fn((categories: Category[]) => {
			chosenCategories = categories;
		});

		const { rerender } = render(
			<CategorySelector chosenCategories={chosenCategories} onChange={onChange} />,
		);

		// Add cate2
		await user.click(screen.getByRole("combobox"));
		await user.click(await screen.findByRole("option", { name: /cate2/i }));

		expect(onChange).toHaveBeenLastCalledWith([
			{ id: "2", name: "cate2", description: "cate2d", created_at: "2" },
		]);

		rerender(<CategorySelector chosenCategories={chosenCategories} onChange={onChange} />);
		expect(screen.getByText("cate2")).toBeInTheDocument();

		// Re-open dropdown, verify cate2 is filtered out, and pick cate3
		await user.click(screen.getByRole("combobox"));
		const cate3Option = await screen.findByRole("option", { name: /cate3/i });
		expect(screen.queryByRole("option", { name: /cate2/i })).not.toBeInTheDocument();

		await user.click(cate3Option);

		expect(onChange).toHaveBeenLastCalledWith([
			{ id: "2", name: "cate2", description: "cate2d", created_at: "2" },
			{ id: "3", name: "cate3", description: "cate3d", created_at: "3" },
		]);

		rerender(<CategorySelector chosenCategories={chosenCategories} onChange={onChange} />);
		expect(screen.getByText("cate3")).toBeInTheDocument();

		// Re-open dropdown and verify cate3 is also filtered out
		await user.click(screen.getByRole("combobox"));
		await screen.findByRole("option", { name: /cate1/i }); // Wait for portal to open
		expect(screen.queryByRole("option", { name: /cate3/i })).not.toBeInTheDocument();
	});

	it("removes chosen categories then restores it in the dropdown when user clicks a chosen category's remove icon", async () => {
		let chosenCategories: Category[] = [
			{ id: "1", name: "cate1", description: "cate1d", created_at: "1" },
			{ id: "2", name: "cate2", description: "cate2d", created_at: "2" },
			{ id: "3", name: "cate3", description: "cate3d", created_at: "3" },
		];
		const onChange = vi.fn((categories: Category[]) => {
			chosenCategories = categories;
		});

		const { rerender } = render(
			<CategorySelector chosenCategories={chosenCategories} onChange={onChange} />,
		);

		// Checks if the chosen category gets removed after clicking remove button
		await user.click(screen.getByRole("button", { name: /Remove cate2/i }));
		rerender(<CategorySelector chosenCategories={chosenCategories} onChange={onChange} />);
		expect(screen.queryByText("cate2")).not.toBeInTheDocument();
		expect(onChange).toHaveBeenLastCalledWith([testCategories[0], testCategories[2]]);

		// Checks if the chosen category gets restored in the dropdown
		await user.click(screen.getByRole("combobox"));
		expect(await screen.findByRole("option", { name: /cate2/i })).toBeInTheDocument();
	});

	it("shows all categories added text when all are added by the user", () => {
		render(
			<CategorySelector chosenCategories={testCategories} onChange={() => {}}></CategorySelector>,
		);

		const combobox = screen.getByRole("combobox");
		expect(combobox).toBeDisabled();
		expect(combobox).toHaveTextContent("All categories added");
	});

	it("shows loading when loading categories", () => {
		vi.mocked(useGetCategories).mockReturnValue({
			categories: [],
			isPending: true,
		} as unknown as ReturnType<typeof useGetCategories>);
		render(<CategorySelector chosenCategories={[]} onChange={() => {}}></CategorySelector>);

		const combobox = screen.getByRole("combobox");
		expect(combobox).toHaveAttribute("aria-busy", "true");
		expect(combobox).toBeDisabled();
		expect(combobox).toHaveTextContent("Loading...");
	});

	it("only shows no chosen categories selected when none were selected", () => {
		const { rerender } = render(
			<CategorySelector chosenCategories={[]} onChange={() => {}}></CategorySelector>,
		);
		expect(screen.getByText("No categories chosen")).toBeInTheDocument();

		rerender(
			<CategorySelector
				chosenCategories={[testCategories[0]]}
				onChange={() => {}}
			></CategorySelector>,
		);
		expect(screen.queryByText("No categories chosen")).not.toBeInTheDocument();
	});

	it("shows no categories found text when there is none in the server", () => {
		vi.mocked(useGetCategories).mockReturnValue({
			categories: [],
		} as unknown as ReturnType<typeof useGetCategories>);

		render(<CategorySelector chosenCategories={[]} onChange={() => {}}></CategorySelector>);

		const combobox = screen.getByRole("combobox");
		expect(combobox).toBeDisabled();
		expect(combobox).toHaveTextContent("No categories found");
	});

	it("disables the selector when disabled prop is true, but still shows preselected categories", () => {
		render(
			<CategorySelector
				chosenCategories={[testCategories[0], testCategories[2]]}
				onChange={() => {}}
				disabled={true}
			></CategorySelector>,
		);

		expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
		expect(screen.getByText("cate1")).toBeInTheDocument();
		expect(screen.getByText("cate3")).toBeInTheDocument();
	});
});
