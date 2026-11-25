import React, { useState, useEffect } from 'react';
import { Users, Search, ShieldCheck, ShieldAlert, CheckCircle2, XCircle, Clock, Star, Play } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function UserManagement() {
  const { user: currentAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (roleFilter) params.append('role', roleFilter);
      if (statusFilter !== '') params.append('status', statusFilter);

      const res = await api.get(`/admin/users?${params.toString()}`);
      if (res.data.success) {
        setUsers(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [search, roleFilter, statusFilter]);

  const handleToggleStatus = async (user) => {
    if (user.id === currentAdmin.id) {
      alert('You cannot deactivate your own administrative account.');
      return;
    }
    const newStatus = user.is_active ? 0 : 1;
    try {
      await api.put(`/admin/users/${user.id}/status`, { is_active: newStatus });
      fetchUsers();
    } catch (err) {
      alert('Failed to update user status.');
    }
  };

  const handleToggleRole = async (user) => {
    if (user.id === currentAdmin.id) {
      alert('You cannot change your own role.');
      return;
    }
    const newRole = user.role === 'admin' ? 'user' : 'admin';
    if (!window.confirm(`Change ${user.name}'s role to ${newRole.toUpperCase()}?`)) return;
    try {
      await api.put(`/admin/users/${user.id}/status`, { role: newRole });
      fetchUsers();
    } catch (err) {
      alert('Failed to change user role.');
    }
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* Header */}
      <div className="border-b border-surface-border pb-6">
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          User Management & Access Control
        </h1>
        <p className="text-xs sm:text-sm text-gray-400 mt-1">
          Review registered accounts, viewing activity statistics, and role-based authorization.
        </p>
      </div>

      {/* Search & Filters */}
      <div className="p-4 bg-surface rounded-2xl border border-surface-border flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-surface-elevated text-xs text-gray-200 pl-9 pr-4 py-2 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
          />
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="bg-surface-elevated text-xs text-gray-200 py-2 px-3 rounded-xl border border-surface-border"
          >
            <option value="">All Roles</option>
            <option value="user">Viewer (User)</option>
            <option value="admin">Administrator</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-surface-elevated text-xs text-gray-200 py-2 px-3 rounded-xl border border-surface-border"
          >
            <option value="">All Statuses</option>
            <option value="1">Active</option>
            <option value="0">Deactivated</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-surface rounded-2xl border border-surface-border overflow-hidden">
        {loading ? (
          <div className="py-20 flex justify-center">
            <div className="w-10 h-10 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-border bg-surface-elevated/50 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                  <th className="py-3.5 px-4">User</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Sessions</th>
                  <th className="py-3.5 px-4">Watch Time</th>
                  <th className="py-3.5 px-4">Ratings</th>
                  <th className="py-3.5 px-4">Joined Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border/60 text-xs">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-elevated/40 transition-colors">
                    
                    {/* User Profile */}
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-500 text-white font-bold text-xs flex items-center justify-center">
                          {u.name?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-white">{u.name}</div>
                          <div className="text-[10px] text-gray-400">{u.email}</div>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                        u.role === 'admin' 
                          ? 'bg-purple-950/60 text-purple-300 border border-purple-800/40' 
                          : 'bg-zinc-800 text-gray-300'
                      }`}>
                        {u.role}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        u.is_active 
                          ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/40' 
                          : 'bg-rose-950/60 text-rose-400 border border-rose-800/40'
                      }`}>
                        {u.is_active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>

                    {/* Sessions count */}
                    <td className="py-3 px-4 font-semibold text-white">
                      {u.sessions_count || 0}
                    </td>

                    {/* Watch hours */}
                    <td className="py-3 px-4 text-cyan-400 font-mono">
                      {u.watch_hours || 0} hrs
                    </td>

                    {/* Ratings count */}
                    <td className="py-3 px-4 text-amber-400">
                      ★ {u.ratings_count || 0}
                    </td>

                    {/* Joined date */}
                    <td className="py-3 px-4 text-gray-400 text-[11px]">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleToggleStatus(u)}
                          title={u.is_active ? 'Deactivate Account' : 'Activate Account'}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-colors ${
                            u.is_active 
                              ? 'bg-rose-950/40 text-rose-400 hover:bg-rose-900/40 border border-rose-800/40' 
                              : 'bg-emerald-950/40 text-emerald-400 hover:bg-emerald-900/40 border border-emerald-800/40'
                          }`}
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>

                        <button
                          onClick={() => handleToggleRole(u)}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase bg-surface-elevated hover:bg-surface-highlight text-gray-300 border border-surface-border transition-colors"
                        >
                          {u.role === 'admin' ? 'Demote' : 'Make Admin'}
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

    </div>
  );
}
