import { siteConfig } from '@/config/site';
import { withBase } from '@/utils/url';

interface SocialLinksProps {
  readonly className?: string;
  readonly wrapInList?: boolean;
}

export function SocialLinks({ className, wrapInList = false }: SocialLinksProps) {
  const links = siteConfig.socials.map((s) => {
    const isExternal = /^(https?:|\/\/)/.test(s.href);
    const anchor = (
      <a
        key={s.label}
        href={withBase(s.href)}
        target={isExternal ? '_blank' : undefined}
        rel={isExternal ? 'noopener noreferrer' : undefined}
      >
        {s.label}
      </a>
    );
    return wrapInList ? <li key={s.label}>{anchor}</li> : anchor;
  });

  return wrapInList ? <ul className={className}>{links}</ul> : <>{links}</>;
}
