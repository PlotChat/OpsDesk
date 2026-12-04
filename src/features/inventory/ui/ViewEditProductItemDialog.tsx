import { useState, type SubmitEvent } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/atoms/dialog";
import { Field, FieldGroup, FieldLabel, FieldSet } from "@/components/ui/atoms/field";
import { Button } from "@/components/ui/atoms/button";
import { Input } from "@/components/ui/atoms/input";
import { useEditProduct, useGetProduct } from "../hooks/useProducts";
import type { Category, Product } from "../types/types";
import { CategorySelector } from "./CategorySelector";
import { cn } from "cn";
import { CopyButton } from "@/components/ui/atoms/copy-button";

const inputTextStyles =
	"p-2 bg-secondary/30 border rounded-md text-sm min-h-[38px] flex items-center";
const getFieldStyles = (isEdit = false) => {
	return cn(!isEdit ? "p-3 bg-muted/70 rounded-lg" : "");
};

type ViewEditProductItemDialogProps = {
	productId: string;
	onOpenChange?: (isOpen: boolean) => void;
	title: string;
	open?: boolean;
};

export default function ViewEditProductItemDialog({
	productId,
	title,
	onOpenChange = () => {},
	open,
}: ViewEditProductItemDialogProps) {
	const { data: product, isPending, isError, error } = useGetProduct({ id: productId });

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent aria-describedby={undefined}>
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
				</DialogHeader>

				{isError && (
					<div role="alert" className="py-4 text-sm text-red-500">
						Error: {error.message}
					</div>
				)}

				{isPending || !product ? (
					<ViewEditProductSkeleton />
				) : (
					<ProductEditForm product={product} onOpenChange={onOpenChange} />
				)}
			</DialogContent>
		</Dialog>
	);
}

