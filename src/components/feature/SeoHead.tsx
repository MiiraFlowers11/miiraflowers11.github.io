import { useEffect } from 'react';

interface SeoHeadProps {
  title?: string;
  noIndex?: boolean;
}

export default function SeoHead({ title, noIndex = false }: SeoHeadProps) {
  useEffect(() => {
    const prevTitle = document.title;
    if (title) document.title = title;

    let robotsMeta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');

    if (noIndex) {
      if (!robotsMeta) {
        robotsMeta = document.createElement('meta');
        robotsMeta.setAttribute('name', 'robots');
        document.head.appendChild(robotsMeta);
      }
      robotsMeta.setAttribute('content', 'noindex, nofollow');
    }

    return () => {
      if (title) document.title = prevTitle;
      if (noIndex) {
        const meta = document.querySelector('meta[name="robots"]');
        if (meta) meta.remove();
      }
    };
  }, [title, noIndex]);

  return null;
}
