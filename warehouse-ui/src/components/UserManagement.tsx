import React, { useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { api } from '../api';
import { 
  Users, 
  UserPlus, 
  KeyRound, 
  Trash2, 
  AlertCircle, 
  Check, 
  X, 
  Lock 
} from 'lucide-react';

export const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [newUsername, setNewUsername] = useState<string>('');
  const [newEmail, setNewEmail] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [newRole, setNewRole] = useState<UserRole>('Technician');

  const [resetTargetUser, setResetTargetUser] = useState<User | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState<string>('');

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const data = await api.getUsers();
      setUsers(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load users list.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const created = await api.createUser({
        username: newUsername.trim(),
        email: newEmail.trim(),
        password: newPassword,
        role: newRole,
      });
      setSuccess(`User ${created.username} created with role ${created.role}.`);
      setIsCreateOpen(false);
      setNewUsername('');
      setNewEmail('');
      setNewPassword('');
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Failed to create user.');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTargetUser) return;
    setError('');
    setSuccess('');
    try {
      const res = await api.resetPassword(resetTargetUser.id, resetPasswordVal);
      setSuccess(res.message);
      setResetTargetUser(null);
      setResetPasswordVal('');
    } catch (err: any) {
      setError(err.message || 'Failed to reset password.');
    }
  };

  const handleToggleActive = async (user: User) => {
    setError('');
    setSuccess('');
    try {
      await api.updateUser(user.id, { is_active: !user.is_active });
      setSuccess(`User ${user.username} status updated to ${!user.is_active ? 'Active' : 'Inactive'}.`);
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Failed to update user status.');
    }
  };

  const handleDeleteUser = async (user: User) => {
    if (!window.confirm(`Are you sure you want to remove user ${user.username}?`)) return;
    setError('');
    setSuccess('');
    try {
      await api.deleteUser(user.id);
      setSuccess(`User ${user.username} deleted.`);
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Failed to delete user.');
    }
  };

  return (
    <div className="space-y-6" data-testid="user-management-page">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1C1C1C]">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <span>User Administration</span>
          </h2>
          <p className="text-xs text-[#888888] mt-0.5">
            Manage employee access, assign operational roles, and reset credentials
          </p>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          className="btn-primary text-xs px-3.5 py-1.5 self-start sm:self-auto"
          data-testid="btn-open-create-user"
        >
          <UserPlus className="w-3.5 h-3.5 mr-1.5" />
          <span>Add User</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#201012] border border-[#40181C] text-[#F87171] text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 rounded-lg bg-[#0E1F14] border border-[#1A3D26] text-[#4ADE80] text-xs flex items-center space-x-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-[#0E0E0E] p-5 rounded-xl border border-[#1F1F1F]">
        {isLoading ? (
          <div className="p-8 text-center text-xs text-[#888888] font-mono">Loading users...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#CCCCCC]">
              <thead>
                <tr className="border-b border-[#1F1F1F] text-[#777777] font-mono text-[11px]">
                  <th className="py-2.5 px-3">Username</th>
                  <th className="py-2.5 px-3">Email</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A1A]">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-[#141414] transition-colors">
                    <td className="py-2.5 px-3 font-mono font-bold text-white">{u.username}</td>
                    <td className="py-2.5 px-3 text-[#777777] font-mono text-[11px]">{u.email || '—'}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#1C1C1C] text-white">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                        u.is_active ? 'bg-[#102416] text-[#4ADE80]' : 'bg-[#2D1519] text-[#F87171]'
                      }`}>
                        {u.is_active ? 'ACTIVE' : 'DEACTIVATED'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => {
                            setResetTargetUser(u);
                            setResetPasswordVal('');
                          }}
                          className="btn-secondary py-1 px-2 text-[11px]"
                          title="Reset Password"
                        >
                          Reset Pass
                        </button>
                        <button
                          onClick={() => handleToggleActive(u)}
                          className="btn-secondary py-1 px-2 text-[11px]"
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        {u.role !== 'Admin' && (
                          <button
                            onClick={() => handleDeleteUser(u)}
                            className="p-1 rounded text-[#777777] hover:text-[#F87171]"
                            title="Delete User"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create User Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#111111] border border-[#222222] rounded-xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-3">
              <h3 className="text-sm font-bold text-white font-mono flex items-center space-x-2">
                <UserPlus className="w-4 h-4 text-white" />
                <span>Create User</span>
              </h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-[#777777] hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs text-[#A1A1A1]">Username</label>
                <input
                  type="text"
                  required
                  value={newUsername}
                  onChange={e => setNewUsername(e.target.value)}
                  className="sirnik-input text-xs font-mono"
                  placeholder="e.g. technician_2"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[#A1A1A1]">Email Address</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={e => setNewEmail(e.target.value)}
                  className="sirnik-input text-xs"
                  placeholder="employee@warehouse.internal"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[#A1A1A1]">Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  className="sirnik-input text-xs font-mono"
                  placeholder="••••••••••••"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[#A1A1A1]">Role</label>
                <select
                  value={newRole}
                  onChange={e => setNewRole(e.target.value as UserRole)}
                  className="sirnik-input text-xs font-mono"
                >
                  <option value="Technician">Technician (Load & Unload)</option>
                  <option value="Auditor">Auditor (Read-Only & Dashboard)</option>
                  <option value="Admin">Admin (Full Access)</option>
                </select>
              </div>

              <div className="pt-2 flex items-center space-x-2">
                <button
                  type="submit"
                  className="flex-1 btn-primary py-2 text-xs"
                >
                  Create User
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="btn-secondary py-2 px-3 text-xs"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTargetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-[#111111] border border-[#222222] rounded-xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-3">
              <h3 className="text-xs font-bold text-white font-mono flex items-center space-x-2">
                <Lock className="w-3.5 h-3.5 text-white" />
                <span>Reset Password: {resetTargetUser.username}</span>
              </h3>
              <button onClick={() => setResetTargetUser(null)} className="text-[#777777] hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs text-[#A1A1A1]">New Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={resetPasswordVal}
                  onChange={e => setResetPasswordVal(e.target.value)}
                  className="sirnik-input text-xs font-mono"
                  placeholder="••••••••••••"
                />
              </div>

              <div className="pt-2 flex items-center space-x-2">
                <button
                  type="submit"
                  className="flex-1 btn-primary py-2 text-xs"
                >
                  Update
                </button>
                <button
                  type="button"
                  onClick={() => setResetTargetUser(null)}
                  className="btn-secondary py-2 px-3 text-xs"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
