import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Search, X } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function AdminUsersPage({ mode = 'all' }) {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('All');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/users', {
        params: { search, approvalStatus: statusFilter },
      });
      setUsers(data.users || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const updateUser = async (id, patch, successMsg) => {
    try {
      await api.put(`/admin/users/${id}`, patch);
      toast.success(successMsg);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title={mode === 'roles' ? 'Role & Access Management' : 'User Management & Approvals'}
        description={
          mode === 'roles'
            ? 'Assign roles, activate or deactivate user accounts securely.'
            : 'Approve or reject newly registered accounts before granting dashboard access.'
        }
      />

      <div className="dash-card mb-5 flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            placeholder="Search by name or email..."
            className="dash-input pl-9"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="dash-input !w-auto">
          <option value="All">All Statuses</option>
          <option value="pending">Pending Approval</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <button type="button" onClick={load} className="btn-primary">
          Filter
        </button>
      </div>

      {loading ? (
        <LoadingState label="Loading users..." />
      ) : (
        <div className="dash-card overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3">User</th>
                <th className="py-3">Role</th>
                <th className="py-3">Approval</th>
                <th className="py-3">Registered</th>
                <th className="py-3">Active</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="py-3">
                    <p className="font-bold text-slate-900">{u.fullName}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="py-3">
                    {mode === 'roles' ? (
                      <select
                        value={u.role}
                        onChange={(e) => updateUser(u._id, { role: e.target.value }, 'Role updated.')}
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold capitalize"
                      >
                        <option value="trainee">Trainee</option>
                        <option value="trainer">Trainer</option>
                        <option value="admin">Admin</option>
                      </select>
                    ) : (
                      <Badge tone={u.role === 'admin' ? 'dark' : u.role === 'trainer' ? 'indigo' : 'sky'} className="capitalize">
                        {u.role}
                      </Badge>
                    )}
                  </td>
                  <td className="py-3">
                    <Badge
                      tone={
                        u.approvalStatus === 'approved'
                          ? 'emerald'
                          : u.approvalStatus === 'pending'
                            ? 'orange'
                            : 'rose'
                      }
                      className="capitalize"
                    >
                      {u.approvalStatus}
                    </Badge>
                  </td>
                  <td className="py-3 text-xs text-slate-500">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3">
                    <Badge tone={u.isActive ? 'emerald' : 'rose'}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      {u.approvalStatus === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateUser(u._id, { approvalStatus: 'approved' }, `${u.fullName} approved!`)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <Check className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => updateUser(u._id, { approvalStatus: 'rejected' }, `${u.fullName} rejected.`)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                          >
                            <X className="h-3.5 w-3.5" /> Reject
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          updateUser(
                            u._id,
                            { isActive: !u.isActive },
                            `Account ${u.isActive ? 'deactivated' : 'activated'}.`
                          )
                        }
                        className="btn-secondary !px-2.5 !py-1.5 text-xs"
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
