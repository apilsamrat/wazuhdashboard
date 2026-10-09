'use client';

import React, { useState } from 'react';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function ChangePasswordModal({ isOpen, onClose, onSuccess }: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  // Real-time policy validation checks
  const hasMinLength = newPassword.length >= 8 && newPassword.length <= 64;
  const hasUpper = /[A-Z]/.test(newPassword);
  const hasLower = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecial = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const isFormValid =
    currentPassword.length > 0 &&
    hasMinLength &&
    hasUpper &&
    hasLower &&
    hasNumber &&
    hasSpecial &&
    passwordsMatch;

  const handleClose = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError(null);
    setSuccessMessage(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;

    setIsSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await fetch('/api/wazuh/manager/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to update manager password.');
      }

      setSuccessMessage(data.data?.message || 'Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      if (onSuccess) {
        onSuccess();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error updating manager password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs animate-in fade-in">
      <div className="relative w-full max-w-lg rounded-xl bg-white dark:bg-[#0d1117] border border-zinc-200 dark:border-[#1c2738] shadow-2xl p-5 sm:p-6 text-left space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-zinc-200 dark:border-[#1c2738] pb-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#e01e37]/10 text-[#e01e37] border border-[#e01e37]/20">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-mono font-bold uppercase text-zinc-900 dark:text-white">
                Change Manager Password
              </h3>
              <p className="text-[11px] font-mono text-zinc-400">
                Update credentials for Wazuh Manager API authentication
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 rounded text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#131924] transition cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Error notification */}
        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs font-mono text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* Success message */}
        {successMessage ? (
          <div className="space-y-4 py-2 font-mono">
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-400">
              <div className="flex items-center gap-2 font-bold mb-1">
                ✓ Password Updated
              </div>
              <p className="text-[11px]">{successMessage}</p>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-1.5 text-xs font-semibold rounded-md bg-[#e01e37] hover:bg-[#c1121f] text-white transition cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* Password Form */
          <form onSubmit={handleSubmit} className="space-y-3 font-mono">
            {/* Callout */}
            <div className="p-2.5 rounded-lg bg-zinc-50 dark:bg-[#07090e] border border-zinc-200 dark:border-[#1c2738] text-[10px] text-zinc-400">
              Updates the local Wazuh Manager credential and synchronizes the secure server-side session.
            </div>

            {/* Current Password */}
            <div>
              <label htmlFor="current-pw" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Current Password <span className="text-[#e01e37]">*</span>
              </label>
              <div className="relative">
                <input
                  id="current-pw"
                  type={showCurrent ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  placeholder="Enter current password"
                  className="w-full px-3 py-2 pr-9 text-xs bg-zinc-50 dark:bg-[#07090e] border border-zinc-200 dark:border-[#1c2738] rounded-md text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-[#e01e37] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 cursor-pointer text-xs"
                >
                  {showCurrent ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label htmlFor="new-pw" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                New Password <span className="text-[#e01e37]">*</span>
              </label>
              <div className="relative">
                <input
                  id="new-pw"
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  placeholder="Enter new strong password"
                  className="w-full px-3 py-2 pr-9 text-xs bg-zinc-50 dark:bg-[#07090e] border border-zinc-200 dark:border-[#1c2738] rounded-md text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-[#e01e37] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 cursor-pointer text-xs"
                >
                  {showNew ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="confirm-pw" className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Confirm New Password <span className="text-[#e01e37]">*</span>
              </label>
              <div className="relative">
                <input
                  id="confirm-pw"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder="Re-enter new password"
                  className="w-full px-3 py-2 pr-9 text-xs bg-zinc-50 dark:bg-[#07090e] border border-zinc-200 dark:border-[#1c2738] rounded-md text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-[#e01e37] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 cursor-pointer text-xs"
                >
                  {showConfirm ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {/* Validation Checklist */}
            <div className="p-2.5 rounded-lg bg-zinc-50 dark:bg-[#07090e] border border-zinc-200 dark:border-[#1c2738] text-[10px] space-y-1">
              <div className="flex items-center gap-1.5">
                <span className={hasMinLength ? 'text-emerald-500' : 'text-zinc-500'}>
                  {hasMinLength ? '✓' : '•'} 8 to 64 characters
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={hasUpper && hasLower ? 'text-emerald-500' : 'text-zinc-500'}>
                  {hasUpper && hasLower ? '✓' : '•'} Uppercase and lowercase letters
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={hasNumber && hasSpecial ? 'text-emerald-500' : 'text-zinc-500'}>
                  {hasNumber && hasSpecial ? '✓' : '•'} At least 1 number and 1 special symbol
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={passwordsMatch ? 'text-emerald-500' : 'text-zinc-500'}>
                  {passwordsMatch ? '✓' : '•'} Passwords match
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-2 border-t border-zinc-200 dark:border-[#1c2738] flex justify-end gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-3 py-1.5 text-xs text-zinc-500 hover:text-zinc-300 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!isFormValid || isSubmitting}
                className="px-4 py-1.5 text-xs font-semibold rounded-md bg-[#e01e37] hover:bg-[#c1121f] text-white disabled:opacity-40 transition cursor-pointer"
              >
                {isSubmitting ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
