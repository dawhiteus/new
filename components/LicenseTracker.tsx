import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Download, Plus, FileText } from 'lucide-react';
import { StatusBadge } from './wm/ds';
import { LicenseIndex } from './license/LicenseIndex';
import { toAgreement, type Agreement, downloadAgreementsCsv } from './license/agreements';
import { UploadLicenseModal } from './UploadLicenseModal';
import { LicenseDetailModal } from './LicenseDetailModal';
import { AddLicenseModal } from './AddLicenseModal';
import { LicenseActionsDropdown } from './LicenseActionsDropdown';
import { useRequirements } from './data/requirementsStore';
import { useCollectionFlow, CollectionPill } from './collections/CollectionFlow';
import { requirementForLicense, renewalRequirementFrom } from './collections/licenseRenewal';
import { PageHeader } from './PageHeader';
import { toast } from './ui/toast';
import { confirmAction } from './ui/confirm';
import '../styles/license-v5.css';

interface LicenseTrackerProps {
  onAIAssistantOpen?: () => void;
  isAIDrawerOpen?: boolean;
}

import { DAY_MS, toISO, inDays, isISODate, daysFromNow, LICENSE_TYPES, toAgreementType, mockLicenses } from './data/trackerLicenses';


const MARKET_RATE_DETAILS: Record<number, { costPerSeat: number; marketMedian: number; confidence: number; comparables: number; suggestion: string }> = {
  5: { costPerSeat: 550, marketMedian: 356, confidence: 4, comparables: 16, suggestion: "Well above market; review at renewal." },
  6: { costPerSeat: 415, marketMedian: 424, confidence: 4, comparables: 15, suggestion: "Near market rate; monitor ahead of renewal." },
  7: { costPerSeat: 500, marketMedian: 442, confidence: 2, comparables: 8, suggestion: "Above market; consider renegotiation at renewal." },
  8: { costPerSeat: 400, marketMedian: 387, confidence: 5, comparables: 24, suggestion: "Near market rate; monitor ahead of renewal." },
  9: { costPerSeat: 380, marketMedian: 381, confidence: 5, comparables: 21, suggestion: "Near market rate; monitor ahead of renewal." },
  10: { costPerSeat: 440, marketMedian: 457, confidence: 3, comparables: 10, suggestion: "Below market; strong position at renewal." },
  11: { costPerSeat: 260, marketMedian: 253, confidence: 5, comparables: 27, suggestion: "Near market rate; monitor ahead of renewal." },
  12: { costPerSeat: 450, marketMedian: 455, confidence: 5, comparables: 22, suggestion: "Near market rate; monitor ahead of renewal." },
};

function MarketTooltip({ detail, pos }: { detail: { costPerSeat: number; marketMedian: number; confidence: number; suggestion: string }; pos: { x: number; y: number } }) {
  const delta = detail.costPerSeat - detail.marketMedian;
  const isAbove = delta > 0;
  const labels = ['', 'Insufficient', 'Low', 'Moderate', 'High', 'Excellent'];
  const tooltipWidth = 276;
  const margin = 10;
  const clampedX = Math.min(
    Math.max(pos.x, tooltipWidth / 2 + margin),
    (typeof window !== 'undefined' ? window.innerWidth : 1200) - tooltipWidth / 2 - margin
  );
  return (
    <div role="tooltip" className="lt-rate-tip" style={{ left: clampedX, top: pos.y }}>
      <div className="lt-rate-tip__head">
        <span aria-label={`${detail.confidence} of 5`} style={{ display: 'flex', gap: 1 }}>
          {[1, 2, 3, 4, 5].map(i => (
            <span key={i} aria-hidden="true" style={{ fontSize: 14, lineHeight: 1, color: i <= detail.confidence ? 'var(--ls-amber-dot)' : 'var(--ls-neutral-300)' }}>★</span>
          ))}
        </span>
        {labels[detail.confidence]} confidence
      </div>
      <div className="lt-rate-tip__body">
        <div><span>Your rate</span><strong style={{ color: 'var(--ls-text-heading)' }}>${detail.costPerSeat.toFixed(2)}/seat</strong></div>
        <div><span>Market median</span><span style={{ color: 'var(--ls-text-body)' }}>${detail.marketMedian.toFixed(2)}/seat</span></div>
        <div style={{ marginTop: 4, padding: '6px 10px', borderRadius: 6, background: isAbove ? 'var(--ls-status-danger-tint)' : 'var(--ls-status-success-tint)' }}>
          <strong style={{ color: isAbove ? 'var(--ls-status-danger-text)' : 'var(--ls-status-success-text)' }}>
            {isAbove ? `$${delta.toFixed(2)}/seat above market` : `$${Math.abs(delta).toFixed(2)}/seat below market`}
          </strong>
        </div>
      </div>
      <div className="lt-rate-tip__foot">
        <div className="ls-section-label" style={{ margin: '0 0 4px' }}>Suggestion</div>
        {detail.suggestion}
      </div>
    </div>
  );
}

