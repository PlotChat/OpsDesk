import { createContext, useContext, useEffect, useRef, useState } from "react";

type Theme = "dark" | "light" | "system";

type ThemeProviderProps = {
	children: React.ReactNode;
	defaultTheme?: Theme;
	storageKey?: string;
};

type ThemeProviderState = {
	theme: Theme;
	setTheme: (theme: Theme) => void;
};

const initialState: ThemeProviderState = {
	theme: "system",
	setTheme: () => null,
};

const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

const isValidTheme = (value: string | null): value is Theme =>
	value === "light" || value === "dark" || value === "system";

export function ThemeProvider({
	children,
	defaultTheme = "system",
	storageKey = "vite-ui-theme",
	...props
}: ThemeProviderProps) {
	const [theme, setTheme] = useState<Theme>(
		// First visits will always default to defaultTheme
		() => (localStorage.getItem(storageKey) as Theme) || defaultTheme,
	);

	// Sync state when another browser tab updates localStorage
	useEffect(() => {
		const handleStorage = (ev: StorageEvent) => {
			if (ev.key !== storageKey || !isValidTheme(ev.newValue)) return;

			setTheme(ev.newValue);
		};

		window.addEventListener("storage", handleStorage);
		return () => window.removeEventListener("storage", handleStorage);
	}, [storageKey]);

	// Apply theme to <html> and persist actual theme changes
	useEffect(() => {
		const root = window.document.documentElement;
		root.classList.remove("light", "dark");

		const appliedTheme =
			theme === "system"
				? window.matchMedia("(prefers-color-scheme: dark)").matches
					? "dark"
					: "light"
				: theme;

		root.classList.add(appliedTheme);

		// Stops duplicate writes
		if (localStorage.getItem(storageKey) !== theme) {
			localStorage.setItem(storageKey, theme);
		}
	}, [theme, storageKey]);

	const value = {
		theme,
		setTheme,
	};

	return (
		<ThemeProviderContext {...props} value={value}>
			{children}
		</ThemeProviderContext>
	);
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => {
	const context = useContext(ThemeProviderContext);

	if (context === undefined) throw new Error("useTheme must be used within a ThemeProvider");

	return context;
};
