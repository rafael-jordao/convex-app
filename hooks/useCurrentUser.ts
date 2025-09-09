'use client';

import { useUser } from '@clerk/nextjs';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';

export function useCurrentUser() {
  const { user: clerkUser, isLoaded: isClerkLoaded } = useUser();

  const convexUser = useQuery(api.users.getCurrentUser);

  return {
    clerkUser,
    convexUser,
    isLoaded: isClerkLoaded,
    isAuthenticated: !!clerkUser,
  };
}
