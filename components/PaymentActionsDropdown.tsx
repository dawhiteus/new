import React from 'react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { MoreHorizontal } from 'lucide-react';

interface PaymentActionsDropdownProps {
  payment: {
    id: number;
    city: string;
    type: string;
    address: string;
    operator: string;
    amountDue: number;
    dueDate: string;
    paymentMethod: string;
    licenseId: string;
    status: 'paid' | 'due_soon' | 'overdue';
    paymentInfo: string;
  };
  onViewDetails: (payment: any) => void;
  onAssignUser: (payment: any) => void;
  onInitiatePayment: (payment: any) => void;
}

/** v5.2 row menu: plain items, no destructive actions on a payment row. */
export function PaymentActionsDropdown({
  payment,
  onViewDetails,
  onAssignUser,
  onInitiatePayment
}: PaymentActionsDropdownProps) {
  const canInitiatePayment = payment.status === 'due_soon' || payment.status === 'overdue';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="ls-btn ls-btn--ghost ls-btn--icon ls-btn--sm"
          style={{ width: 32 }}
          aria-label={`Actions for ${payment.address}`}
        >
          <MoreHorizontal aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => onViewDetails(payment)}>View details</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onAssignUser(payment)}>Assign to a person</DropdownMenuItem>
        {canInitiatePayment && (
          <DropdownMenuItem onSelect={() => onInitiatePayment(payment)}>Initiate payment</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
