import { useEffect } from 'react';
import '@/styles/globals.css';
import { useAuthStore } from '@/data/store';
import ToastContainer from '@/components/ToastContainer';

export default function App({ Component, pageProps }) {
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <>
      <Component {...pageProps} />
      <ToastContainer />
    </>
  );
}
