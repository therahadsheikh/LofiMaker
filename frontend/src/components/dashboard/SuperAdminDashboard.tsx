'use client';

import { SystemStats } from './SystemStats';
import { UserManagementTable } from './UserManagementTable';
import { AllJobsTable } from './AllJobsTable';
import { PopupManager } from './PopupManager';
import { PricingManager } from './PricingManager';
import { GlobalSettings } from './GlobalSettings';
import { AffiliateManager } from './AffiliateManager';

export function SuperAdminDashboard() {
  return (
    <div className="space-y-6">
      <SystemStats />
      <PricingManager />
      <GlobalSettings />
      <AffiliateManager />
      <PopupManager />
      <UserManagementTable />
      <AllJobsTable />
    </div>
  );
}
