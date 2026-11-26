import { useAuth } from '@/admin/auth/AuthProvider';
import { isSupabaseConfigured } from '@/lib/supabase';

export function SettingsPage() {
  const { session, signOut } = useAuth();

  return (
    <div className="zc-settings">
      <div className="zc-panel">
        <h3>Admin Profile</h3>
        <div className="zc-settings-row">
          <span>Signed in as</span>
          <b>{session?.user.email}</b>
        </div>
        <button className="zc-btn-danger-outline" onClick={() => signOut()}>
          Logout
        </button>
      </div>

      <div className="zc-panel">
        <h3>About this dashboard</h3>
        <p>
          Zen Cabs Admin — {isSupabaseConfigured ? 'bookings and reports use your configured Supabase database.' : 'local development mode is active, so bookings and reports are saved in this browser using local storage. No Supabase setup is required.'}
        </p>
      </div>
    </div>
  );
}
