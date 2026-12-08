import { useState } from 'react';
import { PawPrint } from 'lucide-react';

interface PetAvatarProps {
  src: string;
  name: string;
  sizeClass?: string;
}

export function PetAvatar({ src, name, sizeClass = 'w-12 h-12' }: PetAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} rounded-xl bg-[#EAF2EE] border border-[#D0D4CA] flex items-center justify-center text-[#2D6A4F] shrink-0`}
        aria-label={name}
      >
        <PawPrint className="w-5 h-5" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} rounded-xl object-cover border border-[#E4E6E0] shrink-0 bg-[#F1F2EE]`}
    />
  );
}
