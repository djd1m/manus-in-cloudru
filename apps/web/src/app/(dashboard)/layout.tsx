import { AuthGuard } from '@/components/auth-guard';
import { NavBar } from '@/components/nav-bar';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <div className="flex min-h-screen bg-[#FAFAFA]">
        <NavBar />
        <main className="min-w-0 flex-1 px-4 pb-10 pt-20 md:px-8 md:pt-8 lg:px-12">{children}</main>
      </div>
    </AuthGuard>
  );
}
