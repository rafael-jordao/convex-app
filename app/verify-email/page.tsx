'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useSignUp } from '@clerk/nextjs';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

const schema = z.object({
  code: z
    .string()
    .min(6, 'Six digits code')
    .max(6, 'Six digits code')
    .regex(/^\d{6}$/, 'Use only numbers'),
});
type FormData = z.infer<typeof schema>;

export default function VerifyEmailPage() {
  const router = useRouter();

  const { isLoaded, signUp, setActive } = useSignUp();

  const [serverError, setServerError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [resentOk, setResentOk] = React.useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { code: '' },
    mode: 'onChange',
  });

  // handlers (nunca condicionais)
  const onSubmit = async ({ code }: FormData) => {
    if (!isLoaded || !signUp) return;
    try {
      setServerError(null);
      setLoading(true);

      const result = await signUp.attemptEmailAddressVerification({ code });

      if (result.status === 'complete' && result.createdSessionId) {
        await setActive?.({ session: result.createdSessionId });
        router.push('/');
        return;
      }
      setServerError(
        'Failed to verify the code. Please try again or resend a new code.'
      );
    } catch (err: any) {
      console.error(err);
      setServerError(
        err?.errors?.[0]?.message ||
          err?.message ||
          'Failed to verify the code.'
      );
    } finally {
      setLoading(false);
    }
  };

  const onResend = async () => {
    if (!isLoaded || !signUp) return;
    try {
      setResending(true);
      setResentOk(false);
      setServerError(null);
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      setResentOk(true);
    } catch (err: any) {
      console.error(err);
      setServerError(
        err?.errors?.[0]?.message ||
          err?.message ||
          'Failed to resend the code.'
      );
    } finally {
      setResending(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 6);
    setValue('code', raw, { shouldValidate: true });
  };

  // 👉 não retorna antes dos hooks; apenas renderiza um "loading" quando não carregou
  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="max-w-sm w-full bg-white p-6 rounded-xl shadow"
      >
        <h1 className="text-2xl text-gray-900 font-semibold mb-2">
          Verify your email
        </h1>
        <p className="text-sm text-gray-600 mb-6">
          We sent a 6-digit code to your email. Please enter it below to
          complete your registration.
        </p>

        <label
          htmlFor="code"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          Code
        </label>
        <input
          id="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder={isLoaded ? '••••••' : 'Carregando…'}
          disabled={!isLoaded}
          {...register('code')}
          onChange={handleChange}
          className="w-full border text-gray-900 border-gray-300 rounded-lg px-3 py-3 tracking-[0.5em] text-center text-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-100"
        />
        {errors.code && (
          <p className="text-red-600 text-sm mt-2">{errors.code.message}</p>
        )}

        {serverError && (
          <div className="text-red-700 text-sm bg-red-50 border border-red-200 rounded-lg p-3 mt-3">
            {serverError}
          </div>
        )}

        {resentOk && !serverError && (
          <div className="text-green-700 text-sm bg-green-50 border border-green-200 rounded-lg p-3 mt-3">
            Code resent. Please check your inbox.
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !isLoaded}
          className="mt-5 w-full bg-indigo-600 text-white rounded-lg py-2.5 font-medium hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? 'Verifying…' : 'Confirm code'}
        </button>

        <button
          type="button"
          onClick={onResend}
          disabled={resending || !isLoaded}
          className="mt-3 w-full border border-gray-300 text-gray-700 rounded-lg py-2.5 font-medium hover:bg-gray-50 disabled:opacity-50"
        >
          {resending ? 'Resending…' : 'Resend code'}
        </button>

        {!isLoaded && (
          <p className="text-xs text-gray-500 mt-4">Loading Clerk…</p>
        )}
      </form>
    </div>
  );
}
