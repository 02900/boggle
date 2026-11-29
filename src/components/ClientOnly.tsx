"use client";

import { useClientValue } from "@/hooks/use-client-value";

interface ClientOnlyProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Componente que solo renderiza en el cliente para evitar problemas de SSR
 */
export const ClientOnly = ({ children, fallback = null }: ClientOnlyProps) => {
  const hasMounted = useClientValue(() => true, false);

  if (!hasMounted) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};
