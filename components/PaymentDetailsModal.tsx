import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogBody, DialogFooter, DialogTitle, DialogDescription } from './ui/dialog';
import { StatusBadge } from './wm/ds';
import { toast } from './ui/toast';
import { Download } from 'lucide-react';

interface PaymentDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInitiatePayment?: (paymentData: { paymentMethod: string; paidBy: string }) => void;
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
  } | null;
}

export function PaymentDetailsModal({ isOpen, onClose, onInitiatePayment, payment }: PaymentDetailsModalProps) {
  const [isEditMode, setIsEditMode] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [tried, setTried] = useState(false);
  
  if (!payment) return null;

  // Determine modal state based on payment status
  const isUpcoming = payment.status !== 'due_soon' && payment.status !== 'overdue' && payment.status !== 'paid';
  const isDueOrOverdue = payment.status === 'due_soon' || payment.status === 'overdue';
  const isPaid = payment.status === 'paid';
  
  // Show edit mode for upcoming payments when "Initiate Payment" is clicked
  const showEditableFields = (isDueOrOverdue || isEditMode);
  const canInitiatePayment = !isPaid;

  const getStatusBadge = (status: string) => {
    if (status === 'paid') return <StatusBadge label="Paid" tone="green" />;
    if (status === 'due_soon') return <StatusBadge label="Due soon" tone="amber" />;
    if (status === 'overdue') return <StatusBadge label="Overdue" tone="red" />;
    return null;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Dates like "Nov 8, 2026"
  const formatDate = (dateString: string) => {
    return new Date(dateString.length === 10 ? dateString + 'T00:00:00' : dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Payment method options
  const paymentMethodOptions = [
    'ACH transfer',
    'Wire transfer',
    'Credit card',
    'Check'
  ];

  // Paid by options
  const paidByOptions = [
    'LiquidSpace',
    'Northwind Labs',
    'Finance department',
    'Facilities team'
  ];

  // Handler functions
  const handleInitiatePayment = () => {
    if (isUpcoming) {
      // For upcoming payments, switch to edit mode
      setIsEditMode(true);
      setPaymentMethod(payment.paymentMethod || '');
      setPaidBy('LiquidSpace'); // Default value
    } else {
      // For due/overdue payments, submit the form; missing fields are flagged by the field
      if (!paymentMethod || !paidBy) { setTried(true); return; }
      onInitiatePayment?.({ paymentMethod, paidBy });
      toast.success(`Payment of ${formatCurrency(payment.amountDue)} to ${payment.operator} initiated`);
      handleClose();
    }
  };

  const handleCancel = () => {
    if (isEditMode) {
      // Cancel edit mode, return to read-only
      setIsEditMode(false);
      setPaymentMethod('');
      setPaidBy('');
      setTried(false);
    } else {
      handleClose();
    }
  };

  const handleClose = () => {
    setIsEditMode(false);
    setPaymentMethod('');
    setPaidBy('');
    setTried(false);
    onClose();
  };

  const handleDownloadReceipt = () => {
    // In a real app, this would download the receipt
    console.log('Downloading receipt for payment:', payment.id);
  };

  const facts: [string, React.ReactNode][] = [
    ['City', payment.city],
    ['Operator', payment.operator],
    ['Workplace type', payment.type],
    ['License ID', payment.licenseId],
    ['Address', payment.address],
    ['Payment frequency', payment.paymentInfo],
    ['Payment start date', formatDate('2024-01-01')],
    ['Due date', formatDate(payment.dueDate)],
    ['Amount', <span className="ls-figure" style={{ fontSize: 18 }}>{formatCurrency(payment.amountDue)}</span>],
    ['Paid by', isPaid ? 'LiquidSpace Finance' : 'Not set'],
  ];
  const methodError = tried && !paymentMethod;
  const payerError = tried && !paidBy;

  return (
    <Dialog open={isOpen} onOpenChange={(o) => { if (!o) handleClose(); }}>
      <DialogContent size="md" className="p-0">
        <DialogHeader>
          <DialogTitle>Payment details</DialogTitle>
          <DialogDescription>
            {showEditableFields ? 'Choose how to pay, then initiate the payment.' : `Payment for ${payment.address}`}
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          <div className="flex items-center gap-2 flex-wrap" style={{ marginBottom: 16 }}>
            {getStatusBadge(payment.status)}
            {isDueOrOverdue && (
              <span style={{ fontSize: 13, color: payment.status === 'overdue' ? 'var(--ls-status-danger-text)' : 'var(--ls-status-warning-text)' }}>
                {payment.status === 'overdue' ? 'Needs attention now' : 'Action needed soon'}
              </span>
            )}
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2" style={{ gap: '14px 24px', margin: 0 }}>
            {facts.map(([k, v]) => (
              <div key={k} style={{ display: 'grid', gap: 2, minWidth: 0 }}>
                <dt style={{ fontSize: 12, color: 'var(--ls-text-secondary)' }}>{k}</dt>
                <dd style={{ margin: 0, fontSize: 14, color: 'var(--ls-text-heading)', overflowWrap: 'anywhere' }}>{v}</dd>
              </div>
            ))}
          </dl>

          {showEditableFields && (
            <section style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--ls-border-hairline)' }}>
              <h3 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 600, color: 'var(--ls-text-heading)' }}>Payment set-up</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="ls-field">
                  <label htmlFor="pd-method">Payment method</label>
                  <select id="pd-method" className="ls-select" value={paymentMethod} aria-invalid={methodError || undefined}
                    style={methodError ? { borderColor: 'var(--ls-status-danger-text)' } : undefined}
                    onChange={(e) => setPaymentMethod(e.target.value)}>
                    <option value="" disabled>Select a payment method</option>
                    {paymentMethodOptions.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                  {methodError && <span className="ls-error">Choose a payment method.</span>}
                </div>
                <div className="ls-field">
                  <label htmlFor="pd-payer">Paid by</label>
                  <select id="pd-payer" className="ls-select" value={paidBy} aria-invalid={payerError || undefined}
                    style={payerError ? { borderColor: 'var(--ls-status-danger-text)' } : undefined}
                    onChange={(e) => setPaidBy(e.target.value)}>
                    <option value="" disabled>Select who pays</option>
                    {paidByOptions.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  {payerError && <span className="ls-error">Choose who pays.</span>}
                </div>
              </div>
            </section>
          )}
        </DialogBody>

        <DialogFooter>
          {isPaid && (
            <div className="ls-dlg__aside">
              <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm" onClick={handleDownloadReceipt}>
                <Download aria-hidden="true" />
                Download receipt
              </button>
            </div>
          )}
          {showEditableFields ? (
            <>
              <button type="button" className="ls-btn ls-btn--secondary" onClick={handleCancel}>Cancel</button>
              <button type="button" className="ls-btn ls-btn--primary" onClick={handleInitiatePayment}>Initiate payment</button>
            </>
          ) : (
            <>
              <button type="button" className="ls-btn ls-btn--secondary" onClick={handleClose}>Close</button>
              {canInitiatePayment && (
                <button type="button" className="ls-btn ls-btn--primary" onClick={handleInitiatePayment}>Initiate payment</button>
              )}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
