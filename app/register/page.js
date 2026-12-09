import { Suspense } from 'react';
import RegisterFlow from './RegisterFlow';

export const metadata = { title: 'Register your ticket — Party With The Squad' };

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterFlow />
    </Suspense>
  );
}
