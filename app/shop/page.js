import SiteFooter from '@/components/SiteFooter';
import { merchWithImages } from '@/lib/merch';
import ShopClient from './ShopClient';

export const dynamic = 'force-dynamic'; // pick up newly added product photos on refresh
export const metadata = { title: 'Shop · Party With The Squad', description: 'PWTS Drop 01: All White merch. Pre-order and pick up on the island.' };

export default function ShopPage() {
  return (
    <ShopClient products={merchWithImages()}>
      <SiteFooter />
    </ShopClient>
  );
}
