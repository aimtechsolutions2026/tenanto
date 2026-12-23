import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { User } from '@/types';
import { useAuth } from '@/features/auth/AuthContext';
import { toast } from 'sonner';
import {
  UserRound,
  Mail,
  Phone,
  Lock,
  Loader2,
  Save,
  Camera,
  X,
  Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address').optional().or(z.literal('')),
  mobile: z.string().min(10, 'Enter a valid mobile number').max(15, 'Mobile number too long'),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type ProfileForm = z.infer<typeof profileSchema>;
type PasswordForm = z.infer<typeof passwordSchema>;

export function TenantProfilePage() {
  const { user, updateUser, refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'profile' | 'password' | 'security'>('profile');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const profileForm = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      mobile: user?.mobile || '',
    },
  });

  const passwordForm = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileForm) => {
      const res = await api.patch<User | { data: User }>('/users/profile', data);
      return 'data' in res ? res.data : res;
    },
    onSuccess: (updatedUser) => {
      updateUser(updatedUser);
      toast.success('Profile updated successfully');
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const updatePasswordMutation = useMutation({
    mutationFn: (data: PasswordForm) => api.patch('/users/password', data),
    onSuccess: () => {
      passwordForm.reset();
      toast.success('Password updated successfully');
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const handleProfileSubmit = (data: ProfileForm) => {
    updateProfileMutation.mutate(data);
  };

  const handlePasswordSubmit = (data: PasswordForm) => {
    updatePasswordMutation.mutate(data);
  };

  return (
    <div className="page-container">
      <div className="mb-6">
        <h1 className="page-title">Profile Settings</h1>
        <p className="text-secondary-text">Manage your account information and security</p>
      </div>

      {/* Profile Header */}
      <div className="card mb-6">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-full bg-aqua/10 flex items-center justify-center text-aqua font-medium text-2xl">
            {user?.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-primary-text">{user?.name}</h2>
            <p className="text-secondary-text capitalize">{user?.role}</p>
            <p className="text-sm text-secondary-text mt-1">{user?.email || user?.mobile}</p>
          </div>
          <div className="badge-success">Active</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="card">
        <div className="flex border-b border-border">
          <button
            onClick={() => setActiveTab('profile')}
            className={cn(
              'px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
              activeTab === 'profile'
                ? 'border-aqua text-aqua'
                : 'border-transparent text-secondary-text hover:text-primary-text'
            )}
          >
            Profile
          </button>
          <button
            onClick={() => setActiveTab('password')}
            className={cn(
              'px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
              activeTab === 'password'
                ? 'border-aqua text-aqua'
                : 'border-transparent text-secondary-text hover:text-primary-text'
            )}
          >
            Security
          </button>
          <button
            onClick={() => setActiveTab('security')}
            className={cn(
              'px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
              activeTab === 'security'
                ? 'border-aqua text-aqua'
                : 'border-transparent text-secondary-text hover:text-primary-text'
            )}
          >
            Login Activity
          </button>
        </div>

        <div className="p-4">
          {activeTab === 'profile' && (
            <ProfileFormComponent
              form={profileForm}
              onSubmit={handleProfileSubmit}
              isSubmitting={updateProfileMutation.isPending}
            />
          )}

          {activeTab === 'password' && (
            <PasswordFormComponent
              form={passwordForm}
              onSubmit={handlePasswordSubmit}
              isSubmitting={updatePasswordMutation.isPending}
              showCurrentPassword={showCurrentPassword}
              setShowCurrentPassword={setShowCurrentPassword}
              showNewPassword={showNewPassword}
              setShowNewPassword={setShowNewPassword}
            />
          )}

          {activeTab === 'security' && (
            <SecurityTab />
          )}
        </div>
      </div>
    </div>
  );
}

function ProfileFormComponent({
  form,
  onSubmit,
  isSubmitting,
}: {
  form: ReturnType<typeof useForm<ProfileForm>>;
  onSubmit: (data: ProfileForm) => void;
  isSubmitting: boolean;
}) {
  const { register, handleSubmit, formState: { errors } } = form;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-md">
      <div>
        <label htmlFor="name" className="label">Full Name</label>
        <div className="relative">
          <UserRound className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-text" />
          <input
            {...register('name')}
            id="name"
            type="text"
            autoComplete="name"
            className={cn('input pl-10', errors.name && 'input-error')}
            disabled={isSubmitting}
          />
        </div>
        {errors.name && <p className="mt-1 text-sm text-danger">{errors.name.message}</p>}
      </div>

      <div>
        <label htmlFor="email" className="label">Email</label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-text" />
          <input
            {...register('email')}
            id="email"
            type="email"
            autoComplete="email"
            className={cn('input pl-10', errors.email && 'input-error')}
            disabled={isSubmitting}
          />
        </div>
        {errors.email && <p className="mt-1 text-sm text-danger">{errors.email.message}</p>}
      </div>

      <div>
        <label htmlFor="mobile" className="label">Mobile Number</label>
        <div className="relative">
          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-text" />
          <input
            {...register('mobile')}
            id="mobile"
            type="tel"
            autoComplete="tel"
            className={cn('input pl-10', errors.mobile && 'input-error')}
            disabled={isSubmitting}
          />
        </div>
        {errors.mobile && <p className="mt-1 text-sm text-danger">{errors.mobile.message}</p>}
      </div>

      <div className="flex gap-3 justify-end pt-4">
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <Save className="w-4 h-4" />
          Save Changes
        </button>
      </div>
    </form>
  );
}

function PasswordFormComponent({
  form,
  onSubmit,
  isSubmitting,
  showCurrentPassword,
  setShowCurrentPassword,
  showNewPassword,
  setShowNewPassword,
}: {
  form: ReturnType<typeof useForm<PasswordForm>>;
  onSubmit: (data: PasswordForm) => void;
  isSubmitting: boolean;
  showCurrentPassword: boolean;
  setShowCurrentPassword: (v: boolean) => void;
  showNewPassword: boolean;
  setShowNewPassword: (v: boolean) => void;
}) {
  const { register, handleSubmit, formState: { errors } } = form;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-md">
      <div>
        <label htmlFor="currentPassword" className="label">Current Password</label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-text" />
          <input
            {...register('currentPassword')}
            id="currentPassword"
            type={showCurrentPassword ? 'text' : 'password'}
            autoComplete="current-password"
            className={cn('input pl-10 pr-12', errors.currentPassword && 'input-error')}
            disabled={isSubmitting}
          />
          <button
            type="button"
            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-text hover:text-primary-text"
            aria-label={showCurrentPassword ? 'Hide password' : 'Show password'}
          >
            {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
        {errors.currentPassword && <p className="mt-1 text-sm text-danger">{errors.currentPassword.message}</p>}
      </div>

      <div>
        <label htmlFor="newPassword" className="label">New Password</label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-text" />
          <input
            {...register('newPassword')}
            id="newPassword"
            type={showNewPassword ? 'text' : 'password'}
            autoComplete="new-password"
            className={cn('input pl-10 pr-12', errors.newPassword && 'input-error')}
            disabled={isSubmitting}
          />
          <button
            type="button"
            onClick={() => setShowNewPassword(!showNewPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-text hover:text-primary-text"
            aria-label={showNewPassword ? 'Hide password' : 'Show password'}
          >
            {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
        {errors.newPassword && <p className="mt-1 text-sm text-danger">{errors.newPassword.message}</p>}
      </div>

      <div>
        <label htmlFor="confirmPassword" className="label">Confirm New Password</label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-text" />
          <input
            {...register('confirmPassword')}
            id="confirmPassword"
            type={showNewPassword ? 'text' : 'password'}
            autoComplete="new-password"
            className={cn('input pl-10', errors.confirmPassword && 'input-error')}
            disabled={isSubmitting}
          />
        </div>
        {errors.confirmPassword && <p className="mt-1 text-sm text-danger">{errors.confirmPassword.message}</p>}
      </div>

      <div className="flex gap-3 justify-end pt-4">
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <Save className="w-4 h-4" />
          Update Password
        </button>
      </div>
    </form>
  );
}

function SecurityTab() {
  // Mock login activity data
  const loginActivity = [
    { id: 1, device: 'Chrome on Windows', location: 'Mumbai, India', ip: '192.168.1.1', time: '2 hours ago', current: true },
    { id: 2, device: 'Safari on iPhone', location: 'Mumbai, India', ip: '192.168.1.1', time: '1 day ago', current: false },
    { id: 3, device: 'Chrome on Android', location: 'Delhi, India', ip: '10.0.0.1', time: '3 days ago', current: false },
    { id: 4, device: 'Firefox on Mac', location: 'Bangalore, India', ip: '172.16.0.1', time: '1 week ago', current: false },
  ];

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h3 className="text-lg font-semibold text-primary-text mb-4">Active Sessions</h3>
        <p className="text-secondary-text mb-4">Manage your active login sessions across devices</p>
        <div className="space-y-3">
          {loginActivity.map((session) => (
            <div
              key={session.id}
              className={cn(
                'flex items-center justify-between p-4 bg-background rounded-lg border border-border',
                session.current && 'border-aqua/50 bg-aqua/5'
              )}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-aqua/10 flex items-center justify-center text-aqua">
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-medium text-primary-text">{session.device}</p>
                  <p className="text-sm text-secondary-text">{session.location} • {session.ip}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={cn(
                  'text-sm px-2 py-1 rounded-full',
                  session.current ? 'bg-aqua/10 text-aqua' : 'bg-background text-secondary-text'
                )}>
                  {session.current ? 'Current' : session.time}
                </span>
                {!session.current && (
                  <button className="btn-ghost text-sm text-danger hover:bg-danger/10">
                    Revoke
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-6 border-t border-border">
        <h3 className="text-lg font-semibold text-primary-text mb-4">Security Settings</h3>
        <div className="space-y-4">
          <SecuritySetting
            title="Two-Factor Authentication"
            description="Add an extra layer of security to your account"
            actionLabel="Enable"
            variant="outline"
          />
          <SecuritySetting
            title="Login Notifications"
            description="Get notified when someone logs into your account"
            actionLabel="Manage"
            variant="ghost"
          />
          <SecuritySetting
            title="Password Manager"
            description="View and manage your saved passwords"
            actionLabel="View"
            variant="ghost"
          />
        </div>
      </div>
    </div>
  );
}

function SecuritySetting({
  title,
  description,
  actionLabel,
  variant,
}: {
  title: string;
  description: string;
  actionLabel: string;
  variant: 'outline' | 'ghost';
}) {
  return (
    <div className="flex items-center justify-between p-4 bg-background rounded-lg border border-border">
      <div>
        <p className="font-medium text-primary-text">{title}</p>
        <p className="text-sm text-secondary-text">{description}</p>
      </div>
      <button className={cn('btn-sm', variant === 'outline' ? 'btn-secondary' : 'btn-ghost')}>
        {actionLabel}
      </button>
    </div>
  );
}

import { Eye, EyeOff } from 'lucide-react';