import React, { useState } from 'react';
import { Plus, Trash2, Briefcase, Clock, Layers, ChevronDown, ChevronUp, Mail, MapPin, Printer, X, FileText, Check } from 'lucide-react';
import { formatDurationShort } from '../utils';

export default function ClientsView({ clients, addClient, deleteClient, projects, timeEntries, workspaceConfig }) {
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [expandedClientId, setExpandedClientId] = useState(null);
  
  // Invoice state
  const [invoiceClientId, setInvoiceClientId] = useState(null);

  // Custom Invoice Parameter Hooks
  const [taxRate, setTaxRate] = useState(0); // in percent
  const [discountRate, setDiscountRate] = useState(0); // in percent
  const [billingCompany, setBillingCompany] = useState('Wayne Enterprises\n1007 Mountain Drive\nGotham City');
  const [invoiceNotes, setInvoiceNotes] = useState('Thank you for your business! Please make payments within 30 days of invoice date.');

  const currencySymbol = workspaceConfig?.currency || '$';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!clientName.trim()) return;

    if (clients.some(c => c.name.toLowerCase() === clientName.trim().toLowerCase())) {
      alert('Client already exists!');
      return;
    }

    addClient({
      name: clientName.trim(),
      email: clientEmail.trim(),
      address: clientAddress.trim()
    });

    setClientName('');
    setClientEmail('');
    setClientAddress('');
  };

  const getClientStats = (clientId) => {
    const clientProjects = projects.filter(p => p.clientId === clientId);
    const projectIds = clientProjects.map(p => p.id);
    
    const clientEntries = timeEntries.filter(entry => projectIds.includes(entry.projectId));
    const totalDuration = clientEntries.reduce((sum, entry) => sum + entry.duration, 0);

    return {
      projectCount: clientProjects.length,
      totalDuration,
      entries: clientEntries,
      projectsList: clientProjects
    };
  };

  const toggleExpand = (id) => {
    setExpandedClientId(prev => prev === id ? null : id);
  };

  const handlePrint = () => {
    window.print();
  };

  // Compile invoice data
  const invoiceClient = clients.find(c => c.id === invoiceClientId);
  const invoiceStats = invoiceClientId ? getClientStats(invoiceClientId) : null;
  
  const billableEntries = invoiceStats ? invoiceStats.entries.filter(e => e.billable) : [];
  const totalBillableSeconds = billableEntries.reduce((sum, e) => sum + e.duration, 0);
  const totalBillableHours = totalBillableSeconds / 3600;

  const invoiceAmount = billableEntries.reduce((sum, entry) => {
    const project = projects.find(p => p.id === entry.projectId);
    const rate = project ? project.rate : 0;
    return sum + (entry.duration / 3600) * rate;
  }, 0);

  const subtotal = invoiceAmount;
  const discountVal = subtotal * (discountRate / 100);
  const taxVal = (subtotal - discountVal) * (taxRate / 100);
  const finalTotal = subtotal - discountVal + taxVal;

  return (
    <div className="animate-slide-in" style={{ maxWidth: '800px', position: 'relative' }}>
      <h1 style={{ marginBottom: '24px' }}>Clients</h1>

      {/* CREATE NEW CLIENT FORM */}
      <form onSubmit={handleSubmit} className="glass-card flex-col animate-slide-in" style={{ gap: '16px', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '18px', marginBottom: '8px' }}>Create New Client</h2>
        
        <div className="form-group">
          <label className="form-label">Client Name</label>
          <div style={{ position: 'relative' }}>
            <Briefcase size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-secondary)' }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '36px' }}
              placeholder="e.g. Acme Corp"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Contact Email</label>
          <div style={{ position: 'relative' }}>
            <Mail size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-secondary)' }} />
            <input
              type="email"
              className="form-input"
              style={{ paddingLeft: '36px' }}
              placeholder="e.g. billing@acme.com"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Billing Address</label>
          <textarea
            className="form-input"
            style={{ minHeight: '80px', resize: 'vertical' }}
            placeholder="e.g. 123 Enterprise Way, Suite 400"
            value={clientAddress}
            onChange={(e) => setClientAddress(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ height: '40px', width: 'fit-content' }}>
          <Plus size={16} />
          <span>Add Client</span>
        </button>
      </form>

      {/* CLIENTS LIST */}
      <div className="glass-card flex flex-col" style={{ gap: '0', padding: '0' }}>
        {clients.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            No clients created yet. Add one above to group your projects!
          </div>
        ) : (
          clients.map((client, index) => {
            const stats = getClientStats(client.id);
            const isExpanded = expandedClientId === client.id;
            return (
              <div
                key={client.id}
                style={{
                  borderBottom: index === clients.length - 1 ? 'none' : '1px solid var(--border-color)',
                  transition: 'var(--transition-premium)'
                }}
              >
                {/* Main Client Row */}
                <div
                  className="flex justify-between items-center"
                  style={{
                    padding: '16px 24px',
                    cursor: 'pointer',
                    userSelect: 'none'
                  }}
                  onClick={() => toggleExpand(client.id)}
                >
                  <div className="flex-col">
                    <div className="flex items-center gap-2" style={{ marginBottom: '4px' }}>
                      <Briefcase size={15} style={{ color: 'var(--color-accent)' }} />
                      <span style={{ fontWeight: '600', fontSize: '15px' }}>{client.name}</span>
                    </div>
                    
                    <div className="flex gap-4" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      <span className="flex items-center gap-1">
                        <Layers size={12} style={{ color: 'var(--text-muted)' }} />
                        {stats.projectCount} Project{stats.projectCount !== 1 ? 's' : ''}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={12} style={{ color: 'var(--text-muted)' }} />
                        Tracked: {formatDurationShort(stats.totalDuration)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setInvoiceClientId(client.id);
                      }}
                      className="btn btn-secondary"
                      style={{
                        padding: '6px 12px',
                        fontSize: '12px',
                        height: '32px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                      title="Compile Client invoice sheet"
                    >
                      <Printer size={13} />
                      <span>Invoice</span>
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteClient(client.id);
                      }}
                      style={{
                        border: 'none',
                        background: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '6px',
                        borderRadius: 'var(--radius-sm)',
                        transition: 'var(--transition-premium)'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-danger)'}
                      onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                    >
                      <Trash2 size={16} />
                    </button>
                    {isExpanded ? <ChevronUp size={18} style={{ color: 'var(--text-secondary)' }} /> : <ChevronDown size={18} style={{ color: 'var(--text-secondary)' }} />}
                  </div>
                </div>

                {/* Collapsible Details */}
                {isExpanded && (
                  <div className="animate-slide-in" style={{
                    padding: '0 24px 20px 24px',
                    fontSize: '13px',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    borderTop: '1px solid var(--border-color)',
                    paddingTop: '16px',
                    backgroundColor: 'rgba(255,255,255,0.01)'
                  }}>
                    {client.email && (
                      <div className="flex items-center gap-2">
                        <Mail size={14} style={{ color: 'var(--text-muted)' }} />
                        <span>Email: <a href={`mailto:${client.email}`} style={{ color: 'var(--color-accent)', textDecoration: 'none' }}>{client.email}</a></span>
                      </div>
                    )}
                    {client.address && (
                      <div className="flex items-start gap-2">
                        <MapPin size={14} style={{ color: 'var(--text-muted)', marginTop: '2px' }} />
                        <span>Address: <span style={{ color: 'var(--text-primary)' }}>{client.address}</span></span>
                      </div>
                    )}
                    {!client.email && !client.address && (
                      <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No billing details provided for this client.</span>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* CLIENT INVOICE BUILDER OVERLAY MODAL SHEET */}
      {invoiceClient && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(5, 5, 5, 0.85)',
          backdropFilter: 'blur(16px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
          padding: '24px'
        }}>
          {/* Main split-view container */}
          <div style={{
            display: 'flex',
            maxWidth: '1200px',
            width: '100%',
            height: '90vh',
            gap: '24px'
          }}>
            
            {/* LEFT PANEL: Live Controls */}
            <div className="glass-card flex-col hide-on-print" style={{
              flex: '1',
              padding: '24px',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              overflowY: 'auto',
              gap: '16px'
            }}>
              <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '8px' }}>Invoice Settings</h3>
              
              <div className="form-group">
                <label className="form-label">Billing Provider Address</label>
                <textarea
                  className="form-input"
                  style={{ height: '72px', resize: 'vertical', fontFamily: 'inherit' }}
                  value={billingCompany}
                  onChange={(e) => setBillingCompany(e.target.value)}
                />
              </div>

              <div className="flex gap-3">
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Tax Rate (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className="form-input"
                    value={taxRate}
                    onChange={(e) => setTaxRate(Number(e.target.value))}
                  />
                </div>
                
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Discount (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className="form-input"
                    value={discountRate}
                    onChange={(e) => setDiscountRate(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Footer Terms & Notes</label>
                <textarea
                  className="form-input"
                  style={{ height: '80px', resize: 'vertical', fontFamily: 'inherit' }}
                  value={invoiceNotes}
                  onChange={(e) => setInvoiceNotes(e.target.value)}
                />
              </div>
            </div>

            {/* RIGHT PANEL: Printable invoice paper */}
            <div className="glass-card animate-slide-in flex-col print-invoice-sheet" style={{
              flex: '2',
              background: 'var(--bg-primary)',
              border: '1px solid var(--border-light)',
              padding: '40px',
              overflowY: 'auto',
              position: 'relative'
            }}>
              {/* Modal Controls */}
              <div className="flex justify-end gap-3 hide-on-print" style={{
                position: 'absolute',
                top: '20px',
                right: '20px'
              }}>
                <button 
                  onClick={handlePrint}
                  className="btn btn-primary"
                  style={{ height: '36px', padding: '0 16px' }}
                >
                  <Printer size={15} />
                  <span>Print Invoice</span>
                </button>

                <button
                  onClick={() => setInvoiceClientId(null)}
                  className="btn btn-secondary"
                  style={{ width: '36px', height: '36px', padding: 0 }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* INVOICE DESIGN LAYOUT */}
              <div className="flex justify-between items-start" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '32px', marginBottom: '32px', marginTop: '16px' }}>
                <div className="flex-col">
                  <h1 style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px' }}>INVOICE</h1>
                  <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Invoice No: #INV-{Math.floor(1000 + Math.random() * 9000)}</span>
                  <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Date: {new Date().toLocaleDateString()}</span>
                </div>

                {/* Workspace Header */}
                <div className="flex-col" style={{ alignItems: 'flex-end', textAlign: 'right' }}>
                  <span style={{ fontSize: '20px', fontWeight: '700', color: 'var(--color-accent)' }}>{workspaceConfig.name || "Wayne's Workspace"}</span>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px', whiteSpace: 'pre-wrap', lineHeight: '1.4' }}>
                    {billingCompany}
                  </span>
                </div>
              </div>

              <div className="flex justify-between" style={{ marginBottom: '40px', gap: '20px', flexWrap: 'wrap' }}>
                {/* Billed To client profile */}
                <div className="flex-col" style={{ minWidth: '200px' }}>
                  <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>Billed To:</span>
                  <span style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>{invoiceClient.name}</span>
                  {invoiceClient.email && <span style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>{invoiceClient.email}</span>}
                  {invoiceClient.address && <span style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '6px', whiteSpace: 'pre-wrap', lineHeight: '1.4' }}>{invoiceClient.address}</span>}
                </div>

                {/* Invoice Summary */}
                <div className="flex-col" style={{ alignItems: 'flex-end', textAlign: 'right', minWidth: '200px' }}>
                  <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>Billing Summary:</span>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Total Billed Hours: <strong>{totalBillableHours.toFixed(2)} hrs</strong></span>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>Billed Projects: <strong>{invoiceStats.projectCount}</strong></span>
                </div>
              </div>

              {/* Billable Log entries Table */}
              <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '12px', color: 'var(--text-primary)' }}>Service Items Breakdown</h3>
              
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '13px',
                color: 'var(--text-secondary)',
                marginBottom: '32px'
              }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-color)', textAlign: 'left', fontWeight: '600', color: 'var(--text-primary)' }}>
                    <th style={{ padding: '8px 12px' }}>Description</th>
                    <th style={{ padding: '8px 12px' }}>Project</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center' }}>Hours</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right' }}>Rate</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {billableEntries.map((entry) => {
                    const project = projects.find(p => p.id === entry.projectId);
                    const rate = project ? project.rate : 0;
                    const hours = entry.duration / 3600;
                    const total = hours * rate;

                    return (
                      <tr key={entry.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '12px' }}>{entry.description || 'Consulting / Track Services'}</td>
                        <td style={{ padding: '12px' }}>{project ? project.name : 'Unassigned'}</td>
                        <td style={{ padding: '12px', textAlign: 'center', fontFamily: 'monospace' }}>{hours.toFixed(2)}</td>
                        <td style={{ padding: '12px', textAlign: 'right', fontFamily: 'monospace' }}>{currencySymbol}{rate.toFixed(2)}/hr</td>
                        <td style={{ padding: '12px', textAlign: 'right', fontFamily: 'monospace', color: 'var(--text-primary)' }}>{currencySymbol}{total.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                  {billableEntries.length === 0 && (
                    <tr>
                      <td colSpan="5" style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        No billable entries logged for this client during the tracking period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Invoice Totals Breakdown */}
              <div className="flex justify-end" style={{ borderTop: '2px solid var(--border-color)', paddingTop: '20px' }}>
                <div className="flex-col" style={{ alignItems: 'flex-end', textAlign: 'right', gap: '8px', minWidth: '240px' }}>
                  <div className="flex justify-between w-full" style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                    <span>Subtotal:</span>
                    <span>{currencySymbol}{subtotal.toFixed(2)}</span>
                  </div>
                  {discountRate > 0 && (
                    <div className="flex justify-between w-full" style={{ fontSize: '13px', color: 'var(--color-danger)' }}>
                      <span>Discount ({discountRate}%):</span>
                      <span>-{currencySymbol}{discountVal.toFixed(2)}</span>
                    </div>
                  )}
                  {taxRate > 0 && (
                    <div className="flex justify-between w-full" style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      <span>Tax ({taxRate}%):</span>
                      <span>+{currencySymbol}{taxVal.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between w-full" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '8px', marginTop: '4px' }}>
                    <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-muted)' }}>Grand Total Due:</span>
                    <span style={{ fontSize: '22px', fontWeight: '800', color: 'var(--color-success)', fontFamily: 'monospace' }}>
                      {currencySymbol}{finalTotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
              
              {/* Invoice Footer note */}
              <div style={{ marginTop: '56px', paddingTop: '16px', borderTop: '1px solid var(--border-color)', textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)', whiteSpace: 'pre-wrap' }}>
                {invoiceNotes}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
