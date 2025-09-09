'use client';

import {
  AuthenticateWithRedirectCallback,
  ClerkLoaded,
  ClerkLoading,
} from '@clerk/nextjs';

export default function SSOCallbackPage() {
  return (
    <>
      <ClerkLoading>Finalizando seu login…</ClerkLoading>
      <ClerkLoaded>
        <AuthenticateWithRedirectCallback
          // pra onde mandar após concluir:
          redirectUrl="/"
          // se você tem fluxo de cadastro com mais etapas, pode apontar aqui:
          // continueSignUpUrl="/sign-up/complete"
          signInUrl="/sign-in"
        />
      </ClerkLoaded>
    </>
  );
}
