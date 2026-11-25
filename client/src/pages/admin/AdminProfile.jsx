import React from 'react';
import { UserCircle, ShieldCheck, Mail, Calendar, Key, Server, Database } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminProfile() {
  const { user } = useAuth();

  return (
    <div className="max-w-4xl space-y-8 pb-12">
      
      {/* Header */}
      <div className="border-b border-surface-border pb-6">
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Admin Profile & Security Credentials
        </h1>
        <p className="text-xs sm:text-sm text-gray-400 mt-1">
          Review your administrator identity and system deployment attributes.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* User Badge Card */}
        <div className="p-6 bg-surface rounded-2xl border border-surface-border flex flex-col items-center text-center space-y-4">
          <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-500 text-white font-extrabold text-3xl flex items-center justify-center shadow-2xl">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">{user?.name}</h3>
            <p className="text-xs text-gray-400">{user?.email}</p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-purple-600/20 text-purple-300 border border-purple-500/30">
            System Administrator
          </span>
        </div>

        {/* Credentials & System Info */}
        <div className="md:col-span-2 p-6 bg-surface rounded-2xl border border-surface-border space-y-6">
          <h3 className="text-base font-bold text-white">Administrator Credentials</h3>

          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between p-3 bg-surface-elevated rounded-xl border border-surface-border">
              <div className="flex items-center space-x-2.5 text-gray-400">
                <Mail className="w-4 h-4 text-purple-400" />
                <span>Email Account</span>
              </div>
              <span className="font-semibold text-white">{user?.email}</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-surface-elevated rounded-xl border border-surface-border">
              <div className="flex items-center space-x-2.5 text-gray-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Role Permissions</span>
              </div>
              <span className="font-semibold text-emerald-400 uppercase">Super Admin (All Privileges)</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-surface-elevated rounded-xl border border-surface-border">
              <div className="flex items-center space-x-2.5 text-gray-400">
                <Database className="w-4 h-4 text-blue-400" />
                <span>MySQL Connection</span>
              </div>
              <span className="font-semibold text-blue-400">127.0.0.1:3306 (streammetrics)</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-surface-elevated rounded-xl border border-surface-border">
              <div className="flex items-center space-x-2.5 text-gray-400">
                <Server className="w-4 h-4 text-indigo-400" />
                <span>Streaming Engine</span>
              </div>
              <span className="font-semibold text-white">Express HTTP/1.1 Range (206)</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
