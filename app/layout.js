import { Nunito } from 'next/font/google';
import './globals.css';
import NavBar from '@/components/NavBar';

const nunito = Nunito({ subsets: ['latin'], weight: ['400', '600', '700', '800'] });

export const metadata = {
  title: 'Lumo - study and wellbeing',
  description: 'Practice exams, a study chatbot and a mood tracker for your semester.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={nunito.className}>
        <NavBar />
        {children}
      </body>
    </html>
  );
}
