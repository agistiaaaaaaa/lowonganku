import { useEffect } from 'react';
import { useLocation } from 'react-router';

/** Pindah halaman: kembali ke atas. Tautan berjangkar (mis. /#cara-kerja): gulir ke bagiannya, juga bila diklik ulang. */
export function ScrollToTop() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => { if (!window.location.hash) window.scrollTo({ top: 0 }); }, [pathname]);
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [hash, key]);
  return null;
}
