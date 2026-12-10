import SiteFooter from '@/components/SiteFooter';
import { merchWithImages } from '@/lib/merch';
import ShopClient from './ShopClient';

export const metadata = { title: 'Shop · Party With The Squad', description: 'PWTS Drop 01: All White merch.' };

export default function ShopPage() {
  return (
    <ShopClient products={merchWithImages()}>
      <SiteFooter />
    </ShopClient>
  );
}
