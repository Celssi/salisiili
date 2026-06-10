import type { Metadata } from 'next';
import HomeClient from './HomeClient';

export const metadata: Metadata = {
  title: 'Salisiili - Gym Tracker',
  description: 'Seuraa treeniäsi ja kehitystäsi salilla',
};

export default function Home() {
  return <HomeClient />;
}
