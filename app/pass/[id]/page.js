import { Suspense } from 'react';
import PassView from './PassView';

// Each pass gets its own manifest, so "Add to Home Screen" opens this pass (iPhones need that for notifications).
export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: 'My pass — Party With The Squad', manifest: `/pass/${encodeURIComponent(id.toUpperCase())}/manifest` };
}

export default async function PassPage({ params }) {
  const { id } = await params;
  return (
    <Suspense>
      <PassView id={id.toUpperCase()} />
    </Suspense>
  );
}
