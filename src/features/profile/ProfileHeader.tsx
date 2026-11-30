import { useState } from 'react';
import Icon from '../../components/Icon';
import { useDbQuery } from '../../hooks/useDbQuery';
import { t } from '../../i18n';
import { getAvatar, setAvatar } from '../../repositories/avatar';
import { photoToDataUrl } from '../exercises/photo';

/** Avatar (tap to change) beside the name. */
export default function ProfileHeader({ username, detail }: { username: string; detail?: string }) {
  const saved = useDbQuery(getAvatar, [], { key: 'avatar' });
  const [picked, setPicked] = useState<string>(); // shown at once, without waiting for a reload
  const avatar = picked ?? saved;

  const pick = async (file: File) => {
    try {
      const url = await photoToDataUrl(file);
      await setAvatar(url);
      setPicked(url);
    } catch (e) {
      alert((e as Error).message);
    }
  };

  return (
    <header className="flex items-center gap-4">
      <label className="relative shrink-0 cursor-pointer rounded-full focus-within:ring-2 focus-within:ring-green-500">
        <span className="ui-mark-idle flex h-20 w-20 items-center justify-center overflow-hidden rounded-full">
          {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : <Icon name="person" className="h-10 w-10" />}
        </span>
        <span className="ui-mark-done absolute -right-0.5 -bottom-0.5 flex h-7 w-7 items-center justify-center rounded-full">
          <Icon name="edit" className="h-4 w-4" />
        </span>
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label={t('profile.changeAvatar')}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void pick(file);
          }}
        />
      </label>
      <div className="min-w-0">
        <h1 className="truncate text-[28px] leading-tight font-bold tracking-tight">{username}</h1>
        {detail && <p className="text-sm text-neutral-400">{detail}</p>}
      </div>
    </header>
  );
}
