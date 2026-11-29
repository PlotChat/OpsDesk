import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContextProvider } from "./AuthContextProvider";
import { getProfileByUserId } from "../api/getProfiles";
import { supabase } from "@/lib/supabase";
import useAuthContext from "../hooks/useAuthContext";

vi.mock("../api/getProfiles", () => ({
	getProfileByUserId: vi.fn(),
}));

let authStateCallback: ((event: string, session: unknown) => void) | null = null;
const unsubscribeMock = vi.fn();

vi.mock("@/lib/supabase", () => ({
	supabase: {
		auth: {
			getSession: vi.fn(),
			onAuthStateChange: vi.fn((cb) => {
				authStateCallback = cb;
				return { data: { subscription: { unsubscribe: unsubscribeMock } } };
			}),
		},
	},
}));

function TestConsumer() {
	const { user, userProfile, isLoading } = useAuthContext();

	if (isLoading) return <div>Loading auth...</div>;

	return (
		<div>
			<div>User: {user?.email ?? "guest"}</div>
			<div>Role: {userProfile?.role_name ?? "none"}</div>
		</div>
	);
}

describe("AuthContextProvider", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		authStateCallback = null;
	});

	it("resolves to guest state when no session exists", async () => {
		vi.mocked(supabase.auth.getSession).mockResolvedValue({
			data: { session: null },
			error: null,
		});

		render(
			<AuthContextProvider>
				<TestConsumer />
			</AuthContextProvider>,
		);

		expect(screen.getByText("Loading auth...")).toBeInTheDocument();
		expect(await screen.findByText("User: guest")).toBeInTheDocument();
		expect(getProfileByUserId).not.toHaveBeenCalled();
	});

	it("keeps user logged in with null profile and stops loading if profile fetch fails", async () => {
		vi.mocked(supabase.auth.getSession).mockResolvedValue({
			data: { session: { user: { id: "u1", email: "dev@test.com" } } as never },
			error: null,
		});
		vi.mocked(getProfileByUserId).mockRejectedValue(new Error("DB error"));

		render(
			<AuthContextProvider>
				<TestConsumer />
			</AuthContextProvider>,
		);

		expect(await screen.findByText("User: dev@test.com")).toBeInTheDocument()
	});

	it("updates state on auth events and unsubscribes on unmount", async () => {
		vi.mocked(supabase.auth.getSession).mockResolvedValue({
			data: { session: null },
			error: null,
		});
		vi.mocked(getProfileByUserId).mockResolvedValue({
			id: "u1",
			role_name: "admin",
		} as never);

		const { unmount } = render(
			<AuthContextProvider>
				<TestConsumer />
			</AuthContextProvider>,
		);

		await screen.findByText("User: guest");

		// Simulate Supabase firing a SIGNED_IN event later
		await act(async () => {
			authStateCallback?.("SIGNED_IN", {
				user: { id: "u1", email: "admin@test.com" },
			});
		});

		expect(screen.getByText("User: admin@test.com")).toBeInTheDocument();
		expect(screen.getByText("Role: admin")).toBeInTheDocument();

		unmount();
		expect(unsubscribeMock).toHaveBeenCalledTimes(1);
	});
});
