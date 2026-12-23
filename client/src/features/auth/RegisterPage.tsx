import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, UserRound, Eye, EyeOff, Loader2, Mail, Phone, User, Lock } from 'lucide-react';
import { useAuth } from './AuthContext';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address').optional().or(z.literal('')),
  mobile: z.string().min(10, 'Enter a valid mobile number').max(15, 'Mobile number too long'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
  role: z.enum(['landlord', 'tenant']),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type RegisterForm = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const { register: registerUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'landlord' },
  });

  const selectedRole = watch('role');

  const onSubmit = async (data: RegisterForm) => {
    setIsSubmitting(true);
    try {
      await registerUser({
        name: data.name,
        email: data.email || undefined,
        mobile: data.mobile,
        password: data.password,
        role: data.role,
      });
      navigate(data.role === 'landlord' ? '/landlord/dashboard' : '/tenant/dashboard');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Registration failed');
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
          <h1 className="text-2xl font-semibold text-primary-text">Create your account</h1>
          <p className="text-secondary-text mt-1">Get started with Tenanto</p>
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
                <label htmlFor="name" className="label">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-text" aria-hidden="true" />
                  <input
                    {...register('name')}
                    id="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Enter your full name"
                    className={cn('input pl-10', errors.name && 'input-error')}
                    disabled={isSubmitting}
                  />
                </div>
                {errors.name && (
                  <p className="mt-1 text-sm text-danger">{errors.name.message}</p>
                )}
              </div>

              {selectedRole === 'landlord' && (
                <div>
                  <label htmlFor="email" className="label">Email (optional)</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-text" aria-hidden="true" />
                    <input
                      {...register('email')}
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="Enter email address"
                      className={cn('input pl-10', errors.email && 'input-error')}
                      disabled={isSubmitting}
                    />
                  </div>
                  {errors.email && (
                    <p className="mt-1 text-sm text-danger">{errors.email.message}</p>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="mobile" className="label">Mobile Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-text" aria-hidden="true" />
                  <input
                    {...register('mobile')}
                    id="mobile"
                    type="tel"
                    autoComplete="tel"
                    placeholder="Enter mobile number"
                    className={cn('input pl-10', errors.mobile && 'input-error')}
                    disabled={isSubmitting}
                  />
                </div>
                {errors.mobile && (
                  <p className="mt-1 text-sm text-danger">{errors.mobile.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="label">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-text" aria-hidden="true" />
                  <input
                    {...register('password')}
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Create password (min 8 characters)"
                    className={cn('input pl-10 pr-12', errors.password && 'input-error')}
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

              <div>
                <label htmlFor="confirmPassword" className="label">Confirm Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-text" aria-hidden="true" />
                  <input
                    {...register('confirmPassword')}
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Confirm password"
                    className={cn('input pl-10', errors.confirmPassword && 'input-error')}
                    disabled={isSubmitting}
                  />
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-sm text-danger">{errors.confirmPassword.message}</p>
                )}
              </div>

              <button
                type="submit"
                className="btn-primary w-full"
                disabled={isSubmitting}
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Create Account
              </button>
            </form>

            <p className="text-center text-sm text-secondary-text">
              Already have an account?{' '}
              <Link to="/login" className="text-aqua font-medium hover:underline">
                Sign in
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