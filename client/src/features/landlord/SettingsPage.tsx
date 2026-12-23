import { useState } from 'react';
import { useAuth, user, logout } from '@/features/auth/AuthContext';
import { toast } from 'sonner';
import {
  Bell,
  Shield,
  Palette,
  Globe,
  Download,
  Database,
  Trash2,
  Loader2,
  Save,
  ToggleLeft,
  ToggleRight,
  LogOut,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function SettingsPage() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'general' | 'notifications' | 'security' | 'appearance' | 'data'>('general');
  const [saving, setSaving] = useState(false);

  // Mock settings state
  const [settings, setSettings] = useState({
    // General
    language: 'en',
    timezone: 'Asia/Kolkata',
    dateFormat: 'DD/MM/YYYY',
    currency: 'INR',
    // Notifications
    emailNotifications: true,
    pushNotifications: true,
    rentReminders: true,
    maintenanceAlerts: true,
    documentUpdates: true,
    marketingEmails: false,
    // Security
    twoFactorEnabled: false,
    sessionTimeout: 30,
    loginAlerts: true,
    // Appearance
    theme: 'system',
    compactMode: false,
    animations: true,
  });

  const handleSave = async () => {
    setSaving(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setSaving(false);
    toast.success('Settings saved successfully');
  };

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
  };

  const tabs = [
    { id: 'general', label: 'General', icon: Globe },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'data', label: 'Data & Privacy', icon: Database },
  ];

  return (
    <div className="page-container">
      <div className="mb-6">
        <h1 className="page-title">Settings</h1>
        <p className="text-secondary-text">Manage your account preferences and application settings</p>
      </div>

      <div className="card">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Sidebar */}
          <div className="md:w-48 flex-shrink-0">
            <nav className="space-y-1" role="navigation" aria-label="Settings categories">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors',
                    activeTab === tab.id
                      ? 'bg-aqua/10 text-aqua'
                      : 'text-secondary-text hover:text-primary-text hover:bg-background'
                  )}
                >
                  <tab.icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>

            {/* Danger Zone */}
            <div className="mt-8 pt-6 border-t border-border">
              <h3 className="text-xs font-medium text-secondary-text uppercase tracking-wide mb-3 px-3">Danger Zone</h3>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg text-danger hover:bg-danger/10 transition-colors"
              >
                <LogOut className="w-5 h-5 flex-shrink-0" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="p-4 md:p-6">
              {activeTab === 'general' && <GeneralSettings settings={settings} setSettings={setSettings} />}
              {activeTab === 'notifications' && <NotificationSettings settings={settings} setSettings={setSettings} />}
              {activeTab === 'security' && <SecuritySettings settings={settings} setSettings={setSettings} />}
              {activeTab === 'appearance' && <AppearanceSettings settings={settings} setSettings={setSettings} />}
              {activeTab === 'data' && <DataSettings />}
            </div>

            {/* Save Button */}
            <div className="border-t border-border px-4 md:px-6 py-4 sticky bottom-0 bg-surface">
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={handleSave}
                  className="btn-primary"
                  disabled={saving}
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-primary-text">{title}</h2>
        {description && <p className="text-sm text-secondary-text mt-1">{description}</p>}
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function SettingRow({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 py-4 border-b border-border last:border-0">
      <div className="flex-1">
        <label className="font-medium text-primary-text">{label}</label>
        {description && <p className="text-sm text-secondary-text mt-0.5">{description}</p>}
      </div>
      <div className="flex items-center">{children}</div>
    </div>
  );
}

function Toggle({ checked, onChange, disabled = false }: { checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }) {
  return (
    <button
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
      className={cn(
        'relative w-11 h-6 rounded-full transition-colors flex items-center p-1',
        checked ? 'bg-aqua' : 'bg-border'
      )}
      aria-checked={checked}
      role="switch"
      aria-disabled={disabled}
    >
      <span className={cn(
        'w-4 h-4 rounded-full bg-white shadow-sm transition-transform',
        checked ? 'translate-x-5' : 'translate-x-0'
      )} />
    </button>
  );
}

