import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { authApi } from '../../services/api.js';
import { useForm } from '../../hooks/useForm.js';
import { createValidator, required, minLength, maxLength, matches, differsFrom } from '../../utils/validators.js';
import TextField from '../../components/forms/TextField.jsx';
import FormError from '../../components/forms/FormError.jsx';
import DensityToggle from '../../components/DensityToggle.jsx';
import UserReviewsManager from '../../components/UserReviewsManager.jsx';
import { usePageTitle } from '../../hooks/usePageTitle.js';

// Validators are defined at module level so their identity is stable between renders
const validateProfile = createValidator({
  name: [required('Name'), minLength(2, 'Name'), maxLength(100, 'Name')]
});

const validatePassword = createValidator({
  currentPassword: [required('Current password')],
  newPassword: [
    required('New password'),
    minLength(6, 'New password'),
    differsFrom('currentPassword', 'New password must be different from your current one.')
  ],
  confirmPassword: [required('Confirmation'), matches('newPassword', 'Passwords do not match.')]
});

const passwordDefaults = { currentPassword: '', newPassword: '', confirmPassword: '' };

function ProfileForm() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const form = useForm({
    initialValues: { name: user.name },
    validate: validateProfile,
    onSubmit: async ({ name }) => {
      await updateProfile(name.trim());
      showToast('Profile updated ✓');
    }
  });

  return (
    <form className="panel" onSubmit={form.handleSubmit} noValidate>
      <h2>Profile</h2>
      <FormError message={form.submitError} />
      <TextField label="Name" autoComplete="name" {...form.getFieldProps('name')} />
      <TextField label="Email" type="email" value={user.email} disabled hint="Your email can't be changed." />
      <button type="submit" className="btn btn--primary" disabled={form.submitting}>
        {form.submitting ? 'Saving…' : 'Save changes'}
      </button>
    </form>
  );
}

function PasswordForm() {
  const { showToast } = useToast();

  const form = useForm({
    initialValues: passwordDefaults,
    validate: validatePassword,
    onSubmit: async ({ currentPassword, newPassword }) => {
      await authApi.changePassword({ currentPassword, newPassword });
      form.reset(passwordDefaults);
      showToast('Password changed ✓');
    }
  });

  return (
    <form className="panel" onSubmit={form.handleSubmit} noValidate>
      <h2>Change password</h2>
      <FormError message={form.submitError} />
      <TextField label="Current password" type="password" autoComplete="current-password" {...form.getFieldProps('currentPassword')} />
      <TextField label="New password" type="password" autoComplete="new-password" hint="At least 6 characters." {...form.getFieldProps('newPassword')} />
      <TextField label="Confirm new password" type="password" autoComplete="new-password" {...form.getFieldProps('confirmPassword')} />
      <button type="submit" className="btn btn--primary" disabled={form.submitting}>
        {form.submitting ? 'Updating…' : 'Update password'}
      </button>
    </form>
  );
}

export default function Settings() {
  usePageTitle('Settings');
  return (
    <div className="settings">
      <header className="account__header">
        <h1>Settings</h1>
        <p>Manage your profile and keep your account secure.</p>
      </header>
      <ProfileForm />
      <UserReviewsManager
        title="Your posted reviews"
        subtitle="View all reviews you've posted and edit or delete them in one place."
      />
      <PasswordForm />
      <section className="panel">
        <h2>Preferences</h2>
        <p className="panel__empty">Movie grid density. Saved on this device.</p>
        <DensityToggle />
      </section>
    </div>
  );
}
