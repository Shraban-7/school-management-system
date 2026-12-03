import React, { useMemo, useState, useEffect } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import { useSidebarStack } from '@/composables/useNavStack';
import { useI18n } from '@/composables/useI18n';
import type { SidebarConfig } from '@/types/sidebar';

interface UserRow {
    id: number;
    name: string;
    email: string | null;
    phone: string;
    role: string;
    is_active: boolean;
    created_at: string | null;
}

interface RoleOption {
    value: string;
    label: string;
}

interface AdminUsersProps {
    users: UserRow[];
    currentUserId?: number;
    roles?: RoleOption[];
    sidebar: SidebarConfig;
}

export default function AdminUsers({
    users,
    currentUserId,
    roles: roleOptions = [
        { value: 'headmaster', label: 'Headmaster' },
        { value: 'teacher', label: 'Teacher' },
        { value: 'staff', label: 'Staff' },
        { value: 'student', label: 'Student' },
    ],
    sidebar,
}: AdminUsersProps) {
    const { t, formatNumber } = useI18n();
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        if (sidebar) {
            sidebarStack.set(sidebar);
        }
    }, [sidebar]);

    const page = usePage();
    const props = page.props as Record<string, unknown>;
    const flash = (props.flash as { message?: string | null })?.message ?? null;

    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<UserRow | null>(null);

    const form = useForm({
        name: '',
        email: '',
        phone: '',
        role: 'teacher',
        password: '',
        is_active: true,
    });

    const assignableRoles = useMemo(
        () => roleOptions.filter((r) => r.value !== 'admin' && r.value !== 'parent'),
        [roleOptions],
    );

    const roles = useMemo(
        () =>
            Array.from(
                new Set(
                    users
                        .map((u) => u.role)
                        .filter((r) => Boolean(r) && r !== 'admin'),
                ),
            ),
        [users],
    );

    const filtered = useMemo(() => {
        const needle = search.trim().toLowerCase();
        return users.filter((user) => {
            if (user.role === 'admin') {
                return false;
            }
            const matchSearch =
                !needle ||
                (user.name ?? '').toLowerCase().includes(needle) ||
                (user.email ?? '').toLowerCase().includes(needle) ||
                (user.phone ?? '').toLowerCase().includes(needle);
            const matchRole = !roleFilter || user.role === roleFilter;
            return matchSearch && matchRole;
        });
    }, [users, search, roleFilter]);

    function openCreateModal() {
        setEditingUser(null);
        form.setData({
            name: '',
            email: '',
            phone: '',
            role: 'teacher',
            password: '',
            is_active: true,
        });
        form.clearErrors();
        setModalOpen(true);
    }

    function openEditModal(user: UserRow) {
        setEditingUser(user);
        form.setData({
            name: user.name,
            email: user.email ?? '',
            phone: user.phone,
            role: user.role,
            password: '',
            is_active: user.is_active,
        });
        form.clearErrors();
        setModalOpen(true);
    }

    function submitForm(e: React.FormEvent) {
        e.preventDefault();
        if (editingUser) {
            form.put(`/admin/users/${editingUser.id}`, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/admin/users', {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    }

    function roleBadgeClass(role: string): string {
        return role === 'admin'
            ? 'bg-accent-50 text-accent-700 dark:bg-accent-950/40 dark:text-accent-300'
            : role === 'headmaster'
              ? 'bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300'
              : role === 'teacher'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                : role === 'student'
                  ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
    }

    return (
        <DashboardLayout>
            <Head title={t('users.title', {}, 'Users')} />

            <div className="space-y-6">
                <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase dark:text-slate-400">
                            {t('common.management', {}, 'Management')}
                        </p>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
                            {t('users.title', {}, 'Users')}
                        </h1>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                            {t('users.subtitle', {}, 'Manage every account, role assignment, and access state.')}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex items-center gap-1.5 self-start rounded-md bg-accent-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-700 sm:self-auto"
                    >
                        <AppIcon name="plus" className="h-4 w-4" />
                        Add User
                    </button>
                </header>

                {flash && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                        {flash}
                    </div>
                )}

                <section className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                        <div className="flex flex-1 items-center gap-2">
                            <label className="relative flex flex-1 items-center sm:max-w-xs">
                                <AppIcon name="search" className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder={t('users.search_placeholder', {}, 'Search name, email or phone…')}
                                    className="h-9 w-full rounded-md border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                            </label>
                            <select
                                value={roleFilter}
                                onChange={(e) => setRoleFilter(e.target.value)}
                                className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                            >
                                <option value="">{t('users.all_roles', {}, 'All roles')}</option>
                                {roles.map((r) => (
                                    <option key={r} value={r}>
                                        {t(`roles.${r}`, {}, r)}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {formatNumber(filtered.length)} {t('common.of', {}, 'of')} {formatNumber(users.length)} {t('users.title', {}, 'users')}
                        </p>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
                            <thead className="bg-slate-50 dark:bg-slate-950/40">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase">Name</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase">Phone / Login ID</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase">Role</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase">Status</th>
                                    <th className="px-4 py-3 text-right text-xs font-semibold tracking-wider text-slate-500 uppercase">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {filtered.map((user) => (
                                    <tr key={user.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                                            <div>{user.name}</div>
                                            {user.email && <div className="text-xs text-slate-500">{user.email}</div>}
                                        </td>
                                        <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                                            {user.phone}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${roleBadgeClass(user.role)}`}>
                                                {t(`roles.${user.role}`, {}, user.role)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <button
                                                type="button"
                                                disabled={user.id === currentUserId}
                                                onClick={() => router.patch(`/admin/users/${user.id}/toggle`, {}, { preserveScroll: true })}
                                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition ${
                                                    user.is_active
                                                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                                        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                                                } ${user.id === currentUserId ? 'cursor-not-allowed opacity-70' : 'hover:opacity-80'}`}
                                            >
                                                {user.is_active ? 'Active' : 'Inactive'}
                                            </button>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditModal(user)}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                                                    aria-label={t('common.edit', {}, 'Edit')}
                                                >
                                                    <AppIcon name="pencil" className="h-4 w-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={user.id === currentUserId}
                                                    onClick={() => {
                                                        if (confirm(`Delete account for ${user.name}?`)) {
                                                            router.delete(`/admin/users/${user.id}`, { preserveScroll: true });
                                                        }
                                                    }}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
                                                    aria-label={t('common.delete', {}, 'Delete')}
                                                >
                                                    <AppIcon name="trash" className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {filtered.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                                            {t('users.no_users', {}, 'No users match your filters.')}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2 sm:p-4">
                    <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 shadow-xl sm:p-6 dark:border-slate-700 dark:bg-slate-900">
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                            {editingUser ? `Edit User: ${editingUser.name}` : 'Create New User Account'}
                        </h2>
                        <form onSubmit={submitForm} className="mt-4 space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Full Name</label>
                                <input
                                    type="text"
                                    required
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                                {form.errors.name && <p className="mt-1 text-xs text-rose-600">{form.errors.name}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Phone (BD Mobile e.g. 017XXXXXXXX)</label>
                                <input
                                    type="text"
                                    required
                                    value={form.data.phone}
                                    onChange={(e) => form.setData('phone', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                                {form.errors.phone && <p className="mt-1 text-xs text-rose-600">{form.errors.phone}</p>}
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Role</label>
                                    <select
                                        value={form.data.role}
                                        onChange={(e) => form.setData('role', e.target.value)}
                                        className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                    >
                                        {assignableRoles.map((r) => (
                                            <option key={r.value} value={r.value}>
                                                {r.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Email (optional)</label>
                                    <input
                                        type="email"
                                        value={form.data.email}
                                        onChange={(e) => form.setData('email', e.target.value)}
                                        className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                                    {editingUser ? 'New Password (leave blank to keep current)' : 'Password (min 8 chars)'}
                                </label>
                                <input
                                    type="password"
                                    required={!editingUser}
                                    value={form.data.password}
                                    onChange={(e) => form.setData('password', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                                {form.errors.password && <p className="mt-1 text-xs text-rose-600">{form.errors.password}</p>}
                            </div>
                            <label className="flex items-center gap-2 pt-1 text-sm text-slate-700 dark:text-slate-200">
                                <input
                                    type="checkbox"
                                    checked={form.data.is_active}
                                    onChange={(e) => form.setData('is_active', e.target.checked)}
                                    className="h-4 w-4 rounded border-slate-300 text-accent-600"
                                />
                                Active account
                            </label>
                            <div className="flex justify-end gap-2 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="rounded-md bg-accent-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-accent-700 disabled:opacity-50"
                                >
                                    {form.processing ? 'Saving…' : editingUser ? 'Save Changes' : 'Create User'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}
