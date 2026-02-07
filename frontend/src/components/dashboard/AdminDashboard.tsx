'use client';

import { UserManagementTable } from './UserManagementTable';
import { AllJobsTable } from './AllJobsTable';
import { PopupManager } from './PopupManager';

export function AdminDashboard() {
  return (
    <div className="space-y-6">
      <PopupManager />
      <UserManagementTable />
      <AllJobsTable />
    </div>
  );
}
