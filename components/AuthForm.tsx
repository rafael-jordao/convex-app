'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSignIn, useSignUp, useAuth } from '@clerk/nextjs';

interface AuthFormProps {
  mode: 'signin' | 'signup';
}

const signinSchema = z.object({
  email: z.string().email('Informe um e-mail válido'),
  password: z.string().min(8, 'Sua senha deve ter pelo menos 8 caracteres'),
});

const signupSchema = z.object({
  firstName: z.string().min(1, 'Informe seu nome'),
  lastName: z.string().min(1, 'Informe seu sobrenome'),
  email: z.string().email('Informe um e-mail válido'),
  password: z.string().min(8, 'Sua senha deve ter pelo menos 8 caracteres'),
});

// helper para pegar o schema certo
const getSchema = (mode: 'signin' | 'signup') =>
  mode === 'signin' ? signinSchema : signupSchema;

type SignInForm = z.infer<typeof signinSchema>;
type SignUpForm = z.infer<typeof signupSchema>;

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();

  const {
    isLoaded: isSignInLoaded,
    signIn,
    setActive: setActiveFromSignIn,
  } = useSignIn();
  const {
    isLoaded: isSignUpLoaded,
    signUp,
    setActive: setActiveFromSignUp,
  } = useSignUp();
  const { isSignedIn } = useAuth();

  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Debug
  // console.log('AuthForm mode:', mode);
  // console.log('signIn instance:', !!signIn);
  // console.log('signUp instance:', !!signUp);
  // console.log(
  //   'Clerk publishable key exists:',
  //   !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  // );

  // RHF
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInForm | SignUpForm>({
    resolver: zodResolver(getSchema(mode)),
    defaultValues:
      mode === 'signin'
        ? { email: '', password: '' }
        : { firstName: '', lastName: '', email: '', password: '' },
  });

  // Google OAuth (mantive sua função, só protegi com isLoaded)
  const handleOAuthSignIn = async (strategy: 'oauth_google') => {
    if (!isSignInLoaded || !isSignUpLoaded) return;
    if (!signIn || !signUp) return;

    try {
      setError(null);
      setIsLoading(true);
      if (mode === 'signin') {
        await signIn.authenticateWithRedirect({
          strategy,
          redirectUrl: '/sso-callback',
          redirectUrlComplete: '/',
        });
      } else {
        await signUp.authenticateWithRedirect({
          strategy,
          redirectUrl: '/sso-callback',
          redirectUrlComplete: '/',
        });
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.errors?.[0]?.message || 'Erro ao continuar com Google');
      setIsLoading(false);
    }
  };

  // Email + senha (Sign In)
  const onSubmitSignIn = async (data: SignInForm) => {
    if (!isSignInLoaded || !signIn) return;
    try {
      setError(null);
      setIsLoading(true);

      const res = await signIn.create({
        identifier: data.email,
        password: data.password,
      });

      // Fluxo completo (sem MFA/2FA)
      if (res.status === 'complete') {
        await setActiveFromSignIn!({ session: res.createdSessionId });

        // Forçar uma pequena pausa para garantir que o estado seja atualizado
        await new Promise((resolve) => setTimeout(resolve, 100));

        // Usar window.location para garantir atualização completa
        window.location.href = '/';
        return;
      }

      // Se cair aqui, pode ser MFA, etc. — trate conforme sua estratégia
      setError(
        'Autenticação requer verificação adicional. finalize o fluxo de verificação.'
      );
    } catch (err: any) {
      // console.error(err);
      setError(err?.errors?.[0]?.message || 'Não foi possível entrar');
    } finally {
      setIsLoading(false);
    }
  };

  // Email + senha (Sign Up)
  const onSubmitSignUp = async (data: SignUpForm) => {
    if (!isSignUpLoaded || !signUp) return;
    try {
      setError(null);
      setIsLoading(true);

      const res = await signUp.create({
        emailAddress: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
      });

      // Caso a sua instância NÃO exija verificação de e-mail,
      // o Clerk pode retornar uma sessão já criada:
      if (res.createdSessionId) {
        await setActiveFromSignUp!({ session: res.createdSessionId });

        // Forçar uma pequena pausa para garantir que o estado seja atualizado
        await new Promise((resolve) => setTimeout(resolve, 100));

        // Usar window.location para garantir atualização completa
        window.location.href = '/';
        return;
      }

      // Fluxo padrão: preparar verificação por e-mail e ir para a tela de código
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      router.push('/verify-email'); // implemente essa página
    } catch (err: any) {
      console.error(err);
      setError(err?.errors?.[0]?.message || 'Não foi possível criar sua conta');
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit = handleSubmit((values) => {
    if (mode === 'signin') {
      return onSubmitSignIn(values as SignInForm);
    }
    return onSubmitSignUp(values as SignUpForm);
  });

  // Se já está logado, opcionalmente redireciona
  React.useEffect(() => {
    if (isSignedIn) router.push('/');
  }, [isSignedIn, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="bg-white rounded-xl shadow-lg p-8 flex flex-col gap-4">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              {mode === 'signin' ? 'Sign In' : 'Create Account'}
            </h2>
            <p className="text-gray-600">
              {mode === 'signin'
                ? 'Welcome back! Please, sign in with your Google account.'
                : 'Please fill in your details to create a new account.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleOAuthSignIn('oauth_google')}
            disabled={isLoading || !isSignInLoaded || !isSignUpLoaded}
            className="w-full flex justify-center items-center gap-3 py-3 px-4 border border-gray-300 rounded-lg text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors disabled:opacity-50"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            {mode === 'signin'
              ? 'Sign In with Google'
              : 'Create Account with Google'}
          </button>

          <form onSubmit={onSubmit} className="mt-8 space-y-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">ou</span>
              </div>
            </div>

            {mode === 'signup' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="firstName"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Nome
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    {...register('firstName')}
                    className="appearance-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="João"
                  />
                  {'firstName' in errors && (
                    <p className="mt-1 text-xs text-red-600">
                      {(errors as any).firstName?.message}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="lastName"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Sobrenome
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    {...register('lastName')}
                    className="appearance-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="Silva"
                  />
                  {'lastName' in errors && (
                    <p className="mt-1 text-xs text-red-600">
                      {(errors as any).lastName?.message}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                {...register('email')}
                className="appearance-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                placeholder="seu@email.com"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Senha
              </label>
              <input
                id="password"
                type="password"
                autoComplete={
                  mode === 'signin' ? 'current-password' : 'new-password'
                }
                {...register('password')}
                className="appearance-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                placeholder="••••••••"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.password.message}
                </p>
              )}
              {mode === 'signup' && (
                <p className="mt-1 text-xs text-gray-500">
                  Mínimo de 8 caracteres
                </p>
              )}
            </div>

            {error && (
              <div className="text-red-600 text-sm text-center bg-red-50 p-3 rounded-lg">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || !isSignInLoaded || !isSignUpLoaded}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading
                ? mode === 'signin'
                  ? 'Loading...'
                  : 'Creating account...'
                : mode === 'signin'
                ? 'Sign In'
                : 'Sign Up'}
            </button>

            <div className="text-center">
              <p className="text-sm text-gray-600">
                {mode === 'signin'
                  ? "Don't have an account? "
                  : 'Already have an account? '}
                <Link
                  href={mode === 'signin' ? '/sign-up' : '/sign-in'}
                  className="font-medium text-indigo-600 hover:text-indigo-500 transition-colors"
                >
                  {mode === 'signin' ? 'Create one now' : 'Sign in here'}
                </Link>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
