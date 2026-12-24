import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../auth/AuthProvider';
import { getApiError } from '../../api/client';
import { Lock, Mail, User } from 'lucide-react';
import { AuthField, AuthShell, AuthSubmit, PasswordField } from '../../components/auth/AuthShell';

interface RegisterForm {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    confirmPassword: string;
}

export function RegisterPage() {
    const { register: registerUser } = useAuth();
    const navigate = useNavigate();
    const {
        register,
        handleSubmit,
        watch,
        formState: { errors, isSubmitting },
    } = useForm<RegisterForm>();

    const onSubmit = async (data: RegisterForm) => {
        try {
            await registerUser({
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
                password: data.password,
            });
            toast.success('Account created successfully');
            navigate('/');
        } catch (error) {
            const apiError = getApiError(error);
            if (apiError.errors) {
                Object.values(apiError.errors)
                    .flat()
                    .forEach((msg) => toast.error(msg));
            } else {
                toast.error(apiError.detail ?? 'Registration failed');
            }
        }
    };

    return (
        <AuthShell
            title="Create account"
            subtitle="Get started with Efficio"
            footer={<>Already have an account?{' '}<Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">Sign in</Link></>}
        >
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div className="grid grid-cols-2 gap-3">
                    <AuthField
                        id="firstName" label="First name" icon={User} type="text" autoComplete="given-name" placeholder="First name"
                        error={errors.firstName?.message}
                        {...register('firstName', { required: 'Required' })}
                    />
                    <AuthField
                        id="lastName" label="Last name" icon={User} type="text" autoComplete="family-name" placeholder="Last name"
                        error={errors.lastName?.message}
                        {...register('lastName', { required: 'Required' })}
                    />
                </div>
                <AuthField
                    id="email" label="Email" icon={Mail} type="email" autoComplete="email" placeholder="Enter your email"
                    error={errors.email?.message}
                    {...register('email', { required: 'Email is required' })}
                />
                <PasswordField
                    id="password" label="Password" icon={Lock} autoComplete="new-password" placeholder="At least 6 characters"
                    error={errors.password?.message}
                    {...register('password', {
                        required: 'Password is required',
                        minLength: { value: 6, message: 'Minimum 6 characters' },
                    })}
                />
                <PasswordField
                    id="confirmPassword" label="Confirm password" icon={Lock} autoComplete="new-password" placeholder="Repeat the password"
                    error={errors.confirmPassword?.message}
                    {...register('confirmPassword', {
                        required: 'Please confirm password',
                        validate: (val) => val === watch('password') || 'Passwords do not match',
                    })}
                />
                <AuthSubmit busy={isSubmitting}>{isSubmitting ? 'Creating account...' : 'Create account'}</AuthSubmit>
            </form>
        </AuthShell>
    );
}
