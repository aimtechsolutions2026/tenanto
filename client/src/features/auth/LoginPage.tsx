import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, UserRound, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from './AuthContext';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const loginSchema = z.object({
  emailOrMobile: z.string().min(1, 'Email or mobile is required'),
  password: z.string().min(1, 'Password is required'),
  role: z.enum(['landlord', 'tenant']),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { role: 'landlord' },
  });

  const selectedRole = watch('role');

  const onSubmit = async (data: LoginForm) => {
    setIsSubmitting(true);
    try {
      await login(data.emailOrMobile, data.password, data.role);
      navigate(data.role === 'landlord' ? '/landlord/dashboard' : '/tenant/dashboard');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Login failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 text-aqua font-semibold text-xl mb-6">
            <Building2 className="w-8 h-8" />
            <span>Tenanto</span>
          </Link>
          <h1 className="text-2xl font-semibold text-primary-text">Welcome back</h1>
          <p className="text-secondary-text mt-1">Sign in to your account</p>
        </div>

        <div className="card">
          <div className="space-y-4">
            {/* Role selector */}
            <div className="relative flex gap-2 bg-background rounded-lg p-1" role="radiogroup" aria-label="Select role">
              {['landlord', 'tenant'].map((role) => (
                <button
                  key={role}
                  type="button"
                  role="radio"
                  aria-checked={selectedRole === role}
                  onClick={() => setValue('role', role as 'landlord' | 'tenant')}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium transition-all',
                    selectedRole === role
                      ? 'bg-surface text-aqua shadow-sm'
                      : 'text-secondary-text hover:text-primary-text'
                  )}
                >
                  {role === 'landlord' ? <Building2 className="w-4 h-4" /> : <UserRound className="w-4 h-4" />}
                  <span className="capitalize">{role}</span>
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label htmlFor="emailOrMobile" className="label">
                  {selectedRole === 'landlord' ? 'Email or Mobile' : 'Mobile Number'}
                </label>
                <input
                  {...register('emailOrMobile')}
                  id="emailOrMobile"
                  type={selectedRole === 'landlord' ? 'email' : 'tel'}
                  autoComplete={selectedRole === 'landlord' ? 'email' : 'tel'}
                  placeholder={selectedRole === 'landlord' ? 'Enter email or mobile' : 'Enter mobile number'}
                  className={cn('input', errors.emailOrMobile && 'input-error')}
                  disabled={isSubmitting}
                />
                {errors.emailOrMobile && (
                  <p className="mt-1 text-sm text-danger">{errors.emailOrMobile.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="label">Password</label>
                <div className="relative">
                  <input
                    {...register('password')}
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter password"
                    className={cn('input pr-12', errors.password && 'input-error')}
                    disabled={isSubmitting}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-text hover:text-primary-text"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-sm text-danger">{errors.password.message}</p>
                )}
              </div>

              <button
                type="submit"
                className="btn-primary w-full"
                disabled={isSubmitting}
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Sign in
              </button>
            </form>

            <p className="text-center text-sm text-secondary-text">
              Don't have an account?{' '}
              <Link to="/register" className="text-aqua font-medium hover:underline">
                Register
              </Link>
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-secondary-text mt-6 max-w-xs mx-auto">
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  );
}