function GeneralSettings({ settings, setSettings }: { settings: any; setSettings: React.Dispatch<React.SetStateAction<any>> }) {
  return (
    <div className="space-y-6">
      <Section title="Language & Region" description="Configure your preferred language, timezone, and formatting">
        <SettingRow
          label="Language"
          description="Interface language"
        >
          <select
            value={settings.language}
            onChange={(e) => setSettings(s => ({ ...s, language: e.target.value }))}
            className="input w-auto min-w-[200px]"
          >
            <option value="en">English</option>
            <option value="hi">Hindi</option>
            <option value="mr">Marathi</option>
            <option value="gu">Gujarati</option>
          </select>
        </SettingRow>

        <SettingRow
          label="Timezone"
          description="Used for date/time display and reminders"
        >
          <select
            value={settings.timezone}
            onChange={(e) => setSettings(s => ({ ...s, timezone: e.target.value }))}
            className="input w-auto min-w-[250px]"
          >
            <option value="Asia/Kolkata">India Standard Time (GMT+5:30)</option>
            <option value="UTC">UTC</option>
            <option value="America/New_York">Eastern Time (GMT-5:00)</option>
            <option value="America/Los_Angeles">Pacific Time (GMT-8:00)</option>
            <option value="Europe/London">London (GMT+0:00)</option>
            <option value="Europe/Berlin">Berlin (GMT+1:00)</option>
            <option value="Asia/Dubai">Dubai (GMT+4:00)</option>
            <option value="Asia/Singapore">Singapore (GMT+8:00)</option>
          </select>
        </SettingRow>

        <SettingRow
          label="Date Format"
          description="How dates are displayed throughout the app"
        >
          <select
            value={settings.dateFormat}
            onChange={(e) => setSettings(s => ({ ...s, dateFormat: e.target.value }))}
            className="input w-auto min-w-[200px]"
          >
            <option value="DD/MM/YYYY">DD/MM/YYYY (31/12/2024)</option>
            <option value="MM/DD/YYYY">MM/DD/YYYY (12/31/2024)</option>
            <option value="YYYY-MM-DD">YYYY-MM-DD (2024-12-31)</option>
            <option value="DD MMM YYYY">DD MMM YYYY (31 Dec 2024)</option>
          </select>
        </SettingRow>

        <SettingRow
          label="Currency"
          description="Default currency for amounts"
        >
          <select
            value={settings.currency}
            onChange={(e) => setSettings(s => ({ ...s, currency: e.target.value }))}
            className="input w-auto min-w-[200px]"
          >
            <option value="INR">Indian Rupee (₹)</option>
            <option value="USD">US Dollar ($)</option>
            <option value="EUR">Euro (€)</option>
            <option value="GBP">British Pound (£)</option>
            <option value="AED">UAE Dirham (د.إ)</option>
            <option value="SGD">Singapore Dollar (S$)</option>
          </select>
        </SettingRow>
      </Section>

      <Section title="Account Information" description="Basic account details">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Name</label>
            <input type="text" value={''} readOnly className="input bg-background" placeholder={user?.name} />
          </div>
          <div>
            <label className="label">Email</label>
            <input type="email" value={''} readOnly className="input bg-background" placeholder={user?.email} />
          </div>
          <div>
            <label className="label">Role</label>
            <input type="text" value={''} readOnly className="input bg-background" placeholder={user?.role} />
          </div>
          <div>
            <label className="label">Member Since</label>
            <input type="text" value={''} readOnly className="input bg-background" placeholder="January 2024" />
          </div>
        </div>
      </Section>
    </div>
  );
}

