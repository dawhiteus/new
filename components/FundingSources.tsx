import React, { useState } from 'react';
import { PageHeader } from './PageHeader';
import { StatusBadge } from './wm/ds';
import { MoreHorizontal, Plus } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';
import { confirmAction } from './ui/confirm';
import { toast } from './ui/toast';
import { FundingSourceModal, FUNDING_TYPES, ACCOUNT_TYPES } from './FundingSourceModal';

interface FundingSource {
  id: string;
  name: string;
  type: 'Direct Billing' | 'Corporate Card' | 'Budget Allocation' | 'Purchase Order' | 'Marketplace Account';
  status: 'Active' | 'Inactive' | 'Pending';
  associatedLicenses: number;
  bankName?: string;
  accountNumber?: string;
  routingNumber?: string;
  accountType?: string;
}

interface FundingSourceFormData {
  name: string;
  type: string;
  bankName: string;
  accountNumber: string;
  routingNumber: string;
  accountType: string;
}

const mockFundingSources: FundingSource[] = [
  {
    id: '1',
    name: 'Dallas Expansion 1',
    type: 'Direct Billing',
    status: 'Active',
    associatedLicenses: 3,
    bankName: 'Northwind Bank',
    accountNumber: '5483980',
    routingNumber: '990000001',
    accountType: 'Business Checking'
  },
  {
    id: '2',
    name: 'Seattle Operations',
    type: 'Corporate Card',
    status: 'Active',
    associatedLicenses: 7,
    bankName: 'Contoso Bank',
    accountNumber: '7829456',
    routingNumber: '990000002',
    accountType: 'Business Checking'
  },
  {
    id: '3',
    name: 'Chicago Remote Hub',
    type: 'Budget Allocation',
    status: 'Active',
    associatedLicenses: 12,
    bankName: 'Fabrikam Credit Union',
    accountNumber: '3847291',
    routingNumber: '990000003',
    accountType: 'Business Savings'
  },
  {
    id: '4',
    name: 'London Office Setup',
    type: 'Purchase Order',
    status: 'Pending',
    associatedLicenses: 5,
    bankName: 'Harbor Trust',
    accountNumber: '9274638',
    routingNumber: '990000004',
    accountType: 'Business Checking'
  },
  {
    id: '5',
    name: 'Legacy NYC Account',
    type: 'Direct Billing',
    status: 'Inactive',
    associatedLicenses: 0,
    bankName: 'Lakeview Savings',
    accountNumber: '1847395',
    routingNumber: '990000005',
    accountType: 'Business Checking'
  }
];

interface FundingSourcesProps {
  onAIAssistantOpen?: () => void;
  isAIDrawerOpen?: boolean;
}

