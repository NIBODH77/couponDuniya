"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import apiClient from "@/lib/api/client";
import { ROUTES } from "@/lib/constants";

export default function GoogleCallbackPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { setTokens, updateUser } = useAuthStore();
    const [error, setError] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(true);

    useEffect(() => {
        const handleCallback = async () => {
            const code = searchParams.get("code");
            const errorParam = searchParams.get("error");

            if (errorParam) {
                setError("Google authentication was cancelled or failed");
                setIsProcessing(false);
                setTimeout(() => router.push(ROUTES.login), 3000);
                return;
            }

            if (!code) {
                setError("No authorization code received");
                setIsProcessing(false);
                setTimeout(() => router.push(ROUTES.login), 3000);
                return;
            }

            try {
                // Send code to backend
                const redirectUri = process.env.NEXT_PUBLIC_GOOGLE_CALLBACK_URL;
                if (!redirectUri) {
                    throw new Error("Google callback URI is not configured.");
                }
                const response = await apiClient.post("/auth/auth/google", {
                    code,
                    redirect_uri: redirectUri
                });
                const data = response.data?.data || response.data;

                // Store tokens and user data
                setTokens(data.access_token, data.refresh_token);
                updateUser(data.user);

                // Update auth state
                useAuthStore.setState({
                    user: data.user,
                    accessToken: data.access_token,
                    refreshToken: data.refresh_token,
                    isAuthenticated: true,
                });

                // Redirect to dashboard
                router.push(ROUTES.home);
            } catch (err: any) {
                console.error("Google OAuth error:", err);
                setError(err.message || "Failed to authenticate with Google");
                setIsProcessing(false);
                setTimeout(() => router.push(ROUTES.login), 3000);
            }
        };

        handleCallback();
    }, [searchParams, router, setTokens, updateUser]);

    return (
        <div className="flex min-h-screen items-center justify-center">
            <div className="text-center">
                {isProcessing ? (
                    <>
                        <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
                        <h2 className="mt-4 text-xl font-semibold">Authenticating with Google...</h2>
                        <p className="mt-2 text-sm text-muted-foreground">
                            Please wait while we complete your login
                        </p>
                    </>
                ) : error ? (
                    <>
                        <div className="mx-auto h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center">
                            <svg
                                className="h-6 w-6 text-destructive"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            </svg>
                        </div>
                        <h2 className="mt-4 text-xl font-semibold text-destructive">Authentication Failed</h2>
                        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
                        <p className="mt-4 text-xs text-muted-foreground">
                            Redirecting to login page...
                        </p>
                    </>
                ) : null}
            </div>
        </div>
    );
}
