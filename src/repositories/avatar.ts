import { api } from '../api/client';

export const getAvatar = async () => (await api<{ avatar: string | null }>('GET', '/settings/avatar')).avatar;

export const setAvatar = (avatar: string) => api('PUT', '/settings/avatar', { avatar });
