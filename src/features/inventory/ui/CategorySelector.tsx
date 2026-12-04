import { Badge } from "@/components/ui/atoms/badge";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/atoms/select";
import { RxCross2 } from "react-icons/rx";
import type { Category } from "../types/types";
import { useGetCategories } from "../hooks/useCategories";
import { CgSpinner } from "react-icons/cg";

interface CategorySelectorProps {
	id?: string;
	chosenCategories: Category[];
	onChange: (categories: Category[]) => void;
	disabled?: boolean;
}

export function CategorySelector({
	id,
	chosenCategories,
	onChange,
	disabled = false,
}: CategorySelectorProps) {
	const { categories, isPending } = useGetCategories();

	// Only show categories that haven't been selected yet
	const availableCategories = categories?.filter(
		(c) => !chosenCategories.some((chosen) => chosen.id === c.id),
	);

	const handleSelect = (idValue: string | null) => {
		if (!idValue) return;

		const selected = categories?.find((c) => c.id === idValue);
		const isRepeatingCategory = chosenCategories.find((c) => c.id === idValue);

		if (selected && !isRepeatingCategory) {
			onChange([...chosenCategories, selected]);
		}
	};

	const handleRemove = (idToRemove: string) => {
		onChange(chosenCategories.filter((c) => c.id !== idToRemove));
	};

	const getPlaceholder = () => {
		// Initial load, waiting for server response
		if (isPending) {
			return (
				<span className="flex items-center gap-1">
					<CgSpinner className="animate-spin" />
					Loading...
				</span>
			);
		}

		// Loaded but the database has no categories
		if (categories.length === 0) {
			return "No categories found";
		}

		// Loaded with categories
		return availableCategories.length > 0 ? "Add a category..." : "All categories added";
	};

	return (
		<>
			{/* Hide the dropdown entirely if disabled */}
			{!disabled && (
				<Select value="" onValueChange={handleSelect} disabled={disabled}>
					<SelectTrigger
						id={id}
						className="w-full"
						aria-busy={isPending}
						disabled={disabled || availableCategories.length <= 0 || isPending}
					>
						<SelectValue placeholder={getPlaceholder()} />
					</SelectTrigger>
					<SelectContent>
						<SelectGroup>
							{availableCategories.map((c) => (
								<SelectItem key={c.id} value={c.id}>
									{c.name}
								</SelectItem>
							))}
						</SelectGroup>
					</SelectContent>
				</Select>
			)}

			{/* Always show the chosen categories */}
			<div className="flex flex-wrap gap-2 mt-2">
				{chosenCategories.length === 0 && (
					<span className="text-sm ms-1.5 text-muted-foreground">No categories chosen</span>
				)}
				{chosenCategories.map((c) => (
					<Badge key={c.id} variant="secondary" className="flex items-center gap-1">
						<span>{c.name}</span>
						{
							<button
								type="button"
								onClick={() => handleRemove(c.id)}
								className="text-muted-foreground hover:text-foreground focus:outline-none"
								aria-label={`Remove ${c.name}`}
							>
								<RxCross2 className="h-3 w-3" />
							</button>
						}
					</Badge>
				))}
			</div>
		</>
	);
}
