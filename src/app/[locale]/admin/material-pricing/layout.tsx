import type { ReactNode } from 'react';
import { MaterialPricingGroupsProvider } from '@/components/materialPricing/materialPricingGroupsProvider';

export default function MaterialPricingLayout({ children }: { children: ReactNode }) {
  return <MaterialPricingGroupsProvider>{children}</MaterialPricingGroupsProvider>;
}
