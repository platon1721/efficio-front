import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { notificationsApi } from '../../api/notifications';
import type { Notification } from '../../types/api';

/**
 * Notification bell for the header. The dropdown shows only UNREAD
 * notifications — reading one (by click) or "Mark all read" removes it from
 * the list. Polls every 30s (real-time via SignalR is a later phase).
 */
export function NotificationBell() {
    const [open, setOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const isLoggedIn = !!localStorage.getItem('efficio_token');

    // Unread count — polled for the badge.
    const { data: unreadCount = 0 } = useQuery({
        queryKey: ['notifications-unread-count'],
        queryFn: notificationsApi.getUnreadCount,
        enabled: isLoggedIn,
        refetchInterval: 30_000,
        retry: false,
    });

    // Unread list only — fetched when the dropdown opens.
    const { data: notifications = [] } = useQuery({
        queryKey: ['notifications', 'unread'],
        queryFn: () => notificationsApi.getAll(true),
        enabled: isLoggedIn && open,
        retry: false,
    });

    const invalidate = () => {
        queryClient.invalidateQueries({ queryKey: ['notifications', 'unread'] });
        queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    };

    const markRead = useMutation({
        mutationFn: (id: string) => notificationsApi.markRead(id),
        onSuccess: invalidate,
    });

    const markAllRead = useMutation({
        mutationFn: () => notificationsApi.markAllRead(),
        onSuccess: invalidate,
    });

    // Close on outside click.
    useEffect(() => {
        function handleClick(e: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        }
        if (open) document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, [open]);

    const handleClickNotification = async (n: Notification) => {
        // Mark read first, so the badge/count updates before we navigate away.
        try {
            await markRead.mutateAsync(n.id);
        } catch {
            // ignore — navigation should still proceed
        }
        setOpen(false);
        if (n.link) navigate(n.link);
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setOpen((o) => !o)}
                className="relative rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Notifications"
            >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-medium text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
                )}
            </button>

            {open && (
                <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
                    <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2.5">
                        <span className="text-sm font-semibold text-gray-900">Notifications</span>
                        {notifications.length > 0 && (
                            <button
                                onClick={() => markAllRead.mutate()}
                                disabled={markAllRead.isPending}
                                className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 disabled:opacity-50"
                            >
                                <CheckCheck className="h-3.5 w-3.5" />
                                Mark all read
                            </button>
                        )}
                    </div>

                    <div className="max-h-96 overflow-y-auto">
                        {notifications.length === 0 ? (
                            <div className="px-4 py-8 text-center text-sm text-gray-400">
                                You're all caught up
                            </div>
                        ) : (
                            notifications.map((n) => (
                                <button
                                    key={n.id}
                                    onClick={() => handleClickNotification(n)}
                                    className="flex w-full items-start gap-3 border-b border-gray-50 px-4 py-3 text-left hover:bg-gray-50"
                                >
                                    <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                                    <div className="flex-1">
                                        <p className="text-sm font-medium text-gray-900">{n.title}</p>
                                        {n.message && <p className="mt-0.5 text-xs text-gray-500">{n.message}</p>}
                                        <p className="mt-1 text-[11px] text-gray-400">
                                            {new Date(n.createdAt).toLocaleString()}
                                        </p>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}