function NotificationSettings({ settings, setSettings }: { settings: any; setSettings: React.Dispatch<React.SetStateAction<any>> }) {
  return (
    <div className="space-y-6">
      <Section title="Email Notifications" description="Choose which emails you'd like to receive">
        <SettingRow
          label="Email Notifications"
          description="Receive notifications via email"
        >
          <Toggle checked={settings.emailNotifications} onChange={(v) => setSettings(s => ({ ...s, emailNotifications: v }))} />
        </SettingRow>

        <SettingRow
          label="Rent Payment Reminders"
          description="Get reminded before rent is due"
        >
          <Toggle checked={settings.rentReminders} onChange={(v) => setSettings(s => ({ ...s, rentReminders: v }))} disabled={!settings.emailNotifications} />
        </SettingRow>

        <SettingRow
          label="Maintenance Alerts"
          description="Notifications about maintenance requests"
        >
          <Toggle checked={settings.maintenanceAlerts} onChange={(v) => setSettings(s => ({ ...s, maintenanceAlerts: v }))} disabled={!settings.emailNotifications} />
        </SettingRow>

        <SettingRow
          label="Document Updates"
          description="When new documents are shared with you"
        >
          <Toggle checked={settings.documentUpdates} onChange={(v) => setSettings(s => ({ ...s, documentUpdates: v }))} disabled={!settings.emailNotifications} />
        </SettingRow>

        <SettingRow
          label="Marketing Emails"
          description="Product updates, tips, and occasional promotions"
        >
          <Toggle checked={settings.marketingEmails} onChange={(v) => setSettings(s => ({ ...s, marketingEmails: v }))} disabled={!settings.emailNotifications} />
        </SettingRow>
      </Section>

      <Section title="Push Notifications" description="Browser and mobile push notifications">
        <SettingRow
          label="Push Notifications"
          description="Enable push notifications in your browser"
        >
          <Toggle checked={settings.pushNotifications} onChange={(v) => setSettings(s => ({ ...s, pushNotifications: v }))} />
        </SettingRow>
      </Section>
    </div>
  );
}

function SecuritySettings({ settings, setSettings }: { settings: any; setSettings: React.Dispatch<React.SetStateAction<any>> }) {
  return (
    <div className="space-y-6">
      <Section title="Two-Factor Authentication" description="Add an extra layer of security to your account">
        <SettingRow
          label="Two-Factor Authentication"
          description="Require a verification code when signing in"
        >
          <Toggle checked={settings.twoFactorEnabled} onChange={(v) => setSettings(s => ({ ...s, twoFactorEnabled: v }))} />
        </SettingRow>

        {!settings.twoFactorEnabled && (
          <div className="pl-14">
            <button className="btn-secondary">Set up 2FA</button>
          </div>
        )}

        {settings.twoFactorEnabled && (
          <div className="pl-14 space-y-2">
            <div className="badge-success">2FA is enabled</div>
            <button className="btn-ghost text-sm">View backup codes</button>
            <button className="btn-ghost text-sm text-danger">Disable 2FA</button>
          </div>
        )}
      </Section>

      <Section title="Session Management" description="Control how long your sessions stay active">
        <SettingRow
          label="Session Timeout"
          description="Automatically log out after inactivity"
        >
          <select
            value={settings.sessionTimeout}
            onChange={(e) => setSettings(s => ({ ...s, sessionTimeout: parseInt(e.target.value) }))}
            className="input w-auto min-w-[200px]"
          >
            <option value={15}>15 minutes</option>
            <option value={30}>30 minutes</option>
            <option value={60}>1 hour</option>
            <option value={120}>2 hours</option>
            <option value={480}>8 hours</option>
            <option value={1440}>24 hours</option>
          </select>
        </SettingRow>

        <SettingRow
          label="Login Alerts"
          description="Get notified when someone logs into your account"
        >
          <Toggle checked={settings.loginAlerts} onChange={(v) => setSettings(s => ({ ...s, loginAlerts: v }))} />
        </SettingRow>

        <SettingRow
          label="Active Sessions"
          description="View and manage your active login sessions"
        >
          <button className="btn-secondary">Manage Sessions</button>
        </SettingRow>
      </Section>

      <Section title="Password" description="Change your password">
        <SettingRow
          label="Change Password"
          description="Update your account password"
        >
          <button className="btn-secondary">Change Password</button>
        </SettingRow>
      </Section>
    </div>
  );
}

