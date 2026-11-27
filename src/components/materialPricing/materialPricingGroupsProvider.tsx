'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiFetch } from '@/lib/client-api';
import type { PricingGroup } from '@/lib/material-pricing/contracts';

type GroupList = {
  items: PricingGroup[];
  materials: { id: string; name: string; pricingGroupId: string | null }[];
};

type GroupListState = {
  data: GroupList;
  loading: boolean;
  failed: boolean;
};

const GroupsContext = createContext<(GroupListState & { refreshGroups: () => void }) | null>(null);

export function MaterialPricingGroupsProvider({ children }: { children: ReactNode }) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<GroupListState>({
    data: { items: [], materials: [] },
    loading: true,
    failed: false,
  });

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<GroupList>('/api/material-pricing-groups', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setState({ data, loading: false, failed: false });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setState((current) => ({ ...current, loading: false, failed: true }));
      });
    return () => controller.abort();
  }, [revision]);

  const refreshGroups = () => {
    setState((current) => ({ ...current, loading: true, failed: false }));
    setRevision((current) => current + 1);
  };

  return (
    <GroupsContext.Provider value={{ ...state, refreshGroups }}>{children}</GroupsContext.Provider>
  );
}

export function useMaterialPricingGroups() {
  const groups = useContext(GroupsContext);
  if (!groups) throw new Error('Material pricing groups require the pricing layout');
  return groups;
}
