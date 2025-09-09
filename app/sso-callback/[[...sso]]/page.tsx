'use client';

import { AuthenticateWithRedirectCallback, ClerkLoaded } from '@clerk/nextjs';

export default function SSOCallbackPage() {
  return (
    <main className="flex flex-col gap-4 items-center justify-center  h-screen">
      <div
        className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-neutral-300 border-t-transparent gap-4"
        role="status"
        aria-label="Loading..."
      />

      <span className="block">Finishing login...</span>

      <ClerkLoaded>
        <AuthenticateWithRedirectCallback
          redirectUrl="/"
          signInUrl="/sign-in"
        />
      </ClerkLoaded>
    </main>
  );
}
