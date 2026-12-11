import React from 'react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';
import { MoreHorizontal } from 'lucide-react';

interface License {
  id: number;
  [key: string]: any;
}

interface LicenseActionsDropdownProps {
  license: License;
  onViewDetails?: (license: License) => void;
  onViewPayments?: (license: License) => void;
  onViewTasks?: (license: License) => void;
  onEdit?: (license: License) => void;
  onCreateCollection?: (license: License) => void;
  onViewCollection?: (license: License) => void;
  onCreateRequirement?: (license: License) => void;
  /** Ends the license. The caller asks for confirmation first. */
  onTerminate?: (license: License) => void;
  /** Collection actions, in Transaction Manager's order. Replaces Create/View Collection when given.
      An item marked danger (Remove collection) moves to the end, after a separator. */
  collectionItems?: { label: string; run: () => void; danger?: boolean }[];
}

/** v5.2 row menu: the production License Administrator actions plus Create requirement; destructive items last. */
export function LicenseActionsDropdown({
  license, onViewDetails, onViewPayments, onViewTasks, onEdit, onCreateCollection, onViewCollection, onCreateRequirement, onTerminate, collectionItems,
}: LicenseActionsDropdownProps) {
  const isDanger = (c: { label: string; danger?: boolean }) => c.danger ?? /^remove/i.test(c.label);
  const coll = collectionItems ?? [onViewCollection
    ? { label: 'View collection', run: () => onViewCollection(license) }
    : { label: 'Create collection', run: () => onCreateCollection?.(license) }];
  const items: { label: string; run?: () => void }[] = [
    { label: 'View details', run: () => onViewDetails?.(license) },
    { label: 'View payments', run: () => onViewPayments?.(license) },
    { label: 'View tasks', run: () => onViewTasks?.(license) },
    { label: 'Edit', run: () => onEdit?.(license) },
    ...coll.filter((c) => !isDanger(c)),
    { label: 'Create requirement', run: () => onCreateRequirement?.(license) },
  ];
  const danger: { label: string; run?: () => void }[] = [
    ...coll.filter(isDanger),
    ...(onTerminate ? [{ label: 'Terminate license', run: () => onTerminate(license) }] : []),
  ];
  const sentence = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="ls-btn ls-btn--ghost ls-btn--icon" style={{ width: 32, height: 32 }}
          onClick={(e) => e.stopPropagation()} aria-label={`Actions for ${license.licenseId ?? license.name ?? 'license'}`}>
          <MoreHorizontal aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" style={{ minWidth: 220 }} onClick={(e) => e.stopPropagation()}>
        {items.map((it) => (
          <DropdownMenuItem key={it.label} onSelect={() => it.run?.()}>{sentence(it.label)}</DropdownMenuItem>
        ))}
        {danger.length > 0 && <DropdownMenuSeparator />}
        {danger.map((it) => (
          <DropdownMenuItem key={it.label} variant="destructive" onSelect={() => it.run?.()}>{sentence(it.label)}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
