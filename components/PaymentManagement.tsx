import React, { useState } from 'react';
import { PageHeader } from './PageHeader';
import { StatusBadge, T } from './wm/ds';
import { Download } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { PaymentActionsDropdown } from './PaymentActionsDropdown';
import { PaymentDetailsModal } from './PaymentDetailsModal';
import { AssignOwnerModal } from './AssignOwnerModal';
import { LicenseDetailModal } from './LicenseDetailModal';
import { VENUE_PAYMENTS, type VenuePayment } from './data/licenseOps';

/** v5.2 filter: a `.ls-filter` button showing "Label: Value", with a menu of ticked options. */
function FilterMenu({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  const current = options.find((o) => o.value === value)?.label ?? 'All';
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="ls-filter" aria-label={`${label}: ${current}`}>
          {label}: <b>{current}</b>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" style={{ maxHeight: 320, overflowY: 'auto' }}>
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {options.map((o) => <DropdownMenuRadioItem key={o.value} value={o.value}>{o.label}</DropdownMenuRadioItem>)}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// One row per live license in the License Tracker (same IDs, operators and monthly cost).
const mockPayments: VenuePayment[] = VENUE_PAYMENTS;

interface PaymentManagementProps {
  onAIAssistantOpen?: () => void;
  isAIDrawerOpen?: boolean;
}

export function PaymentManagement({
  onAIAssistantOpen = () => {},
  isAIDrawerOpen = false
}: PaymentManagementProps) {
  const [payments] = useState<VenuePayment[]>(mockPayments);
  const [cityFilter, setCityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [operatorFilter, setOperatorFilter] = useState('all');
  const [termEndFilter, setTermEndFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  
  // Modal states
  const [showPaymentDetails, setShowPaymentDetails] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<VenuePayment | null>(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showLicenseModal, setShowLicenseModal] = useState(false);

  // Filter options come from the rows actually in the table, and matching is exact.
  const uniqueSorted = (xs: string[]) => Array.from(new Set(xs.filter(Boolean))).sort((a, b) => a.localeCompare(b));
  const cityOptions = uniqueSorted(payments.map((p) => p.city));
  const typeOptions = uniqueSorted(payments.map((p) => p.type));
  const operatorOptions = uniqueSorted(payments.map((p) => p.operator));
  // Term end comes from the property's license (same days-to-expiry as the License Tracker).
  const TERM_WINDOWS: Record<string, number> = { '30days': 30, '90days': 90, '1year': 365 };

  const filteredPayments = payments.filter(payment => {
    const matchesCity = cityFilter === 'all' || payment.city === cityFilter;
    const matchesType = typeFilter === 'all' || payment.type === typeFilter;
    const matchesOperator = operatorFilter === 'all' || payment.operator === operatorFilter;
    const matchesStatus = statusFilter === 'all' || payment.status === statusFilter;
    const days = payment.termDays;
    const matchesTerm = termEndFilter === 'all' || (days != null && days >= 0 && days <= TERM_WINDOWS[termEndFilter]);
    return matchesCity && matchesType && matchesOperator && matchesStatus && matchesTerm;
  });

  // Calculate metrics
  const totalAmountDue = payments.reduce((sum, payment) => sum + payment.amountDue, 0);
  const totalPaidThisCycle = payments.filter(p => p.status === 'paid').reduce((sum, payment) => sum + payment.amountDue, 0);
  const overduePayments = payments.filter(p => p.status === 'overdue').reduce((sum, payment) => sum + payment.amountDue, 0);


  // Pie chart data
  const paidCount = payments.filter(p => p.status === 'paid').length;
  const dueSoonCount = payments.filter(p => p.status === 'due_soon').length;
  const overdueCount = payments.filter(p => p.status === 'overdue').length;

  const pieChartData = [
    { name: 'Paid', value: paidCount, color: T.ls500 },
    { name: 'Due', value: dueSoonCount + overdueCount, color: T.ls200 },
  ];

  const getStatusBadge = (status: string) => {
    if (status === 'paid') return <StatusBadge label="Paid" tone="green" />;
    if (status === 'due_soon') return <StatusBadge label="Due soon" tone="amber" />;
    if (status === 'overdue') return <StatusBadge label="Overdue" tone="red" />;
    return <StatusBadge label="Unknown" tone="slate" />;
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
    return new Date(dateString + 'T00:00:00').toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Payment action handlers
  const handleViewDetails = (payment: VenuePayment) => {
    setSelectedPayment(payment);
    setShowPaymentDetails(true);
  };

  const handleAssignUser = (payment: VenuePayment) => {
    setSelectedPayment(payment);
    setShowAssignModal(true);
  };

  const handleInitiatePayment = (payment: VenuePayment) => {
    // Navigate to License Details modal for payment initiation
    setSelectedPayment(payment);
    setShowLicenseModal(true);
  };

  const handleAssignOwner = (email: string) => {
    console.log('Assigned payment to:', email);
    // In a real app, this would update the payment assignment
  };

  const handlePaymentInitiation = (paymentData: { paymentMethod: string; paidBy: string }) => {
    console.log('Payment initiated:', paymentData);
    // In a real app, this would process the payment
    // For now, we'll just close the modal and potentially update the payment status
  };

  const handleCloseLicenseModal = () => {
    setShowLicenseModal(false);
    setSelectedPayment(null);
  };

  const handleSaveLicense = (licenseData: any) => {
    console.log('License data saved:', licenseData);
    handleCloseLicenseModal();
  };


  const all = (label: string) => ({ value: 'all', label });
  const opts = (xs: string[]) => xs.map((x) => ({ value: x, label: x }));
  const stats = [
    { label: 'Total amount due', value: formatCurrency(totalAmountDue), detail: 'Across all venues' },
    { label: 'Total paid', value: formatCurrency(totalPaidThisCycle), detail: 'This billing cycle' },
    { label: 'Overdue', value: formatCurrency(overduePayments), detail: overduePayments > 0 ? 'Needs attention now' : 'Nothing overdue', danger: overduePayments > 0 },
  ];
  const columns: { label: string; num?: boolean }[] = [
    { label: 'City' }, { label: 'Type' }, { label: 'Address' }, { label: 'Operator' }, { label: 'Amount due', num: true },
    { label: 'Due date' }, { label: 'Payment method' }, { label: 'License ID' }, { label: 'Status' }, { label: 'Payment info' },
  ];

  return (
    <div className="min-h-screen" style={{ background: 'var(--ls-surface-page)' }}>
      <PageHeader
        variant="light"
        breadcrumb={["License Administrator"]}
        maxWidth={1280}
        title="Venue payments"
        subtitle="View and manage all upcoming workspace payment obligations in one place."
      >
        <button type="button" className="ls-btn ls-btn--secondary">
          <Download aria-hidden="true" />
          Export data
        </button>
      </PageHeader>

      <div className="px-4 sm:px-8 pt-4 pb-12 max-w-7xl mx-auto">
        {/* Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {stats.map((s) => (
            <div key={s.label} className="ls-card ls-stat">
              <span className="ls-stat__label">{s.label}</span>
              <span className="ls-stat__value" style={s.danger ? { color: 'var(--ls-status-danger-text)' } : undefined}>{s.value}</span>
              <span className="ls-stat__detail">{s.detail}</span>
            </div>
          ))}
          <div className="ls-card ls-stat">
            <span className="ls-stat__label">Payment status</span>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 flex-shrink-0" aria-hidden="true">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieChartData} cx="50%" cy="50%" innerRadius={0} outerRadius={32} paddingAngle={2} dataKey="value" stroke="#ffffff" strokeWidth={2}>
                      {pieChartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="ls-legend" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 6, fontSize: 13, color: 'var(--ls-text-body)' }}>
                {pieChartData.map((d) => (
                  <li key={d.name} className="flex items-center gap-2">
                    <span className="ls-swatch" style={{ background: d.color, borderRadius: '50%' }} />
                    <span style={{ fontVariantNumeric: 'tabular-nums' }}><b style={{ color: 'var(--ls-text-heading)' }}>{d.value}</b> {d.name.toLowerCase()}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="ls-card" style={{ padding: 0, overflow: 'hidden' }}>
          {/* Filters */}
          <div className="ls-table-head">
            <div className="flex flex-wrap gap-2">
              <FilterMenu label="City" value={cityFilter} onChange={setCityFilter} options={[all('All'), ...opts(cityOptions)]} />
              <FilterMenu label="Type" value={typeFilter} onChange={setTypeFilter} options={[all('All'), ...opts(typeOptions)]} />
              <FilterMenu label="Operator" value={operatorFilter} onChange={setOperatorFilter} options={[all('All'), ...opts(operatorOptions)]} />
              <FilterMenu label="Term end" value={termEndFilter} onChange={setTermEndFilter} options={[
                all('Any'), { value: '30days', label: 'Within 30 days' }, { value: '90days', label: 'Within 90 days' }, { value: '1year', label: 'Within 1 year' },
              ]} />
              <FilterMenu label="Status" value={statusFilter} onChange={setStatusFilter} options={[
                all('All'), { value: 'paid', label: 'Paid' }, { value: 'due_soon', label: 'Due soon' }, { value: 'overdue', label: 'Overdue' },
              ]} />
            </div>
            <button type="button" className="ls-btn ls-btn--secondary ls-btn--sm">
              <Download aria-hidden="true" />
              Export invoices
            </button>
          </div>

          {/* Payments table: one line per cell, scrolls sideways on small screens */}
          <div style={{ overflowX: 'auto' }}>
            <table className="ls-table">
              <thead>
                <tr>
                  {columns.map((c) => <th key={c.label} className={c.num ? 'is-num' : undefined} style={c.num ? { textAlign: 'right' } : undefined}>{c.label}</th>)}
                  <th style={{ width: 48 }}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.length === 0 && (
                  <tr>
                    <td colSpan={11} style={{ height: 'auto', padding: '40px 16px', textAlign: 'center', color: 'var(--ls-text-secondary)', whiteSpace: 'normal' }}>
                      No payments match these filters.
                    </td>
                  </tr>
                )}
                {filteredPayments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{payment.city}</td>
                    <td>{payment.type}</td>
                    <td className="is-truncate" title={payment.address}>{payment.address}</td>
                    <td className="is-truncate" title={payment.operator} style={{ maxWidth: 200 }}>{payment.operator}</td>
                    <td className="is-num" style={{ textAlign: 'right' }}><strong>{formatCurrency(payment.amountDue)}</strong></td>
                    <td>{formatDate(payment.dueDate)}</td>
                    <td>{payment.paymentMethod}</td>
                    <td>{payment.licenseId}</td>
                    <td>{getStatusBadge(payment.status)}</td>
                    <td className="is-truncate" title={payment.paymentInfo} style={{ maxWidth: 200, color: 'var(--ls-text-secondary)' }}>{payment.paymentInfo}</td>
                    <td style={{ textAlign: 'right' }}>
                      <PaymentActionsDropdown
                        payment={payment}
                        onViewDetails={handleViewDetails}
                        onAssignUser={handleAssignUser}
                        onInitiatePayment={handleInitiatePayment}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>


      {/* Payment Details Modal */}
      <PaymentDetailsModal
        isOpen={showPaymentDetails}
        onClose={() => {
          setShowPaymentDetails(false);
          setSelectedPayment(null);
        }}
        onInitiatePayment={handlePaymentInitiation}
        payment={selectedPayment}
      />

      {/* Assign Owner Modal */}
      <AssignOwnerModal
        isOpen={showAssignModal}
        onClose={() => {
          setShowAssignModal(false);
          setSelectedPayment(null);
        }}
        onAssign={handleAssignOwner}
        taskName={
          selectedPayment 
            ? `Payment for ${selectedPayment.address}`
            : undefined
        }
      />

      {/* License Detail Modal for Payment Initiation */}
      <LicenseDetailModal
        isOpen={showLicenseModal}
        onClose={handleCloseLicenseModal}
        onSave={handleSaveLicense}
        licenseData={selectedPayment ? {
          id: selectedPayment.id,
          city: selectedPayment.city,
          type: selectedPayment.type,
          address: selectedPayment.address,
          operator: selectedPayment.operator,
          status: selectedPayment.status === 'paid' ? 'Active' : 'Payment Due',
          cost: selectedPayment.amountDue,
          startDate: '2024-01-01',
          endDate: selectedPayment.dueDate,
          name: `${selectedPayment.city} - ${selectedPayment.type}`,
          property: selectedPayment.operator,
          location: selectedPayment.city,
          monthlyRent: selectedPayment.amountDue,
          squareFootage: 5000,
          renewalStatus: 'Active'
        } : null}
      />
    </div>
  );
}