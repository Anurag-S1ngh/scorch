"use client";

import { Toaster } from "@scorch/ui/components/sonner";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

import { useAccessToken } from "@workos-inc/authkit-nextjs/components";
import { useEffect } from "react";

import { getQueryClient, setAccessTokenGetter } from "@/utils/orpc";

import { ThemeProvider } from "./theme-provider";

export default function Providers({ children }: { children: React.ReactNode }) {
	const queryClient = getQueryClient();

	return (
		<ThemeProvider
			attribute="class"
			defaultTheme="system"
			enableSystem
			disableTransitionOnChange
		>
			<QueryClientProvider client={queryClient}>
				<AccessTokenBridge />
				{children}
				<ReactQueryDevtools />
			</QueryClientProvider>
			<Toaster richColors />
		</ThemeProvider>
	);
}

/** Lets the oRPC link attach the AuthKit access token to API calls. */
function AccessTokenBridge() {
	const { getAccessToken } = useAccessToken();
	useEffect(() => setAccessTokenGetter(getAccessToken), [getAccessToken]);
	return null;
}