export function FundingSources({
  onAIAssistantOpen = () => {},
  isAIDrawerOpen = false
}: FundingSourcesProps) {
  const [fundingSources, setFundingSources] = useState<FundingSource[]>(mockFundingSources);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<FundingSource | null>(null);

  const labelOf = (list: { value: string; label: string }[], v: string) => list.find((o) => o.value === v)?.label ?? v;
  const slugOf = (list: { value: string; label: string }[], label?: string) => list.find((o) => o.label === label)?.value ?? '';

  const handleAddFundingSource = () => {
    setEditingSource(null);
    setIsModalOpen(true);
  };

  const handleEditFundingSource = (source: FundingSource) => {
    setEditingSource(source);
    setIsModalOpen(true);
  };

  const handleDeleteFundingSource = async (source: FundingSource) => {
    const body = source.associatedLicenses > 0
      ? `${source.associatedLicenses} license${source.associatedLicenses === 1 ? '' : 's'} use it and will need a new funding source.`
      : 'No licenses use it.';
    if (!(await confirmAction({ title: `Delete ${source.name}?`, body, confirmLabel: 'Delete' }))) return;
    const before = fundingSources;
    setFundingSources(prev => prev.filter(s => s.id !== source.id));
    toast.success(`${source.name} deleted`, { action: { label: 'Undo', onClick: () => setFundingSources(before) } });
  };

  const handleSaveFundingSource = (formData: FundingSourceFormData) => {
    if (editingSource) {
      // Update existing source
      setFundingSources(prev => prev.map(source => 
        source.id === editingSource.id 
          ? {
              ...source,
              name: formData.name,
              type: labelOf(FUNDING_TYPES, formData.type) as FundingSource['type'],
              bankName: formData.bankName,
              accountNumber: formData.accountNumber,
              routingNumber: formData.routingNumber,
              accountType: formData.accountType ? labelOf(ACCOUNT_TYPES, formData.accountType) : undefined,
            }
          : source
      ));
    } else {
      // Add new source
      const newSource: FundingSource = {
        id: Date.now().toString(),
        name: formData.name,
        type: labelOf(FUNDING_TYPES, formData.type) as FundingSource['type'],
        status: 'Active',
        associatedLicenses: 0,
        bankName: formData.bankName,
        accountNumber: formData.accountNumber,
        routingNumber: formData.routingNumber,
        accountType: formData.accountType ? labelOf(ACCOUNT_TYPES, formData.accountType) : undefined,
      };
      setFundingSources(prev => [...prev, newSource]);
    }
    toast.success(editingSource ? `${formData.name} saved` : `${formData.name} added`);
  };

  return (
    <div className="min-h-screen" style={{ background: 'var(--ls-surface-page)' }}>
      <PageHeader
        variant="light"
        breadcrumb={["License Administrator"]}
        maxWidth={1280}
        title="Funding sources"
        subtitle="Manage the funding sources used to pay for workspace licenses."
        onAIAssistantOpen={onAIAssistantOpen}
        isAIDrawerOpen={isAIDrawerOpen}
      >
        <button type="button" className="ls-btn ls-btn--primary" onClick={handleAddFundingSource}>
          <Plus aria-hidden="true" />
          Add funding source
        </button>
      </PageHeader>

      <div className="px-4 sm:px-8 pt-4 pb-12 max-w-7xl mx-auto">
        <div className="ls-card" style={{ padding: 0, overflow: 'hidden' }}>
          {fundingSources.length === 0 ? (
            <div className="ls-empty">
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: 'var(--ls-text-heading)' }}>No funding sources yet</h3>
              <p style={{ margin: 0, fontSize: 14 }}>Add a funding source to pay for workspace licenses.</p>
              <button type="button" className="ls-btn ls-btn--primary" onClick={handleAddFundingSource}>
                <Plus aria-hidden="true" />
                Add funding source
              </button>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="ls-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Bank</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Licenses</th>
                    <th style={{ width: 48 }}><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {fundingSources.map((source) => (
                    <tr key={source.id}>
                      <td className="is-truncate" title={source.name}><strong>{source.name}</strong></td>
                      <td>{source.type}</td>
                      <td className="is-truncate" title={source.bankName}>{source.bankName || '—'}</td>
                      <td><StatusBadge label={source.status} /></td>
                      <td style={{ textAlign: 'right' }}>{source.associatedLicenses}</td>
                      <td style={{ textAlign: 'right' }}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button type="button" className="ls-btn ls-btn--ghost ls-btn--icon ls-btn--sm" style={{ width: 32 }} aria-label={`Actions for ${source.name}`}>
                              <MoreHorizontal aria-hidden="true" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => handleEditFundingSource(source)}>Edit details</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onSelect={() => { void handleDeleteFundingSource(source); }}>Delete</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <FundingSourceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveFundingSource}
        initialData={editingSource ? {
          name: editingSource.name,
          type: slugOf(FUNDING_TYPES, editingSource.type),
          bankName: editingSource.bankName || '',
          accountNumber: editingSource.accountNumber || '',
          routingNumber: editingSource.routingNumber || '',
          accountType: slugOf(ACCOUNT_TYPES, editingSource.accountType),
        } : undefined}
        isEditing={!!editingSource}
      />
    </div>
  );
}
