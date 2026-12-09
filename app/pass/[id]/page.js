import { Suspense } from 'react';
import PassView from './PassView';

export const metadata = { title: 'My pass — Party With The Squad' };

export default async function PassPage({ params }) {
  const { id } = await params;
  return (
    <Suspense>
      <PassView id={id.toUpperCase()} />
    </Suspense>
  );
}
