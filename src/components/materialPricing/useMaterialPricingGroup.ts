'use client';

import { useSearchParams } from 'next/navigation';
import { useMaterialPricingGroups } from './materialPricingGroupsProvider';

export function useMaterialPricingGroup(initialGroupId?: string) {
  const searchParams = useSearchParams();
  const groups = useMaterialPricingGroups();
  const groupId = searchParams.get('group') ?? initialGroupId;
  const selectedGroup =
    groups.data.items.find((group) => group.id === groupId) ?? groups.data.items[0];
  const selectGroup = (id: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('group', id);
    // A group is a client-side filter; keep the mounted page and its group list.
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  };
  return { ...groups, selectedGroup, selectGroup };
}