function AppearanceSettings({ settings, setSettings }: { settings: any; setSettings: React.Dispatch<React.SetStateAction<any>> }) {
  return (
    <div className="space-y-6">
      <Section title="Theme" description="Choose your preferred color theme">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {['light', 'dark', 'system'].map((theme) => (
            <button
              key={theme}
              onClick={() => setSettings(s => ({ ...s, theme }))}
              className={cn(
                'p-4 rounded-xl border-2 transition-all text-left',
                settings.theme === theme
                  ? 'border-aqua bg-aqua/5'
                  : 'border-border hover:border-aqua/50'
              )}
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                  'w-10 h-10 rounded-lg flex items-center justify-center',
                  theme === 'light' ? 'bg-white border border-border' :
                  theme === 'dark' ? 'bg-gray-900' :
                  'bg-gradient-to-br from-white to-gray-900'
                )}>
                  {theme === 'light' && <span className="text-2xl">☀️</span>}
                  {theme === 'dark' && <span className="text-2xl">🌙</span>}
                  {theme === 'system' && <span className="text-2xl">💻</span>}
                </div>
                <div>
                  <p className="font-medium text-primary-text capitalize">{theme}</p>
                  <p className="text-xs text-secondary-text">
                    {theme === 'light' ? 'Always light' : theme === 'dark' ? 'Always dark' : 'Match system'}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Display" description="Customize how the interface looks">
        <SettingRow
          label="Compact Mode"
          description="Reduce spacing for more content on screen"
        >
          <Toggle checked={settings.compactMode} onChange={(v) => setSettings(s => ({ ...s, compactMode: v }))} />
        </SettingRow>

        <SettingRow
          label="Animations"
          description="Enable smooth transitions and animations"
        >
          <Toggle checked={settings.animations} onChange={(v) => setSettings(s => ({ ...s, animations: v }))} />
        </SettingRow>
      </Section>

      <Section title="Sidebar" description="Configure sidebar behavior">
        <SettingRow
          label="Auto-collapse on Mobile"
          description="Automatically close sidebar after navigation on mobile"
        >
          <Toggle checked={true} onChange={() => {}} />
        </SettingRow>

        <SettingRow
          label="Show Tooltips"
          description="Show labels on hover for collapsed sidebar icons"
        >
          <Toggle checked={true} onChange={() => {}} />
        </SettingRow>
      </Section>
    </div>
  );
}

function DataSettings() {
  return (
    <div className="space-y-6">
      <Section title="Export Data" description="Download a copy of your data">
        <SettingRow
          label="Export All Data"
          description="Download a JSON file with all your account data"
        >
          <button className="btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export Data
          </button>
        </SettingRow>
      </Section>

      <Section title="Data Retention" description="Manage how long your data is kept">
        <SettingRow
          label="Auto-delete Old Records"
          description="Automatically remove records older than retention period"
        >
          <select className="input w-auto min-w-[200px]">
            <option value="never">Never</option>
            <option value="1y">1 year</option>
            <option value="3y">3 years</option>
            <option value="5y">5 years</option>
            <option value="7y">7 years</option>
          </select>
        </SettingRow>
      </Section>

      <Section title="Delete Account" description="Permanently delete your account and all data" className="border-danger/20 bg-danger/5">
        <div className="text-center py-4">
          <p className="text-secondary-text mb-4">
            This action is irreversible. All your properties, tenants, rent records, documents,
            and account information will be permanently deleted.
          </p>
          <button className="btn-danger">Delete My Account</button>
        </div>
      </Section>
    </div>
  );
}