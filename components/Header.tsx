'use client';

import { SignedIn, SignedOut, UserButton, useUser } from '@clerk/nextjs';
import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function Header() {
  const { isLoaded, isSignedIn, user } = useUser();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      console.log(
        'Header - isLoaded:',
        isLoaded,
        'isSignedIn:',
        isSignedIn,
        'user:',
        !!user
      );
    }
  }, [isLoaded, isSignedIn, user, mounted]);

  return (
    <header className="flex justify-end items-center p-4 gap-4 h-16">
      <SignedOut>
        <Link
          href="/sign-in"
          className="text-gray-700 hover:text-gray-900 font-medium transition-colors"
        >
          Sign In
        </Link>
        <Link
          href="/sign-up"
          className="bg-[#6c47ff] text-white rounded-full font-medium text-sm sm:text-base h-10 sm:h-12 px-4 sm:px-5 cursor-pointer flex items-center hover:bg-[#5a3edb] transition-colors"
        >
          Sign Up
        </Link>
      </SignedOut>
      <SignedIn>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600 hidden sm:block">
            Hello, {user?.firstName || 'User'}!
          </span>
          <UserButton
            afterSignOutUrl="/"
            appearance={{
              elements: {
                avatarBox: 'w-10 h-10',
              },
            }}
          />
        </div>
      </SignedIn>
    </header>
  );
}