export function LicenseTracker({
  onAIAssistantOpen = () => {},
  isAIDrawerOpen = false
}: LicenseTrackerProps) {
  const navigate = useNavigate();
  const [licenses, setLicenses] = useState<any[]>(mockLicenses);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [operatorFilter, setOperatorFilter] = useState('all');
  const [termFilter, setTermFilter] = useState('all');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showAddLicenseModal, setShowAddLicenseModal] = useState(false);
  const [selectedLicense, setSelectedLicense] = useState<any>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [requirements, setRequirements] = useRequirements();
  const flow = useCollectionFlow(requirements, setRequirements);
  const [tooltipState, setTooltipState] = useState<{ id: number; x: number; y: number } | null>(null);

  // The status shown in the table (production values). Filters use exactly this value.
  const getStatusLabel = (license: any): string => {
    if (license.status === 'Archived') return 'Archived';
    const d = license.daysUntilExpiration;
    if (license.status === 'Expired' || (typeof d === 'number' && d < 0)) return 'Expired';
    if (typeof d === 'number' && d <= 90) return 'Expiring Soon';
    return 'Active';
  };

  const STATUS_OPTIONS = ['Active', 'Expired', 'Archived', 'Expiring Soon'];
  const TERM_END_OPTIONS = [
    { value: 'month', label: 'Current month' },
    { value: '30', label: 'Last 30 days' },
    { value: '90', label: 'Last 90 days' },
    { value: '365', label: 'Last year' },
  ];
  const operatorOptions = Array.from(new Set(licenses.map((l) => l.operator).filter(Boolean))).sort((a, b) => a.localeCompare(b));

  const matchesTermEnd = (license: any) => {
    if (termFilter === 'all') return true;
    if (!isISODate(license.endDate)) return false;
    const end = new Date(license.endDate + 'T00:00:00');
    const now = new Date();
    if (termFilter === 'month') return end.getFullYear() === now.getFullYear() && end.getMonth() === now.getMonth();
    const days = daysFromNow(license.endDate);
    return days <= 0 && days >= -Number(termFilter);
  };

  const filteredLicenses = licenses.filter(license => {
    const q = searchTerm.toLowerCase();
    const matchesSearch = !q || (license.address || '').toLowerCase().includes(q) ||
                         license.city.toLowerCase().includes(q) ||
                         license.operator.toLowerCase().includes(q);
    return matchesSearch
      && (statusFilter === 'all' || getStatusLabel(license) === statusFilter)
      && (typeFilter === 'all' || license.type === typeFilter)
      && matchesTermEnd(license)
      && (operatorFilter === 'all' || license.operator === operatorFilter);
  });

  const getStatusBadge = (license: any) => {
    const label = getStatusLabel(license);
    const tone = ({ 'Active': 'green', 'Expiring Soon': 'amber', 'Expired': 'red', 'Archived': 'slate' } as const)[label as 'Active'] ?? 'slate';
    return <StatusBadge label={label} tone={tone} />;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // License action handlers
  const handleViewLicense = (license: any) => {
    setSelectedLicense(license);
    setIsDetailModalOpen(true);
  };

  const handleCloseDetailModal = () => {
    setSelectedLicense(null);
    setIsDetailModalOpen(false);
  };

  // The details form uses its own field names (agreementType, monthlyCost,
  // termStart…); map them back onto the tracker record being edited. The
  // record is identified by the license that was opened — the form carries no
  // record id, which is why saving used to change nothing.
  const handleSaveLicense = (form: any) => {
    if (!selectedLicense) return;
    const cost = Number(String(form.monthlyCost ?? '').replace(/,/g, ''));
    const seats = Number(String(form.seats ?? '').replace(/,/g, ''));
    setLicenses(prev => prev.map(l => {
      if (l.id !== selectedLicense.id) return l;
      const endDate = isISODate(form.termEnd) ? form.termEnd : l.endDate;
      return {
        ...l,
        licenseId: form.licenseId || l.licenseId,
        operator: form.operator || l.operator,
        type: toAgreementType(form.agreementType),
        status: form.status || l.status,
        size: form.size || l.size,
        seats: Number.isFinite(seats) && String(form.seats ?? '').trim() !== '' ? seats : l.seats,
        cost: Number.isFinite(cost) && String(form.monthlyCost ?? '').trim() !== '' ? cost : l.cost,
        address: [form.address1, form.address2].filter(Boolean).join(', ') || l.address,
        startDate: isISODate(form.termStart) ? form.termStart : l.startDate,
        endDate,
        daysUntilExpiration: isISODate(endDate) ? daysFromNow(endDate) : l.daysUntilExpiration,
        notificationPeriod: form.notificationPeriod || l.notificationPeriod,
        customer: form.owner || l.customer,
      };
    }));
    handleCloseDetailModal();
    toast.success('License saved');
  };

  const handleAddLicense = (newLicense: any) => {
    const nextId = Math.max(0, ...licenses.map(l => l.id)) + 1;
    const daysUntilExpiration = newLicense.termEnd
      ? Math.round((new Date(newLicense.termEnd).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      : 365;
    const monthlyCost = Number(String(newLicense.monthlyCost).replace(/,/g, '')) || 0;

    setLicenses(prev => [
      {
        id: nextId,
        city: newLicense.city || '—',
        type: toAgreementType(newLicense.agreementType),
        address: [newLicense.address1, newLicense.address2].filter(Boolean).join(', ') || '—',
        size: newLicense.size || '—',
        cost: monthlyCost,
        seats: Number(newLicense.seats) || 0,
        marketRateComparison: '0%',
        startDate: newLicense.termStart || '',
        endDate: newLicense.termEnd || '',
        operator: newLicense.operator || '—',
        status: newLicense.status || 'Active',
        paymentInfo: newLicense.paidBy || '—',
        daysUntilExpiration,
        hasContract: false,
        isActive: (newLicense.status || 'Active') === 'Active',
        isRenewable: newLicense.renewalMechanism === 'Auto-Renewal',
        name: newLicense.licenseId || `License ${nextId}`,
        property: newLicense.operator || '',
        location: [newLicense.city, newLicense.state].filter(Boolean).join(', '),
        licenseId: newLicense.licenseId,
        renewalMechanism: newLicense.renewalMechanism,
        contractType: newLicense.contractType,
        notificationPeriod: newLicense.notificationPeriod,
      },
      ...licenses,
    ]);
    toast.success(newLicense.licenseId ? `License ${newLicense.licenseId} added` : 'License added');
  };

  const handleEditLicense = (license: any) => {
    // In a real app, this would open an edit modal or navigate to edit page
    console.log('Editing license:', license.id);
    // For demo purposes, open the detail modal in edit mode
    handleViewLicense(license);
  };

  const handleUploadContract = (license: any) => {
    // In a real app, this would open a file upload modal
    console.log('Uploading contract for license:', license.id);
    // For demo purposes, simulate adding a contract
    setLicenses(prev => prev.map(l => 
      l.id === license.id 
        ? { ...l, hasContract: true }
        : l
    ));
  };

  const handleDownloadAgreement = (license: any) => {
    // In a real app, this would trigger a file download
    console.log('Downloading agreement for license:', license.id);
    // For demo purposes, just log the action
  };

  const handleRenewLicense = (license: any) => {
    // In a real app, this would start the renewal workflow
    console.log('Renewing license:', license.id);
    // For demo purposes, just log the action
  };

  const handleTerminateLicense = async (license: any) => {
    const ok = await confirmAction({
      title: `Terminate ${license.licenseId || 'this license'}?`,
      body: `${license.address || license.city} moves to Archived and leaves the tracker.`,
      confirmLabel: 'Terminate license',
    });
    if (!ok) return;
    const before = { status: license.status, isActive: license.isActive };
    setLicenses(prev => prev.map(l => (l.id === license.id ? { ...l, status: 'Archived', isActive: false } : l)));
    toast.success(`${license.licenseId || 'License'} terminated`, {
      action: { label: 'Undo', onClick: () => setLicenses(prev => prev.map(l => (l.id === license.id ? { ...l, ...before } : l))) },
    });
  };

  const handleFlagForReview = (license: any) => {
    // In a real app, this would add a flag/tag to the license
    console.log('Flagging license for review:', license.id);
    // For demo purposes, just log the action
  };

  /** The renewal requirement that holds this license's collection, or a new draft (saved when its collection is created). */
  const renewalFor = (license: any) => requirementForLicense(requirements, license.licenseId) ?? renewalRequirementFrom(license);

  const collectionItems = (license: any) => {
    const req = requirementForLicense(requirements, license.licenseId);
    if (!req?.collection) return [{ label: 'Create collection', run: () => flow.create(renewalFor(license)) }];
    return [
      { label: 'View collection', run: () => flow.view(req) },
      { label: 'Assess collection', run: () => flow.assess(req) },
      { label: 'Add space', run: () => flow.add(req) },
      { label: 'Update collection', run: () => flow.update(req) },
      // The collection flow asks for confirmation before removing.
      { label: 'Remove collection', run: () => flow.remove(req), danger: true },
    ];
  };

  const renderCollection = (license: any) => {
    const req = requirementForLicense(requirements, license.licenseId);
    if (req?.collection) {
      return (
        <CollectionPill
          req={req as typeof req & { collection: NonNullable<typeof req.collection> }}
          onOpen={() => flow.view(req)} onAssess={() => flow.assess(req)} onAdd={() => flow.add(req)} onUpdate={() => flow.update(req)}
        />
      );
    }
    return (
      <button type="button" onClick={() => flow.create(renewalFor(license))} className="ls-btn ls-btn--secondary ls-btn--sm"
        style={{ height: 28, padding: '0 10px', fontSize: 13, borderColor: 'var(--ls-border-control)' }}>
        Create collection
      </button>
    );
  };

  const agreements = licenses.filter((l) => l.status !== 'Archived').map(toAgreement);

  const exportCsv = () => downloadAgreementsCsv(agreements);

  const showTip = (e: React.SyntheticEvent, id: number, has: boolean) => {
    if (!has) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setTooltipState({ id, x: rect.left + rect.width / 2, y: rect.top });
  };

  const renderRate = (a: Agreement) => {
    if (a.rvm == null) return <span style={{ color: 'var(--ls-text-muted)' }}>—</span>;
    const detail = MARKET_RATE_DETAILS[a.rec.id];
    return (
      <div
        style={{ display: 'inline-block' }}
        tabIndex={detail ? 0 : undefined}
        onMouseEnter={(e) => showTip(e, a.rec.id, !!detail)}
        onFocus={(e) => showTip(e, a.rec.id, !!detail)}
        onMouseLeave={() => setTooltipState(null)}
        onBlur={() => setTooltipState(null)}
      >
        <span style={{ fontWeight: 600, color: a.rvm < 0 ? 'var(--ls-status-success-text)' : a.rvm > 5 ? 'var(--ls-status-danger-text)' : 'var(--ls-text-secondary)', cursor: detail ? 'help' : 'default' }}>
          {a.rvm > 0 ? '+' : ''}{a.rvm}%
        </span>
        {tooltipState && tooltipState.id === a.rec.id && detail && <MarketTooltip detail={detail} pos={{ x: tooltipState.x, y: tooltipState.y }} />}
      </div>
    );
  };

  return (
    <div className="min-h-screen" style={{ background: 'var(--ls-surface-app)' }}>
      <PageHeader
        variant="light"
        breadcrumb={["License Administrator"]}
        maxWidth={1280}
        icon={<FileText className="h-6 w-6" />}
        title="License Tracker"
        subtitle="All your workspace leases and licenses in one place."
        onAIAssistantOpen={onAIAssistantOpen}
        isAIDrawerOpen={isAIDrawerOpen}
      >
        <button type="button" onClick={() => setShowUploadModal(true)} className="ls-btn ls-btn--secondary"><Upload aria-hidden="true" />Import licenses</button>
        <button type="button" onClick={exportCsv} className="ls-btn ls-btn--secondary"><Download aria-hidden="true" />Export CSV</button>
        <button type="button" onClick={() => setShowAddLicenseModal(true)} className="ls-btn ls-btn--primary"><Plus aria-hidden="true" />Add license</button>
      </PageHeader>

      <div className="lt-page">
        <LicenseIndex
          agreements={agreements}
          onOpen={handleViewLicense}
          renderRate={renderRate}
          renderCollection={renderCollection}
          renderActions={(license) => (
            <LicenseActionsDropdown
              license={license}
              onViewDetails={() => handleViewLicense(license)}
              onViewPayments={() => navigate('/license/payments')}
              onViewTasks={() => navigate('/license/tasks')}
              onEdit={() => handleEditLicense(license)}
              collectionItems={collectionItems(license)}
              onCreateRequirement={() => navigate(`/transactions/list?fromLicense=${encodeURIComponent(license.licenseId)}`)}
              onTerminate={handleTerminateLicense}
            />
          )}
        />
      </div>

      {/* Modals */}
      <UploadLicenseModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        onSave={(fileName) => toast.info(`Importing licenses from ${fileName}`)}
      />

      <AddLicenseModal
        isOpen={showAddLicenseModal}
        onClose={() => setShowAddLicenseModal(false)}
        onSave={handleAddLicense}
      />

      <LicenseDetailModal
        key={selectedLicense?.id ?? 'none'}
        isOpen={isDetailModalOpen}
        licenseData={selectedLicense && {
          licenseId: selectedLicense.licenseId,
          operator: selectedLicense.operator,
          address1: selectedLicense.address,
          address2: '',
          city: String(selectedLicense.location || selectedLicense.city).split(',')[0].trim(),
          state: String(selectedLicense.location || '').split(',')[1]?.trim() || '',
          zip: '',
          agreementType: toAgreementType(selectedLicense.type),
          status: selectedLicense.status,
          size: selectedLicense.size,
          seats: String(selectedLicense.seats),
          monthlyCost: Number(selectedLicense.cost).toLocaleString('en-US'),
          annualizedCost: (Number(selectedLicense.cost) * 12).toLocaleString('en-US'),
          renewalMechanism: isISODate(selectedLicense.endDate) ? 'Renewal by Mutual Agreement' : 'Auto-Renewal',
          termStart: selectedLicense.startDate,
          termEnd: isISODate(selectedLicense.endDate) ? selectedLicense.endDate : '',
          notificationPeriod: selectedLicense.notificationPeriod,
          owner: selectedLicense.customer,
        }}
        onClose={handleCloseDetailModal}
        onSave={handleSaveLicense}
      />

      {flow.modals}
    </div>
  );
}