function ProductEditForm({
	product,
	onOpenChange,
}: {
	product: Product;
	onOpenChange: (isOpen: boolean) => void;
}) {
	const { mutate: editProduct, isPending } = useEditProduct();
	const [isEdit, setIsEdit] = useState<boolean>(false);

	// Initializes directly from the product object when its done fetching
	const [name, setName] = useState(product.name || "");
	const [sku, setSku] = useState(product.sku || "");
	const [price, setPrice] = useState<number | "">(product.price ?? "");
	const [stock, setStock] = useState<number | "">(product.stock_level ?? "");
	const [chosenCategories, setChosenCategories] = useState<Category[]>(product.categories || []);
	const [localError, setLocalError] = useState<string>("");

	const isInputValid = [name, sku, price, stock].every((i) => {
		if (typeof i === "string") {
			return i.trim() !== "";
		} else if (typeof i === "number") {
			return i >= 0;
		}
		return false;
	});

	const originalIds = new Set(product.categories?.map((c) => c.id));
	const categoriesChanged =
		// True when size changes
		chosenCategories.length !== originalIds.size ||
		// True when at least 1 chosen does not belong in the original
		chosenCategories.some((chosen) => !originalIds.has(chosen.id));

	const hasInputChanged =
		name !== product.name ||
		sku !== product.sku ||
		price !== product.price ||
		stock !== product.stock_level ||
		categoriesChanged;

	const resetInputs = () => {
		setName(product.name || "");
		setSku(product.sku || "");
		setPrice(product.price || "");
		setStock(product.stock_level || "");
		setChosenCategories(product.categories || []);
		setLocalError("");
	};

	const handleSubmit = async (e: SubmitEvent) => {
		e.preventDefault();

		if (!hasInputChanged) {
			setIsEdit(false);
			setLocalError("");
			return;
		}

		if (!isInputValid) {
			setLocalError("Invalid input for product edit fields");
			return;
		}

		editProduct(
			{
				id: product.id,
				updates: {
					name,
					sku,
					price,
					stock_level: stock,
					categories: chosenCategories,
				},
			},
			{
				onSuccess: () => {
					// Only switch to back to view mode AFTER success
					setIsEdit(false);
					setLocalError("");
				},
				onError: () => {
					setLocalError("Error when saving changes");
				},
			},
		);
	};

	return (
		<form onSubmit={handleSubmit}>
			<FieldSet>
				<FieldGroup className="flex flex-col gap-4 mt-2">
					{/* Error space */}
					<div role="alert" aria-live="polite" className="h-5 -mt-2.5 -mb-2 text-red-500">
						{localError}
					</div>

					<Field className={getFieldStyles(isEdit)}>
						<div className="flex justify-between">
							{isEdit ? (
								<FieldLabel htmlFor="editProductId">Id</FieldLabel>
							) : (
								<span id="viewProductIdLabel" className="text-sm font-medium">
									Id
								</span>
							)}
							<CopyButton value={product.id} aria-label="Copy product ID" />
						</div>
						{isEdit ? (
							<Input
								id="editProductId"
								className={inputTextStyles}
								value={product.id || ""}
								disabled={true}
							/>
						) : (
							<div role="region" aria-labelledby="viewProductIdLabel" className="text-md">
								{product.id}
							</div>
						)}
					</Field>

					<Field className={getFieldStyles(isEdit)}>
						<div className="flex justify-between">
							{isEdit ? (
								<FieldLabel htmlFor="editProductName">Name</FieldLabel>
							) : (
								<span id="viewProductNameLabel" className="text-sm font-medium">
									Name
								</span>
							)}
							<CopyButton value={name} aria-label="Copy product name" />
						</div>
						{isEdit ? (
							<Input
								id="editProductName"
								className={inputTextStyles}
								value={name}
								disabled={!isEdit || isPending}
								aria-invalid={!!localError && name.trim() === ""}
								onChange={(e) => setName(e.currentTarget.value)}
							/>
						) : (
							<div role="region" aria-labelledby="viewProductNameLabel" className="text-md">
								{name}
							</div>
						)}
					</Field>

					<Field className={getFieldStyles(isEdit)}>
						<div className="flex justify-between">
							{isEdit ? (
								<FieldLabel htmlFor="editProductSku">SKU</FieldLabel>
							) : (
								<span id="viewProductSkuLabel" className="text-sm font-medium">
									SKU
								</span>
							)}
							<CopyButton value={sku} aria-label="Copy product SKU" />
						</div>
						{isEdit ? (
							<Input
								id="editProductSku"
								className={inputTextStyles}
								value={sku}
								disabled={!isEdit || isPending}
								aria-invalid={!!localError && sku.trim() === ""}
								onChange={(e) => setSku(e.currentTarget.value)}
							/>
						) : (
							<div role="region" aria-labelledby="viewProductSkuLabel" className="text-md">
								{sku}
							</div>
						)}
					</Field>

					<div className="flex gap-4">
						<Field className={getFieldStyles(isEdit)}>
							<div className="flex justify-between">
								{isEdit ? (
									<FieldLabel htmlFor="editProductPrice">Price</FieldLabel>
								) : (
									<span id="viewProductPriceLabel" className="text-sm font-medium">
										Price
									</span>
								)}
								<CopyButton value={String(price)} aria-label="Copy product price" />
							</div>
							{isEdit ? (
								<Input
									id="editProductPrice"
									className={inputTextStyles}
									type="number"
									step="0.01"
									min="0"
									value={price}
									disabled={!isEdit || isPending}
									aria-invalid={!!localError && (price === "" || price < 0)}
									onChange={(e) => {
										const val = e.currentTarget.value;
										setPrice(val === "" ? "" : Number(val));
									}}
								/>
							) : (
								<div role="region" aria-labelledby="viewProductPriceLabel" className="text-md">
									{price}
								</div>
							)}
						</Field>

						<Field className={getFieldStyles(isEdit)}>
							<div className="flex justify-between">
								{isEdit ? (
									<FieldLabel htmlFor="editProductStock">Stock</FieldLabel>
								) : (
									<span id="viewProductStockLabel" className="text-sm font-medium">
										Stock
									</span>
								)}
								<CopyButton value={String(stock)} aria-label="Copy product stock" />
							</div>
							{isEdit ? (
								<Input
									id="editProductStock"
									className={inputTextStyles}
									type="number"
									min="0"
									value={stock}
									disabled={!isEdit || isPending}
									aria-invalid={!!localError && (stock === "" || stock < 0)}
									onChange={(e) => {
										const val = e.currentTarget.value;
										setStock(val === "" ? "" : Number(val));
									}}
								/>
							) : (
								<div role="region" aria-labelledby="viewProductStockLabel" className="text-md">
									{stock}
								</div>
							)}
						</Field>
					</div>

					<CategorySelector
						chosenCategories={chosenCategories}
						onChange={setChosenCategories}
						disabled={!isEdit}
					/>
				</FieldGroup>
			</FieldSet>

			{/* Bottom actions */}
			<div className="mt-6 gap-2 flex justify-end">
				<Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
					Close
				</Button>

				{!isEdit ? (
					<Button type="button" variant="default" onClick={() => setIsEdit(true)}>
						Edit
					</Button>
				) : (
					<>
						<Button
							type="button"
							variant="destructive"
							onClick={() => {
								resetInputs();
								setIsEdit(false);
							}}
						>
							Cancel
						</Button>
						<Button aria-disabled={isPending} className={"w-30"} type="submit" variant="default">
							{isPending ? "Saving..." : "Save Changes"}
						</Button>
					</>
				)}
			</div>
		</form>
	);
}

function ViewEditProductSkeleton() {
	return (
		<div role="status" aria-busy="true" aria-label="Loading product details">
			<FieldSet>
				<FieldGroup className="flex flex-col gap-4 mt-6">
					<Field>
						<div className={`${getFieldStyles()} h-19 animate-pulse`}></div>
					</Field>
					<Field>
						<div className={`${getFieldStyles()} h-19 animate-pulse`}></div>
					</Field>
					<Field>
						<div className={`${getFieldStyles()} h-19 animate-pulse`}></div>
					</Field>
					<div className="flex gap-4">
						<Field className="flex-1">
							<div className={`${getFieldStyles()} h-19 animate-pulse`}></div>
						</Field>
						<Field className="flex-1">
							<div className={`${getFieldStyles()} h-19 animate-pulse`}></div>
						</Field>
					</div>
					<Field>
						<div className={`${getFieldStyles()} h-15 animate-pulse`}></div>
					</Field>
				</FieldGroup>
				<div className="mt-2 gap-2 flex justify-end">
					<Button
						type="button"
						disabled
						variant="secondary"
						className={"animate-pulse w-15"}
					></Button>
					<Button
						type="button"
						disabled
						variant="default"
						className={"animate-pulse w-15"}
					></Button>
				</div>
			</FieldSet>
		</div>
	);
}
